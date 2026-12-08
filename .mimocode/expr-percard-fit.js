(function () {
  function b(sel) {
    var el = document.querySelector(sel);
    if (!el) return null;
    var r = el.getBoundingClientRect();
    var cs = getComputedStyle(el);
    return { top: Math.round(r.top), bottom: Math.round(r.bottom), h: Math.round(r.height), disp: cs.display };
  }
  return {
    vh: window.innerHeight,
    doc: document.documentElement.scrollHeight,
    body: document.body.scrollHeight,
    bar: b('#pkBar'),
    page: b('#page-practice'),
    practice: b('#practiceBody'),
    race: b('#pkRace'),
    opts: b('#pkOpts'),
    pads: b('#pkPads'),
    pad0: b('#pkPad0'),
    qCard: b('.card.problem'),
    side: b('.pk-side-next'),
    optRow: b('#pkOpts'),
    gridRows: getComputedStyle(document.getElementById('page-practice')).gridTemplateRows,
    raceClass: (document.getElementById('pkRace') || {}).className
  };
})();
