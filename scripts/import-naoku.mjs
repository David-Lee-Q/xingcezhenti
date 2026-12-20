/**
 * 从「考公脑库」（gitee.com/jangviktor/GongkaoNaoku）导入 2019–2024 行测真题。
 *
 * 脑库把题库放在 SQLite（kaogong.db：questions / materials / appearances 三张表），
 * 本脚本把 questions + appearances 转成本项目的 schema：
 *   { id, number, module, chapter, exam, year, region, stem, options[{label,text}],
 *     answer, analysis, material, source, sources[{exam,number}] }
 * 同时完成三件收尾工作：
 *   1) 图片本地化：把 /90-图片/xxx 拷到本仓库 90-图片/，路径改写为 /images/xxx，
 *      源文件缺失的图片直接从题干里去掉，避免线上破图；
 *   2) 跨库去重：与现有 2025/2026 题库、以及本次导入内部按「题干+选项」指纹去重，
 *      重复题只保留一条，各次出现记录进 sources；
 *   3) 题型过滤：无选项、无答案的填空题（qtype=blank）不入库。
 *
 * 用法：node scripts/import-naoku.mjs [kaogong.db] [脑库仓库根目录]
 * 只写 data/questions-*.json，目录与试卷索引由 scripts/dedupe-questions.mjs 重算。
 */
import { DatabaseSync } from 'node:sqlite';
import { readFile, writeFile, mkdir, copyFile, access } from 'node:fs/promises';
import path from 'node:path';

const DB_PATH = process.argv[2] || '/tmp/GongkaoNaoku/kaogong.db';
const SRC_ROOT = process.argv[3] || '/tmp/GongkaoNaoku';
const DATA = 'data';
const IMAGE_ROOT = '90-图片';
const YEAR_FROM = 2019;
const YEAR_TO = 2024;

const MODULES = [
  { id: 'politics', name: '政治理论', file: 'questions-politics.json' },
  { id: 'common', name: '常识判断', file: 'questions-common.json' },
  { id: 'verbal', name: '言语理解与表达', file: 'questions-verbal.json' },
  { id: 'math', name: '数量关系', file: 'questions-math.json' },
  { id: 'logic', name: '判断推理', file: 'questions-logic.json' },
  { id: 'data', name: '资料分析', file: 'questions-data.json' }
];
const BY_NAME = new Map(MODULES.map((m) => [m.name, m]));

/* ---------------- 文本与指纹 ---------------- */

function stripTags(html) {
  return String(html || '')
    .replace(/<img[^>]*>/gi, '')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"');
}

// 题干 + 选项 的归一化指纹：去掉标签、空白与标点，只留正文；
// 图形推理这类题干只在配图上有差别，所以把图片文件名（不含目录）也纳入指纹，
// 再把答案带上——同题不同答案视为两道题，宁可重复也不张冠李戴。
function imgKeys(html) {
  return [...String(html || '').matchAll(/src="([^"]+)"/g)]
    .map((m) => path.basename(m[1].split('?')[0]))
    .join(',');
}

