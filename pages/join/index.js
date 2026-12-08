const { S, E } = require('../../utils/present')

const MSG = {
  notfound: '没有这个行程，请核对 CODE。',
  reset: '这个邀请已失效，请向领队要新的 CODE。',
  deleted: '这个行程已被领队删除。',
  full: '这个行程人数已满。',
}

Page({
  data: { code: '', msg: '', err: false, confirm: false, alias: '', by: '', meta: '', needNick: false, nick: '' },

  onLoad(q) {
    if (q.code) this.lookup(q.code)
  },

  onShow() {
    const u = S.me()
    this.setData({ needNick: !u.nickname && !u.asked })
  },

  input(e) {
    const code = S.normalizeCode(e.detail.value).slice(0, 6)
    let msg = ''
    let err = false
    if (/[0O1IL]/.test(code)) {
      err = true
      msg = 'CODE 里没有 0、O、1、I、L，请再核对一下'
    }
    this.setData({ code, msg, err, confirm: false })
    if (code.length === 6 && !err) this.lookup(code)
  },

  lookup(raw) {
    const code = S.normalizeCode(raw)
    if (S.state.offline) return this.setData({ code, err: true, msg: '离线中，联网后再试。' })
    const r = S.tripByCode(code)
    if (r.trip && !r.error) {
      if (S.isMember(r.trip)) {
        wx.redirectTo({ url: `/pages/trip/index?id=${r.trip.id}` })
        return
      }
      const range = E.range(r.trip)
      this.setData({
        code,
        confirm: true,
        err: false,
        msg: '',
        id: r.trip.id,
        alias: r.trip.alias,
        by: `${S.name(r.trip, r.trip.leader)} 邀请你加入`,
        meta: `${range ? E.fmtRange(range.start, range.end) : '日期待定'} · 已有 ${r.trip.members.length} 人`,
      })
      return
    }
    this.setData({ code, confirm: false, err: true, msg: MSG[r.error] || MSG.notfound })
  },

  nick(e) { this.setData({ nick: e.detail.value }) },

  join() {
    if (this.data.needNick && this.data.nick.trim()) S.setNickname(this.data.nick.trim())
    else if (this.data.needNick) S.me().asked = true
    if (S.state.offline) return wx.showToast({ title: '离线中，联网后再加入', icon: 'none' })
    const trip = S.trip(this.data.id)
    S.joinTrip(trip)
    wx.redirectTo({ url: `/pages/trip/index?id=${trip.id}` })
  },
})
