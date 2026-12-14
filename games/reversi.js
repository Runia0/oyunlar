// Reversi — rakibin taşlarını arana alıp çevir
(function () {
  'use strict';
  var N = 8;
  var D = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
  var W8 = [100, -20, 10, 5, 5, 10, -20, 100, -20, -50, -2, -2, -2, -2, -50, -20, 10, -2, 1, 1, 1, 1, -2, 10, 5, -2, 1, 0, 0, 1, -2, 5,
    5, -2, 1, 0, 0, 1, -2, 5, 10, -2, 1, 1, 1, 1, -2, 10, -20, -50, -2, -2, -2, -2, -50, -20, 100, -20, 10, 5, 5, 10, -20, 100];

  function flips(b, i, p) {
    if (b[i]) return [];
    var out = [], r = Math.floor(i / N), c = i % N;
    for (var d = 0; d < 8; d++) {
      var line = [], rr = r + D[d][0], cc = c + D[d][1];
      while (rr >= 0 && rr < N && cc >= 0 && cc < N && b[rr * N + cc] === -p) { line.push(rr * N + cc); rr += D[d][0]; cc += D[d][1]; }
      if (line.length && rr >= 0 && rr < N && cc >= 0 && cc < N && b[rr * N + cc] === p) out = out.concat(line);
    }
    return out;
  }
  function moves(b, p) { var m = []; for (var i = 0; i < 64; i++) { var f = flips(b, i, p); if (f.length) m.push({ i: i, f: f }); } return m; }
  function play(b, mv, p) { var nb = b.slice(); nb[mv.i] = p; mv.f.forEach(function (k) { nb[k] = p; }); return nb; }
  function evalB(b, p) {
    var s = 0; for (var i = 0; i < 64; i++) s += b[i] * W8[i];
    return s * p + (moves(b, p).length - moves(b, -p).length) * 4;
  }
  function search(b, p, depth, a, be) {
    var ms = moves(b, p);
    if (!depth) return evalB(b, p);
    if (!ms.length) {
      if (!moves(b, -p).length) { var s = 0; b.forEach(function (v) { s += v; }); return s * p * 1000; }
      return -search(b, -p, depth - 1, -be, -a);
    }
    for (var k = 0; k < ms.length; k++) {
      var v = -search(play(b, ms[k], p), -p, depth - 1, -be, -a);
      if (v > a) a = v;
      if (a >= be) break;
    }
    return a;
  }

  R.register({
    id: 'reversi', name: 'Reversi', icon: '⚫', color: '#43a047', desc: 'Taşları çevir', cat: 'masa',
    bestText: function () { var s = R.store.get('reversi.score', null); return s ? 'Sen ' + s.me + ' – ' + s.ai + ' PC' : ''; },
    start: function (stage) {
      var sz = R.size();
      var cs = Math.floor(Math.min(sz.w - 16, sz.h - 90, 440) / N);
      var box = R.el('div', 'gridbox rv');
      box.style.width = box.style.height = cs * N + 'px';
      var els = [];
      for (var i = 0; i < 64; i++) {
        var e = R.el('div', 'cell', '<span></span>');
        e.setAttribute('data-i', i);
        e.style.width = e.style.height = (cs - 2) + 'px';
        R.setTransform(e, (i % N) * cs + 1, Math.floor(i / N) * cs + 1);
        box.appendChild(e); els.push(e);
      }
      var info = R.el('div', 'muted mt', '');
      info.style.fontSize = '15px';
      var lv = R.store.get('reversi.lv', 1);
      var row = R.el('div', 'row mt');
      var lvB = R.el('button', 'btn sm ghost', ''), newB = R.el('button', 'btn sm', 'Yeni Oyun');
      row.appendChild(lvB); row.appendChild(newB);
      stage.appendChild(box); stage.appendChild(info); stage.appendChild(row);
      var b, turn, busy, score = R.store.get('reversi.score', { me: 0, ai: 0 });

      function reset() {
        b = []; for (var k = 0; k < 64; k++) b.push(0);
        b[27] = b[36] = -1; b[28] = b[35] = 1;
        turn = 1; busy = false; render();
      }
      function counts() { var a = 0, c = 0; b.forEach(function (v) { if (v === 1) a++; else if (v === -1) c++; }); return [a, c]; }
      function render(flipped) {
        var ms = turn === 1 ? moves(b, 1).map(function (m) { return m.i; }) : [];
        for (var k = 0; k < 64; k++) {
          els[k].className = 'cell' + (b[k] === 1 ? ' me' : b[k] === -1 ? ' ai' : '') + (ms.indexOf(k) >= 0 ? ' hint' : '') +
            (flipped && flipped.indexOf(k) >= 0 ? ' flip' : '');
        }
        var c = counts();
        R.status('⚫ ' + c[0] + ' · ⚪ ' + c[1] + '<br>' + score.me + '–' + score.ai);
        lvB.innerHTML = ['🙂 Kolay', '😐 Orta', '😈 Zor'][lv];
      }
      function finish() {
        var c = counts(), msg;
        if (c[0] > c[1]) { score.me++; msg = 'Kazandın! 🎉'; } else if (c[1] > c[0]) { score.ai++; msg = 'Bilgisayar kazandı'; } else msg = 'Berabere';
        R.store.set('reversi.score', score);
        render();
        R.timeout(function () { R.overlay(msg, '⚫ ' + c[0] + ' – ' + c[1] + ' ⚪', [{ label: 'Yeni Oyun', fn: reset }]); }, 500);
      }
      function nextTurn() {
        turn = -turn;
        if (!moves(b, turn).length) {
          turn = -turn;
          if (!moves(b, turn).length) { finish(); return; }
          info.innerHTML = turn === 1 ? 'Bilgisayarın hamlesi yok, sıra yine sende.' : 'Hamlen yok, bilgisayar oynuyor.';
        }
        render();
        if (turn === -1) { busy = true; info.innerHTML = 'Bilgisayar düşünüyor…'; R.timeout(ai, 450); }
        else { busy = false; if (info.innerHTML.indexOf('yok') < 0) info.innerHTML = 'Sıra sende ⚫ (noktalı yerlere oynayabilirsin)'; }
      }
      function ai() {
        var ms = moves(b, -1), best = null, bv = -1e9, depth = [1, 2, 3][lv];
        R.shuffle(ms);
        ms.forEach(function (m) {
          var v = lv === 0 ? Math.random() * 10 + m.f.length : -search(play(b, m, -1), 1, depth - 1, -1e9, 1e9);
          if (v > bv) { bv = v; best = m; }
        });
        b = play(b, best, -1);
        R.beep(320, 0.06, 'triangle', 0.04);
        render(best.f.concat([best.i]));
        info.innerHTML = '';
        nextTurn();
      }
      R.tap(box, function (t) {
        while (t && t !== box && !(t.getAttribute && t.getAttribute('data-i'))) t = t.parentNode;
        if (!t || t === box || busy || turn !== 1 || R.overlayOpen()) return;
        var i2 = +t.getAttribute('data-i'), f = flips(b, i2, 1);
        if (!f.length) { R.beep(150, 0.06, 'square', 0.03); return; }
        b = play(b, { i: i2, f: f }, 1);
        R.beep(480, 0.06, 'triangle', 0.04);
        render(f.concat([i2]));
        info.innerHTML = '';
        nextTurn();
      });
      lvB.addEventListener('click', function () { lv = (lv + 1) % 3; R.store.set('reversi.lv', lv); render(); }, false);
      newB.addEventListener('click', reset, false);
      reset();
      info.innerHTML = 'Sıra sende ⚫ (noktalı yerlere oynayabilirsin)';
    }
  });
})();
