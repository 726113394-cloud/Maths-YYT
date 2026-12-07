/* 截图：站台里打开数学模块（看顶栏在 iframe 里的样子） */
(function () {
  var skip = document.getElementById('tourSkip');
  if (skip) skip.click();
  setTimeout(function () {
    var card = document.querySelector('.card[data-tool="math"]');
    if (card) card.click();
    setTimeout(function () {
      try {
        var d = document.querySelector('iframe.tool-frame').contentDocument;
        var all = d.querySelector('#emptyAll');
        if (all) all.click();
      } catch (e) {}
    }, 400);
  }, 100);
})();
