const { home, S } = require('../../utils/present')

Page({
  data: { sections: [], empty: true, showEnded: false, meLetter: '', meColor: '#2F6FED' },

  onShow() {
    this.setData(home())
  },

  onPullDownRefresh() {
    this.setData(home())
    wx.stopPullDownRefresh()
  },

  toggleEnded(e) {
    if (!e.currentTarget.dataset.ended) return
    this.setData({ showEnded: !this.data.showEnded })
  },

  open(e) {
    const { id, gone } = e.currentTarget.dataset
    if (gone) {
      wx.showToast({ title: '这个行程已被领队删除', icon: 'none' })
      S.ackDeleted(S.trip(id))
      this.setData(home())
      return
    }
    wx.navigateTo({ url: `/pages/trip/index?id=${id}` })
  },

  create() {
    wx.navigateTo({ url: '/pages/create/index' })
  },

  code() {
    wx.navigateTo({ url: '/pages/join/index' })
  },

  demo() {
    wx.navigateTo({ url: '/pages/demo/index' })
  },
})
