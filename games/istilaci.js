// Uzaylı İstilası — sıra sıra inen uzaylıları vur, siperlerin arkasına saklan
(function () {
  'use strict';
  var SHAPES = [
    ['..#.....#..', '...#...#...', '..#######..', '.##.###.##.', '###########', '#.#######.#', '#.#.....#.#', '...##.##...'],
    ['...####...', '.########.', '##########', '###.##.###', '##########', '..##..##..', '.##.##.##.', '##......##'],
    ['...##...', '..####..', '.######.', '##.##.##', '########', '.#.##.#.', '#......#', '.#....#.']
  ];
  R.register({
    id: 'istilaci', name: 'Uzaylı İstilası', icon: '👾', color: '#76ff03', desc: 'Klasik uzay savunması', cat: 'aksiyon',
    start: function (stage) {
      var sz = R.size();
      var W = Math.min(sz.w - 6, 480), H = Math.min(sz.h - 70, 560);
      var cv = R.canvas(W, H), ctx = cv.ctx;
      stage.appendChild(cv.cv);
      var pad = R.el('div', 'row pad mt');
      var bL = R.el('button', 'btn ghost', '◀'), bF = R.el('button', 'btn', '●'), bR = R.el('button', 'btn ghost', '▶');
      pad.appendChild(bL); pad.appendChild(bF); pad.appendChild(bR); stage.appendChild(pad);
      var keys = {}, ship, aliens, shots, bombs, bunkers, parts, ufo, score, lives, wave, dir, stepT, playing, fireT, animF = 0;
      var cols = 9, rows = 5, aw = Math.floor(W / 15), ah = Math.floor(aw * 0.75), gap = Math.floor(W / 12);

      // Uzaylı görsellerini önceden çiz (hız için)
      var sprites = SHAPES.map(function (sh, i) {
        var c = document.createElement('canvas'), px = 3;
        c.width = sh[0].length * px; c.height = sh.length * px;
        var x2 = c.getContext('2d'); x2.fillStyle = ['#ff4081', '#40c4ff', '#76ff03'][i];
        sh.forEach(function (row, y) { for (var x = 0; x < row.length; x++) if (row.charAt(x) === '#') x2.fillRect(x * px, y * px, px, px); });
        return c;
      });
      function makeWave() {
        aliens = [];
        var top = 40 + Math.min(wave - 1, 6) * 12;
        for (var r = 0; r < rows; r++) for (var c = 0; c < cols; c++)
          aliens.push({ x: 10 + c * gap, y: top + r * (ah + 10), t: r === 0 ? 0 : r < 3 ? 1 : 2, alive: true });
        dir = 1; stepT = 0; bombs = []; shots = [];
      }
      function makeBunkers() {
        bunkers = [];
        var n = 4, bw = Math.floor(W / 9), bh = 24, by = H - 110;
        for (var i = 0; i < n; i++) {
          var bx = Math.round((i + 0.5) * W / n - bw / 2);
          for (var x = 0; x < bw; x += 4) for (var y = 0; y < bh; y += 4) {
            if (y > bh - 10 && x > bw * 0.3 && x < bw * 0.7) continue;
            bunkers.push({ x: bx + x, y: by + y, hp: 2 });
          }
        }
      }
      function reset() {
        ship = { x: W / 2 }; score = 0; lives = 3; wave = 1; parts = []; ufo = null; fireT = 0; playing = true;
        makeWave(); makeBunkers(); status();
      }
      function status() { R.status('Skor ' + score + '<br>♥' + lives + ' · Dalga ' + wave); }
      function boom(x, y, c) { for (var i = 0; i < 10; i++) parts.push({ x: x, y: y, vx: (Math.random() - 0.5) * 200, vy: (Math.random() - 0.5) * 200, t: 0.5, c: c }); }
      function hitBunker(o) {
        for (var i = 0; i < bunkers.length; i++) { var b = bunkers[i]; if (o.x > b.x - 2 && o.x < b.x + 6 && o.y > b.y - 2 && o.y < b.y + 6) { b.hp--; if (b.hp <= 0) bunkers.splice(i, 1); return true; } }
        return false;
      }
      function update(dt) {
        parts.forEach(function (q) { q.x += q.vx * dt; q.y += q.vy * dt; q.t -= dt; });
        parts = parts.filter(function (q) { return q.t > 0; });
        if (!playing) return;
        var sp = 220;
        if (keys.l) ship.x = Math.max(16, ship.x - sp * dt);
        if (keys.r) ship.x = Math.min(W - 16, ship.x + sp * dt);
        fireT -= dt;
        if (keys.f && fireT <= 0 && shots.length < 2) { shots.push({ x: ship.x, y: H - 44 }); fireT = 0.35; R.beep(1200, 0.04, 'square', 0.02); }
        shots.forEach(function (s) { s.y -= 460 * dt; });
        var alive = aliens.filter(function (a) { return a.alive; });
        // Uzaylı adımı: azaldıkça hızlanır
        var interval = Math.max(0.05, 0.7 * alive.length / (cols * rows) - wave * 0.02 + 0.05);
        stepT += dt;
        if (stepT >= interval) {
          stepT = 0; animF ^= 1;
          var edge = false;
          alive.forEach(function (a) { if ((dir > 0 && a.x + aw + 8 > W) || (dir < 0 && a.x - 8 < 0)) edge = true; });
          if (edge) { dir = -dir; alive.forEach(function (a) { a.y += 14; }); }
          else alive.forEach(function (a) { a.x += dir * 8; });
          R.beep(animF ? 90 : 70, 0.05, 'square', 0.02);
        }
        // Bomba
        if (alive.length && Math.random() < dt * (0.9 + wave * 0.25)) {
          var shooter = alive[R.rand(alive.length)];
          bombs.push({ x: shooter.x + aw / 2, y: shooter.y + ah, v: 160 + wave * 15 });
        }
        bombs.forEach(function (b) { b.y += b.v * dt; });
        // UFO
        if (!ufo && Math.random() < dt * 0.06) ufo = { x: -40, v: 90 };
        if (ufo) { ufo.x += ufo.v * dt; if (ufo.x > W + 40) ufo = null; }
        // Çarpışmalar
        for (var i = shots.length - 1; i >= 0; i--) {
          var s = shots[i], gone = s.y < 0 || hitBunker(s);
          if (!gone) for (var j = 0; j < alive.length; j++) {
            var a = alive[j];
            if (s.x > a.x && s.x < a.x + aw && s.y > a.y && s.y < a.y + ah) {
              a.alive = false; gone = true; score += [30, 20, 10][a.t]; boom(a.x + aw / 2, a.y + ah / 2, ['#ff4081', '#40c4ff', '#76ff03'][a.t]);
              R.beep(300, 0.06, 'sawtooth', 0.03); status(); break;
            }
          }
          if (!gone && ufo && s.y < 34 && Math.abs(s.x - ufo.x) < 22) { score += [50, 100, 150, 300][R.rand(4)]; boom(ufo.x, 22, '#ffeb3b'); ufo = null; gone = true; status(); R.beep(600, 0.2, 'triangle', 0.05); }
          if (gone) shots.splice(i, 1);
        }
        for (i = bombs.length - 1; i >= 0; i--) {
          var b = bombs[i];
          if (b.y > H || hitBunker(b)) { bombs.splice(i, 1); continue; }
          if (b.y > H - 50 && b.y < H - 30 && Math.abs(b.x - ship.x) < 15) {
            bombs.splice(i, 1); lives--; boom(ship.x, H - 40, '#4fc3f7'); R.beep(100, 0.4, 'sawtooth', 0.06); status();
            if (lives <= 0) return over();
          }
        }
        alive.forEach(function (a) { bunkers = bunkers.filter(function (k) { return !(k.x > a.x - 4 && k.x < a.x + aw && k.y > a.y && k.y < a.y + ah); }); });
        for (j = 0; j < alive.length; j++) if (alive[j].alive && alive[j].y + ah > H - 50) return over();
        if (!aliens.some(function (a) { return a.alive; })) { wave++; makeWave(); if (wave % 3 === 1) makeBunkers(); status(); R.beep(660, 0.25, 'triangle', 0.05); }
      }
      function over() {
        playing = false;
        var best = R.best('istilaci', score);
        R.timeout(function () { R.overlay('Dünya düştü!', 'Skor: <b>' + score + '</b> · Dalga ' + wave + '<br>En iyi: ' + best, [{ label: 'Tekrar', fn: reset }]); }, 500);
      }
      function draw() {
        ctx.fillStyle = '#020308'; ctx.fillRect(0, 0, W, H);
        aliens.forEach(function (a) {
          if (!a.alive) return;
          var sp = sprites[a.t];
          ctx.save(); ctx.translate(a.x, a.y); if (animF) { ctx.translate(aw, 0); ctx.scale(-1, 1); }
          ctx.drawImage(sp, 0, 0, aw, ah); ctx.restore();
        });
        ctx.fillStyle = '#76ff03'; bunkers.forEach(function (b) { ctx.globalAlpha = b.hp === 2 ? 1 : 0.5; ctx.fillRect(b.x, b.y, 4, 4); });
        ctx.globalAlpha = 1;
        if (ufo) { ctx.fillStyle = '#ff5252'; ctx.beginPath(); ctx.ellipse ? ctx.ellipse(ufo.x, 22, 20, 7, 0, 0, 7) : ctx.arc(ufo.x, 22, 14, 0, 7); ctx.fill(); ctx.fillStyle = '#ffeb3b'; ctx.fillRect(ufo.x - 8, 14, 16, 4); }
        ctx.fillStyle = '#fff'; shots.forEach(function (s) { ctx.fillRect(s.x - 1, s.y - 8, 2, 10); });
        ctx.fillStyle = '#ffab40'; bombs.forEach(function (b) { ctx.fillRect(b.x - 1.5, b.y - 6, 3, 8); });
        parts.forEach(function (q) { ctx.globalAlpha = q.t * 2; ctx.fillStyle = q.c; ctx.fillRect(q.x, q.y, 3, 3); });
        ctx.globalAlpha = 1;
        if (playing) { ctx.fillStyle = '#4fc3f7'; ctx.fillRect(ship.x - 14, H - 34, 28, 8); ctx.fillRect(ship.x - 3, H - 42, 6, 8); }
        ctx.fillStyle = '#76ff03'; ctx.fillRect(0, H - 20, W, 1);
      }
      function hold(b, k) { R.press(b, function () { keys[k] = true; }); R.on(b, 'touchend', function () { keys[k] = false; }); R.on(b, 'mouseup', function () { keys[k] = false; }); R.on(b, 'mouseleave', function () { keys[k] = false; }); }
      hold(bL, 'l'); hold(bR, 'r'); hold(bF, 'f');
      R.on(document, 'keydown', function (e) { var m = { 37: 'l', 39: 'r', 32: 'f', 38: 'f' }[e.keyCode]; if (m) { keys[m] = true; e.preventDefault(); } });
      R.on(document, 'keyup', function (e) { var m = { 37: 'l', 39: 'r', 32: 'f', 38: 'f' }[e.keyCode]; if (m) keys[m] = false; });
      R.loop(function (dt) { if (!R.overlayOpen()) update(dt); draw(); });
      reset(); playing = false;
      R.overlay('👾 Uzaylı İstilası', '◀ ▶ hareket, ● ateş. Siperler seni korur ama aşınır. Uzaylılar azaldıkça hızlanır. Üstte geçen UFO sürpriz puan verir.', [{ label: 'Başla', fn: reset }]);
    }
  });
})();
