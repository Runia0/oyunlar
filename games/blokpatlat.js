// Blok Patlat — parçaları 8x8 tahtaya yerleştir, dolan satır ve sütunları patlat
(function () {
  'use strict';
  var N = 8;
  var SHAPES = [
    [[0, 0]], [[0, 0], [1, 0]], [[0, 0], [0, 1]], [[0, 0], [1, 0], [2, 0]], [[0, 0], [0, 1], [0, 2]],
    [[0, 0], [1, 0], [2, 0], [3, 0]], [[0, 0], [0, 1], [0, 2], [0, 3]], [[0, 0], [1, 0], [0, 1], [1, 1]],
    [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1], [0, 2], [1, 2], [2, 2]], [[0, 0], [0, 1], [1, 1]], [[1, 0], [0, 1], [1, 1]],
    [[0, 0], [1, 0], [0, 1]], [[0, 0], [1, 0], [1, 1]], [[0, 0], [0, 1], [0, 2], [1, 2]], [[0, 0], [1, 0], [2, 0], [0, 1]],
    [[0, 0], [1, 0], [2, 0], [1, 1]], [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0]], [[0, 0], [0, 1], [0, 2], [0, 3], [0, 4]]
  ];
  var COLS = ['#ef5350', '#ffa726', '#ffee58', '#66bb6a', '#29b6f6', '#ab47bc', '#ec407a'];

  R.register({
    id: 'blokpatlat', name: 'Blok Patlat', icon: '🟪', color: '#ab47bc', desc: 'Parçaları yerleştir', cat: 'bulmaca',
    start: function (stage) {
      var sz = R.size();
      var cs = Math.floor(Math.min((sz.w - 20) / N, (sz.h - 150) / N, 48));
      var B = cs * N;
      var cv = R.canvas(Math.max(B, Math.min(sz.w - 10, B + 20)), B + cs * 4 + 20), ctx = cv.ctx;
      var CW = cv.w, OX = (CW - B) / 2;
      stage.appendChild(cv.cv);
      var grid, tray, score, drag, flash, combo;

      function newTray() {
        tray = [];
        for (var i = 0; i < 3; i++) tray.push({ s: SHAPES[R.rand(SHAPES.length)], c: COLS[R.rand(COLS.length)], used: false });
      }
      function reset() { grid = []; for (var i = 0; i < N * N; i++) grid.push(null); score = 0; combo = 0; flash = []; newTray(); status(); }
      function status() { R.status('Skor ' + score + '<br>En iyi ' + (R.best('blokpatlat') || 0)); }
      function fits(s, gx, gy) {
        for (var i = 0; i < s.length; i++) { var x = gx + s[i][0], y = gy + s[i][1]; if (x < 0 || y < 0 || x >= N || y >= N || grid[y * N + x]) return false; }
        return true;
      }
      function anyFit() {
        return tray.some(function (p) { if (p.used) return false; for (var y = 0; y < N; y++) for (var x = 0; x < N; x++) if (fits(p.s, x, y)) return true; return false; });
      }
      function place(p, gx, gy) {
        p.s.forEach(function (c) { grid[(gy + c[1]) * N + gx + c[0]] = p.c; });
        p.used = true; score += p.s.length;
        var rows = [], cols = [], x, y;
        for (y = 0; y < N; y++) { var full = true; for (x = 0; x < N; x++) if (!grid[y * N + x]) full = false; if (full) rows.push(y); }
        for (x = 0; x < N; x++) { var full2 = true; for (y = 0; y < N; y++) if (!grid[y * N + x]) full2 = false; if (full2) cols.push(x); }
        var lines = rows.length + cols.length;
        if (lines) {
          combo++;
          rows.forEach(function (r) { for (var k = 0; k < N; k++) { flash.push({ i: r * N + k, t: 0.3, c: grid[r * N + k] }); grid[r * N + k] = null; } });
          cols.forEach(function (c) { for (var k = 0; k < N; k++) { if (grid[k * N + c]) flash.push({ i: k * N + c, t: 0.3, c: grid[k * N + c] }); grid[k * N + c] = null; } });
          score += lines * 10 * lines * combo;
          R.beep(600 + lines * 150, 0.15, 'triangle', 0.06);
        } else { combo = 0; R.beep(400, 0.04, 'square', 0.03); }
        if (tray.every(function (q) { return q.used; })) newTray();
        status();
        if (!anyFit()) {
          var best = R.best('blokpatlat', score);
          R.timeout(function () { R.overlay('Yer kalmadı!', 'Skor: <b>' + score + '</b> · En iyi: ' + best, [{ label: 'Tekrar', fn: reset }]); }, 400);
        }
      }
      function trayPos(i) { return { x: CW / 3 * i + CW / 6, y: B + 20 + cs * 2 }; }
      function cell(x, y, c, size) {
        ctx.fillStyle = c; ctx.fillRect(x + 1, y + 1, size - 2, size - 2);
        ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fillRect(x + 1, y + 1, size - 2, size * 0.2);
      }
      function draw() {
        ctx.clearRect(0, 0, CW, cv.h);
        ctx.fillStyle = '#1d1916'; ctx.fillRect(OX, 0, B, B);
        for (var i = 0; i < N * N; i++) {
          var x = OX + (i % N) * cs, y = Math.floor(i / N) * cs;
          if (grid[i]) cell(x, y, grid[i], cs); else { ctx.fillStyle = '#2a2420'; ctx.fillRect(x + 1, y + 1, cs - 2, cs - 2); }
        }
        // önizleme
        if (drag && drag.gx !== null) {
          var ok = fits(drag.p.s, drag.gx, drag.gy);
          drag.p.s.forEach(function (c) {
            var gx = drag.gx + c[0], gy = drag.gy + c[1];
            if (gx >= 0 && gy >= 0 && gx < N && gy < N) { ctx.fillStyle = ok ? 'rgba(255,255,255,.3)' : 'rgba(255,0,0,.25)'; ctx.fillRect(OX + gx * cs + 1, gy * cs + 1, cs - 2, cs - 2); }
          });
        }
        flash.forEach(function (f) { ctx.globalAlpha = f.t / 0.3; cell(OX + (f.i % N) * cs, Math.floor(f.i / N) * cs, '#fff', cs); });
        ctx.globalAlpha = 1;
        var ts = cs * 0.55;
        tray.forEach(function (p, i) {
          if (p.used || (drag && drag.p === p)) return;
          var c = trayPos(i), w = 0, h = 0;
          p.s.forEach(function (q) { w = Math.max(w, q[0] + 1); h = Math.max(h, q[1] + 1); });
          p.s.forEach(function (q) { cell(c.x - w * ts / 2 + q[0] * ts, c.y - h * ts / 2 + q[1] * ts, p.c, ts); });
        });
        if (drag) drag.p.s.forEach(function (q) { cell(drag.x + q[0] * cs, drag.y + q[1] * cs, drag.p.c, cs); });
      }
      function pt(e) { var r = cv.cv.getBoundingClientRect(), q = e.touches ? (e.touches[0] || e.changedTouches[0]) : e; return { x: q.clientX - r.left, y: q.clientY - r.top }; }
      function start(e) {
        if (R.overlayOpen()) return;
        var p = pt(e);
        tray.forEach(function (tp, i) {
          var c = trayPos(i);
          if (!tp.used && Math.abs(p.x - c.x) < CW / 6 && p.y > B + 4) {
            e.preventDefault();
            var w = 0, h = 0; tp.s.forEach(function (q) { w = Math.max(w, q[0] + 1); h = Math.max(h, q[1] + 1); });
            drag = { p: tp, w: w, h: h, x: 0, y: 0, gx: null, gy: null };
            move(e);
          }
        });
      }
      function move(e) {
        if (!drag) return; e.preventDefault();
        var p = pt(e);
        // parmağın üstünde göster ki parça görünsün
        drag.x = p.x - drag.w * cs / 2; drag.y = p.y - drag.h * cs - cs * 1.2;
        drag.gx = Math.round((drag.x - OX) / cs); drag.gy = Math.round(drag.y / cs);
      }
      function end(e) {
        if (!drag) return; e.preventDefault();
        if (drag.gx !== null && fits(drag.p.s, drag.gx, drag.gy)) place(drag.p, drag.gx, drag.gy);
        drag = null;
      }
      R.on(cv.cv, 'touchstart', start); R.on(cv.cv, 'touchmove', move); R.on(cv.cv, 'touchend', end);
      R.on(cv.cv, 'mousedown', start); R.on(cv.cv, 'mousemove', move); R.on(document, 'mouseup', end);
      R.loop(function (dt) { flash.forEach(function (f) { f.t -= dt; }); flash = flash.filter(function (f) { return f.t > 0; }); draw(); });
      reset();
    }
  });
})();
