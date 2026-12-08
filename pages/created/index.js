const { S } = require('../../utils/present')

function text(t) {
  return `行程 CODE：${t.code}\n领队密钥：${t.key}\n请用 to-gether 行程技能帮我整理这次行程，我接下来会发机票、酒店和护照。`
}

Page({
  data: { id: '', show: false },
  onLoad(q) { this.setData({ id: q.id }) },
  onShow() {
    const t = S.trip(this.data.id)
    wx.setNavigationBarTitle({ title: '创建成功' })
    this.setData({ alias: t.alias, code: t.code, key: t.key })
  },
  toggle() { this.setData({ show: !this.data.show }) },
  copyCode() { wx.setClipboardData({ data: this.data.code }) },
  copyKey() { wx.setClipboardData({ data: this.data.key }) },
  copyAssistant() { wx.setClipboardData({ data: text(S.trip(this.data.id)) }) },
  skill() { wx.navigateTo({ url: `/pages/skill/index?id=${this.data.id}` }) },
  enter() { wx.redirectTo({ url: `/pages/trip/index?id=${this.data.id}` }) },
  onShareAppMessage() {
    return { title: this.data.alias, path: `/pages/join/index?code=${this.data.code}` }
  },
})
