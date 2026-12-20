/**
 * 套卷刷题（试卷库）：电子图书馆式书架。
 * 作为主应用的一个视图挂载到 #view-root，与学习首页 / 章节刷题 / 数据中心 / 学习计划共用左侧导航；
 * 数据来自 data/papers.index.json（每套卷的年份、地区、题量、模块分布与题目包 key），
 * 封面矩阵 + 年份/地区筛选 + 模糊搜索，点击封面进入整卷模考页 /exam（全屏考场）。
 */
(function () {
  var MODULE_ORDER = [
    ['politics', '政治理论'],
    ['common', '常识判断'],
    ['verbal', '言语理解与表达'],
    ['math', '数量关系'],
    ['logic', '判断推理'],
    ['data', '资料分析']
  ];

  var PER_PAGE = 12;
  var state = { books: [], total: 0, year: 'all', region: 'all', keyword: '', page: 1, loaded: false, error: '' };
  var loadPromise = null;
  var els = null;

  function esc(text) {
    return String(text == null ? '' : text).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }

  function shortName(exam) {
    return String(exam || '')
      .replace(/（(\S*?)网友回忆版）/g, function (m, inner) { return inner ? '（' + inner + '）' : ''; })
      .replace(/（网友回忆版）/g, '')
      .replace(/公务员录用考试|录用考试|面向社会招录|公务员考试/g, '')
      .replace(/《行测》题|《行测》试题|《行政职业能力测验》/g, '行测')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function startUrl(exam, book) {
    if (!book || !book.total) return '/papers';
    return '/exam?paper=' + encodeURIComponent(exam);
  }

  function moduleSummary(book) {
    return MODULE_ORDER.filter(function (m) { return book.modules && book.modules[m[0]]; })
      .map(function (m) { return m[1] + ' ' + book.modules[m[0]]; }).join(' · ');
  }

  function filtered() {
    var kw = state.keyword.trim().toLowerCase();
    return state.books.filter(function (item) {
      var book = item.book;
      if (state.year !== 'all' && String(book.year) !== state.year) return false;
      if (state.region !== 'all' && book.region !== state.region) return false;
      if (!kw) return true;
      var hay = (item.exam + ' ' + shortName(item.exam) + ' ' + (book.year || '') + ' ' + (book.region || '')).toLowerCase();
      return hay.indexOf(kw) >= 0;
    });
  }

  function renderYears() {
    if (!els) return;
    var years = [];
    state.books.forEach(function (item) {
      var y = String(item.book.year || '');
      if (y && years.indexOf(y) < 0) years.push(y);
    });
    years.sort(function (a, b) { return Number(b) - Number(a); });
    els.year.innerHTML = '<option value="all">全部年份</option>' + years.map(function (y) {
      return '<option value="' + esc(y) + '">' + esc(y) + ' 年</option>';
    }).join('');
    els.year.value = state.year;
  }

  function renderRegions() {
    if (!els) return;
    var regions = [];
    state.books.forEach(function (item) {
      var r = item.book.region;
      if (r && regions.indexOf(r) < 0) regions.push(r);
    });
    regions.sort(function (a, b) { return a.localeCompare(b, 'zh'); });
    els.region.innerHTML = '<option value="all">全部地区</option>' + regions.map(function (r) {
      return '<option value="' + esc(r) + '">' + esc(r) + '</option>';
    }).join('');
    els.region.value = state.region;
  }

  function renderPager(total) {
    if (!els) return;
    var pages = Math.max(1, Math.ceil(total / PER_PAGE));
    if (state.page > pages) state.page = pages;
    if (pages <= 1) {
      els.pager.innerHTML = total ? '<span class="pager-info">共 ' + total + ' 本</span>' : '';
      return;
    }
    var buttons = '';
    var list = [];
    if (pages <= 7) {
      for (var p = 1; p <= pages; p += 1) list.push(p);
    } else {
      var set = [1, pages];
      [-2, -1, 0, 1, 2].forEach(function (off) {
        var v = state.page + off;
        if (v >= 1 && v <= pages && set.indexOf(v) === -1) set.push(v);
      });
      set.sort(function (a, b) { return a - b; });
      set.forEach(function (v, idx) {
        if (idx && v - set[idx - 1] > 1) list.push('gap');
        list.push(v);
      });
    }
    list.forEach(function (v) {
      if (v === 'gap') {
        buttons += '<span class="pager-gap" aria-hidden="true">…</span>';
        return;
      }
      buttons += '<button class="' + (v === state.page ? 'active' : '') + '" data-page="' + v + '"' +
        (v === state.page ? ' aria-current="page"' : '') + '>' + v + '</button>';
    });
    els.pager.innerHTML = '<button data-page="' + (state.page - 1) + '" aria-label="上一页"' + (state.page === 1 ? ' disabled' : '') + '>‹</button>' +
      buttons +
      '<button data-page="' + (state.page + 1) + '" aria-label="下一页"' + (state.page === pages ? ' disabled' : '') + '>›</button>';
  }

  function coverTheme(exam, book) {
    var covers = window.ZhijinProvinceCovers;
    if (covers) {
      var theme = covers.resolve(exam, book);
      theme.art = covers.svg(theme);
      return theme;
    }
    return { shortName: book.region || '全国', abbr: '行', accent: '#3f5f7a', art: '', spine: (book.region || '全国') + '卷' };
  }

  function render() {
    if (!els) return;
    var books = filtered();
    els.sub.textContent = '共 ' + state.books.length + ' 套试卷 · ' + Number(state.total).toLocaleString('en-US') +
      ' 道题，按年份和地区筛选后开卷作答。';

    if (!books.length) {
      els.shelf.innerHTML = '<p class="paper-empty">没有匹配的试卷，换个关键词、年份或地区试试。</p>';
      els.pager.innerHTML = '';
      return;
    }

    renderPager(books.length);
    var start = (state.page - 1) * PER_PAGE;
    var pageBooks = books.slice(start, start + PER_PAGE);

    els.shelf.innerHTML = pageBooks.map(function (item) {
      var book = item.book;
      var theme = coverTheme(item.exam, book);
      var title = shortName(item.exam);
      var yearPrefix = book.year ? String(book.year) : '';
      var displayTitle = yearPrefix && title.indexOf(yearPrefix) === 0
        ? (title.slice(yearPrefix.length).replace(/^年?\s*/, '') || title)
        : title;
      var spine = theme.spine || (theme.shortName + '卷');
      return '<a class="book" href="' + startUrl(item.exam, book) + '" style="--accent:' + theme.accent +
        '" aria-label="' + esc(title) + '，开始刷题">' +
        '<span class="book-stage">' +
        '<span class="book-shadow" aria-hidden="true"></span>' +
        '<span class="book-obj">' +
        '<span class="book-pages" aria-hidden="true"></span>' +
        '<span class="book-cover">' +
        theme.art +
        '<span class="book-sheen" aria-hidden="true"></span>' +
        '<span class="book-spine-label" aria-hidden="true">' + esc(spine) + '</span>' +
        '<span class="book-year">' + esc(book.year || '—') + '</span>' +
        '<span class="book-seal" aria-hidden="true">' + esc(theme.abbr) + '</span>' +
        '<span class="book-title">' + esc(displayTitle) + '</span>' +
        '<span class="book-meta"><span>' + esc(book.region || '全国') + '</span><span>' + book.total + ' 题</span></span>' +
        '<span class="book-mask"><span class="book-start">开始刷题</span><small>' + esc(moduleSummary(book)) + '</small></span>' +
        '</span></span></span>' +
        '<span class="book-caption">' +
        '<span class="book-name" title="' + esc(title) + '">' + esc(displayTitle) + '</span>' +
        '<span class="book-tags">' +
        '<span class="book-tag year">' + esc(book.year || '—') + ' 年</span>' +
        '<span class="book-tag">' + esc(book.region || '全国') + '</span>' +
        '</span></span></a>';
    }).join('');
  }

  var opening = false;

  // 开卷入场：封面轻翻 → 书页由小到大铺满屏幕（只动画 transform/opacity）→ 进入考场
  function openBook(link, href) {
    if (opening) return;
    var cover = link.querySelector('.book-cover');
    if (!cover || typeof cover.animate !== 'function' ||
        (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)) {
      window.location.href = href;
      return;
    }
    opening = true;
    var rect = cover.getBoundingClientRect();
    var vw = window.innerWidth;
    var vh = window.innerHeight;
    var titleEl = link.querySelector('.book-title');
    var metaEl = link.querySelector('.book-meta');
    var yearEl = link.querySelector('.book-year');

    var overlay = document.createElement('div');
    overlay.className = 'book-open';
    overlay.setAttribute('aria-hidden', 'true');
    overlay.innerHTML =
      '<div class="book-open-dim"></div>' +
      '<div class="book-open-stage">' +
        '<div class="book-open-page"><div class="book-open-shade"></div></div>' +
        '<div class="book-open-leaf leaf-a"></div>' +
        '<div class="book-open-leaf leaf-b"></div>' +
        '<div class="book-open-flap"></div>' +
      '</div>' +
      '<div class="book-open-paper">' +
        '<span class="bo-kicker">知津 · 套卷模考</span>' +
        '<strong class="bo-title">' + esc(titleEl ? titleEl.textContent : '') + '</strong>' +
        '<span class="bo-meta">' + esc(((yearEl ? yearEl.textContent : '') + ' · ' + (metaEl ? metaEl.textContent : '')).replace(/\s+/g, ' ').trim()) + '</span>' +
        '<div class="bo-lines"><i></i><i></i><i></i><i></i><i></i><i></i></div>' +
        '<span class="bo-stamp">开卷</span>' +
      '</div>' +
      '<div class="book-open-veil"></div>';
    document.body.appendChild(overlay);

    var stage = overlay.querySelector('.book-open-stage');
    var flap = overlay.querySelector('.book-open-flap');
    var leafA = overlay.querySelector('.leaf-a');
    var leafB = overlay.querySelector('.leaf-b');
    var shade = overlay.querySelector('.book-open-shade');
    var paper = overlay.querySelector('.book-open-paper');
    var veil = overlay.querySelector('.book-open-veil');
    var dim = overlay.querySelector('.book-open-dim');

    // 小尺寸舞台：先按书本实际大小布局，放大时由合成层缩放，避免整屏图层反复重绘
    stage.style.width = rect.width + 'px';
    stage.style.height = rect.height + 'px';
    var startT = 'translate3d(' + rect.left + 'px,' + rect.top + 'px,0) scale(1,1)';
    stage.style.transform = startT;

    // 继承封面主题变量（朱印、底纹依赖 --accent 等）
    var themeStyle = link.getAttribute('style');
    if (themeStyle) flap.setAttribute('style', themeStyle);
    var coverClone = cover.cloneNode(true);
    var mask = coverClone.querySelector('.book-mask');
    if (mask) mask.parentNode.removeChild(mask);
    flap.appendChild(coverClone);

    var endT = 'translate3d(0,0,0) scale(' + (vw / rect.width) + ',' + (vh / rect.height) + ')';

    requestAnimationFrame(function () {
      dim.animate([
        { opacity: 0 },
        { opacity: 1 }
      ], { duration: 280, easing: 'ease-out', fill: 'both' });

      // 封面绕书脊翻开并淡出，露出内页
      flap.animate([
        { transform: 'rotateY(0deg)', opacity: 1, offset: 0 },
        { transform: 'rotateY(-112deg)', opacity: 1, offset: .72 },
        { transform: 'rotateY(-128deg)', opacity: 0, offset: 1 }
      ], { duration: 360, easing: 'cubic-bezier(.36,.08,.22,1)', fill: 'forwards' });

      // 翻书页：连续两张纸页绕书脊翻过，带轻微错开节奏
      function flipLeaf(el, delay, duration) {
        el.animate([
          { transform: 'rotateY(0deg)', opacity: 1, offset: 0 },
          { transform: 'rotateY(-96deg)', opacity: 1, offset: .7 },
          { transform: 'rotateY(-168deg)', opacity: 1, offset: 1 }
        ], { duration: duration, delay: delay, easing: 'cubic-bezier(.38,.06,.26,1)', fill: 'both' });
      }
      flipLeaf(leafA, 130, 360);
      flipLeaf(leafB, 215, 370);

      shade.animate([
        { opacity: 0 },
        { opacity: .46, offset: .45 },
        { opacity: 0 }
      ], { duration: 520, delay: 100, easing: 'ease-out', fill: 'both' });

      // 书页由小到大铺满屏幕
      stage.animate([
        { transform: startT },
        { transform: endT }
      ], { duration: 520, delay: 220, easing: 'cubic-bezier(.3,.62,.18,1)', fill: 'forwards' });

      // 整屏试卷内容同步淡入（静态图层，只动 opacity）
      paper.animate([
        { opacity: 0 },
        { opacity: 1, offset: .6 },
        { opacity: 1 }
      ], { duration: 400, delay: 370, easing: 'ease-out', fill: 'both' });

      veil.animate([
        { opacity: 0 },
        { opacity: 1 }
      ], { duration: 120, delay: 650, easing: 'ease-in', fill: 'both' });
    });

    window.setTimeout(function () {
      try { sessionStorage.setItem('zhijin:exam-enter', '1'); } catch (err) {}
      window.location.href = href;
    }, 800);
  }

  window.addEventListener('pageshow', function (event) {
    if (!event.persisted) return;
    opening = false;
    var overlay = document.querySelector('.book-open');
    if (overlay) overlay.parentNode.removeChild(overlay);
  });

  function fetchBooks() {
    if (loadPromise) return loadPromise;
    // 题库会持续补充：必须走协商缓存（ETag），否则旧索引会被浏览器缓存挡住
    loadPromise = fetch('/data/papers.index.json', { cache: 'no-cache' })
      .then(function (res) {
        if (!res.ok) throw new Error('试卷索引未生成');
        return res.json();
      })
      .then(function (data) {
        var books = [];
        var total = 0;
        Object.keys(data.papers || {}).forEach(function (exam) {
          books.push({ exam: exam, book: data.papers[exam] });
          total += data.papers[exam].total || 0;
        });
        books.sort(function (a, b) {
          return (Number(b.book.year) - Number(a.book.year)) || a.exam.localeCompare(b.exam, 'zh');
        });
        state.books = books;
        state.total = total;
        state.loaded = true;
        state.error = '';
      })
      .catch(function (err) {
        state.error = err.message;
      });
    return loadPromise;
  }

  function bind() {
    els.year.addEventListener('change', function () {
      state.year = els.year.value;
      state.page = 1;
      render();
    });

    els.region.addEventListener('change', function () {
      state.region = els.region.value;
      state.page = 1;
      render();
    });

    els.pager.addEventListener('click', function (event) {
      var btn = event.target.closest('button[data-page]');
      if (!btn || btn.disabled) return;
      var target = Number(btn.getAttribute('data-page'));
      if (!target) return;
      state.page = target;
      render();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    els.search.addEventListener('input', function () {
      state.keyword = els.search.value;
      state.page = 1;
      render();
    });

    els.shelf.addEventListener('click', function (event) {
      var link = event.target.closest('.book');
      if (!link) return;
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      var href = link.getAttribute('href');
      if (!href || href === '/papers') return;
      event.preventDefault();
      openBook(link, href);
    });
  }

  function mount() {
    var root = document.getElementById('view-root');
    if (!root) return;

    root.innerHTML =
      '<div class="papers-view">' +
      '<section class="paper-headline">' +
      '<p id="paper-sub">正在整理书架…</p>' +
      '<div class="paper-filters">' +
      '<input id="paper-search" type="search" placeholder="搜索试卷名、年份或地区" aria-label="搜索试卷" value="' + esc(state.keyword) + '" />' +
      '<label class="paper-select"><span>年份</span><select id="paper-year" aria-label="按年份筛选"><option value="all">全部年份</option></select></label>' +
      '<label class="paper-select"><span>地区</span><select id="paper-region" aria-label="按地区筛选"><option value="all">全部地区</option></select></label>' +
      '</div>' +
      '</section>' +
      '<section id="paper-shelf" class="paper-shelf" aria-live="polite"></section>' +
      '<nav id="paper-pager" class="paper-pager" aria-label="书架翻页"></nav>' +
      '</div>';

    els = {
      sub: root.querySelector('#paper-sub'),
      search: root.querySelector('#paper-search'),
      region: root.querySelector('#paper-region'),
      year: root.querySelector('#paper-year'),
      shelf: root.querySelector('#paper-shelf'),
      pager: root.querySelector('#paper-pager')
    };
    bind();

    if (state.loaded) {
      renderYears();
      renderRegions();
      render();
      return;
    }

    if (state.error) {
      els.sub.textContent = '书架加载失败：' + state.error;
      els.shelf.innerHTML = '<p class="paper-empty">请先生成 data/papers.index.json。</p>';
      return;
    }

    els.sub.textContent = '正在整理书架…';
    fetchBooks().then(function () {
      // 加载期间用户可能已切到其他栏目，节点已脱离文档时不再绘制
      if (!els || !els.shelf.isConnected) return;
      if (state.error) {
        els.sub.textContent = '书架加载失败：' + state.error;
        els.shelf.innerHTML = '<p class="paper-empty">请先生成 data/papers.index.json。</p>';
        return;
      }
      renderYears();
      renderRegions();
      render();
    });
  }

  window.ZhijinPapers = { mount: mount };
})();
