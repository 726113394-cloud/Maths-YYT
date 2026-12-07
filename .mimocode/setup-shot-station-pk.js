/* 截图：站台 → 数学思维闯关 → 开 PK（4 人作答中） */
(function () {
  var skip = document.getElementById('tourSkip');
  if (skip) skip.click();
  setTimeout(function () {
    var card = document.querySelector('.card[data-tool="math"]');
    if (card) card.click();
    setTimeout(function () {
      try {
        var fr = document.querySelector('iframe.tool-frame');
        var d = fr.contentDocument, w = d.defaultView;
        d.documentElement.dataset.perf = 'high';
        var all = d.querySelector('#emptyAll');
        if (all) all.click();
        w.setPkMode(true);
        var add = d.querySelector('#pkAddPlayer');
        if (add) { add.click(); add.click(); }
        w.pkAutoStop();
        w.pkRace.live = true;
        w.pkRace.startedAt = Date.now();
        w.pkRace.endsAt = Date.now() + 41000;
        w.pkSetKeysEnabled(true);
        w.updatePkTimer(41000);
        w.renderPkStatus();
      } catch (e) { console.log('setup 失败 ' + e.message); }
    }, 620);
  }, 0);
})();
