const MOCK = require('./data');
const E = require('./engine');

  const ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
  const ITIN = ['alias', 'start', 'end', 'items', 'travelers', 'noHotelNights', 'scenes', 'visaSeen', 'simCard', 'syncedDocs', 'version'];
  const clone = (x) => JSON.parse(JSON.stringify(x));
  const listeners = [];

  const S = {};
  S.clone = clone;

  S.reset = function () {
    S.state = {
      db: clone(MOCK),
      me: 'u1',
      nowId: 'before',
      offline: false,
      failNext: false,
      seen: {},
      snap: {},
      dismissed: {},
      seg: {},
      guideOpen: {},
      privacy: {},
      ackDeleted: {},
    };
    E.bind(S.state.db);
    S.state.db.trips.forEach((t) => t.members.forEach((m) => {
      S.state.seen[`${m.uid}|${t.id}`] = t.version;
    }));
  };

  S.on = (fn) => listeners.push(fn);
  S.emit = () => listeners.forEach((fn) => fn());

  S.k = (tid, uid) => `${uid || S.state.me}|${tid}`;
  S.now = () => S.state.db.nowOptions.find((o) => o.id === S.state.nowId);
  S.today = () => S.now().date;
  S.user = (uid) => S.state.db.users[uid];
  S.me = () => S.user(S.state.me);

  S.net = function () {
    if (S.state.offline) return 'offline';
    if (S.state.failNext) {
      S.state.failNext = false;
      return 'fail';
    }
    return 'ok';
  };

  S.trip = (tid) => S.state.db.trips.find((t) => t.id === tid);
  S.member = (trip, uid) => trip.members.find((m) => m.uid === (uid || S.state.me));
  S.isMember = (trip, uid) => !!S.member(trip, uid);
  S.isLeader = (trip, uid) => trip.leader === (uid || S.state.me);
  S.name = (trip, uid) => {
    const u = S.user(uid);
    if (u && u.nickname) return u.nickname;
    const idx = trip ? trip.members.findIndex((m) => m.uid === uid) : -1;
    return `旅伴 ${idx >= 0 ? idx + 1 : ''}`.trim();
  };
  S.myTraveler = (trip) => {
    const m = S.member(trip);
    return m && m.traveler ? trip.travelers.find((t) => t.id === m.traveler) : null;
  };

  S.myTrips = () => S.state.db.trips.filter((t) => S.isMember(t) && !(t.deleted && S.state.ackDeleted[S.k(t.id)]));

  S.normalizeCode = (raw) => (raw || '').replace(/[\s-]/g, '').toUpperCase();
  S.tripByCode = function (raw) {
    const code = S.normalizeCode(raw);
    const trip = S.state.db.trips.find((t) => t.code === code);
    if (trip && trip.deleted) return { error: 'deleted' };
    if (trip) {
      if (!S.isMember(trip) && trip.members.length >= trip.maxMembers) return { error: 'full', trip };
      return { trip };
    }
    const bad = S.state.db.invalidCodes[code];
    return { error: bad || 'notfound' };
  };

  function rand(n) {
    let s = '';
    for (let i = 0; i < n; i++) s += ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
    return s;
  }
  function newCode() {
    let c;
    do c = rand(6); while (S.state.db.trips.some((t) => t.code === c) || S.state.db.invalidCodes[c]);
    return c;
  }
  const newKey = () => `${rand(4)}-${rand(4)}-${rand(4)}`;

  S.createTrip = function ({ alias, start, end }) {
    const trip = {
      id: `t${Date.now()}`, alias, code: newCode(), key: newKey(), leader: S.state.me,
      start: start || null, end: end || start || null, version: 1, maxMembers: 50,
      scenes: [], noHotelNights: [], members: [{ uid: S.state.me }],
      travelers: [], items: [], checklist: [], checks: {}, guideDone: {}, syncedDocs: {},
      createdAt: Date.now(),
    };
    S.state.db.trips.unshift(trip);
    S.state.seen[S.k(trip.id)] = 1;
    S.state.lastTouched = trip.id;
    S.emit();
    return trip;
  };

  S.joinTrip = function (trip) {
    if (!S.isMember(trip)) trip.members.push({ uid: S.state.me });
    S.state.seen[S.k(trip.id)] = trip.version;
    S.state.lastTouched = trip.id;
    S.emit();
  };

  S.setNickname = function (name, color) {
    const u = S.me();
    u.nickname = name;
    if (color) u.color = color;
    S.emit();
  };

  S.loadTrip = function (tid) {
    const trip = S.trip(tid);
    const k = S.k(tid);
    const r = S.net();
    if (r === 'ok') {
      const n = S.now();
      S.state.snap[k] = { version: trip.version, trip: clone(trip), at: `${E.md(n.date)} ${n.time}` };
      S.state.seen[k] = trip.version;
      return 'ok';
    }
    return S.state.snap[k] ? 'cache' : r === 'offline' ? 'nocache' : 'fail';
  };
  S.snap = (tid) => S.state.snap[S.k(tid)];
  S.hasUpdate = (tid) => {
    const s = S.snap(tid);
    const t = S.trip(tid);
    return !!(s && t && t.version > s.version);
  };
  S.view = function (tid) {
    const live = S.trip(tid);
    const s = S.snap(tid);
    if (!s) return live;
    if (S.state.offline) return s.trip;
    const v = Object.assign({}, live);
    ITIN.forEach((f) => (v[f] = s.trip[f]));
    return v;
  };

  S.toggleCheck = function (trip, itemId) {
    const arr = (trip.checks[itemId] = trip.checks[itemId] || []);
    const i = arr.indexOf(S.state.me);
    if (i >= 0) arr.splice(i, 1);
    else arr.push(S.state.me);
  };
  S.isChecked = (trip, itemId) => (trip.checks[itemId] || []).includes(S.state.me);

  S.addChecklistItem = function (trip, { name, note, group }) {
    trip.checklist.push({ id: `k${Date.now()}`, name, note: note || '', group, by: S.state.me });
    S.emit();
  };
  S.deleteChecklistItem = function (trip, itemId) {
    trip.checklist = trip.checklist.filter((x) => x.id !== itemId);
    delete trip.checks[itemId];
    S.emit();
  };

  S.dismissed = (tid) => (S.state.dismissed[S.k(tid)] = S.state.dismissed[S.k(tid)] || []);
  S.isDismissed = (tid, hid) => S.dismissed(tid).includes(hid);
  S.dismissHint = (tid, hid) => {
    if (!S.isDismissed(tid, hid)) S.dismissed(tid).push(hid);
    S.emit();
  };
  S.restoreHint = (tid, hid) => {
    const d = S.dismissed(tid);
    const i = d.indexOf(hid);
    if (i >= 0) d.splice(i, 1);
    S.emit();
  };

  S.resetCode = function (trip) {
    S.state.db.invalidCodes[trip.code] = 'reset';
    trip.code = newCode();
    S.emit();
  };
  S.resetKey = function (trip) {
    trip.key = newKey();
    S.emit();
  };
  S.deleteTrip = function (trip) {
    trip.deleted = true;
    S.state.ackDeleted[S.k(trip.id)] = true;
    S.emit();
  };
  S.ackDeleted = (trip) => {
    S.state.ackDeleted[S.k(trip.id)] = true;
    S.emit();
  };
  S.removeMember = function (trip, uid) {
    trip.members = trip.members.filter((m) => m.uid !== uid);
    Object.values(trip.checks).forEach((arr) => {
      const i = arr.indexOf(uid);
      if (i >= 0) arr.splice(i, 1);
    });
    delete S.state.dismissed[S.k(trip.id, uid)];
    S.emit();
  };
  S.exitTrip = (trip) => S.removeMember(trip, S.state.me);

  S.editTrip = function (trip, { alias, start, end }) {
    trip.alias = alias;
    trip.start = start || null;
    trip.end = end || start || null;
    trip.version += 1;
    S.loadTrip(trip.id);
    S.emit();
  };

  S.deleteMyDocs = function (trip) {
    const m = S.member(trip);
    const wipe = (t) => {
      const p = t.travelers.find((x) => x.id === m.traveler);
      if (p) Object.assign(p, { passport: null, birth: null, expiry: null, original: null, deleted: true });
    };
    wipe(trip);
    const s = S.snap(trip.id);
    if (s) wipe(s.trip);
    S.emit();
  };

  S.guideDoneBy = (trip, gid, pid) => trip.guideDone[`${gid}|${pid}`];
  S.toggleGuideDone = function (trip, gid, pid) {
    const k = `${gid}|${pid}`;
    if (trip.guideDone[k]) delete trip.guideDone[k];
    else trip.guideDone[k] = S.state.me;
    S.emit();
  };

  S.commitFromSkill = function (tid, draft) {
    const trip = S.trip(tid);
    ['start', 'end', 'items', 'travelers', 'noHotelNights', 'scenes', 'visaSeen', 'simCard', 'syncedDocs'].forEach((f) => {
      if (draft[f] !== undefined) trip[f] = clone(draft[f]);
    });
    if (draft.suggestions) {
      const kept = trip.checklist.filter((c) => c.by !== 'agent' || draft.suggestions.some((s) => s.id === c.id));
      draft.suggestions.forEach((s) => {
        if (!kept.some((c) => c.id === s.id)) kept.push(clone(s));
      });
      trip.checklist = kept;
    }
    trip.version += 1;
    S.emit();
    return trip.version;
  };

module.exports = S;
