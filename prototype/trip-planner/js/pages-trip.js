(function () {
  const P = App.Pages;
  const S = App.S;
  const E = App.E;
  const UI = App.UI;
  const h = UI.h;
  const GROUPS = ['证件', '预订', '物品'];

  const online = (fn) => {
    if (S.state.offline) return UI.toast('离线中，联网后再试');
    return fn();
  };

  function statePage(text, btn) {
    return `<div class="state-page"><p>${h(text)}</p>${btn || '<button class="btn block" data-nav="home">回到首页</button>'}</div>`;
  }

  function skeleton() {
    return `<div class="skeleton"><i class="sk w60"></i><i class="sk w40"></i><i class="sk block"></i>
      <i class="sk w80"></i><i class="sk w70"></i><i class="sk w50"></i></div>`;
  }

  function header(v, live) {
    const r = E.range(v);
    const ms = live.members.slice().sort((a, b) => (a.uid === live.leader ? -1 : b.uid === live.leader ? 1 : 0));
    const avs = ms.slice(0, 3).map((m) => UI.avatar(live, m.uid, 'sm')).join('');
    const more = ms.length > 3 ? `<span class="av sm more">+${ms.length - 3}</span>` : '';
    return `<div class="trip-head">
      <div class="th-sub">${r ? E.fmtRange(r.start, r.end) : '日期待定'}</div>
      <button class="th-avs" data-act="members" aria-label="成员">${avs}${more}</button>
      <button class="th-more" data-act="menu" aria-label="行程菜单">···</button>
    </div>`;
  }

  function bar(p) {
    const s = S.snap(p.id);
    if (S.state.offline && s) return `<div class="bar offline">离线 · 显示 ${h(s.at)} 的版本</div>`;
    if (S.hasUpdate(p.id)) return '<button class="bar update" data-act="refresh">行程有更新 · 点此刷新</button>';
    return '';
  }

  function checklist(v, live, p) {
    const src = S.state.offline ? v : live;
    const n = src.members.length;
    const leader = S.isLeader(live);
    let html = '';
    GROUPS.forEach((g) => {
      const items = src.checklist.filter((c) => c.group === g);
      if (!items.length) return;
      html += `<div class="group-title">${g}</div><div class="card list">`;
      items.forEach((c) => {
        const who = src.checks[c.id] || [];
        const on = who.includes(S.state.me);
        const canDel = leader || c.by === S.state.me;
        const byLine = c.by !== 'agent' ? `<div class="ck-note">${h(S.name(src, c.by))} 添加</div>` : '';
        html += `<div class="swipe"><div class="swipe-main ck-row" data-act="check" data-id="${c.id}">
            <span class="ck ${on ? 'on' : ''}" aria-hidden="true">${on ? '✓' : ''}</span>
            <div class="ck-text"><div class="ck-name">${h(c.name)}</div>${c.note ? `<div class="ck-note">${h(c.note)}</div>` : ''}${byLine}</div>
            <button class="ck-count" data-act="who" data-id="${c.id}">${c.by === 'agent' ? '<b>建议</b> · ' : ''}${n} 人里 ${who.length} 人已准备</button>
          </div>${canDel ? `<button class="swipe-btn" data-act="delItem" data-id="${c.id}">删除</button>` : ''}</div>`;
        if (p.who === c.id) {
          html += `<div class="who">${src.members.map((m) => `<span>${who.includes(m.uid) ? '✓' : '○'} ${h(S.name(src, m.uid))}</span>`).join('')}</div>`;
        }
      });
      html += '</div>';
    });
    if (!src.checklist.length) {
      html = `<div class="empty">${leader ? '还没有准备项。可以自己加，也可以让助手从机票和酒店里整理出来。' : '领队还没写下要准备的东西。'}</div>`;
    }
    return `<div class="checklist">${html}<button class="btn block add-item" data-act="addItem">+ 添加一项</button>
      <div class="foot-tip">左滑自己添加的项可以删除${leader ? '；领队可以删除任何项' : ''}。</div></div>`;
  }

  P.trip = {
    title: (p) => (S.trip(p.id) ? S.view(p.id).alias : ''),
    cls: (p) => `trip-page seg-${p.seg || 'plan'}`,
    render(p) {
      const live = S.trip(p.id);
      if (!live) return statePage('没有这个行程。');
      if (live.deleted) return statePage('这个行程已被领队删除。');
      if (!S.isMember(live)) return statePage('你已经不在这个行程里了。');
      if (!p.loaded) return skeleton();
      if (p.loadState === 'nocache') return statePage('离线中，还没有缓存这个行程。', '<button class="btn block" data-act="retry">重试</button>');
      if (p.loadState === 'fail') return statePage('没加载出来，请再试一次。', '<button class="btn block" data-act="retry">重试</button>');
      const v = S.view(p.id);
      const seg = p.seg;
      return `${header(v, live)}${bar(p)}
        <div class="seg"><button class="${seg === 'list' ? 'on' : ''}" data-act="seg" data-seg="list">清单</button>
          <button class="${seg === 'plan' ? 'on' : ''}" data-act="seg" data-seg="plan">行程</button></div>
        <div class="seg-body">${seg === 'list' ? checklist(v, live, p) : App.Plan.render(v, p)}</div>`;
    },
    mount(root, p, fresh) {
      const live = S.trip(p.id);
      if (!live || live.deleted || !S.isMember(live)) return;
      if (!p.loaded) {
        const delay = S.snap(p.id) ? 0 : 450;
        setTimeout(() => {
          p.loaded = true;
          p.loadState = S.loadTrip(p.id);
          if (!p.seg) p.seg = S.state.seg[S.k(p.id)] || 'plan';
          UI.render(true);
        }, delay);
        return;
      }
      if (p.loadState !== 'ok' && p.loadState !== 'cache') return;
      if (p.seg === 'list') {
        UI.bindSwipe(root);
        UI.bindPTR(root, () => { p.loadState = S.loadTrip(p.id); UI.render(); UI.toast(S.state.offline ? '离线中，显示的是缓存' : '已刷新'); });
      } else App.Plan.mount(root, S.view(p.id), p, fresh);
    },
    leave(p) {
      p.loaded = false;
      p.who = null;
    },
    actions: Object.assign({
      retry(a, ev, p) { p.loaded = false; UI.render(true); },
      refresh(a, ev, p) { p.loadState = S.loadTrip(p.id); p.refit = true; UI.render(); UI.toast('已更新到最新版本'); },
      seg(a, ev, p) {
        p.seg = a.dataset.seg;
        S.state.seg[S.k(p.id)] = p.seg;
        UI.render(true);
      },
      members: (a, ev, p) => UI.go('members', { id: p.id }),
      menu(a, ev, p) {
        const t = S.trip(p.id);
        const leader = S.isLeader(t);
        const items = leader
          ? [{ text: '复制 CODE', k: 'copy' }, { text: '分享给微信好友', k: 'share' }, { text: '领队密钥', k: 'key' }, { text: '编辑别名和日期', k: 'edit' }, { text: '重置 CODE', k: 'resetCode' }, { text: '删除行程', k: 'del', danger: true }]
          : [{ text: '复制 CODE', k: 'copy' }, { text: '分享给微信好友', k: 'share' }].concat(S.myTraveler(t) ? [{ text: '我的证件信息', k: 'docs' }] : []).concat([{ text: '退出行程', k: 'exit', danger: true }]);
        UI.actions(items).then((i) => i >= 0 && P.trip.menuDo(items[i].k, t));
      },
      check(a, ev, p) {
        const t = S.trip(p.id);
        if (S.state.offline) return UI.toast('离线中，联网后再勾');
        const r = S.net();
        S.toggleCheck(t, a.dataset.id);
        UI.render();
        if (r !== 'ok') setTimeout(() => { S.toggleCheck(t, a.dataset.id); UI.render(); UI.toast('没保存上，请再试一次'); }, 500);
      },
      who(a, ev, p) { p.who = p.who === a.dataset.id ? null : a.dataset.id; UI.render(); },
      addItem(a, ev, p) { online(() => P.trip.addSheet(S.trip(p.id))); },
      delItem(a, ev, p) {
        const t = S.trip(p.id);
        const c = t.checklist.find((x) => x.id === a.dataset.id);
        online(() => UI.modal({ body: `删除「${h(c.name)}」？大家的勾选会一起删除。`, confirmText: '删除', danger: true })
          .then((ok) => { if (ok) { S.deleteChecklistItem(t, c.id); UI.toast('已删除'); } }));
      },
    }, App.Plan.actions),

    menuDo(k, t) {
      if (k === 'copy') return UI.copy(t.code, `需要同意隐私说明才能复制。CODE 是 ${t.code}，也可以手动抄写。`);
      if (k === 'share') return UI.share(t);
      if (k === 'key') return P.openKeySheet(t);
      if (k === 'docs') return UI.go('myDocs', { id: t.id });
      online(() => {
        if (k === 'edit') UI.go('edit', { id: t.id, form: { alias: t.alias, start: t.start || '', end: t.end || '' } });
        if (k === 'resetCode') {
          UI.modal({ title: '重置 CODE', body: '已加入的人不受影响，旧链接不能再加人。', confirmText: '重置' }).then((ok) => {
            if (ok) { S.resetCode(t); UI.toast(`新 CODE：${t.code}`, { duration: 2600 }); }
          });
        }
        if (k === 'del') {
          UI.modal({ title: '删除行程', body: `删除后所有人都看不到这个行程。输入别名「${h(t.alias)}」确认。`, input: { placeholder: t.alias, match: t.alias }, confirmText: '删除', danger: true })
            .then((ok) => { if (ok) { S.deleteTrip(t); UI.reset('home'); UI.toast('行程已删除'); } });
        }
        if (k === 'exit') {
          UI.modal({ title: '退出行程', body: '退出后看不到这个行程，需要 CODE 才能再加入。', confirmText: '退出', danger: true })
            .then((ok) => { if (ok) { S.exitTrip(t); UI.reset('home'); UI.toast('已退出'); } });
        }
      });
    },

    addSheet(t) {
      let group = '物品';
      const html = (name, note) => `<div class="add-sheet">
        <div class="sheet-title">添加一项</div>
        <input class="field" data-f="name" maxlength="30" placeholder="名称，例如：充电宝" value="${h(name)}" />
        <input class="field" data-f="note" maxlength="100" placeholder="备注（可选）" value="${h(note)}" />
        <div class="seg small">${GROUPS.map((g) => `<button class="${g === group ? 'on' : ''}" data-oact="g:${g}">${g}</button>`).join('')}</div>
        <button class="btn primary block" data-oact="save" ${name.trim() ? '' : 'disabled'}>添加</button>
      </div>`;
      UI.open({
        cls: 'sheet', html: html('', ''),
        onInput(target, ov) {
          ov.el.querySelector('[data-oact="save"]').disabled = !ov.el.querySelector('[data-f="name"]').value.trim();
        },
        onAct(act, a, ev, ov) {
          const name = ov.el.querySelector('[data-f="name"]').value;
          const note = ov.el.querySelector('[data-f="note"]').value;
          if (act.startsWith('g:')) { group = act.slice(2); return ov.update(html(name, note)); }
          if (act === 'save' && name.trim()) {
            S.addChecklistItem(t, { name: name.trim(), note: note.trim(), group });
            ov.close();
            UI.toast('已添加');
          }
        },
      });
    },
  };
})();
