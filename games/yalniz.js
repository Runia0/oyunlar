// Yalnız Taş — taşların üzerinden atlayarak tek taş bırak (peg solitaire)
(function () {
  'use strict';
  var N = 7;
  function valid(i) { var r = Math.floor(i / N), c = i % N; return (r >= 2 && r <= 4) || (c >= 2 && c <= 4); }

  R.register({
    id: 'yalniz', name: 'Yalnız Taş', icon: '⚪', color: '#bcaaa4', desc: 'Tek taş bırak', cat: 'bulmaca',
    bestText: function () { var b = R.best('yalniz'); return b === null ? '' : 'En az ' + b + ' taş'; },
    start: function (stage) {
      var sz = R.size();
      var cs = Math.floor(Math.min(sz.w - 20, sz.h - 90, 420) / N);
      var box = R.el('div', 'gridbox pegs');
      box.style.width = box.style.height = cs * N + 'px';
      var els = [];
      for (var i = 0; i < N * N; i++) {
        var e = R.el('div', 'cell');
        if (!valid(i)) e.style.display = 'none';
        e.setAttribute('data-i', i);
        e.style.width = e.style.height = (cs - 8) + 'px';
        R.setTransform(e, (i % N) * cs + 4, Math.floor(i / N) * cs + 4);
        box.appendChild(e); els.push(e);
      }
      var row = R.el('div', 'row mt');
      var undoB = R.el('button', 'btn sm ghost', '↶ Geri'), newB = R.el('button', 'btn sm', 'Yeniden');
      row.appendChild(undoB); row.appendChild(newB);
      stage.appendChild(box); stage.appendChild(row);
      var b, sel, hist;

      function reset() {
        b = []; for (var k = 0; k < N * N; k++) b.push(valid(k) && k !== 24 ? 1 : 0);
        sel = -1; hist = []; render();
      }
      function count() { var n = 0; b.forEach(function (v) { n += v; }); return n; }
      function targets(i) {
        var out = [], r = Math.floor(i / N), c = i % N;
        [[0, 1], [1, 0], [0, -1], [-1, 0]].forEach(function (d) {
          var r1 = r + d[0], c1 = c + d[1], r2 = r + d[0] * 2, c2 = c + d[1] * 2;
          if (r2 < 0 || r2 >= N || c2 < 0 || c2 >= N) return;
          var m = r1 * N + c1, t = r2 * N + c2;
          if (valid(t) && b[m] && !b[t]) out.push({ t: t, m: m });
        });
        return out;
      }
      function anyMove() { for (var k = 0; k < N * N; k++) if (b[k] && targets(k).length) return true; return false; }
      function render() {
        var tg = sel >= 0 ? targets(sel).map(function (x) { return x.t; }) : [];
        for (var k = 0; k < N * N; k++) {
          if (!valid(k)) continue;
          els[k].className = 'cell' + (b[k] ? ' on' : '') + (k === sel ? ' sel' : '') + (tg.indexOf(k) >= 0 ? ' tgt' : '');
        }
        undoB.disabled = !hist.length;
        R.status('Taş ' + count() + '<br>En iyi ' + (R.best('yalniz') || '-'));
      }
      function tap(i) {
        if (R.overlayOpen()) return;
        if (b[i]) { sel = sel === i ? -1 : i; render(); return; }
        if (sel < 0) return;
        var mv = targets(sel).filter(function (x) { return x.t === i; })[0];
        if (!mv) return;
        hist.push(b.slice());
        b[sel] = 0; b[mv.m] = 0; b[i] = 1; sel = -1;
        R.beep(520, 0.05, 'triangle', 0.04);
        render();
        if (!anyMove()) {
          var n = count(), best = R.best('yalniz', n, true);
          var perfect = n === 1 && b[24];
          R.timeout(function () {
            R.overlay(n === 1 ? (perfect ? 'Mükemmel! 🏆' : 'Tek taş! 🎉') : 'Hamle kalmadı', '<b>' + n + '</b> taş kaldı · En iyi: ' + best +
              (n === 1 && !perfect ? '<br>Ustalık: son taşı tam ortada bırak.' : ''), [
              { label: '↶ Geri al', ghost: true, fn: function () { undoB.click(); } }, { label: 'Yeniden', fn: reset }]);
          }, 300);
        }
      }
      R.tap(box, function (t) { var v = t && t.getAttribute && t.getAttribute('data-i'); if (v !== null && v !== undefined) tap(+v); });
      undoB.addEventListener('click', function () { if (hist.length) { b = hist.pop(); sel = -1; render(); } }, false);
      newB.addEventListener('click', reset, false);
      reset();
    }
  });
})();
