// Zombi Gecesi — sol yarıda hareket, sağ yarıda nişan (çift parmak); dalgalar halinde zombiler
(function () {
  'use strict';
  R.register({
    id: 'zombi', name: 'Zombi Gecesi', icon: '🧟', color: '#8bc34a', desc: 'İki parmakla hayatta kal', cat: 'aksiyon',
    start: function (stage) {
      var sz = R.size();
      var W = Math.min(sz.w - 4, 560), H = Math.min(sz.h - 10, 620);
      var cv = R.canvas(W, H), ctx = cv.ctx;
      stage.appendChild(cv.cv);
      var me, zs, bullets, blood, drops, score, wave, toSpawn, spawnT, fireT, playing, weapon, ammo, joyM, joyA, keys = {}, mouse = null, shake = 0;
      var WEAP = {
        tabanca: { rate: 0.28, spread: 0.04, n: 1, dmg: 1, c: '#fff59d' },
        tufek: { rate: 0.09, spread: 0.08, n: 1, dmg: 1, c: '#ffcc80' },
        pompali: { rate: 0.6, spread: 0.35, n: 6, dmg: 1, c: '#ffab91' }
      };
      function reset() {
        me = { x: W / 2, y: H / 2, hp: 5, inv: 0, a: 0 };
        zs = []; bullets = []; blood = []; drops = []; score = 0; wave = 0; fireT = 0; weapon = 'tabanca'; ammo = 0; playing = true; shake = 0;
        nextWave(); status();
      }
      function nextWave() { wave++; toSpawn = 6 + wave * 4; spawnT = 1.5; if (wave > 1) R.beep(330, 0.3, 'triangle', 0.05); }
      function status() { R.status('Skor ' + score + '<br>♥' + me.hp + ' · Dalga ' + wave + (weapon !== 'tabanca' ? ' · ' + ammo : '')); }
      function spawn() {
        var side = R.rand(4), x, y;
        if (side === 0) { x = Math.random() * W; y = -20; } else if (side === 1) { x = W + 20; y = Math.random() * H; } else if (side === 2) { x = Math.random() * W; y = H + 20; } else { x = -20; y = Math.random() * H; }
        var big = wave >= 3 && Math.random() < 0.12, fast = wave >= 2 && Math.random() < 0.2;
        zs.push({ x: x, y: y, hp: big ? 8 : fast ? 1 : 2, max: big ? 8 : fast ? 1 : 2, r: big ? 17 : 11, v: big ? 28 : fast ? 95 : 42 + wave * 2.5, big: big, fast: fast, wob: Math.random() * 6 });
      }
      function update(dt) {
        blood.forEach(function (b) { b.t -= dt * 0.15; });
        blood = blood.filter(function (b) { return b.t > 0; });
        shake = Math.max(0, shake - dt * 30);
        if (!playing) return;
        var mx = 0, my = 0;
        if (joyM) { mx = joyM.dx; my = joyM.dy; }
        if (keys.l) mx -= 1; if (keys.r) mx += 1; if (keys.u) my -= 1; if (keys.d) my += 1;
        var ml = Math.sqrt(mx * mx + my * my); if (ml > 1) { mx /= ml; my /= ml; }
        me.x = Math.max(12, Math.min(W - 12, me.x + mx * 150 * dt));
        me.y = Math.max(12, Math.min(H - 12, me.y + my * 150 * dt));
        me.inv = Math.max(0, me.inv - dt);
        var aim = null;
        if (joyA && (joyA.dx * joyA.dx + joyA.dy * joyA.dy) > 0.04) aim = Math.atan2(joyA.dy, joyA.dx);
        else if (mouse) aim = Math.atan2(mouse.y - me.y, mouse.x - me.x);
        if (aim === null && !joyA && zs.length) { // otomatik nişan (en yakın), dokunmatik kolaylığı
          var nz = null, nd = 1e9;
          zs.forEach(function (z) { var d = (z.x - me.x) * (z.x - me.x) + (z.y - me.y) * (z.y - me.y); if (d < nd) { nd = d; nz = z; } });
          if (nd < 150 * 150) aim = Math.atan2(nz.y - me.y, nz.x - me.x);
        }
        fireT -= dt;
        if (aim !== null) {
          me.a = aim;
          var w = WEAP[weapon];
          if (fireT <= 0) {
            fireT = w.rate;
            for (var k = 0; k < w.n; k++) { var a = aim + (Math.random() - 0.5) * w.spread * 2; bullets.push({ x: me.x + Math.cos(aim) * 14, y: me.y + Math.sin(aim) * 14, vx: Math.cos(a) * 520, vy: Math.sin(a) * 520, t: 0.7, c: w.c }); }
            R.beep(weapon === 'pompali' ? 120 : 700, 0.03, 'square', 0.015);
            if (weapon !== 'tabanca') { ammo--; if (ammo <= 0) weapon = 'tabanca'; status(); }
          }
        }
        bullets.forEach(function (b) { b.x += b.vx * dt; b.y += b.vy * dt; b.t -= dt; });
        spawnT -= dt;
        if (toSpawn > 0 && spawnT <= 0) { spawn(); toSpawn--; spawnT = Math.max(0.25, 1.2 - wave * 0.08); }
        zs.forEach(function (z) {
          var a = Math.atan2(me.y - z.y, me.x - z.x) + Math.sin(z.wob += dt * 3) * 0.3;
          z.x += Math.cos(a) * z.v * dt; z.y += Math.sin(a) * z.v * dt;
        });
        // birbirini it
        for (var i = 0; i < zs.length; i++) for (var j = i + 1; j < zs.length; j++) {
          var A = zs[i], B = zs[j], dx = B.x - A.x, dy = B.y - A.y, d = Math.sqrt(dx * dx + dy * dy), m = A.r + B.r;
          if (d > 0 && d < m) { var p = (m - d) / 2 / d; A.x -= dx * p; A.y -= dy * p; B.x += dx * p; B.y += dy * p; }
        }
        for (i = bullets.length - 1; i >= 0; i--) {
          var b = bullets[i], hit = b.t <= 0;
          for (j = 0; !hit && j < zs.length; j++) {
            var z = zs[j];
            if ((b.x - z.x) * (b.x - z.x) + (b.y - z.y) * (b.y - z.y) < z.r * z.r) {
              hit = true; z.hp -= WEAP[weapon] ? 1 : 1; z.x += b.vx * 0.012; z.y += b.vy * 0.012;
              blood.push({ x: z.x, y: z.y, r: 3 + Math.random() * 4, t: 1 });
              if (z.hp <= 0) {
                score += z.big ? 50 : z.fast ? 20 : 10; zs.splice(j, 1); R.beep(140, 0.08, 'sawtooth', 0.03);
                for (var q = 0; q < 4; q++) blood.push({ x: z.x + (Math.random() - 0.5) * 20, y: z.y + (Math.random() - 0.5) * 20, r: 4 + Math.random() * 6, t: 1 });
                if (Math.random() < (z.big ? 0.8 : 0.07)) drops.push({ x: z.x, y: z.y, k: ['tufek', 'pompali', 'can'][R.rand(3)], t: 10 });
                status();
              }
            }
          }
          if (hit) bullets.splice(i, 1);
        }
        drops.forEach(function (d) { d.t -= dt; });
        drops = drops.filter(function (d) {
          if ((d.x - me.x) * (d.x - me.x) + (d.y - me.y) * (d.y - me.y) < 400) {
            if (d.k === 'can') me.hp = Math.min(5, me.hp + 1); else { weapon = d.k; ammo = d.k === 'tufek' ? 120 : 30; }
            R.beep(880, 0.12, 'triangle', 0.05); status(); return false;
          }
          return d.t > 0;
        });
        if (!me.inv) zs.forEach(function (z) {
          if ((z.x - me.x) * (z.x - me.x) + (z.y - me.y) * (z.y - me.y) < (z.r + 9) * (z.r + 9) && !me.inv) {
            me.hp--; me.inv = 1; shake = 8; R.beep(90, 0.3, 'sawtooth', 0.06); status();
            if (me.hp <= 0) over();
          }
        });
        if (playing && toSpawn <= 0 && !zs.length) nextWave();
      }
      function over() {
        playing = false;
        var best = R.best('zombi', score);
        R.timeout(function () { R.overlay('Isırıldın…', 'Skor: <b>' + score + '</b> · Dalga ' + wave + '<br>En iyi: ' + best, [{ label: 'Tekrar', fn: reset }]); }, 600);
      }
      function draw() {
        ctx.save();
        if (shake) ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
        ctx.fillStyle = '#1b1f16'; ctx.fillRect(-10, -10, W + 20, H + 20);
        ctx.strokeStyle = 'rgba(255,255,255,.03)'; ctx.lineWidth = 1;
        for (var gx = 0; gx < W; gx += 40) { ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, H); ctx.stroke(); }
        for (var gy = 0; gy < H; gy += 40) { ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(W, gy); ctx.stroke(); }
        blood.forEach(function (b) { ctx.globalAlpha = b.t * 0.7; ctx.fillStyle = '#5d1010'; ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, 7); ctx.fill(); });
        ctx.globalAlpha = 1;
        drops.forEach(function (d) { if (d.t < 3 && Math.floor(d.t * 6) % 2) return; ctx.font = '18px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(d.k === 'can' ? '❤️' : d.k === 'tufek' ? '🔫' : '💥', d.x, d.y); });
        zs.forEach(function (z) {
          ctx.fillStyle = z.big ? '#558b2f' : z.fast ? '#9ccc65' : '#7cb342';
          ctx.beginPath(); ctx.arc(z.x, z.y, z.r, 0, 7); ctx.fill();
          var a = Math.atan2(me.y - z.y, me.x - z.x);
          ctx.fillStyle = '#c62828'; ctx.beginPath(); ctx.arc(z.x + Math.cos(a - 0.4) * z.r * 0.55, z.y + Math.sin(a - 0.4) * z.r * 0.55, 2, 0, 7); ctx.arc(z.x + Math.cos(a + 0.4) * z.r * 0.55, z.y + Math.sin(a + 0.4) * z.r * 0.55, 2, 0, 7); ctx.fill();
          if (z.big) { ctx.fillStyle = '#000'; ctx.fillRect(z.x - 14, z.y - z.r - 7, 28, 3); ctx.fillStyle = '#e53935'; ctx.fillRect(z.x - 14, z.y - z.r - 7, 28 * z.hp / z.max, 3); }
        });
        bullets.forEach(function (b) { ctx.strokeStyle = b.c; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(b.x - b.vx * 0.02, b.y - b.vy * 0.02); ctx.stroke(); });
        if (playing && !(me.inv && Math.floor(me.inv * 10) % 2)) {
          ctx.save(); ctx.translate(me.x, me.y); ctx.rotate(me.a);
          ctx.fillStyle = '#90a4ae'; ctx.fillRect(4, -2.5, 14, 5);
          ctx.fillStyle = '#4fc3f7'; ctx.beginPath(); ctx.arc(0, 0, 10, 0, 7); ctx.fill();
          ctx.restore();
        }
        // görüş çemberi (karanlık)
        var g = ctx.createRadialGradient(me.x, me.y, 60, me.x, me.y, Math.max(W, H) * 0.7);
        g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.75)');
        ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
        [joyM, joyA].forEach(function (j) {
          if (!j) return;
          ctx.strokeStyle = 'rgba(255,255,255,.25)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(j.ox, j.oy, 40, 0, 7); ctx.stroke();
          ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.beginPath(); ctx.arc(j.ox + j.dx * 40, j.oy + j.dy * 40, 16, 0, 7); ctx.fill();
        });
        ctx.restore();
      }
      // Dokunmatik: sol yarı hareket, sağ yarı nişan+ateş
      function rel(t) { var r = cv.cv.getBoundingClientRect(); return { x: t.clientX - r.left, y: t.clientY - r.top }; }
      R.on(cv.cv, 'touchstart', function (e) {
        e.preventDefault();
        for (var i = 0; i < e.changedTouches.length; i++) {
          var t = e.changedTouches[i], p = rel(t), j = { id: t.identifier, ox: p.x, oy: p.y, dx: 0, dy: 0 };
          if (p.x < W / 2) joyM = j; else joyA = j;
        }
      });
      R.on(cv.cv, 'touchmove', function (e) {
        e.preventDefault();
        for (var i = 0; i < e.changedTouches.length; i++) {
          var t = e.changedTouches[i], p = rel(t);
          [joyM, joyA].forEach(function (j) {
            if (!j || j.id !== t.identifier) return;
            var dx = (p.x - j.ox) / 40, dy = (p.y - j.oy) / 40, l = Math.sqrt(dx * dx + dy * dy);
            if (l > 1) { dx /= l; dy /= l; }
            j.dx = dx; j.dy = dy;
          });
        }
      });
      function end(e) { for (var i = 0; i < e.changedTouches.length; i++) { var id = e.changedTouches[i].identifier; if (joyM && joyM.id === id) joyM = null; if (joyA && joyA.id === id) joyA = null; } }
      R.on(cv.cv, 'touchend', end); R.on(cv.cv, 'touchcancel', end);
      R.on(cv.cv, 'mousemove', function (e) { mouse = rel(e); });
      R.on(cv.cv, 'mouseleave', function () { mouse = null; });
      R.on(document, 'keydown', function (e) { var m = { 37: 'l', 39: 'r', 38: 'u', 40: 'd', 65: 'l', 68: 'r', 87: 'u', 83: 'd' }[e.keyCode]; if (m) { keys[m] = true; e.preventDefault(); } });
      R.on(document, 'keyup', function (e) { var m = { 37: 'l', 39: 'r', 38: 'u', 40: 'd', 65: 'l', 68: 'r', 87: 'u', 83: 'd' }[e.keyCode]; if (m) keys[m] = false; });
      R.loop(function (dt) { if (!R.overlayOpen()) update(dt); draw(); });
      reset(); playing = false;
      R.overlay('🧟 Zombi Gecesi', 'Sol başparmak: yürü. Sağ başparmak: nişan al ve ateş et. Sağ parmağın yoksa yakındaki zombilere otomatik ateş edersin. 🔫 tüfek, 💥 pompalı, ❤️ can düşer.', [{ label: 'Başla', fn: reset }]);
    }
  });
})();
