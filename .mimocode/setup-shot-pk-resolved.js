/* 截图：大屏对战结算态（玩家2 抢到，其他人掉血，右栏倒计时自动进下一题） */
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
  pkRace.endsAt = Date.now() + 42000;
  pkSetKeysEnabled(true);
  /* 先把玩家2 打伤，这样结算时能看到吸血 +8 */
  pkPlayers[1].hp = 64;
  pkPlayers[2].hp = 40;
  renderPkBar();
  renderPkStatus();
  var ai = pkRace.opts.answer;
  pkAnswer(1, ai);
})();
