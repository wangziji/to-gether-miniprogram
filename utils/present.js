const S = require('./store')
const E = require('./engine')

function gcj(lat, lng) {
  const PI = Math.PI
  const a = 6378245
  const ee = 0.006693421622965943
  const tLat = (x, y) => {
    let r = -100 + 2 * x + 3 * y + 0.2 * y * y + 0.1 * x * y + 0.2 * Math.sqrt(Math.abs(x))
    r += ((20 * Math.sin(6 * x * PI) + 20 * Math.sin(2 * x * PI)) * 2) / 3
    r += ((20 * Math.sin(y * PI) + 40 * Math.sin((y / 3) * PI)) * 2) / 3
    r += ((160 * Math.sin((y / 12) * PI) + 320 * Math.sin((y * PI) / 30)) * 2) / 3
    return r
  }
  const tLng = (x, y) => {
    let r = 300 + x + 2 * y + 0.1 * x * x + 0.1 * x * y + 0.1 * Math.sqrt(Math.abs(x))
    r += ((20 * Math.sin(6 * x * PI) + 20 * Math.sin(2 * x * PI)) * 2) / 3
    r += ((20 * Math.sin(x * PI) + 40 * Math.sin((x / 3) * PI)) * 2) / 3
    r += ((150 * Math.sin((x / 12) * PI) + 300 * Math.sin((x / 30) * PI)) * 2) / 3
    return r
  }
  let dLat = tLat(lng - 105, lat - 35)
  let dLng = tLng(lng - 105, lat - 35)
  const rad = (lat / 180) * PI
  let magic = Math.sin(rad)
  magic = 1 - ee * magic * magic
  const sq = Math.sqrt(magic)
  dLat = (dLat * 180) / (((a * (1 - ee)) / (magic * sq)) * PI)
  dLng = (dLng * 180) / ((a / sq) * Math.cos(rad) * PI)
  return { latitude: lat + dLat, longitude: lng + dLng }
}

function coord(pid) {
  const p = E.place(pid)
  if (p.lat == null) return null
  if (p.country === 'CN') return gcj(p.lat, p.lng)
  return { latitude: p.lat, longitude: p.lng }
}

function arc(a, b) {
  const pts = []
  const dx = b.longitude - a.longitude
  const dy = b.latitude - a.latitude
  const k = 0.22
  const c = { latitude: (a.latitude + b.latitude) / 2 + dx * k, longitude: (a.longitude + b.longitude) / 2 - dy * k }
  for (let i = 0; i <= 24; i++) {
    const t = i / 24
    pts.push({
      latitude: (1 - t) * (1 - t) * a.latitude + 2 * (1 - t) * t * c.latitude + t * t * b.latitude,
      longitude: (1 - t) * (1 - t) * a.longitude + 2 * (1 - t) * t * c.longitude + t * t * b.longitude,
    })
  }
  return pts
}

function subline(t) {
  const today = S.today()
  const st = E.status(t, today)
  const r = E.range(t)
  if (st === 'ongoing') {
    const d = E.days(t).find((x) => x.date === today)
    return d ? `今天 D${d.idx} · ${d.title}` : `进行中 · ${E.fmtRange(r.start, r.end)}`
  }
  if (st === 'upcoming') return `还有 ${E.diffDays(today, r.start)} 天 · ${E.fmtRange(r.start, r.end)}`
  if (st === 'ended') return E.fmtRange(r.start, r.end)
  return ''
}

function home() {
  const today = S.today()
  const g = { ongoing: [], upcoming: [], pending: [], ended: [] }
  S.myTrips().forEach((t) => g[t.deleted ? 'pending' : E.status(t, today)].push(t))
  g.upcoming.sort((a, b) => E.range(a).start.localeCompare(E.range(b).start))
  const mapRow = (t) => ({
    id: t.id,
    alias: t.alias,
    sub: t.deleted ? '已被领队删除' : subline(t),
    leader: S.isLeader(t),
    count: `${t.members.length} 人`,
    update: !t.deleted && t.version > (S.state.seen[S.k(t.id)] || 0),
    gone: !!t.deleted,
  })
  const names = [['ongoing', '进行中'], ['upcoming', '即将出发'], ['pending', '日期待定'], ['ended', '已结束']]
  const sections = names
    .filter(([k]) => g[k].length)
    .map(([k, title]) => ({ title: k === 'ended' ? `${title}（${g[k].length}）` : title, ended: k === 'ended', trips: g[k].map(mapRow) }))
  const me = S.me()
  return {
    sections,
    empty: S.myTrips().length === 0,
    meLetter: S.name(null, S.state.me).slice(0, 1),
    meColor: me.color,
  }
}

