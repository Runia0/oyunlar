// Top Atar — nişan al, aynı renkten 3 top birleştir, tavana bağlı olmayanlar düşsün (bubble shooter)
(function () {
  'use strict';
  var COLS = ['#ef5350', '#42a5f5', '#66bb6a', '#ffee58', '#ab47bc', '#ffa726'];

  R.register({
    id: 'topatar', name: 'Top Atar', icon: '🫧', color: '#42a5f5', desc: 'Renkleri eşleştir, patlat', cat: 'bulmaca',
    start: function (stage) {
      var sz = R.size();
      var COLN = 9, W = Math.min(sz.w - 6, 420), Rr = W / COLN / 2, H = Math.min(sz.h - 12, Math.round(W * 1.5));
      var cv = R.canvas(W, H), ctx = cv.ctx;
      stage.appendChild(cv.cv);
      var ROWH = Rr * Math.sqrt(3), grid, shot, cur, next, aim, score, shots, kinds, falling, drop, over, level;
      var SX = W / 2, SY = H - Rr * 2;

      function cellPos(r, c) { return { x: Rr + c * Rr * 2 + (r % 2 ? Rr : 0), y: Rr + r * ROWH + drop * ROWH }; }
      function colsIn(r) { return r % 2 ? COLN - 1 : COLN; }
      function reset() {
        level = R.store.get('topatar.level', 1);
        kinds = Math.min(3 + Math.floor(level / 2), 6);
        grid = []; drop = 0;
        for (var r = 0; r < 5 + Math.min(level, 4); r++) { grid.push([]); for (var c = 0; c < colsIn(r); c++) grid[r].push(R.rand(kinds)); }
        for (r = grid.length; r < 18; r++) { grid.push([]); for (c = 0; c < colsIn(r); c++) grid[r].push(-1); }
        cur = R.rand(kinds); next = R.rand(kinds); shot = null; score = 0; shots = 0; falling = []; over = false; aim = -Math.PI / 2;
        status();
      }
      function status() { R.status('Bölüm ' + level + '<br>Skor ' + score); }
      function present() { var s = {}; grid.forEach(function (row) { row.forEach(function (v) { if (v >= 0) s[v] = 1; }); }); var a = Object.keys(s).map(Number); return a.length ? a : [0]; }
      function fire() {
        if (shot || over || R.overlayOpen()) return;
        shot = { x: SX, y: SY, vx: Math.cos(aim) * 900, vy: Math.sin(aim) * 900, c: cur };
        cur = next; var p = present(); next = p[R.rand(p.length)];
        R.beep(500, 0.04, 'triangle', 0.03);
      }
      function nbrs(r, c) {
        var odd = r % 2, out = [[r, c - 1], [r, c + 1]];
        if (odd) out.push([r - 1, c], [r - 1, c + 1], [r + 1, c], [r + 1, c + 1]);
        else out.push([r - 1, c - 1], [r - 1, c], [r + 1, c - 1], [r + 1, c]);
        return out.filter(function (q) { return q[0] >= 0 && q[0] < grid.length && q[1] >= 0 && q[1] < colsIn(q[0]); });
      }
      function snap(x, y) {
        var best = null, bd = 1e9;
        for (var r = 0; r < grid.length; r++) for (var c = 0; c < colsIn(r); c++) {
          if (grid[r][c] >= 0) continue;
          var p = cellPos(r, c), d = (p.x - x) * (p.x - x) + (p.y - y) * (p.y - y);
          if (d < bd) { bd = d; best = [r, c]; }
        }
        return best;
      }
      function settle(r, c, color) {
        grid[r][c] = color;
        var group = [[r, c]], seen = {}; seen[r + ',' + c] = 1;
        for (var i = 0; i < group.length; i++) nbrs(group[i][0], group[i][1]).forEach(function (q) { var k = q[0] + ',' + q[1]; if (!seen[k] && grid[q[0]][q[1]] === color) { seen[k] = 1; group.push(q); } });
        shots++;
        if (group.length >= 3) {
          group.forEach(function (q) { var p = cellPos(q[0], q[1]); falling.push({ x: p.x, y: p.y, vx: (Math.random() - 0.5) * 100, vy: -100, c: grid[q[0]][q[1]], pop: true }); grid[q[0]][q[1]] = -1; });
          score += group.length * 10;
          // tavana bağlı olmayanları düşür
          var hold = {}, st = [];
          for (var c2 = 0; c2 < colsIn(0); c2++) if (grid[0][c2] >= 0) { hold['0,' + c2] = 1; st.push([0, c2]); }
          while (st.length) { var cc = st.pop(); nbrs(cc[0], cc[1]).forEach(function (q) { var k = q[0] + ',' + q[1]; if (!hold[k] && grid[q[0]][q[1]] >= 0) { hold[k] = 1; st.push(q); } }); }
          var dropped = 0;
          for (var rr = 0; rr < grid.length; rr++) for (var c3 = 0; c3 < colsIn(rr); c3++) if (grid[rr][c3] >= 0 && !hold[rr + ',' + c3]) {
            var p2 = cellPos(rr, c3); falling.push({ x: p2.x, y: p2.y, vx: (Math.random() - 0.5) * 80, vy: 0, c: grid[rr][c3] }); grid[rr][c3] = -1; dropped++;
          }
          score += dropped * 20;
          R.beep(700 + group.length * 40, 0.1, 'triangle', 0.05);
        } else if (shots % Math.max(4, 8 - level) === 0) {
          // tavan aşağı iner
          drop++; R.beep(200, 0.15, 'square', 0.04);
        }
        status();
        if (!grid.some(function (row) { return row.some(function (v) { return v >= 0; }); })) {
          level++; R.store.set('topatar.level', level);
          R.timeout(function () { R.overlay('Temizlendi! 🫧', 'Skor ' + score, [{ label: 'Bölüm ' + level, fn: reset }]); }, 500);
          return;
        }
        for (var r4 = 0; r4 < grid.length; r4++) for (var c4 = 0; c4 < colsIn(r4); c4++) if (grid[r4][c4] >= 0 && cellPos(r4, c4).y > SY - Rr * 3) {
          over = true;
          var best = R.best('topatar', score);
          R.timeout(function () { R.overlay('Toplar aşağı ulaştı', 'Skor: <b>' + score + '</b> · En iyi: ' + best, [{ label: 'Tekrar', fn: reset }]); }, 400);
          return;
        }
      }
      function update(dt) {
        falling.forEach(function (f) { f.vy += 900 * dt; f.x += f.vx * dt; f.y += f.vy * dt; });
        falling = falling.filter(function (f) { return f.y < H + 30; });
        if (!shot) return;
        var steps = 6;
        for (var s = 0; s < steps; s++) {
          shot.x += shot.vx * dt / steps; shot.y += shot.vy * dt / steps;
          if (shot.x < Rr) { shot.x = Rr; shot.vx = -shot.vx; }
          if (shot.x > W - Rr) { shot.x = W - Rr; shot.vx = -shot.vx; }
          var top = Rr + drop * ROWH, hitB = shot.y <= top;
          if (!hitB) for (var r = 0; r < grid.length && !hitB; r++) for (var c = 0; c < colsIn(r); c++) {
            if (grid[r][c] < 0) continue;
            var p = cellPos(r, c);
            if ((p.x - shot.x) * (p.x - shot.x) + (p.y - shot.y) * (p.y - shot.y) < Rr * Rr * 3.2) { hitB = true; break; }
          }
          if (hitB) { var sn = snap(shot.x, shot.y); var col = shot.c; shot = null; if (sn) settle(sn[0], sn[1], col); return; }
        }
      }
      function ball(x, y, c, r) {
        ctx.fillStyle = COLS[c]; ctx.beginPath(); ctx.arc(x, y, r - 1, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.arc(x - r * 0.3, y - r * 0.3, r * 0.3, 0, Math.PI * 2); ctx.fill();
      }
      function draw() {
        ctx.fillStyle = '#141826'; ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#263046'; ctx.fillRect(0, 0, W, drop * ROWH);
        ctx.strokeStyle = 'rgba(255,82,82,.4)'; ctx.setLineDash && ctx.setLineDash([6, 6]); ctx.beginPath(); ctx.moveTo(0, SY - Rr * 3); ctx.lineTo(W, SY - Rr * 3); ctx.stroke(); ctx.setLineDash && ctx.setLineDash([]);
        for (var r = 0; r < grid.length; r++) for (var c = 0; c < colsIn(r); c++) if (grid[r][c] >= 0) { var p = cellPos(r, c); ball(p.x, p.y, grid[r][c], Rr); }
        falling.forEach(function (f) { ball(f.x, f.y, f.c, Rr * (f.pop ? 0.8 : 1)); });
        // nişan çizgisi (bir sekme ile)
        if (!shot && !over) {
          ctx.fillStyle = 'rgba(255,255,255,.5)';
          var x = SX, y = SY, vx = Math.cos(aim), vy = Math.sin(aim);
          for (var i = 0; i < 40; i++) { x += vx * 14; y += vy * 14; if (x < Rr || x > W - Rr) vx = -vx; if (y < Rr) break; if (i % 2) ctx.fillRect(x - 1.5, y - 1.5, 3, 3); }
        }
        if (shot) ball(shot.x, shot.y, shot.c, Rr);
        ball(SX, SY, cur, Rr);
        ball(SX + Rr * 3, SY + Rr * 0.5, next, Rr * 0.7);
      }
      function setAim(e) {
        var r = cv.cv.getBoundingClientRect(), q = e.touches ? (e.touches[0] || e.changedTouches[0]) : e;
        var a = Math.atan2(q.clientY - r.top - SY, q.clientX - r.left - SX);
        aim = Math.max(-Math.PI + 0.15, Math.min(-0.15, a));
      }
      var down = false;
      R.on(cv.cv, 'touchstart', function (e) { e.preventDefault(); setAim(e); });
      R.on(cv.cv, 'touchmove', function (e) { e.preventDefault(); setAim(e); });
      R.on(cv.cv, 'touchend', function (e) { e.preventDefault(); fire(); });
      R.on(cv.cv, 'mousemove', function (e) { setAim(e); });
      R.on(cv.cv, 'mousedown', function () { down = true; });
      R.on(cv.cv, 'mouseup', function () { if (down) fire(); down = false; });
      R.on(cv.cv, 'click', function () {});
      R.keys(function (k) { if (k === 'left') aim = Math.max(-Math.PI + 0.15, aim - 0.08); else if (k === 'right') aim = Math.min(-0.15, aim + 0.08); else if (k === 'space' || k === 'up') fire(); else return false; return true; });
      R.loop(function (dt) { if (!R.overlayOpen()) update(dt); draw(); });
      reset();
    }
  });
})();
