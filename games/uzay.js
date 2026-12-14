// Uzay Savaşı — gemini sürükle, otomatik ateş et, dalgaları geç
(function () {
  'use strict';

  R.register({
    id: 'uzay', name: 'Uzay Savaşı', icon: '🚀', color: '#7e57c2', desc: 'Dalgaları yok et', cat: 'aksiyon',
    start: function (stage) {
      var sz = R.size();
      var W = Math.min(sz.w - 6, 420), H = Math.min(sz.h - 12, 640);
      var cv = R.canvas(W, H), ctx = cv.ctx;
      stage.appendChild(cv.cv);
      var ship, bullets, enemies, eb, parts, stars, score, lives, wave, fireT, spawnT, inv, playing, targetX, powerT, power;

      function reset() {
        ship = { x: W / 2, y: H - 50 }; targetX = W / 2;
        bullets = []; enemies = []; eb = []; parts = []; score = 0; lives = 3; wave = 0; fireT = 0; spawnT = 0; inv = 0; power = 0; powerT = 0;
        stars = []; for (var i = 0; i < 50; i++) stars.push({ x: Math.random() * W, y: Math.random() * H, s: 0.3 + Math.random() * 1.2 });
        nextWave(); playing = true; status();
      }
      function status() { R.status('Skor ' + score + '<br>♥' + lives + ' · Dalga ' + wave); }
      function nextWave() {
        wave++;
        var rows = Math.min(2 + Math.floor(wave / 2), 5), cols = Math.min(4 + Math.floor(wave / 3), 7);
        var gx = (W - 40) / cols;
        for (var r = 0; r < rows; r++) for (var c = 0; c < cols; c++) {
          enemies.push({ x: 20 + gx * (c + 0.5), y: -40 - r * 40, ty: 50 + r * 38, hp: r === 0 && wave > 2 ? 2 : 1, t: Math.random() * 6, kind: r % 3 });
        }
      }
      function boom(x, y, col, n) { for (var i = 0; i < (n || 10); i++) parts.push({ x: x, y: y, vx: (Math.random() - 0.5) * 260, vy: (Math.random() - 0.5) * 260, t: 0.5, c: col }); }
      function hit() {
        if (inv > 0) return;
        lives--; inv = 2; boom(ship.x, ship.y, '#ffcf6b', 20);
        R.beep(120, 0.3, 'sawtooth', 0.06); status();
        if (lives <= 0) {
          playing = false;
          var best = R.best('uzay', score);
          R.timeout(function () { R.overlay('Gemin düştü! 💥', 'Skor: <b>' + score + '</b> · Dalga ' + wave + '<br>En iyi: ' + best, [{ label: 'Tekrar', fn: reset }]); }, 600);
        }
      }
      function update(dt) {
        stars.forEach(function (s) { s.y += s.s * 60 * dt; if (s.y > H) { s.y = 0; s.x = Math.random() * W; } });
        parts.forEach(function (p) { p.x += p.vx * dt; p.y += p.vy * dt; p.t -= dt; });
        parts = parts.filter(function (p) { return p.t > 0; });
        if (!playing) return;
        ship.x += (targetX - ship.x) * Math.min(1, dt * 14);
        ship.x = Math.max(16, Math.min(W - 16, ship.x));
        inv = Math.max(0, inv - dt);
        powerT = Math.max(0, powerT - dt); if (!powerT) power = 0;
        fireT -= dt;
        if (fireT <= 0) {
          fireT = power ? 0.13 : 0.22;
          bullets.push({ x: ship.x, y: ship.y - 18, vx: 0 });
          if (power) { bullets.push({ x: ship.x - 8, y: ship.y - 12, vx: -90 }); bullets.push({ x: ship.x + 8, y: ship.y - 12, vx: 90 }); }
          R.beep(900, 0.02, 'square', 0.012);
        }
        bullets.forEach(function (b) { b.y -= 520 * dt; b.x += b.vx * dt; });
        bullets = bullets.filter(function (b) { return b.y > -10; });
        var shootChance = 0.25 + wave * 0.08;
        enemies.forEach(function (e) {
          e.t += dt;
          if (e.y < e.ty) e.y += 120 * dt;
          e.x += Math.sin(e.t * 1.5) * 30 * dt;
          if (e.ty < H * 0.6) e.ty += (4 + wave * 1.2) * dt;
          if (Math.random() < shootChance * dt / Math.max(4, enemies.length / 2)) eb.push({ x: e.x, y: e.y + 10, vy: 160 + wave * 10 });
          if (e.kind === 2 && Math.random() < 0.004 * wave) e.dive = true;
          if (e.dive) { e.y += 220 * dt; e.x += (ship.x - e.x) * dt; }
        });
        eb.forEach(function (b) { b.y += b.vy * dt; });
        eb = eb.filter(function (b) { return b.y < H + 10; });
        // çarpışmalar
        for (var i = bullets.length - 1; i >= 0; i--) {
          for (var j = enemies.length - 1; j >= 0; j--) {
            var e2 = enemies[j], b2 = bullets[i];
            if (b2 && Math.abs(b2.x - e2.x) < 16 && Math.abs(b2.y - e2.y) < 14) {
              bullets.splice(i, 1); e2.hp--;
              if (e2.hp <= 0) {
                enemies.splice(j, 1); score += 10 * wave; boom(e2.x, e2.y, ['#ff6b6b', '#4dd0e1', '#ffd54f'][e2.kind]);
                R.beep(300 + R.rand(200), 0.05, 'square', 0.03);
                if (Math.random() < 0.06) eb.push({ x: e2.x, y: e2.y, vy: 120, power: true });
                status();
              }
              break;
            }
          }
        }
        eb = eb.filter(function (b) {
          if (Math.abs(b.x - ship.x) < 14 && Math.abs(b.y - ship.y) < 14) {
            if (b.power) { power = 1; powerT = 8; R.beep(1000, 0.15, 'triangle', 0.05); }
            else hit();
            return false;
          }
          return true;
        });
        enemies = enemies.filter(function (e) {
          if (Math.abs(e.x - ship.x) < 20 && Math.abs(e.y - ship.y) < 18) { hit(); boom(e.x, e.y, '#fff'); return false; }
          if (e.y > H + 30) return false;
          return true;
        });
        if (!enemies.length) { spawnT += dt; if (spawnT > 1) { spawnT = 0; nextWave(); status(); R.beep(660, 0.2, 'triangle', 0.05); } }
      }
      function draw() {
        ctx.fillStyle = '#07060f'; ctx.fillRect(0, 0, W, H);
        stars.forEach(function (s) { ctx.fillStyle = 'rgba(255,255,255,' + (0.3 + s.s * 0.4) + ')'; ctx.fillRect(s.x, s.y, s.s * 1.5, s.s * 1.5); });
        ctx.fillStyle = '#ffd54f'; bullets.forEach(function (b) { ctx.fillRect(b.x - 1.5, b.y - 6, 3, 10); });
        eb.forEach(function (b) {
          ctx.fillStyle = b.power ? '#3dff8c' : '#ff5a4e';
          ctx.beginPath(); ctx.arc(b.x, b.y, b.power ? 7 : 3.5, 0, Math.PI * 2); ctx.fill();
          if (b.power) { ctx.fillStyle = '#062'; ctx.font = 'bold 10px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('P', b.x, b.y + 4); ctx.textAlign = 'left'; }
        });
        enemies.forEach(function (e) {
          ctx.fillStyle = ['#ff6b6b', '#4dd0e1', '#ffd54f'][e.kind];
          ctx.beginPath(); ctx.moveTo(e.x - 14, e.y - 8); ctx.lineTo(e.x + 14, e.y - 8); ctx.lineTo(e.x + 8, e.y + 4); ctx.lineTo(e.x, e.y + 10); ctx.lineTo(e.x - 8, e.y + 4); ctx.closePath(); ctx.fill();
          ctx.fillStyle = '#07060f'; ctx.fillRect(e.x - 6, e.y - 4, 4, 4); ctx.fillRect(e.x + 2, e.y - 4, 4, 4);
          if (e.hp > 1) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.strokeRect(e.x - 16, e.y - 10, 32, 22); }
        });
        parts.forEach(function (p) { ctx.globalAlpha = p.t * 2; ctx.fillStyle = p.c; ctx.fillRect(p.x - 2, p.y - 2, 4, 4); });
        ctx.globalAlpha = 1;
        if (lives > 0 && !(inv > 0 && Math.floor(inv * 10) % 2)) {
          ctx.fillStyle = power ? '#3dff8c' : '#4fc3f7';
          ctx.beginPath(); ctx.moveTo(ship.x, ship.y - 18); ctx.lineTo(ship.x + 15, ship.y + 12); ctx.lineTo(ship.x, ship.y + 6); ctx.lineTo(ship.x - 15, ship.y + 12); ctx.closePath(); ctx.fill();
          ctx.fillStyle = '#ff9f45'; ctx.fillRect(ship.x - 3, ship.y + 8, 6, 4 + Math.random() * 6);
        }
      }
      function px(clientX) { targetX = clientX - cv.cv.getBoundingClientRect().left; }
      R.on(stage, 'touchstart', function (e) { e.preventDefault(); px(e.touches[0].clientX); });
      R.on(stage, 'touchmove', function (e) { e.preventDefault(); px(e.touches[0].clientX); });
      R.on(stage, 'mousemove', function (e) { px(e.clientX); });
      R.keys(function (k) { if (k === 'left') targetX = ship.x - 50; else if (k === 'right') targetX = ship.x + 50; else return false; return true; });
      R.loop(function (dt) { if (!R.overlayOpen()) update(dt); draw(); });
      reset(); playing = false;
      R.overlay('🚀 Uzay Savaşı', 'Parmağını sürükleyerek gemini yönet, ateş otomatik. Yeşil <b>P</b> toplarsan üçlü atış kazanırsın.', [{ label: 'Başla', fn: reset }]);
    }
  });
})();
