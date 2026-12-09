(function () {
  const S = App.S;
  const E = App.E;
  const UI = App.UI;
  const h = UI.h;
  const Plan = {};
  const LOW = 92;

  function ctx(v, p) {
    const days = E.days(v);
    const hints = E.hints(v).filter((x) => !S.isDismissed(p.id, x.id));
    const guides = E.guides(v);
    const today = S.today();
    const status = E.status(v, today);
    if (p.day === undefined) p.day = status === 'ongoing' && days.some((d) => d.date === today) ? today : 'all';
    if (p.day !== 'all' && !days.some((d) => d.date === p.day)) p.day = 'all';
    if (!p.panel) p.panel = 'mid';
    return { days, hints, guides, today, status, leader: S.isLeader(S.trip(p.id)) };
  }

  function guideLine(v, g) {
    if (g.template && g.template.method === 'none') return '按目前的模板，落地不需要另填入境卡';
    const ts = v.travelers;
    const done = (t) => !!S.guideDoneBy(v, g.id, t.id);
    if (!ts.length) return '还没有出行人的护照';
    if (ts.every(done)) return '全部已填过';
    if (ts.length === 1) {
      const m = E.guideMissing(v, g, ts[0]);
      return `${ts[0].cn} · ${m ? `还缺 ${m} 栏` : '已填齐'}`;
    }
    const k = ts.filter((t) => !done(t) && E.guideMissing(v, g, t) > 0).length;
    return `${ts.length} 位出行人 · ${k ? `${k} 人还缺信息` : '已填齐'}`;
  }

  function guideCard(v, g, p) {
    const k = `${S.k(p.id)}|${g.id}`;
    const open = S.state.guideOpen[k] !== false;
    const name = g.template ? `入境填写指南 · ${g.countryName}` : `入境资料卡 · ${g.countryName}`;
    return `<div class="hint-guide ${open ? 'open' : ''}">
      <button class="hg-main" data-act="guide" data-gid="${h(g.id)}"><b>${h(name)}</b>${open ? `<span>${h(guideLine(v, g))}</span>` : ''}</button>
      <button class="hg-fold" data-act="foldGuide" data-gid="${h(g.id)}">${open ? '收起' : '展开'}</button></div>`;
  }

  function hintRow(x, c, p) {
    const note = c.leader && x.leaderNote ? `<small>${h(x.leaderNote)}</small>` : '';
    return `<div class="hint-row ${x.kind} ${p.flash === x.id ? 'flash' : ''}" data-hid="${h(x.id)}"><i class="dot"></i>
      <div class="hr-text">${h(x.text)}${note}</div><button class="hr-dismiss" data-act="dismiss" data-hid="${h(x.id)}">先这样</button></div>`;
  }

  function entryRow(e, color, p) {
    const hasPlace = e.places.some((pid) => E.place(pid).lat != null);
    const time = e.time || (e.kind === 'stay' ? '' : '时间待定');
    const sub = e.kind === 'stay' ? '' : e.sub;
    return `<div class="entry ${p.sel === e.id ? 'sel' : ''}" data-act="entry" data-eid="${h(e.id)}" style="--c:${color}" role="button" tabindex="0">
      <div class="en-time">${h(time)}${e.tzLabel ? `<small>${h(e.tzLabel)}</small>` : ''}</div>
      <div class="en-main"><div class="en-title"><span class="en-label">${h(e.label)}</span>${e.kind === 'stay' ? '：' : ''}${h(e.title)}</div>
        ${sub ? `<div class="en-sub">${h(sub)}</div>` : ''}${hasPlace ? '' : '<span class="tag">暂无位置</span>'}</div>
      <button class="en-arrow" data-act="detail" data-eid="${h(e.id)}" aria-label="详情">›</button></div>`;
  }

  function lowLine(v, c, p, day) {
    if (p.day === 'all') return `全程 ${c.days.length} 天 · 点日期看每一天`;
    const g = c.guides.find((x) => x.date === p.day);
    if (g) return `${g.template ? '入境填写指南' : '入境资料卡'} · ${g.countryName}`;
    if (!day || !day.entries.length) return '这一天还没有安排';
    if (c.status === 'ongoing' && p.day === c.today) {
      const nx = day.entries.find((e) => e.time && e.time >= S.now().time);
      if (nx) return `下一项 ${nx.time} ${nx.label} ${nx.title}`;
    }
    const f = day.entries[0];
    return `${f.time || ''} ${f.label} ${f.title}`.trim();
  }

  function dayList(v, c, p) {
    const day = c.days.find((d) => d.date === p.day);
    let html = '';
    if (p.day === 'all') {
      c.hints.filter((x) => !x.date).forEach((x) => (html += hintRow(x, c, p)));
      html += c.days.map((d) => `<button class="day-row" data-act="day" data-day="${d.date}" style="--c:${d.color}">
        <i></i><b>D${d.idx} ${E.fmtDate(d.date)}</b><span>${h(d.title)}</span><em>${d.entries.length ? `${d.entries.length} 项` : '待安排'}</em></button>`).join('');
      return html;
    }
    c.guides.filter((g) => g.date === p.day).forEach((g) => (html += guideCard(v, g, p)));
    c.hints.filter((x) => x.date === p.day).forEach((x) => (html += hintRow(x, c, p)));
    if (!day.entries.length) {
      html += `<div class="empty small">这一天还没有安排${c.leader ? '<br>把 CODE 和领队密钥发给助手，上传机票、酒店或租车。' : '<br>领队还在整理这一天。'}</div>`;
    }
    html += day.entries.map((e) => entryRow(e, day.color, p)).join('');
    return html;
  }

  function detail(v, p) {
    const e = E.entries(v).find((x) => x.id === p.detail);
    if (!e) return '';
    const it = e.item;
    const rows = [];
    const add = (k, val, copy) => val && rows.push(`<div class="dt-row"><span>${k}</span><b>${h(val)}</b>${copy ? `<button class="mini" data-act="copyText" data-text="${h(val)}">复制</button>` : ''}</div>`);
    let type = '';
    if (E.isTransport(it)) {
      type = `${it.type === 'flight' ? '航班' : '火车'} · ${it.no}`;
      add('出发', `${E.fmtDate(it.date)} ${it.time} ${E.place(it.from).name}`);
      add('到达', `${it.arrDate !== it.date ? '次日 ' : ''}${it.arrTime} ${E.place(it.to).name}（${E.zone(it.to).label}）`);
    } else if (it.type === 'hotel') {
      const pl = E.place(it.place);
      type = '酒店';
      add('入住', `${E.fmtDate(it.checkIn)} ${it.inTime}`);
      add('退房', `${E.fmtDate(it.checkOut)} ${it.outTime}`);
      const en = it.addressEn || pl.addressEn;
      add('地址', pl.address || en, true);
      if (en && pl.address) add('英文地址', en, true);
      add('含餐', it.meals);
      if (it.elevator) add('电梯', '有');
    } else if (it.type === 'car') {
      type = '租车';
      add('取车', `${E.fmtDate(it.pickDate)} ${it.pickTime} ${E.place(it.pick).name}`);
      add('还车', `${E.fmtDate(it.dropDate)} ${it.dropTime} ${E.place(it.drop).name}`);
      add('车型', it.model);
      if (it.childSeat) add('儿童座椅', '已加购');
    } else if (it.type === 'sight') {
      type = '游览';
      add('时间', `${E.fmtDate(it.date)} ${it.time || '时间待定'}${it.end ? ` – ${it.end}` : ''}`);
      add('地点', E.place(it.place).name);
      add('地址', E.place(it.place).address, true);
    } else if (it.type === 'transfer') {
      type = '接驳';
      add('时间', `${E.fmtDate(it.date)} ${it.time}`);
      add('路线', `${E.place(it.from).name} → ${E.place(it.to).name}`);
    }
    add('确认号', it.confirm, true);
    add('备注', it.note);
    add('来自', it.source);
    const hasPlace = e.places.some((pid) => E.place(pid).lat != null);
    return `<div class="detail"><button class="detail-back" data-act="detailBack">‹ 返回当天</button>
      <div class="dt-type">${h(type)}</div><div class="dt-title">${h(e.label)} ${h(e.title)}</div>${rows.join('')}
      <div class="dt-btns">${(E.isForeignItem(it) && it.original) || (v.syncedDocs && v.syncedDocs[it.id]) ? `<button class="btn" data-act="doc" data-eid="${h(e.id)}">查看原件</button>` : ''}
        ${hasPlace ? `<button class="btn" data-act="openMap" data-eid="${h(e.id)}">在地图中打开</button>` : ''}</div></div>`;
  }

  Plan.render = function (v, p) {
    const c = ctx(v, p);
    if (!c.days.length) {
      return `<div class="map-wrap"><div class="map-empty">${c.leader ? '还没有行程。<br>把 CODE 和领队密钥发给助手，上传机票、酒店或租车。' : '领队还在整理行程。'}</div></div>`;
    }
    const dot = (d) => c.guides.some((g) => g.date === d.date) || c.hints.some((x) => x.date === d.date && x.kind === 'gap');
    const chips = `<div class="chips" data-keep="chips">
      <button class="chip-day ${p.day === 'all' ? 'on' : ''}" data-act="day" data-day="all"><b>全程</b><span>${c.days.length} 天</span></button>
      ${c.days.map((d) => `<button class="chip-day ${p.day === d.date ? 'on' : ''}" data-act="day" data-day="${d.date}" style="--c:${d.color}">
        <b>D${d.idx} ${E.md(d.date)}</b><span>${h(d.title)}</span>${dot(d) ? '<i class="dot"></i>' : ''}</button>`).join('')}</div>`;
    const n = c.hints.length;
    const g = c.guides.find((x) => x.date >= c.today) || null;
    let sum = '';
    if (g && c.status === 'ongoing' && g.date === c.today) sum = '今天落地，入境指南已备好';
    else if (g) sum = `${E.md(g.date)} 有入境指南`;
    if (n) sum = sum ? `还可以补充 ${n} 件事 · ${sum}` : `还可以补充 ${n} 件事`;
    const summary = sum ? `<button class="summary" data-act="hints"><i class="dot"></i><span>${h(sum)}</span><em>›</em></button>` : '';
    const day = c.days.find((d) => d.date === p.day);
    if (c.days.every((d) => !d.entries.length)) {
      return `${chips}${summary}<div class="map-wrap"><div class="map-empty">${c.leader ? '还没有安排。<br>把 CODE 和领队密钥发给助手，上传机票、酒店或租车。' : '领队还在整理行程。'}</div></div>`;
    }
    const body = p.panel === 'high' && p.detail ? detail(v, p) : dayList(v, c, p);
    return `${chips}${summary}
      <div class="map-wrap"><div id="map-slot" class="map-slot"></div>
        <button class="map-fit" data-act="fit">回到全部</button>
        <div class="panel ${p.panel}" id="panel">
          <div class="panel-handle" data-act="handle"><i></i></div>
          <div class="panel-low">${h(lowLine(v, c, p, day))}</div>
          <div class="panel-body" data-keep="panel">${body}</div>
        </div></div>`;
  };

  function panelPad(root, p) {
    const wrap = root.querySelector('.map-wrap');
    const H = wrap ? wrap.clientHeight : 500;
    return p.panel === 'low' ? LOW : Math.round(H * 0.45);
  }

  function bindPanel(root, p) {
    const panel = root.querySelector('#panel');
    const handle = root.querySelector('.panel-handle');
    if (!panel || !handle) return;
    const wrap = root.querySelector('.map-wrap');
    let y0 = null;
    let h0 = 0;
    handle.addEventListener('pointerdown', (e) => {
      y0 = e.clientY;
      h0 = panel.offsetHeight;
      panel.style.transition = 'none';
      handle.setPointerCapture(e.pointerId);
    });
    handle.addEventListener('pointermove', (e) => {
      if (y0 == null) return;
      panel.style.height = `${Math.max(LOW, Math.min(wrap.clientHeight * 0.92, h0 - (e.clientY - y0)))}px`;
    });
    handle.addEventListener('pointerup', (e) => {
      if (y0 == null) return;
      const dy = e.clientY - y0;
      y0 = null;
      panel.style.transition = '';
      panel.style.height = '';
      if (Math.abs(dy) < 6) return;
      UI._suppress = Date.now();
      const H = wrap.clientHeight;
      const hNow = h0 - dy;
      const opts = [['low', LOW], ['mid', H * 0.45], ['high', H * 0.88]];
      opts.sort((a, b) => Math.abs(a[1] - hNow) - Math.abs(b[1] - hNow));
      let next = opts[0][0];
      if (next === 'high' && !p.detail) p.detail = p.sel || null;
      if (next === 'high' && !p.detail) next = 'mid';
      p.panel = next;
      UI.render();
    });
  }

  Plan.mount = function (root, v, p, fresh) {
    const slot = root.querySelector('#map-slot');
    if (!slot) return;
    App.Map.attach(slot);
    const days = E.days(v);
    const key = `${p.id}|${p.day}|${v.version}`;
    const fit = fresh || p.refit || p.fitKey !== key;
    p.fitKey = key;
    p.refit = false;
    App.Map.show({
      days, selected: p.day, selEntryId: p.sel, fit, bottomPad: panelPad(root, p),
      onSelect(eid, date) {
        if (p.day === 'all') p.day = date;
        p.sel = eid;
        p.detail = null;
        if (p.panel !== 'mid') p.panel = 'mid';
        p.scrollTo = eid;
        UI.render();
      },
      onBlank() {
        if (p.panel !== 'low') { p.panel = 'low'; UI.render(); }
      },
    });
    if (p.focus) { App.Map.focus(p.focus); p.focus = null; }
    bindPanel(root, p);
    const chip = root.querySelector('.chip-day.on');
    if (chip && (fresh || p.chipScroll)) { chip.scrollIntoView({ inline: 'center', block: 'nearest' }); p.chipScroll = false; }
    if (p.scrollTo) {
      const el = root.querySelector(`[data-eid="${CSS.escape(p.scrollTo)}"]`);
      if (el) el.scrollIntoView({ block: 'nearest' });
      p.scrollTo = null;
    }
    if (p.flash) {
      const el = root.querySelector(`[data-hid="${CSS.escape(p.flash)}"]`);
      if (el) el.scrollIntoView({ block: 'nearest' });
      setTimeout(() => { p.flash = null; }, 1500);
    }
  };

  Plan.actions = {
    day(a, ev, p) {
      p.day = a.dataset.day;
      p.sel = null;
      p.detail = null;
      p.chipScroll = true;
      if (p.panel === 'high') p.panel = 'mid';
      UI.render();
    },
    fit: () => App.Map.fitTo(),
    hints: (a, ev, p) => UI.go('hints', { id: p.id }),
    guide: (a, ev, p) => UI.go('guide', { id: p.id, gid: a.dataset.gid }),
    foldGuide(a, ev, p) {
      const k = `${S.k(p.id)}|${a.dataset.gid}`;
      S.state.guideOpen[k] = S.state.guideOpen[k] === false;
      UI.render();
    },
    dismiss(a, ev, p) {
      if (S.state.offline) return UI.toast('离线中，联网后再试');
      S.dismissHint(p.id, a.dataset.hid);
      UI.toast('已放下，可以在全部提示里恢复', { wide: true });
    },
    handle(a, ev, p) {
      p.panel = p.panel === 'low' ? 'mid' : 'low';
      if (p.panel === 'low') p.detail = null;
      UI.render();
    },
    entry(a, ev, p) {
      const eid = a.dataset.eid;
      if (p.sel === eid) { p.detail = eid; p.panel = 'high'; }
      else { p.sel = eid; p.focus = eid; }
      UI.render();
    },
    detail(a, ev, p) {
      ev.stopPropagation();
      p.sel = a.dataset.eid;
      p.detail = a.dataset.eid;
      p.panel = 'high';
      p.focus = a.dataset.eid;
      UI.render();
    },
    detailBack(a, ev, p) { p.detail = null; p.panel = 'mid'; UI.render(); },
    copyText: (a) => UI.copy(a.dataset.text),
    doc(a, ev, p) {
      const e = E.entries(S.view(p.id)).find((x) => x.id === a.dataset.eid);
      const file = e.item.original || '确认单';
      UI.modal({ title: file, body: `<div class="doc-mock"><b>${h(file)}</b><span>${h(e.title)}</span><span>确认号 ${h(e.item.confirm || '—')}</span><span>这是领队上传的原件，外文保持原样，不重新排成中文摘要。</span></div>`, cancelText: false, confirmText: '关闭' });
    },
    openMap(a, ev, p) {
      const e = E.entries(S.view(p.id)).find((x) => x.id === a.dataset.eid);
      const pl = E.place(e.places[e.places.length - 1]);
      UI.modal({ title: '微信内置地图', body: `<b>${h(pl.name)}</b><br>${h(pl.address || pl.addressEn || pl.city)}<br><small>原型：真机上会用微信内置地图打开这个点，可以再选择导航 App。</small>`, cancelText: false, confirmText: '知道了' });
    },
  };

  App.Plan = Plan;
})();
