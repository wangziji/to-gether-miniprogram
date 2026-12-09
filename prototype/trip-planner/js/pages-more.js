(function () {
  const P = App.Pages;
  const S = App.S;
  const E = App.E;
  const UI = App.UI;
  const h = UI.h;
  const online = (fn) => (S.state.offline ? UI.toast('离线中，联网后再试') : fn());

  function backToTrip(p, patch) {
    const below = UI.stack[UI.stack.length - 2];
    if (below && below.name === 'trip') {
      Object.assign(below.params, patch);
      UI.back();
    } else UI.replace('trip', Object.assign({ id: p.id, seg: 'plan' }, patch));
  }

  P.hints = {
    title: () => '全部提示',
    render(p) {
      const v = S.view(p.id);
      const leader = S.isLeader(S.trip(p.id));
      const all = E.hints(v);
      const guides = E.guides(v);
      const days = E.days(v);
      const active = all.filter((x) => !S.isDismissed(p.id, x.id));
      const gone = all.filter((x) => S.isDismissed(p.id, x.id));
      const row = (x) => `<div class="hint-row ${x.kind}"><i class="dot"></i>
        <button class="hr-text link-like" data-act="goto" data-hid="${h(x.id)}" data-date="${x.date || ''}">${h(x.text)}${leader && x.leaderNote ? `<small>${h(x.leaderNote)}</small>` : ''}</button>
        <button class="hr-dismiss" data-act="dismiss" data-hid="${h(x.id)}">先这样</button></div>`;
      let html = '';
      const tripLevel = active.filter((x) => !x.date);
      if (tripLevel.length) html += `<div class="group-title">整个行程</div><div class="card">${tripLevel.map(row).join('')}</div>`;
      const dates = Array.from(new Set(guides.map((g) => g.date).concat(active.filter((x) => x.date).map((x) => x.date)))).sort();
      dates.forEach((d) => {
        const day = days.find((x) => x.date === d);
        const gs = guides.filter((g) => g.date === d).map((g) => `<button class="hint-guide open" data-act="guide" data-gid="${h(g.id)}"><span class="hg-main"><b>${g.template ? '入境填写指南' : '入境资料卡'} · ${h(g.countryName)}</b></span><em>›</em></button>`).join('');
        html += `<div class="group-title">${E.fmtDate(d)}${day ? ` · ${h(day.title)}` : ''}</div><div class="card">${gs}${active.filter((x) => x.date === d).map(row).join('')}</div>`;
      });
      if (!html) html = '<div class="empty">目前没有要补充的。</div>';
      if (gone.length) {
        html += `<button class="group-title fold" data-act="toggleGone">${p.showGone ? '▾' : '▸'} 已放下（${gone.length}）</button>`;
        if (p.showGone) {
          html += `<div class="card">${gone.map((x) => `<div class="hint-row ${x.kind} gone"><i class="dot"></i><div class="hr-text">${x.date ? `${E.md(x.date)} · ` : ''}${h(x.text)}</div>
            <button class="hr-dismiss" data-act="restore" data-hid="${h(x.id)}">恢复</button></div>`).join('')}</div>`;
        }
      }
      return `<div class="hints-page">${html}<div class="foot-tip">「先这样」只影响你自己看到的列表。补上材料并保存后，对应提示会自己消失。</div></div>`;
    },
    actions: {
      guide: (a, ev, p) => UI.go('guide', { id: p.id, gid: a.dataset.gid }),
      goto: (a, ev, p) => backToTrip(p, { seg: 'plan', day: a.dataset.date || 'all', flash: a.dataset.hid, panel: 'mid', detail: null }),
      dismiss(a, ev, p) { online(() => { S.dismissHint(p.id, a.dataset.hid); UI.toast('已放下，可以在下面恢复'); }); },
      restore(a, ev, p) { online(() => { S.restoreHint(p.id, a.dataset.hid); UI.toast('已恢复'); }); },
      toggleGone(a, ev, p) { p.showGone = !p.showGone; UI.render(); },
    },
  };

  P.guide = {
    title(p) {
      const g = E.guides(S.view(p.id)).find((x) => x.id === p.gid);
      return g && !g.template ? '入境资料卡' : '入境填写指南';
    },
    render(p) {
      const v = S.view(p.id);
      const live = S.trip(p.id);
      const g = E.guides(v).find((x) => x.id === p.gid);
      if (!g) return '<div class="state-page"><p>这份指南已经不在行程里了。</p></div>';
      const tpl = g.template;
      const head = `<div class="gd-head"><b>${h(g.countryName)}</b> · ${E.md(g.date)} ${h(E.place(g.flight.to).city)}落地 · ${h(g.flight.no)}</div>`;
      if (tpl && tpl.method === 'none') {
        return `<div class="guide">${head}<div class="card pad gd-none">按目前的模板，落地不需要另填入境卡。<small>模板复核于 ${h(tpl.reviewed)}（示例模板）</small></div></div>`;
      }
      const ts = v.travelers;
      if (!ts.length) return `<div class="guide">${head}<div class="empty">还没有出行人的护照。${S.isLeader(live) ? '<br>把护照交给助手就能生成。' : ''}</div></div>`;
      const mine = S.myTraveler(live);
      if (!p.pid || !ts.some((t) => t.id === p.pid)) p.pid = mine && ts.some((t) => t.id === mine.id) ? mine.id : ts[0].id;
      const t = ts.find((x) => x.id === p.pid);
      const can = E.canSeeFull(live, S.state.me, t.id);
      const tabs = ts.map((x) => `<button class="${x.id === t.id ? 'on' : ''}" data-act="pick" data-pid="${x.id}">${h(x.cn)}${S.guideDoneBy(v, g.id, x.id) ? ' ✓' : ''}</button>`).join('');
      const mt = tpl && App.data.methodText[tpl.method];
      const method = tpl
        ? `<div class="gd-method"><span>办理方式</span><b>${h(mt.zh)}</b><span class="en">${h(mt.en)}</span><small>示例模板，不代表真实入境规定</small></div>
           <div class="gd-src">模板复核于 ${h(tpl.reviewed)} · 官方网址 <button class="mini" data-act="copyText" data-text="${h(tpl.url)}">复制</button></div>`
        : '<div class="gd-method"><b>这个目的地还没有模板，办理方式以官方为准。</b><small>字段仍给出中文和英文，方便对行。</small></div>';
      const fields = E.guideFields(v, g, t);
      const leader = S.isLeader(live);
      const rows = fields.map((f) => {
        let val;
        let act = '';
        if (!f.value) val = `<b class="miss">${h(f.missing)}</b>`;
        else if (f.sensitive && !can) { val = `<b class="masked" data-act="masked">${h(E.mask(f.value))}</b>`; }
        else { val = `<b>${h(f.value)}</b>`; act = `<button class="mini" data-act="copyText" data-text="${h(f.value)}">复制</button>`; }
        const formLine = f.formValue && f.formValue !== f.value ? `<small>表格上写 ${h(f.formValue)}</small>` : '';
        const fix = !f.value && leader && ['name', 'nat', 'passport', 'birth', 'sex', 'expiry'].includes(f.key) && !t.deleted ? '<em>把护照交给助手就能补上</em>' : '';
        const local = f.local ? `<span class="local">${h(f.local)}</span>` : (f.localMissing ? '<span class="local miss">当地语言还没有对照</span>' : '');
        return `<div class="gd-row"><span class="gd-label"><b>${h(f.zh)}</b><span>${h(f.en)}</span>${local}</span><div class="gd-val">${val}${formLine}<small>${h(f.source)}</small>${fix}</div>${act}</div>`;
      }).join('');
      const files = E.guideFiles(v, g, t).map((file) => {
        if (!file.file) return `<span class="file-missing">${h(file.name)}还没有</span>`;
        return `<button class="btn" data-act="file" data-file="${h(file.file)}" data-sens="${file.sensitive ? '1' : ''}" data-pid="${t.id}">${h(file.name)}</button>`;
      }).join('');
      const doneBy = S.guideDoneBy(v, g.id, t.id);
      const canMark = leader || (mine && mine.id === t.id);
      const done = canMark
        ? `<button class="gd-done ${doneBy ? 'on' : ''}" data-act="done"><i>${doneBy ? '✓' : ''}</i>已填过${doneBy ? ` · ${h(S.name(live, doneBy))} 标记` : ''}</button>`
        : doneBy ? `<div class="gd-done on static"><i>✓</i>已填过 · ${h(S.name(live, doneBy))} 标记</div>` : '';
      return `<div class="guide">${head}<div class="gd-tabs">${tabs}</div>
        <div class="card pad">${method}</div>
        <div class="card pad gd-files"><div class="label">出示原件</div><div class="file-row">${files}</div></div>
        <div class="card gd-fields">${rows}</div>
        <button class="btn primary block" data-act="copyAll">复制全部已填内容</button>
        ${done}
        <div class="gd-disclaimer">这是对照填写的底稿，不会提交给海关或航空公司。</div></div>`;
    },
    actions: {
      pick(a, ev, p) { p.pid = a.dataset.pid; UI.render(); },
      copyText: (a) => UI.copy(a.dataset.text),
      masked: () => UI.toast('只有本人和领队能看到完整信息'),
      file(a, ev, p) {
        const v = S.view(p.id);
        const live = S.trip(p.id);
        if (a.dataset.sens === '1' && !E.canSeeFull(live, S.state.me, a.dataset.pid)) {
          return UI.toast('只有本人和领队能打开护照原件');
        }
        const t = v.travelers.find((x) => x.id === a.dataset.pid);
        UI.modal({ title: a.dataset.file, body: `<div class="doc-mock"><b>${h(a.dataset.file)}</b><span>${t ? h(t.name) : ''}</span><span>这是领队上传的原件，外文保持原样。</span></div>`, cancelText: false, confirmText: '关闭' });
      },
      copyAll(a, ev, p) {
        const v = S.view(p.id);
        const live = S.trip(p.id);
        const g = E.guides(v).find((x) => x.id === p.gid);
        const t = v.travelers.find((x) => x.id === p.pid);
        const can = E.canSeeFull(live, S.state.me, t.id);
        const text = E.guideFields(v, g, t).filter((f) => f.value && (!f.sensitive || can)).map((f) => `${f.copyName}: ${f.formValue && f.formValue !== f.value ? f.formValue : f.value}`).join('\n');
        UI.copy(text);
      },
      done(a, ev, p) { online(() => S.toggleGuideDone(S.trip(p.id), p.gid, p.pid)); },
    },
  };

  P.members = {
    title: (p) => `成员（${S.trip(p.id).members.length}）`,
    render(p) {
      const t = S.trip(p.id);
      const leader = S.isLeader(t);
      const ms = t.members.slice().sort((a, b) => (a.uid === t.leader ? -1 : b.uid === t.leader ? 1 : 0));
      const rows = ms.map((m) => {
        const trav = m.traveler && t.travelers.find((x) => x.id === m.traveler);
        const canRemove = leader && m.uid !== t.leader;
        return `<div class="swipe"><div class="swipe-main mem-row">${UI.avatar(t, m.uid)}
          <div class="mem-name">${h(S.name(t, m.uid))}${m.uid === S.state.me ? '<small>（我）</small>' : ''}</div>
          ${m.uid === t.leader ? '<span class="role leader">领队</span>' : ''}${trav ? `<span class="mem-trav">出行人：${h(trav.cn)}</span>` : ''}</div>
          ${canRemove ? `<button class="swipe-btn" data-act="remove" data-uid="${m.uid}">移出</button>` : ''}</div>`;
      }).join('');
      return `<div class="members">
        <div class="mem-head"><span>CODE <b>${h(t.code)}</b></span><button class="mini" data-act="invite">邀请</button></div>
        <div class="card list">${rows}</div>
        ${leader ? '<div class="foot-tip">左滑成员可以移出。</div>' : '<button class="btn danger-text block" data-act="exit">退出行程</button>'}
      </div>`;
    },
    mount: (root) => UI.bindSwipe(root),
    actions: {
      invite: (a, ev, p) => UI.share(S.trip(p.id)),
      remove(a, ev, p) {
        const t = S.trip(p.id);
        const name = S.name(t, a.dataset.uid);
        online(() => UI.modal({ title: '移出成员', body: `移出后 ${h(name)} 看不到这个行程，他的勾选也会删除。`, confirmText: '移出', danger: true })
          .then((ok) => { if (ok) { S.removeMember(t, a.dataset.uid); UI.toast('已移出'); } }));
      },
      exit(a, ev, p) {
        const t = S.trip(p.id);
        online(() => UI.modal({ title: '退出行程', body: '退出后看不到这个行程，需要 CODE 才能再加入。', confirmText: '退出', danger: true })
          .then((ok) => { if (ok) { S.exitTrip(t); UI.reset('home'); UI.toast('已退出'); } }));
      },
    },
  };

  P.edit = {
    title: () => '编辑别名和日期',
    render(p) {
      const f = p.form;
      return `<div class="form">
        <label class="label">别名</label>
        <div class="field-wrap"><input class="field" data-input="alias" maxlength="20" value="${h(f.alias)}" /><span class="count">${f.alias.length}/20</span></div>
        <div class="date-row"><span>出发日期</span><input type="date" data-input="start" value="${f.start}" /></div>
        <div class="date-row"><span>返程日期</span><input type="date" data-input="end" min="${f.start}" value="${f.end}" /></div>
        <button class="btn primary block" data-act="save" ${f.alias.trim() ? '' : 'disabled'}>保存</button></div>`;
    },
    inputs: {
      alias(el, ev, p) { p.form.alias = el.value; el.parentNode.querySelector('.count').textContent = `${el.value.length}/20`; UI.$('[data-act="save"]').disabled = !el.value.trim(); },
      start(el, ev, p) { p.form.start = el.value; if (p.form.end && p.form.end < el.value) p.form.end = el.value; UI.render(); },
      end(el, ev, p) { p.form.end = el.value; UI.render(); },
    },
    actions: {
      async save(a, ev, p) {
        const t = S.trip(p.id);
        const f = p.form;
        const ents = E.entries(t);
        const outside = f.start && ents.some((e) => e.date < f.start || (f.end && e.date > f.end));
        if (outside && !(await UI.modal({ body: '有项目在新日期之外，这些天仍会显示在行程里。', confirmText: '仍然保存' }))) return;
        online(() => { S.editTrip(t, { alias: f.alias.trim(), start: f.start, end: f.end }); UI.back(); UI.toast('已保存'); });
      },
    },
  };

  P.myDocs = {
    title: () => '我的证件信息',
    render(p) {
      const t = S.trip(p.id);
      const tr = S.myTraveler(t);
      if (!tr) return '<div class="state-page"><p>你还没有对应的出行人。</p></div>';
      if (tr.deleted) return '<div class="state-page"><p>你的证件信息已经删除。领队重新上传才会再出现。</p></div>';
      const r = E.range(t);
      const del = E.addDays(r ? r.end : S.today(), 30);
      const row = (k, val) => `<div class="gd-row"><span class="gd-label">${k}</span><div class="gd-val"><b>${h(val || '还没有')}</b></div></div>`;
      return `<div class="guide"><div class="card gd-fields">${row('姓名', tr.name)}${row('护照号', tr.passport)}${row('出生日期', tr.birth)}${row('有效期至', tr.expiry)}</div>
        <div class="foot-tip">将于 ${del} 自动删除。</div>
        <button class="btn danger-text block" data-act="del">删除我的证件信息</button></div>`;
    },
    actions: {
      del(a, ev, p) {
        online(() => UI.modal({ title: '删除证件信息', body: '删除后，入境指南里你的证件栏会变成「还没有」。领队重新上传才会再出现。', confirmText: '删除', danger: true })
          .then((ok) => { if (ok) { S.deleteMyDocs(S.trip(p.id)); UI.back(); UI.toast('已删除'); } }));
      },
    },
  };

  P.openKeySheet = function (t) {
    let show = false;
    const html = () => `<div class="key-sheet"><div class="sheet-title">领队密钥</div>
      <div class="code-row"><span class="key">${show ? h(t.key) : '••••-••••-••••'}</span>
        <button class="mini" data-oact="toggle">${show ? '隐藏' : '显示'}</button><button class="mini" data-oact="copy">复制</button></div>
      <div class="hint-text">只给你自己的助手，用来上传和修改行程。</div>
      <button class="btn block" data-oact="assistant">复制给助手</button>
      <button class="btn danger-text block" data-oact="reset">重置密钥</button></div>`;
    UI.open({
      cls: 'sheet', html: html(),
      onAct(act, a, ev, ov) {
        if (act === 'toggle') { show = !show; ov.update(html()); }
        if (act === 'copy') UI.copy(t.key);
        if (act === 'assistant') UI.copy(P.assistantText(t));
        if (act === 'reset') {
          online(() => UI.modal({ title: '重置密钥', body: '正在用旧密钥的助手需要重新输入。', confirmText: '重置' }).then((ok) => {
            if (ok) { S.resetKey(t); show = true; ov.update(html()); UI.toast('已生成新密钥'); }
          }));
        }
      },
    });
  };
})();
