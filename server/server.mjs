import http from 'node:http';
import crypto from 'node:crypto';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { createReadStream } from 'node:fs';
import { pipeline } from 'node:stream/promises';
import { extname, join } from 'node:path';
import { tmpdir } from 'node:os';

const mime = {'.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json',
  '.webmanifest':'application/manifest+json','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg',
  '.svg':'image/svg+xml','.wasm':'application/wasm','.wav':'audio/wav','.txt':'text/plain','.webp':'image/webp',
  '.ico':'image/x-icon','.woff2':'font/woff2','.glb':'model/gltf-binary'};

// HTML 在运行时读取；mapped directories 由网关直出
const routes = new Map(JSON.parse(await readFile(new URL('./static-routes.json', import.meta.url), 'utf8')));
const imageIndex = JSON.parse(await readFile(new URL('./images.index.json', import.meta.url), 'utf8'));
const pakFile = new URL('./images.pak', import.meta.url);
const pages = new Map();
for (const route of routes.values()) {
  if (route.html && !pages.has(route.html)) {
    pages.set(route.html, await readFile(new URL(`./html/${route.html.split('/').map(encodeURIComponent).join('/')}`, import.meta.url)));
  }
}

/* ---------------- 账号与云端数据 ---------------- */

const DATA_DIR = process.env.DATA_DIR || join(tmpdir(), 'zhijin-data');
const OPS_USER = process.env.OPS_USER || 'demo';
const OPS_PASS = process.env.OPS_PASS || 'zhijin-demo';
const TOKEN_TTL = 30 * 24 * 3600 * 1000;
const MAX_BODY = 6 * 1024 * 1024;

const storeCache = new Map();

/* 外部持久化存储（免费匿名 JSON 存储：mantledb.sh），密钥与地址通过环境变量注入 */
const STORE_URL = process.env.STORE_URL || '';
const STORE_SECRET = process.env.STORE_SECRET || '';
const REMOTE = Boolean(STORE_URL && STORE_SECRET);
let remoteCache = null;
let remoteAt = 0;

function storeKey() {
  return crypto.scryptSync(STORE_SECRET, 'zhijin-store-v1', 32);
}

function encryptDoc(doc) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', storeKey(), iv);
  const data = Buffer.concat([cipher.update(JSON.stringify(doc), 'utf8'), cipher.final()]);
  return {
    v: 1,
    iv: iv.toString('base64'),
    tag: cipher.getAuthTag().toString('base64'),
    data: data.toString('base64')
  };
}

function decryptDoc(raw) {
  if (!raw || !raw.data) return {};
  const decipher = crypto.createDecipheriv('aes-256-gcm', storeKey(), Buffer.from(raw.iv, 'base64'));
  decipher.setAuthTag(Buffer.from(raw.tag, 'base64'));
  const plain = Buffer.concat([decipher.update(Buffer.from(raw.data, 'base64')), decipher.final()]);
  return JSON.parse(plain.toString('utf8'));
}

async function readRemote(force) {
  if (!force && remoteCache && Date.now() - remoteAt < 2000) return remoteCache;
  const res = await fetch(STORE_URL, { cache: 'no-store' });
  if (res.status === 404) {
    remoteCache = {};
    remoteAt = Date.now();
    return remoteCache;
  }
  if (!res.ok) throw new Error('远程存储读取失败 HTTP ' + res.status);
  remoteCache = decryptDoc(await res.json());
  remoteAt = Date.now();
  return remoteCache;
}

async function writeRemote(doc) {
  const res = await fetch(STORE_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(encryptDoc(doc))
  });
  if (!res.ok) throw new Error('远程存储写入失败 HTTP ' + res.status);
  remoteCache = doc;
  remoteAt = Date.now();
}

async function loadStore(name) {
  if (REMOTE) {
    try {
      const doc = await readRemote(false);
      return doc[name] ?? null;
    } catch (error) {
      return remoteCache ? (remoteCache[name] ?? null) : null;
    }
  }
  if (storeCache.has(name)) return storeCache.get(name);
  let value = null;
  try {
    value = JSON.parse(await readFile(join(DATA_DIR, name + '.json'), 'utf8'));
  } catch {
    value = null;
  }
  storeCache.set(name, value);
  return value;
}

async function saveStore(name, value) {
  if (REMOTE) {
    const doc = await readRemote(true);
    doc[name] = value;
    await writeRemote(doc);
    return;
  }
  storeCache.set(name, value);
  await mkdir(DATA_DIR, { recursive: true });
  await writeFile(join(DATA_DIR, name + '.json'), JSON.stringify(value));
}

