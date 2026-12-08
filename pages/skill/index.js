const skill = require('../../utils/skill')
const { S } = require('../../utils/present')

Page({
  data: { log: [], quick: [], trips: [], tripIndex: 0 },

  onLoad(q) {
    const id = q.id || 't1'
    skill.reset(id)
    this.paint(id)
  },

  paint(id) {
    const trips = S.state.db.trips.filter((t) => !t.deleted)
    const tripId = id || skill.tripId()
    this.setData({
      trips: trips.map((t) => t.alias),
      tripIds: trips.map((t) => t.id),
      tripIndex: Math.max(0, trips.findIndex((t) => t.id === tripId)),
      log: skill.log().map((m, i) => ({ i, from: m.from, text: m.text, files: (m.files || []).join('、') })),
      quick: skill.quick().map(([k, text]) => ({ k, text, primary: k === 'save' })),
      anchor: `m${skill.log().length - 1}`,
    })
  },

  act(e) {
    skill.act(e.currentTarget.dataset.k)
    this.paint()
  },

  change(e) {
    const id = this.data.tripIds[e.detail.value]
    skill.reset(id)
    this.paint(id)
  },
})
