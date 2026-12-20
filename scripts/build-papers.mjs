/**
 * 生成「按卷题目包」：data/papers/<key>.json
 *
 * 整卷模考只需要一套卷的题，若直接读 questions-*.json 要拉全部模块（十几 MB），
 * 所以这里按 papers.index.json 的 key 把每套卷裁剪成一份独立 JSON（约 120 KB），
 * 模考页一次请求即可拿到整卷题目。
 *
 * 输入：data/papers.index.json + data/questions-*.json
 * 输出：data/papers/<key>.json（已加入 .gitignore，由 build.sh 在构建时生成）
 */
import { readFile, writeFile, mkdir, readdir, rm } from 'node:fs/promises';

const DATA = 'data';
const OUT_DIR = `${DATA}/papers`;
const MODULES = ['politics', 'common', 'verbal', 'math', 'logic', 'data'];
const NAME2ID = {
  政治理论: 'politics',
  常识判断: 'common',
  言语理解与表达: 'verbal',
  数量关系: 'math',
  判断推理: 'logic',
  资料分析: 'data'
};

const index = JSON.parse(await readFile(`${DATA}/papers.index.json`, 'utf8')).papers || {};
const byId = new Map();
for (const id of MODULES) {
  let list = [];
  try {
    list = JSON.parse(await readFile(`${DATA}/questions-${id}.json`, 'utf8'));
  } catch {
    list = [];
  }
  for (const q of list) byId.set(q.id, q);
}

// 每套卷的题：由题目的 sources 反查，天然去重
const papers = new Map();
for (const [exam, meta] of Object.entries(index)) {
  papers.set(exam, { exam, year: meta.year, region: meta.region, key: meta.key, items: [], seen: new Set() });
}
for (const q of byId.values()) {
  for (const s of q.sources || []) {
    const paper = papers.get(s.exam);
    if (!paper || paper.seen.has(q.id)) continue;
    paper.seen.add(q.id);
    const moduleId = NAME2ID[q.module];
    if (!moduleId) continue;
    paper.items.push({
      qid: q.id,
      number: s.number,
      chapter: q.chapter,
      moduleId,
      module: q.module,
      stem: q.stem,
      options: q.options,
      answer: q.answer,
      analysis: q.analysis,
      material: q.material
    });
  }
}

const ORDER = ['politics', 'common', 'verbal', 'math', 'logic', 'data'];
await mkdir(OUT_DIR, { recursive: true });
const keep = new Set();
let bytes = 0;

for (const paper of papers.values()) {
  if (!paper.key) continue;
  paper.items.sort(
    (a, b) => ORDER.indexOf(a.moduleId) - ORDER.indexOf(b.moduleId) || (a.number || 0) - (b.number || 0)
  );
  const body = JSON.stringify({
    exam: paper.exam,
    year: paper.year,
    region: paper.region,
    total: paper.items.length,
    items: paper.items
  });
  await writeFile(`${OUT_DIR}/${paper.key}.json`, body);
  keep.add(`${paper.key}.json`);
  bytes += body.length;
}

// 清掉改名或下线试卷留下的旧题目包
for (const file of await readdir(OUT_DIR)) {
  if (file.endsWith('.json') && !keep.has(file)) await rm(`${OUT_DIR}/${file}`, { force: true });
}

console.log(`已生成 ${keep.size} 套试卷题目包，合计 ${(bytes / 1048576).toFixed(1)} MB（平均 ${(bytes / keep.size / 1024).toFixed(0)} KB）`);
