/* 竖式对战自测（竖式练习台）：
   规则「横向最多 4 人，各自做自己的竖式，填完一整道就打其他所有人 20 血，
   血扣完倒下，只剩一人或时间到就出结果」。 */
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

/* 让第 pi 位把手上这道竖式一路填对（填完会自动发下一道） */
function finishOne(pi) {
  var pl = vPk.players[pi];
  if (!pl || !pl.p) return false;
  var before = pl.done;
  var guard = 0;
  while (guard++ < 40) {
    var s = pl.p.slots[pl.st.idx];
    if (!s) break;
    var ans = s.opts.indexOf(s.ans);
    vPkAnswer(pi, ans);
    if (pl.done > before) return true;
  }
  return false;
}

try {
  /* ---------- 1. 开关与人数 ---------- */
  ok('一开始没有开 PK', vPk.on === false);
  vPkToggle();
  ok('点 ⚔️ 进入竖式对战', vPk.on === true);
  ok('默认 2 人对战', vPk.players.length === 2, vPk.players.length);
  ok('每人满血 100', vPk.players.every(p => p.hp === VPK_HP),
    vPk.players.map(p => p.hp).join('/'));
  ok('面板渲染出 2 栏', document.querySelectorAll('#vPkPanels .vpp').length === 2,
    document.querySelectorAll('#vPkPanels .vpp').length);
  ok('每栏都有血条', document.querySelectorAll('#vPkPanels .vpp-hpbar').length === 2);
  ok('每栏都有竖式格子', document.querySelectorAll('#vPkPanels .vpp-stage .vs-cell').length > 0,
    document.querySelectorAll('#vPkPanels .vpp-stage .vs-cell').length);
  ok('规则里写了玩法', (q('#vpRule').textContent || '').indexOf('100 点血') >= 0,
    q('#vpRule').textContent);

  /* 切 4 人 */
  q('.vp-cnt[data-n="4"]').click();
  ok('切到 4 人：4 栏', vPk.players.length === 4 &&
    document.querySelectorAll('#vPkPanels .vpp').length === 4,
    vPk.players.length);
  ok('切人数后血量重置为满', vPk.players.every(p => p.hp === VPK_HP));
  ok('人数按钮有选中态', q('.vp-cnt[data-n="4"]').classList.contains('on'));

  /* 回到 2 人方便后面算伤害 */
  q('.vp-cnt[data-n="2"]').click();
  ok('切回 2 人', vPk.players.length === 2);

  /* ---------- 2. 填错不扣血 ---------- */
  var wrongBefore = vPk.players[1].hp;
  var s0 = vPk.players[0].p.slots[0];
  var wrongIdx = (s0.opts.indexOf(s0.ans) + 1) % s0.opts.length;
  vPkAnswer(0, wrongIdx);
  ok('填错不扣对手血', vPk.players[1].hp === wrongBefore, vPk.players[1].hp);
  /* 2026-12-08 加的新规则：填错自己掉 VPK_MISS 血（对手不掉） */
  ok('填错自己掉 ' + VPK_MISS + ' 血', vPk.players[0].hp === VPK_HP - VPK_MISS, vPk.players[0].hp);
  ok('填错有提示', (vPk.players[0].msg || '').indexOf('✘') === 0, vPk.players[0].msg);

  /* ---------- 3. 填完一整道 = 攻击 ---------- */
  var hp1Before = vPk.players[1].hp;
  var okFill = finishOne(0);
  ok('能把一道竖式填完', okFill === true);
  ok('填完一道：对手掉 ' + VPK_HIT + ' 血', vPk.players[1].hp === hp1Before - VPK_HIT,
    vPk.players[1].hp);
  ok('填完一道：自己不再额外掉血', vPk.players[0].hp === VPK_HP - VPK_MISS, vPk.players[0].hp);
  ok('填完后自动发下一道', vPk.players[0].st.idx === 0, vPk.players[0].st.idx);
  ok('提示里写了打掉多少血', (vPk.players[0].msg || '').indexOf(String(VPK_HIT)) >= 0,
    vPk.players[0].msg);
  var doneCnt = vPk.players[0].done;
  ok('记录填完了几道', doneCnt === 1, doneCnt);

  /* ---------- 4. 血量条与数字跟着变 ---------- */
  var bar1 = document.querySelectorAll('#vPkPanels .vpp-hpbar i')[1];
  ok('对手血条宽度变成 80%', !!bar1 && (bar1.style.width || '').indexOf('80') === 0,
    bar1 ? bar1.style.width : 'null');
  var hpTxt = document.querySelectorAll('#vPkPanels .vpp-hp b')[1];
  ok('对手血量数字显示 80', hpTxt && hpTxt.textContent === '80', hpTxt ? hpTxt.textContent : 'null');

  /* ---------- 5. 打到 0 血：倒下、按键消失 ---------- */
  var guard = 0;
  while (vPk.players[1].hp > 0 && guard++ < 8) finishOne(0);
  ok('血扣完就倒下', vPk.players[1].hp === 0, vPk.players[1].hp);
  ok('倒下的那一栏加 down 标记', document.querySelectorAll('#vPkPanels .vpp')[1].classList.contains('down'));
  ok('倒下后没有作答按钮', document.querySelectorAll('#vPkPanels .vpp')[1].querySelectorAll('.vpp-opt').length === 0);
  ok('倒下后显示「倒下」', (document.querySelectorAll('#vPkPanels .vpp')[1].textContent || '').indexOf('倒下') >= 0);

  /* ---------- 6. 只剩一人 → 结束并宣布赢家 ---------- */
  ok('只剩一人就结束', vPk.over === true);
  ok('宣布赢家', vPk.winner === 0, vPk.winner);
  ok('规则栏写了赢家和血量', (q('#vpRule').textContent || '').indexOf('赢') >= 0,
    q('#vpRule').textContent);
  ok('赢家那一栏高亮', document.querySelectorAll('#vPkPanels .vpp')[0].classList.contains('win'));

  /* ---------- 7. 倒下的人按不动 ---------- */
  var optBtn = document.querySelector('#vPkPanels .vpp .vpp-opt');
  ok('结束后没有任何作答按钮残余', document.querySelectorAll('#vPkPanels .vpp-opt').length === 0,
    document.querySelectorAll('#vPkPanels .vpp-opt').length);

  /* ---------- 8. 时间到：按血量判胜负 ---------- */
  vPkStart(3);
  ok('重开 3 人', vPk.players.length === 3);
  vPk.players[0].hp = 80;
  vPk.players[1].hp = 60;
  vPk.players[2].hp = 40;
  vPk.players[0].done = 2;
  vPk.players[1].done = 6;
  vPk.players[2].done = 1;
  vPk.endAt = Date.now() - 1000;     /* 假装时间到了 */
  vPkTick();
  ok('时间到会结算', vPk.over === true);
  ok('时间到按血量判赢（玩家1 80 血最多）', vPk.winner === 0, vPk.winner);

  /* 血量相同看填完几道 */
  vPkStart(2);
  vPk.players[0].hp = 60; vPk.players[0].done = 1;
  vPk.players[1].hp = 60; vPk.players[1].done = 4;
  vPk.endAt = Date.now() - 1000;
  vPkTick();
  ok('血量相同 → 比填完几道（玩家2 填得多）', vPk.winner === 1, vPk.winner);

  /* ---------- 9. 退出 PK 要收干净 ---------- */
  vPkToggle();
  ok('退出 PK', vPk.on === false);
  ok('退出后面板清空', (q('#vPkPanels').innerHTML || '') === '' &&
    q('#vPkBar').style.display === 'none');
  ok('退出后页面恢复单人布局', !document.body.classList.contains('vpk'));

  info('每道竖式的格子数（入门档 3、熟练档 7）会直接影响节奏，老师可按档位选');
} catch (e) {
  out.push('FAIL 脚本异常 :: ' + (e && e.message) + ' @ ' + (e && e.stack ? e.stack.split('\n')[1] : ''));
}

