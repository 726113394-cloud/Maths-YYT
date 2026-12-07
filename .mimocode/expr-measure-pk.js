(function () {
  function box(sel) {
    var el = document.querySelector(sel);
    if (!el) return null;
    var r = el.getBoundingClientRect();
    var cs = getComputedStyle(el);
    return {
      top: Math.round(r.top), bottom: Math.round(r.bottom),
      h: Math.round(r.height), w: Math.round(r.width),
      disp: cs.display, scrollH: el.scrollHeight
    };
  }
  var vh = window.innerHeight;
  var out = {
    viewport: { w: window.innerWidth, h: vh },
    docScrollH: document.documentElement.scrollHeight,
    overflowPx: document.documentElement.scrollHeight - vh,
    blocks: {}
  };
  ['.pk-bar', '.card.problem', '#qtext', '#pkRace', '#pkOpts', '.pk-race-timer',
   '#pkPads', '.pk-pad', '.pk-side-next', '#pkResult', '.nav', '.wrap', '#goalBar'].forEach(function (s) {
    out.blocks[s] = box(s);
  });
  /* 最底下那颗玩家格的按键是否在屏外 */
  var pads = document.querySelectorAll('.pk-pad');
  if (pads.length) {
    var last = pads[pads.length - 1].getBoundingClientRect();
    var keys = pads[pads.length - 1].querySelector('.pk-keys').getBoundingClientRect();
    out.lastPad = { top: Math.round(last.top), bottom: Math.round(last.bottom) };
    out.lastKeys = { top: Math.round(keys.top), bottom: Math.round(keys.bottom), offscreen: keys.bottom > vh };
  }
  out.padCount = pads.length;
  out.scrollY = window.scrollY;
  return out;
})();
