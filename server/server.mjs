/**
 * 知津 · 行测自习室 —— 同源 Node 服务端
 *
 * 恢复说明：本文件按线上 /api 的实际契约重写（原文件在环境重置中丢失），
 * 接口路径、字段、错误文案与状态码均与线上一致：
 *   POST /api/auth/register  {name,phone,password,organization} -> {token,user}
 *   POST /api/auth/login     {identifier,password,remember}     -> {token,user}
 *   POST /api/auth/logout    {}                                 -> {ok:true}
 *   GET  /api/auth/me                                           -> {user}
 *   POST /api/auth/password  {oldPassword,newPassword}          -> {ok:true}
 *   GET  /api/state                                             -> {state}
 *   PUT  /api/state          {state}                            -> {ok:true}
 *   GET  /api/users          （x-ops-user / x-ops-pass 头）      -> {users:[...]}
 *   GET  /api/papers                                            -> {papers:[]}
 *
 * 存储：配置 STORE_URL 时整份 JSON 加密后存到 MantleDB（AES-256-GCM），
 *      否则退回 DATA_DIR 下的明文 JSON，便于本地开发。
 */

import { createServer } from 'node:http';
import { readFile, writeFile, mkdir, stat } from 'node:fs/promises';
import { existsSync, createReadStream } from 'node:fs';
import { createHash, createCipheriv, createDecipheriv, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import path from 'node:path';

const scryptAsync = promisify(scrypt);

const PORT = Number(process.env.PORT || 8000);
const HERE = path.dirname(new URL(import.meta.url).pathname);
// 静态根目录：优先同目录，其次 ./html（部署产物），最后上级目录（server/ 子目录形态）
const WEB = [HERE, path.join(HERE, 'html'), path.resolve(HERE, '..')]
  .find((dir) => existsSync(path.join(dir, 'index.html'))) || HERE;
const DATA_DIR = process.env.DATA_DIR || path.join(WEB, '.data');
const STORE_URL = process.env.STORE_URL || '';
const STORE_SECRET = process.env.STORE_SECRET || '';
const OPS_USER = process.env.OPS_USER || '';
const OPS_PASS = process.env.OPS_PASS || '';
const TOKEN_TTL = 30 * 24 * 3600 * 1000;

/* ---------------- 存储层 ---------------- */

const EMPTY = { users: [], tokens: {}, states: {} };
let cache = null;
let saveTimer = null;

function storeKey() {
  return createHash('sha256').update(String(STORE_SECRET)).digest();
}

function encrypt(text) {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', storeKey(), iv);
  const data = Buffer.concat([cipher.update(text, 'utf8'), cipher.final()]);
  return { v: 1, iv: iv.toString('base64'), tag: cipher.getAuthTag().toString('base64'), data: data.toString('base64') };
}

function decrypt(raw) {
  const decipher = createDecipheriv('aes-256-gcm', storeKey(), Buffer.from(raw.iv, 'base64'));
  decipher.setAuthTag(Buffer.from(raw.tag, 'base64'));
  return Buffer.concat([decipher.update(Buffer.from(raw.data, 'base64')), decipher.final()]).toString('utf8');
}

async function fetchStoreText() {
  if (!STORE_URL) {
    try {
      return await readFile(path.join(DATA_DIR, 'store.json'), 'utf8');
    } catch (err) {
      if (err.code === 'ENOENT') return '';
      throw err;
    }
  }
  const res = await fetch(STORE_URL, { cache: 'no-store' });
  // 新命名空间或首次写入前路径不存在，按空库处理
  if (res.status === 404) return '';
  if (!res.ok) throw new Error(`读取失败：HTTP ${res.status}`);
  const body = await res.text();
  if (!body.trim()) return '';
  const raw = JSON.parse(body);
  return raw && raw.data ? decrypt(raw) : body;
}

async function loadStore(force) {
  if (cache && !force) return cache;
  try {
    const text = await fetchStoreText();
    cache = text ? { ...EMPTY, ...JSON.parse(text) } : structuredClone(EMPTY);
  } catch (err) {
    console.warn('[store] 读取失败，沿用内存数据：', err.message);
    if (!cache) cache = structuredClone(EMPTY);
  }
  return cache;
}

let saveChain = Promise.resolve();

function scheduleSave() {
  if (saveTimer) return;
  saveTimer = setTimeout(() => {
    saveTimer = null;
    saveStore().catch((err) => console.error('[store] 写入失败：', err.message));
  }, 800);
}

async function flushSave() {
  if (saveTimer) {
    clearTimeout(saveTimer);
    saveTimer = null;
  }
  return saveStore();
}

async function saveStore() {
  // 按调用顺序串行写入，且快照取写入时刻的库内容
  const run = saveChain.then(() => writeStore(), () => writeStore());
  saveChain = run.catch(() => {});
  return run;
}

async function writeStore() {
  const text = JSON.stringify(cache);
  if (STORE_URL) {
    const res = await fetch(STORE_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(encrypt(text))
    });
    if (!res.ok) throw new Error(`写入失败：HTTP ${res.status}`);
  } else {
    await mkdir(DATA_DIR, { recursive: true });
    await writeFile(path.join(DATA_DIR, 'store.json'), text, 'utf8');
  }
}

