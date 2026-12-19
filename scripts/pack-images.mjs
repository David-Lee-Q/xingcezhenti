/**
 * 把 90-图片 下的题目图与公式图打包成单文件，规避部署的文件数量限制。
 * 产物：images.pak（连续字节）+ images.index.json（路径 -> 偏移与长度）
 */
import { readdir, readFile, writeFile, open } from 'node:fs/promises';
import path from 'node:path';

const SRC = process.argv[2] || '90-图片';
const OUT_PAK = process.argv[3] || 'images.pak';
const OUT_INDEX = process.argv[4] || 'images.index.json';
const MIME = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.svg': 'image/svg+xml' };

async function walk(dir, base = '') {
  const out = [];
  for (const item of await readdir(path.join(dir, base), { withFileTypes: true })) {
    const rel = base ? `${base}/${item.name}` : item.name;
    if (item.isDirectory()) out.push(...(await walk(dir, rel)));
    else out.push(rel);
  }
  return out;
}

const files = (await walk(SRC)).sort();
const pak = await open(OUT_PAK, 'w');
const index = { version: 1, files: {} };
let offset = 0;

for (const rel of files) {
  const data = await readFile(path.join(SRC, rel));
  await pak.write(data, 0, data.length, offset);
  index.files[rel] = { o: offset, n: data.length, t: MIME[path.extname(rel).toLowerCase()] || 'application/octet-stream' };
  offset += data.length;
}

await pak.close();
await writeFile(OUT_INDEX, JSON.stringify(index), 'utf8');
console.log(`已打包 ${files.length} 张图片，${(offset / 1024 / 1024).toFixed(1)} MB`);
