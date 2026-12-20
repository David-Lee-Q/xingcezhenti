(function () {
  'use strict';

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  var card = $('#card');
  var tabs = $$('.tab');
  var panelLogin = $('#panel-login');
  var panelRegister = $('#panel-register');
  var panelSuccess = $('#panel-success');

  /* ---------------- 背景轮播 ---------------- */

  (function background() {
    var slides = $$('.stage-slide');
    var dotBox = $('#dots');
    var interval = 8000;
    var current = 0;
    var timer = null;
    var dots = [];

    slides.forEach(function (slide, i) {
      var dot = document.createElement('button');
      dot.type = 'button';
      dot.tabIndex = -1;
      dot.className = i === 0 ? 'is-active' : '';
      dot.addEventListener('click', function () { go(i, true); });
      dotBox.appendChild(dot);
      dots.push(dot);
    });

    function go(index, manual) {
      if (index === current) return;
      slides[current].classList.remove('is-active');
      dots[current].classList.remove('is-active');
      current = index;
      slides[current].classList.add('is-active');
      dots[current].classList.add('is-active');
      if (manual) restart();
    }

    function next() {
      var pool = slides.map(function (_, i) { return i; }).filter(function (i) { return i !== current; });
      go(pool[Math.floor(Math.random() * pool.length)]);
    }

    function restart() {
      window.clearInterval(timer);
      timer = window.setInterval(next, interval);
    }

    // 首屏之后的图片延后加载，避免与首屏争抢带宽
    function warmup() {
      slides.forEach(function (slide) {
        var url = (slide.style.backgroundImage || '').replace(/^url\(["']?/, '').replace(/["']?\)$/, '');
        if (!url) return;
        var img = new Image();
        img.src = url;
      });
    }

    if (document.readyState === 'complete') window.setTimeout(warmup, 400);
    else window.addEventListener('load', function () { window.setTimeout(warmup, 400); });

    document.addEventListener('visibilitychange', function () {
      if (document.hidden) window.clearInterval(timer);
      else restart();
    });

    restart();
  })();

  /* ---------------- 标签切换 ---------------- */

  function showPanel(name) {
    card.setAttribute('data-tab', name);
    panelLogin.hidden = name !== 'login';
    panelRegister.hidden = name !== 'register';
    panelSuccess.hidden = name !== 'success';

    tabs.forEach(function (tab) {
      var active = tab.dataset.tab === name;
      tab.classList.toggle('is-active', active);
      tab.setAttribute('aria-selected', active ? 'true' : 'false');
      tab.tabIndex = active ? 0 : -1;
    });

    if (name === 'login' || name === 'register') {
      // 切换时清空错误，但保留已填内容
      clearErrors(panelLogin);
      clearErrors(panelRegister);
      hideAlert($('#login-alert'));
      hideAlert($('#register-alert'));
      var first = name === 'login' ? $('#login-identifier') : $('#reg-name');
      if (first) window.setTimeout(function () { first.focus(); }, 60);
    }
  }

  tabs.forEach(function (tab) {
    tab.addEventListener('click', function () { showPanel(tab.dataset.tab); });
    tab.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      e.preventDefault();
      var target = tab.dataset.tab === 'login' ? tabs[1] : tabs[0];
      target.focus();
      showPanel(target.dataset.tab);
    });
  });

  /* ---------------- 错误提示 ---------------- */

  function fieldOf(input) { return input.closest('.field'); }

  function setError(input, message) {
    var wrap = fieldOf(input);
    if (!wrap) return;
    wrap.classList.toggle('is-invalid', !!message);
    input.setAttribute('aria-invalid', message ? 'true' : 'false');
    var err = $('.field-error', wrap);
    if (err) err.textContent = message || '';
  }

  function clearErrors(scope) {
    $$('.field.is-invalid, .check.is-invalid', scope).forEach(function (el) { el.classList.remove('is-invalid'); });
    $$('.field-error', scope).forEach(function (el) { el.textContent = ''; });
    $$('[aria-invalid="true"]', scope).forEach(function (el) { el.setAttribute('aria-invalid', 'false'); });
  }

  function showAlert(el, message, tone) {
    if (!el) return;
    el.textContent = message;
    el.classList.toggle('is-info', tone === 'info');
    el.hidden = false;
  }

  function hideAlert(el) {
    if (!el) return;
    el.hidden = true;
    el.textContent = '';
    el.classList.remove('is-info');
  }

  /* ---------------- 密码显示切换 ---------------- */

  $$('.reveal').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var input = document.getElementById(btn.dataset.target);
      if (!input) return;
      var show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      btn.setAttribute('aria-pressed', show ? 'true' : 'false');
      btn.setAttribute('aria-label', show ? '隐藏密码' : '显示密码');
      input.focus();
    });
  });

  /* ---------------- 手机号输入约束 ---------------- */

  var phoneInput = $('#reg-phone');
  phoneInput.addEventListener('input', function () {
    var cleaned = phoneInput.value.replace(/\D/g, '').slice(0, 11);
    if (cleaned !== phoneInput.value) phoneInput.value = cleaned;
  });

  /* ---------------- 提交状态 ---------------- */

  function setLoading(button, loading, label) {
    button.disabled = loading;
    button.classList.toggle('is-loading', loading);
    var text = $('.submit-label', button);
    if (text && label) text.textContent = label;
  }

  /* ---------------- 登录 ---------------- */

  var loginForm = $('#panel-login');
  var loginAlert = $('#login-alert');
  var loginSubmit = $('#login-submit');
  var loginButtonLabel = '进入自习室';

  loginForm.addEventListener('submit', function (e) {
    e.preventDefault();
    hideAlert(loginAlert);
    clearErrors(loginForm);

    var identifier = $('#login-identifier');
    var password = $('#login-password');
    var ok = true;

    if (!identifier.value.trim()) {
      setError(identifier, '请输入手机号或邮箱');
      ok = false;
    }
    if (!password.value) {
      setError(password, '请输入密码');
      ok = false;
    }
    if (!ok) {
      (fieldOf(identifier).classList.contains('is-invalid') ? identifier : password).focus();
      return;
    }

    setLoading(loginSubmit, true);
    AuthAPI.login({
      identifier: identifier.value.trim(),
      password: password.value,
      remember: $('#login-remember').checked
    })
      .then(function (res) {
        finish(res, '登录成功');
      })
      .catch(function (err) {
        setLoading(loginSubmit, false, loginButtonLabel);
        showAlert(loginAlert, err.message || '登录失败，请稍后重试');
      });
  });

  /* ---------------- 注册 ---------------- */

  var registerForm = $('#panel-register');
  var registerAlert = $('#register-alert');
  var registerSubmit = $('#register-submit');

  registerForm.addEventListener('submit', function (e) {
    e.preventDefault();
    hideAlert(registerAlert);
    clearErrors(registerForm);

    var name = $('#reg-name');
    var phone = $('#reg-phone');
    var pwd = $('#reg-password');
    var confirm = $('#reg-confirm');
    var org = $('#reg-org');
    var agreement = $('#reg-agreement');
    var agreementLabel = agreement.closest('.check');
    var firstInvalid = null;

    function fail(input, message) {
      if (input) setError(input, message);
      if (!firstInvalid) firstInvalid = input;
    }

    if (!name.value.trim()) fail(name, '请输入姓名');
    else if (name.value.trim().length > 30) fail(name, '姓名最多 30 个字');

    if (!phone.value.trim()) fail(phone, '请输入手机号');
    else if (!AuthAPI.isValidPhone(phone.value)) fail(phone, '请输入有效的 11 位手机号');

    if (!pwd.value) fail(pwd, '请设置密码');
    else if (pwd.value.length < 6) fail(pwd, '密码长度至少 6 位');

    if (!confirm.value) fail(confirm, '请再次输入密码');
    else if (confirm.value !== pwd.value) fail(confirm, '两次输入的密码不一致');

    if (org.value.trim().length > 40) fail(org, '最多 40 个字');

    if (!agreement.checked) {
      agreementLabel.classList.add('is-invalid');
      $('#reg-agreement-err').textContent = '请先阅读并同意服务协议';
      if (!firstInvalid) firstInvalid = agreement;
    }

    if (firstInvalid) {
      firstInvalid.focus();
      return;
    }

    setLoading(registerSubmit, true);
    AuthAPI.register({
      name: name.value.trim(),
      phone: phone.value.trim(),
      password: pwd.value,
      organization: org.value.trim()
    })
      .then(function (res) {
        finish(res, '注册成功');
      })
      .catch(function (err) {
        setLoading(registerSubmit, false, '创建账号');
        showAlert(registerAlert, err.message || '注册失败，请稍后重试');
        if (err.status === 409) {
          window.setTimeout(function () {
            showPanel('login');
            $('#login-identifier').value = phone.value.trim();
            showAlert(loginAlert, '该手机号已注册，请直接登录', 'info');
          }, 900);
        }
      });
  });

  $('#reg-agreement').addEventListener('change', function () {
    var label = this.closest('.check');
    label.classList.remove('is-invalid');
    $('#reg-agreement-err').textContent = '';
  });

  /* ---------------- 成功态 ---------------- */

  function finish(res, title) {
    var user = res && res.user ? res.user : {};
    setLoading(loginSubmit, false, loginButtonLabel);
    setLoading(registerSubmit, false, '创建账号');

    $('#success-title').textContent = title + (user.name ? '，' + user.name : '');
    $('#success-desc').textContent = '账号已就绪，练习记录会同步到这台设备。';
    showPanel('success');

    var enter = $('#success-enter');
    if (enter) enter.focus();
  }

  /* ---------------- 忘记密码 ---------------- */

  $('#forgot-link').addEventListener('click', function () {
    var identifier = $('#login-identifier').value.trim();
    hideAlert(loginAlert);
    if (!identifier) {
      setError($('#login-identifier'), '请先填写手机号或邮箱');
      $('#login-identifier').focus();
      return;
    }
    AuthAPI.forgotPassword({ identifier: identifier })
      .then(function (res) {
        showAlert(loginAlert, res.message || '如果账号存在，重置链接已发送', 'info');
      })
      .catch(function (err) {
        showAlert(loginAlert, err.message || '发送失败，请稍后重试');
      });
  });

  /* ---------------- 协议链接 ---------------- */

  /* ---------------- 协议 / 隐私弹层 ---------------- */

  var docModal = $('#doc-modal');
  var docTitle = $('#doc-modal-title');
  var docBody = $('#doc-body');
  var DOCS = {
    '#terms-link': {
      title: '服务协议',
      items: [
        '欢迎使用知津自习室。本服务提供行测真题练习、学习数据统计与备考计划管理等功能。',
        '请妥善保管账号与密码，因个人保管不善导致的损失由账号本人承担。',
        '题目与解析仅供学习参考，解析以原题为唯一事实源；如发现内容有误，欢迎反馈更正。',
        '请勿利用本服务从事任何违法违规行为，或干扰服务的正常运行。',
        '我们可能根据产品迭代调整功能，重大变更会在页面内提示。'
      ]
    },
    '#privacy-link': {
      title: '隐私政策',
      items: [
        '我们仅收集提供学习服务所必需的信息：手机号、姓名及你选填的组织/院系，用于登录与学习记录同步。',
        '答题记录、收藏、学习计划等学习数据保存在你的设备上，登录后会同步至你的账号。',
        '我们不会向第三方出售或共享你的个人信息，也不会将其用于与学习无关的用途。',
        '你可以随时联系管理员查询、更正或删除你的账号数据。'
      ]
    }
  };

  function openDoc(doc) {
    if (!docModal) return;
    docTitle.textContent = doc.title;
    docBody.innerHTML = doc.items.map(function (line) {
      return '<p>' + line + '</p>';
    }).join('');
    docModal.hidden = false;
    var close = $('#doc-close');
    if (close) close.focus();
  }

  function closeDoc() {
    if (docModal) docModal.hidden = true;
  }

  Object.keys(DOCS).forEach(function (sel) {
    var link = $(sel);
    if (!link) return;
    link.addEventListener('click', function (e) {
      e.preventDefault();
      openDoc(DOCS[sel]);
    });
  });

  if (docModal) {
    docModal.addEventListener('click', function (e) {
      if (e.target === docModal) closeDoc();
    });
    var docClose = $('#doc-close');
    if (docClose) docClose.addEventListener('click', closeDoc);
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !docModal.hidden) closeDoc();
    });
  }

  /* ---------------- 初始化 ---------------- */

  var cachedUser = AuthAPI.currentUser();
  if (cachedUser && cachedUser.phone) {
    // 已有登录态：直接展示账号卡片，随时可以退出
    $('#login-identifier').value = cachedUser.phone;
    $('#success-title').textContent = '已登录' + (cachedUser.name ? '，' + cachedUser.name : '');
    $('#success-desc').textContent = cachedUser.phone +
      (cachedUser.organization ? ' · ' + cachedUser.organization : '') +
      '　练习记录保存在这台设备。';
    showPanel('success');
  } else {
    showPanel('login');
    card.setAttribute('data-tab', 'login');
  }
})();
