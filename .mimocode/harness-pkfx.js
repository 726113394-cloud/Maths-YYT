/* 对战特效自测：小剑 / 弓箭 / 法杖
   1) pkStrike 三种武器各生成对应的动画节点，命中出闪光和掉血数字
   2) 动画节点会自己清理掉，不会越堆越多
   3) 关掉动效（data-motion=off）时什么都不生成
   4) 两个 PK 真的会调用它：大屏结算、局域网打中/被击中 */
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
var sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
var fx = function () { return document.getElementById('pkvFx'); };
var cnt = function (sel) { return fx() ? fx().querySelectorAll(sel).length : 0; };
/* 等特效层彻底清空：动画时长不一，靠固定 sleep 容易踩在中间 */
async function waitClear(max) {
  var t = 0;
  while (cnt('.pkv-item') > 0 && t < (max || 3000)) { await sleep(60); t += 60; }
  return cnt('.pkv-item') === 0;
}

function finish() {
  if (errs.length) out.push.apply(out, errs);
  document.getElementById('__out').textContent = out.join('\n');
}

/* 一个假的起点/终点，让 pkStrike 有东西可量 */
function makeBox(id, left, top) {
  var d = document.createElement('div');
  d.id = id;
  d.style.cssText = 'position:fixed;left:' + left + 'px;top:' + top + 'px;width:120px;height:60px;';
  document.body.appendChild(d);
  return d;
}

/* 2026-12-08：模块里又装了一个 PKFX 特效引擎，pkStrike 会优先交给它。
   本文件测的是「没装 PKFX 时」自带的 pkv 兜底实现，所以先把它摘掉；
   末尾再原样装回去，另外验一条「有 PKFX 时确实交出去」。 */
var _PKFX_SAVED = window.PKFX;
/* var 声明的全局删不掉（delete 返回 false），直接置空即可 —— pkStrike 判的是 window.PKFX */
window.PKFX = undefined;