function fingerprint(stem, options, answer) {
  const body = stripTags(stem).replace(/[\s\u3000\u00a0]/g, '');
  const opts = options
    .map((o) => `${stripTags(o.text).replace(/[\s\u3000\u00a0]/g, '')}#${imgKeys(o.text)}`)
    .join('|');
  const raw = `${body}@${imgKeys(stem)}||${opts}||${String(answer || '').toUpperCase()}`;
  return raw.replace(/[，。；：、（）()“”"'’‘《》,.;:!?！？\-—…]/g, '');
}

/* ---------------- 图片本地化 ---------------- */

const copied = new Set();
const missing = new Set();

async function hasFile(file) {
  try {
    await access(file);
    return true;
  } catch {
    return false;
  }
}

async function localizeImages(html) {
  if (!html) return html;
  let out = String(html);
  const srcs = [...out.matchAll(/src="([^"]+)"/g)].map((m) => m[1]);
  for (const src of srcs) {
    const rel = src.replace(/^\/90-图片\//, '').replace(/^90-图片\//, '');
    const from = path.join(SRC_ROOT, IMAGE_ROOT, rel);
    const to = path.join(IMAGE_ROOT, rel);
    if (await hasFile(from)) {
      if (!copied.has(rel)) {
        await mkdir(path.dirname(to), { recursive: true });
        if (!(await hasFile(to))) await copyFile(from, to);
        copied.add(rel);
      }
      out = out.split(`src="${src}"`).join(`src="/images/${rel}"`);
    } else {
      missing.add(src);
      out = out.replace(new RegExp(`<img[^>]*src="${src.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"[^>]*>`, 'gi'), '');
    }
  }
  return out;
}

/* ---------------- 读取现有题库 ---------------- */

const buckets = new Map(); // moduleId -> Map(id -> question)
const byId = new Map();
const byFingerprint = new Map();

for (const mod of MODULES) {
  let list = [];
  try {
    list = JSON.parse(await readFile(`${DATA}/${mod.file}`, 'utf8'));
  } catch {
    list = [];
  }
  const map = new Map();
  for (const q of list) {
    map.set(q.id, q);
    byId.set(q.id, q);
    const fp = fingerprint(q.stem, q.options || [], q.answer);
    if (!byFingerprint.has(fp)) byFingerprint.set(fp, q);
  }
  buckets.set(mod.id, map);
  console.log(`${mod.name}：现有 ${list.length} 道`);
}

/* ---------------- 读取脑库 ---------------- */

const db = new DatabaseSync(DB_PATH, { readOnly: true });
const materials = new Map();
for (const row of db.prepare('SELECT mid, body FROM materials').all()) {
  materials.set(row.mid, row.body || '');
}

const rows = db
  .prepare(
    `SELECT a.paper, a.region, a.year, a.module, a.category, a.seq, a.qid,
            q.stem, q.options, q.answer, q.analysis, q.material, q.material_ref, q.qtype
       FROM appearances a JOIN questions q ON q.qid = a.qid
      WHERE CAST(a.year AS INTEGER) BETWEEN ? AND ?
      ORDER BY a.year, a.paper, a.seq`
  )
  .all(YEAR_FROM, YEAR_TO);

console.log(`脑库命中 ${rows.length} 条题次（${YEAR_FROM}-${YEAR_TO}）`);

let created = 0;
let merged = 0;
let skipped = 0;
const papers = new Map();

for (const row of rows) {
  const mod = BY_NAME.get(row.module);
  if (!mod) { skipped += 1; continue; }
  if (!row.answer || !row.options) { skipped += 1; continue; }

  let options;
  try {
    options = JSON.parse(row.options).map((o) => ({ label: o.key, text: o.html || o.label || '' }));
  } catch {
    skipped += 1;
    continue;
  }
  if (!options.length) { skipped += 1; continue; }

  const fp = fingerprint(row.stem, options, row.answer);
  const exist = byFingerprint.get(fp);
  let target = exist;

  if (!target) {
    const id = `nk${row.qid}`;
    if (byId.has(id)) {
      target = byId.get(id);
    } else {
      const material = row.material || (row.material_ref ? materials.get(row.material_ref) || '' : '');
      const q = {
        id,
        number: row.seq,
        module: mod.name,
        chapter: row.category || '综合',
        exam: row.paper,
        year: Number(row.year),
        region: row.region || '',
        stem: await localizeImages(row.stem),
        options: await Promise.all(
          options.map(async (o) => ({ label: o.label, text: await localizeImages(o.text) }))
        ),
        answer: String(row.answer).toUpperCase().replace(/[^A-E]/g, ''),
        analysis: await localizeImages(row.analysis || ''),
        material: await localizeImages(material),
        source: '考公脑库（gitee.com/jangviktor/GongkaoNaoku）',
        sources: [{ exam: row.paper, number: row.seq }]
      };
      if (!q.answer) { skipped += 1; continue; }
      buckets.get(mod.id).set(q.id, q);
      byId.set(q.id, q);
      byFingerprint.set(fp, q);
      target = q;
      created += 1;
    }
  }

  const source = { exam: row.paper, number: row.seq };
  if (!Array.isArray(target.sources)) target.sources = [];
  if (!target.sources.some((s) => s.exam === source.exam && s.number === source.number)) {
    target.sources.push(source);
  }
  if (exist) merged += 1;

  if (!papers.has(row.paper)) {
    papers.set(row.paper, { exam: row.paper, year: Number(row.year), region: row.region || '', items: [] });
  }  papers.get(row.paper).items.push({
    qid: target.id,
    number: row.seq,
    chapter: row.category || target.chapter,
    moduleId: mod.id,
    module: mod.name
  });
}

db.close();

for (const mod of MODULES) {
  const list = [...buckets.get(mod.id).values()];
  await writeFile(`${DATA}/${mod.file}`, JSON.stringify(list));
  console.log(`${mod.name}：写入 ${list.length} 道（本次新增 ${created} 道中的一部分）`);
}

// 试卷元信息：脑库按卷给出年份与地区，比从题面反推可靠（联考卷尤其明显）
const META_FILE = `${DATA}/paper-meta.json`;
let metaAll = {};
try {
  metaAll = JSON.parse(await readFile(META_FILE, 'utf8'));
} catch {
  metaAll = {};
}
for (const p of papers.values()) metaAll[p.exam] = { year: p.year, region: p.region };
await writeFile(META_FILE, `${JSON.stringify(metaAll, null, 1)}\n`);

console.log(`\n导入完成：题次 ${rows.length}，新增 ${created} 道，按指纹合并 ${merged} 条，跳过 ${skipped} 条`);
console.log(`涉及试卷 ${papers.size} 套，本地化图片 ${copied.size} 张，缺失图片 ${missing.size} 个`);
if (missing.size) console.log('缺失示例：', [...missing].slice(0, 5));
