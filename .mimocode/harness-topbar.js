/* 顶栏自测：网页顶栏（标题 + 页签 + 单元 + 功能）、功能二级面板、目标条已删除 */
var out = [];
var ok = function (n, c, x) { out.push((c ? 'PASS ' : 'FAIL ') + n + (x !== undefined ? ' :: ' + x : '')); };
var info = function (s) { out.push('INFO ' + s); };
var q = function (s) { return document.querySelector(s); };
var qa = function (s) { return [].slice.call(document.querySelectorAll(s)); };
var errs = [];
window.addEventListener('error', function (e) { errs.push('JSERROR ' + e.message + ' @' + e.lineno); });

try {
  /* 先选上单元，页面才进正常练习态 */
  if (q('#emptyAll')) q('#emptyAll').click();

  /* ---------- 1. 顶栏本身 ---------- */
  var bar = q('#topBar');
  ok('页面有顶栏 .top-bar', !!bar);
  var r = bar.getBoundingClientRect();
  ok('顶栏贴在视口最上面', Math.round(r.top) === 0, Math.round(r.top));
  ok('顶栏是整宽的网页页头', Math.round(r.width) >= window.innerWidth - 20,
    Math.round(r.width) + ' / ' + window.innerWidth);
  ok('顶栏比以前四行矮得多（< 90px）', r.height < 90, Math.round(r.height));
  ok('顶栏固定在顶部（sticky）', getComputedStyle(bar).position === 'sticky',
    getComputedStyle(bar).position);
  ok('顶栏里只有一行内容（窄屏才折行）',
    window.innerWidth < 880 || r.height < 72, Math.round(r.height));

  /* ---------- 2. 顶栏里的东西齐不齐 ---------- */
  ok('标题在顶栏里', !!bar.querySelector('.tb-name'));
  ok('三个页签都在顶栏里', bar.querySelectorAll('.tab-btn').length === 3,
    bar.querySelectorAll('.tab-btn').length);
  ok('单元选择在顶栏里', !!bar.querySelector('#unitToggle'));
  ok('功能按钮在顶栏里', !!bar.querySelector('#fnToggle'));
  ok('旧的工具条已经不存在', !q('.tool-bar'));

  /* ---------- 3. 目标条删掉了 ---------- */
  ok('「本轮目标」进度条已删除', !q('#goalBar'));
  /* 用 innerText（只看真正显示的字），textContent 会把 <script> 里的注释也算进去 */
  ok('页面上不再有「本轮目标」字样', (document.body.innerText || '').indexOf('本轮目标') < 0);
  ok('页面不再有 goal-fill 进度元素', !q('#goalFill'));

  /* ---------- 4. 功能二级面板 ---------- */
  var panel = q('#fnPanel'), fnBtn = q('#fnToggle');
  ok('功能面板默认是收起的', !panel.classList.contains('on'));
  fnBtn.click();
  ok('点「功能」后二级面板打开', panel.classList.contains('on'));
  ok('按钮上标了 aria-expanded', fnBtn.getAttribute('aria-expanded') === 'true');
  ok('功能按钮变成高亮状态', fnBtn.classList.contains('on'));
  var items = qa('#toolActions > button');
  ok('面板里 5 个功能都在', items.length === 5, items.length);
  ok('每个功能都有文字标签（不再是纯图标）',
    items.every(function (b) { return (b.dataset.label || '').length > 0; }),
    items.map(function (b) { return b.dataset.label; }).join('/'));
  var pr = panel.getBoundingClientRect();
  ok('面板贴在顶栏下沿', pr.top >= r.bottom - 2, Math.round(pr.top) + ' vs ' + Math.round(r.bottom));
  ok('面板在屏幕内', pr.right <= window.innerWidth + 1 && pr.left >= -1,
    Math.round(pr.left) + '~' + Math.round(pr.right));

  /* 音效是开关：点完面板应该还开着，能连续点 */
  var sound = q('#soundToggle');
  var before = sound.className + '|' + sound.textContent;
  sound.click();
  var after = sound.className + '|' + sound.textContent;
  ok('点「音效」真的切换了状态', before !== after, before + ' → ' + after);
  ok('点开关类功能后面板仍然开着', panel.classList.contains('on'));

  /* 整卷会弹全屏浮层：点完面板自动收起 */
  q('#paperBtn').click();
  ok('点「整卷」会打开整卷浮层', q('#paperMask').classList.contains('on'));
  ok('点弹浮层的功能后面板自动收起', !panel.classList.contains('on'));
  q('#paperClose').click();

  /* Esc 关闭 */
  fnBtn.click();
  ok('再次打开面板', panel.classList.contains('on'));
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
  ok('按 Esc 能关掉面板', !panel.classList.contains('on'));

  /* 点面板外面关闭 */
  fnBtn.click();
  document.body.click();
  ok('点面板外面能关掉面板', !panel.classList.contains('on'));

  /* ---------- 5. 和单元面板互斥 ---------- */
  q('#unitToggle').click();
  ok('点单元按钮打开单元面板', q('#unitPanel').classList.contains('open'));
  fnBtn.click();
  ok('开功能面板时单元面板会收起', !q('#unitPanel').classList.contains('open'));
  q('#unitToggle').click();
  ok('开单元面板时功能面板会收起',
    q('#unitPanel').classList.contains('open') && !panel.classList.contains('on'));

  /* ---------- 6. 滚动时顶栏钉住 ---------- */
  window.scrollTo(0, 600);
  var r2 = bar.getBoundingClientRect();
  ok('滚动 600px 后顶栏仍贴在视口顶部', Math.round(r2.top) === 0, Math.round(r2.top));
  ok('顶栏始终盖在内容上面（z-index）',
    parseInt(getComputedStyle(bar).zIndex, 10) >= 50, getComputedStyle(bar).zIndex);
  window.scrollTo(0, 0);
} catch (e) {
  out.push('FAIL 脚本异常 :: ' + (e && e.message) + ' @ ' + (e && e.stack ? e.stack.split('\n')[1] : ''));
}

if (errs.length) out.push.apply(out, errs);
document.getElementById('__out').textContent = out.join('\n');
