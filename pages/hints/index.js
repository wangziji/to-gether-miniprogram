const { hints, S } = require('../../utils/present')

Page({
  data: { id: '', showGone: false },
  onLoad(q) { this.setData({ id: q.id }) },
  onShow() { this.setData(hints(this.data.id)) },
  toggle() { this.setData({ showGone: !this.data.showGone }) },
  guide(e) {
    wx.navigateTo({ url: `/pages/guide/index?id=${this.data.id}&gid=${encodeURIComponent(e.currentTarget.dataset.gid)}` })
  },
  back(e) {
    const pages = getCurrentPages()
    const prev = pages[pages.length - 2]
    if (prev && prev.route === 'pages/trip/index') {
      prev.setData({ day: e.currentTarget.dataset.date || 'all' }, () => prev.paint && prev.paint())
      wx.navigateBack()
      return
    }
    wx.redirectTo({ url: `/pages/trip/index?id=${this.data.id}` })
  },
  dismiss(e) {
    if (S.state.offline) return wx.showToast({ title: '离线中，联网后再试', icon: 'none' })
    S.dismissHint(this.data.id, e.currentTarget.dataset.hid)
    this.setData(hints(this.data.id))
  },
  restore(e) {
    if (S.state.offline) return wx.showToast({ title: '离线中，联网后再试', icon: 'none' })
    S.restoreHint(this.data.id, e.currentTarget.dataset.hid)
    this.setData(hints(this.data.id))
  },
})
