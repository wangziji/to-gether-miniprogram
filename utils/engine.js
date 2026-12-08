const box = { data: null };
  const E = {};
  const WEEK = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
  const TRANSPORT = ['flight', 'train'];
  E.DAY_COLORS = ['#2F6FED', '#E07A1F', '#1F9D6B', '#8B5CF6', '#D6457A', '#0E9AA7', '#8C6D1F'];

  E.pad = (n) => String(n).padStart(2, '0');
  E.toDate = (s) => {
    const [y, m, d] = s.split('-').map(Number);
    return new Date(Date.UTC(y, m - 1, d));
  };
  E.fromDate = (dt) => `${dt.getUTCFullYear()}-${E.pad(dt.getUTCMonth() + 1)}-${E.pad(dt.getUTCDate())}`;
  E.addDays = (s, n) => {
    const d = E.toDate(s);
    d.setUTCDate(d.getUTCDate() + n);
    return E.fromDate(d);
  };
  E.addMonths = (s, n) => {
    const d = E.toDate(s);
    d.setUTCMonth(d.getUTCMonth() + n);
    return E.fromDate(d);
  };
  E.diffDays = (a, b) => Math.round((E.toDate(b) - E.toDate(a)) / 86400000);
  E.md = (s) => `${+s.slice(5, 7)}/${+s.slice(8, 10)}`;
  E.week = (s) => WEEK[E.toDate(s).getUTCDay()];
  E.fmtDate = (s) => `${E.md(s)} ${E.week(s)}`;
  E.fmtRange = (a, b) => {
    if (!a) return '日期待定';
    if (!b || a === b) return E.fmtDate(a);
    const cross = a.slice(0, 4) !== b.slice(0, 4);
    const f = (s) => (cross ? `${s.slice(0, 4)}/${E.md(s)}` : E.md(s));
    return `${f(a)} – ${f(b)}`;
  };

  E.place = (id) => box.data.places[id] || { name: id || '未知地点', city: '', country: '' };
  E.zone = (pid) => {
    const p = E.place(pid);
    return box.data.zones[p.tz || p.country] || box.data.zones.CN;
  };
  E.isTransport = (it) => TRANSPORT.includes(it.type);

  E.entries = (trip) => {
    const out = [];
    for (const it of trip.items) {
      if (E.isTransport(it)) {
        const from = E.place(it.from);
        const to = E.place(it.to);
        const same = it.arrDate === it.date;
        const fromName = from.short || from.name;
        const toName = to.short || to.name;
        const arrZone = E.zone(it.to);
        const zoneDiff = arrZone.id !== E.zone(it.from).id;
        out.push({
          id: `${it.id}:dep`, item: it, kind: 'depart', type: it.type, date: it.date, time: it.time,
          tzPlace: it.from, label: it.type === 'flight' ? '航班' : '火车',
          title: `${it.no} ${fromName} → ${toName}`,
          sub: same
            ? `${it.arrTime}${zoneDiff ? ' ' + arrZone.label : ''} 到达`
            : `次日 ${it.arrTime}${zoneDiff ? ' ' + arrZone.label : ''} 到达`,
          places: [it.from], arc: [it.from, it.to], endTime: same ? it.arrTime : null,
          arrPlace: it.to, sameDayArrival: same,
        });
        if (!same) {
          out.push({
            id: `${it.id}:arr`, item: it, kind: 'arrive', type: it.type, date: it.arrDate, time: it.arrTime,
            tzPlace: it.to, label: '到达', title: to.name, sub: `${it.no} 自${fromName}`, places: [it.to],
          });
        }
      } else if (it.type === 'hotel') {
        const p = E.place(it.place);
        const addr = p.address || p.addressEn || '';
        out.push({ id: `${it.id}:in`, item: it, kind: 'checkin', type: 'hotel', date: it.checkIn, time: it.inTime, tzPlace: it.place, label: '入住', title: p.name, sub: addr, places: [it.place] });
        for (let d = E.addDays(it.checkIn, 1); d < it.checkOut; d = E.addDays(d, 1)) {
          out.push({ id: `${it.id}:stay:${d}`, item: it, kind: 'stay', type: 'hotel', date: d, time: null, tzPlace: it.place, label: '住宿', title: p.name, sub: '', places: [it.place] });
        }
        out.push({ id: `${it.id}:out`, item: it, kind: 'checkout', type: 'hotel', date: it.checkOut, time: it.outTime, tzPlace: it.place, label: '退房', title: p.name, sub: '', places: [it.place] });
      } else if (it.type === 'car') {
        const pick = E.place(it.pick);
        const drop = E.place(it.drop);
        out.push({ id: `${it.id}:pick`, item: it, kind: 'pick', type: 'car', date: it.pickDate, time: it.pickTime, tzPlace: it.pick, label: '取车', title: it.model || '租车', sub: pick.name, places: [it.pick] });
        out.push({ id: `${it.id}:drop`, item: it, kind: 'drop', type: 'car', date: it.dropDate, time: it.dropTime, tzPlace: it.drop, label: '还车', title: it.model || '租车', sub: drop.name, places: [it.drop] });
      } else if (it.type === 'sight') {
        const p = E.place(it.place);
        out.push({ id: it.id, item: it, kind: 'sight', type: 'sight', date: it.date, time: it.time, endTime: it.end || null, tzPlace: it.place, label: '游览', title: p.name, sub: it.note || '', places: [it.place] });
      } else if (it.type === 'transfer') {
        out.push({ id: it.id, item: it, kind: 'transfer', type: 'transfer', date: it.date, time: it.time, tzPlace: it.from, label: '接驳', title: it.title, sub: `${E.place(it.from).short || E.place(it.from).name} → ${E.place(it.to).short || E.place(it.to).name}`, places: [it.from, it.to] });
      }
    }
    const key = (e) => e.time || (e.kind === 'stay' ? '99:99' : '98:00');
    out.sort((a, b) => (a.date === b.date ? key(a).localeCompare(key(b)) : a.date.localeCompare(b.date)));
    let prev = null;
    for (const e of out) {
      const z = E.zone(e.tzPlace);
      e.tzLabel = prev && prev !== z.id && e.kind !== 'stay' ? z.label : null;
      if (e.kind !== 'stay') prev = z.id;
    }
    return out;
  };

  E.range = (trip) => {
    const ents = E.entries(trip);
    let start = trip.start;
    let end = trip.end || trip.start;
    for (const e of ents) {
      if (!start || e.date < start) start = e.date;
      if (!end || e.date > end) end = e.date;
    }
    return start ? { start, end } : null;
  };

  E.dayTitle = (entries) => {
    const deps = entries.filter((e) => e.kind === 'depart');
    if (deps.length) {
      const f = E.place(deps[0].item.from).city;
      const t = E.place(deps[deps.length - 1].item.to).city;
      return f === t ? f : `${f} → ${t}`;
    }
    const cities = [];
    entries.forEach((e) => e.places.forEach((p) => {
      const c = E.place(p).city;
      if (c && !cities.includes(c)) cities.push(c);
    }));
    if (!cities.length) return '待安排';
    return cities.slice(0, 2).join(' · ') + (cities.length > 2 ? ' 等' : '');
  };

  E.days = (trip) => {
    const r = E.range(trip);
    if (!r) return [];
    const ents = E.entries(trip);
    const days = [];
    for (let d = r.start, i = 0; d <= r.end; d = E.addDays(d, 1), i++) {
      const list = ents.filter((e) => e.date === d);
      days.push({ date: d, idx: i + 1, color: E.DAY_COLORS[i % E.DAY_COLORS.length], title: E.dayTitle(list), entries: list });
    }
    return days;
  };

  E.status = (trip, today) => {
    const r = trip.start ? { start: trip.start, end: trip.end || trip.start } : E.range(trip);
    if (!r) return 'pending';
    if (today < r.start) return 'upcoming';
    if (today > r.end) return 'ended';
    return 'ongoing';
  };

  function transports(trip) {
    return trip.items.filter(E.isTransport).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  }

  E.returnLeg = (trip) => {
    const t = transports(trip);
    if (!t.length) return null;
    const originCity = E.place(t[0].from).city;
    const back = t.filter((x) => x !== t[0] && E.place(x.to).city === originCity);
    return back.length ? back[back.length - 1] : null;
  };

  E.hints = (trip) => {
    const H = [];
    const add = (rule, date, subj, text, kind, extra) => {
      const id = `${rule}|${date || 'trip'}|${subj}`;
      if (!H.some((h) => h.id === id)) H.push(Object.assign({ id, rule, date, text, kind }, extra || {}));
    };
    const r = E.range(trip);
    if (!r || !trip.items.length) return H;
    const ents = E.entries(trip);
    const byDate = {};
    ents.forEach((e) => (byDate[e.date] = byDate[e.date] || []).push(e));
    const hotels = trip.items.filter((i) => i.type === 'hotel');
    const cars = trip.items.filter((i) => i.type === 'car');
    const overnight = trip.items.filter((i) => E.isTransport(i) && i.arrDate > i.date);
    const tlist = transports(trip);
    const back = E.returnLeg(trip);
    const noHotel = trip.noHotelNights || [];
    const lodgingNote = '这一晚不住酒店的话，告诉助手一声，这条就会消失。';

    const firstNight = ents.length ? ents[0].date : r.start;
    const lastNight = E.addDays(back ? back.date : r.end, -1);
    const nightCity = {};
    for (let d = firstNight; d <= lastNight; d = E.addDays(d, 1)) {
      const h = hotels.find((x) => x.checkIn <= d && d < x.checkOut);
      if (h) { nightCity[d] = E.place(h.place).city; continue; }
      if (overnight.some((f) => f.date === d) || noHotel.includes(d)) continue;
      if (!(byDate[d] || []).length) add('GAP-06', d, 'night', `${E.md(d)} 还空着，这一晚的住宿也还没有`, 'gap', { leaderNote: lodgingNote, lodging: true });
      else add('GAP-02', d, 'night', `${E.md(d)} 这一晚还没有住宿`, 'gap', { leaderNote: lodgingNote, lodging: true });
    }

    Object.keys(byDate).forEach((d) => {
      const L = byDate[d].filter((e) => e.kind !== 'stay');
      L.forEach((e, i) => {
        const isArr = e.kind === 'arrive' || (e.kind === 'depart' && e.sameDayArrival);
        if (isArr) {
          const arrPlace = e.kind === 'arrive' ? e.places[0] : e.arrPlace;
          const next = L[i + 1];
          if (next && next.kind !== 'transfer' && !(next.kind === 'pick' && next.places[0] === arrPlace) && next.places[0] !== arrPlace) {
            const word = e.type === 'train' ? '到站后' : '落地后';
            add('GAP-03', d, e.id, `${word}还没有去${E.place(next.places[0]).name}的方式`, 'gap', { leaderNote: '告诉助手怎么去，例如打车或机场大巴。' });
          }
        }
        if (e.kind === 'depart') {
          const prev = L[i - 1];
          const from = e.item.from;
          if (prev && prev.kind !== 'transfer' && !(prev.kind === 'drop' && prev.places[0] === from) && prev.places[prev.places.length - 1] !== from) {
            add('GAP-04', d, e.id, `去${e.type === 'train' ? '车站' : '机场'}的接驳还没写`, 'gap', { leaderNote: '告诉助手怎么去，例如打车或酒店班车。' });
          }
        }
        const nx = L[i + 1];
        if (e.endTime && nx && nx.time && e.endTime > nx.time) {
          add('GAP-07', d, `${e.id}-${nx.id}`, `${e.title}和${nx.title}的时间叠在一起`, 'gap');
        }
      });
    });

    const nights = Object.keys(nightCity).sort();
    nights.forEach((d) => {
      const n = E.addDays(d, 1);
      const a = nightCity[d];
      const b = nightCity[n];
      if (!b || a === b) return;
      const moving = (byDate[n] || []).some((e) => ['depart', 'arrive', 'transfer'].includes(e.kind))
        || cars.some((c) => c.pickDate <= n && n <= c.dropDate);
      if (!moving) add('GAP-05', n, `${a}-${b}`, `${a} 到 ${b} 还没有城际交通`, 'gap');
    });

    if (tlist.length && !back) add('GAP-08', null, 'return', '还没有返程', 'gap', { leaderNote: '把返程机票或车票发给助手就能补上。' });

    const sc = new Set(trip.scenes || []);
    const endDate = back ? back.date : r.end;
    if (sc.has('出境')) {
      const tpls = E.guides(trip).map((g) => g.template).filter(Boolean);
      if (!trip.visaSeen) add('SCN-10', null, 'visa', '还没看到签证或入境许可', 'care');
      (trip.travelers || []).forEach((t) => {
        if (t.expiry && t.expiry < E.addMonths(endDate, 6)) add('SCN-11', null, t.id, `${t.cn}的护照有效期距返程不足 6 个月`, 'care');
      });
      if (!trip.simCard) add('SCN-13', null, 'sim', '当地上网还没写', 'care');
      if (cars.length) add('SCN-61', null, 'license', '出发前向租车方确认是否还要翻译件或国际驾照', 'care');
      void tpls;
    }
    if (sc.has('境内')) {
      (trip.travelers || []).filter((t) => t.idCard === false).forEach((t) => {
        add('SCN-21', r.start, t.id, `${t.cn}的身份证还没放进来`, 'care');
      });
    }
    if (sc.has('亲子')) {
      cars.filter((c) => !c.childSeat).forEach((c) => add('SCN-31', c.pickDate, c.id, '租车单里还没写儿童座椅', 'care'));
    }
    if (sc.has('长者')) {
      Object.keys(byDate).forEach((d) => {
        const timed = byDate[d].filter((e) => e.time && e.kind !== 'stay');
        if (timed.length && timed[0].time < '07:00') add('SCN-40', d, 'early', '这一天出发很早', 'care');
        if (byDate[d].filter((e) => e.kind === 'sight').length >= 4) add('SCN-42', d, 'stops', '这一天的站点偏多', 'care');
      });
      overnight.forEach((f) => {
        const am = (byDate[f.arrDate] || []).some((e) => e.kind === 'sight' && e.time && e.time < '12:00' && e.time > f.arrTime);
        if (am) add('SCN-41', f.arrDate, f.id, '过了一夜的航班，上午还有安排', 'care');
      });
      hotels.filter((h) => h.elevator == null).forEach((h) => add('SCN-44', h.checkIn, h.id, `${E.place(h.place).name}的确认单里没写电梯`, 'care'));
      const cities = new Set(hotels.map((h) => E.place(h.place).city));
      if (cars.length && cities.size > 1) add('SCN-43', null, 'drive', '长途驾驶可以轮换', 'care');
    }
    if (sc.has('度假')) {
      hotels.filter((h) => !h.meals).forEach((h) => add('SCN-51', h.checkIn, h.id, `${E.place(h.place).name}没写含餐，用餐可以提前看看`, 'care'));
    }
    if (sc.has('自驾')) {
      cars.filter((c) => !c.drop || !c.dropTime).forEach((c) => add('SCN-60', c.pickDate, c.id, '还车的地点和时间还没写', 'care'));
    }

    const lodgingFirst = sc.has('度假');
    const rank = (h) => (h.kind === 'gap' ? (lodgingFirst && h.lodging ? 0 : 1) : 2);
    H.sort((a, b) => (a.date || '') === (b.date || '') ? rank(a) - rank(b) : (a.date || '').localeCompare(b.date || ''));
    return H;
  };

  E.guides = (trip) => {
    const out = [];
    trip.items.filter(E.isTransport).forEach((f) => {
      const fc = E.place(f.from).country;
      const tc = E.place(f.to).country;
      if (tc !== fc && tc !== box.data.home) {
        out.push({ id: `entry|${tc}|${f.arrDate}`, country: tc, countryName: box.data.countries[tc] || tc, date: f.arrDate, flight: f, template: box.data.templates[tc] || null });
      }
    });
    return out;
  };

  E.formLang = (country) => (box.data.formLang || {})[country] || 'en';

  E.fieldNames = (key, country) => {
    const L = (box.data.fieldLabels || {})[key] || { zh: key, en: key };
    const lang = E.formLang(country);
    const local = lang === 'en' ? null : L[lang] || null;
    return { zh: L.zh, en: L.en, local, copyName: local || L.en, localMissing: lang !== 'en' && !L[lang] };
  };

  E.isForeignItem = (it) => {
    const abroad = (id) => id && E.place(id).country && E.place(id).country !== 'CN';
    if (E.isTransport(it) || it.type === 'transfer') return abroad(it.from) || abroad(it.to);
    if (it.type === 'hotel' || it.type === 'sight') return abroad(it.place);
    if (it.type === 'car') return abroad(it.pick) || abroad(it.drop);
    return false;
  };

  E.canSeeFull = (trip, uid, travelerId) => {
    if (trip.leader === uid) return true;
    const m = trip.members.find((x) => x.uid === uid);
    return !!(m && m.traveler === travelerId);
  };

  E.mask = (v) => {
    if (!v) return v;
    if (/^\d{4}-\d{2}-\d{2}$/.test(v)) return `${v.slice(0, 2)}**-**-**`;
    if (v.length <= 4) return '****';
    return v.slice(0, 2) + '*'.repeat(v.length - 4) + v.slice(-2);
  };

  E.guideFields = (trip, g, t) => {
    const f = g.flight;
    const tpl = g.template;
    const leave = trip.items
      .filter((i) => E.isTransport(i) && E.place(i.from).country === g.country && E.place(i.to).country !== g.country && i.date >= g.date)
      .sort((a, b) => a.date.localeCompare(b.date))[0];
    const hotel = trip.items
      .filter((i) => i.type === 'hotel' && E.place(i.place).country === g.country && i.checkIn >= g.date)
      .sort((a, b) => a.checkIn.localeCompare(b.checkIn))[0];
    const del = t.deleted;
    const fromPass = del ? '证件信息已被本人删除' : '来自护照';
    const fromP = (v) => (del ? null : v);
    let addr;
    if (!hotel) addr = { value: null, missing: '还没有', source: '还没有到达后的酒店' };
    else {
      const p = E.place(hotel.place);
      const needEn = !tpl || tpl.english;
      const en = hotel.addressEn || p.addressEn;
      if (needEn && en) addr = { value: `${p.nameEn}, ${en}`, source: '来自酒店确认单' };
      else if (needEn) addr = { value: null, missing: '还缺英文地址', source: `${p.name}的确认单里只有中文地址` };
      else addr = { value: `${p.name}，${p.address}`, source: '来自酒店确认单' };
    }
    const sexEn = { 男: 'Male', 女: 'Female' }[t.sex];
    const sexJa = { 男: '男性', 女: '女性' }[t.sex];
    const lang = E.formLang(g.country);
    const all = [
      { key: 'name', value: fromP(t.name), source: fromPass },
      { key: 'nat', value: fromP(t.nationality), formValue: lang === 'ja' ? '中国' : 'Chinese', source: fromPass },
      { key: 'passport', value: fromP(t.passport), source: t.passport || del ? fromPass : '护照上这一栏没读清', sensitive: true },
      { key: 'birth', value: fromP(t.birth), source: fromPass, sensitive: true },
      { key: 'sex', value: fromP(t.sex), formValue: lang === 'ja' ? sexJa : sexEn, source: fromPass },
      { key: 'expiry', value: fromP(t.expiry), source: t.expiry || del ? fromPass : '护照上这一栏没读清', sensitive: true },
      { key: 'flight', value: f.no, source: '来自机票行程单' },
      { key: 'from', value: E.place(f.from).name, source: '来自航班' },
      { key: 'to', value: E.place(f.to).name, source: '来自航班' },
      { key: 'arr', value: f.arrDate, source: '来自航班' },
      { key: 'stay', value: leave ? `${E.diffDays(g.date, leave.date) + 1} 天` : null, formValue: leave ? (E.formLang(g.country) === 'ja' ? `${E.diffDays(g.date, leave.date) + 1}日間` : `${E.diffDays(g.date, leave.date) + 1} days`) : null, source: leave ? '按去程和返程航班计算' : '还没有离开这个国家的航班' },
      Object.assign({ key: 'addr' }, addr),
    ];
    const keep = tpl ? null : ['name', 'nat', 'passport', 'expiry', 'flight', 'arr', 'addr'];
    return all.filter((x) => !keep || keep.includes(x.key)).map((x) => Object.assign({ missing: '还没有' }, E.fieldNames(x.key, g.country), x, x.value ? {} : { missing: x.missing || '还没有' }));
  };

  E.guideFiles = (trip, g, t) => {
    const hotel = trip.items
      .filter((i) => i.type === 'hotel' && E.place(i.place).country === g.country && i.checkIn >= g.date)
      .sort((a, b) => a.checkIn.localeCompare(b.checkIn))[0];
    return [
      { key: 'pass', name: '护照原件', file: t && t.original, sensitive: true },
      { key: 'flight', name: '机票原件', file: g.flight.original },
      { key: 'hotel', name: '酒店确认单', file: hotel && hotel.original },
    ];
  };

  E.guideMissing = (trip, g, t) => {
    if (g.template && g.template.method === 'none') return 0;
    return E.guideFields(trip, g, t).filter((x) => !x.value).length;
  };


function bind(data) { box.data = data; }
module.exports = Object.assign(E, { bind });
