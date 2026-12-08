const { trip, detail, checklist, S } = require('../../utils/present')

Page({
  data: {
    id: '',
    seg: 'plan',
    day: '',
    whoId: '',
    missing: '',
    adding: false,
    addName: '',
    addNote: '',
    addGroup: '物品',
    detail: null,
  },

  onLoad(q) {
    this.setData({ id: q.id, seg: q.seg || 'plan' })
  },

  onShow() {
    if (!this._seen) {
      this._seen = true
      const r = S.loadTrip(this.data.id)
      if (r === 'nocache') return this.setData({ missing: '离线中，还没有缓存这个行程。' })
      if (r === 'fail') return this.setData({ missing: '没加载出来，请再试一次。' })
    }
    this.paint()
  },

  onPullDownRefresh() {
    S.loadTrip(this.data.id)
    this.paint()
    wx.stopPullDownRefresh()
  },

  paint() {
    const plan = trip(this.data.id, { day: this.data.day || undefined })
    if (plan.missing) {
      wx.setNavigationBarTitle({ title: '行程' })
      this.setData({ missing: plan.missing })
      return
    }
    const list = checklist(this.data.id)
    wx.setNavigationBarTitle({ title: plan.alias })
    this.setData(Object.assign({}, plan, {
      missing: '',
      groups: list.groups,
      listEmpty: list.empty,
      leader: list.leader,
      day: plan.day,
    }))
  },

  seg(e) {
    this.setData({ seg: e.currentTarget.dataset.seg })
  },

  day(e) {
    this.setData({ day: e.currentTarget.dataset.day, detail: null }, () => this.paint())
  },

  hints() {
    wx.navigateTo({ url: `/pages/hints/index?id=${this.data.id}` })
  },

  guide(e) {
    wx.navigateTo({ url: `/pages/guide/index?id=${this.data.id}&gid=${encodeURIComponent(e.currentTarget.dataset.gid)}` })
  },

  members() {
    wx.navigateTo({ url: `/pages/members/index?id=${this.data.id}` })
  },

  dismiss(e) {
    if (S.state.offline) return wx.showToast({ title: '离线中，联网后再试', icon: 'none' })
    S.dismissHint(this.data.id, e.currentTarget.dataset.hid)
    wx.showToast({ title: '已放下', icon: 'none' })
    this.paint()
  },

  entry(e) {
    this.setData({ detail: detail(this.data.id, e.currentTarget.dataset.eid) })
  },

  nav(e) {
    const latitude = Number(e.currentTarget.dataset.lat)
    const longitude = Number(e.currentTarget.dataset.lng)
    const destination = e.currentTarget.dataset.name
    wx.createMapContext('tripMap', this).openMapApp({
      latitude,
      longitude,
      destination,
      fail() {
        wx.showToast({ title: '请在手机微信里发起导航', icon: 'none' })
      },
    })
  },

  onMarker(e) {
    const mid = e.detail.markerId
    const map = this.data.markerOf || {}
    const eid = Object.keys(map).find((k) => map[k] === mid)
    if (eid) this.setData({ detail: detail(this.data.id, eid) })
  },

  closeDetail() {
    this.setData({ detail: null })
  },

  noop() {},

  copy(e) {
    wx.setClipboardData({ data: e.currentTarget.dataset.text })
  },

  original(e) {
    wx.showModal({
      title: e.currentTarget.dataset.file,
      content: '这是领队上传的原件，外文保持原样，不重新排成中文摘要。',
      showCancel: false,
    })
  },

  refresh() {
    if (this.data.barKind !== 'update') return
    S.loadTrip(this.data.id)
    this.paint()
    wx.showToast({ title: '已更新', icon: 'none' })
  },

  check(e) {
    if (S.state.offline) return wx.showToast({ title: '离线中，联网后再勾', icon: 'none' })
    const t = S.trip(this.data.id)
    const id = e.currentTarget.dataset.id
    const fail = S.net() !== 'ok'
    S.toggleCheck(t, id)
    this.paint()
    if (fail) {
      S.toggleCheck(t, id)
      this.paint()
      wx.showToast({ title: '没保存上，请再试一次', icon: 'none' })
    }
  },

  who(e) {
    const id = e.currentTarget.dataset.id
    this.setData({ whoId: this.data.whoId === id ? '' : id })
  },

  addItem() {
    if (S.state.offline) return wx.showToast({ title: '离线中，联网后再试', icon: 'none' })
    this.setData({ adding: true, addName: '', addNote: '', addGroup: '物品' })
  },

  closeAdd() { this.setData({ adding: false }) },
  addName(e) { this.setData({ addName: e.detail.value }) },
  addNote(e) { this.setData({ addNote: e.detail.value }) },
  addGroup(e) { this.setData({ addGroup: e.currentTarget.dataset.g }) },

  saveItem() {
    const name = (this.data.addName || '').trim()
    if (!name) return
    S.addChecklistItem(S.trip(this.data.id), { name, note: this.data.addNote.trim(), group: this.data.addGroup })
    this.setData({ adding: false })
    this.paint()
  },

  delItem(e) {
    const { id, name } = e.currentTarget.dataset
    wx.showModal({
      title: '删除',
      content: `删除「${name}」？大家的勾选会一起删除。`,
      confirmColor: '#e5484d',
      success: (r) => {
        if (!r.confirm) return
        S.deleteChecklistItem(S.trip(this.data.id), id)
        this.paint()
      },
    })
  },

  menu() {
    const t = S.trip(this.data.id)
    const leader = S.isLeader(t)
    const items = leader
      ? ['复制 CODE', '领队密钥', '打开助手', '编辑别名和日期', '重置 CODE', '删除行程']
      : ['复制 CODE', '打开助手'].concat(S.myTraveler(t) ? ['我的证件信息'] : []).concat(['退出行程'])
    wx.showActionSheet({
      itemList: items,
      success: (r) => this.menuDo(items[r.tapIndex], t),
    })
  },

  menuDo(k, t) {
    if (k === '复制 CODE') return wx.setClipboardData({ data: t.code })
    if (k === '打开助手') return wx.navigateTo({ url: `/pages/skill/index?id=${t.id}` })
    if (k === '我的证件信息') return wx.navigateTo({ url: `/pages/docs/index?id=${t.id}` })
    if (k === '领队密钥') {
      wx.showModal({ title: '领队密钥', content: t.key, confirmText: '复制', success: (r) => r.confirm && wx.setClipboardData({ data: t.key }) })
      return
    }
    if (S.state.offline) return wx.showToast({ title: '离线中，联网后再试', icon: 'none' })
    if (k === '编辑别名和日期') wx.navigateTo({ url: `/pages/edit/index?id=${t.id}` })
    if (k === '重置 CODE') {
      wx.showModal({
        title: '重置 CODE',
        content: '已加入的人不受影响，旧链接不能再加人。',
        success: (r) => {
          if (!r.confirm) return
          S.resetCode(t)
          wx.showToast({ title: `新 CODE：${t.code}`, icon: 'none' })
        },
      })
    }
    if (k === '删除行程') {
      wx.showModal({
        title: '删除行程',
        content: `删除「${t.alias}」后，所有人都看不到这个行程。`,
        confirmColor: '#e5484d',
        success: (r) => {
          if (!r.confirm) return
          S.deleteTrip(t)
          wx.reLaunch({ url: '/pages/index/index' })
        },
      })
    }
    if (k === '退出行程') {
      wx.showModal({
        title: '退出行程',
        content: '退出后看不到这个行程，需要 CODE 才能再加入。',
        confirmColor: '#e5484d',
        success: (r) => {
          if (!r.confirm) return
          S.exitTrip(t)
          wx.reLaunch({ url: '/pages/index/index' })
        },
      })
    }
  },

  onShareAppMessage() {
    const t = S.trip(this.data.id)
    return { title: t.alias, path: `/pages/join/index?code=${t.code}` }
  },
})
