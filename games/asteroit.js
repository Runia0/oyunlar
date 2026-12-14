// Asteroit — gemini döndür, it, ateş et; kayaları parçala
(function () {
  'use strict';
  R.register({
    id: 'asteroit', name: 'Asteroit', icon: '☄️', color: '#b0bec5', desc: 'Kayaları parçala', cat: 'aksiyon',
    start: function (stage) {
      var sz = R.size();
      var W = Math.min(sz.w - 6, 520), H = Math.min(sz.h - 70, 560);
      var cv = R.canvas(W, H), ctx = cv.ctx;
      stage.appendChild(cv.cv);
      var pad = R.el('div', 'row pad mt');
      var bL = R.el('button', 'btn ghost', '⟲'), bR = R.el('button', 'btn ghost', '⟳'), bT = R.el('button', 'btn ghost', '▲'), bF = R.el('button', 'btn', '●');
      [bL, bR, bT, bF].forEach(function (b) { pad.appendChild(b); });
      stage.appendChild(pad);
      var ship, rocks, shots, parts, score, lives, level, keys = {}, fireT, inv, playing;

      function rock(x, y, r) {
        var pts = [], n = 10;
        for (var i = 0; i < n; i++) pts.push(r * (0.7 + Math.random() * 0.35));
        var a = Math.random() * Math.PI * 2, s = 30 + Math.random() * 40 + level * 8;
        return { x: x, y: y, r: r, vx: Math.cos(a) * s, vy: Math.sin(a) * s, pts: pts, rot: 0, vr: (Math.random() - 0.5) * 2 };
      }
      function newLevel() {
        rocks = [];
        for (var i = 0; i < 3 + level; i++) {
          var x, y; do { x = Math.random() * W; y = Math.random() * H; } while (Math.abs(x - ship.x) < 120 && Math.abs(y - ship.y) < 120);
          rocks.push(rock(x, y, 40));
        }
      }
      function reset() {
        ship = { x: W / 2, y: H / 2, a: -Math.PI / 2, vx: 0, vy: 0 };
        shots = []; parts = []; score = 0; lives = 3; level = 1; fireT = 0; inv = 2; playing = true;
        newLevel(); status();
      }
      function status() { R.status('Skor ' + score + '<br>♥' + lives + ' · Dalga ' + level); }
      function wrap(o) { if (o.x < -40) o.x += W + 80; if (o.x > W + 40) o.x -= W + 80; if (o.y < -40) o.y += H + 80; if (o.y > H + 40) o.y -= H + 80; }
      function boom(x, y, n, c) { for (var i = 0; i < n; i++) parts.push({ x: x, y: y, vx: (Math.random() - 0.5) * 220, vy: (Math.random() - 0.5) * 220, t: 0.6, c: c || '#cfd8dc' }); }
      function update(dt) {
        parts.forEach(function (q) { q.x += q.vx * dt; q.y += q.vy * dt; q.t -= dt; });
        parts = parts.filter(function (q) { return q.t > 0; });
        rocks.forEach(function (r) { r.x += r.vx * dt; r.y += r.vy * dt; r.rot += r.vr * dt; wrap(r); });
        if (!playing) return;
        if (keys.l) ship.a -= 4.2 * dt;
        if (keys.r) ship.a += 4.2 * dt;
        if (keys.t) { ship.vx += Math.cos(ship.a) * 260 * dt; ship.vy += Math.sin(ship.a) * 260 * dt; if (Math.random() < 0.6) parts.push({ x: ship.x - Math.cos(ship.a) * 12, y: ship.y - Math.sin(ship.a) * 12, vx: -Math.cos(ship.a) * 120, vy: -Math.sin(ship.a) * 120, t: 0.25, c: '#ffab40' }); }
        ship.vx *= Math.pow(0.6, dt); ship.vy *= Math.pow(0.6, dt);
        ship.x += ship.vx * dt; ship.y += ship.vy * dt; wrap(ship);
        inv = Math.max(0, inv - dt);
        fireT -= dt;
        if (keys.f && fireT <= 0) { fireT = 0.22; shots.push({ x: ship.x + Math.cos(ship.a) * 14, y: ship.y + Math.sin(ship.a) * 14, vx: Math.cos(ship.a) * 480 + ship.vx, vy: Math.sin(ship.a) * 480 + ship.vy, t: 0.9 }); R.beep(880, 0.03, 'square', 0.015); }
        shots.forEach(function (s) { s.x += s.vx * dt; s.y += s.vy * dt; s.t -= dt; wrap(s); });
        shots = shots.filter(function (s) { return s.t > 0; });
        for (var i = rocks.length - 1; i >= 0; i--) {
          var r = rocks[i];
          for (var j = shots.length - 1; j >= 0; j--) {
            var s = shots[j];
            if ((s.x - r.x) * (s.x - r.x) + (s.y - r.y) * (s.y - r.y) < r.r * r.r) {
              shots.splice(j, 1); rocks.splice(i, 1);
              score += r.r > 30 ? 20 : r.r > 15 ? 50 : 100;
              boom(r.x, r.y, 10);
              R.beep(r.r > 30 ? 120 : 220, 0.1, 'sawtooth', 0.04);
              if (r.r > 15) { rocks.push(rock(r.x, r.y, r.r / 2)); rocks.push(rock(r.x, r.y, r.r / 2)); }
              status();
              break;
            }
          }
        }
        if (!inv) for (i = 0; i < rocks.length; i++) {
          var rr = rocks[i];
          if ((ship.x - rr.x) * (ship.x - rr.x) + (ship.y - rr.y) * (ship.y - rr.y) < (rr.r * 0.8 + 10) * (rr.r * 0.8 + 10)) {
            lives--; boom(ship.x, ship.y, 24, '#4fc3f7'); R.beep(100, 0.4, 'sawtooth', 0.06);
            ship.x = W / 2; ship.y = H / 2; ship.vx = ship.vy = 0; inv = 2.5; status();
            if (lives <= 0) {
              playing = false;
              var best = R.best('asteroit', score);
              R.timeout(function () { R.overlay('Gemin parçalandı', 'Skor: <b>' + score + '</b> · Dalga ' + level + '<br>En iyi: ' + best, [{ label: 'Tekrar', fn: reset }]); }, 600);
            }
            break;
          }
        }
        if (!rocks.length) { level++; inv = 2; newLevel(); status(); R.beep(660, 0.2, 'triangle', 0.05); }
      }
      function draw() {
        ctx.fillStyle = '#05070c'; ctx.fillRect(0, 0, W, H);
        ctx.strokeStyle = '#cfd8dc'; ctx.lineWidth = 2;
        rocks.forEach(function (r) {
          ctx.beginPath();
          for (var i = 0; i < r.pts.length; i++) {
            var a = r.rot + i / r.pts.length * Math.PI * 2;
            var x = r.x + Math.cos(a) * r.pts[i], y = r.y + Math.sin(a) * r.pts[i];
            if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
          }
          ctx.closePath(); ctx.stroke();
        });
        ctx.fillStyle = '#ffeb3b'; shots.forEach(function (s) { ctx.fillRect(s.x - 2, s.y - 2, 4, 4); });
        parts.forEach(function (q) { ctx.globalAlpha = q.t / 0.6; ctx.fillStyle = q.c; ctx.fillRect(q.x - 1.5, q.y - 1.5, 3, 3); });
        ctx.globalAlpha = 1;
        if (playing && !(inv > 0 && Math.floor(inv * 10) % 2)) {
          ctx.save(); ctx.translate(ship.x, ship.y); ctx.rotate(ship.a);
          ctx.strokeStyle = '#4fc3f7'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(14, 0); ctx.lineTo(-10, -9); ctx.lineTo(-6, 0); ctx.lineTo(-10, 9); ctx.closePath(); ctx.stroke();
          ctx.restore();
        }
      }
      function hold(b, k) { R.press(b, function () { keys[k] = true; }); R.on(b, 'touchend', function () { keys[k] = false; }); R.on(b, 'mouseup', function () { keys[k] = false; }); R.on(b, 'mouseleave', function () { keys[k] = false; }); }
      hold(bL, 'l'); hold(bR, 'r'); hold(bT, 't'); hold(bF, 'f');
      R.on(document, 'keydown', function (e) { var m = { 37: 'l', 39: 'r', 38: 't', 32: 'f' }[e.keyCode]; if (m) { keys[m] = true; e.preventDefault(); } });
      R.on(document, 'keyup', function (e) { var m = { 37: 'l', 39: 'r', 38: 't', 32: 'f' }[e.keyCode]; if (m) keys[m] = false; });
      R.loop(function (dt) { if (!R.overlayOpen()) update(dt); draw(); });
      reset(); playing = false;
      R.overlay('☄️ Asteroit', '⟲ ⟳ döndür · ▲ ileri it · ● ateş. Büyük kayalar parçalanır, küçükler daha çok puan verir.', [{ label: 'Başla', fn: reset }]);
    }
  });
})();
