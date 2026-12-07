/* 截图：三种攻击特效同时在空中（把动画放慢 4 倍才截得到） */
(function () {
  selectedUnits = ['除法'];
  formSel = ['base', 'choice', 'judge'];
  syncUnitUI();
  setPkMode(true);
  pkPlayers.push(pkNewPlayer());
  pkPlayers.push(pkNewPlayer());
  buildPkPads();
  pkResetStats();
  pkStartRound();
  document.documentElement.dataset.perf = 'high';
  document.documentElement.dataset.motion = 'on';
  /* 放慢：正常 0.26~0.34 秒，截图抓不到中间态 */
  var st = document.createElement('style');
  st.textContent = '.pkv-sword{animation-duration:2.6s!important}' +
    '.pkv-arrow{animation-duration:2.6s!important}' +
    '.pkv-bolt path{animation-duration:2.6s!important}';
  document.head.appendChild(st);
  var p0 = document.getElementById('pkPad0');
  /* 特效节点 300~560ms 自己就清理了，单发截不到；改成不停地连打 */
  var k = 0;
  function fire() {
    var t = 1 + (k % 3);
    pkStrike(p0, document.getElementById('pkPad' + t), k % 3, 20);
    k++;
  }
  fire();
  setInterval(fire, 300);
  window.scrollTo(0, 0);
})();
