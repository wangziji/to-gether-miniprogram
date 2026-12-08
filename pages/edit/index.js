const { S, E } = require('../../utils/present')

Page({
  data: { id: '', alias: '', start: '', end: '' },
  onLoad(q) {
    const t = S.trip(q.id)
    this.setData({ id: q.id, alias: t.alias, start: t.start || '', end: t.end || '' })
  },
  alias(e) { this.setData({ alias: e.detail.value }) },
  start(e) { this.setData({ start: e.detail.value }) },
  end(e) { this.setData({ end: e.detail.value }) },
  save() {
    const alias = this.data.alias.trim()
    if (!alias) return
    const t = S.trip(this.data.id)
    const outside = this.data.start && E.entries(t).some((e) => e.date < this.data.start || (this.data.end && e.date > this.data.end))
    const go = () => {
      S.editTrip(t, { alias, start: this.data.start, end: this.data.end })
      wx.navigateBack()
    }
    if (!outside) return go()
    wx.showModal({
      title: '日期之外还有项目',
      content: '有项目在新日期之外，这些天仍会显示在行程里。',
      success: (r) => r.confirm && go(),
    })
  },
})
