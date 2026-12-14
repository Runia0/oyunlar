// Şeker Patlat — yan yana 3 aynı şekeri diz (match-3)
(function () {
  'use strict';
  var N = 8, KINDS = ['🍬', '🍭', '🍫', '🍩', '🍪', '🧁'];

  R.register({
    id: 'seker', name: 'Şeker Patlat', icon: '🍬', color: '#ec407a', desc: '3 aynı şekeri diz', cat: 'bulmaca',
    bestText: function () { var l = R.store.get('seker.level', 1); return l > 1 ? 'Bölüm ' + l : ''; },
    start: function (stage) {
      var sz = R.size();
      var cs = Math.floor(Math.min(sz.w - 12, sz.h - 80, 440) / N);
      var box = R.el('div', 'gridbox sk');
      box.style.width = box.style.height = cs * N + 'px';
      var bar = R.el('div', 'mbar mt', '<i></i>'); bar.style.width = cs * N + 'px';
      stage.appendChild(box); stage.appendChild(bar);
      var g, els, sel, busy, score, moves, level = R.store.get('seker.level', 1), goal, kinds, nextId = 0;

      function rnd() { return R.rand(kinds); }
      function make(v) { return { v: v, id: nextId++ }; }
      function setup() {
        kinds = Math.min(4 + Math.floor((level - 1) / 3), 6);
        goal = 600 + level * 350; moves = Math.max(16, 26 - Math.floor(level / 2)); score = 0; sel = -1; busy = false;
        do {
          g = [];
          for (var i = 0; i < N * N; i++) {
            var v;
            do { v = rnd(); } while ((i % N >= 2 && g[i - 1].v === v && g[i - 2].v === v) || (i >= 2 * N && g[i - N].v === v && g[i - 2 * N].v === v));
            g.push(make(v));
          }
        } while (!hasMove());
        box.innerHTML = ''; els = {};
        render(true); status();
      }
      function status() {
        R.status('Bölüm ' + level + '<br>Hamle ' + moves);
        bar.firstChild.style.width = Math.min(100, score / goal * 100) + '%';
      }
      function pos(el, i, instant) {
        if (instant) { el.style.webkitTransition = el.style.transition = 'none'; }
        R.setTransform(el, (i % N) * cs, Math.floor(i / N) * cs);
        if (instant) { void el.offsetWidth; el.style.webkitTransition = el.style.transition = ''; }
      }
      function render(instant) {
        var alive = {};
        for (var i = 0; i < N * N; i++) {
          var t = g[i]; if (!t) continue;
          alive[t.id] = true;
          var el = els[t.id];
          if (!el) {
            el = R.el('div', 'cell', KINDS[t.v]);
            el.style.width = el.style.height = cs + 'px';
            el.style.fontSize = Math.round(cs * 0.66) + 'px';
            var fromRow = t.from === undefined ? Math.floor(i / N) : t.from;
            R.setTransform(el, (i % N) * cs, fromRow * cs);
            box.appendChild(el); els[t.id] = el;
            void el.offsetWidth;
          }
          el.setAttribute('data-i', i);
          el.className = 'cell' + (i === sel ? ' sel' : '');
          pos(el, i, instant);
        }
        for (var id in els) if (els.hasOwnProperty(id) && !alive[id]) { box.removeChild(els[id]); delete els[id]; }
      }
      function matches() {
        var m = {}, r, c, k;
        for (r = 0; r < N; r++) for (c = 0; c < N - 2; c++) {
          var v = g[r * N + c].v;
          if (g[r * N + c + 1].v === v && g[r * N + c + 2].v === v) for (k = 0; k < 3; k++) m[r * N + c + k] = true;
        }
        for (c = 0; c < N; c++) for (r = 0; r < N - 2; r++) {
          var v2 = g[r * N + c].v;
          if (g[(r + 1) * N + c].v === v2 && g[(r + 2) * N + c].v === v2) for (k = 0; k < 3; k++) m[(r + k) * N + c] = true;
        }
        return Object.keys(m).map(Number);
      }
      function swap(a, b) { var t = g[a]; g[a] = g[b]; g[b] = t; }
      function hasMove() {
        for (var i = 0; i < N * N; i++) {
          var opts = [];
          if (i % N < N - 1) opts.push(i + 1);
          if (i < N * (N - 1)) opts.push(i + N);
          for (var k = 0; k < opts.length; k++) { swap(i, opts[k]); var ok = matches().length > 0; swap(i, opts[k]); if (ok) return true; }
        }
        return false;
      }
      function resolve(combo) {
        var m = matches();
        if (!m.length) {
          busy = false;
          if (score >= goal) { win(); return; }
          if (moves <= 0) { lose(); return; }
          if (!hasMove()) { R.timeout(function () { setupShuffle(); }, 300); }
          return;
        }
        m.forEach(function (i) { var el = els[g[i].id]; if (el) el.className = 'cell pop'; });
        score += m.length * 20 * combo;
        R.beep(500 + combo * 120, 0.08, 'triangle', 0.05);
        status();
        R.timeout(function () {
          m.forEach(function (i) { g[i] = null; });
          // yer çekimi
          for (var c = 0; c < N; c++) {
            var write = N - 1;
            for (var r = N - 1; r >= 0; r--) if (g[r * N + c]) { var t = g[r * N + c]; g[r * N + c] = null; g[write * N + c] = t; write--; }
            var fill = write + 1;
            for (r = write; r >= 0; r--) { var nt = make(rnd()); nt.from = r - fill; g[r * N + c] = nt; }
          }
          render();
          R.timeout(function () { resolve(combo + 1); }, 260);
        }, 220);
      }
      function setupShuffle() {
        var vals = g.map(function (t) { return t.v; });
        do { R.shuffle(vals); g = vals.map(function (v) { return make(v); }); } while (matches().length || !hasMove());
        box.innerHTML = ''; els = {}; render(true);
      }
      function win() {
        level++; R.store.set('seker.level', level);
        R.beep(880, 0.3, 'triangle', 0.06);
        R.overlay('Bölüm geçildi! 🍭', 'Puan: <b>' + score + '</b> / ' + goal, [{ label: 'Bölüm ' + level, fn: setup }]);
      }
      function lose() {
        R.overlay('Hamle bitti 😕', 'Puan: ' + score + ' / ' + goal, [{ label: 'Tekrar Dene', fn: setup }]);
      }
      function trySwap(a, b) {
        busy = true; sel = -1;
        swap(a, b); render();
        if (!matches().length) {
          R.beep(180, 0.08, 'square', 0.03);
          R.timeout(function () { swap(a, b); render(); busy = false; }, 220);
          return;
        }
        moves--; status();
        R.timeout(function () { resolve(1); }, 220);
      }
      function adj(a, b) { return (Math.abs(a - b) === 1 && Math.floor(a / N) === Math.floor(b / N)) || Math.abs(a - b) === N; }
      function idxFrom(t) { while (t && t !== box && !(t.getAttribute && t.getAttribute('data-i'))) t = t.parentNode; return t && t !== box ? +t.getAttribute('data-i') : -1; }
      R.swipe(box, function (d) {
        if (busy || startIdx < 0) return;
        var r = Math.floor(startIdx / N), c = startIdx % N, b2 = -1;
        if (d === 'left' && c > 0) b2 = startIdx - 1; if (d === 'right' && c < N - 1) b2 = startIdx + 1;
        if (d === 'up' && r > 0) b2 = startIdx - N; if (d === 'down' && r < N - 1) b2 = startIdx + N;
        if (b2 >= 0) trySwap(startIdx, b2);
      });
      var startIdx = -1;
      R.on(box, 'touchstart', function (e) { startIdx = idxFrom(e.target); });
      R.on(box, 'click', function (e) { tapCell(idxFrom(e.target)); });
      function tapCell(i) {
        if (i < 0 || busy || R.overlayOpen()) return;
        if (sel < 0) { sel = i; render(); return; }
        if (sel === i) { sel = -1; render(); return; }
        if (adj(sel, i)) trySwap(sel, i); else { sel = i; render(); }
      }
      setup();
      R.overlay('🍬 Şeker Patlat', 'Yan yana iki şekeri kaydırarak (ya da sırayla dokunarak) yer değiştir. 3 veya daha fazla aynı şekeri diz, hamlelerin bitmeden hedef puana ulaş!', [{ label: 'Başla' }]);
    }
  });
})();
