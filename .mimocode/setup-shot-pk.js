/* 截图：大屏血条对战进行中（4 人，一人答对，另外三人挨打） */
(function () {
  selectedUnits = ['除法'];
  formSel = ['base', 'choice', 'judge'];
  syncUnitUI();
  setPkMode(true);
  /* 加两个人凑成 4 人局 */
  pkPlayers.push(pkNewPlayer());
  pkPlayers.push(pkNewPlayer());
  buildPkPads();
  pkResetStats();
  pkStartRound();
  /* 跳过 3-2-1 和限时，直接开始作答 */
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
