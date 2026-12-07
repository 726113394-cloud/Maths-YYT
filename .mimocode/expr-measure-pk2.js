(function () {
  function b(sel) {
    var el = document.querySelector(sel);
    if (!el) return null;
    var r = el.getBoundingClientRect();
    return [Math.round(r.top), Math.round(r.bottom), Math.round(r.height), Math.round(r.width),
            Math.round(el.scrollHeight)];
  }
  return {
    vh: window.innerHeight,
    doc: document.documentElement.scrollHeight,
    overflow: document.documentElement.scrollHeight - window.innerHeight,
    side: b('.pk-side-next'),
    hp: b('#pkHpStrip'),
    result: b('#pkResult'),
    next: b('.pk-next-box'),
    bar: b('.pk-bar'),
    q: b('.card.problem'),
    opts: b('#pkOpts'),
    pads: b('#pkPads'),
    pad0: b('#pkPad0'),
    keys0: b('#pkPad0 .pk-keys'),
    key00: b('#pkPad0 .pk-key'),
    opt0: b('#pkOpts .pk-opt'),
    nextBtn: b('#pkNext')
  };
})();
