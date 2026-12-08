(function () {
  var log = {};
  /* 打开选择器 */
  document.getElementById('unitToggle').click();
  log.open = document.getElementById('unitPanel').classList.contains('open');
  log.mask = document.getElementById('pickMask').classList.contains('on');
  log.blockChips = document.querySelectorAll('#blockChips [data-block]').length;
  var text = document.querySelector('#blockChips').textContent.replace(/\s+/g, ' ').trim();
  log.blockText = text.slice(0, 90);
  /* 只留「概念」板块 */
  ['calc', 'applied', 'shape', 'stats', 'explore'].forEach(function (k) {
    var b = document.querySelector('#blockChips [data-block="' + k + '"]');
    if (b && b.classList.contains('on')) b.click();
  });
  log.blocksLeft = blockSel.slice();
  log.unitsAfter = selectedUnits.slice();
  log.pool = poolTemplates().length;
  log.label = document.getElementById('unitLabel').textContent;
  log.summary = document.getElementById('unitSummary').textContent.replace(/\s+/g, ' ').slice(0, 60);
  /* 全部取消 → 应该还是能选出题 */
  document.getElementById('unitNone').click();
  log.poolAfterNone = poolTemplates().length;
  document.getElementById('unitAll').click();
  log.poolAfterAll = poolTemplates().length;
  /* 关掉 */
  document.getElementById('pickGo').click();
  log.closed = !document.getElementById('unitPanel').classList.contains('open');
  return log;
})();