/* ---------------- 账号 ---------------- */

async function hashPassword(password, salt) {
  const useSalt = salt || randomBytes(16).toString('hex');
  const buf = await scryptAsync(String(password), useSalt, 64);
  return `scrypt$${useSalt}$${buf.toString('hex')}`;
}

async function verifyPassword(password, stored) {
  const [algo, salt, hash] = String(stored || '').split('$');
  if (algo !== 'scrypt' || !salt || !hash) return false;
  const buf = await scryptAsync(String(password), salt, 64);
  const expect = Buffer.from(hash, 'hex');
  return buf.length === expect.length && timingSafeEqual(buf, expect);
}

function publicUser(user) {
  return {
    id: user.id,
    name: user.name,
    phone: user.phone,
    email: user.email || '',
    organization: user.organization || ''
  };
}

function issueToken(store, user) {
  const token = randomBytes(24).toString('hex');
  store.tokens[token] = { userId: user.id, exp: Date.now() + TOKEN_TTL };
  scheduleSave();
  return token;
}

function userByToken(store, token) {
  const rec = token && store.tokens[token];
  if (!rec) return null;
  if (rec.exp < Date.now()) {
    delete store.tokens[token];
    scheduleSave();
    return null;
  }
  return store.users.find((u) => u.id === rec.userId) || null;
}

function bearer(req) {
  const raw = String(req.headers.authorization || '');
  return raw.startsWith('Bearer ') ? raw.slice(7).trim() : '';
}

function opsOk(req) {
  if (!OPS_USER) return false;
  return String(req.headers['x-ops-user'] || '') === OPS_USER && String(req.headers['x-ops-pass'] || '') === OPS_PASS;
}

/* ---------------- 统计 ---------------- */

function summarize(user, state) {
  const answers = state && state.answers ? Object.values(state.answers) : [];
  const total = answers.length;
  const right = answers.filter((a) => a && a.correct).length;
  const favorites = state && Array.isArray(state.favorites) ? state.favorites.length : 0;
  const days = new Set(answers.map((a) => String(a.updatedAt || '').slice(0, 10)).filter(Boolean));
  const stamps = answers.map((a) => Date.parse(a.updatedAt || '')).filter((n) => !Number.isNaN(n)).sort((a, b) => b - a);
  const dayList = Array.from(new Set(stamps.map((t) => new Date(t).toISOString().slice(0, 10))));
  let streak = 0;
  for (let i = 0; i < dayList.length; i += 1) {
    const expect = new Date(Date.now() - i * 86400000).toISOString().slice(0, 10);
    if (dayList[i] === expect) streak += 1;
    else break;
  }
  return {
    id: user.id,
    name: user.name,
    phone: user.phone,
    organization: user.organization || '',
    createdAt: user.createdAt || 0,
    total,
    accuracy: total ? Math.round((right / total) * 100) : 0,
    streak,
    studyDays: days.size,
    favorites,
    target: (state && state.target) || 40,
    lastActiveAt: stamps[0] || user.createdAt || 0
  };
}

/* ---------------- HTTP ---------------- */

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.mp4': 'video/mp4',
  '.ico': 'image/x-icon'
};

function sendJson(res, code, body) {
  const text = JSON.stringify(body);
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(text);
}

function readBody(req) {
  return new Promise((resolve) => {
    let size = 0;
    const chunks = [];
    req.on('data', (c) => {
      size += c.length;
      if (size > 8 * 1024 * 1024) {
        req.destroy();
        resolve({});
        return;
      }
      chunks.push(c);
    });
    req.on('end', () => {
      const text = Buffer.concat(chunks).toString('utf8');
      try {
        resolve(text ? JSON.parse(text) : {});
      } catch {
        resolve({});
      }
    });
    req.on('error', () => resolve({}));
  });
}

