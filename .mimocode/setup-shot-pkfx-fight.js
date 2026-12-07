/* 截图：大屏 PK 的攻击特效（连发几次，抓一帧） */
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
  pkRace.endsAt = Date.now() + 42000;
  pkSetKeysEnabled(true);
  renderPkStatus();
  var n = 0;
  var fire = function () {
    var a = document.getElementById('pkPad' + (n % 4));
    var b = document.getElementById('pkPad' + ((n + 1) % 4));
    var c = document.getElementById('pkPad' + ((n + 2) % 4));
    if (window.PKFX && a && b) { window.PKFX.strike(a, b, n % 4, 20); window.PKFX.strike(a, c, n % 4, 20); }
    n++;
  };
  fire();
  setInterval(fire, 700);
})();
