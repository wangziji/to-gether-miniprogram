const { S, E } = require('../../utils/present')

Page({
  data: { id: '' },
  onLoad(q) { this.setData({ id: q.id }) },
  onShow() {
    const t = S.trip(this.data.id)
    const tr = S.myTraveler(t)
    if (!tr || tr.deleted) return this.setData({ gone: true })
    const r = E.range(t)
    this.setData({
      gone: false,
      name: tr.name,
      passport: tr.passport || '还没有',
      birth: tr.birth || '还没有',
      expiry: tr.expiry || '还没有',
      del: r ? E.addDays(r.end, 30) : '',
    })
  },
  del() {
    wx.showModal({
      title: '删除证件信息',
      content: '删除后，入境指南里你的证件栏会变成「还没有」。领队重新上传才会再出现。',
      confirmColor: '#e5484d',
      success: (r) => {
        if (!r.confirm) return
        S.deleteMyDocs(S.trip(this.data.id))
        wx.navigateBack()
      },
    })
  },
})
