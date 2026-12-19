import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const dataDir = path.join(root, 'public', 'data');
const imagesDir = path.join(root, 'public', 'images');
const sourceImagesDir = path.join(root, '90-图片');

const modules = [
  { id: 'politics', name: '政治理论', dir: '01-政治理论' },
  { id: 'common', name: '常识判断', dir: '02-常识判断' },
  { id: 'verbal', name: '言语理解与表达', dir: '03-言语理解与表达' },
  { id: 'math', name: '数量关系', dir: '04-数量关系' },
  { id: 'logic', name: '判断推理', dir: '05-判断推理' },
  { id: 'data', name: '资料分析', dir: '06-资料分析' },
];

const referencedImages = new Set();
const failures = [];

function listMarkdownFiles(directory) {
  const files = [];
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const absolutePath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      files.push(...listMarkdownFiles(absolutePath));
    } else if (entry.isFile() && entry.name.endsWith('.md') && entry.name !== 'README.md') {
      files.push(absolutePath);
    }
  }
  return files.sort((a, b) => a.localeCompare(b, 'zh-CN'));
}

function parseFrontMatter(markdown) {
  const text = markdown.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  const match = text.match(/^---\n([\s\S]*?)\n---\n?/);
  if (!match) throw new Error('缺少有效的 front matter');

  const metadata = {};
  for (const line of match[1].split('\n')) {
    const field = line.match(/^([^:]+):[ \t]*(.*)$/);
    if (!field) continue;
    let value = field[2].trim();
    if (value.length >= 2 && ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'")))) {
      value = value.slice(1, -1);
    }
    metadata[field[1].trim()] = value;
  }
  return { metadata, body: text.slice(match[0].length) };
}

function cleanBlock(value) {
  let cleaned = value.trim();
  while (/(?:^|\n)[ \t]*---[ \t]*$/.test(cleaned)) {
    cleaned = cleaned.replace(/(?:^|\n)[ \t]*---[ \t]*$/, '').trim();
  }
  return cleaned;
}

