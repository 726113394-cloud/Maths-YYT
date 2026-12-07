/* 大屏对战（一体机同屏版）自测：
   新规则 ——「谁先答对，本题立刻结束，其他人没机会再答」；
   答对的人打所有没答对的人，每人 −PK_HIT，自己吸血 +PK_DRAIN（不超过满血）；
   题数不限，只剩一个人站着（或老师按结算）才出结果。
   同时验证「一屏放下、四人一排、不出现竖向滚动」。 */
var out = [];
var ok = function (name, cond, extra) {
  out.push((cond ? 'PASS ' : 'FAIL ') + name + (extra !== undefined ? ' :: ' + extra : ''));
};
var info = function (s) { out.push('INFO ' + s); };
var q = function (s) { return document.querySelector(s); };
var errs = [];
window.addEventListener('error', function (e) {
  errs.push('JSERROR ' + e.message + ' @' + e.filename + ':' + e.lineno);
});

/* 把这一题直接推进到「可以按」的状态，跳过 3-2-1 和限时 */
function forceLive() {
  if (!pkRace) return false;
  pkRace.live = true;
  pkRace.startedAt = Date.now();
  pkRace.endsAt = Date.now() + 60000;
  pkSetKeysEnabled(true);
  return true;
}
function rightKey() { return pkRace.opts.answer; }
function wrongKey() { return (pkRace.opts.answer + 1) % pkRace.opts.options.length; }
function press(i, right) { pkAnswer(i, right ? rightKey() : wrongKey()); }
function hpAll() { return pkPlayers.map(function (p) { return p.hp; }).join('/'); }

