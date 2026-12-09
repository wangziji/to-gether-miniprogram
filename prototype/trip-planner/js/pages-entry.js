(function () {
  App.Pages = App.Pages || {};
  const P = App.Pages;
  const S = App.S;
  const E = App.E;
  const UI = App.UI;
  const h = UI.h;
  const AV_COLORS = ['#2F6FED', '#1F9D6B', '#E07A1F', '#8B5CF6', '#D6457A', '#0E9AA7'];

  P.askNickname = function (editMode) {
    const u = S.me();
    if (!editMode && (u.nickname || u.asked)) return Promise.resolve();
    return new Promise((resolve) => {
      let color = u.color;
      let msg = '';
      const html = (val) => `<div class="nick">
        <div class="nick-title">${editMode ? '修改称呼和头像' : '怎么称呼你？'}</div>
        <button class="nick-av" data-oact="avatar" style="background:${color}">${h((val || u.wechatNick || '旅').slice(0, 1))}<small>换头像</small></button>
        <button class="chip" data-oact="wx">使用微信昵称：${h(u.wechatNick)}</button>
        <input class="field" data-nick maxlength="12" placeholder="同行的人会看到这个称呼" value="${h(val)}" />
        <div class="nick-msg">${h(msg)}</div>
        <button class="btn primary block" data-oact="ok">好的</button>
        ${editMode ? '' : '<button class="btn text block" data-oact="skip">跳过</button>'}
      </div>`;
      UI.open({
        cls: 'sheet', dismissable: !!editMode,
        resolve: () => resolve(),
        html: html(u.nickname),
        async onAct(act, a, ev, ov) {
          const input = ov.el.querySelector('[data-nick]');
          if (act === 'avatar') {
            color = AV_COLORS[(AV_COLORS.indexOf(color) + 1) % AV_COLORS.length];
            ov.update(html(input.value));
          }
          if (act === 'wx') {
            const ok = await UI.privacy();
            if (ok) ov.update(html(u.wechatNick));
            else { msg = '没有同意隐私说明，可以直接手动输入称呼。'; ov.update(html(input.value)); }
          }
          if (act === 'ok') {
            const v = input.value.trim();
            if (/违规/.test(v)) { msg = '这个称呼没能使用，换一个试试'; return ov.update(html('')); }
            u.asked = true;
            S.setNickname(v || u.nickname, color);
            ov.close();
          }
          if (act === 'skip') { u.asked = true; S.emit(); ov.close(); }
        },
      });
    });
  };

  function subline(t) {
    const st = E.status(t, S.today());
    const r = E.range(t);
    if (st === 'ongoing') {
      const days = E.days(t);
      const d = days.find((x) => x.date === S.today());
      return d ? `今天 D${d.idx} · ${d.title}` : `进行中 · ${E.fmtRange(r.start, r.end)}`;
    }
    if (st === 'upcoming') return `还有 ${E.diffDays(S.today(), r.start)} 天 · ${E.fmtRange(r.start, r.end)}`;
    if (st === 'ended') return E.fmtRange(r.start, r.end);
    return '';
  }

  function row(t) {
    const leader = S.isLeader(t);
    const upd = t.version > (S.state.seen[S.k(t.id)] || 0);
    const flash = S.state.lastTouched === t.id ? 'flash' : '';
    if (t.deleted) {
      return `<button class="trip-row gone" data-act="gone" data-id="${t.id}">
        <div class="tr-main"><div class="tr-title">${h(t.alias)}</div><div class="tr-sub">已被领队删除</div></div></button>`;
    }
    const sub = subline(t);
    return `<button class="trip-row ${flash}" data-act="open" data-id="${t.id}">
      <div class="tr-main"><div class="tr-title">${h(t.alias)}</div>${sub ? `<div class="tr-sub">${h(sub)}</div>` : ''}</div>
      <div class="tr-side"><span class="role ${leader ? 'leader' : ''}">${leader ? '● 领队' : '成员'}</span>
        <span class="tr-n">${t.members.length} 人</span>${upd ? '<span class="upd">有更新</span>' : ''}</div>
    </button>`;
  }

  P.home = {
    title: () => 'to-gether',
    cls: () => 'with-footer',
    render() {
      const trips = S.myTrips();
      const today = S.today();
      const g = { ongoing: [], upcoming: [], pending: [], ended: [] };
      trips.forEach((t) => g[t.deleted ? 'pending' : E.status(t, today)].push(t));
      g.upcoming.sort((a, b) => E.range(a).start.localeCompare(E.range(b).start));
      g.pending.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      const names = { ongoing: '进行中', upcoming: '即将出发', pending: '日期待定' };
      const nonEmpty = Object.keys(g).filter((k) => g[k].length);
      const showTitle = nonEmpty.length > 1;
      let body = '';
      ['ongoing', 'upcoming', 'pending'].forEach((k) => {
        if (!g[k].length) return;
        body += `${showTitle ? `<div class="group-title">${names[k]}</div>` : ''}<div class="card list">${g[k].map(row).join('')}</div>`;
      });
      if (g.ended.length) {
        body += `<button class="group-title fold" data-act="ended">${P.home.showEnded ? '▾' : '▸'} 已结束（${g.ended.length}）</button>`;
        if (P.home.showEnded) body += `<div class="card list">${g.ended.map(row).join('')}</div>`;
      }
      if (!trips.length) body = '<div class="empty">还没有行程。创建一次，或用领队给你的 CODE 加入。</div>';
      return `<div class="home-head"><h1>我的行程</h1><button class="head-av" data-act="profile" aria-label="修改称呼">${UI.avatar(null, S.state.me)}</button></div>
        <div class="home-body">${body}</div>
        <div class="footer">
          <button class="btn primary block" data-act="create">创建行程</button>
          <button class="btn text block" data-act="join">用 CODE 加入</button>
        </div>`;
    },
    mount(root) {
      UI.bindPTR(root, () => { UI.toast('已刷新'); UI.render(); });
      const f = root.querySelector('.flash');
      if (f) {
        f.scrollIntoView({ block: 'center' });
        setTimeout(() => { S.state.lastTouched = null; }, 1600);
      }
    },
    actions: {
      open: (a) => UI.go('trip', { id: a.dataset.id }),
      gone: (a) => { UI.toast('这个行程已被领队删除'); S.ackDeleted(S.trip(a.dataset.id)); },
      ended: () => { P.home.showEnded = !P.home.showEnded; UI.render(); },
      create: () => UI.go('create', { form: {} }),
      join: () => UI.go('joinCode', { code: '' }),
      profile: () => P.askNickname(true),
    },
  };

  P.create = {
    title: () => '创建行程',
    render(p) {
      const f = p.form;
      return `<div class="form">
        <label class="label">别名</label>
        <div class="field-wrap"><input class="field" data-input="alias" maxlength="20" placeholder="例如：墨尔本圣诞" value="${h(f.alias || '')}" />
          <span class="count">${(f.alias || '').length}/20</span></div>
        <div class="date-row"><span>出发日期（可选）</span><input type="date" data-input="start" value="${f.start || ''}" />
          ${f.start ? '<button class="mini" data-act="clearStart">清除</button>' : ''}</div>
        <div class="date-row"><span>返程日期（可选）</span><input type="date" data-input="end" min="${f.start || ''}" value="${f.end || ''}" />
          ${f.end ? '<button class="mini" data-act="clearEnd">清除</button>' : ''}</div>
        ${f.err ? `<div class="inline-err">${h(f.err)}</div>` : ''}
        <button class="btn primary block" data-act="submit" ${(f.alias || '').trim() ? '' : 'disabled'}>创建</button>
      </div>`;
    },
    inputs: {
      alias(el, ev, p) {
        p.form.alias = el.value;
        const c = el.parentNode.querySelector('.count');
        c.textContent = `${el.value.length}/20`;
        UI.$('[data-act="submit"]').disabled = !el.value.trim();
      },
      start(el, ev, p) {
        p.form.start = el.value;
        if (p.form.end && p.form.end < el.value) p.form.end = el.value;
        UI.render();
      },
      end(el, ev, p) { p.form.end = el.value; UI.render(); },
    },
    actions: {
      clearStart(a, ev, p) { p.form.start = ''; UI.render(); },
      clearEnd(a, ev, p) { p.form.end = ''; UI.render(); },
      async submit(a, ev, p) {
        const f = p.form;
        await P.askNickname();
        const r = S.net();
        if (r !== 'ok') { f.err = r === 'offline' ? '离线中，联网后再创建。' : '没创建成功，请再试一次。'; return UI.render(); }
        const trip = S.createTrip({ alias: f.alias.trim(), start: f.start, end: f.end });
        UI.replace('created', { id: trip.id });
      },
    },
  };

  P.assistantText = (t) => `行程 CODE：${t.code}\n领队密钥：${t.key}\n请用 to-gether 行程技能帮我整理这次行程，我接下来会发机票、酒店和护照。`;

  P.created = {
    title: () => '创建成功',
    render(p) {
      const t = S.trip(p.id);
      return `<div class="created">
        <div class="created-title">${h(t.alias)} 已创建</div>
        <div class="card pad">
          <div class="label">加入 CODE</div>
          <div class="code-row"><span class="code">${t.code.split('').join(' ')}</span><button class="mini" data-act="copyCode">复制</button></div>
          <button class="btn primary block" data-act="share">分享给微信好友</button>
        </div>
        <div class="card pad">
          <div class="label">领队密钥</div>
          <div class="code-row"><span class="key">${p.show ? h(t.key) : '••••-••••-••••'}</span>
            <button class="mini" data-act="toggleKey">${p.show ? '隐藏' : '显示'}</button><button class="mini" data-act="copyKey">复制</button></div>
          <div class="hint-text">只给你自己的助手，用来上传和修改行程。</div>
          <button class="btn block" data-act="copyAssistant">复制给助手</button>
          <button class="link" data-act="skillHelp">还没有这个助手技能？查看获取方式 ›</button>
        </div>
        <button class="btn text block" data-act="enter">进入行程</button>
      </div>`;
    },
    leave(p) { p.show = false; },
    actions: {
      copyCode: (a, ev, p) => { const t = S.trip(p.id); UI.copy(t.code, `需要同意隐私说明才能复制。CODE 是 ${t.code}，也可以手动抄写。`); },
      share: (a, ev, p) => UI.share(S.trip(p.id)),
      toggleKey: (a, ev, p) => { p.show = !p.show; UI.render(); },
      copyKey: (a, ev, p) => UI.copy(S.trip(p.id).key),
      copyAssistant: (a, ev, p) => UI.copy(P.assistantText(S.trip(p.id))),
      skillHelp: () => UI.modal({ title: '获取助手技能', body: '原型：这里会打开 skill 的获取说明。发布位置还没定（需求清单待确认问题 4）。', cancelText: false, confirmText: '知道了' }),
      enter: (a, ev, p) => UI.replace('trip', { id: p.id, seg: 'plan' }),
    },
  };

  const BAD = /[0O1IL]/;
  P.joinCode = {
    title: () => '用 CODE 加入',
    render(p) {
      const c = p.code || '';
      const boxes = Array.from({ length: 6 }, (_, i) => `<span class="box ${i === c.length ? 'cur' : ''}">${h(c[i] || '')}</span>`).join('');
      return `<div class="join-code">
        <div class="jc-title">输入领队给你的 6 位 CODE</div>
        <label class="boxes">${boxes}<input class="boxes-input" data-input="code" maxlength="20" value="${h(c)}" autocomplete="off" aria-label="CODE" /></label>
        <div class="jc-msg ${p.err ? 'err' : ''}">${h(p.msg || '')}</div>
        <div class="jc-tip">可试：K7Q9MD（已加入）、H3M8TP（可加入）、P4X2NB（已重置）、D9W2RS（已删除）、F8V6YA（已满员）</div>
      </div>`;
    },
    mount(root) {
      const i = root.querySelector('.boxes-input');
      i.focus();
      i.setSelectionRange(i.value.length, i.value.length);
    },
    inputs: {
      code(el, ev, p) {
        const raw = S.normalizeCode(el.value);
        p.err = false;
        p.msg = '';
        if (BAD.test(raw)) { p.err = true; p.msg = 'CODE 里没有 0、O、1、I、L，请再核对一下'; }
        p.code = raw.replace(/[^0-9A-Z]/g, '').slice(0, 6);
        if (p.code.length === 6 && !p.err) {
          const n = S.net();
          if (n !== 'ok') { p.err = true; p.msg = n === 'offline' ? '离线中，联网后再试。' : '没查到结果，请再试一次。'; return UI.render(); }
          const r = S.tripByCode(p.code);
          if (r.trip && !r.error) {
            if (S.isMember(r.trip)) return UI.replace('trip', { id: r.trip.id, seg: 'plan' });
            return UI.replace('join', { code: p.code });
          }
          p.err = true;
          p.msg = { notfound: '没有这个行程，请核对 CODE。', reset: '这个邀请已失效，请向领队要新的 CODE。', deleted: '这个行程已被领队删除。', full: '这个行程人数已满。' }[r.error];
        }
        UI.render();
      },
    },
  };

  P.join = {
    title: () => '加入行程',
    render(p) {
      const r = S.tripByCode(p.code);
      if (r.error && r.error !== 'full') {
        const msg = { notfound: '没有这个行程，请核对 CODE。', reset: '这个邀请已失效，请向领队要新的 CODE。', deleted: '这个行程已被领队删除。' }[r.error];
        return `<div class="state-page"><p>${msg}</p><button class="btn block" data-nav="home">回到首页</button></div>`;
      }
      if (r.error === 'full') return '<div class="state-page"><p>这个行程人数已满。</p><button class="btn block" data-nav="home">回到首页</button></div>';
      const t = r.trip;
      const range = E.range(t);
      return `<div class="join-card">
        <div class="jn-alias">${h(t.alias)}</div>
        <div class="jn-by">${h(S.name(t, t.leader))} 邀请你加入</div>
        <div class="jn-meta">${range ? E.fmtRange(range.start, range.end) : '日期待定'} · 已有 ${t.members.length} 人</div>
        ${p.err ? `<div class="inline-err">${h(p.err)}</div>` : ''}
        <button class="btn primary block" data-act="join">加入行程</button>
        <button class="btn text block" data-nav="home">不是这个？回到首页</button>
      </div>`;
    },
    mount(root, p) {
      const r = S.tripByCode(p.code);
      if (r.trip && S.isMember(r.trip)) setTimeout(() => UI.replace('trip', { id: r.trip.id, seg: 'plan' }), 0);
    },
    actions: {
      async join(a, ev, p) {
        const r = S.tripByCode(p.code);
        await P.askNickname();
        const n = S.net();
        if (n !== 'ok') { p.err = n === 'offline' ? '离线中，联网后再加入。' : '没加入成功，请再试一次。'; return UI.render(); }
        S.joinTrip(r.trip);
        UI.replace('trip', { id: r.trip.id, seg: 'plan' });
      },
    },
  };
})();
