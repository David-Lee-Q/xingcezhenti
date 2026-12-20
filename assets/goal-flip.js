/**
 * 侧边栏「今日小目标」卡片翻转：正面停留 2 分钟，翻到背面展示中英对照名言 30 秒，
 * 再翻回正面，如此循环。背面为装饰层，不影响卡片原有内容与按钮点击。
 */
(function () {
  var FRONT_MS = 120 * 1000;
  var BACK_MS = 30 * 1000;

  // 只收有明确出处、可查证的句子；国学派注明篇目，西方引语注明作者
  var QUOTES = [
    { cn: '千里之行，始于足下。', en: 'A journey of a thousand miles begins with a single step.', by: '老子《道德经》' },
    { cn: '不积跬步，无以至千里。', en: 'Without piling up small steps, there is no way to reach a thousand miles.', by: '荀子《劝学》' },
    { cn: '学而时习之，不亦说乎。', en: 'To learn and to practise what one has learned in due time — is that not a joy?', by: '《论语·学而》' },
    { cn: '学而不思则罔，思而不学则殆。', en: 'Learning without thought is labour lost; thought without learning is perilous.', by: '《论语·为政》' },
    { cn: '业精于勤，荒于嬉。', en: 'Mastery comes from diligence and is ruined by frivolity.', by: '韩愈《进学解》' },
    { cn: '凡事豫则立，不豫则废。', en: 'In all things, success lies in prior preparation; without it, all comes to ruin.', by: '《礼记·中庸》' },
    { cn: '博观而约取，厚积而薄发。', en: 'Read widely and take the essence; store deeply and release with restraint.', by: '苏轼《稼说送张琥》' },
    { cn: '问渠那得清如许，为有源头活水来。', en: 'How does the pond stay so clear? Because fresh water keeps flowing in.', by: '朱熹《观书有感》' },
    { cn: '天才是百分之一的灵感，加上百分之九十九的汗水。', en: 'Genius is one percent inspiration and ninety-nine percent perspiration.', by: '爱迪生' },
    { cn: '我们由反复的行为造就，卓越不是一种动作，而是一种习惯。', en: 'We are what we repeatedly do. Excellence, then, is not an act, but a habit.', by: '威尔·杜兰特《哲学的故事》' },
    { cn: '不是我有多聪明，只是我在问题上停留得更久。', en: 'It is not that I am so smart; it is just that I stay with problems longer.', by: '爱因斯坦' },
    { cn: '没有计划的目标，只是一个愿望。', en: 'A goal without a plan is just a wish.', by: '圣埃克苏佩里' },
    { cn: '自律是目标与成就之间的桥梁。', en: 'Discipline is the bridge between goals and accomplishment.', by: '吉姆·罗恩' },
    { cn: '成功是日复一日、细小努力的总和。', en: 'Success is the sum of small efforts, repeated day in and day out.', by: '罗伯特·科利尔' },
    { cn: '说得好不如做得好。', en: 'Well done is better than well said.', by: '本杰明·富兰克林' },
    { cn: '跌倒七次，第八次也要站起来。', en: 'Fall seven times, stand up eight.', by: '日本谚语' }
  ];

  var STYLE_ID = 'goal-flip-style';
  var CSS = [
    '.sidebar-goal{position:relative;transform-style:preserve-3d;transition:transform .8s cubic-bezier(.45,.05,.25,1)}',
    '.sidebar-goal.is-flipped{transform:perspective(900px) rotateY(180deg)}',
    '.sidebar-goal>*{backface-visibility:hidden;-webkit-backface-visibility:hidden}',
    '.goal-back{position:absolute;inset:0;display:flex;flex-direction:column;justify-content:center;gap:9px;',
    'padding:18px 14px;border-radius:21px;text-align:center;transform:rotateY(180deg);',
    'background:linear-gradient(155deg,#e3e9f8,#f8f9fd);border:1px solid rgba(255,255,255,.68)}',
    '.goal-back>p{margin:0}',
    '.goal-back>p.cn{font-size:13px;line-height:1.78;color:#2c3856;font-weight:600}',
    '.goal-back>p.en{font-size:9.5px;line-height:1.62;color:#7b86a3;font-style:italic}',
    '.goal-back>small{font-size:9px;color:#98a0b4;letter-spacing:.03em}'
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
      '<p class="cn">' + quote.cn + '</p>' +
      '<p class="en">' + quote.en + '</p>' +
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
