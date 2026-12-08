const S = require('./utils/store')

App({
  onLaunch() {
    S.reset()
  },
  store: S,
})
