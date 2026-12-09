(function () {
  const S = App.S;
  const UI = App.UI;
  const h = UI.h;
  const $ = (id) => document.getElementById(id);
  let tplBackup = null;

  function fill() {
    $('c-me').innerHTML = App.data.identities.map((x) => `<option value="${x.uid}" ${x.uid === S.state.me ? 'selected' : ''}>${h(x.label)}</option>`).join('');
    $('c-now').innerHTML = App.data.nowOptions.map((x) => `<option value="${x.id}" ${x.id === S.state.nowId ? 'selected' : ''}>${h(x.label)}</option>`).join('');
    $('c-offline').checked = S.state.offline;
    const au = App.data.templates.AU;
    $('c-tpl').value = au ? au.method : 'missing';
    $('c-fail').textContent = S.state.failNext ? '已设置：下一次请求会失败' : '下一次请求失败';
  }

  App.Console = {
    init() {
      fill();
      $('c-me').addEventListener('change', (e) => { S.state.me = e.target.value; UI.reset('home'); });
      $('c-now').addEventListener('change', (e) => {
        S.state.nowId = e.target.value;
        const c = UI.cur();
        if (c.name === 'trip') { c.params.day = undefined; c.params.sel = null; c.params.detail = null; }
        UI.render(true);
      });
      $('c-offline').addEventListener('change', (e) => { S.state.offline = e.target.checked; UI.render(); });
      $('c-fail').addEventListener('click', () => { S.state.failNext = true; fill(); });
      $('c-open').addEventListener('click', () => UI.reset('join', { code: S.normalizeCode($('c-code').value) }));
      $('c-tpl').addEventListener('change', (e) => {
        const v = e.target.value;
        if (App.data.templates.AU) tplBackup = App.data.templates.AU;
        if (v === 'missing') delete App.data.templates.AU;
        else App.data.templates.AU = Object.assign({}, tplBackup || App.MOCK.templates.AU, { method: v });
        UI.render();
      });
      $('c-reset').addEventListener('click', () => {
        S.reset();
        tplBackup = null;
        App.Skill.reset();
        UI.reset('home');
        fill();
        UI.toast('已重置');
      });
    },
    renderState() {
      fill();
      const c = UI.cur();
      const rows = [`页面栈：${UI.stack.map((x) => x.name).join(' › ')}`];
      const tid = c && c.params && c.params.id;
      const t = tid && S.trip(tid);
      if (t) {
        const s = S.snap(t.id);
        rows.push(`行程：${t.alias}`);
        rows.push(`后台版本 v${t.version} · 我看到的 v${s ? s.version : '—'}`);
        rows.push(`我放下的提示：${S.dismissed(t.id).length} 条`);
        rows.push(`我的角色：${S.isLeader(t) ? '领队' : S.isMember(t) ? '成员' : '未加入'}`);
        rows.push(`CODE ${t.code} · 密钥 ${t.key}`);
      }
      rows.push(`隐私授权：${S.state.privacy[S.state.me] === 'agreed' ? '已同意' : '未同意'}`);
      $('c-state').innerHTML = rows.map((r) => `<div>${h(r)}</div>`).join('');
    },
  };
})();
