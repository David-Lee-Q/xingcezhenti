/* 截图辅助：仅在带 ?shot= 参数时自动跳到对应视图，用于生成桌面端演示截图 */
(function () {
  'use strict';
  var shot = new URLSearchParams(location.search).get('shot');
  if (!shot) return;

  try { localStorage.setItem('zhijin-tour-home', '1'); } catch (e) { /* 忽略 */ }

  function dismissTour() {
    var nodes = document.querySelectorAll('button, [role="button"], .tour-skip');
    for (var i = 0; i < nodes.length; i++) {
      var label = (nodes[i].textContent || '').trim();
      if (label.indexOf('跳过') >= 0) {
        nodes[i].click();
        return true;
      }
    }
    return false;
  }

  function clickText(text, root) {
    var nodes = (root || document).querySelectorAll('button, a, [role="button"]');
    for (var i = 0; i < nodes.length; i++) {
      var label = (nodes[i].textContent || '').trim();
      if (label.indexOf(text) >= 0) {
        nodes[i].click();
        return true;
      }
    }
    return false;
  }

  function after(ms, fn) { setTimeout(fn, ms); }

  var tries = 0;
  var skipped = false;
  var timer = setInterval(function () {
    tries += 1;
    if (!skipped) skipped = dismissTour();
    if (tries > 48) { clearInterval(timer); return; }
    var nav = document.querySelector('nav');
    if (!nav) return;

    if (shot === 'stats') {
      if (clickText('数据中心', nav)) clearInterval(timer);
      return;
    }
    if (shot === 'plan') {
      if (clickText('学习计划', nav)) clearInterval(timer);
      return;
    }
    if (shot === 'practice') {
      if (!clickText('章节刷题', nav)) return;
      clearInterval(timer);
      after(700, function () {
        var card = document.querySelector('.module-grid > *');
        if (card) card.click();
      });
      after(1500, function () { clickText('开始'); });
      return;
    }
    if (shot === 'tutor') {
      var launcher = document.querySelector('.tutor-launcher-wrap button') || document.querySelector('.tutor-launcher-wrap');
      if (launcher) { launcher.click(); clearInterval(timer); }
      return;
    }
    if (shot === 'avatar') {
      if (window.ZhijinAccount && window.ZhijinAccount.openProfile) {
        window.ZhijinAccount.openProfile();
        clearInterval(timer);
        after(650, function () {
          var big = document.querySelector('.acct-big-btn');
          if (big) big.click();
        });
      }
      return;
    }
    clearInterval(timer);
  }, 250);
})();
