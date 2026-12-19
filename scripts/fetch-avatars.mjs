/**
 * 内置动物头像：按 account.js 里的 ANIMALS 列表，把对应 Twemoji SVG 下载到 assets/avatars/。
 * 素材来自 Twemoji（CC-BY 4.0），本地自托管，避免运行时依赖外网。
 * 用法：node scripts/fetch-avatars.mjs
 */
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';

const SRC = 'assets/account.js';
const OUT = 'assets/avatars';
const BASES = [
  'https://cdn.jsdelivr.net/gh/jdecked/twemoji@15.1.0/assets/svg/',
  'https://cdn.jsdelivr.net/gh/twitter/twemoji@14.0.2/assets/svg/'
];

const code = await readFile(SRC, 'utf8');
const block = code.slice(code.indexOf('var ANIMALS'));
const body = block.slice(0, block.indexOf('];'));
const items = [...body.matchAll(/\['([a-z]+)',\s*'([^']+)',\s*'([^']+)'\]/g)].map((m) => ({ id: m[1], emoji: m[2], label: m[3] }));

await mkdir(OUT, { recursive: true });
let ok = 0;
const failed = [];

for (const item of items) {
  const point = [...item.emoji].map((ch) => ch.codePointAt(0)).filter((n) => n !== 0xfe0f).map((n) => n.toString(16)).join('-');
  let data = null;
  for (const base of BASES) {
    try {
      const res = await fetch(base + point + '.svg');
      if (!res.ok) continue;
      const text = await res.text();
      if (!text.includes('<svg')) continue;
      data = text;
      break;
    } catch {
      /* 换下一个源 */
    }
  }
  if (!data) {
    failed.push(item.id);
    continue;
  }
  await writeFile(path.join(OUT, `${item.id}.svg`), data, 'utf8');
  ok += 1;
}

console.log(`已生成 ${ok}/${items.length} 个头像${failed.length ? `，失败：${failed.join(', ')}` : ''}`);
if (failed.length) process.exitCode = 1;