try {
  selectedUnits = ['除法'];
  formSel = ['base', 'choice', 'judge'];
  syncUnitUI();
  setPkMode(true);
  while (pkPlayers.length < 4) pkPlayers.push(pkNewPlayer());
  buildPkPads();
  pkResetStats();
  pkStartRound();

  ok('进入大屏对战模式', pkMode === true && !!pkRace);
  ok('标题写成「答题对战」', (q('.pk-title').textContent || '').indexOf('答题对战') >= 0,
    q('.pk-title').textContent);
  ok('每人开局满血', pkPlayers.every(function (p) { return p.hp === PK_HP_MAX; }), hpAll());
  ok('血条渲染出来了', document.querySelectorAll('#pkPads .pk-hp-fill').length === pkPlayers.length);
  ok('血量数字显示出来了', (q('#pkHpNum0') || {}).textContent === String(PK_HP_MAX),
    (q('#pkHpNum0') || {}).textContent);
  ok('题号只报「第几题」，没有总题数上限', (q('.pk-meta').textContent || '').indexOf('/') < 0,
    (q('.pk-meta').textContent || '').trim());
  ok('顶栏有「结算」按钮，随时能收官', !!q('#pkEnd'));

  /* ---------- 1. 一屏放下、四人一排 ---------- */
  var outEl = document.getElementById('__out');
  if (outEl) outEl.style.display = 'none';
  var vh = window.innerHeight, vw = window.innerWidth;
  var pads = [].slice.call(document.querySelectorAll('.pk-pad'));
  var side = q('.pk-side-next');
  var bar = q('.pk-bar');
  var optBox = q('#pkOpts');
  var qCard = q('.card.problem');
  var padsBox = q('#pkPads');
  var rBar = bar.getBoundingClientRect(), rOpt = optBox.getBoundingClientRect();
  var rPads = padsBox.getBoundingClientRect(), rSide = side.getBoundingClientRect();
  var rQcard = qCard.getBoundingClientRect();
  ok('整页没有竖向滚动（一屏放得下）',
    document.documentElement.scrollHeight <= vh + 2,
    document.documentElement.scrollHeight + ' vs ' + vh);
  ok('玩家格四人一排（同一行、左边界递增）',
    pads.length === 4 &&
    pads.every(function (p) { return Math.abs(p.getBoundingClientRect().top - rPads.top) < 2; }) &&
    pads[0].getBoundingClientRect().left < pads[3].getBoundingClientRect().left,
    pads.map(function (p) { return Math.round(p.getBoundingClientRect().left); }).join(','));
  ok('最右边那位玩家没被挤出屏幕',
    pads[3].getBoundingClientRect().right <= vw - 4,
    Math.round(pads[3].getBoundingClientRect().right) + ' vs ' + vw);
  ok('玩家格贴屏幕下沿且在屏内',
    rPads.bottom <= vh - 2 && rPads.bottom >= vh - 40, Math.round(rPads.bottom) + ' vs ' + vh);
  ok('按键整块都在屏内', pads[3].querySelector('.pk-keys').getBoundingClientRect().bottom <= vh);
  ok('顺序自上而下：顶栏 → 题干 → 选项 → 玩家格',
    rBar.top < rQcard.top && rQcard.top < rOpt.top && rOpt.bottom <= rPads.top + 2,
    [rBar.top, rQcard.top, rOpt.top, rPads.top].map(Math.round).join(' → '));
  ok('血量榜和结算在右边一栏（与题干并排）',
    rSide.left >= rQcard.right - 2 && Math.abs(rSide.top - rQcard.top) < 4,
    Math.round(rSide.left) + ' / 题干右 ' + Math.round(rQcard.right));
  ok('右栏里有血量榜、本题结算、下一题',
    !!side.querySelector('#pkHpStrip') && !!side.querySelector('#pkResult') && !!side.querySelector('#pkNext'));
  if (outEl) outEl.style.display = '';

  /* ---------- 2. 谁先答对，本题立刻结束 ---------- */
  forceLive();
  press(0, true);
  ok('一人答对 → 本题立刻收官', pkRace.resolved === true);
  ok('其他人没机会再作答（按键已锁）',
    [].slice.call(document.querySelectorAll('#pkPads .pk-key[data-p="1"]')).every(function (b) { return b.disabled; }));
  ok('后面的人没留下作答记录', pkRace.done[1] === null && pkRace.done[2] === null && pkRace.done[3] === null,
    JSON.stringify(pkRace.done.map(function (d) { return d ? d.ok : null; })));
  var before1 = pkRace.done[1];
  pkAnswer(1, rightKey());                     /* 想抢答也进不去 */
  ok('收官后再按无效', pkRace.done[1] === before1);
  ok('没答对的三人都挨 20 血',
    pkPlayers[1].hp === PK_HP_MAX - PK_HIT && pkPlayers[3].hp === PK_HP_MAX - PK_HIT, hpAll());
  ok('满血时吸血不回血（封顶）', pkPlayers[0].hp === PK_HP_MAX, hpAll());
  ok('本题结算写了答案和吸血说明',
    (q('#pkResult').textContent || '').indexOf('本题答案') >= 0 &&
    (q('#pkResult').textContent || '').indexOf('+' + PK_DRAIN) >= 0);
  ok('没抢到的人状态写成「没抢到」',
    (q('#pkPadStatus1').textContent || '').indexOf('没抢到') >= 0, q('#pkPadStatus1').textContent);
  ok('倒下判定没被误触发', pkOver === false);

  /* ---------- 3. 受伤的人答对 → 真的会回血（吸血） ---------- */
  pkNextRound();
  forceLive();
  var hp2Before = pkPlayers[1].hp;             /* 80 */
  press(1, true);
  ok('受伤的人答对能吸血 +' + PK_DRAIN, pkPlayers[1].hp === hp2Before + PK_DRAIN, hpAll());
  ok('吸血后没超过满血', pkPlayers[1].hp <= PK_HP_MAX, hpAll());
  ok('吸血记进了统计', pkPlayers[1].drained === PK_DRAIN, pkPlayers[1].drained);
  ok('出手的人掉别人 20 血', pkPlayers[0].hp === PK_HP_MAX - PK_HIT, hpAll());
  ok('吸血飘字出现过（自己画或特效引擎画都算）',
    (q('#pkHeal1') || {}).textContent === '+' + PK_DRAIN ||
    ((q('#pkfxFx') || {}).textContent || '').indexOf('+' + PK_DRAIN) >= 0,
    ((q('#pkHeal1') || {}).textContent || '') + ' / ' + ((q('#pkfxFx') || {}).textContent || '').slice(0, 20));

  /* ---------- 4. 都答错：谁都不掉血，也不吸血 ---------- */
  pkNextRound();
  forceLive();
  var snap = hpAll();
  press(0, false); press(1, false); press(2, false); press(3, false);
  ok('四人全答错 → 立刻收官', pkRace.resolved === true);
  ok('全答错谁都不掉血', hpAll() === snap, hpAll() + ' vs ' + snap);
  ok('没人答对时结算面板明说',
    (q('#pkResult').textContent || '').indexOf('没人答对') >= 0,
    (q('#pkResult').textContent || '').slice(0, 30));

  /* ---------- 5. 一个人都不按（超时）也不掉血 ---------- */
  pkNextRound();
  forceLive();
  snap = hpAll();
  pkResolve();
  ok('超时无人作答 → 谁都不掉血', hpAll() === snap, hpAll() + ' vs ' + snap);

  /* ---------- 6. 打到最后：只剩一个人站着就收官 ---------- */
  pkResetStats();
  buildPkPads();
  pkStartRound();
  var guard = 0;
  while (pkPlayers.filter(function (p) { return p.hp > 0; }).length > 1 && guard++ < 30) {
    forceLive();
    press(0, true);                            /* 玩家1 每题都先抢到 */
    if (pkPlayers.filter(function (p) { return p.hp > 0; }).length > 1) pkNextRound();
  }
  ok('一直被打的人血会扣完', pkPlayers[1].hp === 0 && pkPlayers[2].hp === 0 && pkPlayers[3].hp === 0,
    hpAll());
  ok('只剩一个人站着 → 自动分胜负', pkOver === true);
  ok('倒下的人格子加 down 标记', q('#pkPad1').classList.contains('down'));
  ok('倒下的人状态显示「倒下了」', (q('#pkPadStatus1').textContent || '').indexOf('倒下') >= 0,
    q('#pkPadStatus1').textContent);
  ok('翻页按钮变成「看结果」', (q('#pkNext').textContent || '').indexOf('看结果') >= 0,
    q('#pkNext').textContent);
  ok('一直打到分出胜负（5 轮打光三个人是正常的）', pkRound >= 5, '已打 ' + pkRound + ' 题');
  /* 题数不限：第 8 题也照样是「下一题」，不会自己跳到结算 */
  var keepOver = pkOver, keepRound = pkRound;
  pkOver = false; pkRound = 8; paintPkNext();
  ok('第 8 题也能继续下去（题数不限）',
    (q('#pkNext').textContent || '').indexOf('下一题') >= 0, q('#pkNext').textContent);
  pkOver = keepOver; pkRound = keepRound;

  /* ---------- 7. 最终结算 ---------- */
  openPkResult();
  var modal = q('#pkModalCard').textContent || '';
  ok('结果弹窗出来且写明获胜者', modal.indexOf('获胜') >= 0, modal.slice(0, 30));
  ok('结果里带剩余血量和吸血统计',
    modal.indexOf('剩 ' + PK_HP_MAX + ' 血') >= 0 && modal.indexOf('吸血') >= 0, modal.slice(0, 90));
  q('#pkExit').click();
  ok('退出后回到单人练习', pkMode === false);

  /* ---------- 8. 倒下的人不能再出手 ---------- */
  setPkMode(true);
  while (pkPlayers.length > 2) pkPlayers.pop();
  buildPkPads();
  pkResetStats();
  pkStartRound();
  forceLive();
  pkPlayers[1].hp = 0;
  renderPkStatus();
  pkResetPads();
  pkSetKeysEnabled(true);
  var keyDead = document.querySelector('#pkPads .pk-key[data-p="1"]');
  var keyLive = document.querySelector('#pkPads .pk-key[data-p="0"]');
  ok('倒下的人按键是禁用的', !!keyDead && keyDead.disabled === true);
  ok('站着的人还能按', !!keyLive && keyLive.disabled === false);
  var ghost = pkRace.done[1];
  pkAnswer(1, pkRace.opts.answer);
  ok('倒下的人硬按也不作答', pkRace.done[1] === ghost);

  /* ---------- 9. 自动推进 + 暂停 ---------- */
  forceLive();
  press(0, true);
  ok('结算后自动推进已启动', pkAutoOn === true, pkAutoOn);
  ok('倒计时进度条显示出来', q('#pkAutoTrack').classList.contains('on'));
  ok('「先停一下」按钮出现', q('#pkAutoBtn').style.display !== 'none');
  ok('下一题按钮此刻可点', q('#pkNext').disabled === false);
  var txtAuto = q('#pkNext').textContent || '';
  ok('按钮上带剩余秒数', /·\s*\d+s/.test(txtAuto), txtAuto);
  pkAutoToggle();
  ok('按「先停一下」能暂停自动', pkAutoOn === false);
  ok('暂停后进度条收起', !q('#pkAutoTrack').classList.contains('on'));
  pkAutoToggle();
  ok('再按一次恢复自动', pkAutoOn === true);

  /* ---------- 11. 题干必须看全：超长题自动降档，不让学生在题干里滚动 ---------- */
  pkStartRound();
  pkAutoStop();
  var qCard = q('.card.problem'), qText = q('#qtext');
  ok('正常题目不需要内部滚动', qCard.scrollHeight <= qCard.clientHeight + 1,
    qCard.scrollHeight + ' vs ' + qCard.clientHeight);
  var keep = qText.innerHTML;
  qText.innerHTML = new Array(14).join('这是一句很长的题干，用来把题干框彻底撑爆。<br>');
  qCard.classList.remove('q-dense', 'q-denser');
  ok('塞满长文后确实装不下', qCard.scrollHeight > qCard.clientHeight + 1);
  pkFitQuestion();
  ok('自动降档（挂上 q-dense 或 q-denser）',
    qCard.classList.contains('q-dense') || qCard.classList.contains('q-denser'),
    qCard.className);
  ok('降档后不再需要滚动', qCard.scrollHeight <= qCard.clientHeight + 1,
    qCard.scrollHeight + ' vs ' + qCard.clientHeight);
  qText.innerHTML = keep;
  pkFitQuestion();
  ok('换回正常题目后降档会撤销', !qCard.classList.contains('q-dense') &&
    !qCard.classList.contains('q-denser'), qCard.className);
  /* 一屏放不下玩家格的兜底：题干框至少要有 300px 高（投影机 1366×768 那档） */
  ok('题干框高度够用（≥300px 或装得下整题）',
    qCard.clientHeight >= 300 || qCard.scrollHeight <= qCard.clientHeight + 1,
    qCard.clientHeight);

  pkAutoStop();
  ok('手动下一题前会自动停掉计时', pkAutoOn === false);

  /* ---------- 10. 本题进行中也能加人（开局 2 人，要能马上凑到 4 人） ---------- */
  while (pkPlayers.length > 2) pkPlayers.pop();
  buildPkPads();
  pkResetStats();
  pkStartRound();
  forceLive();
  var addBtn = q('#pkAddPlayer');
  ok('本题作答中「添加玩家」仍是可点的', !!addBtn && addBtn.disabled === false,
    addBtn ? addBtn.disabled : 'null');
  if (addBtn) addBtn.click();
  ok('加人后立刻多出一格', document.querySelectorAll('#pkPads .pk-pad').length === 3);
  var newKeys = [].slice.call(document.querySelectorAll('#pkPads .pk-key[data-p="2"]'));
  ok('新加的人的按键跟着本题一起亮', newKeys.length === 4 && newKeys.every(function (b) { return !b.disabled; }),
    newKeys.filter(function (b) { return !b.disabled; }).length);
  ok('新加的人也是满血', pkPlayers[2].hp === PK_HP_MAX, pkPlayers[2].hp);
  pkAutoStop();
} catch (e) {
  out.push('FAIL 脚本异常 :: ' + (e && e.message) + ' @ ' + (e && e.stack ? e.stack.split('\n')[1] : ''));
}

if (errs.length) out.push.apply(out, errs);
document.getElementById('__out').textContent = out.join('\n');