function destOf(e) {
  let pid = e.places[0]
  if (e.kind === 'depart' && e.arc) pid = e.arc[1]
  else if (e.kind === 'transfer') pid = e.places[1]
  const p = E.place(pid)
  const c = coord(pid)
  if (!c) return null
  return { latitude: c.latitude, longitude: c.longitude, name: p.name }
}

function mapOf(days, day) {
  const show = day === 'all' ? days : days.filter((d) => d.date === day)
  const markers = []
  const polyline = []
  const includePoints = []
  const markerOf = {}
  let n = 1
  show.forEach((d) => {
    let seq = 0
    let prev = null
    const seen = {}
    d.entries.forEach((e) => {
      if (day === 'all' && e.kind === 'stay') return
      if (e.kind === 'transfer') {
        const a = coord(e.places[0])
        const b = coord(e.places[1])
        if (a && b) {
          polyline.push({ points: [a, b], color: d.color, width: 3, dottedLine: true })
          includePoints.push(a, b)
          prev = b
        }
        return
      }
      const p = coord(e.places[0])
      if (!p) return
      if (prev) polyline.push({ points: [prev, p], color: d.color, width: 4, dottedLine: false })
      if (e.arc) {
        const b = coord(e.arc[1])
        if (b) {
          polyline.push({ points: arc(p, b), color: d.color, width: 3, dottedLine: true })
          includePoints.push(b)
          prev = b
        }
      } else prev = p
      includePoints.push(p)
      const key = `${d.date}|${e.places[0]}`
      if (seen[key]) {
        markerOf[e.id] = seen[key]
        return
      }
      seq += 1
      const id = n++
      seen[key] = id
      markerOf[e.id] = id
      markers.push({
        id,
        entryId: e.id,
        latitude: p.latitude,
        longitude: p.longitude,
        width: 28,
        height: 28,
        iconPath: '/images/dot.png',
        label: { content: String(seq), color: '#ffffff', fontSize: 12, anchorX: -4, anchorY: -2 },
        callout: { content: e.title, display: 'BYCLICK', padding: 8, borderRadius: 8, fontSize: 12 },
      })
    })
  })
  const center = includePoints[0] || { latitude: 31.2, longitude: 121.5 }
  return { markers, polyline, includePoints, latitude: center.latitude, longitude: center.longitude, markerOf }
}