const PAGES = {
  // 主应用四个栏目共用同一套外壳（左侧导航共享），各自有独立地址
  '/': 'index.html',
  '/index.html': 'index.html',
  '/home': 'index.html',
  '/home/': 'index.html',
  '/practice': 'index.html',
  '/practice/': 'index.html',
  '/papers': 'index.html',
  '/papers/': 'index.html',
  '/stats': 'index.html',
  '/stats/': 'index.html',
  '/plan': 'index.html',
  '/plan/': 'index.html',
  '/login': 'login.html',
  '/login/': 'login.html',
  '/admin': 'admin.html',
  '/admin/': 'admin.html',
  // 整卷模考保持独立全屏考场，不套主应用外壳
  '/exam': 'exam.html',
  '/exam/': 'exam.html'
};

const DIRS = [
  ['/assets/', 'assets'],
  ['/data/', 'data'],
  ['/shots/', 'shots'],
  ['/images/', '90-图片']
];

async function sendFile(res, file, req) {
  try {
    const info = await stat(file);
    if (!info.isFile()) return false;
    const ext = path.extname(file).toLowerCase();
    const etag = `W/"${info.size}-${Number(info.mtimeMs).toString(36)}"`;
    if (req.headers['if-none-match'] === etag) {
      res.writeHead(304, { ETag: etag });
      res.end();
      return true;
    }
    const body = await readFile(file);
    res.writeHead(200, {
      'Content-Type': MIME[ext] || 'application/octet-stream',
      'Content-Length': body.length,
      'Cache-Control': ext === '.mp4' ? 'public, max-age=3600' : 'no-cache',
      ETag: etag
    });
    res.end(body);
    return true;
  } catch {
    return false;
  }
}

async function handleApi(req, res, pathname) {
  // 账号与学习数据可能落在不同实例上，相关接口先从共享存储取最新状态
  const needsFresh = pathname.startsWith('/api/auth/') || pathname === '/api/state' || pathname === '/api/users';
  const store = await loadStore(needsFresh);

  if (pathname === '/api/auth/register' && req.method === 'POST') {
    const body = await readBody(req);
    const name = String(body.name || '').trim();
    const phone = String(body.phone || '').trim();
    const password = String(body.password || '');
    if (!/^1\d{10}$/.test(phone)) return sendJson(res, 400, { error: '请输入有效的 11 位手机号' });
    if (!name) return sendJson(res, 400, { error: '请填写昵称' });
    if (password.length < 6) return sendJson(res, 400, { error: '密码长度至少 6 位' });
    if (store.users.some((u) => u.phone === phone)) return sendJson(res, 409, { error: '该手机号已注册，请直接登录' });
    const user = {
      id: `u_${randomBytes(8).toString('hex')}`,
      name,
      phone,
      email: '',
      organization: String(body.organization || '').trim(),
      passwordHash: await hashPassword(password),
      createdAt: Date.now()
    };
    store.users.push(user);
    store.states[user.id] = store.states[user.id] || {};
    const token = issueToken(store, user);
    try {
      await flushSave();
    } catch (err) {
      console.error('[store] 注册落盘失败：', err.message);
      store.users = store.users.filter((u) => u.id !== user.id);
      delete store.states[user.id];
      delete store.tokens[token];
      return sendJson(res, 503, { error: '账号保存失败，请稍后重试' });
    }
    return sendJson(res, 200, { token, user: publicUser(user) });
  }

  if (pathname === '/api/auth/login' && req.method === 'POST') {
    const body = await readBody(req);
    const key = String(body.identifier || '').trim();
    if (!key || !body.password) return sendJson(res, 400, { error: '请输入账号和密码' });
    const user = store.users.find((u) => u.phone === key || (u.email && u.email.toLowerCase() === key.toLowerCase()));
    if (!user || !(await verifyPassword(body.password, user.passwordHash))) {
      return sendJson(res, 401, { error: '账号或密码错误' });
    }
    const token = issueToken(store, user);
    try {
      await flushSave();
    } catch (err) {
      console.error('[store] 登录会话落盘失败：', err.message);
      delete store.tokens[token];
      return sendJson(res, 503, { error: '登录状态保存失败，请稍后重试' });
    }
    return sendJson(res, 200, { token, user: publicUser(user) });
  }

  if (pathname === '/api/auth/logout' && req.method === 'POST') {
    const token = bearer(req);
    if (token) {
      delete store.tokens[token];
      await flushSave().catch((err) => console.error('[store] 退出登录落盘失败：', err.message));
    }
    return sendJson(res, 200, { ok: true });
  }

  if (pathname === '/api/auth/me' && req.method === 'GET') {
    const user = userByToken(store, bearer(req));
    if (!user) return sendJson(res, 401, { error: '登录状态已失效，请重新登录' });
    return sendJson(res, 200, { user: publicUser(user) });
  }

  if (pathname === '/api/auth/password' && req.method === 'POST') {
    const token = bearer(req);
    const user = userByToken(store, token);
    if (!user) return sendJson(res, 401, { error: '登录状态已失效，请重新登录' });
    const body = await readBody(req);
    const oldPassword = String(body.oldPassword || '');
    const newPassword = String(body.newPassword || '');
    if (!(await verifyPassword(oldPassword, user.passwordHash))) {
      return sendJson(res, 400, { error: '当前密码不正确' });
    }
    if (newPassword.length < 6) return sendJson(res, 400, { error: '新密码至少 6 位' });
    const prevHash = user.passwordHash;
    user.passwordHash = await hashPassword(newPassword);
    Object.keys(store.tokens).forEach((key) => {
      if (store.tokens[key].userId === user.id && key !== token) delete store.tokens[key];
    });
    try {
      await flushSave();
    } catch (err) {
      console.error('[store] 修改密码落盘失败：', err.message);
      user.passwordHash = prevHash;
      return sendJson(res, 503, { error: '密码保存失败，请稍后重试' });
    }
    return sendJson(res, 200, { ok: true });
  }

  if (pathname === '/api/state' && req.method === 'GET') {
    const user = userByToken(store, bearer(req));
    if (!user) return sendJson(res, 401, { error: '登录状态已失效，请重新登录' });
    return sendJson(res, 200, { state: store.states[user.id] || {} });
  }

  if (pathname === '/api/state' && req.method === 'PUT') {
    const user = userByToken(store, bearer(req));
    if (!user) return sendJson(res, 401, { error: '登录状态已失效，请重新登录' });
    const body = await readBody(req);
    if (body && typeof body.state === 'object' && body.state) {
      const prev = store.states[user.id];
      store.states[user.id] = body.state;
      try {
        await flushSave();
      } catch (err) {
        console.error('[store] 学习数据落盘失败：', err.message);
        if (prev === undefined) delete store.states[user.id];
        else store.states[user.id] = prev;
        return sendJson(res, 503, { error: '学习数据保存失败，请稍后重试' });
      }
    }
    return sendJson(res, 200, { ok: true });
  }

  if (pathname === '/api/users' && req.method === 'GET') {
    if (!opsOk(req)) return sendJson(res, 401, { error: '运营账号校验失败' });
    const list = store.users
      .map((u) => summarize(u, store.states[u.id] || {}))
      .sort((a, b) => (b.lastActiveAt || 0) - (a.lastActiveAt || 0));
    return sendJson(res, 200, { users: list });
  }

  if (pathname === '/api/papers' && req.method === 'GET') {
    return sendJson(res, 200, { papers: [] });
  }

  return sendJson(res, 404, { error: '接口不存在' });
}

