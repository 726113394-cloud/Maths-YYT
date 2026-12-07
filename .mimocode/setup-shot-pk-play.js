/* 截图：大屏对战进行中（4 人，还没人按） */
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
  pkAutoStop();
  pkRace.live = true;
  pkRace.startedAt = Date.now();
  pkRace.endsAt = Date.now() + 42000;
  pkSetKeysEnabled(true);
  updatePkTimer(42000);
  renderPkStatus();
})();
