// 2048 — sayıları kaydır, aynılarını birleştir
(function () {
  'use strict';
  var S = 4, MAX_UNDO = 20;

  R.register({
    id: '2048', name: '2048', icon: '🔢', color: '#edc22e', desc: 'Sayıları birleştir',
    start: function (stage) {
      var sz = R.size();
      var size = Math.floor(Math.min(sz.w - 20, sz.h - 70, 460));
      var gap = Math.max(5, Math.round(size * 0.03));
      var cell = (size - gap * 5) / S;
      var grid, score, won, over, keep, history, nextId = 1, els = {};

      var board = R.el('div', 'b2048');
      board.style.width = size + 'px';
      board.style.height = size + 'px';
      for (var i = 0; i < S * S; i++) {
        var c = R.el('div', 'c');
        c.style.width = c.style.height = cell + 'px';
        R.setTransform(c, px(i % S), px(Math.floor(i / S)));
        board.appendChild(c);
      }
      var layer = R.el('div');
      board.appendChild(layer);
      var ctr = R.el('div', 'row mt');
      var undoBtn = R.el('button', 'btn ghost', '↶ Geri al');
      var newBtn = R.el('button', 'btn', 'Yeni Oyun');
      ctr.appendChild(undoBtn);
      ctr.appendChild(newBtn);
      stage.appendChild(board);
      stage.appendChild(ctr);

      function px(n) { return gap + n * (cell + gap); }
      function font(v) {
        var d = String(v).length;
        return Math.round(cell * (d <= 2 ? 0.42 : d === 3 ? 0.34 : d === 4 ? 0.27 : 0.22)) + 'px';
      }
      function empty() {
        var g = [];
        for (var r = 0; r < S; r++) { g.push([]); for (var c2 = 0; c2 < S; c2++) g[r].push(null); }
        return g;
      }
      function tile(v, r, c2, flag) { return { id: nextId++, v: v, r: r, c: c2, flag: flag || null }; }
      function free() {
        var out = [];
        for (var r = 0; r < S; r++) for (var c2 = 0; c2 < S; c2++) if (!grid[r][c2]) out.push([r, c2]);
        return out;
      }
      function addRandom() {
        var f = free();
        if (!f.length) return;
        var p = f[R.rand(f.length)];
        grid[p[0]][p[1]] = tile(Math.random() < 0.9 ? 2 : 4, p[0], p[1], 'new');
      }
      function snap() {
        var cells = [];
        for (var r = 0; r < S; r++) { cells.push([]); for (var c2 = 0; c2 < S; c2++) cells[r].push(grid[r][c2] ? grid[r][c2].v : 0); }
        return { cells: cells, score: score, won: won, keep: keep };
      }
      function load(s) {
        grid = empty();
        for (var r = 0; r < S; r++) for (var c2 = 0; c2 < S; c2++) if (s.cells[r][c2]) grid[r][c2] = tile(s.cells[r][c2], r, c2);
        score = s.score || 0; won = !!s.won; keep = !!s.keep;
      }
      function clearLayer() { layer.innerHTML = ''; els = {}; }

      function newGame() {
        grid = empty(); score = 0; won = false; over = false; keep = false; history = [];
        clearLayer(); addRandom(); addRandom(); R.hideOverlay(); render([]); save();
      }

      function line(dir, i) {
        var out = [];
        for (var k = 0; k < S; k++) {
          if (dir === 'left') out.push([i, k]);
          else if (dir === 'right') out.push([i, S - 1 - k]);
          else if (dir === 'up') out.push([k, i]);
          else out.push([S - 1 - k, i]);
        }
        return out;
      }

      function canMove() {
        for (var r = 0; r < S; r++) for (var c2 = 0; c2 < S; c2++) {
          var t = grid[r][c2];
          if (!t) return true;
          if (c2 < S - 1 && grid[r][c2 + 1] && grid[r][c2 + 1].v === t.v) return true;
          if (r < S - 1 && grid[r + 1][c2] && grid[r + 1][c2].v === t.v) return true;
        }
        return false;
      }

      function move(dir) {
        if (over || (won && !keep) || R.overlayOpen()) return;
        var before = snap(), moved = false, gained = 0, hit = false, removed = [];
        for (var i = 0; i < S; i++) {
          var cells = line(dir, i), tiles = [], res = [], k;
          for (k = 0; k < S; k++) { var t = grid[cells[k][0]][cells[k][1]]; if (t) tiles.push(t); }
          for (k = 0; k < tiles.length; k++) {
            var last = res[res.length - 1];
            if (last && !last.o && last.t.v === tiles[k].v) last.o = tiles[k];
            else res.push({ t: tiles[k], o: null });
          }
          for (k = 0; k < S; k++) grid[cells[k][0]][cells[k][1]] = null;
          for (k = 0; k < res.length; k++) {
            var e = res[k], r = cells[k][0], c2 = cells[k][1];
            if (e.t.r !== r || e.t.c !== c2) moved = true;
            e.t.r = r; e.t.c = c2; e.t.flag = null;
            if (e.o) {
              moved = true; e.o.r = r; e.o.c = c2;
              removed.push(e.t, e.o);
              var v = e.t.v * 2;
              grid[r][c2] = tile(v, r, c2, 'merged');
              gained += v;
              if (v === 2048) hit = true;
            } else grid[r][c2] = e.t;
          }
        }
        if (!moved) return;
        history.push(before);
        if (history.length > MAX_UNDO) history.shift();
        score += gained;
        addRandom();
        render(removed);
        if (gained) R.beep(300 + Math.min(gained, 2048) / 4, 0.07, 'triangle', 0.05);
        if (hit && !won) {
          won = true;
          R.timeout(function () {
            R.overlay('Kazandın! 🎉', '2048 taşına ulaştın.', [
              { label: 'Devam Et', ghost: true, fn: function () { keep = true; save(); } },
              { label: 'Yeni Oyun', fn: newGame }
            ]);
          }, 250);
        } else if (!canMove()) {
          over = true;
          R.timeout(showOver, 300);
        }
        save();
      }

      function showOver() {
        R.overlay('Oyun Bitti', 'Skor: <b>' + score + '</b>', [
          { label: '↶ Geri al', ghost: true, fn: undo },
          { label: 'Yeni Oyun', fn: newGame }
        ]);
      }

      function place(el, t) { R.setTransform(el, px(t.c), px(t.r)); }

      function render(removed) {
        for (var r = 0; r < S; r++) for (var c2 = 0; c2 < S; c2++) {
          var t = grid[r][c2];
          if (!t) continue;
          var el = els[t.id];
          if (!el) {
            el = R.el('div', 't' + (t.flag ? ' ' + t.flag : ''));
            el.setAttribute('data-v', t.v > 2048 ? 'super' : String(t.v));
            el.style.width = el.style.height = cell + 'px';
            var inner = R.el('div', 'ti', String(t.v));
            inner.style.fontSize = font(t.v);
            el.appendChild(inner);
            place(el, t);
            layer.appendChild(el);
            els[t.id] = el;
          } else place(el, t);
        }
        removed.forEach(function (o) {
          var el2 = els[o.id];
          if (!el2) return;
          el2.className += ' gone';
          place(el2, o);
          delete els[o.id];
          R.timeout(function () { if (el2.parentNode) el2.parentNode.removeChild(el2); }, 130);
        });
        var best = R.best('2048', score);
        R.status('Skor ' + score + '<br>En iyi ' + best);
        undoBtn.disabled = history.length === 0;
      }

      function undo() {
        if (!history.length) return;
        load(history.pop());
        over = false;
        R.hideOverlay(); clearLayer(); render([]); save();
      }

      function save() {
        var s = snap(); s.over = over; s.history = history;
        R.store.set('2048.state', s);
      }

      R.swipe(board, move);
      R.keys(function (k) {
        if (k === 'left' || k === 'right' || k === 'up' || k === 'down') { move(k); return true; }
        if (k === 'U') { undo(); return true; }
        return false;
      });
      undoBtn.addEventListener('click', undo, false);
      newBtn.addEventListener('click', newGame, false);

      var saved = R.store.get('2048.state', null);
      if (saved && saved.cells && saved.cells.length === S) {
        load(saved);
        history = saved.history || [];
        over = !!saved.over || !canMove();
        if (!free().length && !canMove()) over = true;
        render([]);
        if (over) showOver();
        else if (won && !keep) newGame();
      } else newGame();
    }
  });
})();