if (errs.length) out.push.apply(out, errs);
/* ---------- PKFX 引擎接入（攻击特效 / 血条抖闪 / 倒地震颤 / 回血） ---------- */
/* 前面测完已经把 PK 停下了，这里重新开一局再看面板 */
if (!vPk.on) vPkStart(2);
ok('竖式：重新开局成功', vPk.on === true && vPk.players.length === 2, vPk.players.length);
var apiNeeded = ['strike', 'bar', 'heal', 'death', 'charge', 'setNote', 'mute'];
ok('竖式：装了 PKFX 引擎', !!window.PKFX);
ok('竖式：引擎 API 齐（含 mute）',
  !!window.PKFX && apiNeeded.every(function (k) { return typeof window.PKFX[k] === 'function'; }),
  window.PKFX ? apiNeeded.filter(function (k) { return typeof window.PKFX[k] !== 'function'; }).join(',') : '无引擎');
ok('竖式：血条外壳带 pkfx-bar',
  document.querySelectorAll('#vPkPanels .vpp-hpbar.pkfx-bar').length === vPk.players.length,
  document.querySelectorAll('#vPkPanels .vpp-hpbar.pkfx-bar').length);
ok('竖式：血条里是 <i> 填充', !!document.querySelector('#vPkPanels .vpp-hpbar > i'));

document.getElementById('__out').textContent = out.join('\n');
