const { guide, S } = require('../../utils/present')

Page({
  data: { id: '', gid: '', pid: '' },

  onLoad(q) {
    this.setData({ id: q.id, gid: decodeURIComponent(q.gid || '') })
  },

  onShow() {
    this.paint()
  },

  paint() {
    const v = guide(this.data.id, this.data.gid, this.data.pid)
    wx.setNavigationBarTitle({ title: v.title || '入境填写指南' })
    this.setData(v)
  },

  pick(e) {
    this.setData({ pid: e.currentTarget.dataset.pid }, () => this.paint())
  },

  copy(e) {
    const text = e.currentTarget.dataset.text
    if (!text) return
    wx.setClipboardData({ data: text })
  },

  masked(e) {
    if (!e.currentTarget.dataset.masked) return
    wx.showToast({ title: '只有本人和领队能看到完整信息', icon: 'none' })
  },

  copyAll() {
    const lines = (this.data.fields || []).filter((f) => f.copy).map((f) => `${f.en}: ${f.copy}`)
    if (!lines.length) return
    wx.setClipboardData({ data: lines.join('\n') })
  },

  file(e) {
    const { file, locked } = e.currentTarget.dataset
    if (!file) return
    if (locked) return wx.showToast({ title: '只有本人和领队能打开护照原件', icon: 'none' })
    wx.showModal({ title: file, content: '这是领队上传的原件，外文保持原样。', showCancel: false })
  },

  done() {
    if (S.state.offline) return wx.showToast({ title: '离线中，联网后再试', icon: 'none' })
    S.toggleGuideDone(S.trip(this.data.id), this.data.gid, this.data.pid)
    this.paint()
  },
})
