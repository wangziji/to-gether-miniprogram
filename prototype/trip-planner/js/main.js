(function () {
  App.S.reset();
  App.UI.init();
  App.Console.init();
  App.Skill.init();
  App.S.on(() => App.UI.render());
  App.UI.reset('home');
})();
