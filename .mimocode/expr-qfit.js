(function () {
  /* 连出 30 道随机题，看题干框会不会装不下（装不下 = 还得在里面滑两下） */
  var n = 100, over = 0, boxSum = 0, worst = null, samples = [], maxNeed = 0, maxNeedText = "", minBox = 1e9;
  selectedUnits = ['除法', '图形', '周长', '大数', '平均数', '探索', '度量衡'];
  formSel = ['base', 'choice', 'judge'];
  syncUnitUI();
  setPkMode(true);
  while (pkPlayers.length < 4) pkPlayers.push(pkNewPlayer());
  buildPkPads();
  pkResetStats();
  for (var i = 0; i < n; i++) {
    pkStartRound();
    pkAutoStop();
    var card = document.querySelector('.card.problem');
    var qt = document.getElementById('qtext');
    var boxH = card.clientHeight;
    var cs = getComputedStyle(card);
    var meta = card.querySelector('.meta');
    var needH = Math.round((meta ? meta.offsetHeight : 0) + qt.scrollHeight +
      parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom) + 2);
    boxSum += boxH;
    if (needH > boxH + 1) {
      over++;
      if (!worst || needH - boxH > worst.gap) {
        worst = { gap: needH - boxH, need: needH, box: boxH,
                  text: (qt.textContent || '').slice(0, 34),
                  fig: !!card.querySelector('.qfig') };
      }
    }
    if (needH > maxNeed) { maxNeed = needH; maxNeedText = (qt.textContent || "").slice(0, 30); }
    minBox = Math.min(minBox, boxH);
    if (i < 4) samples.push({ box: boxH, need: needH, fig: !!card.querySelector('.qfig') });
  }
  var r = {
    viewport: window.innerWidth + 'x' + window.innerHeight,
    docOverflow: document.documentElement.scrollHeight - window.innerHeight,
    questionBoxAvg: Math.round(boxSum / n),
    overflowCount: over + ' / ' + n,
    worst: worst,
    maxNeed: maxNeed, maxNeedText: maxNeedText, minBox: minBox,
    first6: samples
  };
  /* 顺带量一下这一屏里选项行和玩家格各占多少 */
  var opt = document.getElementById('pkOpts'), pads = document.getElementById('pkPads');
  r.optionRowH = opt ? Math.round(opt.getBoundingClientRect().height) : null;
  r.padsH = pads ? Math.round(pads.getBoundingClientRect().height) : null;
  var k = document.querySelector('#pkPads .pk-key');
  r.keyBox = k ? Math.round(k.getBoundingClientRect().width) + 'x' + Math.round(k.getBoundingClientRect().height) : null;
  return r;
})();
