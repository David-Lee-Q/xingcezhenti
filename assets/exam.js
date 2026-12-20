/**
 * 套卷模考：整卷作答，按真实试卷的模块顺序与题量组卷。
 * 数据链路：papers.index.json（卷名/年份/地区/题量）
 *        → papers.json（卷内题目：qid、模块、卷内题号）
 *        → questions-*.json（按 qid 取题干/选项/答案/解析）
 * 作答过程不即时判对错，交卷后统一出分并展示解析，模拟真实考场。
 */
(function () {
  var MODULES = [
    { id: 'politics', name: '政治理论' },
    { id: 'common', name: '常识判断' },
    { id: 'verbal', name: '言语理解与表达' },
    { id: 'math', name: '数量关系' },
    { id: 'logic', name: '判断推理' },
    { id: 'data', name: '资料分析' }
  ];
  var MODULE_NAME = {};
  MODULES.forEach(function (m) { MODULE_NAME[m.id] = m.name; });
  var SUGGEST_MINUTES = 120;
  var STORE_PREFIX = 'zhijin.exam.';

  var els = {
    name: document.getElementById('exam-name'),
    meta: document.getElementById('exam-meta'),
    progress: document.getElementById('exam-progress'),
    timer: document.getElementById('exam-timer'),
    answered: document.getElementById('exam-answered'),
    submit: document.getElementById('exam-submit'),
    structure: document.getElementById('exam-structure'),
    question: document.getElementById('exam-question'),
    sheet: document.getElementById('exam-sheet'),
    sheetCount: document.getElementById('sheet-count'),
    prev: document.getElementById('exam-prev'),
    next: document.getElementById('exam-next'),
    mask: document.getElementById('exam-mask'),
    modal: document.getElementById('exam-modal')
  };

  var state = {
    exam: '',
    meta: null,
    items: [],
    current: 0,
    answers: {},
    flags: {},
    submitted: false,
    startedAt: 0,
    elapsed: 0,
    timer: null
  };

  /* ---------------- 工具 ---------------- */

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

  // 题干/材料/解析只允许基础排版标签，图片限本站 /images 路径
  var ALLOW = { P: 1, BR: 1, U: 1, B: 1, STRONG: 1, EM: 1, SPAN: 1, SUP: 1, SUB: 1, IMG: 1 };

  function clean(html) {
    var box = document.createElement('div');
    box.innerHTML = String(html || '');
    (function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (child) {
        if (child.nodeType === 3) return;
        if (child.nodeType !== 1) { node.removeChild(child); return; }
        if (!ALLOW[child.tagName]) {
          node.replaceChild(document.createTextNode(child.textContent || ''), child);
          return;
        }
        Array.prototype.slice.call(child.attributes).forEach(function (attr) {
          var keep = child.tagName === 'IMG' && ['src', 'width', 'height', 'alt'].indexOf(attr.name) >= 0;
          if (!keep) child.removeAttribute(attr.name);
        });
        if (child.tagName === 'IMG') {
          var src = child.getAttribute('src') || '';
          if (src.indexOf('/images/') !== 0) { node.removeChild(child); return; }
          child.setAttribute('loading', 'lazy');
          if (src.indexOf('/images/公式图/') === 0) child.className = 'tex';
        }
        walk(child);
      });
    })(box);
    return box.innerHTML;
  }

  function plain(html) {
    var box = document.createElement('div');
    box.innerHTML = String(html || '');
    return (box.textContent || '').trim();
  }

  function optionMarkup(text) {
    var raw = String(text == null ? '' : text);
    return /<\/?[a-z]/i.test(raw) ? clean(raw) : esc(raw);
  }

  function normalize(answer) {
    return String(answer || '').toUpperCase().split('').filter(Boolean).sort().join('');
  }

  function fmtTime(ms) {
    var sec = Math.max(0, Math.floor(ms / 1000));
    var h = Math.floor(sec / 3600);
    var m = Math.floor((sec % 3600) / 60);
    var s = sec % 60;
    return [h, m, s].map(function (n) { return n < 10 ? '0' + n : String(n); }).join(':');
  }

  function storeKey() {
    return STORE_PREFIX + state.exam;
  }

  function save() {
    try {
      localStorage.setItem(storeKey(), JSON.stringify({
        answers: state.answers,
        flags: state.flags,
        current: state.current,
        startedAt: state.startedAt,
        elapsed: state.elapsed,
        submitted: state.submitted
      }));
    } catch (err) { /* 隐私模式下忽略 */ }
  }

  function restore() {
    var raw = '';
    try { raw = localStorage.getItem(storeKey()) || ''; } catch (err) { raw = ''; }
    if (!raw) return;
    try {
      var data = JSON.parse(raw);
      state.answers = data.answers || {};
      state.flags = data.flags || {};
      state.current = Math.min(Math.max(0, Number(data.current) || 0), Math.max(0, state.items.length - 1));
      state.startedAt = Number(data.startedAt) || 0;
      state.elapsed = Number(data.elapsed) || 0;
      state.submitted = !!data.submitted;
    } catch (err) { /* 损坏记录直接忽略 */ }
  }

  /* ---------------- 组卷 ---------------- */

  function loadJson(url) {
    return fetch(url, { cache: 'force-cache' }).then(function (res) {
      if (!res.ok) throw new Error('数据加载失败：' + url);
      return res.json();
    });
  }

  function boot() {
    var exam = new URLSearchParams(location.search).get('paper') || '';
    if (!exam) { fail('缺少试卷参数，请从试卷库选择一套试卷进入。'); return; }
    state.exam = exam;
    els.name.textContent = shortName(exam);
    els.name.title = exam;
    document.title = shortName(exam) + ' · 套卷模考';

    Promise.all([loadJson('/data/papers.index.json'), loadJson('/data/papers.json')])
      .then(function (res) {
        var index = (res[0] && res[0].papers) || {};
        var list = (res[1] && res[1].papers) || [];
        var paper = list.filter(function (p) { return p.exam === exam; })[0];
        if (!paper) paper = list.filter(function (p) { return String(p.exam).indexOf(exam) >= 0; })[0];
        if (!paper) throw new Error('未找到这套试卷');
        var meta = index[paper.exam] || {};
        state.meta = {
          year: meta.year || paper.year || '',
          region: meta.region || paper.region || '',
          total: meta.total || paper.total || (paper.items || []).length
        };

        // 真实试卷顺序：政治理论 → 常识判断 → 言语理解 → 数量关系 → 判断推理 → 资料分析
        var order = {};
        MODULES.forEach(function (m, i) { order[m.id] = i; });
        var items = (paper.items || []).filter(function (it) { return MODULE_NAME[it.moduleId]; });
        items.sort(function (a, b) {
          return (order[a.moduleId] - order[b.moduleId]) || ((a.number || 0) - (b.number || 0));
        });
        if (!items.length) throw new Error('这套试卷暂无题目');

        var need = [];
        items.forEach(function (it) { if (need.indexOf(it.moduleId) < 0) need.push(it.moduleId); });

        return Promise.all(need.map(function (id) { return loadJson('/data/questions-' + id + '.json'); }))
          .then(function (files) {
            var bank = {};
            need.forEach(function (id, i) {
              var map = {};
              files[i].forEach(function (q) { map[q.id] = q; });
              bank[id] = map;
            });

            // 按模块累计题号：保证题号 1..N 连续，与真实试卷一致
            var offset = {};
            var cursor = 0;
            MODULES.forEach(function (m) {
              offset[m.id] = cursor;
              cursor += items.filter(function (it) { return it.moduleId === m.id; }).length;
            });

            state.items = [];
            items.forEach(function (it) {
              var q = bank[it.moduleId] && bank[it.moduleId][it.qid];
              if (!q) return;
              state.items.push({
                qid: it.qid,
                moduleId: it.moduleId,
                module: MODULE_NAME[it.moduleId],
                chapter: it.chapter || q.chapter || '',
                number: offset[it.moduleId] + state.items.filter(function (x) { return x.moduleId === it.moduleId; }).length + 1,
                sourceNumber: it.number,
                q: q
              });
            });
            if (!state.items.length) throw new Error('这套试卷的题目未能匹配');

            state.meta.total = state.items.length;
            els.meta.textContent = [state.meta.year ? state.meta.year + ' 年' : '', state.meta.region, '共 ' + state.items.length + ' 题']
              .filter(Boolean).join(' · ');

            restore();
            if (!state.startedAt && !state.submitted) {
              renderAll();
              showStart();
            } else {
              renderAll();
              if (state.submitted) {
                els.timer.textContent = fmtTime(state.elapsed);
              } else {
                startTimer();
              }
            }
          });
      })
      .catch(function (err) {
        fail(err.message);
      });
  }

  function fail(message) {
    els.question.innerHTML = '<div class="q-loading">' + esc(message) + '</div>';
    els.name.textContent = '试卷加载失败';
    els.submit.disabled = true;
  }

  /* ---------------- 渲染 ---------------- */

  function answeredCount() {
    return Object.keys(state.answers).filter(function (k) { return state.answers[k]; }).length;
  }

  function renderAll() {
    renderHead();
    renderStructure();
    renderSheet();
    renderQuestion();
  }

  function renderHead() {
    var total = state.items.length;
    els.progress.textContent = total ? '第 ' + (state.current + 1) + ' / ' + total + ' 题' : '第 — / — 题';
    els.answered.textContent = '已答 ' + answeredCount() + '/' + total;
    els.timer.textContent = fmtTime(state.elapsed);
    els.submit.disabled = !total;
    els.submit.textContent = state.submitted ? '查看成绩' : '交卷';
    els.prev.disabled = state.current <= 0;
    els.next.disabled = state.current >= total - 1;
  }

  function moduleRange(moduleId) {
    var list = state.items.filter(function (it) { return it.moduleId === moduleId; });
    if (!list.length) return null;
    return { start: list[0].number, end: list[list.length - 1].number, count: list.length, list: list };
  }

  function renderStructure() {
    var html = MODULES.map(function (m) {
      var range = moduleRange(m.id);
      if (!range) return '';
      var done = range.list.filter(function (it) { return state.answers[it.number - 1]; }).length;
      var active = range.list.some(function (it) { return it.number - 1 === state.current; });
      return '<button type="button" class="exam-module' + (active ? ' active' : '') + '" data-jump="' + (range.start - 1) + '">' +
        '<span><b>' + esc(m.name) + '</b><small>第 ' + range.start + '-' + range.end + ' 题</small></span>' +
        '<i>' + done + '/' + range.count + '</i></button>';
    }).join('');
    els.structure.innerHTML = html;
  }

  function renderSheet() {
    var total = state.items.length;
    els.sheetCount.textContent = total ? answeredCount() + '/' + total : '';
    if (els.sheet.children.length !== total) {
      var cells = '';
      for (var i = 0; i < total; i += 1) {
        cells += '<button type="button" class="sheet-cell" data-index="' + i + '">' + (i + 1) + '</button>';
      }
      els.sheet.innerHTML = cells;
    }
    Array.prototype.forEach.call(els.sheet.children, function (cell, i) {
      var item = state.items[i];
      var answer = state.answers[i] || '';
      var cls = 'sheet-cell';
      if (state.submitted) {
        cls += normalize(answer) === normalize(item.q.answer) ? ' right' : ' wrong';
      } else if (answer) {
        cls += ' done';
      }
      if (state.flags[i]) cls += ' flagged';
      if (i === state.current) cls += ' current';
      cell.className = cls;
      if (state.submitted) {
        cell.title = '正确答案 ' + item.q.answer + (answer ? '，你的答案 ' + answer : '，未作答');
      } else {
        cell.title = '第 ' + (i + 1) + ' 题' + (answer ? '（已答 ' + answer + '）' : '');
      }
    });
  }

  function renderQuestion() {
    var total = state.items.length;
    if (!total) { els.question.innerHTML = '<div class="q-loading">这套试卷暂无题目</div>'; return; }
    var item = state.items[state.current];
    var q = item.q;
    var answer = state.answers[state.current] || '';
    var multi = normalize(q.answer).length > 1;
    var material = String(q.material || '').trim();
    var stem = String(q.stem || '').trim();
    var longMaterial = material.length > 220;

    var html = '<div class="q-head">' +
      '<span class="q-index">第 <b>' + (state.current + 1) + '</b> 题</span>' +
      '<span class="q-tag">' + esc(item.module) + '</span>' +
      (item.chapter ? '<span class="q-tag chapter">' + esc(item.chapter) + '</span>' : '') +
      (multi ? '<span class="q-tag">多选</span>' : '') +
      '<button type="button" class="q-flag' + (state.flags[state.current] ? ' on' : '') + '" data-flag="1">' +
      (state.flags[state.current] ? '已标记' : '标记本题') + '</button>' +
      '</div>';

    if (material) {
      html += '<div class="q-material' + (longMaterial ? '' : ' open') + '">' +
        '<div class="q-material-body">' + clean(material) + '</div>' +
        (longMaterial ? '<button type="button" class="q-material-toggle">展开全部材料</button>' : '') +
        '</div>';
    }

    html += '<div class="q-stem">' + (/<\/?[a-z]/i.test(stem) ? clean(stem) : esc(stem).replace(/\n/g, '<br>')) + '</div>';

    html += '<div class="q-options">' + (q.options || []).map(function (opt) {
      var picked = answer.indexOf(opt.label) >= 0;
      var judge = '';
      if (state.submitted) {
        if (normalize(q.answer).indexOf(opt.label) >= 0) judge = ' right';
        else if (picked) judge = ' wrong';
      }
      return '<button type="button" class="q-option' + (picked ? ' selected' : '') + judge + '" data-label="' + esc(opt.label) + '">' +
        '<i>' + esc(opt.label) + '</i><span>' + optionMarkup(opt.text) + '</span></button>';
    }).join('') + '</div>';

    if (multi && !state.submitted) html += '<p class="q-hint">本题为多选题，可选多项。</p>';

    if (state.submitted) {
      var right = normalize(answer) === normalize(q.answer);
      html += '<div class="q-result">' +
        '<div class="q-result-head">' +
        '<b class="' + (right ? 'ok' : 'bad') + '">' + (right ? '回答正确' : (answer ? '回答错误' : '未作答')) + '</b>' +
        '<span class="mine">正确答案 <b>' + esc(q.answer) + '</b></span>' +
        '<span class="mine">你的答案 <b>' + esc(answer || '—') + '</b></span>' +
        '</div>' +
        (q.analysis ? '<div class="q-analysis">' + clean(q.analysis) + '</div>' : '') +
        (q.exam ? '<p class="q-source">本题溯源：' + esc(q.exam) + '</p>' : '') +
        '</div>';
    }

    els.question.innerHTML = html;
    els.question.scrollTop = 0;

    var toggle = els.question.querySelector('.q-material-toggle');
    if (toggle) {
      toggle.addEventListener('click', function () {
        var panel = toggle.parentNode;
        panel.classList.toggle('open');
        toggle.textContent = panel.classList.contains('open') ? '收起材料' : '展开全部材料';
      });
    }
  }

  function paintOptions() {
    var answer = state.answers[state.current] || '';
    Array.prototype.forEach.call(els.question.querySelectorAll('.q-option'), function (btn) {
      btn.classList.toggle('selected', answer.indexOf(btn.getAttribute('data-label')) >= 0);
    });
  }

  function syncTop() {
    renderHead();
    renderStructure();
    renderSheet();
  }

  /* ---------------- 交互 ---------------- */

  function goTo(index) {
    if (index < 0 || index >= state.items.length || index === state.current) return;
    state.current = index;
    save();
    renderQuestion();
    syncTop();
  }

  function step(delta) {
    goTo(state.current + delta);
  }

  function pick(label) {
    if (state.submitted) return;
    var item = state.items[state.current];
    var multi = normalize(item.q.answer).length > 1;
    var current = state.answers[state.current] || '';
    var next;
    if (multi) {
      var set = current.split('').filter(Boolean);
      var at = set.indexOf(label);
      if (at >= 0) set.splice(at, 1); else set.push(label);
      set.sort();
      next = set.join('');
    } else {
      next = current === label ? '' : label;
    }
    if (next) state.answers[state.current] = next;
    else delete state.answers[state.current];
    save();
    paintOptions();
    syncTop();
  }

  function toggleFlag() {
    if (state.submitted) return;
    if (state.flags[state.current]) delete state.flags[state.current];
    else state.flags[state.current] = 1;
    save();
    var btn = els.question.querySelector('.q-flag');
    if (btn) {
      btn.classList.toggle('on', !!state.flags[state.current]);
      btn.textContent = state.flags[state.current] ? '已标记' : '标记本题';
    }
    renderSheet();
  }

  function startTimer() {
    if (state.timer) return;
    state.timer = setInterval(function () {
      if (!state.startedAt || state.submitted) return;
      state.elapsed = Date.now() - state.startedAt;
      els.timer.textContent = fmtTime(state.elapsed);
    }, 1000);
  }

  function stopTimer() {
    if (!state.timer) return;
    clearInterval(state.timer);
    state.timer = null;
  }

  function beginExam() {
    state.startedAt = Date.now();
    state.elapsed = 0;
    save();
    closeModal();
    renderAll();
    startTimer();
  }

  /* ---------------- 弹层 ---------------- */

  function openModal(html) {
    els.modal.innerHTML = html;
    els.mask.hidden = false;
    document.body.classList.add('modal-open');
  }

  function closeModal() {
    els.mask.hidden = true;
    els.modal.innerHTML = '';
    document.body.classList.remove('modal-open');
  }

  function structureRows() {
    return MODULES.map(function (m) {
      var range = moduleRange(m.id);
      if (!range) return '';
      var pct = Math.round((range.count / state.items.length) * 100);
      return '<div class="modal-row"><span>' + esc(m.name) + '</span><em><i style="width:' + pct + '%"></i></em>' +
        '<b>' + range.count + ' 题</b></div>';
    }).join('');
  }

  function showStart() {
    var total = state.items.length;
    var moduleCount = MODULES.filter(function (m) { return moduleRange(m.id); }).length;
    openModal(
      '<h2>' + esc(shortName(state.exam)) + '</h2>' +
      '<p class="modal-sub">按真实试卷顺序整卷作答，题量与真实考试一致；作答中不显示对错，交卷后统一出分与解析。</p>' +
      '<div class="modal-facts">' +
      '<div class="modal-fact"><b>' + total + '</b><small>整卷题量</small></div>' +
      '<div class="modal-fact"><b>' + moduleCount + '</b><small>考查模块</small></div>' +
      '<div class="modal-fact"><b>' + SUGGEST_MINUTES + '</b><small>建议时长 / 分钟</small></div>' +
      '</div>' +
      '<div class="modal-structure">' + structureRows() + '</div>' +
      '<div class="modal-actions">' +
      '<button type="button" class="primary" data-action="begin">开始考试</button>' +
      '<button type="button" class="ghost" data-action="back">返回试卷库</button>' +
      '</div>'
    );
  }

  function showSubmitConfirm() {
    var total = state.items.length;
    var left = total - answeredCount();
    openModal(
      '<h2>确认交卷？</h2>' +
      '<p class="modal-sub">已答 ' + answeredCount() + ' / ' + total + ' 题' +
      (left ? '，还有 <b>' + left + '</b> 题未作答。' : '，全部题目已作答。') +
      ' 交卷后将显示得分与全部解析。</p>' +
      '<div class="modal-actions">' +
      '<button type="button" class="primary" data-action="confirm">确认交卷</button>' +
      '<button type="button" class="ghost" data-action="close">继续作答</button>' +
      '</div>'
    );
  }

  function showReport() {
    var total = state.items.length;
    var right = state.items.filter(function (it, i) {
      return normalize(state.answers[i]) === normalize(it.q.answer);
    }).length;
    var answered = answeredCount();
    var rate = total ? Math.round((right / total) * 100) : 0;
    var rows = MODULES.map(function (m) {
      var range = moduleRange(m.id);
      if (!range) return '';
      var ok = range.list.filter(function (it) {
        return normalize(state.answers[it.number - 1]) === normalize(it.q.answer);
      }).length;
      var pct = Math.round((ok / range.count) * 100);
      return '<div class="modal-row"><span>' + esc(m.name) + '</span><em><i style="width:' + pct + '%"></i></em>' +
        '<b>' + ok + '/' + range.count + '</b></div>';
    }).join('');

    openModal(
      '<h2>本卷成绩</h2>' +
      '<p class="modal-sub">' + esc(shortName(state.exam)) + ' · 用时 ' + fmtTime(state.elapsed) + '</p>' +
      '<div class="modal-facts">' +
      '<div class="modal-fact"><b>' + rate + '%</b><small>整卷正确率</small></div>' +
      '<div class="modal-fact"><b>' + right + '/' + total + '</b><small>答对题数</small></div>' +
      '<div class="modal-fact"><b>' + answered + '/' + total + '</b><small>已作答题数</small></div>' +
      '</div>' +
      '<div class="modal-structure">' + rows + '</div>' +
      '<div class="modal-actions">' +
      '<button type="button" class="primary" data-action="review">查看解析</button>' +
      '<button type="button" data-action="restart">重新作答</button>' +
      '<button type="button" class="ghost" data-action="back">返回试卷库</button>' +
      '</div>'
    );
  }

  function confirmSubmit() {
    if (state.submitted) return;
    state.submitted = true;
    state.elapsed = state.startedAt ? Date.now() - state.startedAt : state.elapsed;
    stopTimer();
    save();
    renderAll();
    showReport();
  }

  function restart() {
    state.answers = {};
    state.flags = {};
    state.submitted = false;
    state.startedAt = 0;
    state.elapsed = 0;
    state.current = 0;
    stopTimer();
    try { localStorage.removeItem(storeKey()); } catch (err) { /* 忽略 */ }
    closeModal();
    renderAll();
    showStart();
  }

  function leave() {
    openModal(
      '<h2>退出本卷？</h2>' +
      '<p class="modal-sub">当前作答进度会保留，下次从试卷库进入可继续作答。</p>' +
      '<div class="modal-actions">' +
      '<button type="button" class="primary" data-action="back">退出到试卷库</button>' +
      '<button type="button" class="ghost" data-action="close">继续答题</button>' +
      '</div>'
    );
  }

  /* ---------------- 事件 ---------------- */

  els.modal.addEventListener('click', function (event) {
    var btn = event.target.closest('[data-action]');
    if (!btn) return;
    var action = btn.getAttribute('data-action');
    if (action === 'begin') beginExam();
    else if (action === 'confirm') confirmSubmit();
    else if (action === 'review') closeModal();
    else if (action === 'restart') restart();
    else if (action === 'back') { location.href = '/papers'; }
    else if (action === 'close') closeModal();
  });

  els.mask.addEventListener('click', function (event) {
    if (event.target === els.mask && !els.mask.hidden && state.startedAt && !state.submitted) closeModal();
  });

  els.sheet.addEventListener('click', function (event) {
    var cell = event.target.closest('.sheet-cell');
    if (!cell) return;
    goTo(Number(cell.getAttribute('data-index')));
  });

  els.structure.addEventListener('click', function (event) {
    var btn = event.target.closest('.exam-module');
    if (!btn) return;
    goTo(Number(btn.getAttribute('data-jump')));
  });

  els.question.addEventListener('click', function (event) {
    var option = event.target.closest('.q-option');
    if (option) { pick(option.getAttribute('data-label')); return; }
    var flag = event.target.closest('[data-flag]');
    if (flag) toggleFlag();
  });

  els.prev.addEventListener('click', function () { step(-1); });
  els.next.addEventListener('click', function () { step(1); });
  els.submit.addEventListener('click', function () {
    if (state.submitted) { showReport(); return; }
    showSubmitConfirm();
  });
  document.getElementById('exam-exit').addEventListener('click', leave);
  document.getElementById('exam-exit-mobile').addEventListener('click', leave);

  document.addEventListener('keydown', function (event) {
    if (!state.items.length) return;
    var tag = (event.target.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
    if (!els.mask.hidden) {
      // 开考须知与交卷确认不可用 Esc 关掉，避免未开考就丢失入口
      if (event.key === 'Escape' && state.startedAt && !state.submitted) closeModal();
      return;
    }
    if (event.key === 'ArrowRight') { event.preventDefault(); step(1); }
    else if (event.key === 'ArrowLeft') { event.preventDefault(); step(-1); }
    else if (event.key === 'f' || event.key === 'F') toggleFlag();
    else if (/^[a-eA-E]$/.test(event.key)) pick(event.key.toUpperCase());
  });

  window.addEventListener('beforeunload', save);

  boot();
})();
