// Bloklar — düşen blokları yerleştir, satırları tamamla
(function () {
  'use strict';
  var COLS = 10, ROWS = 20;
  var SHAPES = {
    I: [[0, 0, 0, 0], [1, 1, 1, 1], [0, 0, 0, 0], [0, 0, 0, 0]],
    O: [[1, 1], [1, 1]],
    T: [[0, 1, 0], [1, 1, 1], [0, 0, 0]],
    S: [[0, 1, 1], [1, 1, 0], [0, 0, 0]],
    Z: [[1, 1, 0], [0, 1, 1], [0, 0, 0]],
    J: [[1, 0, 0], [1, 1, 1], [0, 0, 0]],
    L: [[0, 0, 1], [1, 1, 1], [0, 0, 0]]
  };
  var COLORS = { I: '#4dd0e1', O: '#ffd54f', T: '#ba68c8', S: '#81c784', Z: '#e57373', J: '#64b5f6', L: '#ffb74d' };
  var NAMES = ['I', 'O', 'T', 'S', 'Z', 'J', 'L'];

  R.register({
    id: 'bloklar', name: 'Bloklar', icon: '🧱', color: '#ba68c8', desc: 'Satırları tamamla',
    start: function (stage) {
      var sz = R.size();
      var cs = Math.floor(Math.min((sz.w - 90) / COLS, (sz.h - 80) / ROWS, 28));
      var BW = cs * COLS, BH = cs * ROWS, SIDE = Math.max(64, cs * 4 + 8);
      var cv = R.canvas(BW + 8 + SIDE, BH), ctx = cv.ctx;
      stage.appendChild(cv.cv);

      var pad = R.el('div', 'row pad mt');
      var bL = R.el('button', 'btn ghost', '◀'), bR = R.el('button', 'btn ghost', '▶'),
          bRot = R.el('button', 'btn ghost', '⟳'), bDown = R.el('button', 'btn ghost', '▼'),
          bDrop = R.el('button', 'btn', '⤓');
      [bL, bRot, bR, bDown, bDrop].forEach(function (b) { pad.appendChild(b); });
      stage.appendChild(pad);

      var board, cur, next, bag, score, lines, level, acc, alive = false, clearing = null;

      function newBag() { bag = R.shuffle(NAMES.slice()); }
      function take() { if (!bag || !bag.length) newBag(); return bag.pop(); }
      function make(name) {
        var m = SHAPES[name].map(function (r) { return r.slice(); });
        return { n: name, m: m, x: Math.floor((COLS - m.length) / 2), y: name === 'I' ? -1 : 0 };
      }
      function reset() {
        board = [];
        for (var r = 0; r < ROWS; r++) { board.push([]); for (var c = 0; c < COLS; c++) board[r].push(null); }
        bag = null; next = take(); cur = make(take());
        score = 0; lines = 0; level = 1; acc = 0; clearing = null; alive = true; status();
      }
      function status() { R.status('Skor ' + score + '<br>Sv. ' + level + ' · ' + lines); }
      function fits(p, m, x, y) {
        for (var r = 0; r < m.length; r++) for (var c = 0; c < m[r].length; c++) {
          if (!m[r][c]) continue;
          var X = x + c, Y = y + r;
          if (X < 0 || X >= COLS || Y >= ROWS) return false;
          if (Y >= 0 && board[Y][X]) return false;
        }
        return true;
      }
      function rotate(m) {
        var n = m.length, out = [];
        for (var r = 0; r < n; r++) { out.push([]); for (var c = 0; c < n; c++) out[r].push(m[n - 1 - c][r]); }
        return out;
      }
      function canPlay() { return alive && !clearing && !R.overlayOpen(); }
      function move(dx) {
        if (!canPlay()) return;
        if (fits(cur, cur.m, cur.x + dx, cur.y)) { cur.x += dx; R.beep(400, 0.03, 'square', 0.02); }
      }
      function rot() {
        if (!canPlay() || cur.n === 'O') return;
        var m = rotate(cur.m), kicks = [0, -1, 1, -2, 2];
        for (var i = 0; i < kicks.length; i++) {
          if (fits(cur, m, cur.x + kicks[i], cur.y)) { cur.m = m; cur.x += kicks[i]; R.beep(600, 0.04, 'square', 0.02); return; }
        }
      }
      function soft() {
        if (!canPlay()) return;
        if (fits(cur, cur.m, cur.x, cur.y + 1)) { cur.y++; score += 1; acc = 0; status(); }
        else lock();
      }
      function hard() {
        if (!canPlay()) return;
        var d = 0;
        while (fits(cur, cur.m, cur.x, cur.y + 1)) { cur.y++; d++; }
        score += d * 2;
        lock();
      }
      function lock() {
        var top = false;
        for (var r = 0; r < cur.m.length; r++) for (var c = 0; c < cur.m.length; c++) {
          if (!cur.m[r][c]) continue;
          if (cur.y + r < 0) { top = true; continue; }
          board[cur.y + r][cur.x + c] = cur.n;
        }
        if (top) { over(); return; }
        var full = [];
        for (r = 0; r < ROWS; r++) {
          var ok = true;
          for (c = 0; c < COLS; c++) if (!board[r][c]) { ok = false; break; }
          if (ok) full.push(r);
        }
        if (full.length) {
          clearing = { rows: full, t: 0 };
          R.beep(700 + full.length * 120, 0.15, 'triangle', 0.06);
        } else {
          R.beep(200, 0.04, 'square', 0.03);
          spawn();
        }
      }
      function finishClear() {
        var full = clearing.rows;
        board = board.filter(function (row, i) { return full.indexOf(i) < 0; });
        while (board.length < ROWS) { var e = []; for (var c = 0; c < COLS; c++) e.push(null); board.unshift(e); }
        lines += full.length;
        score += [0, 100, 300, 500, 800][full.length] * level;
        level = 1 + Math.floor(lines / 10);
        clearing = null;
        status();
        spawn();
      }
      function spawn() {
        cur = make(next); next = take(); acc = 0;
        if (!fits(cur, cur.m, cur.x, cur.y)) over();
      }
      function over() {
        alive = false;
        R.beep(120, 0.4, 'sawtooth', 0.06);
        var best = R.best('bloklar', score);
        R.overlay('Oyun Bitti', 'Skor: <b>' + score + '</b><br>Satır: ' + lines + ' · En iyi: ' + best,
          [{ label: 'Tekrar Oyna', fn: reset }]);
      }

      function block(x, y, color, size) {
        ctx.fillStyle = color;
        ctx.fillRect(x + 1, y + 1, size - 2, size - 2);
        ctx.fillStyle = 'rgba(255,255,255,.22)';
        ctx.fillRect(x + 1, y + 1, size - 2, Math.max(2, size * 0.18));
      }
      function draw() {
        ctx.clearRect(0, 0, cv.w, cv.h);
        ctx.fillStyle = '#1b1714'; ctx.fillRect(0, 0, BW, BH);
        ctx.strokeStyle = '#241f1b'; ctx.lineWidth = 1;
        for (var c = 1; c < COLS; c++) { ctx.beginPath(); ctx.moveTo(c * cs + 0.5, 0); ctx.lineTo(c * cs + 0.5, BH); ctx.stroke(); }
        for (var r = 0; r < ROWS; r++) for (c = 0; c < COLS; c++) {
          if (!board[r][c]) continue;
          var col = COLORS[board[r][c]];
          if (clearing && clearing.rows.indexOf(r) >= 0) col = (Math.floor(clearing.t * 16) % 2) ? '#ffffff' : col;
          block(c * cs, r * cs, col, cs);
        }
        if (alive && !clearing) {
          // gölge
          var gy = cur.y;
          while (fits(cur, cur.m, cur.x, gy + 1)) gy++;
          for (r = 0; r < cur.m.length; r++) for (c = 0; c < cur.m.length; c++) {
            if (!cur.m[r][c]) continue;
            if (gy + r >= 0) { ctx.fillStyle = 'rgba(255,255,255,.08)'; ctx.fillRect((cur.x + c) * cs + 1, (gy + r) * cs + 1, cs - 2, cs - 2); }
            if (cur.y + r >= 0) block((cur.x + c) * cs, (cur.y + r) * cs, COLORS[cur.n], cs);
          }
        }
        // yan panel
        var sx = BW + 8;
        ctx.fillStyle = '#221d19'; ctx.fillRect(sx, 0, SIDE, SIDE + 22);
        ctx.fillStyle = '#a3968a'; ctx.font = 'bold 11px sans-serif'; ctx.fillText('SIRADAKİ', sx + 6, 15);
        var m = SHAPES[next], ps = Math.floor((SIDE - 12) / 4);
        var ox = sx + (SIDE - m.length * ps) / 2, oy = 22 + (SIDE - 10 - m.length * ps) / 2;
        for (r = 0; r < m.length; r++) for (c = 0; c < m.length; c++) if (m[r][c]) block(ox + c * ps, oy + r * ps, COLORS[next], ps);
        ctx.fillStyle = '#a3968a'; ctx.font = 'bold 11px sans-serif';
        ctx.fillText('EN İYİ', sx + 6, SIDE + 46);
        ctx.fillStyle = '#f4ece4'; ctx.font = 'bold 16px sans-serif';
        ctx.fillText(String(R.best('bloklar') || 0), sx + 6, SIDE + 66);
      }

      R.press(bL, function () { move(-1); }, 70);
      R.press(bR, function () { move(1); }, 70);
      R.press(bRot, rot);
      R.press(bDown, soft, 50);
      R.press(bDrop, hard);
      R.swipe(cv.cv, function (d) {
        if (d === 'left') move(-1); else if (d === 'right') move(1);
        else if (d === 'down') hard(); else rot();
      }, function () { rot(); });
      R.keys(function (k) {
        if (k === 'left') move(-1); else if (k === 'right') move(1);
        else if (k === 'up') rot(); else if (k === 'down') soft();
        else if (k === 'space') hard(); else return false;
        return true;
      });

      R.loop(function (dt) {
        if (clearing) {
          clearing.t += dt;
          if (clearing.t > 0.25) finishClear();
        } else if (alive && !R.overlayOpen()) {
          acc += dt;
          var g = Math.max(0.06, 0.8 * Math.pow(0.85, level - 1));
          if (acc >= g) {
            acc = 0;
            if (fits(cur, cur.m, cur.x, cur.y + 1)) cur.y++; else lock();
          }
        }
        draw();
      });

      reset();
      alive = false;
      R.overlay('🧱 Bloklar', 'Düşen blokları yerleştir, satırları tamamla.<br>◀ ▶ kaydır · ⟳ döndür · ▼ hızlandır · ⤓ bırak',
        [{ label: 'Başla', fn: reset }]);
    }
  });
})();
