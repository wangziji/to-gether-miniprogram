(function () {
  const UI = {};
  const $ = (s, r) => (r || document).querySelector(s);
  UI.$ = $;
  UI.stack = [];
  let overlays = [];

  UI.h = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  UI.avatar = (trip, uid, cls) => {
    const u = App.S.user(uid) || {};
    const name = App.S.name(trip, uid);
    return `<span class="av ${cls || ''}" style="background:${u.color || '#999'}">${UI.h(name.slice(0, 1))}</span>`;
  };

  UI.cur = () => UI.stack[UI.stack.length - 1];
  const page = () => App.Pages[UI.cur().name];

  function leave() {
    const c = UI.cur();
    if (!c) return;
    const p = App.Pages[c.name];
    if (p && p.leave) p.leave(c.params);
    UI.closeAll();
  }
  UI.go = (name, params) => { leave(); UI.stack.push({ name, params: params || {} }); UI.render(true); };
  UI.replace = (name, params) => { leave(); UI.stack[UI.stack.length - 1] = { name, params: params || {} }; UI.render(true); };
  UI.back = () => { if (UI.stack.length > 1) { leave(); UI.stack.pop(); UI.render(true); } };
  UI.reset = (name, params) => { leave(); UI.stack = [{ name, params: params || {} }]; UI.render(true); };

  UI.render = function (fresh) {
    const c = UI.cur();
    const p = page();
    const root = $('#page');
    const keep = {};
    root.querySelectorAll('[data-keep]').forEach((el) => (keep[el.dataset.keep] = el.scrollTop));
    const top = root.scrollTop;
    if (App.Map) App.Map.detach();
    root.className = `page ${p.cls ? p.cls(c.params) : ''}`;
    root.innerHTML = p.render(c.params);
    if (!fresh) {
      root.scrollTop = top;
      root.querySelectorAll('[data-keep]').forEach((el) => {
        if (keep[el.dataset.keep] != null) el.scrollTop = keep[el.dataset.keep];
      });
    } else root.scrollTop = 0;
    $('#nav-title').textContent = p.title ? p.title(c.params) : '';
    const left = $('#nav-left');
    if (UI.stack.length > 1) { left.textContent = '‹'; left.dataset.nav = 'back'; left.className = 'nav-left'; left.hidden = false; }
    else if (c.name !== 'home') { left.textContent = '⌂ 首页'; left.dataset.nav = 'home'; left.className = 'nav-left home'; left.hidden = false; }
    else left.hidden = true;
    if (p.mount) p.mount(root, c.params, fresh);
    $('#sb-time').textContent = App.S.now().time;
    if (App.Console) App.Console.renderState();
  };

  UI.init = function () {
    const phone = $('#phone');
    phone.addEventListener('click', (ev) => {
      const nav = ev.target.closest('[data-nav]');
      if (nav) return onNav(nav.dataset.nav);
      const a = ev.target.closest('[data-act]');
      if (!a || a.closest('#overlay')) return;
      if (UI._suppress && Date.now() - UI._suppress < 350) return;
      const fn = page().actions && page().actions[a.dataset.act];
      if (fn) fn(a, ev, UI.cur().params);
    });
    phone.addEventListener('input', (ev) => {
      const a = ev.target.closest('[data-input]');
      if (!a || a.closest('#overlay')) return;
      const fn = page().inputs && page().inputs[a.dataset.input];
      if (fn) fn(a, ev, UI.cur().params);
    });
    $('#overlay').addEventListener('click', (ev) => {
      const o = overlays[overlays.length - 1];
      if (!o) return;
      if (ev.target.classList.contains('backdrop') && o.dismissable !== false) return o.close(null);
      const a = ev.target.closest('[data-oact]');
      if (a && o.onAct) o.onAct(a.dataset.oact, a, ev, o);
    });
    $('#overlay').addEventListener('input', (ev) => {
      const o = overlays[overlays.length - 1];
      if (o && o.onInput) o.onInput(ev.target, o);
    });
  };

  function onNav(kind) {
    if (kind === 'back') return UI.back();
    if (kind === 'home') return UI.reset('home');
    if (kind === 'capsule-close') return UI.toast('原型里不会真正关闭小程序');
    if (kind === 'capsule-more') {
      const onTrip = UI.cur().name === 'trip';
      UI.actions([
        { text: '转发给朋友' },
        { text: '分享到朋友圈', disabled: onTrip, note: onTrip ? '当前页面不支持分享到朋友圈' : '' },
        { text: '重新进入小程序' },
      ]).then((i) => {
        if (i === 0) {
          const t = onTrip ? App.S.trip(UI.cur().params.id) : null;
          if (t) UI.share(t);
          else UI.toast('这一页没有可以转发的行程');
        }
        if (i === 1) UI.toast('原型：已分享到朋友圈');
        if (i === 2) UI.reset('home');
      });
    }
  }

  UI.open = function (o) {
    const el = document.createElement('div');
    el.className = `ov ${o.cls || ''}`;
    el.innerHTML = `<div class="backdrop"></div><div class="ov-body">${o.html}</div>`;
    $('#overlay').appendChild(el);
    o.el = el;
    o.close = (v) => {
      if (o.closed) return;
      o.closed = true;
      el.classList.add('out');
      setTimeout(() => el.remove(), 180);
      overlays = overlays.filter((x) => x !== o);
      if (o.resolve) o.resolve(v);
    };
    o.update = (html) => { el.querySelector('.ov-body').innerHTML = html; if (o.onMount) o.onMount(o); };
    overlays.push(o);
    requestAnimationFrame(() => el.classList.add('in'));
    if (o.onMount) o.onMount(o);
    return o;
  };
  UI.closeAll = () => overlays.slice().forEach((o) => o.close(null));

  UI.toast = function (text, opts) {
    opts = opts || {};
    const el = document.createElement('div');
    el.className = `toast ${opts.icon === 'success' ? 'ok' : ''} ${opts.wide ? 'wide' : ''}`;
    el.innerHTML = `${opts.icon === 'success' ? '<i class="tick">✓</i>' : ''}<span>${UI.h(text)}</span>`;
    const layer = $('#toast');
    layer.innerHTML = '';
    layer.appendChild(el);
    clearTimeout(UI._tt);
    UI._tt = setTimeout(() => el.remove(), opts.duration || 1800);
  };

  UI.modal = function (o) {
    return new Promise((resolve) => {
      const inp = o.input ? `<input class="field" data-modal-input placeholder="${UI.h(o.input.placeholder || '')}" />` : '';
      UI.open({
        cls: 'modal',
        dismissable: false,
        resolve,
        html: `<div class="modal-card">
          ${o.title ? `<div class="modal-title">${UI.h(o.title)}</div>` : ''}
          <div class="modal-text">${o.body || ''}</div>${inp}
          <div class="modal-btns">
            ${o.cancelText === false ? '' : `<button data-oact="cancel">${UI.h(o.cancelText || '取消')}</button>`}
            <button data-oact="ok" class="${o.danger ? 'danger' : 'primary'}" ${o.input && o.input.match ? 'disabled' : ''}>${UI.h(o.confirmText || '确定')}</button>
          </div></div>`,
        onAct(act, a, ev, ov) { if (!a.disabled) ov.close(act === 'ok'); },
        onInput(t, ov) {
          if (o.input && o.input.match) ov.el.querySelector('[data-oact="ok"]').disabled = t.value.trim() !== o.input.match;
        },
      });
    });
  };

  UI.actions = function (items) {
    return new Promise((resolve) => {
      UI.open({
        cls: 'sheet action', resolve,
        html: `<div class="action-list">${items.map((it, i) => `
          <button data-oact="${i}" class="${it.danger ? 'danger' : ''}" ${it.disabled ? 'disabled' : ''}>
            ${UI.h(it.text)}${it.note ? `<small>${UI.h(it.note)}</small>` : ''}</button>`).join('')}
          </div><button class="action-cancel" data-oact="cancel">取消</button>`,
        onAct(act, a, ev, ov) {
          if (act === 'cancel') return ov.close(-1);
          if (!a.disabled) ov.close(Number(act));
        },
      });
    }).then((v) => (v == null ? -1 : v));
  };

  UI.privacy = function () {
    const S = App.S;
    if (S.state.privacy[S.state.me] === 'agreed') return Promise.resolve(true);
    return new Promise((resolve) => {
      UI.open({
        cls: 'sheet', dismissable: false, resolve,
        html: `<div class="privacy">
          <div class="privacy-title">用户隐私保护提示</div>
          <p>在你使用复制、填写昵称等功能前，请仔细阅读<a>《to-gether 小程序隐私保护指引》</a>。同意后才能使用这些功能。</p>
          <div class="privacy-btns"><button data-oact="no">拒绝</button><button data-oact="yes" class="primary">同意</button></div>
        </div>`,
        onAct(act, a, ev, ov) {
          if (act === 'yes') S.state.privacy[S.state.me] = 'agreed';
          ov.close(act === 'yes');
        },
      });
    });
  };

  UI.copy = async function (text, fallback) {
    const ok = await UI.privacy();
    if (!ok) return UI.toast(fallback || '需要同意隐私说明才能复制。', { duration: 3200, wide: true });
    try { await navigator.clipboard.writeText(text); } catch (e) { /* 原型里剪贴板不可用时忽略 */ }
    UI.toast('内容已复制', { icon: 'success', duration: 1500 });
  };

  UI.share = function (trip) {
    const S = App.S;
    if (S.state.offline) return UI.toast('离线中，联网后再分享');
    const chats = ['家庭群', '墨尔本同行群', '小李', '文件传输助手'];
    UI.open({
      cls: 'sheet',
      html: `<div class="share">
        <div class="share-title">发送给</div>
        <div class="share-card">
          <div class="share-card-title">${UI.h(trip.alias)}</div>
          <div class="share-card-desc">${UI.h(S.name(trip, S.state.me))} 邀请你加入行程</div>
          <div class="share-card-img"><span>to-gether</span><b>${UI.h(trip.alias)}</b></div>
          <div class="share-card-foot">小程序 · 路径只带 CODE，不带领队密钥</div>
        </div>
        <div class="share-chats">${chats.map((c, i) => `<button data-oact="${i}"><span class="av">${UI.h(c.slice(0, 1))}</span>${UI.h(c)}</button>`).join('')}</div>
        <button class="action-cancel" data-oact="cancel">取消</button>
      </div>`,
      onAct(act, a, ev, ov) {
        ov.close();
        if (act !== 'cancel') UI.toast(`已发送给 ${chats[Number(act)]}`, { icon: 'success' });
      },
    });
  };

  UI.bindSwipe = function (root) {
    root.querySelectorAll('.swipe').forEach((row) => {
      const main = row.querySelector('.swipe-main');
      if (!main || !row.querySelector('.swipe-btn')) return;
      let x0 = null;
      let dx = 0;
      main.addEventListener('pointerdown', (e) => { x0 = e.clientX; dx = 0; main.style.transition = 'none'; });
      main.addEventListener('pointermove', (e) => {
        if (x0 == null) return;
        dx = e.clientX - x0 + (row.classList.contains('open') ? -84 : 0);
        if (Math.abs(e.clientX - x0) > 6) main.style.transform = `translateX(${Math.max(-84, Math.min(0, dx))}px)`;
      });
      const end = () => {
        if (x0 == null) return;
        main.style.transition = '';
        main.style.transform = '';
        const moved = Math.abs(dx - (row.classList.contains('open') ? -84 : 0)) > 6;
        if (moved) UI._suppress = Date.now();
        root.querySelectorAll('.swipe.open').forEach((r) => r !== row && r.classList.remove('open'));
        row.classList.toggle('open', dx < -40);
        x0 = null;
      };
      main.addEventListener('pointerup', end);
      main.addEventListener('pointerleave', end);
    });
  };

  UI.bindPTR = function (scroller, onRefresh) {
    let y0 = null;
    let dy = 0;
    const ind = document.createElement('div');
    ind.className = 'ptr';
    ind.textContent = '下拉刷新';
    scroller.prepend(ind);
    scroller.addEventListener('pointerdown', (e) => {
      if (scroller.scrollTop <= 0 && !e.target.closest('button,input,.swipe-main')) { y0 = e.clientY; dy = 0; }
    });
    scroller.addEventListener('pointermove', (e) => {
      if (y0 == null) return;
      dy = Math.max(0, e.clientY - y0);
      ind.style.height = `${Math.min(64, dy / 2)}px`;
      ind.textContent = dy > 110 ? '松开刷新' : '下拉刷新';
    });
    const end = () => {
      if (y0 == null) return;
      y0 = null;
      if (dy > 110) {
        ind.textContent = '正在刷新…';
        setTimeout(() => { ind.style.height = '0'; onRefresh(); }, 500);
      } else ind.style.height = '0';
    };
    scroller.addEventListener('pointerup', end);
    scroller.addEventListener('pointerleave', end);
  };

  App.UI = UI;
})();
