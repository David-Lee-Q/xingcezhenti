/* 知津自习室 · 学习记录云端同步 */
(function () {
  'use strict';

  var TOKEN_KEY = 'zhijin.auth.token';
  var STUDY_KEY = 'zhijin-study-v1';
  var SYNC_KEY = 'zhijin.sync.at';

  var timer = null;
  var pushing = false;
  var lastState = '';

  function readToken() {
    try { return localStorage.getItem(TOKEN_KEY) || ''; } catch (e) { return ''; }
  }

  function readStudy() {
    try { return JSON.parse(localStorage.getItem(STUDY_KEY) || '{}') || {}; } catch (e) { return {}; }
  }

  function writeStudy(value) {
    try { localStorage.setItem(STUDY_KEY, JSON.stringify(value)); } catch (e) { /* 忽略 */ }
  }

  function merge(local, remote) {
    if (!remote || typeof remote !== 'object') return local;
    var out = Object.assign({}, remote, local);
    var localAnswers = local.answers || {};
    var remoteAnswers = remote.answers || {};
    var answers = {};

    Object.keys(remoteAnswers).forEach(function (id) { answers[id] = remoteAnswers[id]; });
    Object.keys(localAnswers).forEach(function (id) {
      var mine = localAnswers[id] || {};
      var theirs = answers[id];
      if (!theirs || (Number(mine.updatedAt) || 0) >= (Number(theirs.updatedAt) || 0)) {
        answers[id] = mine;
      }
    });
    out.answers = answers;

    var favorites = {};
    (remote.favorites || []).concat(local.favorites || []).forEach(function (id) { favorites[id] = true; });
    out.favorites = Object.keys(favorites);

    var localTasks = local.tasks || [];
    if (!localTasks.length && remote.tasks) out.tasks = remote.tasks;

    return out;
  }

  function push(state) {
    var token = readToken();
    if (!token) return;
    var serialized = JSON.stringify(state);
    if (serialized === lastState) return;
    lastState = serialized;
    pushing = true;
    fetch('/api/state', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
      body: JSON.stringify({ state: state, updatedAt: Date.now() })
    })
      .then(function (res) { return res.ok ? res.json() : null; })
      .then(function (data) {
        if (data && data.updatedAt) {
          try { localStorage.setItem(SYNC_KEY, String(data.updatedAt)); } catch (e) { /* 忽略 */ }
        }
      })
      .catch(function () { /* 离线时静默失败 */ })
      .then(function () { pushing = false; });
  }

  function schedulePush() {
    clearTimeout(timer);
    timer = setTimeout(function () {
      var state = readStudy();
      delete state.syncAt;
      push(state);
    }, 800);
  }

  function pull() {
    var token = readToken();
    if (!token) return;
    fetch('/api/state', { headers: { Authorization: 'Bearer ' + token } })
      .then(function (res) { return res.ok ? res.json() : null; })
      .then(function (data) {
        if (!data) return;
        var local = readStudy();
        var merged = merge(local, data.state);
        var remoteAt = Number(data.updatedAt) || 0;
        var localAt = Number(merged.syncAt) || 0;
        merged.syncAt = Math.max(remoteAt, localAt, Date.now());
        writeStudy(merged);
        lastState = '';
        push(merged);
      })
      .catch(function () { /* 离线时使用本地数据 */ });
  }

  pull();

  window.addEventListener('online', pull);
  window.addEventListener('focus', function () {
    if (!pushing) pull();
  });
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible' && !pushing) pull();
  });

  window.addEventListener('storage', function (event) {
    if (event.key === STUDY_KEY || event.key === TOKEN_KEY) schedulePush();
  });

  setInterval(function () {
    if (!pushing) schedulePush();
  }, 15000);
})();
