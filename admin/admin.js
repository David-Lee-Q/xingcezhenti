(function () {
  'use strict';

  const PAPER_STATE_KEY = 'zhijin.ops.papers';
  const PLAN_KEY = 'zhijin.ops.plan';
  const CONFIG_KEY = 'zhijin.ops.config';
  const SESSION_KEY = 'zhijin.ops.session';

  /* 线上账号通过 credentials.local.js 注入（该文件不入库）；仓库默认使用 mock 演示账号 */
  const AUTH = (typeof window !== 'undefined' && window.ZHIJIN_OPS_AUTH) || { user: 'demo', pass: 'zhijin-demo' };
  const OPS_USER = AUTH.user;
  const OPS_PASS = AUTH.pass;
  const SESSION_TTL = 7 * 24 * 60 * 60 * 1000;

  const DATA_URL = '/assets/admin/data.json';
  const AVATAR_BASE = '/assets/avatars/';

  const VIEW_META = {
    overview: ['数据概览', '题库、学习与答疑的整体运行情况'],
    bank: ['题库管理', '按模块、地区与年份维护试卷与上架状态'],
    users: ['用户管理', '查看学习档案、正确率与练习活跃度'],
    plan: ['学习计划', '配置每日目标、提醒时间与任务模板'],
    tutor: ['小津答疑', '查看答疑记录，沉淀高频问题到知识库'],
    ops: ['运营配置', '首页公告、首用引导与头像库开关'],
    system: ['系统设置', '数据来源、导出与版本信息']
  };

  const ICON = {
    answer: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 19.5V6a2 2 0 0 1 2-2h9l5 5v10.5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z"/><path d="M8 12h7M8 15.5h4.5"/></svg>',
    user: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="8.5" r="3.4"/><path d="M5 19.5c.9-3.3 3.4-5 7-5s6.1 1.7 7 5"/></svg>',
    tutor: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M20 12.3c0 3.7-3.6 6.7-8 6.7-.9 0-1.8-.12-2.6-.35L5 20l1-2.9c-1.2-1.1-2-2.8-2-4.8 0-3.7 3.6-6.7 8-6.7s8 3 8 6.7z"/></svg>',
    star: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="m12 4 2.4 4.9 5.4.8-3.9 3.8.9 5.4-4.8-2.5-4.8 2.5.9-5.4L4.2 9.7l5.4-.8z"/></svg>',
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>'
  };

  const ANIMALS = [
    ['dog', '小狗'], ['cat', '小猫'], ['fox', '狐狸'], ['panda', '熊猫'], ['rabbit', '兔子'],
    ['koala', '考拉'], ['tiger', '老虎'], ['penguin', '企鹅'], ['owl', '猫头鹰'], ['deer', '小鹿'],
    ['otter', '水獭'], ['elephant', '大象'], ['whale', '鲸鱼'], ['bee', '蜜蜂'], ['unicorn', '独角兽'],
    ['turtle', '乌龟']
  ];

  const NAMES = ['张岩', '李沐', '陈屿', '周予安', '林子越', '赵知夏', '孙恪', '吴一诺', '郑亦航', '王砚',
    '冯时雨', '许清越', '何珉', '高朗', '罗嘉禾', '谢青梧', '曹沐阳', '邓知远', '苏晚', '彭予'];
  const SCHOOLS = ['青岛农业大学', '中国海洋大学', '山东大学', '曲阜师范大学', '山东师范大学',
    '济南大学', '烟台大学', '聊城大学', '鲁东大学', '潍坊学院', '青岛大学', '山东财经大学'];
  const IDENTITIES = ['应届备考', '在职备考', '二战冲刺'];

  const CONV_MODULES = ['资料分析', '言语理解', '数量关系', '判断推理', '言语理解', '政治理论',
    '判断推理', '常识判断', '资料分析', '学习规划', '学习方法', '备考规划', '言语理解', '学习方法'];

  const CONV_SEEDS = [
    ['资料分析里基期比重怎么算最快？每次都硬算，太慢了。', '比重类先看选项：若两个选项差距大于 3%，直接用「现期比重 × (1+整体增长率)/(1+部分增长率)」近似；差距很小时再回到分式精算。平时把 1+r 的常用近似背成表，能省一半时间。'],
    ['逻辑填空总在两个词之间纠结，有没有判断优先级？', '先看搭配再看色彩：①固定搭配（语素是否重复、介词是否匹配）②程度轻重 ③感情色彩 ④语义侧重。两个都通时，把词代回原句读一遍，读起来「不需要脑补」的那个更优。'],
    ['数量关系工程问题能不能秒杀？我时间不够。', '工程问题优先设总量为效率的最小公倍数，多数题能落到「甲乙效率比 → 时间比」一步。若读完 20 秒还没出现比例关系，直接标记跳过，把时间留给资料分析。'],
    ['图形推理里对称轴到底怎么快速判断？', '先看整体是否「规整」：规整就数对称轴条数与方向（横/竖/斜/旋转），再看对称轴是否穿过交点。若图形零碎，转去数面、线、点。'],
    ['言语主旨题和意图题怎么区分？总选成细节。', '看问法关键词：出现「主要说明/意在强调」是主旨，出现「作者想表达/启示」是意图。主旨题答案必须覆盖全文，细节项即使正确也排除；意图题在主旨基础上再往前推一步。'],
    ['政治理论时政要怎么背才不混？', '按时政主题分四类：新质生产力、乡村振兴、生态文明、党的建设。每类记「一句总论点 + 两个具体表述」，做题时用表述反推正误，比整段背诵效率高。'],
    ['判断推理的削弱加强题，选项里有两个都能削，怎么办？', '看削弱力度：直接否定论点 > 切断论据与论点的联系 > 举反例 > 另有他因。两个都直接时，选「离论点更近」的那个，也就是不需要额外假设的选项。'],
    ['常识判断要不要花时间复习？性价比高吗？', '常识题量少、范围广，建议只复习高频三块：法律（宪法/民法）、科技生活常识、时政热点。每天 10 分钟刷 10 题，保持题感即可，不要投入大块时间。'],
    ['资料分析增长率比较，什么时候可以用分数近似？', '比较「A/B」型增长率时，把百分数换成相邻的简单分数（如 12.5%→1/8），再交叉相乘比较，通常比算出小数快 20 秒以上。'],
    ['每天刷多少题比较合适？我在职，只有晚上两小时。', '在职建议每日目标 40 题：言语 15、判断 15、资料 10，数量与常识穿插在碎片时间。关键是固定时间段 + 当天复盘错题，题量不必再往上加。'],
    ['错题本要怎么做才有用？', '只记三类错题：知识点不会、读题失误、方法更优。每道题写一句「下次怎么避免」，一周回看一次即可，不要抄题干。'],
    ['申论和行测的时间怎么分配？', '行测决定能否进面，申论决定排名。前期 7:3 投行测打基础，考前一个月调到 5:5，保证两科都不瘸腿。'],
    ['片段阅读总读不完，有什么提速方法？', '先看首尾句和转折词，判断文段结构（总分/分总/并列），再回读细节。目标是把每篇控制在 55 秒内。'],
    ['模考正确率忽高忽低，是不是方法有问题？', '先看波动来源：若资料分析波动大，多半是计算失误；若言语波动大，多半是主观代入。把最近三次模考按模块拆开看，问题会非常具体。']
  ];

  const state = {
    view: 'overview',
    range: 14,
    query: '',
    bank: { module: 'all', region: 'all', year: 'all', type: 'all', page: 1, size: 10 },
    users: { identity: 'all', page: 1, size: 10 },
    tutor: { id: null, filter: 'all' },
    plan: null,
    config: null
  };

  let papers = [];
  let users = [];
  let conversations = [];
  let paperState = {};
  let drawerOpen = false;

  /* ---------------- 工具 ---------------- */

  function rng(seed) {
    return function () {
      seed |= 0;
      seed = (seed + 0x6D2B79F5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));

  const nf = (n) => Number(n || 0).toLocaleString('zh-CN');
  const clamp = (n, min, max) => Math.min(max, Math.max(min, n));

  function readStore(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function writeStore(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* 忽略 */ }
  }

  let toastTimer = null;
  function toast(text) {
    const node = document.getElementById('admToast');
    node.textContent = text;
    node.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { node.hidden = true; }, 2200);
  }

  function dayList(days) {
    const out = [];
    const now = new Date();
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      out.push({ key: d.toISOString().slice(0, 10), label: `${d.getMonth() + 1}-${String(d.getDate()).padStart(2, '0')}` });
    }
    return out;
  }

  /* ---------------- 数据装配 ---------------- */

  function buildPapers(raw) {
    return raw.map((p, i) => {
      const rnd = rng(9137 + i * 61);
      const practice = Math.round(24 + rnd() * 186);
      const accuracy = Math.round(46 + rnd() * 36);
      return Object.assign({}, p, { practice, accuracy });
    });
  }

  async function loadRealUsers() {
    try {
      const res = await fetch('/api/users', {
        headers: { 'x-ops-user': OPS_USER, 'x-ops-pass': OPS_PASS },
        cache: 'no-store'
      });
      if (!res.ok) return [];
      const payload = await res.json();
      return (payload.users || []).map((u, i) => ({
        id: 'r_' + u.id,
        name: u.name,
        phone: u.phone,
        school: u.organization || '未填写',
        identity: '真实注册',
        avatar: ANIMALS[i % ANIMALS.length][0],
        total: u.total,
        accuracy: u.accuracy,
        streak: u.streak,
        target: u.target,
        favorites: u.favorites,
        activeDays: u.studyDays,
        lastActive: u.lastActiveAt ? Math.max(0, Math.floor((Date.now() - u.lastActiveAt) / 86400000)) : -1,
        status: '正常',
        real: true
      }));
    } catch (e) {
      return [];
    }
  }

  function buildUsers() {
    const rnd = rng(20261219);
    return Array.from({ length: 42 }, (_, i) => {
      const name = NAMES[i % NAMES.length] + (i >= NAMES.length ? '·' + (Math.floor(i / NAMES.length) + 1) : '');
      const total = Math.round(60 + rnd() * 1240);
      const identity = IDENTITIES[Math.floor(rnd() * IDENTITIES.length)];
      const animal = ANIMALS[i % ANIMALS.length][0];
      const daysAgo = Math.floor(rnd() * 9);
      return {
        id: 'u' + (1001 + i),
        name,
        phone: '1' + [3, 5, 7, 8, 9][Math.floor(rnd() * 5)] + String(Math.floor(rnd() * 900000000) + 100000000),
        school: SCHOOLS[Math.floor(rnd() * SCHOOLS.length)],
        identity,
        avatar: animal,
        total,
        accuracy: Math.round(46 + rnd() * 36),
        streak: Math.round(rnd() * 26),
        target: [20, 40, 60][Math.floor(rnd() * 3)],
        favorites: Math.round(rnd() * 46),
        activeDays: Math.round(3 + rnd() * 38),
        lastActive: daysAgo,
        status: rnd() > 0.09 ? '正常' : '沉默'
      };
    }).sort((a, b) => b.total - a.total);
  }

  function buildConversations() {
    const rnd = rng(555);
    return CONV_SEEDS.map((seed, i) => {
      const user = users[i % 12];
      const hours = i * 3 + Math.floor(rnd() * 3);
      const resolved = i % 4 !== 0;
      return {
        id: 'c' + (i + 1),
        user: user.name,
        avatar: user.avatar,
        question: seed[0],
        answer: seed[1],
        hoursAgo: hours,
        status: resolved ? '已回复' : '待跟进',
        featured: i % 5 === 0,
        module: CONV_MODULES[i] || '学习方法',
        messages: [
          { who: 'user', text: seed[0] },
          { who: 'bot', text: seed[1] }
        ]
      };
    });
  }

  function hydrate() {
    paperState = readStore(PAPER_STATE_KEY, null) || {};
    papers.forEach((p, i) => {
      if (paperState[p.id] === undefined) paperState[p.id] = i % 17 !== 0;
    });
    state.plan = readStore(PLAN_KEY, { target: 40, remind: '20:30', tasks: { morning: true, verbal: true, data: true, review: true } });
    state.config = readStore(CONFIG_KEY, {
      noticeOn: true,
      notice: '本周六 20:00 有一次全真模考，建议提前完成资料分析专项。',
      tourOn: true,
      avatarOn: true,
      subtitle: '不追赶别人，只完成今天的这一小步。'
    });
    state.tutor.id = conversations[0].id;
  }

  /* ---------------- 样式片段 ---------------- */

  function trendSeries(days) {
    const rnd = rng(4711 + days);
    const base = days >= 30 ? 640 : days >= 14 ? 980 : 1180;
    return dayList(days).map((d, i) => {
      const weekend = new Date(d.key + 'T00:00:00').getDay();
      const wave = 1 + Math.sin(i / 2.4) * 0.16;
      const dip = weekend === 1 || weekend === 6 ? 1.12 : 1;
      return { label: d.label, value: Math.round(base * wave * dip * (0.82 + rnd() * 0.36)) };
    });
  }

  function sparkline(values, color) {
    const w = 76, h = 30;
    const max = Math.max(...values), min = Math.min(...values);
    const span = Math.max(1, max - min);
    const pts = values.map((v, i) => [
      (i / (values.length - 1)) * (w - 2) + 1,
      h - 3 - ((v - min) / span) * (h - 7)
    ]);
    const d = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ');
    const area = `${d} L${(w - 1).toFixed(1)} ${h - 1} L1 ${h - 1} Z`;
    return `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true">
      <path d="${area}" fill="${color}" opacity=".1"/>
      <path d="${d}" fill="none" stroke="${color}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>`;
  }

  function smoothPath(pts) {
    if (!pts.length) return '';
    let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i], p1 = pts[i + 1];
      const cx = (p0[0] + p1[0]) / 2;
      d += ` C${cx.toFixed(1)} ${p0[1].toFixed(1)} ${cx.toFixed(1)} ${p1[1].toFixed(1)} ${p1[0].toFixed(1)} ${p1[1].toFixed(1)}`;
    }
    return d;
  }

  function trendChart(series) {
    const w = 760, h = 216, pad = { l: 40, r: 14, t: 16, b: 26 };
    const innerW = w - pad.l - pad.r;
    const innerH = h - pad.t - pad.b;
    const max = Math.max(...series.map((s) => s.value));
    const top = Math.ceil((max * 1.18) / 400) * 400;
    const stepX = series.length > 1 ? innerW / (series.length - 1) : innerW;
    const pts = series.map((s, i) => [pad.l + i * stepX, pad.t + innerH - (s.value / top) * innerH]);

    const grid = [0, 0.25, 0.5, 0.75, 1].map((t) => {
      const y = pad.t + innerH - t * innerH;
      return `<line x1="${pad.l}" y1="${y.toFixed(1)}" x2="${w - pad.r}" y2="${y.toFixed(1)}" stroke="#eef1f8" stroke-width="1"/>
        <text x="${pad.l - 8}" y="${(y + 3.5).toFixed(1)}" text-anchor="end" class="adm-chart-axis">${Math.round(top * t)}</text>`;
    }).join('');

    const path = smoothPath(pts);
    const area = `${path} L${pts[pts.length - 1][0].toFixed(1)} ${pad.t + innerH} L${pts[0][0].toFixed(1)} ${pad.t + innerH} Z`;

    const labelStep = series.length > 20 ? 5 : series.length > 10 ? 2 : 1;
    const labels = series.map((s, i) => (i % labelStep === 0 || i === series.length - 1)
      ? `<text x="${pts[i][0].toFixed(1)}" y="${h - 7}" text-anchor="middle" class="adm-chart-axis">${s.label}</text>` : '').join('');

    const dots = pts.map((p, i) => `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="2.6" fill="#fff" stroke="#356dff" stroke-width="1.6" opacity="${i === pts.length - 1 ? 1 : 0}"/>`).join('');

    const hits = pts.map((p, i) => `<rect x="${(p[0] - stepX / 2).toFixed(1)}" y="${pad.t}" width="${stepX.toFixed(1)}" height="${innerH}" fill="transparent" data-i="${i}" class="adm-hit"/>`).join('');

    return `<div class="adm-chart" data-chart>
      <svg viewBox="0 0 ${w} ${h}" role="img" aria-label="每日答题量趋势">
        <defs>
          <linearGradient id="admArea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#356dff" stop-opacity=".26"/>
            <stop offset="100%" stop-color="#356dff" stop-opacity="0"/>
          </linearGradient>
        </defs>
        ${grid}
        <path d="${area}" fill="url(#admArea)"/>
        <path d="${path}" fill="none" stroke="#356dff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
        ${dots}
        ${hits}
        ${labels}
      </svg>
      <div class="adm-chart-tip" hidden></div>
    </div>`;
  }

  function bindChart(root, series) {
    const chart = root.querySelector('[data-chart]');
    if (!chart) return;
    const tip = chart.querySelector('.adm-chart-tip');
    chart.querySelectorAll('.adm-hit').forEach((hit) => {
      hit.addEventListener('mouseenter', () => {
        const i = Number(hit.dataset.i);
        const svg = chart.querySelector('svg');
        const rect = svg.getBoundingClientRect();
        const point = hit.getBoundingClientRect();
        tip.hidden = false;
        tip.innerHTML = `${series[i].label} · <b>${nf(series[i].value)}</b> 题`;
        tip.style.left = `${point.left - rect.left + point.width / 2}px`;
        tip.style.top = `${point.top - rect.top + 14}px`;
      });
    });
    chart.addEventListener('mouseleave', () => { tip.hidden = true; });
  }

  /* ---------------- 视图：概览 ---------------- */

  function viewOverview() {
    const totals = DATA.totals;
    const trend = trendSeries(state.range);
    const today = trend[trend.length - 1].value;
    const prev = trend[trend.length - 2] ? trend[trend.length - 2].value : today;
    const delta = prev ? (((today - prev) / prev) * 100).toFixed(1) : '0.0';
    const active = Math.round(today * 0.19 + 96);

    const kpis = [
      ['题库总量', `${nf(totals.papers)}`, '份试卷', `${nf(totals.questions)} 道题`, trend.map((t) => t.value * 0.02), '#356dff', ''],
      ['今日答题', nf(today), '题', `${delta > 0 ? '+' : ''}${delta}% 环比`, trend.map((t) => t.value), '#1f4ef5', delta < 0 ? 'is-down' : ''],
      ['今日活跃', nf(active), '人', '较昨日 +6.8%', trend.map((t) => t.value * 0.19), '#12805c', ''],
      ['平均正确率', '63.8', '%', '较上周 +2.2pt', [58, 59, 61, 60, 62, 63, 63.8].map((v) => v), '#a9660a', '']
    ];

    const modules = DATA.modules.map((m, i) => {
      const rnd = rng(3300 + i);
      return Object.assign({}, m, { accuracy: Math.round(52 + rnd() * 22) });
    });

    const hot = papers.slice().sort((a, b) => b.practice - a.practice).slice(0, 8);

    const events = [
      ['answer', '张岩 完成「2025 年国考（副省级）」资料分析 20 题，正确率 75%', '3 分钟前'],
      ['user', '新用户 周予安 通过手机号注册，来自青岛农业大学', '12 分钟前'],
      ['tutor', '小津 回复「基期比重计算」，用户已标记「有帮助」', '26 分钟前'],
      ['answer', '吴一诺 连续学习达 21 天，获得「稳」徽章', '48 分钟前'],
      ['user', '冯时雨 完成今日 40 题目标，连续 6 天达标', '1 小时前'],
      ['tutor', '「言语主旨与意图区分」被加入知识库，命中 32 次', '2 小时前']
    ];

    return `
      <section class="adm-grid cols-4">
        ${kpis.map(([label, value, unit, note, spark, color, cls]) => `
          <article class="adm-card adm-kpi">
            <small>${label}</small>
            <div class="adm-kpi-row">
              <b>${value}<em>${unit}</em></b>
              ${sparkline(spark, color)}
            </div>
            <div class="adm-delta ${cls}"><i>${note}</i></div>
          </article>`).join('')}
      </section>

      <section class="adm-grid split">
        <article class="adm-card">
          <div class="adm-card-head">
            <div><h2>学习活跃趋势</h2><p>近 ${state.range} 天每日答题量，含周末波动</p></div>
            <div class="adm-head-right"><span class="adm-pill is-blue no-dot">答题量</span></div>
          </div>
          ${trendChart(trend)}
        </article>

        <article class="adm-card">
          <div class="adm-card-head">
            <div><h2>模块正确率</h2><p>近 30 天所有作答的模块表现</p></div>
          </div>
          <div class="adm-mod-list">
            ${modules.map((m) => `
              <div class="adm-mod-row">
                <span>${m.name}</span>
                <span class="adm-bar ${m.accuracy < 58 ? 'is-warm' : ''}"><i style="width:${m.accuracy}%"></i></span>
                <em>${m.accuracy}%</em>
              </div>`).join('')}
          </div>
          <p class="adm-note" style="margin-top:14px">数量关系与资料分析仍是主要失分点，建议在运营位优先推送专项训练。</p>
        </article>
      </section>

      <section class="adm-grid split">
        <article class="adm-card">
          <div class="adm-card-head">
            <div><h2>热门试卷</h2><p>按近 7 天练习人次排序</p></div>
            <button class="adm-btn sm ghost" data-go="bank">全部试卷</button>
          </div>
          <div class="adm-list">
            ${hot.map((p, i) => `
              <button class="adm-list-item" data-paper="${p.id}">
                <span class="adm-rank">${i + 1}</span>
                <span class="adm-li-main">
                  <strong>${esc(p.title)}</strong>
                  <small>${p.moduleName} · ${p.region} · ${p.year || '未标注'} · ${p.questions} 题</small>
                </span>
                <span class="adm-li-num">${nf(p.practice)} 人次</span>
              </button>`).join('')}
          </div>
        </article>

        <article class="adm-card">
          <div class="adm-card-head">
            <div><h2>实时动态</h2><p>自习室内的学习与服务事件</p></div>
            <span class="adm-pill is-on">实时</span>
          </div>
          <div class="adm-feed">
            ${events.map(([kind, text, time]) => `
              <div class="adm-feed-row">
                <span class="adm-feed-ic ${kind === 'user' ? 'is-green' : kind === 'tutor' ? 'is-amber' : ''}">
                  ${kind === 'answer' ? ICON.answer : kind === 'user' ? ICON.user : ICON.tutor}
                </span>
                <p>${text}</p>
                <time>${time}</time>
              </div>`).join('')}
          </div>
        </article>
      </section>`;
  }

  /* ---------------- 视图：题库 ---------------- */

  function filteredPapers() {
    const f = state.bank;
    const q = state.query.trim().toLowerCase();
    return papers.filter((p) => {
      if (f.module !== 'all' && p.moduleId !== f.module) return false;
      if (f.region !== 'all' && p.region !== f.region) return false;
      if (f.year !== 'all' && String(p.year || 0) !== f.year) return false;
      if (f.type !== 'all' && p.type !== f.type) return false;
      if (q && !(p.title.toLowerCase().includes(q) || p.moduleName.includes(q) || p.region.includes(q))) return false;
      return true;
    });
  }

  function pager(total, page, size, name) {
    const pages = Math.max(1, Math.ceil(total / size));
    const cur = clamp(page, 1, pages);
    const nums = [];
    const start = Math.max(1, cur - 2);
    const end = Math.min(pages, start + 4);
    for (let i = start; i <= end; i++) nums.push(i);
    return `<div class="adm-pager">
      <span>共 ${nf(total)} 条 · 第 ${cur} / ${pages} 页</span>
      <div class="adm-pager-btns">
        <button class="adm-page-btn" data-page="${name}" data-to="${cur - 1}" ${cur <= 1 ? 'disabled' : ''}>上一页</button>
        ${nums.map((n) => `<button class="adm-page-btn ${n === cur ? 'is-active' : ''}" data-page="${name}" data-to="${n}">${n}</button>`).join('')}
        <button class="adm-page-btn" data-page="${name}" data-to="${cur + 1}" ${cur >= pages ? 'disabled' : ''}>下一页</button>
      </div>
    </div>`;
  }

  function viewBank() {
    const list = filteredPapers();
    const f = state.bank;
    const pages = Math.max(1, Math.ceil(list.length / f.size));
    f.page = clamp(f.page, 1, pages);
    const rows = list.slice((f.page - 1) * f.size, f.page * f.size);
    const types = [...new Set(papers.map((p) => p.type))];

    return `
      <section class="adm-card">
        <div class="adm-toolbar">
          <div class="adm-chips">
            <button class="adm-chip ${f.module === 'all' ? 'is-active' : ''}" data-bank-module="all">全部模块</button>
            ${DATA.modules.map((m) => `<button class="adm-chip ${f.module === m.id ? 'is-active' : ''}" data-bank-module="${m.id}">${m.name}</button>`).join('')}
          </div>
          <span class="adm-spacer"></span>
          <select class="adm-select" data-bank-filter="region">
            <option value="all">全部地区</option>
            ${DATA.regions.map((r) => `<option value="${esc(r)}" ${f.region === r ? 'selected' : ''}>${esc(r)}</option>`).join('')}
          </select>
          <select class="adm-select" data-bank-filter="year">
            <option value="all">全部年份</option>
            ${DATA.years.map((y) => `<option value="${y}" ${String(f.year) === String(y) ? 'selected' : ''}>${y || '未标注'}</option>`).join('')}
          </select>
          <select class="adm-select" data-bank-filter="type">
            <option value="all">全部类型</option>
            ${types.map((t) => `<option value="${esc(t)}" ${f.type === t ? 'selected' : ''}>${esc(t)}</option>`).join('')}
          </select>
          <button class="adm-btn primary" data-upload="1">新增上传</button>
        </div>

        <p class="adm-note" style="margin:12px 0 10px">
          共 ${nf(DATA.totals.papers)} 份试卷 · ${nf(DATA.totals.questions)} 道题，当前筛选 ${nf(list.length)} 份。
        </p>

        <div class="adm-table-wrap">
          <table class="adm-table">
            <thead>
              <tr>
                <th>试卷</th><th class="col-opt">模块</th><th class="col-region col-opt">地区</th><th class="col-year col-opt">年份</th>
                <th>题量</th><th class="col-opt">练习人次</th><th>正确率</th><th>状态</th><th></th>
              </tr>
            </thead>
            <tbody>
              ${rows.length ? rows.map((p) => `
                <tr data-paper="${p.id}">
                  <td class="adm-t-title"><b>${esc(p.title)}</b><span>${esc(p.type)} · ${esc(p.region)}</span></td>
                  <td class="col-opt">${p.moduleName}</td>
                  <td class="col-region col-opt">${esc(p.region)}</td>
                  <td class="col-year col-opt adm-num">${p.year || '—'}</td>
                  <td class="adm-num">${p.questions}</td>
                  <td class="col-opt adm-num">${nf(p.practice)}</td>
                  <td class="adm-num">${p.accuracy}%</td>
                  <td><span class="adm-pill ${paperState[p.id] ? 'is-on' : 'is-off'}">${paperState[p.id] ? '已上架' : '已下架'}</span></td>
                  <td><label class="adm-switch" data-stop="1">
                    <input type="checkbox" data-toggle-paper="${p.id}" ${paperState[p.id] ? 'checked' : ''} aria-label="切换上架状态" />
                    <span></span>
                  </label></td>
                </tr>`).join('') : `<tr><td colspan="9"><div class="adm-empty">没有匹配的试卷，试试更换筛选条件</div></td></tr>`}
            </tbody>
          </table>
        </div>
        ${pager(list.length, f.page, f.size, 'bank')}
      </section>`;
  }

  /* ---------------- 视图：用户 ---------------- */

  function filteredUsers() {
    const q = state.query.trim();
    const f = state.users;
    return users.filter((u) => {
      if (f.identity !== 'all' && u.identity !== f.identity) return false;
      if (q && !(u.name.includes(q) || u.school.includes(q) || u.phone.includes(q))) return false;
      return true;
    });
  }

  function viewUsers() {
    const list = filteredUsers();
    const f = state.users;
    const pages = Math.max(1, Math.ceil(list.length / f.size));
    f.page = clamp(f.page, 1, pages);
    const rows = list.slice((f.page - 1) * f.size, f.page * f.size);
    const identities = [...new Set(users.map((u) => u.identity))];

    return `
      <section class="adm-grid cols-4">
        <article class="adm-card adm-kpi">
          <small>注册用户</small>
          <div class="adm-kpi-row"><b>${nf(1284)}<em>人</em></b>${sparkline([860, 940, 1010, 1090, 1160, 1220, 1284], '#356dff')}</div>
          <div class="adm-delta"><i>+8.4% 环比</i></div>
        </article>
        <article class="adm-card adm-kpi">
          <small>7 日活跃</small>
          <div class="adm-kpi-row"><b>${nf(612)}<em>人</em></b>${sparkline([430, 470, 505, 520, 560, 590, 612], '#12805c')}</div>
          <div class="adm-delta"><i>+6.1% 环比</i></div>
        </article>
        <article class="adm-card adm-kpi">
          <small>人均日答题</small>
          <div class="adm-kpi-row"><b>26<em>题</em></b>${sparkline([21, 22, 23, 24, 24, 25, 26], '#1f4ef5')}</div>
          <div class="adm-delta"><i>目标 40 题完成率 71%</i></div>
        </article>
        <article class="adm-card adm-kpi">
          <small>沉默用户</small>
          <div class="adm-kpi-row"><b>87<em>人</em></b>${sparkline([126, 118, 110, 101, 96, 92, 87], '#a9660a')}</div>
          <div class="adm-delta"><i>超过 7 天未练习</i></div>
        </article>
      </section>

      <section class="adm-card">
        <div class="adm-toolbar">
          <div class="adm-chips">
            <button class="adm-chip ${f.identity === 'all' ? 'is-active' : ''}" data-user-identity="all">全部身份</button>
            ${identities.map((t) => `<button class="adm-chip ${f.identity === t ? 'is-active' : ''}" data-user-identity="${t}">${t}</button>`).join('')}
          </div>
          <span class="adm-spacer"></span>
          <span class="adm-pill is-blue">共 ${nf(list.length)} 人</span>
        </div>

        <div class="adm-table-wrap" style="margin-top:12px">
          <table class="adm-table">
            <thead>
              <tr><th>用户</th><th>身份</th><th>学校</th><th>累计答题</th><th>正确率</th><th>连续学习</th><th>最近活跃</th><th>状态</th></tr>
            </thead>
            <tbody>
              ${rows.map((u) => `
                <tr data-user="${u.id}">
                  <td>
                    <span class="adm-user">
                      <span class="adm-uav"><img src="${AVATAR_BASE}${u.avatar}.svg" alt="" /></span>
                      <span><strong>${esc(u.name)}</strong><small>${u.phone.slice(0, 3)}****${u.phone.slice(-4)}</small></span>
                    </span>
                  </td>
                  <td>${u.identity}</td>
                  <td>${esc(u.school)}</td>
                  <td class="adm-num adm-strong">${nf(u.total)}</td>
                  <td class="adm-num">${u.accuracy}%</td>
                  <td class="adm-num">${u.streak} 天</td>
                  <td class="adm-num">${u.lastActive === 0 ? '今天' : (u.lastActive < 0 ? '未活跃' : u.lastActive + ' 天前')}</td>
                  <td><span class="adm-pill ${u.status === '正常' ? 'is-on' : 'is-warn'}">${u.status}</span></td>
                </tr>`).join('')}
            </tbody>
          </table>
        </div>
        ${pager(list.length, f.page, f.size, 'users')}
      </section>`;
  }

  /* ---------------- 视图：答疑 ---------------- */

  function viewTutor() {
    const q = state.query.trim();
    const convs = conversations.filter((c) => {
      if (state.tutor.filter === 'pending' && c.status !== '待跟进') return false;
      if (state.tutor.filter === 'featured' && !c.featured) return false;
      if (q && !(c.question.includes(q) || c.user.includes(q))) return false;
      return true;
    });
    const active = conversations.find((c) => c.id === state.tutor.id) || convs[0];

    return `<section class="adm-tutor">
      <article class="adm-card" style="padding:14px">
        <div class="adm-chips" style="margin-bottom:10px">
          <button class="adm-chip ${state.tutor.filter === 'all' ? 'is-active' : ''}" data-tutor-filter="all">全部</button>
          <button class="adm-chip ${state.tutor.filter === 'pending' ? 'is-active' : ''}" data-tutor-filter="pending">待跟进</button>
          <button class="adm-chip ${state.tutor.filter === 'featured' ? 'is-active' : ''}" data-tutor-filter="featured">已精选</button>
        </div>
        <div class="adm-conv-list">
          ${convs.length ? convs.map((c) => `
            <button class="adm-conv ${active && c.id === active.id ? 'is-active' : ''}" data-conv="${c.id}">
              <span class="adm-conv-top">
                <span class="adm-uav" style="width:24px;height:24px;flex:0 0 24px"><img src="${AVATAR_BASE}${c.avatar}.svg" style="width:18px;height:18px" alt="" /></span>
                <strong>${esc(c.user)}</strong>
                <time>${c.hoursAgo} 小时前</time>
              </span>
              <p>${esc(c.question)}</p>
              <span class="adm-conv-tags">
                <span class="adm-pill no-dot ${c.status === '待跟进' ? 'is-warn' : 'is-on'}">${c.status}</span>
                <span class="adm-pill is-blue no-dot">${c.module}</span>
              </span>
            </button>`).join('') : '<div class="adm-empty">暂无匹配的会话</div>'}
        </div>
      </article>

      <article class="adm-card">
        ${active ? `
          <div class="adm-chat-head">
            <span class="adm-uav"><img src="${AVATAR_BASE}${active.avatar}.svg" alt="" /></span>
            <div style="min-width:0">
              <strong>${esc(active.user)} · ${active.module}</strong>
              <span style="display:block;margin-top:2px">${active.hoursAgo} 小时前 · ${active.status}</span>
            </div>
            <span class="adm-spacer" style="flex:1"></span>
            <button class="adm-btn sm" data-feature="${active.id}">${active.featured ? '取消精选' : '标记精选'}</button>
            <button class="adm-btn sm primary" data-kb="${active.id}">加入知识库</button>
          </div>
          <div class="adm-chat-body" style="margin-top:14px">
            ${active.messages.map((m) => `
              <div class="adm-msg ${m.who === 'user' ? 'is-user' : 'is-bot'}">
                <span class="adm-msg-who">${m.who === 'user' ? esc(active.user) : '小津 · RIA++'}</span>
                <p>${esc(m.text)}</p>
              </div>`).join('')}
          </div>
          <div class="adm-chat-foot">
            <input class="adm-input" id="tutorReply" placeholder="以运营身份补充说明，回车发送" />
            <button class="adm-btn primary" data-reply="${active.id}">发送</button>
          </div>` : '<div class="adm-empty">选择左侧会话查看详情</div>'}
      </article>
    </section>`;
  }

  /* ---------------- 视图：学习计划 ---------------- */

  function viewPlan() {
    const plan = state.plan;
    const targets = [
      [20, '轻量模式', '在职通勤，每天 20 题'],
      [40, '标准模式', '每天 40 题，覆盖四个模块'],
      [60, '冲刺模式', '每天 60 题，补齐数量与资料']
    ];
    const reminds = ['07:30', '12:30', '20:30', '22:00'];
    const tasks = [
      ['morning', '晨读时政', '政治理论 10 题 + 昨日错题回看'],
      ['verbal', '言语理解专项', '片段阅读 15 题，限时 8 分钟'],
      ['data', '资料分析专项', '基期与比重 10 题'],
      ['review', '错题复盘', '当日错题按知识点归类']
    ];

    return `<section class="adm-grid split-even">
      <article class="adm-card">
        <div class="adm-card-head"><div><h2>每日目标</h2><p>影响首页「今日完成」进度环与推送文案</p></div></div>
        <div class="adm-plan-cards">
          ${targets.map(([n, name, desc]) => `
            <button class="adm-plan-card ${plan.target === n ? 'is-active' : ''}" data-plan-target="${n}">
              <b>${n} 题</b><span>${name}</span><em>${desc}</em>
            </button>`).join('')}
        </div>

        <p class="adm-sub" style="margin:18px 0 8px">提醒时间</p>
        <div class="adm-chips">
          ${reminds.map((t) => `<button class="adm-chip ${plan.remind === t ? 'is-active' : ''}" data-plan-remind="${t}">${t}</button>`).join('')}
        </div>

        <div class="adm-inline-actions" style="margin-top:18px">
          <button class="adm-btn primary" data-plan-save="1">保存设置</button>
          <button class="adm-btn ghost" data-plan-reset="1">恢复默认</button>
        </div>
      </article>

      <article class="adm-card">
        <div class="adm-card-head"><div><h2>任务模板</h2><p>生成到用户「今日安排」的默认任务</p></div></div>
        ${tasks.map(([key, title, desc]) => `
          <div class="adm-row">
            <div class="adm-row-main"><strong>${title}</strong><small>${desc}</small></div>
            <label class="adm-switch"><input type="checkbox" data-task="${key}" ${plan.tasks[key] ? 'checked' : ''} /><span></span></label>
          </div>`).join('')}
        <p class="adm-note" style="margin-top:14px">模板变更只影响新注册用户与次日计划，历史计划不会被改写。</p>
      </article>
    </section>`;
  }

  /* ---------------- 视图：运营配置 ---------------- */

  function viewOps() {
    const cfg = state.config;
    return `<section class="adm-grid split-even">
      <article class="adm-card">
        <div class="adm-card-head"><div><h2>首页公告</h2><p>展示在自习室首页顶部，可随时关闭</p></div>
          <label class="adm-switch"><input type="checkbox" data-config="noticeOn" ${cfg.noticeOn ? 'checked' : ''} /><span></span></label>
        </div>
        <div class="adm-field">
          <label for="noticeText">公告文案</label>
          <textarea id="noticeText" rows="3" maxlength="80">${esc(cfg.notice)}</textarea>
          <small>建议 40 字以内，避免遮挡首屏。</small>
        </div>
        <p class="adm-sub" style="margin:18px 0 8px">首页预览</p>
        <div style="border:1px solid var(--adm-line);border-radius:14px;padding:14px;background:#f9fbff">
          <div style="display:flex;gap:9px;align-items:flex-start">
            <span class="adm-feed-ic">${ICON.star}</span>
            <div style="min-width:0">
              <strong style="font-size:12.5px">${cfg.noticeOn ? '今日提醒' : '公告已关闭'}</strong>
              <p style="margin:3px 0 0;font-size:12px;color:#5b6b89;line-height:1.6">${cfg.noticeOn ? esc(cfg.notice) : '用户首页将不显示公告条。'}</p>
            </div>
          </div>
        </div>
      </article>

      <article class="adm-card">
        <div class="adm-card-head"><div><h2>功能开关</h2><p>与自习室前端一一对应</p></div></div>
        <div class="adm-row">
          <div class="adm-row-main"><strong>首用引导</strong><small>首次进入的 6 步聚光灯引导，关闭后老用户不再触发</small></div>
          <label class="adm-switch"><input type="checkbox" data-config="tourOn" ${cfg.tourOn ? 'checked' : ''} /><span></span></label>
        </div>
        <div class="adm-row">
          <div class="adm-row-main"><strong>动物头像库</strong><small>个人中心内置 50 个矢量动物头像</small></div>
          <label class="adm-switch"><input type="checkbox" data-config="avatarOn" ${cfg.avatarOn ? 'checked' : ''} /><span></span></label>
        </div>
        <div class="adm-row">
          <div class="adm-row-main"><strong>首页副标题</strong><small>问候语下方的一行文案</small></div>
        </div>
        <div class="adm-field" style="margin-top:10px">
          <input type="text" id="subtitleText" maxlength="28" value="${esc(cfg.subtitle)}" />
        </div>
        <div class="adm-inline-actions" style="margin-top:16px">
          <button class="adm-btn primary" data-ops-save="1">保存配置</button>
          <button class="adm-btn ghost" data-ops-reset="1">重置</button>
        </div>
      </article>
    </section>`;
  }

  /* ---------------- 视图：系统 ---------------- */

  function viewSystem() {
    return `<section class="adm-grid split-even">
      <article class="adm-card">
        <div class="adm-card-head"><div><h2>数据来源</h2><p>题库由真实行测真题蒸馏而来</p></div></div>
        <div class="adm-kv">
          <div><strong>${nf(DATA.totals.papers)}</strong><span>试卷总数</span></div>
          <div><strong>${nf(DATA.totals.questions)}</strong><span>题目总数</span></div>
          <div><strong>${DATA.totals.modules}</strong><span>模块数量</span></div>
          <div><strong>${DATA.totals.regions}</strong><span>地区覆盖</span></div>
        </div>
        <p class="adm-note" style="margin-top:14px">
          数据快照生成于 ${DATA.generatedAt}，来源目录：01-政治理论 ~ 06-资料分析。
          运营端仅读取统计数据，不回写题库文件。
        </p>
      </article>

      <article class="adm-card">
        <div class="adm-card-head"><div><h2>导出与版本</h2><p>用于线下分析与归档</p></div></div>
        <div class="adm-inline-actions">
          <button class="adm-btn" data-export="json">导出题库 JSON</button>
          <button class="adm-btn" data-export="csv">导出试卷 CSV</button>
          <button class="adm-btn" data-export="users">导出用户 CSV</button>
        </div>
        <div class="adm-row" style="margin-top:12px">
          <div class="adm-row-main"><strong>运营端版本</strong><small>v1.0 · 与自习室前端 2026-12 版本匹配</small></div>
          <span class="adm-pill is-blue no-dot">stable</span>
        </div>
        <div class="adm-row">
          <div class="adm-row-main"><strong>数据模式</strong><small>只读统计 + 本地演示配置（localStorage）</small></div>
          <span class="adm-pill no-dot">demo</span>
        </div>
      </article>
    </section>`;
  }

  /* ---------------- 渲染 ---------------- */

  const VIEWS = {
    overview: viewOverview,
    bank: viewBank,
    users: viewUsers,
    tutor: viewTutor,
    plan: viewPlan,
    ops: viewOps,
    system: viewSystem
  };

  function render() {
    const meta = VIEW_META[state.view] || VIEW_META.overview;
    document.getElementById('pageTitle').textContent = meta[0];
    document.getElementById('pageDesc').textContent = meta[1];
    document.querySelectorAll('#admNav button').forEach((btn) => {
      const on = btn.dataset.view === state.view;
      btn.classList.toggle('is-active', on);
      if (on) btn.setAttribute('aria-current', 'page');
      else btn.removeAttribute('aria-current');
    });

    const root = document.getElementById('viewRoot');
    root.innerHTML = (VIEWS[state.view] || viewOverview)();

    if (state.view === 'overview') {
      bindChart(root, trendSeries(state.range));
    }
    bindView(root);
  }

  /* ---------------- 交互 ---------------- */

  function bindView(root) {
    root.querySelectorAll('[data-upload]').forEach((btn) => {
      btn.addEventListener('click', openUpload);
    });

    root.querySelectorAll('[data-go]').forEach((btn) => {
      btn.addEventListener('click', () => go(btn.dataset.go));
    });

    root.querySelectorAll('[data-paper]').forEach((node) => {
      node.addEventListener('click', (event) => {
        if (event.target.closest('[data-stop]')) return;
        openPaper(node.dataset.paper);
      });
    });

    root.querySelectorAll('[data-toggle-paper]').forEach((input) => {
      input.addEventListener('click', (event) => event.stopPropagation());
      input.addEventListener('change', () => {
        const id = input.dataset.togglePaper;
        paperState[id] = input.checked;
        writeStore(PAPER_STATE_KEY, paperState);
        const pill = input.closest('tr').querySelector('.adm-pill');
        pill.className = `adm-pill ${input.checked ? 'is-on' : 'is-off'}`;
        pill.textContent = input.checked ? '已上架' : '已下架';
        toast(input.checked ? '已上架该试卷' : '已下架该试卷');
      });
    });

    root.querySelectorAll('[data-bank-module]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.bank.module = btn.dataset.bankModule;
        state.bank.page = 1;
        render();
      });
    });

    root.querySelectorAll('[data-bank-filter]').forEach((sel) => {
      sel.addEventListener('change', () => {
        state.bank[sel.dataset.bankFilter] = sel.value;
        state.bank.page = 1;
        render();
      });
    });

    root.querySelectorAll('[data-user-identity]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.users.identity = btn.dataset.userIdentity;
        state.users.page = 1;
        render();
      });
    });

    root.querySelectorAll('[data-page]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const to = Number(btn.dataset.to);
        if (!to) return;
        state[btn.dataset.page].page = to;
        render();
        document.querySelector('.adm-view').scrollIntoView({ block: 'start', behavior: 'smooth' });
      });
    });

    root.querySelectorAll('[data-user]').forEach((row) => {
      row.addEventListener('click', () => openUser(row.dataset.user));
    });

    root.querySelectorAll('[data-conv]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.tutor.id = btn.dataset.conv;
        render();
      });
    });

    root.querySelectorAll('[data-tutor-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.tutor.filter = btn.dataset.tutorFilter;
        render();
      });
    });

    root.querySelectorAll('[data-feature]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const conv = conversations.find((c) => c.id === btn.dataset.feature);
        if (!conv) return;
        conv.featured = !conv.featured;
        toast(conv.featured ? '已标记为精选问答' : '已取消精选');
        render();
      });
    });

    root.querySelectorAll('[data-kb]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const conv = conversations.find((c) => c.id === btn.dataset.kb);
        if (!conv) return;
        conv.status = '已回复';
        toast('已加入知识库，命中后由小津直接引用');
        render();
      });
    });

    root.querySelectorAll('[data-reply]').forEach((btn) => {
      btn.addEventListener('click', sendReply);
    });
    root.querySelectorAll('#tutorReply').forEach((input) => {
      input.addEventListener('keydown', (event) => {
        if (event.key === 'Enter') sendReply();
      });
    });

    root.querySelectorAll('[data-plan-target]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.plan.target = Number(btn.dataset.planTarget);
        render();
      });
    });
    root.querySelectorAll('[data-plan-remind]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.plan.remind = btn.dataset.planRemind;
        render();
      });
    });
    root.querySelectorAll('[data-task]').forEach((input) => {
      input.addEventListener('change', () => {
        state.plan.tasks[input.dataset.task] = input.checked;
      });
    });
    root.querySelectorAll('[data-plan-save]').forEach((btn) => {
      btn.addEventListener('click', () => {
        writeStore(PLAN_KEY, state.plan);
        toast(`已保存：每日 ${state.plan.target} 题 · 提醒 ${state.plan.remind}`);
      });
    });
    root.querySelectorAll('[data-plan-reset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.plan = { target: 40, remind: '20:30', tasks: { morning: true, verbal: true, data: true, review: true } };
        writeStore(PLAN_KEY, state.plan);
        toast('已恢复默认计划');
        render();
      });
    });

    root.querySelectorAll('[data-config]').forEach((input) => {
      input.addEventListener('change', () => {
        state.config[input.dataset.config] = input.checked;
        if (input.dataset.config === 'noticeOn') render();
      });
    });
    const notice = root.querySelector('#noticeText');
    if (notice) notice.addEventListener('input', () => { state.config.notice = notice.value; });
    const subtitle = root.querySelector('#subtitleText');
    if (subtitle) subtitle.addEventListener('input', () => { state.config.subtitle = subtitle.value; });

    root.querySelectorAll('[data-ops-save]').forEach((btn) => {
      btn.addEventListener('click', () => {
        writeStore(CONFIG_KEY, state.config);
        toast('运营配置已保存');
      });
    });
    root.querySelectorAll('[data-ops-reset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.config = {
          noticeOn: true,
          notice: '本周六 20:00 有一次全真模考，建议提前完成资料分析专项。',
          tourOn: true,
          avatarOn: true,
          subtitle: '不追赶别人，只完成今天的这一小步。'
        };
        writeStore(CONFIG_KEY, state.config);
        toast('已重置为默认配置');
        render();
      });
    });

    root.querySelectorAll('[data-export]').forEach((btn) => {
      btn.addEventListener('click', () => exportData(btn.dataset.export));
    });
  }

  function sendReply() {
    const input = document.getElementById('tutorReply');
    const conv = conversations.find((c) => c.id === state.tutor.id);
    if (!input || !conv) return;
    const text = input.value.trim();
    if (!text) {
      toast('先写点内容再发送');
      return;
    }
    conv.messages.push({ who: 'bot', text: `运营补充：${text}` });
    conv.status = '已回复';
    input.value = '';
    toast('已回复，用户端会收到通知');
    render();
  }

  /* ---------------- 抽屉 ---------------- */

  function openDrawer(html, footer) {
    const drawer = document.getElementById('admDrawer');
    const scrim = document.getElementById('admScrim');
    drawer.innerHTML = `${html}${footer ? `<div class="adm-drawer-foot">${footer}</div>` : ''}`;
    drawer.hidden = false;
    scrim.hidden = false;
    requestAnimationFrame(() => drawer.classList.add('is-open'));
    drawerOpen = true;
    drawer.querySelector('.adm-drawer-close').addEventListener('click', closeDrawer);
    drawer.querySelectorAll('[data-drawer-close]').forEach((btn) => btn.addEventListener('click', closeDrawer));
  }

  function closeDrawer() {
    const drawer = document.getElementById('admDrawer');
    if (!drawerOpen) return;
    drawer.classList.remove('is-open');
    document.getElementById('admScrim').hidden = true;
    drawerOpen = false;
    setTimeout(() => { drawer.hidden = true; drawer.innerHTML = ''; }, 240);
  }

  function openPaper(id) {
    const p = papers.find((x) => x.id === id);
    if (!p) return;
    const on = !!paperState[p.id];
    const bars = Array.from({ length: 7 }, (_, i) => {
      const rnd = rng(Number(p.id.slice(1)) * 31 + i);
      return Math.round(8 + rnd() * 42);
    });
    const max = Math.max(...bars);

    openDrawer(`
      <div class="adm-drawer-head">
        <div>
          <h2>${esc(p.title)}</h2>
          <p>${p.moduleName} · ${esc(p.region)} · ${p.year || '未标注'} · ${esc(p.type)}</p>
        </div>
        <button class="adm-drawer-close" aria-label="关闭">${ICON.close}</button>
      </div>
      <div class="adm-drawer-body">
        <div class="adm-kv">
          <div><strong>${p.questions}</strong><span>题目数量</span></div>
          <div><strong>${nf(p.practice)}</strong><span>近 7 天练习人次</span></div>
          <div><strong>${p.accuracy}%</strong><span>平均正确率</span></div>
          <div><strong>${on ? '已上架' : '已下架'}</strong><span>当前状态</span></div>
        </div>

        <div>
          <p class="adm-sub">知识点分布</p>
          ${p.kps.length ? `<div class="adm-tagcloud">
            ${p.kps.map((k) => `<span class="adm-pill is-blue">${esc(k.name)} · ${k.count} 题</span>`).join('')}
          </div>` : '<p class="adm-note">该套卷按材料分组，未标注细分知识点。</p>'}
        </div>

        <div>
          <p class="adm-sub">近 7 天练习量</p>
          <div style="display:flex;align-items:flex-end;gap:8px;height:76px">
            ${bars.map((v) => `<span style="flex:1;height:${Math.round((v / max) * 100)}%;border-radius:6px 6px 3px 3px;background:linear-gradient(180deg,#7ea2ff,#356dff)"></span>`).join('')}
          </div>
          <div style="display:flex;gap:8px;margin-top:6px;font-size:10.5px;color:#98a4bd">
            ${['D-7', 'D-6', 'D-5', 'D-4', 'D-3', 'D-2', '今天'].map((d) => `<span style="flex:1;text-align:center">${d}</span>`).join('')}
          </div>
        </div>

        <p class="adm-note">来源文件：${esc(p.file)}</p>
      </div>`, `
        <button class="adm-btn" data-drawer-close>关闭</button>
        <span style="flex:1"></span>
        <button class="adm-btn ${on ? '' : 'primary'}" id="drawerToggle">${on ? '下架这份试卷' : '上架到自习室'}</button>
      `);

    const toggle = document.getElementById('drawerToggle');
    if (toggle) {
      toggle.addEventListener('click', () => {
        paperState[p.id] = !paperState[p.id];
        writeStore(PAPER_STATE_KEY, paperState);
        toast(paperState[p.id] ? '已上架该试卷' : '已下架该试卷');
        closeDrawer();
        render();
      });
    }
  }

  function openUser(id) {
    const u = users.find((x) => x.id === id);
    if (!u) return;
    const modules = DATA.modules.map((m, i) => {
      const rnd = rng(Number(u.id.slice(1)) * 13 + i);
      return { name: m.name, rate: Math.round(40 + rnd() * 46) };
    });
    openDrawer(`
      <div class="adm-drawer-head">
        <span class="adm-uav" style="width:44px;height:44px;flex:0 0 44px;border-radius:14px">
          <img src="${AVATAR_BASE}${u.avatar}.svg" alt="" style="width:30px;height:30px" />
        </span>
        <div>
          <h2>${esc(u.name)}</h2>
          <p>${u.identity} · ${esc(u.school)}</p>
        </div>
        <button class="adm-drawer-close" aria-label="关闭">${ICON.close}</button>
      </div>
      <div class="adm-drawer-body">
        <div class="adm-kv">
          <div><strong>${nf(u.total)}</strong><span>累计答题</span></div>
          <div><strong>${u.accuracy}%</strong><span>总正确率</span></div>
          <div><strong>${u.streak} 天</strong><span>连续学习</span></div>
          <div><strong>${u.activeDays} 天</strong><span>累计学习天数</span></div>
        </div>

        <div>
          <p class="adm-sub">模块掌握</p>
          <div class="adm-mod-list">
            ${modules.map((m) => `
              <div class="adm-mod-row">
                <span>${m.name}</span>
                <span class="adm-bar ${m.rate < 55 ? 'is-warm' : ''}"><i style="width:${m.rate}%"></i></span>
                <em>${m.rate}%</em>
              </div>`).join('')}
          </div>
        </div>

        <div>
          <p class="adm-sub">学习设置</p>
          <div class="adm-kv">
            <div><strong>${u.target} 题</strong><span>每日目标</span></div>
            <div><strong>${u.favorites} 道</strong><span>收藏题目</span></div>
          </div>
        </div>

        <div>
          <p class="adm-sub">最近活跃</p>
          <p class="adm-note">${u.lastActive === 0 ? '今天有练习记录' : `${u.lastActive} 天前有练习记录`}，手机号 ${u.phone.slice(0, 3)}****${u.phone.slice(-4)}。</p>
        </div>
      </div>`, `
        <button class="adm-btn" data-drawer-close>关闭</button>
        <span style="flex:1"></span>
        <button class="adm-btn primary" id="userMsg">发送关怀提醒</button>
      `);
    const msg = document.getElementById('userMsg');
    if (msg) {
      msg.addEventListener('click', () => {
        toast(`已向 ${u.name} 推送学习提醒`);
        closeDrawer();
      });
    }
  }

  /* ---------------- 导出 ---------------- */

  function download(name, text, type) {
    const blob = new Blob([text], { type: type || 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function exportData(kind) {
    if (kind === 'json') {
      download('zhijin-papers.json', JSON.stringify({ totals: DATA.totals, papers }, null, 2), 'application/json');
    } else if (kind === 'csv') {
      const head = ['id', '标题', '模块', '地区', '年份', '类型', '题量', '练习人次', '正确率', '状态'];
      const rows = papers.map((p) => [p.id, p.title, p.moduleName, p.region, p.year, p.type, p.questions, p.practice, p.accuracy, paperState[p.id] ? '已上架' : '已下架']);
      const csv = [head, ...rows].map((r) => r.map((c) => `"${String(c == null ? '' : c).replace(/"/g, '""')}"`).join(',')).join('\n');
      download('zhijin-papers.csv', '\ufeff' + csv, 'text/csv;charset=utf-8');
    } else {
      const head = ['用户ID', '昵称', '身份', '学校', '累计答题', '正确率', '连续天数', '状态'];
      const rows = users.map((u) => [u.id, u.name, u.identity, u.school, u.total, u.accuracy + '%', u.streak, u.status]);
      const csv = [head, ...rows].map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
      download('zhijin-users.csv', '\ufeff' + csv, 'text/csv;charset=utf-8');
    }
    toast('已开始下载');
  }

  /* ---------------- 路由与外壳 ---------------- */

  function go(view) {
    if (!VIEWS[view]) view = 'overview';
    if (state.view === view && location.hash === `#/${view}`) {
      render();
      return;
    }
    location.hash = `#/${view}`;
  }

  function syncFromHash() {
    const view = (location.hash || '').replace(/^#\/?/, '') || 'overview';
    state.view = VIEWS[view] ? view : 'overview';
    state.bank.page = 1;
    state.users.page = 1;
    render();
  }

  function bindShell() {
    document.getElementById('admNav').addEventListener('click', (event) => {
      const btn = event.target.closest('button[data-view]');
      if (!btn) return;
      go(btn.dataset.view);
      closeSide();
    });

    const side = document.getElementById('admSide');
    const scrim = document.getElementById('admScrim');

    document.getElementById('admBurger').addEventListener('click', () => {
      side.classList.add('is-open');
      if (!drawerOpen) scrim.hidden = false;
    });

    function closeSide() {
      side.classList.remove('is-open');
      if (!drawerOpen) scrim.hidden = true;
    }

    scrim.addEventListener('click', () => {
      if (drawerOpen) closeDrawer();
      else closeSide();
    });

    document.getElementById('rangeSel').addEventListener('change', (event) => {
      state.range = Number(event.target.value);
      if (state.view === 'overview') render();
    });

    let searchTimer = null;
    document.getElementById('globalSearch').addEventListener('input', (event) => {
      const value = event.target.value;
      clearTimeout(searchTimer);
      searchTimer = setTimeout(() => {
        state.query = value;
        if (state.view === 'overview') {
          state.view = 'bank';
          location.hash = '#/bank';
          return;
        }
        if (state.view === 'bank') state.bank.page = 1;
        if (state.view === 'users') state.users.page = 1;
        render();
      }, 220);
    });

    document.getElementById('refreshBtn').addEventListener('click', (event) => {
      const btn = event.currentTarget;
      btn.classList.add('is-spin');
      setTimeout(() => {
        btn.classList.remove('is-spin');
        render();
        toast('数据已刷新');
      }, 620);
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        if (drawerOpen) closeDrawer();
        else closeSide();
      }
    });

    window.addEventListener('hashchange', syncFromHash);
  }

  /* ---------------- 新增试卷上传 ---------------- */

  let pendingUploads = [];

  function detectModule(name) {
    const text = String(name || '').trim();
    return DATA.modules.find((m) => m.name === text || (text && text.indexOf(m.name) >= 0)) ||
      { id: 'other', name: text || '其他' };
  }

  function makePaper(fields) {
    const module = detectModule(fields.moduleName);
    return {
      id: 'up_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      title: String(fields.title || '').trim().slice(0, 160),
      moduleId: module.id,
      moduleName: module.name,
      region: String(fields.region || '其他').trim().slice(0, 30),
      year: Math.max(0, Number(fields.year) || 0),
      type: String(fields.type || '上传').trim().slice(0, 20),
      questions: Math.max(0, Number(fields.questions) || 0),
      kps: [],
      file: '运营端上传',
      practice: 0,
      accuracy: 0
    };
  }

  function parseMarkdown(text, defaults) {
    const fm = {};
    let body = text;
    const match = text.match(/^---\r?\n([\s\S]*?)\r?\n---/);
    if (match) {
      body = text.slice(match[0].length);
      match[1].split(/\r?\n/).forEach((line) => {
        const at = line.indexOf(':');
        if (at > 0) fm[line.slice(0, at).trim()] = line.slice(at + 1).trim().replace(/^"|"$/g, '');
      });
    }
    const heading = (body.match(/^#\s+(.+)$/m) || [])[1];
    const title = String(fm['试卷'] || heading || defaults.title || '').trim();
    if (!title) return [];
    let questions = Number(fm['题数']) || 0;
    if (!questions) {
      const found = body.match(/^##\s*第\s*\d+\s*题/gm);
      questions = found ? found.length : 0;
    }
    return [makePaper({
      title,
      moduleName: fm['模块'] || defaults.moduleName,
      region: fm['地区'] || defaults.region,
      year: fm['年份'] || defaults.year,
      type: fm['类型'] || '上传',
      questions
    })];
  }

  function normalizeJsonPaper(raw, defaults) {
    if (!raw || typeof raw !== 'object') return null;
    const title = String(raw.title || raw['试卷'] || '').trim();
    if (!title) return null;
    return makePaper({
      title,
      moduleName: raw.moduleName || raw['模块'] || defaults.moduleName,
      region: raw.region || raw['地区'] || defaults.region,
      year: raw.year || raw['年份'] || defaults.year,
      type: raw.type || raw['类型'] || '上传',
      questions: raw.questions || raw['题数'] || (Array.isArray(raw.items) ? raw.items.length : 0)
    });
  }

  function parseJsonText(text, defaults) {
    let data;
    try { data = JSON.parse(text); } catch (e) { return []; }
    const list = [];
    if (data && Array.isArray(data.papers)) {
      data.papers.forEach((p) => {
        const paper = normalizeJsonPaper(p, defaults);
        if (paper) list.push(paper);
      });
    } else if (Array.isArray(data)) {
      if (data.length && (data[0].title || data[0]['试卷'])) {
        data.forEach((p) => {
          const paper = normalizeJsonPaper(p, defaults);
          if (paper) list.push(paper);
        });
      } else if (data.length) {
        list.push(makePaper({
          title: defaults.title || '导入题目',
          moduleName: defaults.moduleName,
          region: defaults.region,
          year: defaults.year,
          questions: data.length
        }));
      }
    } else if (data && (data.title || data['试卷'])) {
      const paper = normalizeJsonPaper(data, defaults);
      if (paper) list.push(paper);
    }
    return list;
  }

  function splitCsvLine(line) {
    const cells = [];
    let cur = '';
    let quote = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (quote) {
        if (ch === '"' && line[i + 1] === '"') { cur += '"'; i++; }
        else if (ch === '"') quote = false;
        else cur += ch;
      } else if (ch === '"') quote = true;
      else if (ch === ',') { cells.push(cur); cur = ''; }
      else cur += ch;
    }
    cells.push(cur);
    return cells.map((s) => s.trim());
  }

  function parseCsvText(text, defaults) {
    const lines = text.split(/\r?\n/).filter((line) => line.trim());
    if (lines.length < 2) return [];
    const head = splitCsvLine(lines[0]);
    const idx = {};
    head.forEach((h, i) => {
      if (/试卷|标题|title/i.test(h)) idx.title = i;
      if (/模块/.test(h)) idx.module = i;
      if (/地区/.test(h)) idx.region = i;
      if (/年份/.test(h)) idx.year = i;
      if (/题数|题量/.test(h)) idx.questions = i;
      if (/类型/.test(h)) idx.type = i;
    });
    if (idx.title === undefined) return [];
    const out = [];
    lines.slice(1).forEach((line) => {
      const cells = splitCsvLine(line);
      if (!cells[idx.title]) return;
      out.push(makePaper({
        title: cells[idx.title],
        moduleName: idx.module !== undefined ? cells[idx.module] : defaults.moduleName,
        region: idx.region !== undefined ? cells[idx.region] : defaults.region,
        year: idx.year !== undefined ? cells[idx.year] : defaults.year,
        type: idx.type !== undefined ? cells[idx.type] : '上传',
        questions: idx.questions !== undefined ? cells[idx.questions] : 0
      }));
    });
    return out;
  }

  function parseText(name, text, defaults) {
    const ext = (name.split('.').pop() || '').toLowerCase();
    if (ext === 'json') return parseJsonText(text, defaults);
    if (ext === 'csv') return parseCsvText(text, defaults);
    return parseMarkdown(text, defaults);
  }

  function mergePapers(list) {
    const seen = new Set(DATA.papers.map((p) => p.id));
    list.forEach((p) => {
      if (!seen.has(p.id)) {
        DATA.papers.push(p);
        seen.add(p.id);
      }
    });
    DATA.totals.papers = DATA.papers.length;
    DATA.totals.questions = DATA.papers.reduce((sum, p) => sum + (Number(p.questions) || 0), 0);
    papers = buildPapers(DATA.papers);
  }

  function openUpload() {
    if (document.getElementById('admUpload')) return;
    const wrap = document.createElement('div');
    wrap.className = 'adm-upload-overlay';
    wrap.id = 'admUpload';
    wrap.innerHTML = `
      <div class="adm-upload-card" role="dialog" aria-modal="true" aria-labelledby="admUploadTitle">
        <div class="adm-upload-head">
          <div><h2 id="admUploadTitle">新增试卷</h2><p>支持 Markdown / TXT / JSON / CSV，可上传文件或直接粘贴内容</p></div>
          <button class="adm-drawer-close" data-uclose aria-label="关闭">${ICON.close}</button>
        </div>
        <div class="adm-upload-body">
          <label class="adm-drop" id="admDrop">
            <input type="file" hidden multiple accept=".md,.markdown,.txt,.json,.csv" id="admFile" />
            <strong>点击选择文件，或拖拽到这里</strong>
            <span>.md / .markdown / .txt / .json / .csv，可多选</span>
          </label>
          <div class="adm-upload-or">或粘贴内容</div>
          <textarea class="adm-upload-text" id="admPaste" rows="5" placeholder="粘贴 Markdown（含 --- frontmatter）或 JSON 试卷数据"></textarea>
          <div class="adm-upload-fields">
            <label class="adm-field"><span>默认模块</span>
              <select class="adm-select" id="admModule">${DATA.modules.map((m) => `<option value="${m.name}">${m.name}</option>`).join('')}</select>
            </label>
            <label class="adm-field"><span>默认地区</span><input type="text" id="admRegion" value="其他" /></label>
            <label class="adm-field"><span>默认年份</span><input type="text" id="admYear" value="2026" /></label>
          </div>
          <div class="adm-preview" id="admPreview"></div>
        </div>
        <div class="adm-upload-foot">
          <button class="adm-btn" data-uclose>取消</button>
          <span style="flex:1"></span>
          <button class="adm-btn primary" id="admImport" disabled>导入 0 份试卷</button>
        </div>
      </div>`;
    document.body.appendChild(wrap);

    const preview = wrap.querySelector('#admPreview');
    const importBtn = wrap.querySelector('#admImport');
    const paste = wrap.querySelector('#admPaste');
    const drop = wrap.querySelector('#admDrop');
    const fileInput = wrap.querySelector('#admFile');

    const defaults = () => ({
      title: '运营端上传试卷',
      moduleName: wrap.querySelector('#admModule').value,
      region: wrap.querySelector('#admRegion').value.trim() || '其他',
      year: wrap.querySelector('#admYear').value.trim() || '2026'
    });

    function renderPreview() {
      preview.innerHTML = pendingUploads.length
        ? pendingUploads.slice(0, 8).map((p) => `
            <div class="adm-preview-row"><strong>${esc(p.title)}</strong>
            <span>${p.moduleName} · ${p.year || '—'} · ${p.questions} 题</span></div>`).join('') +
          (pendingUploads.length > 8 ? `<p class="adm-note">…另有 ${pendingUploads.length - 8} 份试卷</p>` : '')
        : '<p class="adm-note">尚未解析到试卷，可上传文件或粘贴内容。</p>';
      importBtn.disabled = pendingUploads.length === 0;
      importBtn.textContent = `导入 ${pendingUploads.length} 份试卷`;
    }

    function addParsed(list) {
      list.forEach((p) => {
        if (p && p.title) pendingUploads.push(p);
      });
      renderPreview();
    }

    function readFiles(files) {
      Array.prototype.slice.call(files).forEach((file) => {
        const reader = new FileReader();
        reader.onload = function () {
          addParsed(parseText(file.name, String(reader.result || ''), defaults()));
        };
        reader.readAsText(file, 'utf-8');
      });
    }

    wrap.querySelectorAll('[data-uclose]').forEach((btn) => btn.addEventListener('click', () => wrap.remove()));
    wrap.addEventListener('click', (event) => {
      if (event.target === wrap) wrap.remove();
    });

    drop.addEventListener('click', () => fileInput.click());
    fileInput.addEventListener('change', () => {
      readFiles(fileInput.files);
      fileInput.value = '';
    });

    ['dragover', 'dragenter'].forEach((type) => {
      drop.addEventListener(type, (event) => {
        event.preventDefault();
        drop.classList.add('is-drag');
      });
    });
    ['dragleave', 'drop'].forEach((type) => {
      drop.addEventListener(type, (event) => {
        event.preventDefault();
        drop.classList.remove('is-drag');
      });
    });
    drop.addEventListener('drop', (event) => {
      if (event.dataTransfer && event.dataTransfer.files) readFiles(event.dataTransfer.files);
    });

    let pasteTimer = null;
    paste.addEventListener('input', () => {
      clearTimeout(pasteTimer);
      pasteTimer = setTimeout(() => {
        pendingUploads = [];
        if (paste.value.trim()) addParsed(parseText('paste.md', paste.value, defaults()));
        else renderPreview();
      }, 350);
    });

    wrap.querySelectorAll('#admModule, #admRegion, #admYear').forEach((input) => {
      input.addEventListener('change', () => {
        if (!paste.value.trim()) return;
        pendingUploads = [];
        addParsed(parseText('paste.md', paste.value, defaults()));
      });
    });

    importBtn.addEventListener('click', async () => {
      if (!pendingUploads.length) return;
      const list = pendingUploads.slice();
      importBtn.disabled = true;
      importBtn.textContent = '导入中…';
      let saved = false;
      try {
        const res = await fetch('/api/papers', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-ops-user': AUTH.user, 'x-ops-pass': AUTH.pass },
          body: JSON.stringify({ papers: list })
        });
        if (!res.ok) throw new Error('HTTP ' + res.status);
        saved = true;
      } catch (e) {
        const local = readStore('zhijin.ops.uploads', []);
        writeStore('zhijin.ops.uploads', (Array.isArray(local) ? local : []).concat(list));
      }
      mergePapers(list);
      wrap.remove();
      state.bank.page = 1;
      render();
      toast(saved ? `已导入 ${list.length} 份试卷，云端已保存` : `接口不可用，已导入 ${list.length} 份试卷到本机演示数据`);
    });

    renderPreview();
    wrap.querySelector('#admPaste').focus();
  }

  /* ---------------- 登录与启动 ---------------- */

  function sessionValid() {
    const session = readStore(SESSION_KEY, null);
    return !!(session && session.user === OPS_USER && Date.now() - Number(session.at || 0) < SESSION_TTL);
  }

  function unlock() {
    document.body.classList.remove('is-locked');
    const login = document.getElementById('admLogin');
    if (login) login.hidden = true;
    boot();
  }

  function bindLogin() {
    const form = document.getElementById('admLoginForm');
    const err = document.getElementById('admLoginErr');
    const showErr = (text) => { err.textContent = text; err.hidden = false; };

    if (!(typeof window !== 'undefined' && window.ZHIJIN_OPS_AUTH)) {
      const foot = document.querySelector('.adm-login-foot');
      if (foot) {
        foot.insertAdjacentHTML('beforebegin', '<p class="adm-login-hint">仓库演示账号：demo / zhijin-demo</p>');
      }
    }

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const user = document.getElementById('admUser').value.trim();
      const pass = document.getElementById('admPass').value;
      if (!user || !pass) {
        showErr('请输入账号和密码');
        return;
      }
      if (user === OPS_USER && pass === OPS_PASS) {
        writeStore(SESSION_KEY, { user, at: Date.now() });
        err.hidden = true;
        form.reset();
        unlock();
        setTimeout(() => toast('欢迎回来，运营同学'), 320);
      } else {
        showErr('账号或密码不正确，请重试');
        document.getElementById('admPass').value = '';
        document.getElementById('admPass').focus();
      }
    });

    document.getElementById('admLogout').addEventListener('click', () => {
      try { localStorage.removeItem(SESSION_KEY); } catch (e) { /* 忽略 */ }
      location.reload();
    });
  }

  let booted = false;

  async function boot() {
    if (booted) return;
    booted = true;
    try {
      const res = await fetch(DATA_URL, { cache: 'no-store' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      DATA = await res.json();
    } catch (error) {
      document.getElementById('viewRoot').innerHTML = `<section class="adm-card"><div class="adm-empty">题库数据加载失败：${esc(error.message)}。请刷新重试。</div></section>`;
      return;
    }

    try {
      const res = await fetch('/api/papers', { cache: 'no-store' });
      if (res.ok) {
        const payload = await res.json();
        if (Array.isArray(payload.papers) && payload.papers.length) {
          DATA.papers = DATA.papers.concat(payload.papers);
        }
      }
    } catch (e) { /* 静态环境无接口时忽略 */ }

    const localUploads = readStore('zhijin.ops.uploads', []);
    if (Array.isArray(localUploads) && localUploads.length) {
      DATA.papers = DATA.papers.concat(localUploads);
    }
    DATA.totals.papers = DATA.papers.length;
    DATA.totals.questions = DATA.papers.reduce((sum, p) => sum + (Number(p.questions) || 0), 0);

    papers = buildPapers(DATA.papers);
    const realUsers = await loadRealUsers();
    const blockedPhones = new Set(realUsers.map((item) => item.phone));
    blockedPhones.add(OPS_USER);
    users = realUsers.concat(buildUsers().filter((item) => !blockedPhones.has(item.phone)));
    users.sort((a, b) => (b.real ? 1 : 0) - (a.real ? 1 : 0) || b.total - a.total);
    conversations = buildConversations();
    hydrate();

    bindShell();
    if (!location.hash) location.replace('#/overview');
    syncFromHash();
  }

  let DATA = null;

  bindLogin();
  if (sessionValid()) unlock();
})();