(async function () {
  try {
    document.documentElement.dataset.motion = 'on';
    /* 无头环境里 detectPerf 会判成 low，低配档按设计要省掉闪光；
       这里强制 high 才测得到完整效果 */
    document.documentElement.dataset.perf = 'high';
    var A = makeBox('fxA', 60, 120);
    var B = makeBox('fxB', 420, 360);

    /* ---------- 1. 三种武器 ---------- */
    ok('一开始没有特效层', !fx());
    pkStrike(A, B, 0, 20);
    ok('小剑：生成剑身', cnt('.pkv-sword') === 1, cnt('.pkv-sword'));
    ok('小剑：参数里带了起点终点',
      (fx().querySelector('.pkv-sword').style.getPropertyValue('--x1') || '').indexOf('px') > 0,
      fx().querySelector('.pkv-sword').style.getPropertyValue('--x1'));
    await sleep(320);
    ok('小剑：命中出三道剑气', cnt('.pkv-slash') === 3, cnt('.pkv-slash'));
    ok('小剑：命中出闪光', cnt('.pkv-flash') >= 1);
    ok('小剑：出掉血数字', (q('.pkv-dmg') || {}).textContent === '−20',
      (q('.pkv-dmg') || {}).textContent);
    ok('小剑：被打的东西在抖', B.classList.contains('pk-hit-shake'));

    var c1 = await waitClear();
    ok('特效节点会自己清理（剑）', cnt('.pkv-sword') === 0 && cnt('.pkv-slash') === 0 &&
      cnt('.pkv-dmg') === 0 && c1, cnt('.pkv-item'));

    pkStrike(A, B, 1, 20);
    ok('弓箭：生成箭', cnt('.pkv-arrow') === 1);
    ok('弓箭：按连线方向转了角度',
      Math.abs(parseFloat(fx().querySelector('.pkv-arrow').style.getPropertyValue('--ang'))) > 1,
      fx().querySelector('.pkv-arrow').style.getPropertyValue('--ang'));
    await sleep(380);
    ok('弓箭：命中后箭插住再淡出', cnt('.pkv-stuck') === 1, cnt('.pkv-stuck'));
    ok('弓箭：出掉血数字', (q('.pkv-dmg') || {}).textContent === '−20');
    var c2 = await waitClear();
    ok('特效节点会自己清理（箭）', cnt('.pkv-arrow') === 0 && cnt('.pkv-stuck') === 0 && c2);

    pkStrike(A, B, 2, 20);
    ok('法杖：生成雷', cnt('.pkv-bolt') === 1);
    ok('法杖：雷有折线路径',
      (fx().querySelector('.pkv-bolt path') || {}).getAttribute &&
      fx().querySelector('.pkv-bolt path').getAttribute('d').split('L').length >= 6,
      fx().querySelector('.pkv-bolt path').getAttribute('d').slice(0, 24));
    await sleep(220);
    ok('法杖：出闪光和掉血数字', cnt('.pkv-flash') >= 1 && (q('.pkv-dmg') || {}).textContent === '−20');
    var c3 = await waitClear();
    ok('特效节点会自己清理（雷）', cnt('.pkv-bolt') === 0 && c3, cnt('.pkv-item'));

    /* 文字伤害（比如「打倒」）也要能播 */
    pkStrike(A, B, 'sword', '打倒');
    await sleep(260);
    ok('伤害文字可以是中文', (q('.pkv-dmg') || {}).textContent === '打倒');
    await waitClear();

    /* ---------- 2. 关掉动效就什么都不放 ---------- */
    document.documentElement.dataset.motion = 'off';
    pkStrike(A, B, 0, 20);
    ok('关掉动效后不生成任何特效', cnt('.pkv-item') === 0, cnt('.pkv-item'));
    document.documentElement.dataset.motion = 'on';
    /* 无头环境里 detectPerf 会判成 low，低配档按设计要省掉闪光；
       这里强制 high 才测得到完整效果 */
    document.documentElement.dataset.perf = 'high';

    /* ---------- 3. 武器图标 ---------- */
    ok('玩家各自的武器图标：0/1/2 循环',
      pkvWeaponOf(0) === 'sword' && pkvWeaponOf(1) === 'bow' && pkvWeaponOf(2) === 'staff' &&
      pkvWeaponOf(3) === 'sword',
      [0, 1, 2, 3].map(pkvWeaponOf).join(','));
    ok('武器图标 html 带类名', pkvGlyph(0).indexOf('pk-weapon') > 0, pkvGlyph(0));

    await waitClear();
    /* ---------- 4. 大屏 PK 真的会播 ---------- */
    selectedUnits = ['除法'];
    formSel = ['base', 'choice', 'judge'];
    syncUnitUI();
    setPkMode(true);
    ok('大屏对战：玩家格上有武器图标',
      document.querySelectorAll('#pkPads .pk-weapon').length === pkPlayers.length,
      document.querySelectorAll('#pkPads .pk-weapon').length);
    /* 每人一卡：各答各的题，都答完才收官 */
    pkRace.live = true;
    pkRace.startedAt = Date.now();
    pkRace.endsAt = Date.now() + 86400000;
    pkRace.padEnds = pkPlayers.map(function () { return Date.now() + 10000; });
    pkSetKeysEnabled(true);
    pkAnswer(0, pkRace.optsArr[0].answer);      /* 玩家1 答对 → 由他出手 */
    pkAnswer(1, (pkRace.optsArr[1].answer + 1) % pkRace.optsArr[1].options.length);  /* 玩家2 答错 */
    /* 特效是 setTimeout(90 * j) 排的队，等一小会儿再看 */
    await sleep(200);
    ok('大屏对战：结算后播了攻击特效', cnt('.pkv-item') > 0, cnt('.pkv-item'));
    /* 武器现在是每局随机（老师 2026-12-07：每次都随机），能看出是哪一件就行 */
    ok('大屏对战：播的是某一件武器的动作',
      cnt('.pkv-sword') + cnt('.pkv-arrow') + cnt('.pkv-bolt') >= 1,
      '剑' + cnt('.pkv-sword') + ' 箭' + cnt('.pkv-arrow') + ' 雷' + cnt('.pkv-bolt'));
    var c4 = await waitClear();
    ok('大屏对战：特效自己清干净', c4, cnt('.pkv-item'));
    setPkMode(false);

    await waitClear();
    /* ---------- 5. 局域网 PK 真的会播 ---------- */
    q('#p2pBtn').click();
    p2p.themId = '对手甲';
    p2p.phase = 'pick';
    p2pRender();
    p2pBegin('除法', 20260101, false);
    ok('局域网：我的武器随机分配', p2p.myW >= 0 && p2p.myW <= 2, p2p.myW);
    ok('局域网：两侧名字带武器图标',
      document.querySelectorAll('.p2p-bar-h .pk-weapon').length === 2,
      document.querySelectorAll('.p2p-bar-h .pk-weapon').length);
    var c0 = p2p.qs[p2p.idx];
    p2pAnswer(c0.answer);          /* 我答对 → 我打对手 */
    ok('局域网：打中对手会播特效', cnt('.pkv-item') > 0, cnt('.pkv-item'));
    var c5 = await waitClear();
    ok('局域网：特效自己清干净', c5, cnt('.pkv-item'));
    /* 对手答对 → 打到我 */
    onP2pMsg({ t: 'p', i: 1, ok: true, hp: 100, w: 2 });
    ok('局域网：被击中会播对手的武器（法杖）',
      cnt('.pkv-bolt') === 1, cnt('.pkv-bolt'));
    ok('局域网：记下对手用的是法杖', p2p.themW === 2, p2p.themW);
    var c6 = await waitClear();
    ok('局域网：特效清干净（雷）', c6, cnt('.pkv-item'));
    q('#p2pExitBtn').click();

    /* ---------- 6. 装了 PKFX 时，pkStrike 交给它 ---------- */
    window.PKFX = _PKFX_SAVED;
    if (window.PKFX && window.PKFX.strike) {
      pkStrike(A, B, 'sword', 20);
      await sleep(500);
      ok('装了 PKFX 时 pkStrike 交给它（走 pkfxFx，不再自己画 pkv）',
        !!document.getElementById('pkfxFx') && cnt('.pkv-item') === 0,
        'pkfxFx=' + !!document.getElementById('pkfxFx') + ' pkv=' + cnt('.pkv-item'));
    } else {
      info('这一版没有 PKFX，跳过「交给它」那条');
    }

    info('低配机（data-perf=low）会省掉闪光，只留主体攻击动作');
  } catch (e) {
    out.push('FAIL 脚本异常 :: ' + (e && e.message) + ' @ ' + (e && e.stack ? e.stack.split('\n')[1] : ''));
  }
  finish();
})();
