/* 站台里走真实点击路径：进「数学思维闯关」→ 全选单元 → 开 PK → 加到 4 人
   → 检查四人一排、一屏不滚、右栏有血量榜和结算。
   ⚠️ 模块里 pkPlayers / pkRace / selectedUnits 都是 let 声明的，不会挂到 window 上，
      所以只能点 DOM，再用模块导出的函数（function 声明会挂 window）。 */
var out = [];
var ok = function (n, c, x) { out.push((c ? 'PASS ' : 'FAIL ') + n + (x !== undefined ? ' :: ' + x : '')); };
var q = function (s) { return document.querySelector(s); };
var errs = [];
window.addEventListener('error', function (e) { errs.push('JSERROR ' + e.message); });
var sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };

(async function () {
  try {
    var skip = document.getElementById('tourSkip');
    if (skip) skip.click();
    await sleep(300);
    var card = q('.card[data-tool="math"]');
    ok('站台里有「数学思维闯关」入口', !!card);
    if (!card) { finish(); return; }
    card.click();
    await sleep(1800);

    var fr = q('iframe.tool-frame');
    var d = null, w = null;
    try { d = fr && fr.contentDocument; } catch (e) {}
    ok('工具 iframe 已创建并且能进文档', !!d && !!d.body);
    if (!d) { finish(); return; }
    w = d.defaultView;
    ok('iframe 里是数学模块', !!d.querySelector('#page-practice') && typeof w.setPkMode === 'function');

    var all = d.querySelector('#emptyAll');
    if (all && all.offsetParent) { all.click(); await sleep(400); }

    w.setPkMode(true);                       /* 跟点工具栏 🎮 走的是同一条路 */
    await sleep(600);
    ok('进得了 PK 模式', d.body.dataset.pk === '1', d.body.dataset.pk);

    var add = d.querySelector('#pkAddPlayer');
    ok('顶栏有「添加玩家」', !!add && !add.disabled);
    if (add) { add.click(); await sleep(150); add.click(); await sleep(250); }
    var pads = [].slice.call(d.querySelectorAll('.pk-pad'));
    ok('加到 4 人后有 4 个玩家格', pads.length === 4, pads.length);
    await sleep(3200);                       /* 等 3-2-1 走完，按键该点亮了 */

    var vh = w.innerHeight;
    ok('四人横向一排（同一行）', pads.length === 4 &&
      pads.every(function (p) { return Math.abs(p.getBoundingClientRect().top - pads[0].getBoundingClientRect().top) < 2; }),
      pads.map(function (p) { return Math.round(p.getBoundingClientRect().top); }).join(','));
    ok('整页不出现竖向滚动', d.documentElement.scrollHeight <= vh + 2,
      d.documentElement.scrollHeight + ' vs ' + vh);
    ok('最下面一排按键都在屏内', pads.length === 4 &&
      pads[3].querySelector('.pk-keys').getBoundingClientRect().bottom <= vh,
      pads.length ? Math.round(pads[3].querySelector('.pk-keys').getBoundingClientRect().bottom) + ' vs ' + vh : '');
    ok('玩家格贴屏幕下沿', pads.length === 4 &&
      pads[0].getBoundingClientRect().bottom >= vh - 40,
      pads.length ? Math.round(pads[0].getBoundingClientRect().bottom) + ' vs ' + vh : '');
    ok('右栏同时有血量榜 / 本题结算 / 下一题',
      !!d.querySelector('.pk-side-next #pkHpStrip') &&
      !!d.querySelector('.pk-side-next #pkResult') &&
      !!d.querySelector('.pk-side-next #pkNext'));
    ok('顶栏有「结算」按钮', !!d.querySelector('#pkEnd'));
    ok('按键已经点亮（倒计时走完了）',
      [].slice.call(d.querySelectorAll('.pk-key')).some(function (b) { return !b.disabled; }));
    var cnt = d.querySelector('.card.problem .counter');
    ok('题干角上不再重复显示题号', !cnt || w.getComputedStyle(cnt).display === 'none');
    ok('「下一题」此刻是禁用的（本题还没结算）', d.querySelector('#pkNext').disabled === true);
  } catch (e) {
    out.push('FAIL 抛异常: ' + e.message);
  }
  finish();

  function finish() {
    if (errs.length) out = out.concat(errs);
    document.getElementById('__out').textContent = out.join('\n');
  }
})();
