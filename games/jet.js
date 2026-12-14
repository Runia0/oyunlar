// Jet Kaçış — basılı tut uç, bırak düş. Elektrik çubukları, füzeler ve lazerlerden kaç, altın topla.
(function () {
  'use strict';

  var SKINS = [
    { id: 'turuncu', n: 'Turuncu', c: '#ff8a3d', price: 0 },
    { id: 'yesil', n: 'Runia Yeşili', c: '#3dff8c', price: 300 },
    { id: 'mavi', n: 'Buz Mavisi', c: '#4fc3f7', price: 600 },
    { id: 'mor', n: 'Gece Moru', c: '#b388ff', price: 1000 },
    { id: 'altin', n: 'Altın', c: '#ffd54f', price: 2500 }
  ];
  var UPG = [
    { id: 'kalkan', n: '🛡️ Başlangıç kalkanı', d: 'Her koşuya kalkanla başla', price: 800, max: 1 },
    { id: 'miknatis', n: '🧲 Mıknatıs süresi', d: 'Mıknatıs daha uzun sürer', price: 400, max: 3 },
    { id: 'roket', n: '🚀 Başlangıç roketi', d: 'İlk 250 metreyi uçarak geç', price: 1200, max: 1 }
  ];
  var MISSIONS = [
    { k: 'coins', n: 'Tek koşuda {v} altın topla', v: [50, 120, 250, 400] },
    { k: 'dist', n: 'Tek koşuda {v} m git', v: [300, 800, 1500, 3000] },
    { k: 'missiles', n: 'Tek koşuda {v} füzeden kaç', v: [3, 8, 15, 25] },
    { k: 'ground', n: 'Yere değmeden {v} m uç', v: [150, 400, 800, 1500] },
    { k: 'power', n: 'Tek koşuda {v} güçlendirme al', v: [1, 2, 3, 5] }
  ];

  R.register({
    id: 'jet', name: 'Jet Kaçış', icon: '🎒', color: '#ff8a3d', desc: 'Jetpack ile kaç', cat: 'aksiyon',
    bestText: function () { var b = R.best('jet'); return b === null ? 'Yeni!' : 'En iyi: ' + b + ' m'; },
    start: function (stage) {
      var sz = R.size();
      var W = Math.min(sz.w - 4, 560), H = Math.min(sz.h - 8, Math.round(W * 1.25), 520);
      var cv = R.canvas(W, H), ctx = cv.ctx;
      stage.appendChild(cv.cv);
      var save = R.store.get('jet.save', { coins: 0, skin: 'turuncu', owned: ['turuncu'], up: {}, mlvl: [0, 0, 0] });
      if (!save.mlvl) save.mlvl = [0, 0, 0];
      function persist() { R.store.set('jet.save', save); }

      var FLOOR = H - 34, CEIL = 26;
      var p, speed, dist, coinsRun, objs, coins, parts, bg, t, thrust, alive, state, shield, magnet, dash, spawnX, stats, deathT, shake;

      function skinColor() { var s = SKINS.filter(function (x) { return x.id === save.skin; })[0]; return s ? s.c : '#ff8a3d'; }
      function currentMissions() {
        var out = [];
        for (var i = 0; i < 3; i++) {
          var m = MISSIONS[(i * 2 + Math.floor(save.mlvl[i] / 4) + i) % MISSIONS.length];
          var lvl = Math.min(save.mlvl[i] % 4 + Math.floor(save.mlvl[i] / 8), 3);
          out.push({ slot: i, k: m.k, v: m.v[lvl], n: m.n.replace('{v}', m.v[lvl]), reward: 100 + lvl * 100 });
        }
        return out;
      }

      function reset() {
        p = { x: W * 0.22, y: FLOOR - 20, vy: 0, run: 0 };
        speed = 210; dist = 0; coinsRun = 0; objs = []; coins = []; parts = []; t = 0; thrust = false; alive = true;
        shield = save.up.kalkan ? 1 : 0; magnet = 0; dash = save.up.roket ? 250 : 0; spawnX = W + 60; deathT = 0; shake = 0;
        stats = { missiles: 0, power: 0, air: 0, bestAir: 0 }; invuln = 0;
        bg = []; for (var i = 0; i < 8; i++) bg.push({ x: i * 90, k: R.rand(3) });
        state = 'play';
      }

      // ---------- Engel üretimi ----------
      function spawnChunk() {
        var lvl = Math.min(dist / 1500, 1);
        var r = Math.random();
        var x = spawnX;
        if (r < 0.3) coinPattern(x);
        else if (r < 0.72) zapper(x, lvl);
        else if (r < 0.82) { coinPattern(x); }
        else if (r < 0.92) powerBox(x);
        else zapper(x, lvl);
        if (dist > 200 && Math.random() < 0.18 + lvl * 0.22) objs.push({ type: 'missileWarn', t: 1.3 - lvl * 0.4, y: p.y });
        if (dist > 600 && Math.random() < 0.08 + lvl * 0.1) laser();
        spawnX += 260 + Math.random() * 180 - lvl * 80;
      }
      function coinPattern(x) {
        var kind = R.rand(4), y0 = CEIL + 30 + Math.random() * (FLOOR - CEIL - 120);
        var i, j;
        if (kind === 0) for (i = 0; i < 10; i++) coins.push({ x: x + i * 22, y: y0 });
        else if (kind === 1) for (i = 0; i < 12; i++) coins.push({ x: x + i * 20, y: y0 + Math.sin(i / 2) * 40 });
        else if (kind === 2) for (i = 0; i < 6; i++) for (j = 0; j < 3; j++) coins.push({ x: x + i * 22, y: y0 + j * 22 });
        else for (i = 0; i < 9; i++) coins.push({ x: x + i * 22, y: y0 + Math.abs(i - 4) * 16 });
      }
      function zapper(x, lvl) {
        var len = 70 + Math.random() * 70 + lvl * 40;
        var ang = [0, Math.PI / 2, Math.PI / 4, -Math.PI / 4][R.rand(4)];
        var rot = lvl > 0.3 && Math.random() < 0.25 + lvl * 0.3 ? (Math.random() < 0.5 ? -1 : 1) * (1 + lvl * 1.5) : 0;
        var cy = CEIL + len / 2 + 6 + Math.random() * (FLOOR - CEIL - len - 12);
        objs.push({ type: 'zap', x: x, y: cy, len: len, ang: ang, rot: rot });
      }
      function powerBox(x) { objs.push({ type: 'box', x: x, y: CEIL + 40 + Math.random() * (FLOOR - CEIL - 100), k: ['kalkan', 'miknatis', 'hiz'][R.rand(3)] }); }
      function laser() {
        var n = 1 + R.rand(dist > 1500 ? 3 : 2), used = [];
        for (var i = 0; i < n; i++) {
          var y; do { y = CEIL + 20 + R.rand(5) * ((FLOOR - CEIL - 40) / 4); } while (used.indexOf(y) >= 0);
          used.push(y);
          objs.push({ type: 'laser', y: y, t: 0, warn: 1.4, on: 0.9 });
        }
      }

      // ---------- Çarpışma yardımcıları ----------
      function segDist(px, py, ax, ay, bx, by) {
        var dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy, u = l ? ((px - ax) * dx + (py - ay) * dy) / l : 0;
        u = Math.max(0, Math.min(1, u));
        var cx = ax + u * dx - px, cy = ay + u * dy - py;
        return Math.sqrt(cx * cx + cy * cy);
      }
      function hit(why) {
        if (dash > 0) return;
        if (shield) { shield = 0; boom(p.x, p.y, '#4fc3f7', 24); R.beep(300, 0.2, 'square', 0.05); shake = 0.25; invuln = 1; return; }
        alive = false; state = 'dead'; deathT = 0; p.vy = -260; shake = 0.4;
        boom(p.x, p.y, '#ff6b6b', 30);
        R.beep(110, 0.5, 'sawtooth', 0.07);
      }
      var invuln = 0;
      function boom(x, y, c, n) { for (var i = 0; i < n; i++) parts.push({ x: x, y: y, vx: (Math.random() - 0.5) * 340, vy: (Math.random() - 0.8) * 300, t: 0.6 + Math.random() * 0.4, c: c, g: 1 }); }

      // ---------- Güncelleme ----------
      function update(dt) {
        t += dt;
        shake = Math.max(0, shake - dt);
        parts.forEach(function (q) { q.x += q.vx * dt; q.y += q.vy * dt; if (q.g) q.vy += 600 * dt; q.t -= dt; });
        parts = parts.filter(function (q) { return q.t > 0; });
        if (state === 'dead') {
          deathT += dt;
          // yerde kayarak dur
          p.vy += 1400 * dt; p.y += p.vy * dt;
          if (p.y > FLOOR - 12) { p.y = FLOOR - 12; p.vy = -p.vy * 0.35; }
          speed = Math.max(0, speed - 420 * dt); dist += speed * dt / 10;
          scroll(dt);
          if (deathT > 1.6 && state === 'dead') { state = 'over'; gameOver(); }
          return;
        }
        if (state !== 'play') return;
        invuln = Math.max(0, invuln - dt);
        var sp = dash > 0 ? speed * 2.6 : speed;
        speed = Math.min(560, 210 + dist * 0.12);
        var dm = sp * dt / 10;
        dist += dm;
        if (dash > 0) { dash -= dm; p.y += (H * 0.45 - p.y) * Math.min(1, dt * 4); p.vy = 0; if (Math.random() < 0.8) parts.push({ x: p.x - 14, y: p.y + 8, vx: -300, vy: (Math.random() - 0.5) * 80, t: 0.3, c: '#ffcf6b' }); }
        else {
          p.vy += (thrust ? -1500 : 1250) * dt;
          p.vy = Math.max(-420, Math.min(520, p.vy));
          p.y += p.vy * dt;
          if (thrust && Math.random() < 0.9) parts.push({ x: p.x - 8 + Math.random() * 4, y: p.y + 16, vx: -40 + Math.random() * 30, vy: 260 + Math.random() * 80, t: 0.25, c: Math.random() < 0.5 ? '#ffcf6b' : '#ff7043' });
        }
        if (p.y < CEIL + 16) { p.y = CEIL + 16; p.vy = 0; }
        if (p.y > FLOOR - 18) { p.y = FLOOR - 18; p.vy = 0; p.run += dt * 12; stats.air = 0; }
        else { stats.air += dm; stats.bestAir = Math.max(stats.bestAir, stats.air); }
        if (magnet > 0) magnet -= dt;
        scroll(dt, sp);
        // nesneler
        var px = p.x, py = p.y;
        for (var i = objs.length - 1; i >= 0; i--) {
          var o = objs[i];
          if (o.type === 'zap') {
            o.ang += o.rot * dt;
            var hx = Math.cos(o.ang) * o.len / 2, hy = Math.sin(o.ang) * o.len / 2;
            if (!invuln && segDist(px, py, o.x - hx, o.y - hy, o.x + hx, o.y + hy) < 17) { hit(); if (!alive) return; }
            if (o.x < -100) objs.splice(i, 1);
          } else if (o.type === 'box') {
            if (Math.abs(o.x - px) < 22 && Math.abs(o.y - py) < 24) {
              objs.splice(i, 1); stats.power++;
              R.beep(900, 0.15, 'triangle', 0.06);
              if (o.k === 'kalkan') shield = 1;
              else if (o.k === 'miknatis') magnet = 6 + (save.up.miknatis || 0) * 3;
              else dash = 180;
              boom(o.x, o.y, '#ffd54f', 14);
            } else if (o.x < -40) objs.splice(i, 1);
          } else if (o.type === 'missileWarn') {
            o.t -= dt;
            if (o.t > 0.45) o.y += (p.y - o.y) * Math.min(1, dt * 5);
            if (o.t <= 0) { objs[i] = { type: 'missile', x: W + 30, y: o.y }; R.beep(200, 0.25, 'sawtooth', 0.04); }
          } else if (o.type === 'missile') {
            o.x -= (sp * 0.1 * 10 + 380) * dt;
            if (Math.random() < 0.8) parts.push({ x: o.x + 18, y: o.y, vx: 100, vy: (Math.random() - 0.5) * 30, t: 0.35, c: '#9e9e9e' });
            if (!invuln && Math.abs(o.x - px) < 24 && Math.abs(o.y - py) < 16) { objs.splice(i, 1); boom(o.x, o.y, '#ff7043', 20); hit(); if (!alive) return; continue; }
            if (o.x < -40) { objs.splice(i, 1); stats.missiles++; }
          } else if (o.type === 'laser') {
            o.t += dt;
            if (o.t > o.warn && o.t < o.warn + o.on && !invuln && Math.abs(o.y - py) < 14) { hit(); if (!alive) return; }
            if (o.t > o.warn + o.on + 0.2) objs.splice(i, 1);
          }
        }
        for (var j = coins.length - 1; j >= 0; j--) {
          var c = coins[j];
          if (magnet > 0 || dash > 0) {
            var dx = px - c.x, dy = py - c.y, d = Math.sqrt(dx * dx + dy * dy);
            if (d < 220) { c.x += dx / d * 520 * dt; c.y += dy / d * 520 * dt; }
          }
          if (Math.abs(c.x - px) < 20 && Math.abs(c.y - py) < 22) {
            coins.splice(j, 1); coinsRun++;
            if (coinsRun % 3 === 0) R.beep(1300 + (coinsRun % 5) * 60, 0.03, 'square', 0.015);
          } else if (c.x < -20) coins.splice(j, 1);
        }
        while (spawnX < W + 400) spawnChunk();
        R.status(Math.floor(dist) + ' m<br>🪙 ' + coinsRun);
      }
      function scroll(dt, sp) {
        var dx = (sp || speed) * dt;
        bg.forEach(function (b) { b.x -= dx * 0.4; if (b.x < -90) { b.x += 720; b.k = R.rand(3); } });
        objs.forEach(function (o) { if (o.x !== undefined && o.type !== 'missile') o.x -= dx; });
        coins.forEach(function (c) { c.x -= dx; });
        spawnX -= dx;
      }

      // ---------- Çizim ----------
      function draw() {
        ctx.save();
        if (shake > 0) ctx.translate((Math.random() - 0.5) * 10 * shake, (Math.random() - 0.5) * 10 * shake);
        var g = ctx.createLinearGradient(0, 0, 0, H);
        g.addColorStop(0, '#1d2733'); g.addColorStop(1, '#10161d');
        ctx.fillStyle = g; ctx.fillRect(-10, -10, W + 20, H + 20);
        // arka plan: laboratuvar pencereleri ve borular
        bg.forEach(function (b) {
          ctx.fillStyle = '#26323f'; ctx.fillRect(b.x, CEIL + 30, 70, FLOOR - CEIL - 80);
          if (b.k === 0) { ctx.fillStyle = '#1a3a4a'; ctx.fillRect(b.x + 8, CEIL + 42, 54, 70); ctx.fillStyle = 'rgba(120,220,255,.12)'; ctx.fillRect(b.x + 8, CEIL + 42, 54, 20); }
          else if (b.k === 1) { ctx.fillStyle = '#3a2a22'; for (var k = 0; k < 4; k++) ctx.fillRect(b.x + 10, CEIL + 50 + k * 30, 50, 6); }
          else { ctx.strokeStyle = '#3c4b5a'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(b.x + 35, CEIL + 30); ctx.lineTo(b.x + 35, FLOOR - 50); ctx.stroke(); }
        });
        ctx.fillStyle = '#394656'; ctx.fillRect(0, 0, W, CEIL); ctx.fillRect(0, FLOOR, W, H - FLOOR);
        ctx.fillStyle = '#4a5a6c';
        var off = (dist * 10) % 40;
        for (var x = -off; x < W; x += 40) { ctx.fillRect(x, FLOOR, 20, 4); ctx.fillRect(x + 20, CEIL - 4, 20, 4); }
        // altınlar
        coins.forEach(function (c) {
          if (c.x < -20 || c.x > W + 20) return;
          var s = Math.abs(Math.sin(t * 5 + c.x * 0.05));
          ctx.fillStyle = '#ffd54f'; ctx.beginPath(); ctx.ellipse ? ctx.ellipse(c.x, c.y, 3 + 5 * s, 8, 0, 0, Math.PI * 2) : ctx.arc(c.x, c.y, 7, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#ffecb3'; ctx.fillRect(c.x - 1, c.y - 4, 2, 4);
        });
        objs.forEach(function (o) {
          if (o.type === 'zap') {
            var hx = Math.cos(o.ang) * o.len / 2, hy = Math.sin(o.ang) * o.len / 2;
            ctx.strokeStyle = 'rgba(255,235,59,.25)'; ctx.lineWidth = 16; ctx.lineCap = 'round';
            ctx.beginPath(); ctx.moveTo(o.x - hx, o.y - hy); ctx.lineTo(o.x + hx, o.y + hy); ctx.stroke();
            ctx.strokeStyle = '#fff59d'; ctx.lineWidth = 2; ctx.beginPath();
            for (var k = 0; k <= 8; k++) {
              var u = k / 8, jx = (Math.random() - 0.5) * 8, jy = (Math.random() - 0.5) * 8;
              var xx = o.x - hx + hx * 2 * u + jx, yy = o.y - hy + hy * 2 * u + jy;
              if (k) ctx.lineTo(xx, yy); else ctx.moveTo(xx, yy);
            }
            ctx.stroke();
            ctx.fillStyle = '#607d8b';
            ctx.beginPath(); ctx.arc(o.x - hx, o.y - hy, 9, 0, Math.PI * 2); ctx.arc(o.x + hx, o.y + hy, 9, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#ffeb3b'; ctx.beginPath(); ctx.arc(o.x - hx, o.y - hy, 4, 0, Math.PI * 2); ctx.arc(o.x + hx, o.y + hy, 4, 0, Math.PI * 2); ctx.fill();
          } else if (o.type === 'box') {
            ctx.fillStyle = '#ffb300'; ctx.fillRect(o.x - 14, o.y - 14, 28, 28);
            ctx.fillStyle = '#fff'; ctx.font = 'bold 16px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('?', o.x, o.y + 6); ctx.textAlign = 'left';
          } else if (o.type === 'missileWarn') {
            var blink = Math.floor(t * (o.t < 0.45 ? 16 : 6)) % 2;
            ctx.fillStyle = blink ? '#ff1744' : '#ff8a80';
            ctx.beginPath(); ctx.moveTo(W - 6, o.y); ctx.lineTo(W - 28, o.y - 14); ctx.lineTo(W - 28, o.y + 14); ctx.fill();
            ctx.fillStyle = '#fff'; ctx.font = 'bold 14px sans-serif'; ctx.fillText('!', W - 22, o.y + 5);
          } else if (o.type === 'missile') {
            ctx.fillStyle = '#b0bec5'; ctx.fillRect(o.x - 14, o.y - 5, 30, 10);
            ctx.fillStyle = '#e53935'; ctx.beginPath(); ctx.moveTo(o.x - 22, o.y); ctx.lineTo(o.x - 14, o.y - 6); ctx.lineTo(o.x - 14, o.y + 6); ctx.fill();
            ctx.fillStyle = '#ff9800'; ctx.fillRect(o.x + 16, o.y - 3, 6 + Math.random() * 6, 6);
          } else if (o.type === 'laser') {
            if (o.t < o.warn) {
              ctx.strokeStyle = 'rgba(255,23,68,' + (0.25 + 0.5 * (Math.floor(t * 10) % 2)) + ')'; ctx.lineWidth = 2; ctx.setLineDash && ctx.setLineDash([8, 8]);
              ctx.beginPath(); ctx.moveTo(0, o.y); ctx.lineTo(W, o.y); ctx.stroke(); ctx.setLineDash && ctx.setLineDash([]);
            } else if (o.t < o.warn + o.on) {
              ctx.fillStyle = 'rgba(255,23,68,.35)'; ctx.fillRect(0, o.y - 12, W, 24);
              ctx.fillStyle = '#fff'; ctx.fillRect(0, o.y - 3, W, 6);
            }
            ctx.fillStyle = '#455a64'; ctx.fillRect(0, o.y - 10, 14, 20); ctx.fillRect(W - 14, o.y - 10, 14, 20);
          }
        });
        parts.forEach(function (q) { ctx.globalAlpha = Math.max(0, Math.min(1, q.t * 2.5)); ctx.fillStyle = q.c; ctx.fillRect(q.x - 2, q.y - 2, 4, 4); });
        ctx.globalAlpha = 1;
        drawHero();
        // üst bilgi
        ctx.fillStyle = '#fff'; ctx.font = 'bold 22px sans-serif'; ctx.fillText(Math.floor(dist) + ' m', 10, CEIL + 26);
        ctx.fillStyle = '#ffd54f'; ctx.font = 'bold 15px sans-serif'; ctx.fillText('🪙 ' + coinsRun, 10, CEIL + 46);
        var ix = W - 10; ctx.textAlign = 'right'; ctx.font = 'bold 14px sans-serif';
        if (shield) { ctx.fillStyle = '#4fc3f7'; ctx.fillText('🛡️', ix, CEIL + 24); ix -= 26; }
        if (magnet > 0) { ctx.fillStyle = '#ff5252'; ctx.fillText('🧲 ' + Math.ceil(magnet), ix, CEIL + 24); ix -= 44; }
        if (dash > 0) { ctx.fillStyle = '#ffd54f'; ctx.fillText('🚀', ix, CEIL + 24); }
        ctx.textAlign = 'left';
        ctx.restore();
      }
      function drawHero() {
        var x = p.x, y = p.y, col = skinColor();
        if (invuln > 0 && Math.floor(t * 20) % 2) return;
        ctx.save(); ctx.translate(x, y);
        if (state === 'dead' || state === 'over') ctx.rotate(Math.min(deathT * 6, Math.PI / 2));
        // jetpack
        ctx.fillStyle = '#78909c'; ctx.fillRect(-16, -10, 10, 22);
        ctx.fillStyle = col; ctx.fillRect(-17, -12, 6, 6);
        // gövde
        ctx.fillStyle = col; ctx.fillRect(-7, -8, 16, 18);
        ctx.fillStyle = '#ffe0b2'; ctx.beginPath(); ctx.arc(1, -15, 8, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#263238'; ctx.fillRect(-7, -22, 16, 5); // kask
        ctx.fillStyle = '#263238'; ctx.fillRect(4, -16, 3, 3);
        // bacaklar
        var leg = p.y >= FLOOR - 19 && state === 'play' ? Math.sin(p.run) * 5 : 3;
        ctx.fillStyle = '#37474f'; ctx.fillRect(-5, 10, 5, 9 + leg); ctx.fillRect(3, 10, 5, 9 - leg);
        if (shield) { ctx.strokeStyle = 'rgba(79,195,247,.8)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, -2, 26, 0, Math.PI * 2); ctx.stroke(); }
        ctx.restore();
      }

      // ---------- Menü, mağaza, görevler ----------
      function gameOver() {
        var best = R.best('jet', Math.floor(dist));
        save.coins += coinsRun;
        var done = [];
        currentMissions().forEach(function (m) {
          var v = m.k === 'coins' ? coinsRun : m.k === 'dist' ? dist : m.k === 'missiles' ? stats.missiles : m.k === 'ground' ? stats.bestAir : stats.power;
          if (v >= m.v) { save.mlvl[m.slot]++; save.coins += m.reward; done.push('✅ ' + m.n + ' <b>+' + m.reward + '🪙</b>'); }
        });
        persist();
        R.overlay('Yakalandın! 💥', '<b>' + Math.floor(dist) + ' m</b> · 🪙 ' + coinsRun + '<br>En iyi: ' + best + ' m · Kasa: ' + save.coins + ' 🪙' +
          (done.length ? '<div style="margin-top:8px;font-size:13px;text-align:left">' + done.join('<br>') + '</div>' : ''),
          [{ label: '🛒 Dükkân', ghost: true, fn: shop }, { label: '🎯 Görevler', ghost: true, fn: missions }, { label: 'Tekrar', fn: function () { reset(); } }]);
      }
      function menu() {
        state = 'menu';
        R.overlay('🎒 Jet Kaçış', 'Ekrana <b>basılı tut</b>: uç. <b>Bırak</b>: düş.<br>Elektrik çubuklarından, kırmızı uyarılı füzelerden ve lazerlerden kaç. Altın topla!<br><br>Kasa: <b>' + save.coins + ' 🪙</b> · En iyi: ' + (R.best('jet') || 0) + ' m',
          [{ label: '🛒 Dükkân', ghost: true, fn: shop }, { label: '🎯 Görevler', ghost: true, fn: missions }, { label: 'Başla', fn: function () { reset(); } }]);
      }
      function missions() {
        var h = '<div style="text-align:left;font-size:14px">';
        currentMissions().forEach(function (m) { h += '🎯 ' + m.n + ' <b style="color:#ffd54f">+' + m.reward + '🪙</b><br>'; });
        h += '</div><div class="small" style="margin-top:6px">Görev tamamlanınca yenisi gelir, ödüller büyür.</div>';
        R.overlay('Görevler', h, [{ label: 'Geri', fn: menu }]);
      }
      function shop() {
        state = 'menu';
        var h = '<div class="scroll" style="text-align:left;font-size:13px;max-height:230px;overflow-y:auto;-webkit-overflow-scrolling:touch">Kasa: <b>' + save.coins + ' 🪙</b><br><br><b>Kostümler</b><br>';
        SKINS.forEach(function (s) {
          var own = save.owned.indexOf(s.id) >= 0;
          h += '<button class="btn sm ' + (save.skin === s.id ? 'on' : 'ghost') + '" data-skin="' + s.id + '" style="margin:2px"><span style="color:' + s.c + '">■</span> ' + s.n + (own ? '' : ' · ' + s.price + '🪙') + '</button>';
        });
        h += '<br><br><b>Geliştirmeler</b><br>';
        UPG.forEach(function (u) {
          var lv = save.up[u.id] || 0, maxed = lv >= u.max;
          h += '<button class="btn sm ghost" data-up="' + u.id + '" style="margin:2px;display:block;width:100%;text-align:left"' + (maxed ? ' disabled' : '') + '>' + u.n + ' (' + lv + '/' + u.max + ')' + (maxed ? '' : ' · ' + u.price * (lv + 1) + '🪙') + '<br><span class="small">' + u.d + '</span></button>';
        });
        h += '</div>';
        R.overlay('🛒 Dükkân', h, [{ label: 'Geri', fn: menu }]);
        var ov = document.getElementById('overlay');
        var btns = ov.querySelectorAll('[data-skin],[data-up]');
        for (var i = 0; i < btns.length; i++) btns[i].addEventListener('click', shopClick, false);
      }
      function shopClick(e) {
        var b = e.currentTarget, sk = b.getAttribute('data-skin'), up = b.getAttribute('data-up');
        if (sk) {
          var s = SKINS.filter(function (x) { return x.id === sk; })[0];
          if (save.owned.indexOf(sk) < 0) {
            if (save.coins < s.price) { R.beep(150, 0.1, 'square', 0.04); return; }
            save.coins -= s.price; save.owned.push(sk);
          }
          save.skin = sk;
        } else if (up) {
          var u = UPG.filter(function (x) { return x.id === up; })[0], lv = save.up[up] || 0, price = u.price * (lv + 1);
          if (lv >= u.max || save.coins < price) { R.beep(150, 0.1, 'square', 0.04); return; }
          save.coins -= price; save.up[up] = lv + 1;
        }
        R.beep(880, 0.1, 'triangle', 0.05);
        persist(); shop();
      }

      function down(e) { if (e) e.preventDefault(); thrust = true; }
      function upE(e) { if (e) e.preventDefault(); thrust = false; }
      R.on(stage, 'touchstart', down);
      R.on(stage, 'touchend', upE);
      R.on(stage, 'touchcancel', upE);
      R.on(stage, 'mousedown', down);
      R.on(document, 'mouseup', upE);
      R.on(document, 'keydown', function (e) { if (e.keyCode === 32 || e.keyCode === 38) { thrust = true; e.preventDefault(); } });
      R.on(document, 'keyup', function (e) { if (e.keyCode === 32 || e.keyCode === 38) thrust = false; });
      R.loop(function (dt) { if (!R.overlayOpen()) update(dt); draw(); });
      reset(); state = 'menu';
      menu();
    }
  });
})();
