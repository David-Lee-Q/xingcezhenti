(function () {
  'use strict';

  var AUTH_USER_KEY = 'zhijin.auth.user';
  var AUTH_TOKEN_KEY = 'zhijin.auth.token';
  var AUTH_USERS_KEY = 'zhijin.auth.users';
  var STUDY_KEY = 'zhijin-study-v1';

  var MODULES = [
    { id: 'politics', name: '政治理论' },
    { id: 'common', name: '常识判断' },
    { id: 'verbal', name: '言语理解' },
    { id: 'math', name: '数量关系' },
    { id: 'logic', name: '判断推理' },
    { id: 'data', name: '资料分析' }
  ];

  var ICON = {
    user: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="8.5" r="3.6"/><path d="M4.8 20c.9-3.6 3.7-5.6 7.2-5.6s6.3 2 7.2 5.6"/></svg>',
    plan: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M8 3.5v3M16 3.5v3M3.5 10h17"/></svg>',
    chart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 19V9M9.4 19V5M14.8 19v-7M20 19v-4"/></svg>',
    exit: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M14.5 5.5H18a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-3.5"/><path d="M10 8.5 6 12l4 3.5M6 12h9"/></svg>',
    login: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M9.5 5.5H6a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3.5"/><path d="M14 8.5 18 12l-4 3.5M18 12H9"/></svg>'
  };

  function readJSON(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function currentUser() {
    var user = readJSON(AUTH_USER_KEY, null);
    if (!user || !user.name) return null;
    return user;
  }

  function maskPhone(phone) {
    if (!phone) return '';
    var digits = String(phone).replace(/\D/g, '');
    if (digits.length !== 11) return phone;
    return digits.slice(0, 3) + '****' + digits.slice(7);
  }

  function dayKey(iso) {
    var d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
  }

  function collectMetrics() {
    var study = readJSON(STUDY_KEY, {}) || {};
    var answers = study.answers || {};
    var ids = Object.keys(answers);
    var total = ids.length;
    var correct = 0;
    var seconds = 0;
    var days = {};
    var perModule = {};

    ids.forEach(function (id) {
      var a = answers[id] || {};
      if (a.correct) correct += 1;
      seconds += Number(a.elapsed) || 0;
      var dk = dayKey(a.updatedAt);
      if (dk) days[dk] = true;
      var mid = a.moduleId || 'unknown';
      if (!perModule[mid]) perModule[mid] = { total: 0, correct: 0 };
      perModule[mid].total += 1;
      if (a.correct) perModule[mid].correct += 1;
    });

    var dayList = Object.keys(days).sort();
    var streak = 0;
    if (dayList.length) {
      var cursor = new Date();
      var todayKey = dayKey(cursor.toISOString());
      cursor.setDate(cursor.getDate() - 1);
      var yesterdayKey = dayKey(cursor.toISOString());
      var start = days[todayKey] ? todayKey : (days[yesterdayKey] ? yesterdayKey : null);
      if (start) {
        var probe = new Date(start.replace(/-/g, '/'));
        while (days[dayKey(probe.toISOString())]) {
          streak += 1;
          probe.setDate(probe.getDate() - 1);
        }
      }
    }

    return {
      total: total,
      correct: correct,
      accuracy: total ? Math.round((correct / total) * 100) : 0,
      minutes: seconds > 0 ? Math.max(1, Math.round(seconds / 60)) : 0,
      streak: streak,
      studyDays: dayList.length,
      favorites: (study.favorites || []).length,
      perModule: perModule
    };
  }

  function el(tag, cls, html) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (html != null) node.innerHTML = html;
    return node;
  }

  var toastTimer = null;
  function toast(text) {
    var old = document.querySelector('.acct-toast');
    if (old) old.remove();
    var node = el('div', 'acct-toast', text);
    document.body.appendChild(node);
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      if (node.parentNode) node.remove();
    }, 2400);
  }

  /* ---------------- 头像 ---------------- */

  var avatarBtn = null;

  function buildAvatar() {
    if (avatarBtn) return avatarBtn;
    var btn = el('button', 'acct-avatar');
    btn.type = 'button';
    btn.id = 'acctAvatar';
    btn.setAttribute('aria-haspopup', 'menu');
    btn.setAttribute('aria-expanded', 'false');
    btn.addEventListener('click', function (event) {
      event.stopPropagation();
      toggleMenu();
    });
    avatarBtn = btn;
    return btn;
  }

  function paintAvatar() {
    var btn = buildAvatar();
    var user = currentUser();
    if (user) {
      btn.classList.remove('is-guest');
      btn.innerHTML = (user.name || '知').trim().charAt(0) + '<i class="acct-dot"></i>';
      btn.setAttribute('aria-label', '账号菜单：' + user.name);
      btn.title = user.name;
    } else {
      btn.classList.add('is-guest');
      btn.innerHTML = ICON.user + '<i class="acct-dot"></i>';
      btn.setAttribute('aria-label', '登录或注册');
      btn.title = '未登录';
    }
  }

  function mount() {
    var actions = document.querySelector('.topbar-actions');
    if (!actions) return false;
    var btn = buildAvatar();
    paintAvatar();
    if (btn.parentNode !== actions) actions.appendChild(btn);
    return true;
  }

  /* ---------------- 下拉菜单 ---------------- */

  var menuNode = null;

  function closeMenu() {
    if (!menuNode) return;
    menuNode.remove();
    menuNode = null;
    if (avatarBtn) avatarBtn.setAttribute('aria-expanded', 'false');
  }

  function menuItem(icon, label, onClick, extraClass) {
    var item = el('button', extraClass || '', icon + '<span>' + label + '</span>');
    item.type = 'button';
    item.setAttribute('role', 'menuitem');
    item.addEventListener('click', function (event) {
      event.stopPropagation();
      closeMenu();
      onClick();
    });
    return item;
  }

  function goToView(label) {
    var buttons = document.querySelectorAll('nav button');
    for (var i = 0; i < buttons.length; i++) {
      if (buttons[i].textContent.trim().indexOf(label) >= 0) {
        buttons[i].click();
        return true;
      }
    }
    return false;
  }

  function toggleMenu() {
    if (menuNode) {
      closeMenu();
      return;
    }
    var user = currentUser();
    var menu = el('div', 'acct-menu');
    menu.setAttribute('role', 'menu');
    menu.id = 'acctMenu';

    var head = el('div', 'acct-menu-head');
    head.innerHTML = user
      ? '<strong>' + escapeHtml(user.name) + '</strong><span>' + escapeHtml(maskPhone(user.phone)) + (user.organization ? ' · ' + escapeHtml(user.organization) : '') + '</span>'
      : '<strong>未登录</strong><span>登录后可同步练习记录</span>';
    menu.appendChild(head);

    if (user) {
      menu.appendChild(menuItem(ICON.user, '个人中心', openProfile));
      menu.appendChild(menuItem(ICON.plan, '学习计划', function () { goToView('学习计划'); }));
      menu.appendChild(menuItem(ICON.chart, '数据中心', function () { goToView('数据中心'); }));
      menu.appendChild(el('div', 'acct-sep'));
      menu.appendChild(menuItem(ICON.exit, '退出登录', logout, 'acct-danger'));
    } else {
      menu.appendChild(menuItem(ICON.user, '个人中心', openProfile));
      menu.appendChild(el('div', 'acct-sep'));
      menu.appendChild(menuItem(ICON.login, '登录 / 注册', function () {
        location.href = '/login';
      }));
    }

    document.body.appendChild(menu);
    menuNode = menu;

    var rect = avatarBtn.getBoundingClientRect();
    var width = menu.offsetWidth;
    var height = menu.offsetHeight;
    var left = Math.min(rect.right - width, window.innerWidth - width - 12);
    var top = rect.bottom + 10;
    if (top + height > window.innerHeight - 12) top = Math.max(12, rect.top - height - 10);
    menu.style.left = Math.max(12, left) + 'px';
    menu.style.top = top + 'px';

    avatarBtn.setAttribute('aria-expanded', 'true');
    var first = menu.querySelector('button');
    if (first) first.focus();
  }

  function escapeHtml(text) {
    return String(text == null ? '' : text).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* ---------------- 个人中心 ---------------- */

  var overlayNode = null;

  function closeProfile() {
    if (!overlayNode) return;
    overlayNode.remove();
    overlayNode = null;
    document.removeEventListener('keydown', onProfileKeydown);
    if (avatarBtn && avatarBtn.focus) avatarBtn.focus();
  }

  function onProfileKeydown(event) {
    if (event.key === 'Escape') closeProfile();
  }

  function statBlock(value, label) {
    var node = el('div', 'acct-stat');
    node.innerHTML = '<b>' + value + '</b><span>' + label + '</span>';
    return node;
  }

  function openProfile() {
    if (overlayNode) return;
    var user = currentUser();
    var m = collectMetrics();

    var overlay = el('div', 'acct-overlay');
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-labelledby', 'acctProfileTitle');

    var modal = el('div', 'acct-modal');

    var head = el('div', 'acct-modal-head');
    head.innerHTML =
      '<span class="acct-big">' + escapeHtml((user && user.name ? user.name : '知').charAt(0)) + '</span>' +
      '<div><h2 id="acctProfileTitle">' + escapeHtml(user ? user.name : '未登录') + '</h2>' +
      '<p>' + (user
        ? escapeHtml(maskPhone(user.phone)) + (user.organization ? ' · ' + escapeHtml(user.organization) : '')
        : '登录后可保存资料与练习记录') + '</p></div>';
    var closeBtn = el('button', 'acct-close', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>');
    closeBtn.type = 'button';
    closeBtn.setAttribute('aria-label', '关闭个人中心');
    closeBtn.addEventListener('click', closeProfile);
    head.appendChild(closeBtn);
    modal.appendChild(head);

    /* 学习档案 */
    modal.appendChild(el('h3', 'acct-section-title', '学习档案'));
    var stats = el('div', 'acct-stats');
    stats.appendChild(statBlock(m.total, '累计答题'));
    stats.appendChild(statBlock(m.accuracy + '%', '总正确率'));
    stats.appendChild(statBlock(m.streak + ' 天', '连续学习'));
    stats.appendChild(statBlock(m.minutes + ' 分', '累计用时'));
    modal.appendChild(stats);

    /* 模块掌握 */
    modal.appendChild(el('h3', 'acct-section-title', '模块掌握'));
    var modules = el('div', 'acct-modules');
    MODULES.forEach(function (mod) {
      var rec = m.perModule[mod.id] || { total: 0, correct: 0 };
      var rate = rec.total ? Math.round((rec.correct / rec.total) * 100) : 0;
      var row = el('div', 'acct-module');
      row.innerHTML = '<span>' + mod.name + '</span>' +
        '<span class="acct-bar"><i style="width:' + (rec.total ? Math.max(4, rate) : 0) + '%"></i></span>' +
        '<em>' + (rec.total ? rate + '%' : '未练') + '</em>';
      modules.appendChild(row);
    });
    modal.appendChild(modules);

    /* 资料 */
    modal.appendChild(el('h3', 'acct-section-title', '个人资料'));
    var fields = el('div', 'acct-fields');

    var nameField = fieldInput('acctName', '昵称', user ? user.name : '', false);
    var phoneField = fieldInput('acctPhone', '手机号', user ? maskPhone(user.phone) : '未绑定', true);
    var orgField = fieldInput('acctOrg', '院系 / 组织', user && user.organization ? user.organization : '', false);
    fields.appendChild(nameField.wrap);
    fields.appendChild(phoneField.wrap);
    fields.appendChild(orgField.wrap);
    modal.appendChild(fields);

    var actions = el('div', 'acct-actions');
    var saveBtn = el('button', 'acct-btn primary', '保存资料');
    saveBtn.type = 'button';
    saveBtn.disabled = !user;
    saveBtn.addEventListener('click', function () {
      if (!user) return;
      var name = nameField.input.value.trim();
      if (!name) {
        toast('昵称不能为空');
        nameField.input.focus();
        return;
      }
      saveProfile(user, name, orgField.input.value.trim());
      toast('资料已保存');
      closeProfile();
    });
    actions.appendChild(saveBtn);
    modal.appendChild(actions);

    /* 账号与数据 */
    modal.appendChild(el('h3', 'acct-section-title', '账号与数据'));
    var danger = el('div', 'acct-actions');

    var clearBtn = el('button', 'acct-btn danger', '清除本机学习数据');
    clearBtn.type = 'button';
    var armed = false;
    var armTimer = null;
    clearBtn.addEventListener('click', function () {
      if (!armed) {
        armed = true;
        clearBtn.textContent = '再点一次确认清除';
        armTimer = setTimeout(function () {
          armed = false;
          clearBtn.textContent = '清除本机学习数据';
        }, 4000);
        return;
      }
      clearTimeout(armTimer);
      localStorage.removeItem(STUDY_KEY);
      toast('学习数据已清除，正在重新加载');
      setTimeout(function () { location.reload(); }, 900);
    });
    danger.appendChild(clearBtn);

    if (user) {
      var logoutBtn = el('button', 'acct-btn', '退出登录');
      logoutBtn.type = 'button';
      logoutBtn.addEventListener('click', function () {
        closeProfile();
        logout();
      });
      danger.appendChild(logoutBtn);
    } else {
      var loginBtn = el('button', 'acct-btn primary', '去登录');
      loginBtn.type = 'button';
      loginBtn.addEventListener('click', function () { location.href = '/login'; });
      danger.appendChild(loginBtn);
    }
    modal.appendChild(danger);

    modal.appendChild(el('p', 'acct-note',
      '资料与练习记录保存在这台设备的浏览器中。当前版本未接入服务端账号系统，换设备需重新登录。'));

    overlay.appendChild(modal);
    overlay.addEventListener('click', function (event) {
      if (event.target === overlay) closeProfile();
    });
    document.body.appendChild(overlay);
    overlayNode = overlay;
    document.addEventListener('keydown', onProfileKeydown);

    overlay.style.overflow = 'auto';
    modal.setAttribute('tabindex', '-1');
    closeBtn.focus();
  }

  function fieldInput(id, label, value, disabled) {
    var wrap = el('div', 'acct-field');
    var labelNode = el('label', '', label);
    labelNode.setAttribute('for', id);
    var input = document.createElement('input');
    input.id = id;
    input.type = 'text';
    input.value = value;
    input.disabled = !!disabled;
    wrap.appendChild(labelNode);
    wrap.appendChild(input);
    return { wrap: wrap, input: input };
  }

  function saveProfile(user, name, organization) {
    user.name = name;
    user.organization = organization;
    localStorage.setItem(AUTH_USER_KEY, JSON.stringify(user));
    var users = readJSON(AUTH_USERS_KEY, null);
    if (Array.isArray(users)) {
      users.forEach(function (item) {
        if (item && item.id === user.id) {
          item.name = name;
          item.organization = organization;
        }
      });
      localStorage.setItem(AUTH_USERS_KEY, JSON.stringify(users));
    }
    paintAvatar();
  }

  function logout() {
    localStorage.removeItem(AUTH_TOKEN_KEY);
    localStorage.removeItem(AUTH_USER_KEY);
    paintAvatar();
    toast('已退出登录');
  }

  /* ---------------- 启动与生命周期 ---------------- */

  var attempts = 0;
  (function start() {
    if (mount()) return;
    attempts += 1;
    if (attempts < 25) setTimeout(start, 300);
  })();

  document.addEventListener('click', function () { closeMenu(); });
  window.addEventListener('resize', closeMenu);
  window.addEventListener('scroll', closeMenu, true);
  window.addEventListener('storage', function () {
    paintAvatar();
    if (overlayNode && !currentUser()) closeProfile();
  });

  var observer = new MutationObserver(function () {
    if (!document.querySelector('#acctAvatar')) mount();
  });
  observer.observe(document.body, { childList: true, subtree: true });

  window.ZhijinAccount = {
    openProfile: openProfile,
    logout: logout,
    metrics: collectMetrics
  };
})();