function rewriteImages(value) {
  return value.replace(/\.\.\/90-图片\/([^\s"'<>()]+)/g, (_match, relativePath) => {
    referencedImages.add(relativePath);
    return `/images/${relativePath}`;
  });
}

function parseQuestion(heading, content, context) {
  const headingMatch = heading.match(/^#{2,3}[ \t]+第[ \t]*(\d+)[ \t]*题/);
  if (!headingMatch) throw new Error('无法识别题号');

  const subMatch = heading.match(/<sub>\s*qid\s+(\d+)([\s\S]*?)<\/sub>/i);
  if (!subMatch) throw new Error('缺少 qid');
  const chapter = subMatch[2].replace(/^[·•|｜\-–—:：\s]+/, '').trim() || '未分类';

  const answerMatch = /^\*\*答案\*\*[：:][ \t]*(.*?)[ \t]*$/m.exec(content);
  if (!answerMatch) throw new Error('缺少答案');

  const beforeAnswer = content.slice(0, answerMatch.index);
  const optionMatches = [...beforeAnswer.matchAll(/^[ \t]*-[ \t]+\*\*([A-Z])\*\*[.．、][ \t]*/gm)];
  const emptyOptionsMarker = /^[ \t]*-[ \t]+（选项）\[\][ \t]*$/m.exec(beforeAnswer);
  if (optionMatches.length === 0 && !emptyOptionsMarker) throw new Error('缺少选项');

  const firstOptionIndex = optionMatches[0]?.index ?? emptyOptionsMarker.index;
  const stem = cleanBlock(beforeAnswer.slice(0, firstOptionIndex));
  const options = optionMatches.map((optionMatch, index) => {
    const textStart = optionMatch.index + optionMatch[0].length;
    const textEnd = index + 1 < optionMatches.length ? optionMatches[index + 1].index : beforeAnswer.length;
    const text = cleanBlock(beforeAnswer.slice(textStart, textEnd).replace(/✅/g, ''));
    return { label: optionMatch[1], text };
  });

  const afterAnswer = content.slice(answerMatch.index + answerMatch[0].length);
  const analysisHeading = /^[ \t]*\*\*官方解析\*\*[：:]?[ \t]*$/m.exec(afterAnswer);
  const analysisSource = analysisHeading
    ? afterAnswer.slice(analysisHeading.index + analysisHeading[0].length)
    : afterAnswer;

  return {
    id: subMatch[1],
    number: Number(headingMatch[1]),
    module: context.module.name,
    chapter,
    exam: context.metadata.试卷 || '',
    year: Number(context.metadata.年份) || context.metadata.年份 || '',
    region: context.metadata.地区 || '',
    stem: rewriteImages(stem),
    options: options.map(option => ({ label: option.label, text: rewriteImages(option.text) })),
    answer: answerMatch[1].trim(),
    analysis: rewriteImages(cleanBlock(analysisSource)),
    material: context.module.id === 'data' ? rewriteImages(context.material) : '',
    source: context.source,
  };
}

function parsePaper(filePath, module) {
  const markdown = fs.readFileSync(filePath, 'utf8');
  const { metadata, body } = parseFrontMatter(markdown);
  const source = path.relative(root, filePath).split(path.sep).join('/');
  const events = [];
  const headingPattern = /^(?:##[ \t]+材料[^\n]*|#{2,3}[ \t]+第[ \t]*\d+[ \t]*题[^\n]*)$/gm;

  for (const match of body.matchAll(headingPattern)) {
    events.push({
      heading: match[0],
      start: match.index,
      contentStart: match.index + match[0].length + 1,
    });
  }

  const questions = [];
  let material = '';
  for (let index = 0; index < events.length; index++) {
    const event = events[index];
    const contentEnd = index + 1 < events.length ? events[index + 1].start : body.length;
    const content = body.slice(event.contentStart, contentEnd);

    if (/^##[ \t]+材料/.test(event.heading)) {
      material = cleanBlock(content);
      continue;
    }

    const number = event.heading.match(/第[ \t]*(\d+)[ \t]*题/)?.[1] || '?';
    try {
      questions.push(parseQuestion(event.heading, content, { module, metadata, material, source }));
    } catch (error) {
      failures.push({ source, number, message: error.message });
    }
  }
  return questions;
}

function copyReferencedImages() {
  for (const relativeUrlPath of [...referencedImages].sort()) {
    const relativePath = relativeUrlPath.split(/[?#]/, 1)[0];
    const source = path.resolve(sourceImagesDir, ...relativePath.split('/'));
    const destination = path.resolve(imagesDir, ...relativePath.split('/'));
    const sourcePrefix = sourceImagesDir.endsWith(path.sep) ? sourceImagesDir : sourceImagesDir + path.sep;
    const destinationPrefix = imagesDir.endsWith(path.sep) ? imagesDir : imagesDir + path.sep;

    if (!source.startsWith(sourcePrefix) || !destination.startsWith(destinationPrefix)) {
      throw new Error(`图片路径越界：${relativeUrlPath}`);
    }
    if (!fs.existsSync(source) || !fs.statSync(source).isFile()) {
      throw new Error(`找不到引用图片：${source}`);
    }
    fs.mkdirSync(path.dirname(destination), { recursive: true });
    fs.copyFileSync(source, destination);
  }
}

function main() {
  fs.rmSync(dataDir, { recursive: true, force: true });
  fs.rmSync(imagesDir, { recursive: true, force: true });
  fs.mkdirSync(dataDir, { recursive: true });
  fs.mkdirSync(imagesDir, { recursive: true });

  const catalogModules = [];
  for (const module of modules) {
    const files = listMarkdownFiles(path.join(root, module.dir));
    const questions = files.flatMap(filePath => parsePaper(filePath, module));
    const chapterCounts = new Map();
    const years = new Set();

    for (const question of questions) {
      chapterCounts.set(question.chapter, (chapterCounts.get(question.chapter) || 0) + 1);
      years.add(question.year);
    }

    const file = `questions-${module.id}.json`;
    fs.writeFileSync(path.join(dataDir, file), `${JSON.stringify(questions, null, 2)}\n`, 'utf8');
    catalogModules.push({
      id: module.id,
      name: module.name,
      dir: module.dir,
      total: questions.length,
      paperCount: files.length,
      file,
      chapters: [...chapterCounts]
        .map(([name, count]) => ({ name, count }))
        .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'zh-CN')),
      years: [...years].sort((a, b) => Number(b) - Number(a)),
    });
    console.log(`${module.name}（${module.id}）：${questions.length} 题，${files.length} 份试卷`);
  }

  copyReferencedImages();
  const catalog = {
    generatedAt: new Date().toISOString(),
    total: catalogModules.reduce((sum, module) => sum + module.total, 0),
    modules: catalogModules,
  };
  fs.writeFileSync(path.join(dataDir, 'catalog.json'), `${JSON.stringify(catalog, null, 2)}\n`, 'utf8');

  for (const failure of failures) {
    console.error(`无法解析：${failure.source} 第 ${failure.number} 题：${failure.message}`);
  }
  console.log(`总计：${catalog.total} 题；无法解析：${failures.length} 题；复制图片：${referencedImages.size} 个`);
  console.log(`数据目录：${dataDir}`);
  console.log(`图片目录：${imagesDir}`);
  if (failures.length > 0) process.exitCode = 1;
}

try {
  main();
} catch (error) {
  console.error(`生成失败：${error.message}`);
  process.exitCode = 1;
}
