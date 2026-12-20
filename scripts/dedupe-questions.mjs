/**
 * 题库去重与目录重算：
 * 1) 同一道题常被多套试卷重复收录（qid 相同），此处按 qid 合并为一条，并把各次出现记入 sources；
 * 2) 按去重后的题目重算 catalog.json 的题量、章节数与试卷数；
 * 3) 生成 data/papers.json，供「试卷库」按套卷浏览。
 * 可重复执行：已去重的文件再跑只会刷新目录与试卷索引。
 */
import { readFile, writeFile } from 'node:fs/promises';

const DATA = 'data';
const catalog = JSON.parse(await readFile(`${DATA}/catalog.json`, 'utf8'));
const papers = new Map();

for (const mod of catalog.modules) {
  const raw = JSON.parse(await readFile(`${DATA}/${mod.file}`, 'utf8'));
  const byId = new Map();

  for (const q of raw) {
    const source = { exam: q.exam, number: q.number };
    const kept = byId.get(q.id);
    if (!kept) {
      const sources = Array.isArray(q.sources) ? q.sources.slice() : [];
      if (!sources.some((s) => s.exam === source.exam && s.number === source.number)) sources.push(source);
      byId.set(q.id, { ...q, sources });
    } else if (!kept.sources.some((s) => s.exam === source.exam && s.number === source.number)) {
      kept.sources.push(source);
    }
  }

  const questions = [...byId.values()];
  const chapterCount = new Map();
  const exams = new Set();
  for (const q of questions) {
    chapterCount.set(q.chapter, (chapterCount.get(q.chapter) || 0) + 1);
    for (const s of q.sources) exams.add(s.exam);
  }

  const ordered = mod.chapters.map((c) => ({ name: c.name, count: chapterCount.get(c.name) || 0 })).filter((c) => c.count > 0);
  for (const [name, count] of chapterCount) {
    if (!ordered.some((c) => c.name === name)) ordered.push({ name, count });
  }

  mod.chapters = ordered;
  mod.total = questions.length;
  mod.paperCount = exams.size;

  for (const q of questions) {
    for (const s of q.sources) {
      if (!papers.has(s.exam)) {
        papers.set(s.exam, { exam: s.exam, year: q.year, region: q.region, count: 0, items: [] });
      }
      const paper = papers.get(s.exam);
      paper.items.push({ qid: q.id, number: s.number, chapter: q.chapter, moduleId: mod.id, module: mod.name });
      paper.count += 1;
    }
  }

  await writeFile(`${DATA}/${mod.file}`, JSON.stringify(questions));
  console.log(`${mod.name}: ${raw.length} 条 → ${questions.length} 道，试卷 ${exams.size} 套，章节 ${ordered.length} 个`);
}

catalog.total = catalog.modules.reduce((sum, m) => sum + m.total, 0);
catalog.generatedAt = new Date().toISOString();

const list = [...papers.values()].sort((a, b) => String(b.year).localeCompare(String(a.year)) || a.exam.localeCompare(b.exam, 'zh'));
for (const p of list) p.items.sort((a, b) => a.moduleId.localeCompare(b.moduleId) || (a.number || 0) - (b.number || 0));

await writeFile(`${DATA}/papers.json`, JSON.stringify({ total: catalog.total, paperCount: list.length, generatedAt: catalog.generatedAt, papers: list }));
await writeFile(`${DATA}/catalog.json`, `${JSON.stringify(catalog, null, 2)}\n`);
console.log(`合计 ${catalog.total} 道去重真题，覆盖 ${list.length} 套试卷`);
