/* 量 PK 一屏：进 PK、4 人、打完一题（结算态是最高的） */
(function () {
  document.documentElement.dataset.perf = 'high';
  selectedUnits = ['除法'];
  formSel = ['base', 'choice', 'judge'];
  syncUnitUI();
  setPkMode(true);
  while (pkPlayers.length < 4) pkPlayers.push(pkNewPlayer());
  buildPkPads();
  pkResetStats();
  pkStartRound();
  pkRace.live = true;
  pkRace.startedAt = Date.now();
  pkRace.endsAt = Date.now() + 60000;
  pkSetKeysEnabled(true);
  var ai = pkRace.opts.answer;
  var wi = (ai + 1) % pkRace.opts.options.length;
  pkAnswer(0, ai);
  pkAnswer(1, wi);
  pkAnswer(2, wi);
  pkAnswer(3, wi);
  window.scrollTo(0, 0);
})();
