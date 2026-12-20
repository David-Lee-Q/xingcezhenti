/**
 * 试卷库：电子图书馆式书架。
 * 数据来自 data/papers.index.json（每套卷的年份、地区、题量、模块分布与起始题），
 * 封面矩阵 + 年份/地区筛选 + 全局模糊搜索，悬停出现「开始刷题」。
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

  // 封面配色按年份轮换，同一年视觉成组
  var PALETTE = [
    ['#3f6bff', '#1d3f9e'],
    ['#5b74d6', '#2c3d86'],
    ['#4a8fd8', '#1f4f86'],
    ['#7c6ee0', '#3b2f8c'],
    ['#3f8f8a', '#1d5551'],
    ['#c06a5a', '#6f3227'],
    ['#8a6bb5', '#43305f']
  ];

  var PER_PAGE = 12;
  var state = { books: [], year: 'all', region: 'all', keyword: '', page: 1 };
  var shelf = document.getElementById('paper-shelf');
  var sub = document.getElementById('paper-sub');
  var yearsEl = document.getElementById('paper-years');
  var regionEl = document.getElementById('paper-region');
  var searchEl = document.getElementById('paper-search');
  var pagerEl = document.getElementById('paper-pager');

  function esc(text) {
    return String(text == null ? '' : text).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }

  function shortName(exam) {
    return String(exam || '')
      .replace(/（网友回忆版）/g, '')
      .replace(/公务员录用考试|录用考试|面向社会招录|公务员考试/g, '')
      .replace(/《行测》题|《行测》试题|《行政职业能力测验》/g, '行测')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function coverColor(book) {
    return PALETTE[Math.abs(Number(book.year) || 0) % PALETTE.length];
  }

  function startUrl(exam, book) {
    var first = book.first;
    if (!first) return '/';
    return '/?module=' + encodeURIComponent(first.moduleId) +
      '&paper=' + encodeURIComponent(exam) +
      '&qid=' + encodeURIComponent(first.qid) +
      '&total=' + book.total;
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
    var years = [];
    state.books.forEach(function (item) {
      var y = String(item.book.year || '');
      if (y && years.indexOf(y) < 0) years.push(y);
    });
    years.sort(function (a, b) { return Number(b) - Number(a); });
    yearsEl.innerHTML = [['all', '全部年份']].concat(years.map(function (y) { return [y, y + ' 年']; }))
      .map(function (item) {
        return '<button class="paper-chip ' + (state.year === item[0] ? 'active' : '') +
          '" data-year="' + esc(item[0]) + '">' + esc(item[1]) + '</button>';
      }).join('');
  }

  function renderRegions() {
    var regions = [];
    state.books.forEach(function (item) {
      var r = item.book.region;
      if (r && regions.indexOf(r) < 0) regions.push(r);
    });
    regions.sort(function (a, b) { return a.localeCompare(b, 'zh'); });
    regionEl.innerHTML = '<option value="all">全部地区</option>' + regions.map(function (r) {
      return '<option value="' + esc(r) + '">' + esc(r) + '</option>';
    }).join('');
    regionEl.value = state.region;
  }

  function renderPager(total) {
    var pages = Math.max(1, Math.ceil(total / PER_PAGE));
    if (state.page > pages) state.page = pages;
    if (pages <= 1) {
      pagerEl.innerHTML = total ? '<span class="pager-info">共 ' + total + ' 本</span>' : '';
      return;
    }
    var buttons = '';
    for (var i = 1; i <= pages; i += 1) {
      buttons += '<button class="' + (i === state.page ? 'active' : '') + '" data-page="' + i + '">' + i + '</button>';
    }
    pagerEl.innerHTML = '<button data-page="' + (state.page - 1) + '"' + (state.page === 1 ? ' disabled' : '') + '>上一页</button>' +
      buttons +
      '<button data-page="' + (state.page + 1) + '"' + (state.page === pages ? ' disabled' : '') + '>下一页</button>';
  }

  function render() {
    var books = filtered();
    sub.textContent = '共 ' + state.books.length + ' 套试卷 · ' + (window.__PAPER_TOTAL__ || 0) +
      ' 道去重真题，当前书架 ' + books.length + ' 本（每页 ' + PER_PAGE + ' 本）';

    if (!books.length) {
      shelf.innerHTML = '<p class="paper-empty">没有匹配的试卷，换个关键词、年份或地区试试。</p>';
      pagerEl.innerHTML = '';
      return;
    }

    renderPager(books.length);
    var start = (state.page - 1) * PER_PAGE;
    var pageBooks = books.slice(start, start + PER_PAGE);

    shelf.innerHTML = pageBooks.map(function (item) {
      var book = item.book;
      var color = coverColor(book);
      var title = shortName(item.exam);
      return '<a class="book" href="' + startUrl(item.exam, book) + '" style="--c1:' + color[0] + ';--c2:' + color[1] +
        '" aria-label="' + esc(title) + '，开始刷题">' +
        '<span class="book-cover">' +
        '<span class="book-year">' + esc(book.year || '—') + '</span>' +
        '<span class="book-title">' + esc(title) + '</span>' +
        '<span class="book-meta"><span>' + esc(book.region || '全国') + '</span><span>' + book.total + ' 题</span></span>' +
        '<span class="book-mask"><span class="book-start">开始刷题</span><small>' + esc(moduleSummary(book)) + '</small></span>' +
        '</span></a>';
    }).join('');
  }

  yearsEl.addEventListener('click', function (event) {
    var chip = event.target.closest('.paper-chip');
    if (!chip) return;
    state.year = chip.getAttribute('data-year');
    state.page = 1;
    renderYears();
    render();
  });

  regionEl.addEventListener('change', function () {
    state.region = regionEl.value;
    state.page = 1;
    render();
  });

  pagerEl.addEventListener('click', function (event) {
    var btn = event.target.closest('button[data-page]');
    if (!btn || btn.disabled) return;
    var target = Number(btn.getAttribute('data-page'));
    if (!target) return;
    state.page = target;
    render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  searchEl.addEventListener('input', function () {
    state.keyword = searchEl.value;
    state.page = 1;
    render();
  });

  fetch('/data/papers.index.json', { cache: 'force-cache' })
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
      window.__PAPER_TOTAL__ = total;
      renderYears();
      renderRegions();
      render();
    })
    .catch(function (err) {
      sub.textContent = '书架加载失败：' + err.message;
      shelf.innerHTML = '<p class="paper-empty">请先生成 data/papers.index.json。</p>';
    });
})();
