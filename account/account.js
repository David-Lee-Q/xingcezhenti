(function () {
  'use strict';

  var AUTH_USER_KEY = 'zhijin.auth.user';
  var AUTH_TOKEN_KEY = 'zhijin.auth.token';
  var AUTH_USERS_KEY = 'zhijin.auth.users';
  var STUDY_KEY = 'zhijin-study-v1';
  var AVATAR_KEY = 'zhijin.avatar';
  var AVATAR_BASE = '/assets/avatars/';
  var CUSTOM_KEY = 'zhijin.avatar.custom';

  var PALETTE = [
    ['#dbeafe', '#93c5fd'],
    ['#e0e7ff', '#a5b4fc'],
    ['#ede9fe', '#c4b5fd'],
    ['#fce7f3', '#f9a8d4'],
    ['#ffe4e6', '#fda4af'],
    ['#fef3c7', '#fcd34d'],
    ['#ffedd5', '#fdba74'],
    ['#ccfbf1', '#5eead4'],
    ['#ecfccb', '#bef264'],
    ['#cffafe', '#67e8f9']
  ];

  var ANIMALS = [
    ['dog', '🐶', '小狗'], ['cat', '🐱', '小猫'], ['mouse', '🐭', '小老鼠'], ['hamster', '🐹', '仓鼠'],
    ['rabbit', '🐰', '兔子'], ['fox', '🦊', '狐狸'], ['bear', '🐻', '小熊'], ['panda', '🐼', '熊猫'],
    ['koala', '🐨', '考拉'], ['tiger', '🐯', '老虎'], ['lion', '🦁', '狮子'], ['cow', '🐮', '奶牛'],
    ['pig', '🐷', '小猪'], ['frog', '🐸', '青蛙'], ['monkey', '🐵', '猴子'], ['chick', '🐔', '小鸡'],
    ['penguin', '🐧', '企鹅'], ['bird', '🐦', '小鸟'], ['duck', '🦆', '小鸭'], ['owl', '🦉', '猫头鹰'],
    ['bat', '🦇', '蝙蝠'], ['wolf', '🐺', '狼'], ['boar', '🐗', '野猪'], ['horse', '🐴', '小马'],
    ['unicorn', '🦄', '独角兽'], ['bee', '🐝', '蜜蜂'], ['butterfly', '🦋', '蝴蝶'], ['turtle', '🐢', '乌龟'],
    ['octopus', '🐙', '章鱼'], ['crab', '🦀', '螃蟹'], ['fish', '🐠', '热带鱼'], ['dolphin', '🐬', '海豚'],
    ['whale', '🐳', '鲸鱼'], ['shark', '🦈', '鲨鱼'], ['seal', '🦭', '海豹'], ['crocodile', '🐊', '鳄鱼'],
    ['leopard', '🐆', '豹子'], ['zebra', '🦓', '斑马'], ['deer', '🦌', '小鹿'], ['giraffe', '🦒', '长颈鹿'],
    ['elephant', '🐘', '大象'], ['rhino', '🦏', '犀牛'], ['hippo', '🦛', '河马'], ['camel', '🐪', '骆驼'],
    ['kangaroo', '🦘', '袋鼠'], ['hedgehog', '🦔', '刺猬'], ['squirrel', '🐿', '松鼠'], ['sloth', '🦥', '树懒'],
    ['otter', '🦦', '水獭'], ['beaver', '🦫', '河狸']
  ];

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
    login: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M9.5 5.5H6a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3.5"/><path d="M14 8.5 18 12l-4 3.5M18 12H9"/></svg>',
    upload: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M12 16V5"/><path d="m8 9 4-4 4 4"/><path d="M5 16.5V18a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-1.5"/></svg>'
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

  function animalById(id) {
    for (var i = 0; i < ANIMALS.length; i++) {
      if (ANIMALS[i][0] === id) {
        var pal = PALETTE[i % PALETTE.length];
        return { id: ANIMALS[i][0], emoji: ANIMALS[i][1], label: ANIMALS[i][2], from: pal[0], to: pal[1] };
      }
    }
    return null;
  }

  function avatarImg(a) {
    return '<img class="acct-emoji" src="' + AVATAR_BASE + a.id + '.svg" alt="' + a.label + '" draggable="false" />';
  }

  function rawAvatar() {
    var user = currentUser();
    return (user && user.avatar) || localStorage.getItem(AVATAR_KEY) || '';
  }

  function currentAnimal() {
    var id = rawAvatar();
    if (!id || id === 'custom' || id === 'letter') return null;
    return animalById(id);
  }

  function currentCustom() {
    return rawAvatar() === 'custom' ? localStorage.getItem(CUSTOM_KEY) : null;
  }

  function applyAvatar(value) {
    if (value) localStorage.setItem(AVATAR_KEY, value);
    else localStorage.removeItem(AVATAR_KEY);

    var user = currentUser();
    if (user) {
      if (value) user.avatar = value;
      else delete user.avatar;
      localStorage.setItem(AUTH_USER_KEY, JSON.stringify(user));
      var users = readJSON(AUTH_USERS_KEY, null);
      if (Array.isArray(users)) {
        users.forEach(function (item) {
          if (item && item.id === user.id) {
            if (value) item.avatar = value;
            else delete item.avatar;
          }
        });
        localStorage.setItem(AUTH_USERS_KEY, JSON.stringify(users));
      }
    }
    paintAvatar();
  }

  function setAnimal(id) {
    applyAvatar(id || null);
  }

  function setCustomAvatar(dataUrl) {
    try {
      localStorage.setItem(CUSTOM_KEY, dataUrl);
    } catch (e) {
      toast('图片较大，保存失败，请换一张');
      return false;
    }
    applyAvatar('custom');
    return true;
  }

  function squareThumb(img) {
    var size = 256;
    var canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    var ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, size, size);
    var side = Math.min(img.width, img.height);
    ctx.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, size, size);
    try {
      return canvas.toDataURL('image/jpeg', 0.86);
    } catch (e) {
      return null;
    }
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
    var custom = currentCustom();
    var animal = currentAnimal();
    btn.classList.remove('has-animal');
    btn.classList.remove('has-photo');
    btn.style.background = '';

    if (!user) {
      btn.classList.add('is-guest');
      btn.innerHTML = ICON.user + '<i class="acct-dot"></i>';
      btn.setAttribute('aria-label', '登录或注册');
      btn.title = '未登录';
      return;
    }

    if (custom) {
      btn.classList.add('has-animal', 'has-photo');
      btn.classList.toggle('is-guest', !user);
      btn.innerHTML = '<img class="acct-photo" src="' + custom + '" alt="自定义头像" draggable="false" /><i class="acct-dot"></i>';
      btn.setAttribute('aria-label', (user ? '账号菜单：' + user.name : '登录或注册') + '，当前头像为自定义图片');
      btn.title = user ? user.name : '自定义头像';
      return;
    }

    if (animal) {
      btn.classList.add('has-animal');
      btn.classList.toggle('is-guest', !user);
      btn.style.background = 'linear-gradient(145deg,' + animal.from + ',' + animal.to + ')';
      btn.innerHTML = avatarImg(animal) + '<i class="acct-dot"></i>';
      btn.setAttribute('aria-label', (user ? '账号菜单：' + user.name : '登录或注册') + '，当前头像' + animal.label);
      btn.title = user ? user.name : animal.label;
      return;
    }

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
    var animal = currentAnimal();

    var big = el('button', 'acct-big acct-big-btn');
    big.type = 'button';
    big.setAttribute('aria-label', '更换头像');
    big.setAttribute('aria-expanded', 'false');

    function paintBig() {
      var custom = currentCustom();
      var now = currentAnimal();
      var initial = escapeHtml((user && user.name ? user.name : '知').trim().charAt(0));
      big.classList.toggle('has-animal', !!(custom || now));
      big.classList.toggle('has-photo', !!custom);
      big.style.background = (!custom && now) ? 'linear-gradient(145deg,' + now.from + ',' + now.to + ')' : '';
      var inner = custom
        ? '<img class="acct-photo" src="' + custom + '" alt="自定义头像" draggable="false" />'
        : (now ? avatarImg(now) : initial);
      big.innerHTML = inner + '<i class="acct-big-edit">换</i>';
    }
    paintBig();

    var idBox = el('div', 'acct-head-text');
    idBox.innerHTML =
      '<h2 id="acctProfileTitle">' + escapeHtml(user ? user.name : '未登录') + '</h2>' +
      '<p>' + (user
        ? escapeHtml(maskPhone(user.phone)) + (user.organization ? ' · ' + escapeHtml(user.organization) : '')
        : '登录后可保存资料与练习记录') + '</p>' +
      '<small class="acct-head-tip">点头像可更换</small>';

    head.appendChild(big);
    head.appendChild(idBox);
    var closeBtn = el('button', 'acct-close', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>');
    closeBtn.type = 'button';
    closeBtn.setAttribute('aria-label', '关闭个人中心');
    closeBtn.addEventListener('click', closeProfile);
    head.appendChild(closeBtn);

    /* 头像选择：内置 / 昵称首字 / 上传 */
    var picker = el('div', 'acct-picker');
    picker.hidden = true;

    var pickHead = el('div', 'acct-picker-head');
    pickHead.innerHTML = '<span>更换头像</span>';
    picker.appendChild(pickHead);

    var modes = el('div', 'acct-modes');
    var modeBtns = {};
    [['animal', '内置头像'], ['letter', '昵称首字'], ['custom', '上传图片']].forEach(function (def) {
      var btn = el('button', 'acct-mode', def[1]);
      btn.type = 'button';
      btn.addEventListener('click', function () { showMode(def[0]); });
      modeBtns[def[0]] = btn;
      modes.appendChild(btn);
    });
    picker.appendChild(modes);

    /* 内置动物头像 */
    var animalPanel = el('div', 'acct-panel');
    var grid = el('div', 'acct-picker-grid');
    var tiles = [];
    ANIMALS.forEach(function (entry) {
      var a = animalById(entry[0]);
      var tile = el('button', 'acct-animal');
      tile.type = 'button';
      tile.style.background = 'linear-gradient(145deg,' + a.from + ',' + a.to + ')';
      tile.innerHTML = avatarImg(a);
      tile.title = a.label;
      tile.setAttribute('aria-label', '选择' + a.label + '头像');
      tile.addEventListener('click', function () {
        setAnimal(a.id);
        paintBig();
        syncTiles();
        toast('头像已换成' + a.label);
      });
      tiles.push({ node: tile, id: a.id });
      grid.appendChild(tile);
    });
    animalPanel.appendChild(grid);
    animalPanel.appendChild(el('small', 'acct-credit', '动物头像来自 Twemoji · CC-BY 4.0'));
    picker.appendChild(animalPanel);

    /* 昵称首字 */
    var initial = escapeHtml((user && user.name ? user.name : '知').trim().charAt(0));
    var letterPanel = el('div', 'acct-panel');
    letterPanel.innerHTML =
      '<div class="acct-letter">' +
        '<span class="acct-letter-mark">' + initial + '</span>' +
        '<div class="acct-letter-text"><strong>用昵称首字做头像</strong><p>' +
          (user ? '当前昵称「' + escapeHtml(user.name) + '」，头像显示为「' + initial + '」' : '未登录时显示访客图标，登录后显示昵称首字') +
        '</p></div>' +
        '<button type="button" class="acct-mini" data-letter>使用首字</button>' +
      '</div>';
    picker.appendChild(letterPanel);

    /* 自定义上传 */
    var customPanel = el('div', 'acct-panel');
    customPanel.innerHTML =
      '<div class="acct-upload">' +
        '<span class="acct-upload-pic" data-prev>' + ICON.upload + '</span>' +
        '<div class="acct-upload-text"><strong>上传自定义头像</strong>' +
          '<p>支持 JPG / PNG / WebP，自动居中裁切为 256×256，仅保存在本机。</p></div>' +
        '<button type="button" class="acct-mini" data-pick>选择图片</button>' +
      '</div>' +
      '<input type="file" accept="image/png,image/jpeg,image/webp" hidden data-file />' +
      '<p class="acct-note" data-note>图片不会上传到服务器，清除浏览器数据后会丢失。</p>';
    picker.appendChild(customPanel);

    modal.appendChild(head);
    modal.appendChild(picker);

    var fileInput = customPanel.querySelector('[data-file]');
    var prevBox = customPanel.querySelector('[data-prev]');
    var noteNode = customPanel.querySelector('[data-note]');

    function refreshUpload() {
      var stored = localStorage.getItem(CUSTOM_KEY);
      if (stored) {
        prevBox.innerHTML = '<img src="' + stored + '" alt="已上传头像" />';
        prevBox.classList.add('has-img');
        noteNode.textContent = '已保存一张自定义图片，选择新图片会直接替换。';
      } else {
        prevBox.innerHTML = ICON.upload;
        prevBox.classList.remove('has-img');
        noteNode.textContent = '图片不会上传到服务器，清除浏览器数据后会丢失。';
      }
    }

    function showMode(mode) {
      Object.keys(modeBtns).forEach(function (key) {
        var on = key === mode;
        modeBtns[key].classList.toggle('is-active', on);
        modeBtns[key].setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      animalPanel.hidden = mode !== 'animal';
      letterPanel.hidden = mode !== 'letter';
      customPanel.hidden = mode !== 'custom';
    }

    function syncTiles() {
      var now = currentAnimal();
      var activeId = now ? now.id : '';
      tiles.forEach(function (t) {
        t.node.setAttribute('aria-pressed', t.id === activeId ? 'true' : 'false');
      });
    }
    syncTiles();
    refreshUpload();

    big.addEventListener('click', function () {
      picker.hidden = !picker.hidden;
      big.setAttribute('aria-expanded', picker.hidden ? 'false' : 'true');
      if (!picker.hidden) {
        var mode = currentCustom() ? 'custom' : (currentAnimal() ? 'animal' : 'letter');
        showMode(mode);
        picker.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      }
    });

    letterPanel.querySelector('[data-letter]').addEventListener('click', function () {
      applyAvatar(null);
      paintBig();
      syncTiles();
      showMode('letter');
      toast('已使用昵称首字头像');
    });

    customPanel.querySelector('[data-pick]').addEventListener('click', function () {
      fileInput.click();
    });

    fileInput.addEventListener('change', function () {
      var file = fileInput.files && fileInput.files[0];
      fileInput.value = '';
      if (!file) return;
      if (!/^image\/(png|jpeg|webp)$/.test(file.type)) {
        toast('请选择 JPG / PNG / WebP 图片');
        return;
      }
      if (file.size > 8 * 1024 * 1024) {
        toast('图片请小于 8MB');
        return;
      }
      var reader = new FileReader();
      reader.onload = function () {
        var img = new Image();
        img.onload = function () {
          var url = squareThumb(img);
          if (!url) {
            toast('图片处理失败，请换一张');
            return;
          }
          if (!setCustomAvatar(url)) return;
          paintBig();
          syncTiles();
          refreshUpload();
          showMode('custom');
          toast('自定义头像已更新');
        };
        img.onerror = function () { toast('图片读取失败，请换一张'); };
        img.src = reader.result;
      };
      reader.onerror = function () { toast('图片读取失败，请换一张'); };
      reader.readAsDataURL(file);
    });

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

    /* 修改密码 */
    if (user) {
      modal.appendChild(el('h3', 'acct-section-title', '修改密码'));
      var pwdFields = el('div', 'acct-fields');
      var oldPwd = fieldInput('acctOldPwd', '当前密码', '', false);
      var newPwd = fieldInput('acctNewPwd', '新密码（至少 6 位）', '', false);
      var repPwd = fieldInput('acctRepPwd', '确认新密码', '', false);
      oldPwd.input.type = 'password';
      newPwd.input.type = 'password';
      repPwd.input.type = 'password';
      pwdFields.appendChild(oldPwd.wrap);
      pwdFields.appendChild(newPwd.wrap);
      pwdFields.appendChild(repPwd.wrap);
      modal.appendChild(pwdFields);

      var pwdActions = el('div', 'acct-actions');
      var pwdBtn = el('button', 'acct-btn', '更新密码');
      pwdBtn.type = 'button';
      pwdBtn.addEventListener('click', function () {
        var oldValue = oldPwd.input.value;
        var newValue = newPwd.input.value;
        if (!oldValue || !newValue) {
          toast('请填写当前密码和新密码');
          return;
        }
        if (newValue.length < 6) {
          toast('新密码至少 6 位');
          newPwd.input.focus();
          return;
        }
        if (newValue !== repPwd.input.value) {
          toast('两次输入的新密码不一致');
          repPwd.input.focus();
          return;
        }
        if (newValue === oldValue) {
          toast('新密码不能与当前密码相同');
          newPwd.input.focus();
          return;
        }
        var token = localStorage.getItem(AUTH_TOKEN_KEY);
        if (!token) {
          toast('登录状态已失效，请重新登录');
          return;
        }
        pwdBtn.disabled = true;
        pwdBtn.textContent = '提交中…';
        fetch('/api/auth/password', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
          body: JSON.stringify({ oldPassword: oldValue, newPassword: newValue })
        })
          .then(function (res) {
            return res.json().catch(function () { return {}; }).then(function (data) {
              if (!res.ok) throw new Error(data.error || '修改失败，请稍后重试');
              return data;
            });
          })
          .then(function () {
            oldPwd.input.value = '';
            newPwd.input.value = '';
            repPwd.input.value = '';
            toast('密码已更新，其他设备需重新登录');
          })
          .catch(function (error) {
            toast(error.message || '修改失败，请稍后重试');
          })
          .then(function () {
            pwdBtn.disabled = false;
            pwdBtn.textContent = '更新密码';
          });
      });
      pwdActions.appendChild(pwdBtn);
      modal.appendChild(pwdActions);
      modal.appendChild(el('p', 'acct-note', '修改后当前设备保持登录，其他设备上的登录会自动失效。'));
    }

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
