const MOCK = require('../../utils/data')
const { S } = require('../../utils/present')

Page({
  data: {},

  onShow() {
    const db = S.state.db
    this.setData({
      identities: db.identities,
      idIndex: Math.max(0, db.identities.findIndex((x) => x.uid === S.state.me)),
      times: db.nowOptions,
      timeIndex: Math.max(0, db.nowOptions.findIndex((x) => x.id === S.state.nowId)),
      offline: S.state.offline,
      methods: ['落地填写入境卡', '出发前在线提交', '不需要入境卡', '没有模板'],
      methodValues: ['arrival', 'online', 'none', 'missing'],
      methodIndex: db.templates.AU ? ['arrival', 'online', 'none'].indexOf(db.templates.AU.method) : 3,
    })
  },

  identity(e) {
    S.state.me = S.state.db.identities[e.detail.value].uid
    wx.reLaunch({ url: '/pages/index/index' })
  },

  time(e) {
    S.state.nowId = S.state.db.nowOptions[e.detail.value].id
    this.onShow()
  },

  offline(e) {
    S.state.offline = e.detail.value
    this.onShow()
  },

  method(e) {
    const m = this.data.methodValues[e.detail.value]
    if (m === 'missing') delete S.state.db.templates.AU
    else S.state.db.templates.AU = Object.assign({}, MOCK.templates.AU, { method: m })
    this.onShow()
  },

  reset() {
    S.reset()
    wx.reLaunch({ url: '/pages/index/index' })
  },
})
