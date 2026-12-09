(function () {
  const S = App.S;
  const E = App.E;
  const UI = App.UI;
  const h = UI.h;
  const FIELDS = ['start', 'end', 'items', 'travelers', 'noHotelNights', 'scenes', 'visaSeen', 'simCard', 'syncedDocs'];
  const K = {};

  function reset(tripId) {
    Object.assign(K, { tripId: tripId || K.tripId || 't1', stage: 'idle', log: [], draft: null, done: [], pending: [], direct: false, consent: null, boundKey: null, baseVersion: null, changes: [], wrong: 0 });
    say('agent', '好的。先给我这次行程的 CODE 和领队密钥。小程序创建成功页上的「复制给助手」可以一次复制好。');
  }
  const trip = () => S.trip(K.tripId);
  const view = () => Object.assign({}, trip(), K.draft || {});
  function say(from, text, files) { K.log.push({ from, text, files }); }

  function line(e) {
    const t = e.time ? `${e.time} ` : e.kind === 'stay' ? '' : '时间待定 ';
    const sub = e.kind === 'depart' ? `（${e.sub}）` : '';
    return `  ${t}${e.label}${e.kind === 'stay' ? '：' : ' '}${e.title}${sub}`;
  }
  function dayText(v, date) {
    const d = E.days(v).find((x) => x.date === date);
    if (!d) return '';
    return `${E.md(date)} ${d.title}\n${d.entries.length ? d.entries.map(line).join('\n') : '  （空着）'}`;
  }
  function gapText(v) {
    const hs = E.hints(v);
    if (!hs.length) return '目前没有要补充的。';
    return `还可以补充，不补也能看行程：\n${hs.map((x) => `- ${x.date ? `${E.md(x.date)} ` : ''}${x.text}`).join('\n')}`;
  }
  function maskPass(p) { return p ? E.mask(p) : '没读清'; }

  function draftText() {
    const v = view();
    const t = trip();
    const parts = [`${t.alias} · ${t.code}`, ''];
    E.days(v).forEach((d) => parts.push(dayText(v, d.date)));
    if ((v.scenes || []).length) parts.push('', `这次按${v.scenes.join('、')}整理。`);
    E.guides(v).forEach((g) => {
      const ok = v.travelers.filter((x) => x.passport).map((x) => `${x.cn}（${maskPass(x.passport)}）`);
      const miss = v.travelers.filter((x) => !x.passport).map((x) => x.cn);
      parts.push(`${E.md(g.date)} 落地${g.countryName}，放${g.template ? '入境填写指南' : '入境资料卡'}：`);
      if (ok.length) parts.push(`  ${ok.join('、')}的护照和航班已填`);
      if (miss.length) parts.push(`  ${miss.join('、')}的护照号没读清`);
    });
    parts.push(gapText(v));
    const saved = t.checklist.map((c) => c.id);
    const add = (K.draft.suggestions || []).filter((s) => !saved.includes(s.id));
    if (add.length) parts.push(`清单将新增：${add.map((s) => s.name).join('、')}`);
    parts.push('回复「保存」写入。要改直接说。');
    return parts.join('\n');
  }

  const findItem = (id) => K.draft.items.find((x) => x.id === id);
  const MATERIALS = {
    t1: [
      { id: 'enAddr', text: '上传皇冠酒店的英文确认单', file: 'crown_confirmation_en.pdf', run() { findItem('h1').addressEn = '8 Whiteman St, Southbank VIC 3006'; return { msg: '收到皇冠长廊酒店的英文确认单，入境指南里的当地住址已经补上英文。', date: '2026-12-21' }; } },
      { id: 'torquay', text: '上传 12/23 托尔坎住宿确认单', file: 'torquay_motel.jpg', skip: ['friend'], run() { K.draft.items.push({ id: 'h4', type: 'hotel', place: 'torquayHotel', checkIn: '2026-12-23', inTime: '15:00', checkOut: '2026-12-24', outTime: '09:00', confirm: 'TQB-1223', elevator: true, source: '酒店确认单' }); return { msg: '收到托尔坎海滨旅馆的确认单。受影响的是 12/23 和 12/24：', date: '2026-12-23', date2: '2026-12-24' }; } },
      { id: 'friend', text: '说：12/23 住朋友家', skip: ['torquay'], run() { K.draft.noHotelNights.push('2026-12-23'); return { msg: '记下了，12/23 住朋友家。保存后，这一晚的住宿提示会消失。' }; } },
      { id: 'melTransfer', text: '说：墨尔本落地后坐机场大巴去市场', run() { K.draft.items.push({ id: 'tr1', type: 'transfer', title: 'SkyBus 机场大巴', from: 'MEL', to: 'qvm', date: '2026-12-21', time: '10:20', source: '领队口述' }); return { msg: '加上了机场大巴。受影响的是 12/21：', date: '2026-12-21' }; } },
      { id: 'sydTransfer', text: '说：悉尼落地后打车去酒店', run() { K.draft.items.push({ id: 'tr2', type: 'transfer', title: '出租车', from: 'SYD', to: 'shangri', date: '2026-12-26', time: '20:30', source: '领队口述' }); return { msg: '加上了打车。受影响的是 12/26：', date: '2026-12-26' }; } },
      { id: 'airport', text: '说：12/28 酒店到机场打车', run() { K.draft.items.push({ id: 'tr3', type: 'transfer', title: '出租车', from: 'shangri', to: 'SYD', date: '2026-12-28', time: '07:40', source: '领队口述' }); return { msg: '加上了去机场的出租车。受影响的是 12/28：', date: '2026-12-28' }; } },
      { id: 'seat', text: '上传租车加购单（含儿童座椅）', file: 'avis_addon.pdf', run() { findItem('c1').childSeat = true; return { msg: '租车单里已经加上儿童座椅，「还没写儿童座椅」这条会消失。' }; } },
      { id: 'passport4', text: '上传张桂芳续签后的护照', file: 'passport_zhang.jpg', consent: '张桂芳', run() { Object.assign(K.draft.travelers.find((x) => x.id === 'p4'), { passport: 'EF1029384', expiry: '2036-05-10' }); return { msg: '张桂芳的新护照已读取（护照号 EF******84），有效期到 2036-05-10。护照有效期的提示会消失。' }; } },
      { id: 'passport3', text: '上传王小宝的护照（清晰版）', file: 'passport_xiaobao.jpg', consent: '王小宝', run() { Object.assign(K.draft.travelers.find((x) => x.id === 'p3'), { passport: 'EC7788990', expiry: '2030-06-01' }); return { msg: '王小宝的护照号这次读清了（EC*****90），入境指南里他的证件栏已补上。' }; } },
      { id: 'lessStops', text: '说：12/22 动物园和尤里卡不去了', run() { K.draft.items = K.draft.items.filter((x) => x.id !== 's2' && x.id !== 's5'); return { msg: '删掉了墨尔本动物园和尤里卡观景台。受影响的是 12/22：', date: '2026-12-22' }; } },
      { id: 'sim', text: '说：当地上网买好了 eSIM', run() { K.draft.simCard = true; return { msg: '记下了，当地上网已安排。' }; } },
      { id: 'syncCar', text: '说：把租车确认单给大家看', run() { return { msg: '这张是境外租车单，保存后大家就能在取车那天打开原件。护照原件只在入境指南里给本人和领队打开。' }; } },
    ],
    generic: [
      { id: 'hz', text: '上传：杭州高铁票 + 西湖国宾馆确认单', file: 'G7311.png, hotel.pdf', run() {
        const t = trip();
        const d1 = t.start || E.addDays(S.today(), 14);
        const d2 = E.addDays(d1, 1);
        const d3 = E.addDays(d1, 2);
        const lead = S.name(t, t.leader);
        Object.assign(K.draft, {
          start: d1, end: t.end && t.end >= d3 ? t.end : d3, scenes: ['境内'],
          travelers: [{ id: 'q1', cn: lead, idCard: true }, { id: 'q2', cn: '妈妈', idCard: false }],
          items: [
            { id: 'g1', type: 'train', no: 'G7311', from: 'SHH', to: 'HGH', date: d1, time: '08:00', arrDate: d1, arrTime: '09:00', confirm: 'E12345', source: '高铁票' },
            { id: 'g2', type: 'hotel', place: 'hzHotel', checkIn: d1, inTime: '14:00', checkOut: d3, outTime: '12:00', confirm: 'XH-9921', meals: '含早', elevator: true, source: '酒店确认单' },
            { id: 'g3', type: 'sight', place: 'westLake', date: d1, time: '15:00', source: '领队口述' },
            { id: 'g4', type: 'sight', place: 'lingyin', date: d2, time: '09:00', source: '领队口述' },
            { id: 'g5', type: 'train', no: 'G7350', from: 'HGH', to: 'SHH', date: d3, time: '14:00', arrDate: d3, arrTime: '15:00', confirm: 'E67890', source: '高铁票' },
          ],
        });
        K.draft.suggestions = [{ id: 'gk1', name: '身份证', group: '证件', by: 'agent' }];
        return { msg: '收到高铁票和酒店确认单。你提到妈妈同行，但材料里没有她的身份信息。完整草稿如下：', full: true };
      } },
    ],
  };

  function materials() {
    const list = MATERIALS[K.tripId] || (trip().items.length ? [] : MATERIALS.generic);
    const used = K.done.concat(K.pending);
    return list.filter((m) => !used.includes(m.id) && !(m.skip || []).some((s) => used.includes(s)));
  }

  function quick() {
    if (K.stage === 'idle') return [['creds', '粘贴 CODE 和领队密钥'], ['wrong', '用错的密钥试试']];
    if (K.stage === 'confirm') return [['yes', '是这次'], ['no', '不是']];
    if (K.stage === 'consent') return [['agree', '同意'], ['refuse', '先不放']];
    const q = materials().map((m) => [`m:${m.id}`, m.text]);
    return q.concat([['full', '看完整草稿'], ['save', '保存'], ['conflict', '模拟：别人刚在别处保存过一版'], ['direct', K.direct ? '说：之后先给我看草稿' : '说：之后直接保存'], ['unbind', '先别管这个行程']]);
  }

  function runMaterial(m) {
    say('me', m.text.replace(/^说：/, ''), m.file ? m.file.split(', ') : null);
    if (m.consent && K.consent !== m.id) {
      K.stage = 'consent';
      K.asking = m;
      return say('agent', `这本护照属于${m.consent}。放进行程前，请确认对方同意把证件信息用于入境指南。回复「同意」继续。`);
    }
    apply(m);
  }

  function apply(m) {
    const r = m.run();
    K.pending.push(m.id);
    K.changes.push(m.text.replace(/^(说：|上传)/, ''));
    const v = view();
    let msg = r.msg;
    if (r.full) msg += `\n\n${draftText()}`;
    else {
      if (r.date) msg += `\n${dayText(v, r.date)}`;
      if (r.date2) msg += `\n${dayText(v, r.date2)}`;
      msg += `\n\n还可以补充 ${E.hints(v).length} 件事。${K.direct ? '' : '回复「保存」写入。'}`;
    }
    say('agent', msg);
    if (K.direct) save(true);
  }

  function save(auto) {
    const t = trip();
    if (!auto) say('me', '保存');
    if (t.key !== K.boundKey) {
      K.stage = 'idle';
      return say('agent', '领队密钥已经重置，旧密钥失效了。请重新给我领队密钥。');
    }
    if (t.version !== K.baseVersion) {
      K.baseVersion = t.version;
      return say('agent', `刚才有人在别处保存过一版。我重新读取后，把你这次的修改叠上去了，差别是：\n${K.changes.length ? K.changes.map((c) => `- ${c}`).join('\n') : '- 这次还没有改动'}\n回复「保存」写入。`);
    }
    if (!K.changes.length) return say('agent', '这次还没有改动，不需要保存。');
    K.baseVersion = S.commitFromSkill(K.tripId, K.draft);
    K.changes = [];
    K.done = K.done.concat(K.pending);
    K.pending = [];
    const n = E.hints(trip()).length;
    say('agent', `已保存。打开小程序刷新就能看到。${n ? `现在还可以补充 ${n} 件事。` : '目前没有要补充的。'}`);
  }

  function act(k) {
    const t = trip();
    if (k === 'creds' || k === 'wrong') {
      const key = k === 'wrong' ? 'ABCD-EFGH-JKMN' : t.key;
      say('me', `行程 CODE：${t.code}\n领队密钥：${key}`);
      if (k === 'wrong') { K.wrong += 1; return say('agent', '密钥不对。可以在小程序的行程菜单里打开「领队密钥」再复制一次。'); }
      K.boundKey = t.key;
      K.stage = 'confirm';
      const r = E.range(t);
      const n = E.days(t).filter((d) => d.entries.length).length;
      return say('agent', `找到了：${t.alias}，${r ? `${E.md(r.start)} 到 ${E.md(r.end)}` : '日期待定'}，现在${n ? `有 ${n} 天安排` : '还没有安排'}。是这次吗？`);
    }
    if (k === 'yes') {
      say('me', '是');
      K.stage = 'ready';
      const d = {};
      FIELDS.forEach((f) => (d[f] = S.clone(t[f] == null ? (f === 'items' || f === 'travelers' || f === 'noHotelNights' || f === 'scenes' ? [] : null) : t[f])));
      d.suggestions = S.clone(t.checklist.filter((c) => c.by === 'agent'));
      K.draft = d;
      K.baseVersion = t.version;
      K.pending = [];
      K.changes = [];
      return say('agent', '好，把机票、酒店、租车或护照发给我。也可以直接说安排，比如「第三天上午去大洋路」。');
    }
    if (k === 'no') { say('me', '不是'); K.stage = 'idle'; return say('agent', '好的，我先不动任何东西。把正确行程的 CODE 和领队密钥发给我。'); }
    if (k === 'agree') { say('me', '同意'); K.stage = 'ready'; K.consent = K.asking.id; return apply(K.asking); }
    if (k === 'refuse') { say('me', '先不放'); K.stage = 'ready'; return say('agent', '好的，这本护照先不放进行程。'); }
    if (k.startsWith('m:')) return runMaterial(materials().find((m) => m.id === k.slice(2)));
    if (k === 'full') { say('me', '把完整草稿念一遍'); return say('agent', draftText()); }
    if (k === 'save') return save(false);
    if (k === 'conflict') {
      t.version += 1;
      S.emit();
      return say('agent', '（模拟：另一个对话刚刚保存了一版，行程版本号加一。现在说「保存」会触发冲突处理。）');
    }
    if (k === 'direct') {
      K.direct = !K.direct;
      say('me', K.direct ? '之后直接保存' : '之后先给我看草稿');
      return say('agent', K.direct ? '好，之后每次改完直接写入。' : '好，之后先念草稿，你说保存我再写入。');
    }
    if (k === 'unbind') { say('me', '先别管这个行程'); return reset(); }
  }

  function render() {
    const sel = document.getElementById('skill-trip');
    const trips = App.data.trips.filter((t) => !t.deleted);
    sel.innerHTML = trips.map((t) => `<option value="${t.id}" ${t.id === K.tripId ? 'selected' : ''}>${h(t.alias)}（领队 ${h(S.name(t, t.leader))}）</option>`).join('');
    const log = document.getElementById('skill-log');
    log.innerHTML = K.log.map((m) => `<div class="msg ${m.from}">${m.files ? `<div class="files">${m.files.map((f) => `<span>📎 ${h(f)}</span>`).join('')}</div>` : ''}<div class="bubble">${h(m.text)}</div></div>`).join('');
    log.scrollTop = log.scrollHeight;
    document.getElementById('skill-quick').innerHTML = quick().map(([k, t]) => `<button data-k="${h(k)}" class="${k === 'save' ? 'primary' : ''}">${h(t)}</button>`).join('');
  }

  App.Skill = {
    init() {
      reset('t1');
      document.getElementById('skill-quick').addEventListener('click', (ev) => {
        const b = ev.target.closest('[data-k]');
        if (!b) return;
        act(b.dataset.k);
        render();
      });
      document.getElementById('skill-trip').addEventListener('change', (ev) => { reset(ev.target.value); render(); });
      S.on(render);
      render();
    },
    reset() { reset('t1'); render(); },
  };
})();