function trip(id, ui) {
  const live = S.trip(id)
  if (!live) return { missing: '没有这个行程。' }
  if (live.deleted) return { missing: '这个行程已被领队删除。' }
  if (!S.isMember(live)) return { missing: '你已经不在这个行程里了。' }
  const v = S.view(id) || live
  const days = E.days(v)
  const today = S.today()
  const status = E.status(v, today)
  let day = ui.day
  if (day === undefined) day = status === 'ongoing' && days.some((d) => d.date === today) ? today : 'all'
  if (day !== 'all' && !days.some((d) => d.date === day)) day = 'all'
  const hints = E.hints(v).filter((h) => !S.isDismissed(id, h.id))
  const guides = E.guides(v)
  const snap = S.snap(id)
  let bar = ''
  let barKind = ''
  if (S.state.offline && snap) {
    bar = `离线 · 显示 ${snap.at} 的版本`
    barKind = 'offline'
  } else if (S.hasUpdate(id)) {
    bar = '行程有更新 · 点此刷新'
    barKind = 'update'
  }
  const chips = [{ date: 'all', top: '全程', sub: `${days.length} 天`, on: day === 'all', dot: false, color: '#111' }].concat(
    days.map((d) => ({
      date: d.date,
      top: `D${d.idx} ${E.md(d.date)}`,
      sub: d.title,
      on: day === d.date,
      dot: guides.some((g) => g.date === d.date) || hints.some((h) => h.date === d.date && h.kind === 'gap'),
      color: d.color,
    })),
  )
  const gsoon = guides.find((x) => x.date >= today)
  let summary = ''
  if (gsoon && status === 'ongoing' && gsoon.date === today) summary = '今天落地，入境指南已备好'
  else if (gsoon) summary = `${E.md(gsoon.date)} 有入境指南`
  if (hints.length) summary = summary ? `还可以补充 ${hints.length} 件事 · ${summary}` : `还可以补充 ${hints.length} 件事`
  const leader = S.isLeader(live)
  const rows = []
  if (!days.length) {
    rows.push({ type: 'empty', text: leader ? '还没有行程。把 CODE 和领队密钥发给助手，上传机票、酒店或租车。' : '领队还在整理行程。' })
  } else if (day === 'all') {
    hints.filter((h) => !h.date).forEach((h) => rows.push(hintRow(h, leader)))
    days.forEach((d) => rows.push({ type: 'day', date: d.date, color: d.color, title: `D${d.idx} ${E.fmtDate(d.date)}`, sub: d.title, n: d.entries.length ? `${d.entries.length} 项` : '待安排' }))
  } else {
    const cur = days.find((d) => d.date === day)
    guides.filter((g) => g.date === day).forEach((g) => {
      const ts = v.travelers
      let line = '还没有出行人的护照'
      if (g.template && g.template.method === 'none') line = '按目前的模板，落地不需要另填入境卡'
      else if (ts.length === 1) {
        const m = E.guideMissing(v, g, ts[0])
        line = `${ts[0].cn} · ${m ? `还缺 ${m} 栏` : '已填齐'}`
      } else if (ts.length) {
        const k = ts.filter((t) => E.guideMissing(v, g, t) > 0).length
        line = `${ts.length} 位出行人 · ${k ? `${k} 人还缺信息` : '已填齐'}`
      }
      rows.push({ type: 'guide', gid: g.id, title: `${g.template ? '入境填写指南' : '入境资料卡'} · ${g.countryName}`, line })
    })
    hints.filter((h) => h.date === day).forEach((h) => rows.push(hintRow(h, leader)))
    if (!cur.entries.length) rows.push({ type: 'empty', text: leader ? '这一天还没有安排。把材料发给助手即可补上。' : '领队还在整理这一天。' })
    cur.entries.forEach((e) => {
      const has = e.places.some((pid) => E.place(pid).lat != null)
      rows.push({
        type: 'entry',
        eid: e.id,
        time: e.time || (e.kind === 'stay' ? '' : '时间待定'),
        tz: e.tzLabel || '',
        label: e.label,
        title: e.title,
        sub: e.kind === 'stay' ? '' : e.sub,
        noPlace: !has,
        color: cur.color,
        nav: destOf(e),
      })
    })
  }
  const ms = live.members.slice().sort((a, b) => (a.uid === live.leader ? -1 : b.uid === live.leader ? 1 : 0))
  const map = days.length ? mapOf(days, day) : null
  return {
    missing: '',
    alias: v.alias,
    range: E.range(v) ? E.fmtRange(E.range(v).start, E.range(v).end) : '日期待定',
    avatars: ms.slice(0, 3).map((m) => ({ letter: S.name(live, m.uid).slice(0, 1), color: S.user(m.uid).color })),
    more: ms.length > 3 ? `+${ms.length - 3}` : '',
    leader,
    bar, barKind, chips, summary, rows, day,
    hasMap: !!(map && map.includePoints.length),
    markers: map ? map.markers : [],
    polyline: map ? map.polyline : [],
    includePoints: map ? map.includePoints : [],
    latitude: map ? map.latitude : 31.2,
    longitude: map ? map.longitude : 121.5,
    markerOf: map ? map.markerOf : {},
  }
}

function hintRow(h, leader) {
  return { type: 'hint', hid: h.id, kind: h.kind, text: h.text, date: h.date || '', note: leader && h.leaderNote ? h.leaderNote : '' }
}

