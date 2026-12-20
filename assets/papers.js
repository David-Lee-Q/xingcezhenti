/**
 * 试卷库：按套卷浏览题库。
 * data/papers.json 记录每套卷包含的 qid 与题号；展开某套卷时按需加载对应模块的题目文件。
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

  var state = { papers: [], filter: 'all', keyword: '', open: null };
  var cache = {};

  var listEl = document.getElementById('paper-list');
  var subEl = document.getElementById('paper-sub');
  var chipsEl = document.getElementById('paper-chips');
  var searchEl = document.getElementById('paper-search');

  function esc(text) {
    return String(text == null ? '' : text).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }

  function plain(html) {
    return String(html || '')
      .replace(/<[^>]+>/g, ' ')
      .replace(/&nbsp;/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function shortName(exam) {
    return String(exam || '').replace(/（网友回忆版）/g, '').replace(/(公务员录用考试|事业单位)/g, '');
  }

  function moduleCounts(paper) {
    var counts = {};
    paper.items.forEach(function (item) {
      counts[item.moduleId] = (counts[item.moduleId] || 0) + 1;
    });
    return counts;
  }

  function moduleLabel(id) {
    var hit = MODULE_ORDER.filter(function (m) { return m[0] === id; })[0];
    return hit ? hit[1] : id;
  }

  function loadModule(moduleId) {
    if (cache[moduleId]) return Promise.resolve(cache[moduleId]);
    return fetch('/data/questions-' + moduleId + '.json', { cache: 'force-cache' })
      .then(function (res) {
        if (!res.ok) throw new Error('题库文件未找到');
        return res.json();
      })
      .then(function (questions) {
        var map = {};
        questions.forEach(function (q) { map[q.id] = q; });
        cache[moduleId] = map;
        return map;
      });
  }

  function renderChips() {
    var chips = [['all', '全部']].concat(MODULE_ORDER);
    chipsEl.innerHTML = chips.map(function (m) {
      return '<button class="paper-chip ' + (state.filter === m[0] ? 'active' : '') +
        '" data-module="' + m[0] + '">' + esc(m[1]) + '</button>';
    }).join('');
  }

  function filtered() {
    var kw = state.keyword.trim().toLowerCase();
    return state.papers.filter(function (paper) {
      if (kw && shortName(paper.exam).toLowerCase().indexOf(kw) < 0) return false;
      if (state.filter === 'all') return true;
      return paper.items.some(function (item) { return item.moduleId === state.filter; });
    });
  }

  function render() {
    var papers = filtered();
    subEl.textContent = '共 ' + state.papers.length + ' 套试卷 · ' + (window.__PAPER_TOTAL__ || 0) +
      ' 道去重真题，当前显示 ' + papers.length + ' 套';

    if (!papers.length) {
      listEl.innerHTML = '<p class="paper-empty">没有匹配的试卷，试试换个关键词。</p>';
      return;
    }

    listEl.innerHTML = papers.map(function (paper, index) {
      var counts = moduleCounts(paper);
      var dist = MODULE_ORDER.filter(function (m) { return counts[m[0]]; })
        .map(function (m) { return m[1] + ' ' + counts[m[0]]; }).join(' · ');
      return '<article class="paper-card" data-exam="' + esc(paper.exam) + '" data-index="' + index + '">' +
        '<button type="button">' +
        '<span class="paper-year">' + esc(paper.year || '—') + '</span>' +
        '<span class="paper-title"><b>' + esc(shortName(paper.exam)) + '</b><small>' + esc(dist) + '</small></span>' +
        '<span class="paper-count">' + paper.count + ' 题</span>' +
        '</button></article>';
    }).join('');
  }

  function detailHtml(paper, map) {
    var groups = {};
    paper.items.forEach(function (item) {
      (groups[item.moduleId] = groups[item.moduleId] || []).push(item);
    });
    var firstModule = MODULE_ORDER.filter(function (m) { return groups[m[0]]; })[0];
    var firstItem = firstModule && groups[firstModule[0]].slice()
      .sort(function (a, b) { return (a.number || 0) - (b.number || 0); })[0];
    var startUrl = firstItem
      ? '/?module=' + encodeURIComponent(firstItem.moduleId) + '&paper=' + encodeURIComponent(paper.exam) + '&qid=' + encodeURIComponent(firstItem.qid) + '&total=' + paper.count
      : '/';
    var header = '<div class="paper-actions"><a class="paper-start" href="' + startUrl + '">按这套卷开刷</a>' +
      '<span>从「' + esc(firstModule ? firstModule[1] : '') + '」开始，可随时切模块</span></div>';

    return header + MODULE_ORDER.filter(function (m) { return groups[m[0]]; }).map(function (m) {
      var rows = groups[m[0]].slice().sort(function (a, b) { return (a.number || 0) - (b.number || 0); })
        .map(function (item) {
          var q = (map[item.moduleId] || {})[item.qid];
          var stem = q ? plain(q.stem).slice(0, 90) : '题目数据缺失';
          var answer = q ? '答案 ' + plain(q.answer) : '';
          return '<div class="paper-question"><i>第 ' + esc(item.number) + ' 题</i><span>' + esc(stem) +
            '</span><em>' + esc(answer) + '</em></div>';
        }).join('');
      return '<div class="paper-module"><h3>' + esc(m[1]) + '<span>' + groups[m[0]].length + ' 题</span></h3>' + rows + '</div>';
    }).join('');
  }

  function openPaper(card) {
    var exam = card.getAttribute('data-exam');
    var paper = state.papers.filter(function (p) { return p.exam === exam; })[0];
    if (!paper) return;

    if (state.open === exam) {
      var old = card.querySelector('.paper-detail');
      if (old) old.remove();
      state.open = null;
      return;
    }

    state.open = exam;
    var detail = document.createElement('div');
    detail.className = 'paper-detail';
    detail.innerHTML = '<p class="paper-empty">正在加载题目…</p>';
    card.appendChild(detail);

    var modules = Object.keys(moduleCounts(paper));
    Promise.all(modules.map(loadModule))
      .then(function (maps) {
        var merged = {};
        modules.forEach(function (id, index) { merged[id] = maps[index]; });
        detail.innerHTML = detailHtml(paper, merged);
      })
      .catch(function (err) {
        detail.innerHTML = '<p class="paper-empty">加载失败：' + esc(err.message) + '</p>';
      });
  }

  chipsEl.addEventListener('click', function (event) {
    var chip = event.target.closest('.paper-chip');
    if (!chip) return;
    state.filter = chip.getAttribute('data-module');
    state.open = null;
    renderChips();
    render();
  });

  searchEl.addEventListener('input', function () {
    state.keyword = searchEl.value;
    state.open = null;
    render();
  });

  listEl.addEventListener('click', function (event) {
    var card = event.target.closest('.paper-card');
    if (card) openPaper(card);
  });

  fetch('/data/papers.json', { cache: 'force-cache' })
    .then(function (res) {
      if (!res.ok) throw new Error('试卷索引未生成');
      return res.json();
    })
    .then(function (data) {
      window.__PAPER_TOTAL__ = data.total;
      state.papers = data.papers || [];
      renderChips();
      render();
    })
    .catch(function (err) {
      subEl.textContent = '试卷索引加载失败：' + err.message;
      listEl.innerHTML = '<p class="paper-empty">请先生成 data/papers.json。</p>';
    });
})();
