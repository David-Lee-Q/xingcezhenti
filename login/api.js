/**
 * 知津自习室 · 认证接口层
 *
 * 配置 apiBase 后走真实接口；留空则自动降级为本地模拟，
 * 便于直接在浏览器打开本页体验。接口契约见文末注释。
 */
(function (global) {
  'use strict';

  var CONFIG = {
    // 留空 = 本地模拟；部署时使用同源接口
    apiBase: '/api',
    timeout: 15000,
    keys: {
      users: 'zhijin.auth.users',
      token: 'zhijin.auth.token',
      user: 'zhijin.auth.user',
      attempts: 'zhijin.auth.attempts'
    }
  };

  function ApiError(message, status) {
    var err = new Error(message);
    err.name = 'ApiError';
    err.status = status || 0;
    return err;
  }

  function storage(key, value) {
    try {
      if (value === undefined) return localStorage.getItem(key);
      if (value === null) return localStorage.removeItem(key);
      localStorage.setItem(key, value);
    } catch (e) {
      return null;
    }
  }

  function readJSON(key, fallback) {
    try {
      var raw = storage(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      return fallback;
    }
  }

  /* 口令哈希：优先 SubtleCrypto；file:// 等非安全上下文降级为轻量摘要。
     仅用于本地模拟，真实环境必须由服务端以 scrypt / bcrypt / argon2 存储。 */
  function digest(text) {
    var subtle = global.crypto && global.crypto.subtle;
    if (subtle && global.isSecureContext) {
      var bytes = new TextEncoder().encode('zhijin$' + text);
      return subtle.digest('SHA-256', bytes).then(function (buf) {
        return Array.prototype.map
          .call(new Uint8Array(buf), function (b) { return ('0' + b.toString(16)).slice(-2); })
          .join('');
      });
    }
    var h1 = 0x811c9dc5;
    var h2 = 0x1000193;
    var seed = 'zhijin$' + text;
    for (var i = 0; i < seed.length; i++) {
      h1 = (h1 ^ seed.charCodeAt(i)) * 0x01000193 >>> 0;
      h2 = (h2 + seed.charCodeAt(i) * 31) >>> 0;
    }
    return Promise.resolve(('00000000' + h1.toString(16)).slice(-8) + ('00000000' + h2.toString(16)).slice(-8));
  }

  function readUsers() { return readJSON(CONFIG.keys.users, []); }
  function writeUsers(list) { storage(CONFIG.keys.users, JSON.stringify(list)); }

  /* 清理早期演示账号（u_demo / 13800001234）在本机的残留数据 */
  (function purgeDemoAccount() {
    var users = readUsers();
    if (Array.isArray(users)) {
      var kept = users.filter(function (u) {
        return !(u && (u.id === 'u_demo' || String(u.phone) === '13800001234'));
      });
      if (kept.length !== users.length) writeUsers(kept);
    }
    var current = readJSON(CONFIG.keys.user, null);
    if (current && (current.id === 'u_demo' || String(current.phone) === '13800001234')) {
      storage(CONFIG.keys.token, null);
      storage(CONFIG.keys.user, null);
      try { sessionStorage.removeItem(CONFIG.keys.token); } catch (e) { /* 忽略 */ }
    }
  })();

  var PHONE = /^1[3-9]\d{9}$/;
  var EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  function delay(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

  function publicUser(user) {
    return { id: user.id, name: user.name, phone: user.phone, email: user.email || '', organization: user.organization || '' };
  }

  function issueSession(user, remember) {
    var token = 'demo.' + btoa(unescape(encodeURIComponent(user.id + ':' + Date.now())));
    if (remember) {
      storage(CONFIG.keys.token, token);
      storage(CONFIG.keys.user, JSON.stringify(publicUser(user)));
    }
    try {
      if (!remember) sessionStorage.setItem(CONFIG.keys.token, token);
    } catch (e) {}
    return { token: token, user: publicUser(user) };
  }

  /* 登录限流：60 秒内最多 8 次失败 */
  function guardAttempts() {
    var now = Date.now();
    var list = readJSON(CONFIG.keys.attempts, []).filter(function (t) { return now - t < 60000; });
    if (list.length >= 8) return false;
    list.push(now);
    storage(CONFIG.keys.attempts, JSON.stringify(list));
    return true;
  }

  /* ---------------- 本地模拟实现 ---------------- */

  function mock(path, options) {
    var body = options.body || {};
    return delay(420 + Math.random() * 260).then(function () {
      if (path === '/auth/login') {
        if (!guardAttempts()) throw ApiError('尝试次数过多，请 60 秒后再试', 429);
        var key = String(body.identifier || '').trim();
        if (!key || !body.password) throw ApiError('请输入账号和密码', 400);
        var user = readUsers().filter(function (u) {
          return u.phone === key || (u.email && u.email.toLowerCase() === key.toLowerCase());
        })[0];
        return digest(String(body.password)).then(function (hash) {
          if (!user || user.passwordHash !== hash) throw ApiError('账号或密码错误', 401);
          storage(CONFIG.keys.attempts, JSON.stringify([]));
          return issueSession(user, body.remember !== false);
        });
      }

      if (path === '/auth/register') {
        var phone = String(body.phone || '').trim();
        if (!PHONE.test(phone)) throw ApiError('请输入有效的 11 位手机号', 400);
        if (!body.name || !String(body.name).trim()) throw ApiError('请输入姓名', 400);
        if (!body.password || String(body.password).length < 6) throw ApiError('密码长度至少 6 位', 400);
        var users = readUsers();
        if (users.some(function (u) { return u.phone === phone; })) {
          throw ApiError('该手机号已注册，请直接登录', 409);
        }
        return digest(String(body.password)).then(function (hash) {
          var fresh = readUsers();
          if (fresh.some(function (u) { return u.phone === phone; })) {
            throw ApiError('该手机号已注册，请直接登录', 409);
          }
          var user = {
            id: 'u_' + Date.now().toString(36),
            name: String(body.name).trim(),
            phone: phone,
            email: '',
            organization: String(body.organization || '').trim(),
            passwordHash: hash,
            createdAt: Date.now()
          };
          fresh.push(user);
          writeUsers(fresh);
          return issueSession(user, true);
        });
      }

      if (path === '/auth/logout') {
        storage(CONFIG.keys.token, null);
        storage(CONFIG.keys.user, null);
        try { sessionStorage.removeItem(CONFIG.keys.token); } catch (e) {}
        return { ok: true };
      }

      if (path === '/auth/me') {
        var cached = readJSON(CONFIG.keys.user, null);
        if (!cached) throw ApiError('登录状态已失效，请重新登录', 401);
        return { user: cached };
      }

      if (path === '/auth/forgot-password') {
        return { ok: true, message: '如果账号存在，重置链接已发送' };
      }

      throw ApiError('接口不存在', 404);
    });
  }

  /* ---------------- 请求分发 ---------------- */

  function defaultMessage(status) {
    if (status === 400) return '提交内容有误，请检查后重试';
    if (status === 401) return '账号或密码错误';
    if (status === 409) return '该手机号已注册，请直接登录';
    if (status === 429) return '操作过于频繁，请稍后再试';
    return '服务暂时不可用，请稍后重试';
  }

  function request(path, options) {
    options = options || {};
    if (!CONFIG.apiBase) return mock(path, options);

    var controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var timer = controller ? setTimeout(function () { controller.abort(); }, CONFIG.timeout) : null;
    var headers = { 'Content-Type': 'application/json' };
    var token = storage(CONFIG.keys.token);
    if (token) headers.Authorization = 'Bearer ' + token;

    return fetch(CONFIG.apiBase + path, {
      method: options.method || 'POST',
      headers: headers,
      body: options.body ? JSON.stringify(options.body) : undefined,
      signal: controller ? controller.signal : undefined
    })
      .then(function (res) {
        return res.json().catch(function () { return {}; }).then(function (data) {
          if (!res.ok) throw ApiError(data.error || defaultMessage(res.status), res.status);
          if (data && data.token && data.user) {
            storage(CONFIG.keys.token, data.token);
            storage(CONFIG.keys.user, JSON.stringify(data.user));
          }
          return data;
        });
      })
      .catch(function (err) {
        if (err && err.name === 'AbortError') throw ApiError('请求超时，请检查网络后重试', 0);
        if (err && err.name === 'ApiError') throw err;
        throw ApiError('网络异常，请稍后重试', 0);
      })
      .then(function (data) {
        if (timer) clearTimeout(timer);
        return data;
      }, function (err) {
        if (timer) clearTimeout(timer);
        throw err;
      });
  }

  var AuthAPI = {
    config: CONFIG,
    isMock: function () { return !CONFIG.apiBase; },
    isValidPhone: function (v) { return PHONE.test(String(v || '').trim()); },
    isValidEmail: function (v) { return EMAIL.test(String(v || '').trim()); },
    login: function (payload) { return request('/auth/login', { body: payload }); },
    register: function (payload) { return request('/auth/register', { body: payload }); },
    logout: function () { return request('/auth/logout', { body: {} }); },
    me: function () { return request('/auth/me', { method: 'GET' }); },
    forgotPassword: function (payload) { return request('/auth/forgot-password', { body: payload }); },
    currentUser: function () { return readJSON(CONFIG.keys.user, null); }
  };

  global.AuthAPI = AuthAPI;

  /*
   * 接口契约（配置 apiBase 后生效）
   * POST /auth/login            {identifier,password,remember} -> {token,user}
   * POST /auth/register         {name,phone,password,organization} -> {token,user}
   * POST /auth/logout           {} -> {ok:true}
   * GET  /auth/me               -> {user}
   * POST /auth/forgot-password  {identifier} -> {ok:true,message}
   * 状态码：200/201 成功；400 校验失败；401 账号或密码错误；409 已注册；429 限流
   * 错误体：{ "error": "可读文案" }
   */
})(window);
