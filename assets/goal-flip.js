/**
 * 侧边栏「今日小目标」卡片翻转：正面停留 2 分钟，翻到背面展示中英对照名言 30 秒，
 * 再翻回正面，如此循环。背面为装饰层，不影响卡片原有内容与按钮点击。
 */
(function () {
  var FRONT_MS = 120 * 1000;
  var BACK_MS = 30 * 1000;

  var QUOTES = [
    { en: 'Genius is one percent inspiration and ninety-nine percent perspiration.', cn: '天才是百分之一的灵感，加上百分之九十九的汗水。', by: '爱迪生' },
    { en: 'The secret of getting ahead is getting started.', cn: '领先的秘诀，就是开始动手。', by: '马克·吐温' },
    { en: 'The journey of a thousand miles begins with a single step.', cn: '千里之行，始于足下。', by: '老子' },
    { en: 'We are what we repeatedly do. Excellence, then, is not an act, but a habit.', cn: '我们由反复的行为造就，卓越不是一个动作，而是一种习惯。', by: '威尔·杜兰特' },
    { en: 'It always seems impossible until it is done.', cn: '在做成之前，一切看起来都不可能。', by: '曼德拉' },
    { en: 'Success is the sum of small efforts, repeated day in and day out.', cn: '成功是日复一日、细小努力的总和。', by: '罗伯特·科利尔' },
    { en: 'Learning never exhausts the mind.', cn: '学习永远不会让头脑疲惫。', by: '达·芬奇' },
    { en: 'It is not that I am so smart, it is just that I stay with problems longer.', cn: '不是我有多聪明，只是我在问题上停留得更久。', by: '爱因斯坦' },
    { en: 'A goal without a plan is just a wish.', cn: '没有计划的目标，只是一个愿望。', by: '圣埃克苏佩里' },
    { en: 'Discipline is the bridge between goals and accomplishment.', cn: '自律是目标与成就之间的桥梁。', by: '吉姆·罗恩' },
    { en: 'Fall seven times, stand up eight.', cn: '跌倒七次，第八次也要站起来。', by: '日本谚语' },
    { en: 'Patience is bitter, but its fruit is sweet.', cn: '耐心是苦涩的，但它的果实甘甜。', by: '亚里士多德' },
    { en: 'The expert in anything was once a beginner.', cn: '任何领域的行家，都曾是新手。', by: '海伦·海斯' },
    { en: 'Little by little, one travels far.', cn: '一步一步，也能走得很远。', by: '托尔金' }
  ];

  var STYLE_ID = 'goal-flip-style';
  var CSS = [
    '.sidebar-goal{position:relative;transform-style:preserve-3d;transition:transform .8s cubic-bezier(.45,.05,.25,1)}',
    '.sidebar-goal.is-flipped{transform:perspective(900px) rotateY(180deg)}',
    '.sidebar-goal>*{backface-visibility:hidden;-webkit-backface-visibility:hidden}',
    '.goal-back{position:absolute;inset:0;display:flex;flex-direction:column;justify-content:center;gap:7px;',
    'padding:16px 13px;border-radius:21px;text-align:center;transform:rotateY(180deg);',
    'background:linear-gradient(155deg,#e3e9f8,#f8f9fd);border:1px solid rgba(255,255,255,.68)}',
    '.goal-back>b{font-size:9px;letter-spacing:.16em;color:#7c86a4;font-weight:600}',
    '.goal-back>p{margin:0;font-size:10px;line-height:1.72;color:#3d4a68}',
    '.goal-back>p.en{font-style:italic;color:#5b688a}',
    '.goal-back>small{font-size:9px;color:#8c909d;letter-spacing:.04em}'
  ].join('');

  var card = null;
  var back = null;
  var timer = null;
  var flipped = false;
  var lastIndex = -1;

  function injectStyle() {
    if (document.getElementById(STYLE_ID)) return;
    var style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = CSS;
    document.head.appendChild(style);
  }

  function pickQuote() {
    var index = Math.floor(Math.random() * QUOTES.length);
    if (QUOTES.length > 1 && index === lastIndex) index = (index + 1) % QUOTES.length;
    lastIndex = index;
    return QUOTES[index];
  }

  function render() {
    var quote = pickQuote();
    back.innerHTML =
      '<b>每日一句</b>' +
      '<p class="en">“' + quote.en + '”</p>' +
      '<p>“' + quote.cn + '”</p>' +
      '<small>— ' + quote.by + '</small>';
  }

  function unflip() {
    flipped = false;
    if (card) card.classList.remove('is-flipped');
  }

  function schedule() {
    clearTimeout(timer);
    timer = setTimeout(function () {
      if (!card || !card.isConnected) return;
      if (flipped) {
        unflip();
      } else {
        render();
        flipped = true;
        card.classList.add('is-flipped');
      }
      schedule();
    }, flipped ? BACK_MS : FRONT_MS);
  }

  function mount() {
    var next = document.querySelector('.sidebar-goal');
    if (!next) return false;
    if (next === card && next.querySelector('.goal-back')) return true;

    clearTimeout(timer);
    card = next;
    flipped = false;
    card.classList.remove('is-flipped');

    back = document.createElement('div');
    back.className = 'goal-back';
    back.setAttribute('aria-hidden', 'true');
    card.appendChild(back);

    schedule();
    return true;
  }

  function start() {
    injectStyle();
    if (mount()) return;
    var observer = new MutationObserver(function () {
      if (mount()) observer.disconnect();
    });
    observer.observe(document.body, { childList: true, subtree: true });
  }

  // 切走再回来时重新计时，避免在后台把名言“播完”
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) {
      clearTimeout(timer);
    } else if (card) {
      unflip();
      schedule();
    }
  });

  // 侧边栏会随视图切换整体重绘，节点被替换后重新挂载
  new MutationObserver(function () {
    if (!card || !card.isConnected) mount();
  }).observe(document.body, { childList: true, subtree: true });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})();
