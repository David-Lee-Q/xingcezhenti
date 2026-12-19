import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const outRoot = process.argv[2] || path.join(root, 'public');
const dataDir = path.join(outRoot, 'data');

const MODULES = [
  { id: 'politics', dir: '01-政治理论', name: '政治理论' },
  { id: 'common', dir: '02-常识判断', name: '常识判断' },
  { id: 'verbal', dir: '03-言语理解与表达', name: '言语理解与表达' },
  { id: 'math', dir: '04-数量关系', name: '数量关系' },
  { id: 'logic', dir: '05-判断推理', name: '判断推理' },
  { id: 'data', dir: '06-资料分析', name: '资料分析' },
];

const IMG = /(src=["'])(?:\.\.\/)*90-图片\//g;
const IMG_MD = /!\[([^\]]*)\]\((?:\.\.\/)*90-图片\//g;

function fixImages(text) {
  return String(text).replace(IMG, '$1/images/').replace(IMG_MD, '![$1](/images/');
}

function parseFrontMatter(text) {
  if (!text.startsWith('---')) return { meta: {}, body: text };
  const end = text.indexOf('\n---', 3);
  if (end === -1) return { meta: {}, body: text };
  const raw = text.slice(3, end);
  const body = text.slice(text.indexOf('\n', end + 1) + 1);
  const meta = {};
  raw.split('\n').forEach((line) => {
    const m = line.match(/^\s*([^:：]+)[:：]\s*"?([^"]*)"?\s*$/);
    if (m) meta[m[1].trim()] = m[2].trim();
  });
  return { meta, body };
}

function parseQuestion(block, ctx) {
  const lines = block.lines;
  const options = [];
  let answer = '';
  let stemLines = [];
  let analysisLines = [];
  let section = 'stem';

  for (const rawLine of lines) {
    const line = rawLine.replace(/\s+$/, '');
    const opt = line.match(/^\s*[-*]\s*\*\*([A-Za-z])\*\*\s*[.．、]?\s*(.*)$/);
    if (opt) {
      section = 'options';
      const correct = /✅/.test(opt[2]);
      options.push({
        label: opt[1].toUpperCase(),
        text: opt[2].replace(/✅/g, '').replace(/\s+$/, '').trim(),
        correct,
      });
      continue;
    }
    const ans = line.match(/^\s*\*\*答案\*\*\s*[：:]\s*([A-Za-z]+)/);
    if (ans) {
      answer = ans[1].toUpperCase();
      section = 'after';
      continue;
    }
    if (/^\s*\*\*官方解析\*\*/.test(line)) {
      section = 'analysis';
      continue;
    }
    if (/^\s*-{3,}\s*$/.test(line)) continue;

    if (section === 'stem') {
      stemLines.push(line);
    } else if (section === 'options') {
      // 选项之间的补充说明（如多选提示），并入题干末尾
      if (line.trim()) stemLines.push(line);
    } else if (section === 'analysis') {
      analysisLines.push(line);
    }
  }

  const marked = options.filter((o) => o.correct).map((o) => o.label).join('');
  if (!answer) answer = marked;
  const cleanOptions = options.map(({ label, text }) => ({ label, text }));

  return {
    id: ctx.qid || `${ctx.paperKey}-${ctx.number}`,
    number: ctx.number,
    module: ctx.moduleName,
    chapter: ctx.chapter || ctx.moduleName,
    exam: ctx.exam,
    year: ctx.year,
    region: ctx.region,
    stem: fixImages(stemLines.join('\n').trim()),
    options: cleanOptions.map((o) => ({ label: o.label, text: fixImages(o.text) })),
    answer,
    analysis: fixImages(analysisLines.join('\n').trim()),
    material: fixImages(ctx.material || ''),
    source: ctx.source || '',
  };
}

function parsePaper(text, module) {
  const { meta, body } = parseFrontMatter(text);
  const lines = body.split('\n');
  const questions = [];
  let material = '';
  let materialBuf = null;
  let current = null;
  let collecting = '';

  const titleLine = lines.find((l) => /^#\s+/.test(l));
  const exam = meta['试卷'] || (titleLine ? titleLine.replace(/^#\s+/, '').trim() : '行测真题');
  const year = Number(meta['年份'] || (exam.match(/(20\d{2})/) || [])[1] || 0);
  const region = meta['地区'] || '';
  const paperKey = exam.replace(/[^\u4e00-\u9fa5A-Za-z0-9]/g, '').slice(0, 18) || 'paper';

  function flushMaterial() {
    if (materialBuf) {
      material = materialBuf.join('\n').trim();
      materialBuf = null;
    }
  }

  function flushQuestion() {
    if (!current) return;
    const q = parseQuestion(current, {
      qid: current.qid,
      number: current.number,
      chapter: current.chapter,
      moduleName: module.name,
      exam,
      year,
      region,
      material: current.material,
      source: meta['来源'] || '',
      paperKey,
    });
    if (q.options.length >= 2 && q.answer) questions.push(q);
    current = null;
  }

  for (const line of lines) {
    const matHead = line.match(/^#{2,3}\s*材料\s*\d*/);
    if (matHead) {
      flushQuestion();
      flushMaterial();
      materialBuf = [];
      collecting = 'material';
      continue;
    }

    const qHead = line.match(/^#{2,4}\s*第\s*(\d+)\s*题\s*(?:<sub>(.*?)<\/sub>)?/);
    if (qHead) {
      flushQuestion();
      flushMaterial();
      collecting = 'question';
      const sub = qHead[2] || '';
      const qidMatch = sub.match(/qid\s*(\d+)/i);
      const chapterMatch = sub.split(/[·・]/).pop();
      current = {
        number: Number(qHead[1]),
        qid: qidMatch ? qidMatch[1] : '',
        chapter: (chapterMatch || '').trim() || module.name,
        material,
        lines: [],
      };
      continue;
    }

    if (collecting === 'material' && materialBuf) {
      if (/^\s*-{3,}\s*$/.test(line)) continue;
      materialBuf.push(line);
    } else if (collecting === 'question' && current) {
      current.lines.push(line);
    }
  }

  flushQuestion();
  return questions;
}

fs.mkdirSync(dataDir, { recursive: true });

const modules = [];
let total = 0;
const problems = [];

for (const module of MODULES) {
  const dir = path.join(root, module.dir);
  if (!fs.existsSync(dir)) continue;
  const files = fs.readdirSync(dir).filter((f) => f.endsWith('.md')).sort();
  const questions = [];

  for (const file of files) {
    const text = fs.readFileSync(path.join(dir, file), 'utf8');
    const parsed = parsePaper(text, module);
    if (!parsed.length) problems.push(`${module.dir}/${file}: 未解析出题目`);
    questions.push(...parsed);
  }

  const chapters = new Map();
  questions.forEach((q) => {
    chapters.set(q.chapter, (chapters.get(q.chapter) || 0) + 1);
  });

  const file = `questions-${module.id}.json`;
  fs.writeFileSync(path.join(dataDir, file), `${JSON.stringify(questions)}\n`);

  modules.push({
    id: module.id,
    name: module.name,
    dir: module.dir,
    total: questions.length,
    paperCount: files.length,
    file,
    chapters: [...chapters.entries()]
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count),
    years: [...new Set(questions.map((q) => q.year).filter(Boolean))].sort((a, b) => b - a),
  });

  total += questions.length;
  console.log(`${module.name}: ${questions.length} 题 / ${files.length} 套卷 / ${chapters.size} 个考点`);
}

const catalog = {
  generatedAt: new Date().toISOString(),
  total,
  modules,
};

fs.writeFileSync(path.join(dataDir, 'catalog.json'), `${JSON.stringify(catalog, null, 2)}\n`);
console.log(`合计 ${total} 题`);
if (problems.length) console.log(`告警 ${problems.length} 条：\n${problems.slice(0, 8).join('\n')}`);
