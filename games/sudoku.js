// Sudoku — tek çözümlü bulmaca üretici
(function () {
  'use strict';
  var LEVELS = [
    { id: 'kolay', name: 'Kolay', holes: 38 },
    { id: 'orta', name: 'Orta', holes: 46 },
    { id: 'zor', name: 'Zor', holes: 53 }
  ];

  // Bit maskeli hızlı çözüm sayıcı (en fazla 2 çözüm arar)
  function countSolutions(g, limit) {
    var rows = [0, 0, 0, 0, 0, 0, 0, 0, 0], cols = rows.slice(), boxes = rows.slice(), i, v, bit;
    for (i = 0; i < 81; i++) {
      v = g[i];
      if (v) {
        bit = 1 << v;
        var r = Math.floor(i / 9), c = i % 9, b = Math.floor(r / 3) * 3 + Math.floor(c / 3);
        rows[r] |= bit; cols[c] |= bit; boxes[b] |= bit;
      }
    }
    var count = 0;
    function solve() {
      var best = -1, bestMask = 0, bestN = 10;
      for (var k = 0; k < 81; k++) {
        if (g[k]) continue;
        var r2 = Math.floor(k / 9), c2 = k % 9, b2 = Math.floor(r2 / 3) * 3 + Math.floor(c2 / 3);
        var mask = ~(rows[r2] | cols[c2] | boxes[b2]) & 0x3FE;
        var n = 0, m = mask;
        while (m) { m &= m - 1; n++; }
        if (n < bestN) { bestN = n; best = k; bestMask = mask; if (n <= 1) break; }
      }
      if (best < 0) { count++; return count >= limit; }
      if (bestN === 0) return false;
      var r3 = Math.floor(best / 9), c3 = best % 9, b3 = Math.floor(r3 / 3) * 3 + Math.floor(c3 / 3);
      for (var d = 1; d <= 9; d++) {
        var bt = 1 << d;
        if (!(bestMask & bt)) continue;
        g[best] = d; rows[r3] |= bt; cols[c3] |= bt; boxes[b3] |= bt;
        var stop = solve();
        g[best] = 0; rows[r3] &= ~bt; cols[c3] &= ~bt; boxes[b3] &= ~bt;
        if (stop) return true;
      }
      return false;
    }
    solve();
    return count;
  }

  function generate(holes) {
    // Hazır desenden karıştırarak tam çözüm üret
    var digits = R.shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    function order() {
      var bands = R.shuffle([0, 1, 2]), out = [];
      bands.forEach(function (b) { R.shuffle([0, 1, 2]).forEach(function (x) { out.push(b * 3 + x); }); });
      return out;
    }
    var rs = order(), cs = order(), sol = [];
    for (var r = 0; r < 9; r++) for (var c = 0; c < 9; c++) {
      var rr = rs[r], cc = cs[c];
      sol.push(digits[(3 * (rr % 3) + Math.floor(rr / 3) + cc) % 9]);
    }
    var puz = sol.slice(), removed = 0;
    var idx = R.shuffle((function () { var a = []; for (var i = 0; i < 81; i++) a.push(i); return a; })());
    for (var k = 0; k < 81 && removed < holes; k++) {
      var i2 = idx[k], keep = puz[i2];
      puz[i2] = 0;
      if (countSolutions(puz.slice(), 2) !== 1) puz[i2] = keep;
      else removed++;
    }
    return { sol: sol, puz: puz };
  }

  R.register({
    id: 'sudoku', name: 'Sudoku', icon: '🔟', color: '#64b5f6', desc: '1–9 rakam bulmacası',
    bestText: function () {
      var b = R.best('sudoku.kolay');
      return b === null ? '' : 'Kolay: ' + R.fmtTime(b);
    },
    start: function (stage) {
      var sz = R.size();
      var cs = Math.floor(Math.min((sz.w - 14) / 9, (sz.h - 130) / 9, 46));
      var G = cs * 9 + 4;
      var L, sol, puz, cur, notes, sel = -1, noteMode = false, mistakes, t0, timer = 0, playing = false;

      var box = R.el('div', 'gridbox sudoku');
      box.style.width = box.style.height = G + 'px';
      var els = [];
      for (var i = 0; i < 81; i++) {
        var e = R.el('div', 'cell');
        e.setAttribute('data-i', i);
        var r = Math.floor(i / 9), c = i % 9;
        e.style.width = e.style.height = (cs - 1) + 'px';
        e.style.fontSize = Math.round(cs * 0.58) + 'px';
        R.setTransform(e, 1 + c * cs + Math.floor(c / 3) + (c >= 3 ? 0 : 0), 1 + r * cs + Math.floor(r / 3));
        box.appendChild(e);
        els.push(e);
      }
      var pad = R.el('div', 'row numpad mt');
      var nums = [];
      for (var n = 1; n <= 9; n++) {
        var b = R.el('button', 'btn ghost', String(n));
        b.setAttribute('data-n', n);
        b.style.width = Math.min(40, Math.floor((sz.w - 8) / 9) - 4) + 'px';
        pad.appendChild(b);
        nums.push(b);
      }
      var tools = R.el('div', 'row mt');
      var noteBtn = R.el('button', 'btn sm ghost', '✏️ Not');
      var delBtn = R.el('button', 'btn sm ghost', '⌫ Sil');
      var newBtn = R.el('button', 'btn sm', 'Yeni');
      tools.appendChild(noteBtn); tools.appendChild(delBtn); tools.appendChild(newBtn);
      stage.appendChild(box); stage.appendChild(pad); stage.appendChild(tools);

      function peers(a, b2) {
        var ra = Math.floor(a / 9), ca = a % 9, rb = Math.floor(b2 / 9), cb = b2 % 9;
        return ra === rb || ca === cb || (Math.floor(ra / 3) === Math.floor(rb / 3) && Math.floor(ca / 3) === Math.floor(cb / 3));
      }
      function render() {
        var sv = sel >= 0 ? cur[sel] : 0;
        for (var k = 0; k < 81; k++) {
          var cls = 'cell';
          if (puz[k]) cls += ' given';
          if (k === sel) cls += ' sel';
          else if (sv && cur[k] === sv) cls += ' same';
          else if (sel >= 0 && peers(k, sel)) cls += ' peer';
          if (cur[k] && !puz[k] && cur[k] !== sol[k]) cls += ' bad';
          els[k].className = cls;
          if (cur[k]) els[k].innerHTML = cur[k];
          else if (notes[k].length) {
            var h = '<div class="notes">';
            for (var d = 1; d <= 9; d++) h += '<span>' + (notes[k].indexOf(d) >= 0 ? d : '') + '</span>';
            els[k].innerHTML = h + '</div>';
          } else els[k].innerHTML = '';
        }
        // tamamlanan rakamları soluklaştır
        for (var q = 1; q <= 9; q++) {
          var cnt = 0;
          for (k = 0; k < 81; k++) if (cur[k] === q && cur[k] === sol[k]) cnt++;
          nums[q - 1].disabled = cnt >= 9;
        }
        status();
      }
      function status() {
        R.status((L ? L.name : '') + ' ⏱ ' + R.fmtTime(timer) + '<br>Hata ' + (mistakes || 0));
      }
      function put(d) {
        if (!playing || sel < 0 || puz[sel]) return;
        if (noteMode) {
          if (cur[sel]) return;
          var ix = notes[sel].indexOf(d);
          if (ix >= 0) notes[sel].splice(ix, 1); else notes[sel].push(d);
        } else {
          cur[sel] = cur[sel] === d ? 0 : d;
          if (cur[sel]) {
            notes[sel] = [];
            if (cur[sel] !== sol[sel]) { mistakes++; R.beep(160, 0.15, 'square', 0.04); }
            else {
              R.beep(620, 0.06, 'triangle', 0.04);
              // aynı satır/sütun/kutudaki notlardan bu rakamı sil
              for (var k = 0; k < 81; k++) if (peers(k, sel)) {
                var j = notes[k].indexOf(d);
                if (j >= 0) notes[k].splice(j, 1);
              }
            }
          }
        }
        render(); save(); checkWin();
      }
      function checkWin() {
        for (var k = 0; k < 81; k++) if (cur[k] !== sol[k]) return;
        playing = false;
        R.store.set('sudoku.state', null);
        var best = R.best('sudoku.' + L.id, timer, true);
        R.beep(880, 0.3, 'triangle', 0.06);
        R.overlay('Çözdün! 🎉', L.name + ' · Süre: <b>' + R.fmtTime(timer) + '</b> · Hata: ' + mistakes +
          '<br>En iyi: ' + R.fmtTime(best), [{ label: 'Yeni Bulmaca', fn: chooseLevel }]);
      }
      function start(lv) {
        L = lv;
        stage.style.opacity = '0.4';
        R.timeout(function () {
          var g = generate(L.holes);
          sol = g.sol; puz = g.puz; cur = puz.slice();
          notes = []; for (var k = 0; k < 81; k++) notes.push([]);
          sel = -1; mistakes = 0; timer = 0; t0 = Date.now(); playing = true;
          stage.style.opacity = '';
          render(); save();
        }, 30);
      }
      function chooseLevel() {
        R.overlay('🔟 Sudoku', 'Zorluk seç', LEVELS.map(function (lv) {
          return { label: lv.name, ghost: lv.id !== 'orta', fn: function () { start(lv); } };
        }));
      }
      function save() {
        if (playing) R.store.set('sudoku.state', { L: L.id, sol: sol, puz: puz, cur: cur, notes: notes, mistakes: mistakes, timer: timer });
      }

      R.tap(box, function (t) {
        while (t && t !== box && !t.getAttribute('data-i')) t = t.parentNode;
        if (!t || t === box || !playing) return;
        sel = +t.getAttribute('data-i');
        render();
      });
      nums.forEach(function (b2) {
        b2.addEventListener('click', function () { put(+b2.getAttribute('data-n')); }, false);
      });
      noteBtn.addEventListener('click', function () {
        noteMode = !noteMode;
        noteBtn.className = 'btn sm ' + (noteMode ? 'on' : 'ghost');
      }, false);
      delBtn.addEventListener('click', function () {
        if (!playing || sel < 0 || puz[sel]) return;
        cur[sel] = 0; notes[sel] = []; render(); save();
      }, false);
      newBtn.addEventListener('click', chooseLevel, false);
      R.keys(function (k) {
        if (/^[1-9]$/.test(k)) { put(+k); return true; }
        if (k === 'backspace') { delBtn.click(); return true; }
        if (sel < 0) sel = 0;
        var r2 = Math.floor(sel / 9), c2 = sel % 9;
        if (k === 'left') c2 = (c2 + 8) % 9; else if (k === 'right') c2 = (c2 + 1) % 9;
        else if (k === 'up') r2 = (r2 + 8) % 9; else if (k === 'down') r2 = (r2 + 1) % 9;
        else if (k === 'N') { noteBtn.click(); return true; }
        else return false;
        sel = r2 * 9 + c2; render();
        return true;
      });
      R.interval(function () {
        if (playing && !R.overlayOpen()) { timer = (Date.now() - t0) / 1000; status(); }
        else if (playing) t0 = Date.now() - timer * 1000;
      }, 500);
      R.interval(save, 5000);

      var s = R.store.get('sudoku.state', null);
      if (s && s.sol) {
        L = LEVELS.filter(function (l) { return l.id === s.L; })[0] || LEVELS[0];
        sol = s.sol; puz = s.puz; cur = s.cur; notes = s.notes; mistakes = s.mistakes || 0;
        timer = s.timer || 0; t0 = Date.now() - timer * 1000; playing = true;
        render();
      } else {
        sol = []; puz = []; cur = []; notes = [];
        for (var z = 0; z < 81; z++) { sol.push(0); puz.push(0); cur.push(0); notes.push([]); }
        render();
        chooseLevel();
      }
    }
  });
})();