function sendJson(res, status, payload) {
  const body = Buffer.from(JSON.stringify(payload));
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'Content-Length': String(body.length),
    'X-Content-Type-Options': 'nosniff'
  }).end(body);
}

function apiError(message, status) {
  const err = new Error(message);
  err.status = status;
  err.expose = true;
  return err;
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY) {
        reject(apiError('提交内容过大', 413));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        resolve(chunks.length ? JSON.parse(Buffer.concat(chunks).toString('utf8')) : {});
      } catch {
        reject(apiError('请求格式有误', 400));
      }
    });
    req.on('error', reject);
  });
}

function hashPassword(password, salt) {
  return crypto.scryptSync(password, salt, 32).toString('hex');
}

function dayKeyOf(value) {
  const d = new Date(Number(value));
  if (isNaN(d.getTime())) return '';
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

function streakOf(days) {
  let streak = 0;
  const cursor = new Date();
  if (!days.has(dayKeyOf(cursor.getTime()))) cursor.setDate(cursor.getDate() - 1);
  while (days.has(dayKeyOf(cursor.getTime()))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

function publicUser(user) {
  return { id: user.id, name: user.name, phone: user.phone, email: user.email || '', organization: user.organization || '' };
}

function newToken() {
  return crypto.randomBytes(24).toString('hex');
}

async function requireUser(req) {
  const token = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '').trim();
  const sessions = (await loadStore('sessions')) || {};
  const session = token ? sessions[token] : null;
  if (!session || session.exp < Date.now()) throw apiError('登录状态已失效，请重新登录', 401);
  const users = (await loadStore('users')) || [];
  const user = users.find((u) => u.id === session.userId);
  if (!user) throw apiError('账号不存在，请重新登录', 401);
  return { user, token, sessions };
}

function sanitizePaper(raw, index) {
  if (!raw || typeof raw !== 'object') return null;
  const title = String(raw.title || '').trim().slice(0, 160);
  if (!title) return null;
  const moduleName = String(raw.moduleName || '').trim().slice(0, 20) || '其他';
  const kps = Array.isArray(raw.kps)
    ? raw.kps.slice(0, 12).map((k) => ({ name: String(k && k.name || '').slice(0, 30), count: Math.max(0, Number(k && k.count) || 0) }))
    : [];
  return {
    id: String(raw.id || `up_${Date.now().toString(36)}_${index}`).slice(0, 60),
    title,
    moduleId: String(raw.moduleId || '').slice(0, 30),
    moduleName,
    region: String(raw.region || '其他').slice(0, 30),
    year: Math.max(0, Number(raw.year) || 0),
    type: String(raw.type || '上传').slice(0, 20),
    questions: Math.max(0, Number(raw.questions) || 0),
    kps,
    file: String(raw.file || '').slice(0, 200),
    practice: Math.max(0, Number(raw.practice) || 0),
    accuracy: Math.max(0, Math.min(100, Number(raw.accuracy) || 0)),
    uploadedAt: Date.now()
  };
}

async function handleApi(req, res, pathname) {
  try {
    if (pathname === '/api/health') {
      return sendJson(res, 200, { ok: true, time: Date.now() });
    }

    if (pathname === '/api/store-check') {
      if (!REMOTE) return sendJson(res, 200, { remote: false });
      try {
        const res2 = await fetch(STORE_URL, { cache: 'no-store' });
        return sendJson(res, 200, { remote: true, status: res2.status });
      } catch (error) {
        return sendJson(res, 200, { remote: true, error: String((error && error.message) || error) });
      }
    }

    if (pathname === '/api/auth/register' && req.method === 'POST') {
      const body = await readBody(req);
      const name = String(body.name || '').trim().slice(0, 24);
      const phone = String(body.phone || '').trim();
      const password = String(body.password || '');
      const organization = String(body.organization || '').trim().slice(0, 40);
      if (!name) throw apiError('请填写昵称', 400);
      if (!/^1[3-9]\d{9}$/.test(phone)) throw apiError('手机号格式不正确', 400);
      if (password.length < 6) throw apiError('密码至少 6 位', 400);

      const users = (await loadStore('users')) || [];
      if (users.some((u) => u.phone === phone)) throw apiError('该手机号已注册，请直接登录', 409);

      const salt = crypto.randomBytes(12).toString('hex');
      const user = {
        id: 'u_' + crypto.randomBytes(8).toString('hex'),
        name, phone, email: '', organization,
        salt,
        passwordHash: hashPassword(password, salt),
        createdAt: Date.now()
      };
      users.push(user);
      await saveStore('users', users);

      const sessions = (await loadStore('sessions')) || {};
      const token = newToken();
      sessions[token] = { userId: user.id, exp: Date.now() + TOKEN_TTL };
      await saveStore('sessions', sessions);
      return sendJson(res, 200, { token, user: publicUser(user) });
    }

    if (pathname === '/api/auth/login' && req.method === 'POST') {
      const body = await readBody(req);
      const identifier = String(body.identifier || '').trim();
      const password = String(body.password || '');
      const users = (await loadStore('users')) || [];
      const user = users.find((u) => u.phone === identifier || (u.email && u.email === identifier));
      if (!user || !password) throw apiError('账号或密码错误', 401);
      const hash = hashPassword(password, user.salt);
      const ok = hash.length === user.passwordHash.length &&
        crypto.timingSafeEqual(Buffer.from(hash), Buffer.from(user.passwordHash));
      if (!ok) throw apiError('账号或密码错误', 401);

      const sessions = (await loadStore('sessions')) || {};
      const token = newToken();
      sessions[token] = { userId: user.id, exp: Date.now() + TOKEN_TTL };
      await saveStore('sessions', sessions);
      return sendJson(res, 200, { token, user: publicUser(user) });
    }

    if (pathname === '/api/auth/logout' && req.method === 'POST') {
      const token = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '').trim();
      const sessions = (await loadStore('sessions')) || {};
      if (token && sessions[token]) {
        delete sessions[token];
        await saveStore('sessions', sessions);
      }
      return sendJson(res, 200, { ok: true });
    }

    if (pathname === '/api/auth/me' && req.method === 'GET') {
      const { user } = await requireUser(req);
      return sendJson(res, 200, { user: publicUser(user) });
    }

    if (pathname === '/api/auth/password' && req.method === 'POST') {
      const { user, token, sessions } = await requireUser(req);
      const body = await readBody(req);
      const oldPassword = String(body.oldPassword || '');
      const newPassword = String(body.newPassword || '');
      if (hashPassword(oldPassword, user.salt) !== user.passwordHash) throw apiError('当前密码不正确', 400);
      if (newPassword.length < 6) throw apiError('新密码至少 6 位', 400);
      if (newPassword === oldPassword) throw apiError('新密码不能与当前密码相同', 400);
      user.salt = crypto.randomBytes(16).toString('hex');
      user.passwordHash = hashPassword(newPassword, user.salt);
      const users = (await loadStore('users')) || [];
      const index = users.findIndex((item) => item.id === user.id);
      if (index >= 0) users[index] = user;
      await saveStore('users', users);
      Object.keys(sessions).forEach((key) => {
        if (key !== token) delete sessions[key];
      });
      await saveStore('sessions', sessions);
      return sendJson(res, 200, { ok: true });
    }

    if (pathname === '/api/auth/forgot-password' && req.method === 'POST') {
      return sendJson(res, 200, { ok: true, message: '如果账号存在，重置链接已发送' });
    }

    if (pathname === '/api/state' && req.method === 'GET') {
      const { user } = await requireUser(req);
      const states = (await loadStore('states')) || {};
      const record = states[user.id] || null;
      return sendJson(res, 200, record ? { state: record.state, updatedAt: record.updatedAt } : { state: null, updatedAt: 0 });
    }

    if (pathname === '/api/state' && req.method === 'PUT') {
      const { user } = await requireUser(req);
      const body = await readBody(req);
      const states = (await loadStore('states')) || {};
      const incomingUpdated = Number(body.updatedAt) || 0;
      const current = states[user.id];
      if (current && current.updatedAt > incomingUpdated) {
        return sendJson(res, 200, { ok: true, updatedAt: current.updatedAt, conflict: true, state: current.state });
      }
      states[user.id] = { state: body.state || {}, updatedAt: incomingUpdated || Date.now() };
      await saveStore('states', states);
      return sendJson(res, 200, { ok: true, updatedAt: states[user.id].updatedAt });
    }

    if (pathname === '/api/users' && req.method === 'GET') {
      if (String(req.headers['x-ops-user'] || '') !== OPS_USER ||
          String(req.headers['x-ops-pass'] || '') !== OPS_PASS) {
        throw apiError('运营账号校验失败', 401);
      }
      const users = (await loadStore('users')) || [];
      const states = (await loadStore('states')) || {};
      const list = users.map((user) => {
        const record = states[user.id] || {};
        const state = record.state || {};
        const answers = state.answers || {};
        const ids = Object.keys(answers);
        const days = new Set();
        let correct = 0;
        let lastAt = 0;
        ids.forEach((qid) => {
          const item = answers[qid] || {};
          if (item.correct) correct += 1;
          const ts = Number(item.updatedAt) || 0;
          if (ts) {
            lastAt = Math.max(lastAt, ts);
            const key = dayKeyOf(ts);
            if (key) days.add(key);
          }
        });
        return {
          id: user.id,
          name: user.name,
          phone: user.phone,
          organization: user.organization || '',
          createdAt: user.createdAt || 0,
          total: ids.length,
          accuracy: ids.length ? Math.round((correct / ids.length) * 100) : 0,
          streak: streakOf(days),
          studyDays: days.size,
          favorites: Array.isArray(state.favorites) ? state.favorites.length : 0,
          target: Number(state.dailyTarget) || 40,
          lastActiveAt: lastAt || Number(record.updatedAt) || 0
        };
      }).sort((a, b) => b.createdAt - a.createdAt);
      return sendJson(res, 200, { users: list, total: list.length });
    }

    if (pathname === '/api/papers' && req.method === 'GET') {
      const papers = (await loadStore('papers')) || [];
      return sendJson(res, 200, { papers });
    }

    if (pathname === '/api/papers' && req.method === 'POST') {
      if (String(req.headers['x-ops-user'] || '') !== OPS_USER ||
          String(req.headers['x-ops-pass'] || '') !== OPS_PASS) {
        throw apiError('运营账号校验失败', 401);
      }
      const body = await readBody(req);
      const incoming = Array.isArray(body.papers) ? body.papers.slice(0, 200) : [];
      if (!incoming.length) throw apiError('没有可导入的试卷', 400);

      const papers = (await loadStore('papers')) || [];
      let added = 0;
      incoming.forEach((raw, index) => {
        const paper = sanitizePaper(raw, index);
        if (!paper) return;
        const exist = papers.findIndex((p) => p.id === paper.id ||
          (p.title === paper.title && p.moduleName === paper.moduleName));
        if (exist >= 0) papers[exist] = Object.assign({}, papers[exist], paper);
        else papers.push(paper);
        added += 1;
      });
      await saveStore('papers', papers);
      return sendJson(res, 200, { ok: true, added, total: papers.length });
    }

    throw apiError('接口不存在', 404);
  } catch (error) {
    return sendJson(res, error.status || 500, { error: error.expose ? error.message : '服务暂时不可用' });
  }
}

/* ---------------- 静态服务 ---------------- */

const server = http.createServer(async (request, response) => {
  if (!['GET', 'HEAD', 'POST', 'PUT'].includes(request.method)) {
    response.writeHead(405, { Allow: 'GET, HEAD, POST, PUT' }).end();
    return;
  }
  try {
    const queryAt = request.url.indexOf('?');
    const pathname = decodeURIComponent(queryAt < 0 ? request.url : request.url.slice(0, queryAt));
    if (pathname.includes('\0') || pathname.includes('\\')
        || pathname.split('/').some(part => part === '..')) {
      response.writeHead(403).end();
      return;
    }

    if (pathname.startsWith('/api/')) {
      await handleApi(request, response, pathname);
      return;
    }

    if (request.method !== 'GET' && request.method !== 'HEAD') {
      response.writeHead(405, { Allow: 'GET, HEAD' }).end();
      return;
    }

    const target = routes.get(pathname);
    if (!target) {
      const image = imageIndex[pathname];
      if (image) {
        response.writeHead(200, {
          'Content-Type': mime[extname(pathname).toLowerCase()] || 'application/octet-stream',
          'Cache-Control': 'public, max-age=86400',
          'Content-Length': String(image.size),
          'X-Content-Type-Options': 'nosniff',
        });
        if (request.method === 'HEAD') response.end();
        else pipeline(createReadStream(pakFile, { start: image.offset, end: image.offset + image.size - 1 }), response)
          .catch(() => response.destroy());
        return;
      }
      response.writeHead(404).end();
      return;
    }
    if (target.html) {
      const body = pages.get(target.html);
      response.writeHead(200, {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-store',
        'Content-Length': String(body.length),
        'X-Content-Type-Options': 'nosniff',
      }).end(request.method === 'HEAD' ? undefined : body);
      return;
    }
    if (target.file) {
      const file = new URL(`./html/${target.file.split('/').map(encodeURIComponent).join('/')}`, import.meta.url);
      response.writeHead(200, {'Content-Type': mime[extname(target.file).toLowerCase()] || 'application/octet-stream',
        'Cache-Control': 'no-cache'});
      if (request.method === 'HEAD') response.end();
      else pipeline(createReadStream(file), response).catch(() => response.destroy());
      return;
    }
    response.writeHead(404).end();
  } catch (error) {
    response.writeHead(error instanceof URIError ? 400 : 500).end();
  }
});

server.listen(Number(process.env.PORT || 8000), '0.0.0.0', () => {
  console.log(`Static service listening on ${server.address().port}`);
});
