/* 首用引导 · 零依赖实现
   行为与 onboarding-spotlight-tour 技能一致：
   聚光灯开孔、四方位避让、隐藏步骤自动跳过、点击遮罩进入下一步、localStorage 只弹一次。 */
(function () {
  'use strict';

  var STORAGE_KEY = 'zhijin-tour-home';
  var STEP_TOTAL = 6;

  function readFlag() {
    try { return localStorage.getItem(STORAGE_KEY) === '1'; } catch (e) { return false; }
  }
  function writeFlag() {
    try { localStorage.setItem(STORAGE_KEY, '1'); } catch (e) {}
  }

  if (readFlag()) return;
  // 首用引导只针对学习首页的锚点，其他独立路由不弹出
  if (!/^\/(home\/?)?$/.test(location.pathname)) return;

  /* ---------- 锚点 ---------- */

  function visible(el) {
    if (!el || !el.isConnected) return false;
    var rect = el.getBoundingClientRect();
    if (rect.width < 4 || rect.height < 4) return false;
    var style = getComputedStyle(el);
    return style.display !== 'none' && style.visibility !== 'hidden' && Number(style.opacity) > 0;
  }

  function firstVisible(list) {
    for (var i = 0; i < list.length; i++) {
      if (visible(list[i])) return list[i];
    }
    return null;
  }

  function navButton(text) {
    var buttons = document.querySelectorAll('nav button, nav a.nav-item');
    var matched = [];
    for (var i = 0; i < buttons.length; i++) {
      if (buttons[i].textContent.trim().indexOf(text) === 0) matched.push(buttons[i]);
    }
    return firstVisible(matched);
  }

  function findByText(tag, text) {
    var nodes = document.querySelectorAll(tag);
    var matched = [];
    for (var i = 0; i < nodes.length; i++) {
      if (nodes[i].textContent.indexOf(text) >= 0) matched.push(nodes[i]);
    }
    return firstVisible(matched);
  }

  var steps = [
    {
      find: function () {
        var buttons = document.querySelectorAll('button');
        var matched = [];
        for (var i = 0; i < buttons.length; i++) {
          if (buttons[i].textContent.indexOf('继续上次练习') >= 0) matched.push(buttons[i]);
        }
        return firstVisible(matched);
      },
      title: '接着上次练',
      desc: '点这里直接回到上次停下的位置，不用每次重新挑模块和考点。'
    },
    {
      find: function () {
        return firstVisible(document.querySelectorAll('.module-grid > *'));
      },
      title: '按章节刷题',
      desc: '六大模块 1.8 万道去重真题，点开任意模块就按考点开刷，答完立即出解析。'
    },
    {
      find: function () {
        var head = findByText('h2, h3', '今日安排');
        if (!head) return null;
        var section = head.closest('section');
        return visible(section) ? section : head;
      },
      title: '今日安排',
      desc: '按薄弱模块排好的当日任务，做完勾选，进度会算进今晚的复盘。'
    },
    {
      find: function () {
        return firstVisible(document.querySelectorAll('.tutor-launcher-wrap'));
      },
      title: '小津老师',
      desc: '右下角常驻。卡住时点它，按 RIA++ 拆出考点、推理链和最快解法。'
    },
    {
      find: function () { return navButton('数据中心'); },
      title: '数据中心',
      desc: '正确率、练习量、模块掌握度都由真实作答算出，能看见自己弱在哪。'
    },
    {
      find: function () { return navButton('学习计划'); },
      title: '学习计划',
      desc: '在这里加今日任务、设每日题量，完成后勾选，会按时提醒你。'
    }
  ];

  /* ---------- 结构 ---------- */

  var root = document.createElement('div');
  root.className = 'tour-root';
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-modal', 'true');
  root.setAttribute('aria-label', '新手引导');

  var spot = document.createElement('div');
  spot.className = 'tour-spotlight';

  var tip = document.createElement('div');
  tip.className = 'tour-tooltip';
  tip.innerHTML =
    '<h4></h4><p></p>' +
    '<div class="tour-foot">' +
    '<span class="tour-counter"></span>' +
    '<span class="tour-actions">' +
    '<button type="button" class="tour-btn tour-btn-ghost">跳过指引</button>' +
    '<button type="button" class="tour-btn tour-btn-primary">下一步</button>' +
    '</span></div>';

  root.appendChild(spot);
  root.appendChild(tip);

  var titleEl = tip.querySelector('h4');
  var descEl = tip.querySelector('p');
  var counterEl = tip.querySelector('.tour-counter');
  var nextBtn = tip.querySelector('.tour-btn-primary');
  var skipBtn = tip.querySelector('.tour-btn-ghost');

  var index = 0;
  var currentEl = null;
  var finished = false;

  function mount() {
    if (!document.body.contains(root)) document.body.appendChild(root);
  }

  function unmount() {
    if (root.parentNode) root.parentNode.removeChild(root);
  }

  function finish() {
    if (finished) return;
    finished = true;
    writeFlag();
    unmount();
    document.removeEventListener('keydown', onKey);
    window.removeEventListener('resize', reposition);
    window.removeEventListener('scroll', reposition, true);
  }

  /* ---------- 定位 ---------- */

  var MARGIN = 12;
  var GAP = 14;

  function overlaps(a, b) {
    return !(a.right < b.left || a.left > b.right || a.bottom < b.top || a.top > b.bottom);
  }

  function reposition() {
    if (finished || !currentEl || !currentEl.isConnected) return;
    var rect = currentEl.getBoundingClientRect();
    var pad = 8;
    var s = {
      top: rect.top - pad,
      left: rect.left - pad,
      width: rect.width + pad * 2,
      height: rect.height + pad * 2
    };
    s.bottom = s.top + s.height;
    s.right = s.left + s.width;

    spot.style.top = s.top + 'px';
    spot.style.left = s.left + 'px';
    spot.style.width = s.width + 'px';
    spot.style.height = s.height + 'px';

    var vw = window.innerWidth;
    var vh = window.innerHeight;
    var tw = tip.offsetWidth;
    var th = tip.offsetHeight;
    var guard = {
      top: s.top - 6,
      left: s.left - 6,
      right: s.right + 6,
      bottom: s.bottom + 6
    };

    function clamp(v, min, max) { return Math.max(min, Math.min(v, max)); }

    var candidates = [
      { top: s.bottom + GAP, left: clamp(s.left + s.width / 2 - tw / 2, MARGIN, vw - tw - MARGIN) },
      { top: s.top - GAP - th, left: clamp(s.left + s.width / 2 - tw / 2, MARGIN, vw - tw - MARGIN) },
      { top: clamp(s.top + s.height / 2 - th / 2, MARGIN, vh - th - MARGIN), left: s.right + GAP },
      { top: clamp(s.top + s.height / 2 - th / 2, MARGIN, vh - th - MARGIN), left: s.left - GAP - tw }
    ];

    var chosen = null;
    for (var i = 0; i < candidates.length; i++) {
      var c = candidates[i];
      var box = { top: c.top, left: c.left, right: c.left + tw, bottom: c.top + th };
      var inside = c.left >= MARGIN && c.top >= MARGIN && box.right <= vw - MARGIN && box.bottom <= vh - MARGIN;
      if (inside && !overlaps(box, guard)) { chosen = c; break; }
    }
    if (!chosen) {
      chosen = {
        top: clamp(s.bottom + GAP, MARGIN, Math.max(MARGIN, vh - th - MARGIN)),
        left: clamp(s.left + s.width / 2 - tw / 2, MARGIN, Math.max(MARGIN, vw - tw - MARGIN))
      };
    }

    tip.style.top = chosen.top + 'px';
    tip.style.left = chosen.left + 'px';
  }

  /* ---------- 步骤推进 ---------- */

  function renderStep(i) {
    var step = steps[i];
    var el = step.find();

    if (!el) {
      // 目标不可见：短暂等待后跳过
      window.setTimeout(function () {
        if (i + 1 < steps.length) renderStep(i + 1);
        else finish();
      }, 120);
      return;
    }

    index = i;
    currentEl = el;
    titleEl.textContent = step.title;
    descEl.textContent = step.desc;
    counterEl.textContent = (i + 1) + ' / ' + STEP_TOTAL;
    nextBtn.textContent = i === steps.length - 1 ? '开始使用' : '下一步';

    mount();
    tip.classList.add('tour-tooltip-dim');
    reposition();

    try {
      el.scrollIntoView({ block: 'center', behavior: 'smooth' });
    } catch (e) {
      el.scrollIntoView();
    }

    window.setTimeout(function () {
      if (finished) return;
      reposition();
      tip.classList.remove('tour-tooltip-dim');
    }, 420);
  }

  function next() {
    if (index + 1 < steps.length) renderStep(index + 1);
    else finish();
  }

  /* ---------- 事件 ---------- */

  root.addEventListener('click', function (e) {
    if (tip.contains(e.target)) return;
    next();
  });

  tip.addEventListener('click', function (e) { e.stopPropagation(); });
  nextBtn.addEventListener('click', function (e) { e.stopPropagation(); next(); });
  skipBtn.addEventListener('click', function (e) { e.stopPropagation(); finish(); });

  function onKey(e) {
    if (e.key === 'Escape') finish();
    else if (e.key === 'ArrowRight' || e.key === 'Enter') next();
  }

  window.addEventListener('resize', reposition);
  window.addEventListener('scroll', reposition, true);

  /* ---------- 启动：等待首屏锚点 ---------- */

  var tries = 0;
  function boot() {
    window.setTimeout(function () {
      var ready = steps.some(function (step) { return !!step.find(); });
      if (ready) {
        document.addEventListener('keydown', onKey);
        renderStep(0);
        return;
      }
      tries += 1;
      if (tries < 10) boot();
    }, tries === 0 ? 500 : 400);
  }

  boot();
})();
