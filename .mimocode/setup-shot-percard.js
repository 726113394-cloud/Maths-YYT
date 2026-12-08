/* 截图：每人一卡 PK（各答各的，卡里各自有题和计时） */
(function () {
  document.documentElement.dataset.perf = 'high';
  document.documentElement.dataset.motion = 'on';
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
  pkRace.endsAt = Date.now() + 60000;
  pkSetKeysEnabled(true);
  renderPkStatus();
})();