function detail(id, eid) {
  const v = S.view(id)
  const e = E.entries(v).find((x) => x.id === eid)
  if (!e) return null
  const it = e.item
  const rows = []
  const add = (k, val, copy) => val && rows.push({ k, val, copy: !!copy })
  let type = e.label
  if (E.isTransport(it)) {
    type = `${it.type === 'flight' ? '航班' : '火车'} · ${it.no}`
    add('出发', `${E.fmtDate(it.date)} ${it.time} ${E.place(it.from).name}`)
    add('到达', `${it.arrDate !== it.date ? '次日 ' : ''}${it.arrTime} ${E.place(it.to).name}`)
  } else if (it.type === 'hotel') {
    const pl = E.place(it.place)
    type = '酒店'
    add('入住', `${E.fmtDate(it.checkIn)} ${it.inTime}`)
    add('退房', `${E.fmtDate(it.checkOut)} ${it.outTime}`)
    add('地址', pl.address || pl.addressEn, true)
    if ((it.addressEn || pl.addressEn) && pl.address) add('英文地址', it.addressEn || pl.addressEn, true)
  } else if (it.type === 'car') {
    type = '租车'
    add('取车', `${E.fmtDate(it.pickDate)} ${it.pickTime} ${E.place(it.pick).name}`)
    add('还车', `${E.fmtDate(it.dropDate)} ${it.dropTime} ${E.place(it.drop).name}`)
    add('车型', it.model)
  } else if (it.type === 'sight') {
    type = '游览'
    add('时间', `${E.fmtDate(it.date)} ${it.time || '时间待定'}`)
    add('地点', E.place(it.place).name)
  } else if (it.type === 'transfer') {
    type = '接驳'
    add('路线', `${E.place(it.from).name} → ${E.place(it.to).name}`)
  }
  add('确认号', it.confirm, true)
  add('备注', it.note)
  add('来自', it.source)
  const showOriginal = (!!it.original && E.isForeignItem(it)) || !!(v.syncedDocs && v.syncedDocs[it.id])
  return {
    type,
    title: `${e.label} ${e.title}`,
    rows,
    showOriginal,
    file: it.original || '确认单',
    hasPlace: e.places.some((pid) => E.place(pid).lat != null),
    nav: destOf(e),
  }
}

function checklist(id) {
  const live = S.trip(id)
  const src = S.state.offline ? S.view(id) : live
  const n = src.members.length
  const leader = S.isLeader(live)
  const groups = ['证件', '预订', '物品'].map((name) => ({
    name,
    items: src.checklist.filter((c) => c.group === name).map((c) => {
      const who = src.checks[c.id] || []
      return {
        id: c.id,
        name: c.name,
        note: c.note || '',
        by: c.by === 'agent' ? '' : `${S.name(src, c.by)} 添加`,
        suggest: c.by === 'agent',
        on: who.includes(S.state.me),
        count: `${n} 人里 ${who.length} 人已准备`,
        canDel: leader || c.by === S.state.me,
        people: src.members.map((m) => ({ name: S.name(src, m.uid), on: who.includes(m.uid) })),
      }
    }),
  })).filter((g) => g.items.length)
  return { groups, empty: !src.checklist.length, leader, offline: S.state.offline }
}

