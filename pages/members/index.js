const { members, S } = require('../../utils/present')

Page({
  data: { id: '' },
  onLoad(q) { this.setData({ id: q.id }) },
  onShow() {
    const v = members(this.data.id)
    wx.setNavigationBarTitle({ title: `成员（${v.rows.length}）` })
    this.setData(v)
  },
  copy() { wx.setClipboardData({ data: this.data.code }) },
  remove(e) {
    const uid = e.currentTarget.dataset.uid
    const name = e.currentTarget.dataset.name
    wx.showModal({
      title: '移出成员',
      content: `移出后 ${name} 看不到这个行程，他的勾选也会删除。`,
      confirmColor: '#e5484d',
      success: (r) => {
        if (!r.confirm) return
        S.removeMember(S.trip(this.data.id), uid)
        this.onShow()
      },
    })
  },
  exit() {
    wx.showModal({
      title: '退出行程',
      content: '退出后看不到这个行程，需要 CODE 才能再加入。',
      confirmColor: '#e5484d',
      success: (r) => {
        if (!r.confirm) return
        S.exitTrip(S.trip(this.data.id))
        wx.reLaunch({ url: '/pages/index/index' })
      },
    })
  },
  onShareAppMessage() {
    const t = S.trip(this.data.id)
    return { title: t.alias, path: `/pages/join/index?code=${t.code}` }
  },
})
