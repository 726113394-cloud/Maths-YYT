/* 大屏对战（血条版）自测：
   规则是「答对的人攻击所有没答对的人，各扣 PK_HIT 点血；血扣完就倒下；
   只剩一个人站着、或题答完就出结果」。
   这里直接把倒计时/限时跳过，逐条验证扣血、倒地、提前收官、最终排名。 */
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
/* 让第 i 位玩家按一个键 */
function press(i, right) {
  const keyIdx = right ? pkRace.opts.answer : (pkRace.opts.answer + 1) % pkRace.opts.options.length;
  pkAnswer(i, keyIdx);
}

try {
  selectedUnits = ['除法'];
  formSel = ['base', 'choice', 'judge'];
  syncUnitUI();
  setPkMode(true);
  ok('进入大屏对战模式', pkMode === true && !!pkRace);
  ok('标题改成「答题对战」', (q('.pk-title').textContent || '').indexOf('答题对战') >= 0,
    q('.pk-title').textContent);
  ok('每人开局满血', pkPlayers.every(p => p.hp === PK_HP_MAX),
    pkPlayers.map(p => p.hp).join('/'));
  ok('血条渲染出来了', document.querySelectorAll('#pkPads .pk-hp-fill').length === pkPlayers.length);
  ok('血量数字显示出来了', (q('#pkHpNum0') || {}).textContent === String(PK_HP_MAX),
    (q('#pkHpNum0') || {}).textContent);

  /* ---------- 1. 一人答对、一人答错 ---------- */
  forceLive();
  press(0, true);      /* 玩家1 答对 */
  press(1, false);     /* 玩家2 答错 */
  ok('两人都按下后本题立刻收官', pkRace.resolved === true);
  ok('答错的玩家2 掉 ' + PK_HIT + ' 血', pkPlayers[1].hp === PK_HP_MAX - PK_HIT, pkPlayers[1].hp);
  ok('答对的玩家1 不掉血', pkPlayers[0].hp === PK_HP_MAX, pkPlayers[0].hp);
  ok('血条宽度跟着变', (q('#pkHpFill1').style.width || '').indexOf((PK_HP_MAX - PK_HIT) / PK_HP_MAX * 100) === 0,
    q('#pkHpFill1').style.width);
  ok('掉血飘字出现过', (q('#pkDmg1').textContent || '').indexOf('−' + PK_HIT) === 0,
    q('#pkDmg1').textContent);
  ok('结算面板写了「答对的打没答对的」',
    (q('#pkResult').textContent || '').indexOf('答对的打没答对的') >= 0);

  /* ---------- 2. 两人都答对：谁都不掉血 ---------- */
  const hp0 = pkPlayers[0].hp, hp1 = pkPlayers[1].hp;
  pkNextRound();
  forceLive();
  press(0, true);
  press(1, true);
  ok('两人都答对 → 都不挨打', pkPlayers[0].hp === hp0 && pkPlayers[1].hp === hp1,
    pkPlayers[0].hp + '/' + pkPlayers[1].hp);

  /* ---------- 3. 两人都答错 / 没答：谁都不掉血 ---------- */
  pkNextRound();
  forceLive();
  press(0, false);
  press(1, false);
  ok('两人都答错 → 都不挨打', pkPlayers[0].hp === hp0 && pkPlayers[1].hp === hp1,
    pkPlayers[0].hp + '/' + pkPlayers[1].hp);
  ok('没人答对时结算面板明说', (q('#pkResult').textContent || '').indexOf('没人答对') >= 0);

  /* ---------- 4. 一直答错的人会被打倒 ---------- */
  /* 先把局数和血量重置：前面已经用掉了几题，不重置会撞上「题答完了」提前结束 */
  pkResetStats();
  buildPkPads();
  pkStartRound();
  ok('重置后又是满血', pkPlayers.every(p => p.hp === PK_HP_MAX));
  let guard = 0;
  while (pkPlayers[1].hp > 0 && guard++ < 8) {
    forceLive();
    press(0, true);
    press(1, false);
    if (pkPlayers[1].hp > 0) pkNextRound();
  }
  ok('血扣完就倒下', pkPlayers[1].hp === 0, pkPlayers[1].hp);
  ok('倒下的格子加了 down 标记', q('#pkPad1').classList.contains('down'));
  ok('倒下的人状态显示「倒下了」', (q('#pkPadStatus1').textContent || '').indexOf('倒下') >= 0,
    q('#pkPadStatus1').textContent);
  ok('只剩一个人站着就提前收官', pkOver === true);
  ok('翻页按钮变成「看结果」', (q('#pkNext').textContent || '').indexOf('看结果') >= 0,
    q('#pkNext').textContent);

  /* ---------- 5. 最终排名按剩余血量 ---------- */
  openPkResult();
  const modal = q('#pkModalCard').textContent || '';
  ok('结果弹窗出来且写明获胜者', modal.indexOf('获胜') >= 0, modal.slice(0, 40));
  ok('结果里带剩余血量', modal.indexOf('剩 0 血') >= 0 && modal.indexOf('剩 ' + PK_HP_MAX + ' 血') >= 0,
    modal.slice(0, 80));
  q('#pkExit').click();

  /* ---------- 6. 三人局：一人答对，另外两人各掉 20 ---------- */
  pkPlayers.push(pkNewPlayer());
  buildPkPads();
  pkResetStats();
  pkStartRound();
  ok('三人局：每人都是满血', pkPlayers.every(p => p.hp === PK_HP_MAX));
  forceLive();
  press(0, true);      /* 只有玩家1 答对 */
  press(1, false);
  press(2, false);
  ok('三人局：答对的人掉别人 20 血', pkPlayers[0].hp === PK_HP_MAX, pkPlayers[0].hp);
  ok('三人局：两个没答对的人都掉 20', pkPlayers[1].hp === PK_HP_MAX - PK_HIT &&
    pkPlayers[2].hp === PK_HP_MAX - PK_HIT,
    pkPlayers.map(p => p.hp).join('/'));

  /* ---------- 7. 倒地的人不能再出手 ---------- */
  pkPlayers[2].hp = 0;
  renderPkStatus();
  pkRace.resolved = false;
  pkRace.live = true;
  pkRace.done = pkPlayers.map(() => null);
  pkResetPads();                 /* 真实流程里新一题会先清按键痕迹 */
  renderPkStatus();
  pkSetKeysEnabled(true);
  const keyDown = document.querySelector('#pkPads .pk-key[data-p="2"]');
  ok('倒下的人按键是禁用的', !!keyDown && keyDown.disabled === true, keyDown ? keyDown.disabled : 'null');
  const keyLive = document.querySelector('#pkPads .pk-key[data-p="0"]');
  ok('站着的人还能按', !!keyLive && keyLive.disabled === false, keyLive ? keyLive.disabled : 'null');
} catch (e) {
  out.push('FAIL 脚本异常 :: ' + (e && e.message) + ' @ ' + (e && e.stack ? e.stack.split('\n')[1] : ''));
}

if (errs.length) out.push.apply(out, errs);
document.getElementById('__out').textContent = out.join('\n');
