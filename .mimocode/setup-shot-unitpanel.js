/* 截图：单元面板从顶栏展开 */
(function () {
  var all = document.getElementById('emptyAll');
  if (all) all.click();
  setTimeout(function () {
    var b = document.getElementById('unitToggle');
    if (b) b.click();
  }, 300);
})();
