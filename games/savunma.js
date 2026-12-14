// Şehir Savunması — düşen füzeleri havada patlat, şehirleri koru (Missile Command tarzı)
(function () {
  'use strict';
  R.register({
    id: 'savunma', name: 'Şehir Savunması', icon: '🎆', color: '#ff7043', desc: 'Füzeleri havada vur', cat: 'aksiyon',
    start: function (stage) {
      var sz = R.size();
      var W = Math.min(sz.w - 6, 520), H = Math.min(sz.h - 12, 620);
      var cv = R.canvas(W, H), ctx = cv.ctx;
      stage.appendChild(cv.cv);
      var cities, enemies, shots, blasts, score, wave, toSpawn, spawnT, ammo, playing, between;
      var GY = H - 30, BASE = { x: W / 2, y: GY - 14 };

      function reset() {
        cities = []; for (var i = 0; i < 6; i++) cities.push({ x: W * (i < 3 ? 0.1 + i * 0.13 : 0.64 + (i - 3) * 0.13), alive: true });
        enemies = []; shots = []; blasts = []; score = 0; wave = 0; playing = true;
        nextWave();
      }
      function nextWave() {
        wave++; toSpawn = 8 + wave * 3; spawnT = 0.5; ammo = 14 + wave * 3; between = 0; status();
      }
      function status() { R.status('Skor ' + score + '<br>Dalga ' + wave); }
      function spawn() {
        var targets = cities.filter(function (c) { return c.alive; }).map(function (c) { return c.x; }).concat([BASE.x]);
        var tx = targets[R.rand(targets.length)] + (Math.random() - 0.5) * 30;
        var sx = Math.random() * W, sp = 28 + wave * 7 + Math.random() * 20;
        var d = Math.sqrt((tx - sx) * (tx - sx) + GY * GY);
        enemies.push({ sx: sx, sy: 0, x: sx, y: 0, vx: (tx - sx) / d * sp, vy: GY / d * sp, split: wave > 2 && Math.random() < 0.15 });
      }
      function fire(x, y) {
        if (!playing || ammo <= 0 || y > GY - 20 || R.overlayOpen()) return;
        ammo--;
        var dx = x - BASE.x, dy = y - BASE.y, d = Math.sqrt(dx * dx + dy * dy);
        shots.push({ x: BASE.x, y: BASE.y, tx: x, ty: y, vx: dx / d * 520, vy: dy / d * 520, left: d / 520 });
        R.beep(700, 0.05, 'square', 0.03); status();
      }
      function update(dt) {
        if (!playing) return;
        if (toSpawn > 0) { spawnT -= dt; if (spawnT <= 0) { spawn(); toSpawn--; spawnT = Math.max(0.35, 1.6 - wave * 0.12) * (0.5 + Math.random()); } }
        shots.forEach(function (s) { s.x += s.vx * dt; s.y += s.vy * dt; s.left -= dt; if (s.left <= 0) { blasts.push({ x: s.tx, y: s.ty, r: 0, t: 0 }); R.beep(220, 0.2, 'sawtooth', 0.04); } });
        shots = shots.filter(function (s) { return s.left > 0; });
        blasts.forEach(function (b) { b.t += dt; b.r = b.t < 0.5 ? b.t / 0.5 * 38 : Math.max(0, 38 - (b.t - 0.5) / 0.5 * 38); });
        blasts = blasts.filter(function (b) { return b.t < 1; });
        for (var i = enemies.length - 1; i >= 0; i--) {
          var e = enemies[i];
          e.x += e.vx * dt; e.y += e.vy * dt;
          if (e.split && e.y > GY * 0.4) {
            e.split = false;
            for (var k = 0; k < 2; k++) { var a = enemies[i]; enemies.push({ sx: a.x, sy: a.y, x: a.x, y: a.y, vx: a.vx + (k ? 30 : -30), vy: a.vy, split: false }); }
          }
          var dead = blasts.some(function (b) { return (b.x - e.x) * (b.x - e.x) + (b.y - e.y) * (b.y - e.y) < b.r * b.r; });
          if (dead) { enemies.splice(i, 1); score += 25 * wave; status(); continue; }
          if (e.y >= GY) {
            enemies.splice(i, 1);
            blasts.push({ x: e.x, y: GY, r: 0, t: 0.2 });
            cities.forEach(function (c) { if (c.alive && Math.abs(c.x - e.x) < 22) { c.alive = false; R.beep(80, 0.5, 'sawtooth', 0.08); } });
          }
        }
        if (!cities.some(function (c) { return c.alive; })) {
          playing = false;
          var best = R.best('savunma', score);
          R.timeout(function () { R.overlay('Şehirler düştü', 'Skor: <b>' + score + '</b> · Dalga ' + wave + '<br>En iyi: ' + best, [{ label: 'Tekrar', fn: reset }]); }, 800);
          return;
        }
        if (!toSpawn && !enemies.length) {
          between += dt;
          if (between > 1.2) {
            var bonus = ammo * 5 + cities.filter(function (c) { return c.alive; }).length * 100;
            score += bonus; R.beep(880, 0.2, 'triangle', 0.05);
            nextWave();
          }
        }
      }
      function draw() {
        ctx.fillStyle = '#070a18'; ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#3e2723'; ctx.fillRect(0, GY, W, H - GY);
        cities.forEach(function (c) {
          if (c.alive) {
            ctx.fillStyle = '#4fc3f7'; ctx.fillRect(c.x - 16, GY - 12, 10, 12); ctx.fillRect(c.x - 6, GY - 20, 10, 20); ctx.fillRect(c.x + 4, GY - 14, 12, 14);
            ctx.fillStyle = '#ffeb3b'; ctx.fillRect(c.x - 3, GY - 16, 3, 3); ctx.fillRect(c.x + 8, GY - 10, 3, 3);
          } else { ctx.fillStyle = '#4e342e'; ctx.fillRect(c.x - 16, GY - 5, 32, 5); }
        });
        ctx.fillStyle = '#90a4ae'; ctx.beginPath(); ctx.moveTo(BASE.x - 22, GY); ctx.lineTo(BASE.x, GY - 22); ctx.lineTo(BASE.x + 22, GY); ctx.fill();
        enemies.forEach(function (e) {
          ctx.strokeStyle = 'rgba(255,82,82,.6)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(e.sx, e.sy); ctx.lineTo(e.x, e.y); ctx.stroke();
          ctx.fillStyle = '#fff'; ctx.fillRect(e.x - 2, e.y - 2, 4, 4);
        });
        shots.forEach(function (s) {
          ctx.strokeStyle = 'rgba(100,255,180,.7)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(BASE.x, BASE.y); ctx.lineTo(s.x, s.y); ctx.stroke();
          ctx.strokeStyle = '#fff'; ctx.beginPath(); ctx.moveTo(s.tx - 5, s.ty - 5); ctx.lineTo(s.tx + 5, s.ty + 5); ctx.moveTo(s.tx + 5, s.ty - 5); ctx.lineTo(s.tx - 5, s.ty + 5); ctx.stroke();
        });
        blasts.forEach(function (b) { ctx.fillStyle = Math.floor(b.t * 20) % 2 ? '#ffeb3b' : '#ff7043'; ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.fill(); });
        ctx.fillStyle = '#fff'; ctx.font = 'bold 13px sans-serif'; ctx.fillText('🚀 ' + ammo, 8, GY + 20);
      }
      function tap(e) {
        e.preventDefault();
        var r = cv.cv.getBoundingClientRect(), q = e.touches ? e.touches[0] : e;
        fire(q.clientX - r.left, q.clientY - r.top);
      }
      R.on(cv.cv, 'touchstart', tap); R.on(cv.cv, 'mousedown', tap);
      R.loop(function (dt) { if (!R.overlayOpen()) update(dt); draw(); });
      reset(); playing = false;
      R.overlay('🎆 Şehir Savunması', 'Düşen füzelerin önüne dokun. Karşı füzen o noktada patlar. Cephanen sınırlı, dalga sonunda kalan cephane ve şehirler puan verir.', [{ label: 'Başla', fn: reset }]);
    }
  });
})();