/** 图片包：部署时把 90-图片 打成单文件，运行期按索引切片返回 */
let IMAGES = null;
async function loadImages() {
  try {
    const idx = JSON.parse(await readFile(path.join(WEB, 'images.index.json'), 'utf8'));
    const pak = path.join(WEB, 'images.pak');
    await stat(pak);
    IMAGES = { pak, files: idx.files || {} };
  } catch {
    IMAGES = null;
  }
}

const server = createServer(async (req, res) => {
  const { pathname } = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  try {
    if (pathname.startsWith('/api/')) return await handleApi(req, res, pathname);

    if (PAGES[pathname]) {
      if (await sendFile(res, path.join(WEB, PAGES[pathname]), req)) return;
    }

    if (pathname === '/demo.mp4') {
      if (await sendFile(res, path.join(WEB, 'demo.mp4'), req)) return;
    }

    const decoded = decodeURIComponent(pathname);

    if (IMAGES && decoded.startsWith('/images/')) {
      const meta = IMAGES.files[decoded.slice('/images/'.length)];
      if (meta) {
        res.writeHead(200, {
          'Content-Type': meta.t,
          'Content-Length': meta.n,
          'Cache-Control': 'public, max-age=86400'
        });
        createReadStream(IMAGES.pak, { start: meta.o, end: meta.o + meta.n - 1 }).pipe(res);
        return;
      }
    }

    for (const [prefix, dir] of DIRS) {
      if (decoded.startsWith(prefix)) {
        const rel = decoded.slice(prefix.length).replace(/\.\./g, '');
        if (await sendFile(res, path.join(WEB, dir, rel), req)) return;
        break;
      }
    }

    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('404');
  } catch (err) {
    console.error('[server]', err);
    res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('500');
  }
});

await loadImages();
server.listen(PORT, () => console.log(`知津服务端已启动：http://127.0.0.1:${PORT}`));
