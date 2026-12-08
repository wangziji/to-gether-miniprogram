const { S } = require('../../utils/present')

Page({
  data: { alias: '', start: '', end: '', needNick: false, nick: '' },

  onShow() {
    const u = S.me()
    this.setData({ needNick: !u.nickname && !u.asked })
  },

  alias(e) { this.setData({ alias: e.detail.value }) },
  nick(e) { this.setData({ nick: e.detail.value }) },
  start(e) { this.setData({ start: e.detail.value, end: this.data.end && this.data.end < e.detail.value ? e.detail.value : this.data.end }) },
  end(e) { this.setData({ end: e.detail.value }) },
  skip() {
    S.me().asked = true
    this.setData({ needNick: false })
  },

  submit() {
    const alias = this.data.alias.trim()
    if (!alias) return
    if (this.data.needNick && this.data.nick.trim()) S.setNickname(this.data.nick.trim())
    else if (this.data.needNick) {
      S.me().asked = true
    }
    if (S.state.offline) return wx.showToast({ title: '离线中，联网后再创建', icon: 'none' })
    const trip = S.createTrip({ alias, start: this.data.start, end: this.data.end })
    wx.redirectTo({ url: `/pages/created/index?id=${trip.id}` })
  },
})