function guide(id, gid, pid) {
  const v = S.view(id)
  const live = S.trip(id)
  const g = E.guides(v).find((x) => x.id === gid)
  if (!g) return { missing: '这份指南已经不在行程里了。' }
  const tpl = g.template
  const head = `${g.countryName} · ${E.md(g.date)} ${E.place(g.flight.to).city}落地 · ${g.flight.no}`
  if (tpl && tpl.method === 'none') {
    const mt = S.state.db.methodText[tpl.method]
    return { missing: '', none: true, head, noneText: mt.zh, title: '入境填写指南' }
  }
  const ts = v.travelers
  if (!ts.length) return { missing: '', empty: true, head, title: g.template ? '入境填写指南' : '入境资料卡', leader: S.isLeader(live) }
  const mine = S.myTraveler(live)
  if (!pid || !ts.some((t) => t.id === pid)) pid = mine && ts.some((t) => t.id === mine.id) ? mine.id : ts[0].id
  const t = ts.find((x) => x.id === pid)
  const can = E.canSeeFull(live, S.state.me, t.id)
  const leader = S.isLeader(live)
  const fields = E.guideFields(v, g, t).map((f) => ({
    key: f.key,
    zh: f.zh,
    en: f.en,
    local: f.local || '',
    localMissing: !!f.localMissing,
    value: !f.value ? '' : f.sensitive && !can ? E.mask(f.value) : f.value,
    miss: !f.value ? f.missing : '',
    masked: !!(f.value && f.sensitive && !can),
    copy: f.value && (!f.sensitive || can) ? f.value : '',
    form: f.formValue && f.formValue !== f.value ? `表格上写 ${f.formValue}` : '',
    source: f.source,
    fix: !f.value && leader && ['name', 'nat', 'passport', 'birth', 'sex', 'expiry'].includes(f.key) && !t.deleted,
  }))
  const files = E.guideFiles(v, g, t).map((file) => ({
    name: file.name,
    file: file.file || '',
    sensitive: !!file.sensitive,
    pid: t.id,
    locked: !!(file.sensitive && file.file && !can),
  }))
  const mt = tpl && S.state.db.methodText[tpl.method]
  const doneBy = S.guideDoneBy(v, g.id, t.id)
  return {
    missing: '',
    empty: false,
    none: false,
    title: tpl ? '入境填写指南' : '入境资料卡',
    head,
    methodZh: mt ? mt.zh : '',
    methodEn: mt ? mt.en : '',
    noTemplate: !tpl,
    reviewed: tpl ? `模板复核于 ${tpl.reviewed}` : '',
    url: tpl ? tpl.url : '',
    tabs: ts.map((x) => ({ id: x.id, name: x.cn + (S.guideDoneBy(v, g.id, x.id) ? ' ✓' : ''), on: x.id === t.id })),
    pid: t.id,
    fields,
    files,
    canMark: leader || (mine && mine.id === t.id),
    done: !!doneBy,
    doneText: doneBy ? `已填过 · ${S.name(live, doneBy)} 标记` : '已填过',
  }
}

function hints(id) {
  const v = S.view(id)
  const live = S.trip(id)
  const leader = S.isLeader(live)
  const all = E.hints(v)
  const guides = E.guides(v)
  const days = E.days(v)
  const active = all.filter((x) => !S.isDismissed(id, x.id))
  const gone = all.filter((x) => S.isDismissed(id, x.id))
  const groups = []
  const tripLevel = active.filter((x) => !x.date)
  if (tripLevel.length) groups.push({ title: '整个行程', rows: tripLevel.map((h) => hintRow(h, leader)), guides: [] })
  const dates = Array.from(new Set(guides.map((g) => g.date).concat(active.filter((x) => x.date).map((x) => x.date)))).sort()
  dates.forEach((d) => {
    const day = days.find((x) => x.date === d)
    groups.push({
      title: `${E.fmtDate(d)}${day ? ` · ${day.title}` : ''}`,
      guides: guides.filter((g) => g.date === d).map((g) => ({ gid: g.id, title: `${g.template ? '入境填写指南' : '入境资料卡'} · ${g.countryName}` })),
      rows: active.filter((x) => x.date === d).map((h) => hintRow(h, leader)),
    })
  })
  return { groups, empty: !groups.length, gone: gone.map((h) => ({ hid: h.id, text: `${h.date ? `${E.md(h.date)} · ` : ''}${h.text}` })) }
}

function members(id) {
  const t = S.trip(id)
  const ms = t.members.slice().sort((a, b) => (a.uid === t.leader ? -1 : b.uid === t.leader ? 1 : 0))
  return {
    code: t.code,
    leader: S.isLeader(t),
    rows: ms.map((m) => {
      const trav = m.traveler && t.travelers.find((x) => x.id === m.traveler)
      return {
        uid: m.uid,
        letter: S.name(t, m.uid).slice(0, 1),
        color: S.user(m.uid).color,
        name: S.name(t, m.uid) + (m.uid === S.state.me ? '（我）' : ''),
        isLeader: m.uid === t.leader,
        trav: trav ? `出行人：${trav.cn}` : '',
        canRemove: S.isLeader(t) && m.uid !== t.leader,
      }
    }),
  }
}

module.exports = { home, trip, detail, checklist, guide, hints, members, E, S }
