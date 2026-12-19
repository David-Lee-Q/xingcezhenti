import './styles.css';
import { icon, teacherAvatar } from './icons.js';
import { buildTutorReply, initialTutorMessage, escapeHtml, cleanText } from './tutor.js';

const STORAGE_KEY = 'zhijin-study-v1';
const DATA_BASE = `${import.meta.env.BASE_URL}data/`;
const MODULE_ORDER = ['politics', 'common', 'verbal', 'math', 'logic', 'data'];
const MODULE_COLORS = {
  politics: '#d77861', common: '#b38a37', verbal: '#397dc0',
  math: '#886cad', logic: '#25877e', data: '#cf6f69',
};
const MODULE_SHORT = { politics: '政治', common: '常识', verbal: '言语', math: '数量', logic: '判断', data: '资料' };
const VIEW_META = {
  home: ['学习首页', '把每一道题，变成上岸的底气'],
  practice: ['章节刷题', '真题训练 · 原题解析 · 考点蒸馏'],
  stats: ['数据中心', '看见进步，也看见下一步'],
  plan: ['学习计划', '有条不紊，日拱一卒'],
};

const dateKey = (date = new Date()) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};
const dayAt = (offset) => {
  const date = new Date();
  date.setHours(12, 0, 0, 0);
  date.setDate(date.getDate() + offset);
  return date;
};
const today = () => dateKey();
const uid = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const percent = (part, total) => total ? Math.round(part / total * 100) : 0;
const formatNumber = (value) => new Intl.NumberFormat('zh-CN').format(value || 0);
const formatTime = (seconds = 0) => `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
const readDate = (key) => new Date(`${key}T12:00:00`);

function defaultTasks() {
  return [
    { id: uid(), title: '言语理解 · 逻辑填空 20 题', date: today(), time: '09:30', moduleId: 'verbal', count: 20, done: false },
    { id: uid(), title: '判断推理 · 图形推理 15 题', date: today(), time: '15:00', moduleId: 'logic', count: 15, done: false },
    { id: uid(), title: '错题复盘 · 写出错误原因', date: today(), time: '20:30', moduleId: '', count: 10, done: false },
    { id: uid(), title: '资料分析 · 增长率专项 20 题', date: dateKey(dayAt(1)), time: '19:00', moduleId: 'data', count: 20, done: false },
  ];
}

function loadState() {
  const fallback = {
    answers: {}, favorites: [], sessions: {}, tasks: defaultTasks(),
    dailyTarget: 40, reminder: true, reminderTime: '20:30', moduleId: 'verbal',
  };
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    if (!saved || typeof saved !== 'object') return fallback;
    return {
      ...fallback, ...saved,
      answers: saved.answers && typeof saved.answers === 'object' ? saved.answers : {},
      favorites: Array.isArray(saved.favorites) ? saved.favorites : [],
      tasks: Array.isArray(saved.tasks) ? saved.tasks : fallback.tasks,
      sessions: saved.sessions && typeof saved.sessions === 'object' ? saved.sessions : {},
    };
  } catch {
    return fallback;
  }
}

const state = loadState();
let catalog = { modules: [], total: 0 };
let currentView = 'home';
let currentQuestion = null;
let questionStartedAt = Date.now();
let statsRange = 7;
let selectedDate = today();
let tutorOpen = false;
let tutorTyping = false;
let tutorMessages = [{ role: 'assistant', html: initialTutorMessage() }];
let lastReminderKey = '';
const questionCache = new Map();
const revealed = new Set();
const multiSelections = new Set();
const filters = { chapter: '全部考点', mode: 'all', query: '' };
const app = document.querySelector('#app');
const tutorRoot = document.querySelector('#tutor-root');
const modalRoot = document.querySelector('#modal-root');

function persist() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    toast('本地存储空间不足，本次进度可能无法保存', 'warning');
  }
}

function moduleById(id) {
  return catalog.modules.find((module) => module.id === id) || catalog.modules[0];
}

function allRecords() {
  return Object.entries(state.answers).map(([qid, record]) => ({ qid, ...record }));
}

function recordsInDays(days) {
  const start = dayAt(-days + 1).getTime();
  return allRecords().filter((record) => new Date(record.updatedAt).getTime() >= start);
}

function recordsToday() {
  return allRecords().filter((record) => dateKey(new Date(record.updatedAt)) === today());
}

function studyStreak() {
  const days = new Set(allRecords().map((record) => dateKey(new Date(record.updatedAt))));
  if (!days.size) return 0;
  let streak = 0;
  let cursor = new Date();
  if (!days.has(dateKey(cursor))) cursor = dayAt(-1);
  while (days.has(dateKey(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

function toast(message, type = 'success') {
  const root = document.querySelector('#toast-root');
  const item = document.createElement('div');
  item.className = `toast toast-${type}`;
  item.innerHTML = `${icon(type === 'warning' ? 'bell' : 'checkCircle', 19)}<span>${escapeHtml(message)}</span>`;
  root.append(item);
  requestAnimationFrame(() => item.classList.add('show'));
  setTimeout(() => {
    item.classList.remove('show');
    setTimeout(() => item.remove(), 250);
  }, 2800);
}

function sanitizeRichText(raw = '') {
  const template = document.createElement('template');
  template.innerHTML = String(raw).replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  template.content.querySelectorAll('script,style,iframe,object,embed,form,input,button,link,meta').forEach((node) => node.remove());
  template.content.querySelectorAll('*').forEach((element) => {
    [...element.attributes].forEach((attribute) => {
      const keepImageAttribute = element.tagName === 'IMG' && ['src', 'width', 'height', 'alt'].includes(attribute.name);
      const keepTableAttribute = ['TD', 'TH'].includes(element.tagName) && ['colspan', 'rowspan'].includes(attribute.name);
      if (!keepImageAttribute && !keepTableAttribute) element.removeAttribute(attribute.name);
    });
    if (element.tagName === 'IMG') {
      const src = element.getAttribute('src') || '';
      if (!src.startsWith('/images/')) element.remove();
      else {
        element.setAttribute('src', `${import.meta.env.BASE_URL}${src.replace(/^\/+/, '')}`);
        element.setAttribute('loading', 'lazy');
        element.setAttribute('alt', element.getAttribute('alt') || '题目图表');
      }
    }
  });
  return template.innerHTML;
}

function renderChrome() {
  const meta = VIEW_META[currentView];
  const navItems = [
    ['home', 'home', '学习首页'], ['practice', 'book', '章节刷题'],
    ['stats', 'chart', '数据中心'], ['plan', 'calendar', '学习计划'],
  ];
  const nav = navItems.map(([view, iconName, label]) => `<button class="nav-item ${currentView === view ? 'active' : ''}" data-view="${view}" aria-current="${currentView === view ? 'page' : 'false'}">${icon(iconName, 20)}<span>${label}</span>${view === 'plan' ? `<i>${state.tasks.filter((task) => task.date === today() && !task.done).length}</i>` : ''}</button>`).join('');
  const done = recordsToday().length;
  const progress = percent(done, state.dailyTarget);
  app.innerHTML = `
    <div class="ambient ambient-one"></div><div class="ambient ambient-two"></div><div class="ambient ambient-three"></div>
    <div class="app-shell">
      <aside class="sidebar glass-panel">
        <button class="brand" data-view="home" aria-label="返回学习首页"><span class="brand-mark"><span>知</span>${icon('sparkles', 14)}</span><span class="brand-copy"><b>知津</b><small>行测自习室</small></span></button>
        <div class="nav-caption">我的学习空间</div>
        <nav class="main-nav" aria-label="主导航">${nav}</nav>
        <div class="sidebar-spacer"></div>
        <div class="sidebar-goal">
          <div class="goal-orbit" style="--progress:${progress * 3.6}deg"><div><b>${done}</b><small>/ ${state.dailyTarget} 题</small></div></div>
          <b>今日小目标</b><p>${done >= state.dailyTarget ? '目标达成，记得复盘错题' : `再练 ${Math.max(0, state.dailyTarget - done)} 题，保持自己的节奏`}</p>
          <button data-view="practice">继续练习 ${icon('arrowRight', 15)}</button>
        </div>
        <div class="sidebar-foot"><span class="status-dot"></span> 本地保存 · 安心学习</div>
      </aside>
      <section class="workspace">
        <header class="topbar">
          <button class="mobile-brand" data-view="home" aria-label="知津首页"><span>知</span></button>
          <div class="page-heading"><h1>${meta[0]}</h1><p>${meta[1]}</p></div>
          <div class="topbar-actions">
            <div class="global-search">${icon('search', 18)}<input id="global-search" type="search" placeholder="搜索考点、题干或 qid" value="${escapeHtml(filters.query)}" aria-label="搜索题库"/><kbd>↵</kbd></div>
            <button class="icon-button notification-button" data-action="open-reminders" aria-label="学习提醒">${icon('bell', 20)}${state.reminder ? '<i></i>' : ''}</button>
            <div class="profile-chip"><span>备</span><div><b>备考人</b><small>专注当下</small></div></div>
          </div>
        </header>
        <main id="view-root" class="view-root" tabindex="-1"></main>
        <footer class="app-footer">${catalog.demo ? '公开演示版 · 所有题目均为原创示例，不含仓库真题内容' : '题库整理：ERRRC / xingcezhenti · 仅限个人学习，禁止商业使用与二次分发'}</footer>
      </section>
    </div>
    <nav class="mobile-nav glass-panel" aria-label="移动端导航">${nav}</nav>`;
}

function renderLoading(message = '正在加载真题…') {
  document.querySelector('#view-root').innerHTML = `<div class="loading-state glass-card"><span class="loading-ring"></span><p>${message}</p></div>`;
}

async function fetchDataFile(file) {
  const url = `${DATA_BASE}${file}`;
  const response = await fetch(url);
  const contentType = response.headers.get('content-type') || '';
  if (!response.ok || !contentType.includes('application/json')) {
    throw new Error(`题库文件未找到：${url}。请先运行 npm run data，再重新启动。`);
  }
  return response.json();
}

async function loadModule(id) {
  if (questionCache.has(id)) return questionCache.get(id);
  const module = moduleById(id);
  const questions = await fetchDataFile(module.file);
  questionCache.set(id, questions);
  return questions;
}

function emptyState(iconName, title, copy, action = '') {
  return `<div class="empty-state">${icon(iconName, 34)}<h3>${title}</h3><p>${copy}</p>${action}</div>`;
}

function weekActivity() {
  return Array.from({ length: 7 }, (_, index) => {
    const date = dayAt(index - 6);
    const key = dateKey(date);
    const count = allRecords().filter((record) => dateKey(new Date(record.updatedAt)) === key).length;
    return { key, date, count, label: index === 6 ? '今天' : `周${'日一二三四五六'[date.getDay()]}` };
  });
}

function moduleStats(range = Infinity) {
  const records = Number.isFinite(range) ? recordsInDays(range) : allRecords();
  return catalog.modules.map((module) => {
    const items = records.filter((record) => record.moduleId === module.id);
    const correct = items.filter((record) => record.correct).length;
    const elapsed = items.reduce((sum, record) => sum + (record.elapsed || 0), 0);
    return { ...module, answered: items.length, correct, accuracy: percent(correct, items.length), elapsed };
  });
}

function taskItem(task, compact = false) {
  return `<div class="task-item ${task.done ? 'done' : ''} ${compact ? 'compact' : ''}">
    <button class="task-check" data-action="toggle-task" data-id="${task.id}" aria-label="${task.done ? '标记为未完成' : '完成任务'}">${task.done ? icon('check', 14) : ''}</button>
    <div class="task-copy"><b>${escapeHtml(task.title)}</b><span>${icon('clock', 13)} ${task.time || '时间待定'}${task.count ? ` · ${task.count} 题` : ''}</span></div>
    ${compact ? '' : `<button class="task-delete" data-action="delete-task" data-id="${task.id}" aria-label="删除任务">${icon('trash', 16)}</button>`}
  </div>`;
}

function renderHome() {
  const hour = new Date().getHours();
  const greeting = hour < 6 ? '夜深了' : hour < 11 ? '早上好' : hour < 14 ? '中午好' : hour < 18 ? '下午好' : '晚上好';
  const todayCount = recordsToday().length;
  const todayCorrect = recordsToday().filter((record) => record.correct).length;
  const progress = percent(todayCount, state.dailyTarget);
  const activeModule = moduleById(state.moduleId);
  const todayTasks = state.tasks.filter((task) => task.date === today()).sort((a, b) => a.time.localeCompare(b.time));
  const activities = weekActivity();
  const maxActivity = Math.max(...activities.map((item) => item.count), state.dailyTarget, 1);
  const stats = moduleStats();
  const moduleCards = catalog.modules.map((module, index) => {
    const moduleRecord = stats.find((item) => item.id === module.id);
    const moduleProgress = percent(moduleRecord.answered, module.total);
    return `<button class="module-card glass-card reveal-item" style="--delay:${index * 55}ms;--module-color:${MODULE_COLORS[module.id]}" data-action="open-module" data-module="${module.id}">
      <div class="module-card-top"><span class="module-symbol">${MODULE_SHORT[module.id].slice(0, 1)}</span><span class="module-count">${formatNumber(module.total)} 题 ${icon('arrowUpRight', 16)}</span></div>
      <h3>${module.name}</h3><p>${module.chapters.slice(0, 3).map((chapter) => chapter.name).join(' · ') || '按试卷顺序练习'}</p>
      <div class="module-progress"><span><i style="width:${moduleProgress}%"></i></span><small>${moduleRecord.answered ? `已练 ${moduleRecord.answered} 题 · 正确率 ${moduleRecord.accuracy}%` : '开始第一组练习'}</small></div>
    </button>`;
  }).join('');

  document.querySelector('#view-root').innerHTML = `<div class="home-layout">
    <div class="home-primary">
      <section class="welcome-line reveal-item"><div><span class="date-pill">${new Intl.DateTimeFormat('zh-CN', { month: 'long', day: 'numeric', weekday: 'long' }).format(new Date())}</span><h2>${greeting}，<span>备考人</span></h2><p>不追赶别人，只完成今天的这一小步。</p></div><div class="streak-pill">${icon('flame', 18)}<b>${studyStreak()}</b> 天连续学习</div></section>
      <section class="daily-hero glass-card reveal-item" style="--delay:70ms">
        <div class="hero-glow"></div><div class="hero-orbit orbit-a"></div><div class="hero-orbit orbit-b"></div>
        <div class="hero-copy"><span class="eyebrow">${icon('sparkles', 15)} TODAY'S FOCUS</span><h2>今天，也向<br/>上岸靠近一点。</h2><p>从「${activeModule.name}」继续，把零散时间变成真正的积累。</p><button class="primary-button light" data-action="continue-practice">${icon('play', 17)} 继续上次练习 <span>${activeModule.name}</span></button></div>
        <div class="hero-progress"><div class="liquid-ring" style="--progress:${progress * 3.6}deg"><div class="liquid-ring-inner"><small>今日完成</small><b>${todayCount}<em> / ${state.dailyTarget}</em></b><span>${progress}%</span></div></div><div class="hero-mini-stats"><span><b>${percent(todayCorrect, todayCount)}%</b>今日正确率</span><i></i><span><b>${formatNumber(catalog.total)}</b>${catalog.demo ? '原创演示题' : '精选真题'}</span></div></div>
      </section>
      <div class="section-heading reveal-item" style="--delay:120ms"><div><span class="section-kicker">CHAPTERS</span><h2>按章节，逐个击破</h2></div><button class="text-button" data-view="practice">全部章节 ${icon('arrowRight', 16)}</button></div>
      <section class="module-grid">${moduleCards}</section>
      <section class="week-card glass-card reveal-item" style="--delay:180ms">
        <div class="card-heading"><div><span class="section-kicker">WEEKLY RHYTHM</span><h3>本周学习节奏</h3></div><span class="soft-badge">共 ${activities.reduce((sum, item) => sum + item.count, 0)} 题</span></div>
        <div class="mini-week-chart">${activities.map((item) => `<div class="mini-day"><div class="mini-bar-track"><span style="height:${Math.max(5, item.count / maxActivity * 100)}%" class="${item.count ? '' : 'empty'}"></span><i>${item.count || ''}</i></div><small>${item.label}</small></div>`).join('')}</div>
      </section>
    </div>
    <aside class="home-aside">
      <section class="glass-card agenda-card reveal-item" style="--delay:100ms"><div class="card-heading"><div><span class="section-kicker">TO DO</span><h3>今日安排</h3></div><button class="small-icon-button" data-action="add-task" aria-label="添加任务">${icon('plus', 18)}</button></div>
        <div class="agenda-date"><b>${new Date().getDate()}</b><span>${new Intl.DateTimeFormat('zh-CN', { month: 'long' }).format(new Date())}<small>${new Intl.DateTimeFormat('zh-CN', { weekday: 'long' }).format(new Date())}</small></span><i>${todayTasks.filter((task) => !task.done).length} 项待完成</i></div>
        <div class="agenda-list">${todayTasks.length ? todayTasks.slice(0, 4).map((task) => taskItem(task, true)).join('') : emptyState('calendar', '今天还没有安排', '添加一个小目标，开始学习吧。')}</div>
        <button class="secondary-button full" data-view="plan">查看完整计划 ${icon('arrowRight', 15)}</button>
      </section>
      <section class="glass-card insight-card reveal-item" style="--delay:150ms"><span class="insight-icon">${icon('bulb', 23)}</span><span class="section-kicker">STUDY NOTE</span><h3>先复盘，再刷新题</h3><p>错题不是负担，是大脑留下的路标。说清“为什么错”，比再做十题更重要。</p><button class="text-button" data-action="ask-stats">让小津分析一下 ${icon('arrowRight', 15)}</button></section>
      <section class="glass-card reminder-mini reveal-item" style="--delay:200ms"><div class="reminder-mini-icon">${icon('bell', 20)}</div><div><b>每日学习提醒</b><span>${state.reminder ? `${state.reminderTime} · 已开启` : '当前已关闭'}</span></div><button class="switch ${state.reminder ? 'on' : ''}" role="switch" aria-checked="${state.reminder}" data-action="toggle-reminder"><i></i></button></section>
    </aside>
  </div>`;
}

function filteredQuestions() {
  const questions = questionCache.get(state.moduleId) || [];
  const query = filters.query.trim().toLowerCase();
  return questions.filter((question) => {
    if (filters.chapter !== '全部考点' && question.chapter !== filters.chapter) return false;
    const answer = state.answers[question.id];
    if (filters.mode === 'unanswered' && answer) return false;
    if (filters.mode === 'wrong' && (!answer || answer.correct)) return false;
    if (filters.mode === 'favorite' && !state.favorites.includes(question.id)) return false;
    if (query && !`${question.id} ${question.chapter} ${cleanText(question.stem)} ${question.exam}`.toLowerCase().includes(query)) return false;
    return true;
  });
}

function renderPractice() {
  const module = moduleById(state.moduleId);
  const questions = filteredQuestions();
  if (!questions.length) {
    currentQuestion = null;
    document.querySelector('#view-root').innerHTML = `<div class="practice-topline"><button class="back-button" data-view="home">${icon('chevronLeft', 18)} 返回首页</button><h2>${module.name}</h2></div><section class="glass-card practice-empty">${emptyState('search', '没有找到匹配的题目', '试试清除搜索词或切换筛选条件。', '<button class="primary-button" data-action="clear-filters">清除筛选</button>')}</section>${renderChapterMobile(module)}`;
    return;
  }
  const savedQid = state.sessions[state.moduleId];
  let index = questions.findIndex((question) => question.id === savedQid);
  if (index < 0) index = 0;
  const question = questions[index];
  if (currentQuestion?.id !== question.id) {
    questionStartedAt = Date.now();
    multiSelections.clear();
  }
  currentQuestion = question;
  state.sessions[state.moduleId] = question.id;
  const answerRecord = state.answers[question.id];
  const isRevealed = revealed.has(question.id) || Boolean(answerRecord);
  const isMulti = question.answer.length > 1;
  const favorite = state.favorites.includes(question.id);
  const moduleAnswers = allRecords().filter((record) => record.moduleId === module.id);
  const chapterAnswers = questions.filter((item) => state.answers[item.id]).length;
  const filterModes = [['all', '全部'], ['unanswered', '未做'], ['wrong', '错题'], ['favorite', '收藏']];
  const chapterButtons = [{ name: '全部考点', count: module.total }, ...module.chapters].map((chapter) => `<button class="chapter-nav-item ${filters.chapter === chapter.name ? 'active' : ''}" data-action="select-chapter" data-chapter="${escapeHtml(chapter.name)}"><span>${escapeHtml(chapter.name)}</span><i>${formatNumber(chapter.count)}</i></button>`).join('');
  const questionOptions = question.options.length ? question.options : [{ label: 'A', text: '正确' }, { label: 'B', text: '错误' }];
  const options = questionOptions.map((option) => {
    const selected = answerRecord ? answerRecord.selected.includes(option.label) : isMulti && multiSelections.has(option.label);
    const correct = isRevealed && question.answer.includes(option.label);
    const wrong = isRevealed && selected && !question.answer.includes(option.label);
    return `<button class="answer-option ${selected ? 'selected' : ''} ${correct ? 'correct' : ''} ${wrong ? 'wrong' : ''}" data-action="answer" data-label="${option.label}" aria-pressed="${selected}" ${isRevealed ? 'disabled' : ''}><span class="option-label">${option.label}</span><span class="option-text rich-text">${sanitizeRichText(option.text)}</span><span class="option-state">${correct ? icon('check', 17) : wrong ? icon('close', 17) : ''}</span></button>`;
  }).join('');
  const multiSubmit = isMulti && !isRevealed ? `<div class="multi-submit"><span>本题为多选题 · 已选 <b>${[...multiSelections].sort().join('') || '—'}</b></span><button class="primary-button" data-action="submit-multi" ${multiSelections.size ? '' : 'disabled'}>提交答案 ${icon('check', 15)}</button></div>` : '';
  const sheetSize = 60;
  const sheetStart = Math.max(0, Math.min(index - 25, questions.length - sheetSize));
  const sheetQuestions = questions.slice(sheetStart, sheetStart + sheetSize);
  const sheet = sheetQuestions.map((item) => {
    const record = state.answers[item.id];
    const className = item.id === question.id ? 'current' : record ? record.correct ? 'done' : 'wrong' : '';
    return `<button class="sheet-number ${className}" data-action="select-question" data-qid="${item.id}" aria-label="第 ${item.number} 题">${item.number}</button>`;
  }).join('');
  const analysis = isRevealed ? `<section class="answer-analysis ${answerRecord ? answerRecord.correct ? 'is-correct' : 'is-wrong' : ''}">
    <div class="analysis-result"><span>${answerRecord ? answerRecord.correct ? icon('checkCircle', 23) : icon('xCircle', 23) : icon('source', 23)}</span><div><h3>${answerRecord ? answerRecord.correct ? '回答正确，保持这个思路' : `这题选 ${question.answer}，我们一起看懂它` : `正确答案：${question.answer}`}</h3><p>${answerRecord ? `你的答案 ${answerRecord.selected} · 用时 ${formatTime(answerRecord.elapsed)}` : '本题仅查看解析，未计入成绩'}</p></div><button class="tutor-ask-button" data-action="ask-current">${icon('sparkles', 16)} 问小津</button></div>
    <div class="analysis-body"><div class="analysis-title"><b>官方解析</b><span>答案以原题为唯一事实源</span></div><div class="rich-text analysis-rich">${sanitizeRichText(question.analysis)}</div><div class="source-line">${icon('source', 14)} ${escapeHtml(question.exam)} · 第 ${question.number} 题 · qid ${question.id}</div></div>
    <div class="analysis-actions"><button class="text-button" data-action="retry-question">${icon('rotate', 15)} 重新作答</button><button class="text-button" data-action="ask-current">获取 RIA++ 蒸馏讲解 ${icon('arrowRight', 15)}</button></div>
  </section>` : `<div class="question-hint">${icon('bulb', 16)} 先独立作答，再查看解析。你也可以 <button data-action="ask-current">让小津给一点思路</button><span>·</span><button data-action="reveal-question">查看解析</button></div>`;

  document.querySelector('#view-root').innerHTML = `<div class="practice-topline"><button class="back-button" data-view="home">${icon('chevronLeft', 18)} 学习首页</button><div class="practice-title-mobile"><b>${module.name}</b><span>${filters.chapter}</span></div><div class="practice-source"><span class="status-dot"></span> ${formatNumber(module.total)} 道本地真题</div></div>
    ${renderChapterMobile(module)}
    <div class="practice-toolbar glass-card"><div class="filter-tabs">${filterModes.map(([mode, label]) => `<button class="${filters.mode === mode ? 'active' : ''}" data-action="set-filter" data-mode="${mode}">${label}${mode === 'wrong' ? `<i>${moduleAnswers.filter((record) => !record.correct).length}</i>` : ''}</button>`).join('')}</div><div class="practice-search">${icon('search', 16)}<input id="practice-search" type="search" placeholder="在当前模块搜索" value="${escapeHtml(filters.query)}"/><button data-action="practice-search">搜索</button></div></div>
    <div class="practice-layout">
      <aside class="chapter-panel glass-card"><div class="chapter-panel-title"><span>章节目录</span><small>${module.chapters.length} 个考点</small></div><div class="chapter-nav">${chapterButtons}</div><div class="chapter-legend"><span><i class="done"></i>已掌握</span><span><i class="wrong"></i>需复盘</span></div></aside>
      <section class="question-column">
        <article class="question-card glass-card">
          <div class="question-meta"><div><span class="question-index">${String(index + 1).padStart(2, '0')}<i> / ${questions.length}</i></span><span class="chapter-tag">${escapeHtml(question.chapter)}</span><span class="year-tag">${question.year} · ${escapeHtml(question.region)}</span>${isMulti ? '<span class="year-tag">多选题</span>' : ''}</div><button class="bookmark-button ${favorite ? 'active' : ''}" data-action="toggle-favorite" aria-label="${favorite ? '取消收藏' : '收藏本题'}">${icon('bookmark', 20)}</button></div>
          <div class="question-context"><span>${escapeHtml(question.exam)}</span><span class="question-timer">${icon('clock', 14)} <b id="question-timer">${formatTime(answerRecord?.elapsed || 0)}</b></span></div>
          ${question.material ? `<details class="material-box" open><summary>${icon('source', 16)} 查看本题材料 ${icon('chevronDown', 15)}</summary><div class="rich-text material-content">${sanitizeRichText(question.material)}</div></details>` : ''}
          <div class="question-stem rich-text">${sanitizeRichText(question.stem)}</div>
          <div class="answer-options">${options}</div>${multiSubmit}${analysis}
          <div class="question-footer"><button class="secondary-button" data-action="previous-question" ${index === 0 ? 'disabled' : ''}>${icon('chevronLeft', 17)} 上一题</button><button class="question-map-mobile" data-action="scroll-answer-sheet">${icon('grid', 17)} 答题卡</button><button class="primary-button" data-action="next-question">${index === questions.length - 1 ? '回到第一题' : '下一题'} ${icon('arrowRight', 17)}</button></div>
        </article>
      </section>
      <aside class="answer-sheet glass-card" id="answer-sheet"><div class="card-heading"><div><span class="section-kicker">ANSWER SHEET</span><h3>答题卡</h3></div><span>${chapterAnswers} / ${questions.length}</span></div><div class="sheet-progress"><span><i style="width:${percent(chapterAnswers, questions.length)}%"></i></span><small>当前筛选完成度 ${percent(chapterAnswers, questions.length)}%</small></div><div class="sheet-grid">${sheet}</div>${questions.length > sheetSize ? `<p class="sheet-note">显示当前位置前后 ${sheetQuestions.length} 题，可通过下一题继续</p>` : ''}<div class="sheet-legend"><span><i class="done"></i>答对</span><span><i class="wrong"></i>答错</span><span><i class="current"></i>当前</span></div><button class="tutor-side-card" data-action="ask-current"><span>${teacherAvatar('side')}</span><div><b>卡住了吗？</b><small>小津用考点卡带你拆解</small></div>${icon('arrowRight', 16)}</button></aside>
    </div>`;
}

function renderChapterMobile(module) {
  return `<div class="mobile-chapter-bar glass-card"><span style="--module-color:${MODULE_COLORS[module.id]}">${MODULE_SHORT[module.id].slice(0, 1)}</span><select data-action="chapter-select" aria-label="选择考点"><option ${filters.chapter === '全部考点' ? 'selected' : ''}>全部考点</option>${module.chapters.map((chapter) => `<option ${filters.chapter === chapter.name ? 'selected' : ''} value="${escapeHtml(chapter.name)}">${escapeHtml(chapter.name)}（${chapter.count}）</option>`).join('')}</select>${icon('chevronDown', 16)}</div>`;
}

function renderStats() {
  const records = recordsInDays(statsRange);
  const correct = records.filter((record) => record.correct).length;
  const accuracy = percent(correct, records.length);
  const minutes = Math.round(records.reduce((sum, record) => sum + (record.elapsed || 0), 0) / 60);
  const stats = moduleStats(statsRange);
  const practiced = stats.filter((module) => module.answered > 0);
  const weakest = [...practiced].sort((a, b) => a.accuracy - b.accuracy)[0];
  const strongest = [...practiced].sort((a, b) => b.accuracy - a.accuracy)[0];
  const score = records.length ? Math.round(accuracy * 0.75 + Math.min(records.length / 100, 1) * 25) : 0;
  const activities = weekActivity();
  const maxActivity = Math.max(...activities.map((item) => item.count), 1);
  const wrongRecords = [...records].filter((record) => !record.correct).sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt)).slice(0, 6);
  const evaluation = !records.length ? '完成一组练习后，这里会生成你的能力画像。' : records.length < 20 ? `当前样本为 ${records.length} 题，结论仅供安排复习。建议再完成 ${20 - records.length} 题，让评估更稳定。` : weakest ? `「${weakest.name}」是当前优先提升项，正确率 ${weakest.accuracy}%。建议回看错题的考点定位，再做同类题验证。` : '继续保持，逐步增加样本量。';

  document.querySelector('#view-root').innerHTML = `<div class="stats-header"><div><span class="date-pill">LEARNING REPORT</span><h2>每一步，都有迹可循</h2><p>统计只来自你的真实作答，样本越充分，评估越有参考价值。</p></div><div class="range-switch"><button class="${statsRange === 7 ? 'active' : ''}" data-action="stats-range" data-days="7">近 7 天</button><button class="${statsRange === 30 ? 'active' : ''}" data-action="stats-range" data-days="30">近 30 天</button><button class="${statsRange === 3650 ? 'active' : ''}" data-action="stats-range" data-days="3650">全部</button></div></div>
    ${!records.length ? `<div class="data-notice glass-card">${icon('chart', 19)}<span>当前时间范围还没有作答数据</span><button data-view="practice">去完成第一组练习 ${icon('arrowRight', 15)}</button></div>` : ''}
    <section class="stat-summary-grid">${[
      ['book', '完成题目', records.length, '题', '累计每一次认真作答'],
      ['target', '综合正确率', accuracy, '%', `${correct} 题回答正确`],
      ['clock', '专注用时', minutes, '分钟', '按答题页面计时统计'],
      ['flame', '连续学习', studyStreak(), '天', '保持自己的学习节奏'],
    ].map(([iconName, label, value, unit, note], index) => `<article class="stat-summary glass-card reveal-item" style="--delay:${index * 50}ms"><span class="stat-icon stat-icon-${index}">${icon(iconName, 21)}</span><div><small>${label}</small><b>${value}<em>${unit}</em></b><p>${note}</p></div></article>`).join('')}</section>
    <div class="stats-main-grid">
      <section class="glass-card activity-chart-card"><div class="card-heading"><div><span class="section-kicker">ACTIVITY</span><h3>近 7 天练习量</h3></div><span class="soft-badge">目标 ${state.dailyTarget} 题/天</span></div><div class="activity-chart"><div class="chart-gridlines"><i></i><i></i><i></i><i></i></div>${activities.map((item) => `<div class="activity-column"><span class="activity-value">${item.count}</span><div class="activity-track"><i style="height:${item.count / maxActivity * 100}%" class="${item.key === today() ? 'today' : ''}"></i><span class="target-line" style="bottom:${Math.min(100, state.dailyTarget / maxActivity * 100)}%"></span></div><small>${item.label}</small><em>${item.date.getDate()}日</em></div>`).join('')}</div><div class="chart-caption"><span><i></i>每日答题数</span><span><i></i>每日目标</span></div></section>
      <section class="glass-card evaluation-card"><div class="card-heading"><div><span class="section-kicker">EVALUATION</span><h3>阶段能力评估</h3></div>${icon('award', 22)}</div><div class="evaluation-score"><div class="score-ring" style="--score:${score * 3.6}deg"><span><b>${score}</b><small>综合指数</small></span></div><div><b>${!records.length ? '等待你的第一组数据' : score >= 80 ? '状态出色，继续精进' : score >= 60 ? '基础扎实，稳步提升' : '找到短板，正在蓄力'}</b><p>${evaluation}</p></div></div><div class="evaluation-notes"><span>${icon('trend', 17)}<b>优势模块</b><em>${strongest ? `${strongest.name} · ${strongest.accuracy}%` : '待形成'}</em></span><span>${icon('target', 17)}<b>优先突破</b><em>${weakest ? `${weakest.name} · ${weakest.accuracy}%` : '待形成'}</em></span></div><button class="secondary-button full" data-action="ask-stats">让小津解读报告 ${icon('sparkles', 16)}</button></section>
    </div>
    <div class="stats-secondary-grid">
      <section class="glass-card module-performance"><div class="card-heading"><div><span class="section-kicker">MODULES</span><h3>模块掌握度</h3></div><small>正确率 / 已答题数</small></div><div class="performance-list">${stats.map((module) => `<button class="performance-row" data-action="open-module" data-module="${module.id}"><span class="performance-symbol" style="--module-color:${MODULE_COLORS[module.id]}">${MODULE_SHORT[module.id].slice(0, 1)}</span><div><b>${module.name}<small>${module.answered} 题</small></b><span><i style="width:${module.accuracy}%;--module-color:${MODULE_COLORS[module.id]}"></i></span></div><strong>${module.answered ? `${module.accuracy}%` : '—'}</strong>${icon('chevronRight', 15)}</button>`).join('')}</div></section>
      <section class="glass-card wrong-review"><div class="card-heading"><div><span class="section-kicker">REVIEW</span><h3>最近错题</h3></div><button class="text-button" data-action="open-wrong-book">错题本 ${icon('arrowRight', 14)}</button></div><div class="wrong-list">${wrongRecords.length ? wrongRecords.map((record) => { const module = moduleById(record.moduleId); return `<button data-action="open-question" data-module="${record.moduleId}" data-qid="${record.qid}"><span style="--module-color:${MODULE_COLORS[record.moduleId]}">${MODULE_SHORT[record.moduleId]?.slice(0, 1) || '题'}</span><div><b>${module.name} · ${escapeHtml(record.chapter || '未分类')}</b><small>你的答案 ${record.selected} · ${dateKey(new Date(record.updatedAt))}</small></div><em>qid ${record.qid}</em>${icon('chevronRight', 15)}</button>`; }).join('') : emptyState('checkCircle', records.length ? '这个周期没有错题' : '错题会出现在这里', records.length ? '状态很好，继续保持。' : '认真作答，也认真复盘。')}</div></section>
    </div>`;
}

function currentWeek() {
  const now = new Date();
  now.setHours(12, 0, 0, 0);
  const mondayOffset = (now.getDay() + 6) % 7;
  now.setDate(now.getDate() - mondayOffset);
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(now);
    date.setDate(now.getDate() + index);
    return date;
  });
}

function renderPlan() {
  const week = currentWeek();
  const weekTasks = state.tasks.filter((task) => week.some((date) => dateKey(date) === task.date));
  const selectedTasks = state.tasks.filter((task) => task.date === selectedDate).sort((a, b) => (a.time || '99').localeCompare(b.time || '99'));
  const doneCount = weekTasks.filter((task) => task.done).length;
  const stats = moduleStats(30);
  const weakest = [...stats.filter((module) => module.answered >= 3)].sort((a, b) => a.accuracy - b.accuracy)[0];
  document.querySelector('#view-root').innerHTML = `<div class="plan-header"><div><span class="date-pill">STUDY PLANNER</span><h2>把目标，落到每一天</h2><p>适量、具体、能完成，才是好计划。</p></div><button class="primary-button" data-action="add-task">${icon('plus', 18)} 新建任务</button></div>
    <section class="glass-card week-calendar"><div class="calendar-top"><div><b>${week[0].getFullYear()} 年 ${week[0].getMonth() + 1} 月</b><span>本周完成 ${doneCount} / ${weekTasks.length} 项</span></div><div class="week-completion"><span><i style="width:${percent(doneCount, weekTasks.length)}%"></i></span><b>${percent(doneCount, weekTasks.length)}%</b></div></div><div class="week-days">${week.map((date) => { const key = dateKey(date); const tasks = state.tasks.filter((task) => task.date === key); return `<button class="week-day ${key === selectedDate ? 'selected' : ''} ${key === today() ? 'today' : ''}" data-action="select-date" data-date="${key}"><small>周${'日一二三四五六'[date.getDay()]}</small><b>${date.getDate()}</b><span>${tasks.length ? `<i></i>${tasks.filter((task) => task.done).length}/${tasks.length}` : '<em>自由</em>'}</span></button>`; }).join('')}</div></section>
    <div class="plan-grid">
      <section class="glass-card daily-task-card"><div class="card-heading"><div><span class="section-kicker">DAILY TASKS</span><h3>${selectedDate === today() ? '今日任务' : `${readDate(selectedDate).getMonth() + 1} 月 ${readDate(selectedDate).getDate()} 日任务`}</h3></div><span class="soft-badge">${selectedTasks.filter((task) => !task.done).length} 项待完成</span></div><div class="plan-task-list">${selectedTasks.length ? selectedTasks.map((task) => taskItem(task)).join('') : emptyState('calendar', '这一天还没有任务', '给自己安排一小组练习，或者留作休息日。', '<button class="secondary-button" data-action="add-task">添加学习任务</button>')}</div>${selectedTasks.length ? `<button class="secondary-button full add-task-inline" data-action="add-task">${icon('plus', 16)} 继续添加</button>` : ''}</section>
      <aside class="plan-settings">
        <section class="glass-card reminder-settings"><div class="card-heading"><div><span class="section-kicker">REMINDER</span><h3>计划与提醒</h3></div><span class="settings-bell">${icon('bell', 20)}</span></div><div class="setting-row"><div><b>每日学习提醒</b><span>浏览器通知 + 页面提醒</span></div><button class="switch ${state.reminder ? 'on' : ''}" role="switch" aria-checked="${state.reminder}" data-action="toggle-reminder"><i></i></button></div><label class="time-setting"><span>提醒时间</span><input type="time" value="${state.reminderTime}" data-action="reminder-time"/></label><p class="setting-note">${icon('shield', 14)} 离开页面后，系统通知需浏览器授权；页面打开时始终可接收站内提醒。</p></section>
        <section class="glass-card target-settings"><div class="card-heading"><div><span class="section-kicker">DAILY GOAL</span><h3>每日题量目标</h3></div>${icon('target', 21)}</div><div class="target-stepper"><button data-action="target-minus" aria-label="减少目标">${icon('minus', 18)}</button><div><b>${state.dailyTarget}</b><span>题 / 天</span></div><button data-action="target-plus" aria-label="增加目标">${icon('plus', 18)}</button></div><input class="target-range" type="range" min="10" max="100" step="5" value="${state.dailyTarget}" data-action="target-range" aria-label="每日题量目标"/><div class="range-labels"><span>轻量 10</span><span>冲刺 100</span></div></section>
        <section class="glass-card plan-advice"><span class="insight-icon">${icon('brain', 22)}</span><h3>智能计划建议</h3><p>${weakest ? `近 30 天「${weakest.name}」正确率为 ${weakest.accuracy}%，建议安排一组 15 题专项练习。` : '积累至少 3 道同模块作答后，我会根据真实数据给出更具体的计划建议。'}</p><button class="text-button" data-action="add-recommended" ${weakest ? `data-module="${weakest.id}"` : 'disabled'}>加入今日计划 ${icon('arrowRight', 15)}</button></section>
      </aside>
    </div>`;
}

function renderView() {
  renderChrome();
  if (currentView === 'home') renderHome();
  if (currentView === 'practice') renderPractice();
  if (currentView === 'stats') renderStats();
  if (currentView === 'plan') renderPlan();
  renderTutor();
}

async function openPractice(moduleId = state.moduleId, qid = '', options = {}) {
  state.moduleId = moduleId;
  if (!options.keepFilters) {
    filters.chapter = '全部考点';
    filters.mode = 'all';
    filters.query = '';
  }
  if (options.mode) filters.mode = options.mode;
  currentView = 'practice';
  renderChrome();
  renderLoading();
  renderTutor();
  try {
    await loadModule(moduleId);
    if (qid) state.sessions[moduleId] = qid;
    persist();
    renderPractice();
  } catch (error) {
    document.querySelector('#view-root').innerHTML = `<section class="glass-card practice-empty">${emptyState('book', '题库暂时无法加载', error.message, '<button class="primary-button" data-action="retry-load">重新加载</button>')}</section>`;
  }
}

function answerCurrent(label) {
  if (!currentQuestion || state.answers[currentQuestion.id] || revealed.has(currentQuestion.id)) return;
  if (currentQuestion.answer.length > 1) {
    if (multiSelections.has(label)) multiSelections.delete(label);
    else multiSelections.add(label);
    renderPractice();
    return;
  }
  recordCurrentAnswer(label);
}

function recordCurrentAnswer(selected) {
  const correctAnswer = [...currentQuestion.answer].sort().join('');
  const elapsed = Math.max(1, Math.round((Date.now() - questionStartedAt) / 1000));
  state.answers[currentQuestion.id] = {
    selected,
    correct: selected === correctAnswer,
    moduleId: state.moduleId,
    chapter: currentQuestion.chapter,
    elapsed,
    updatedAt: new Date().toISOString(),
  };
  persist();
  renderPractice();
  renderTutor();
  if (selected === correctAnswer) toast('回答正确，思路已记录');
}

function moveQuestion(direction) {
  const questions = filteredQuestions();
  if (!questions.length || !currentQuestion) return;
  const index = questions.findIndex((question) => question.id === currentQuestion.id);
  const nextIndex = (index + direction + questions.length) % questions.length;
  state.sessions[state.moduleId] = questions[nextIndex].id;
  persist();
  renderPractice();
  document.querySelector('.question-card')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function showTaskModal() {
  const date = selectedDate || today();
  modalRoot.innerHTML = `<div class="modal-backdrop" data-action="close-modal"><form class="task-modal glass-card" id="task-form"><div class="modal-heading"><div><span class="section-kicker">NEW TASK</span><h2>安排一个学习任务</h2><p>具体一点，也轻松一点。</p></div><button type="button" class="icon-button" data-action="close-modal">${icon('close', 19)}</button></div><label class="form-field"><span>任务名称</span><input name="title" placeholder="例如：逻辑填空专项复盘" maxlength="40"/></label><div class="form-row"><label class="form-field"><span>练习模块</span><select name="moduleId">${catalog.modules.map((module) => `<option value="${module.id}" ${module.id === state.moduleId ? 'selected' : ''}>${module.name}</option>`).join('')}</select></label><label class="form-field"><span>计划题量</span><input name="count" type="number" min="1" max="200" value="20" required/></label></div><div class="form-row"><label class="form-field"><span>完成日期</span><input name="date" type="date" value="${date}" required/></label><label class="form-field"><span>提醒时间</span><input name="time" type="time" value="${state.reminderTime}" required/></label></div><div class="modal-tip">${icon('bell', 16)} 到点后会收到页面提醒；授权后也可发送浏览器通知。</div><button class="primary-button full" type="submit">${icon('calendar', 17)} 加入学习计划</button></form></div>`;
  modalRoot.querySelector('.task-modal').addEventListener('click', (event) => event.stopPropagation());
  modalRoot.querySelector('#task-form').addEventListener('submit', (event) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const module = moduleById(data.get('moduleId'));
    const count = clamp(Number(data.get('count')) || 20, 1, 200);
    const title = String(data.get('title') || '').trim() || `${module.name} · 专项练习 ${count} 题`;
    state.tasks.push({ id: uid(), title, date: String(data.get('date')), time: String(data.get('time')), moduleId: module.id, count, done: false });
    selectedDate = String(data.get('date'));
    persist();
    modalRoot.innerHTML = '';
    if (currentView !== 'plan') currentView = 'plan';
    renderView();
    toast('学习任务已加入计划');
  });
}

async function toggleReminder() {
  if (!state.reminder && 'Notification' in window && Notification.permission === 'default') {
    try {
      const permission = await Notification.requestPermission();
      if (permission === 'denied') toast('未获得系统通知权限，将使用页面内提醒', 'warning');
    } catch {
      toast('当前浏览器不支持系统授权，将使用页面内提醒', 'warning');
    }
  }
  state.reminder = !state.reminder;
  persist();
  renderView();
  toast(state.reminder ? `已开启每日 ${state.reminderTime} 学习提醒` : '每日学习提醒已关闭');
}

function checkReminder() {
  if (!state.reminder) return;
  const now = new Date();
  const time = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  const reminderKey = `${today()}-${time}`;
  const dueTasks = state.tasks.filter((task) => task.date === today() && !task.done && (task.time === time || state.reminderTime === time));
  if (!dueTasks.length || lastReminderKey === reminderKey) return;
  lastReminderKey = reminderKey;
  const message = `该学习啦：${dueTasks[0].title}`;
  toast(message, 'warning');
  if ('Notification' in window && Notification.permission === 'granted') new Notification('知津 · 学习提醒', { body: message, tag: reminderKey });
}

function renderTutor() {
  const messages = tutorMessages.map((message) => `<div class="chat-message ${message.role}">${message.role === 'assistant' ? `<span class="chat-avatar">${teacherAvatar('chat')}</span>` : ''}<div class="message-bubble">${message.html}</div></div>`).join('');
  tutorRoot.innerHTML = `<div class="tutor-launcher-wrap ${tutorOpen ? 'hidden' : ''}"><div class="tutor-nudge"><b>需要一点思路？</b><span>我在，随时问。</span></div><button class="tutor-launcher" data-action="toggle-tutor" aria-label="打开小津老师答疑"><span class="launcher-halo"></span><span class="launcher-avatar">${teacherAvatar('launcher')}<i></i></span><span class="launcher-copy"><b>小津老师</b><small><i></i> 蒸馏答疑在线</small></span>${icon('sparkles', 18)}</button></div>
    <section class="tutor-panel glass-panel ${tutorOpen ? 'open' : ''}" aria-label="小津老师答疑面板" aria-hidden="${!tutorOpen}"><header class="tutor-header"><div class="tutor-profile"><span>${teacherAvatar('header')}<i></i></span><div><b>小津老师 <em>AI</em></b><small>RIA++ 蒸馏答疑 · 原题溯源</small></div></div><button class="icon-button" data-action="toggle-tutor" aria-label="收起答疑">${icon('close', 19)}</button></header><div class="tutor-context">${currentQuestion ? `<span>${icon('book', 13)} 当前题 · ${escapeHtml(currentQuestion.chapter)}</span><small>qid ${currentQuestion.id}</small>` : `<span>${icon('compass', 13)} 打开一道题，可获得逐题精讲</span>`}</div><div class="tutor-messages" id="tutor-messages">${messages}${tutorTyping ? `<div class="chat-message assistant"><span class="chat-avatar">${teacherAvatar('typing')}</span><div class="message-bubble typing-bubble"><i></i><i></i><i></i></div></div>` : ''}</div><div class="tutor-quick"><button data-action="tutor-quick" data-query="这题怎么做？">${icon('bulb', 13)} 拆解当前题</button><button data-action="tutor-quick" data-query="我的薄弱点是什么？">薄弱诊断</button><button data-action="tutor-quick" data-query="帮我安排今天的复习">今日安排</button></div><form class="tutor-input" id="tutor-form"><input name="message" autocomplete="off" maxlength="200" placeholder="输入你的问题…" aria-label="向小津老师提问"/><button type="submit" aria-label="发送问题">${icon('send', 18)}</button></form><div class="tutor-disclaimer">解析来自本地题库蒸馏，答案以官方原题为准</div></section>`;
  tutorRoot.querySelector('#tutor-form')?.addEventListener('submit', (event) => {
    event.preventDefault();
    const input = event.currentTarget.elements.message;
    const query = input.value.trim();
    if (query) askTutor(query);
  });
  requestAnimationFrame(() => {
    const box = document.querySelector('#tutor-messages');
    if (box) box.scrollTop = box.scrollHeight;
  });
}

function openTutor(query = '') {
  tutorOpen = true;
  renderTutor();
  if (query) askTutor(query);
}

function askTutor(query) {
  if (tutorTyping) return;
  tutorOpen = true;
  tutorMessages.push({ role: 'user', html: `<p>${escapeHtml(query)}</p>` });
  tutorTyping = true;
  renderTutor();
  setTimeout(() => {
    const cachedQuestions = questionCache.get(state.moduleId) || [];
    const html = buildTutorReply(query, { question: currentQuestion, answers: state.answers, modules: catalog.modules, tasks: state.tasks, today: today(), cachedQuestions });
    tutorMessages.push({ role: 'assistant', html });
    tutorTyping = false;
    tutorMessages = tutorMessages.slice(-16);
    renderTutor();
  }, 520);
}

async function handleAction(trigger, event) {
  const action = trigger.dataset.action;
  if (trigger.dataset.view) {
    const view = trigger.dataset.view;
    if (view === 'practice') return openPractice();
    currentView = view;
    renderView();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return;
  }
  switch (action) {
    case 'open-module': return openPractice(trigger.dataset.module);
    case 'continue-practice': return openPractice(state.moduleId);
    case 'retry-load': return openPractice(state.moduleId, '', { keepFilters: true });
    case 'select-chapter':
      filters.chapter = trigger.dataset.chapter;
      delete state.sessions[state.moduleId];
      renderPractice();
      break;
    case 'set-filter':
      filters.mode = trigger.dataset.mode;
      delete state.sessions[state.moduleId];
      renderPractice();
      break;
    case 'clear-filters':
      filters.chapter = '全部考点'; filters.mode = 'all'; filters.query = '';
      renderPractice();
      break;
    case 'answer': answerCurrent(trigger.dataset.label); break;
    case 'submit-multi':
      if (currentQuestion && multiSelections.size) recordCurrentAnswer([...multiSelections].sort().join(''));
      break;
    case 'toggle-favorite': {
      if (!currentQuestion) break;
      const index = state.favorites.indexOf(currentQuestion.id);
      if (index >= 0) state.favorites.splice(index, 1); else state.favorites.push(currentQuestion.id);
      persist(); renderPractice();
      toast(index >= 0 ? '已取消收藏' : '已收藏，稍后可在“收藏”筛选中复习');
      break;
    }
    case 'previous-question': moveQuestion(-1); break;
    case 'next-question': moveQuestion(1); break;
    case 'select-question':
      state.sessions[state.moduleId] = trigger.dataset.qid;
      persist(); renderPractice();
      document.querySelector('.question-card')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      break;
    case 'scroll-answer-sheet':
      document.querySelector('#answer-sheet')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      break;
    case 'reveal-question':
      if (currentQuestion) {
        revealed.add(currentQuestion.id);
        renderPractice();
      }
      break;
    case 'retry-question':
      if (currentQuestion) {
        delete state.answers[currentQuestion.id];
        revealed.delete(currentQuestion.id);
        multiSelections.clear();
        questionStartedAt = Date.now();
        persist(); renderPractice();
      }
      break;
    case 'ask-current': openTutor(currentQuestion ? '这题怎么做？请给我完整的考点蒸馏解析。' : '如何开始行测复习？'); break;
    case 'ask-stats': openTutor('我的薄弱点是什么？'); break;
    case 'open-question': return openPractice(trigger.dataset.module, trigger.dataset.qid);
    case 'open-wrong-book': return openPractice(state.moduleId, '', { mode: 'wrong' });
    case 'stats-range': statsRange = Number(trigger.dataset.days); renderStats(); break;
    case 'add-task': showTaskModal(); break;
    case 'close-modal': modalRoot.innerHTML = ''; break;
    case 'toggle-task': {
      const task = state.tasks.find((item) => item.id === trigger.dataset.id);
      if (task) { task.done = !task.done; persist(); renderView(); if (task.done) toast('完成一项，离目标更近一点'); }
      break;
    }
    case 'delete-task':
      state.tasks = state.tasks.filter((item) => item.id !== trigger.dataset.id);
      persist(); renderView(); toast('任务已移除');
      break;
    case 'select-date': selectedDate = trigger.dataset.date; renderPlan(); break;
    case 'toggle-reminder': return toggleReminder();
    case 'open-reminders': currentView = 'plan'; renderView(); break;
    case 'target-minus': state.dailyTarget = clamp(state.dailyTarget - 5, 10, 100); persist(); renderView(); break;
    case 'target-plus': state.dailyTarget = clamp(state.dailyTarget + 5, 10, 100); persist(); renderView(); break;
    case 'add-recommended': {
      const module = moduleById(trigger.dataset.module || state.moduleId);
      state.tasks.push({ id: uid(), title: `${module.name} · 薄弱点专项 15 题`, date: today(), time: state.reminderTime, moduleId: module.id, count: 15, done: false });
      selectedDate = today(); persist(); renderPlan(); toast('专项练习已加入今日计划');
      break;
    }
    case 'toggle-tutor': tutorOpen = !tutorOpen; renderTutor(); break;
    case 'tutor-quick': askTutor(trigger.dataset.query); break;
    case 'global-search': {
      const input = document.querySelector('#global-search');
      filters.query = input?.value.trim() || '';
      return openPractice(state.moduleId, '', { keepFilters: true });
    }
    case 'practice-search': {
      filters.query = document.querySelector('#practice-search')?.value.trim() || '';
      delete state.sessions[state.moduleId];
      renderPractice();
      break;
    }
    default: break;
  }
  if (event) event.stopPropagation();
}

document.addEventListener('click', (event) => {
  const trigger = event.target.closest('[data-action], [data-view]');
  if (!trigger || trigger.disabled) return;
  if (trigger.tagName === 'SELECT' || trigger.tagName === 'INPUT' && !['button', 'submit'].includes(trigger.type)) return;
  handleAction(trigger, event).catch((error) => toast(error.message || '操作未完成，请稍后重试', 'warning'));
});

document.addEventListener('change', (event) => {
  const trigger = event.target.closest('[data-action]');
  if (!trigger) return;
  if (trigger.dataset.action === 'chapter-select') {
    filters.chapter = trigger.value;
    delete state.sessions[state.moduleId];
    renderPractice();
  }
  if (trigger.dataset.action === 'reminder-time') {
    state.reminderTime = trigger.value;
    persist(); toast(`每日提醒时间已调整为 ${trigger.value}`);
  }
  if (trigger.dataset.action === 'target-range') {
    state.dailyTarget = Number(trigger.value);
    persist(); renderView();
  }
});

document.addEventListener('keydown', (event) => {
  if (event.key !== 'Enter') return;
  if (event.target.id === 'global-search') {
    event.preventDefault();
    filters.query = event.target.value.trim();
    openPractice(state.moduleId, '', { keepFilters: true });
  }
  if (event.target.id === 'practice-search') {
    event.preventDefault();
    filters.query = event.target.value.trim();
    delete state.sessions[state.moduleId];
    renderPractice();
  }
});

setInterval(() => {
  const timer = document.querySelector('#question-timer');
  if (timer && currentQuestion && !state.answers[currentQuestion.id] && !revealed.has(currentQuestion.id)) timer.textContent = formatTime(Math.round((Date.now() - questionStartedAt) / 1000));
}, 1000);
setInterval(checkReminder, 30000);

async function bootstrap() {
  try {
    catalog = await fetchDataFile('catalog.json');
    catalog.modules.sort((a, b) => MODULE_ORDER.indexOf(a.id) - MODULE_ORDER.indexOf(b.id));
    if (!catalog.modules.some((module) => module.id === state.moduleId)) state.moduleId = 'verbal';
    renderView();
    await loadModule(state.moduleId).catch(() => null);
  } catch (error) {
    app.innerHTML = `<div class="fatal-state glass-card">${icon('book', 38)}<h1>自习室还没有准备好</h1><p>${escapeHtml(error.message)}</p><code>npm run data && npm run dev</code></div>`;
  }
}

bootstrap();
