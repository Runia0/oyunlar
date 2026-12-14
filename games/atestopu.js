// Ateş Topu — tek tuşla zıpla, dikenleri ve boşlukları aş, 30 bölüm (Geometry Dash tarzı)
(function () {
  'use strict';
  // Bölümler tohumla üretilir: her bölüm aynı kalır, ilerledikçe sıklık ve hız artar
  function rng(seed) { var s = seed; return function () { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
  var LEVELS = 30;

  function buildLevel(n) {
    var r = rng(n * 977 + 13), items = [], x = 600, len = 3000 + n * 260;
    var diff = n / LEVELS;
    while (x < len) {
      var k = r();
      if (k < 0.32) { var c = 1 + Math.floor(r() * (1 + diff * 2.2)); for (var i = 0; i < c; i++) items.push({ t: 'spike', x: x + i * 30 }); x += c * 30; }
      else if (k < 0.5) { var bw = 60 + r() * 60, bh = 1 + Math.floor(r() * 2); items.push({ t: 'block', x: x, w: bw, h: bh * 34 }); if (r() < 0.5 + diff * 0.4) items.push({ t: 'spike', x: x + bw + 10 }); x += bw; }
      else if (k < 0.65) { var gw = 70 + r() * (40 + diff * 60); items.push({ t: 'gap', x: x, w: gw }); x += gw; }
      else if (k < 0.75 && n > 4) { items.push({ t: 'pad', x: x }); items.push({ t: 'spike', x: x + 70 }); items.push({ t: 'spike', x: x + 100 }); items.push({ t: 'spike', x: x + 130 }); x += 160; }
      else if (k < 0.85 && n > 8) { items.push({ t: 'block', x: x, w: 34, h: 34 }); items.push({ t: 'block', x: x + 100, w: 34, h: 68 }); items.push({ t: 'block', x: x + 200, w: 34, h: 102 }); x += 234; }
      else items.push({ t: 'orb', x: x, y: 2 + Math.floor(r() * 2) });
      x += 150 + r() * (220 - diff * 110);
    }
    return { items: items, len: len, speed: 300 + n * 7 };
  }

  R.register({
    id: 'atestopu', name: 'Ateş Topu', icon: '🔺', color: '#ff1744', desc: 'Tek tuş, 30 bölüm', cat: 'aksiyon',
    bestText: function () { var l = R.store.get('atestopu.max', 1); return 'Bölüm ' + Math.min(l, LEVELS) + '/' + LEVELS; },
    start: function (stage) {
      var sz = R.size();
      var W = Math.min(sz.w - 4, 560), H = Math.min(sz.h - 50, Math.round(W * 0.7), 380);
      var cv = R.canvas(W, H), ctx = cv.ctx;
      stage.appendChild(cv.cv);
      var info = R.el('div', 'muted mt', ''); stage.appendChild(info);
      var GY = H - 50, S = 30;
      var maxLv = R.store.get('atestopu.max', 1), lv = Math.min(R.store.get('atestopu.cur', maxLv), maxLv);
      var L, p, cam, attempts, playing, holding, parts, best;

      function load(n) {
        lv = n; R.store.set('atestopu.cur', n);
        L = buildLevel(n); attempts = 0; restart();
      }
      function restart() {
        p = { x: 0, y: GY - S, vy: 0, rot: 0, ground: true }; cam = 0; attempts++; playing = true; parts = [];
        info.innerHTML = 'Bölüm ' + lv + ' · Deneme ' + attempts + ' · Dokun/basılı tut: zıpla';
      }
      function groundAt(x) {
        // boşluk varsa zemin yok
        for (var i = 0; i < L.items.length; i++) { var it = L.items[i]; if (it.t === 'gap' && x + S * 0.7 > it.x && x + S * 0.3 < it.x + it.w) return 9999; }
        return GY;
      }
      function die() {
        playing = false;
        for (var i = 0; i < 26; i++) parts.push({ x: p.x + S / 2, y: p.y + S / 2, vx: (Math.random() - 0.5) * 400, vy: (Math.random() - 0.5) * 400, t: 0.6 });
        R.beep(110, 0.3, 'sawtooth', 0.06);
        R.timeout(function () {
          restart();
          if (attempts > 1 && (attempts - 1) % 12 === 0 && lv < LEVELS) {
            playing = false;
            R.overlay('Zorlandın mı?', (attempts - 1) + ' deneme oldu. Devam edebilir ya da bu bölümü atlayabilirsin.', [
              { label: 'Bölümü atla', ghost: true, fn: function () { if (lv + 1 > maxLv) { maxLv = lv + 1; R.store.set('atestopu.max', maxLv); } load(lv + 1); } },
              { label: 'Devam', fn: function () { playing = true; } }]);
          }
        }, 650);
      }
      function win() {
        playing = false;
        if (lv + 1 > maxLv) { maxLv = Math.min(lv + 1, LEVELS + 1); R.store.set('atestopu.max', maxLv); }
        R.beep(880, 0.3, 'triangle', 0.06);
        R.overlay(lv === LEVELS ? 'Hepsini bitirdin! 🏆' : 'Bölüm ' + lv + ' tamam! 🔥', attempts + ' denemede', lv === LEVELS ? [{ label: 'Baştan', fn: function () { load(1); } }] : [
          { label: '⟲ Tekrar', ghost: true, fn: function () { load(lv); } }, { label: 'Sonraki ›', fn: function () { load(lv + 1); } }]);
      }
      function update(dt) {
        parts.forEach(function (q) { q.x += q.vx * dt; q.y += q.vy * dt; q.t -= dt; });
        parts = parts.filter(function (q) { return q.t > 0; });
        if (!playing) return;
        var steps = 3;
        for (var s = 0; s < steps; s++) {
          var d = dt / steps;
          p.x += L.speed * d;
          p.vy += 2600 * d; p.y += p.vy * d;
          var floor = groundAt(p.x), landed = false;
          // bloklar
          for (var i = 0; i < L.items.length; i++) {
            var it = L.items[i];
            if (it.t === 'block' && p.x + S > it.x && p.x < it.x + it.w) {
              var top = GY - it.h;
              if (p.y + S > top && p.y + S - p.vy * d <= top + 4 && p.vy >= 0) { floor = Math.min(floor, top); }
              else if (p.y + S > top + 6) { die(); return; }
            }
            if (it.t === 'spike' && p.x + S - 6 > it.x && p.x + 6 < it.x + 30 && p.y + S > GY - 24) { die(); return; }
            if (it.t === 'pad' && p.x + S > it.x && p.x < it.x + 30 && p.y + S >= GY - 6) { p.vy = -1150; p.ground = false; R.beep(900, 0.08, 'triangle', 0.04); }
            if (it.t === 'orb' && holding && !it.used && Math.abs(p.x + S / 2 - it.x) < 26 && Math.abs(p.y + S / 2 - (GY - it.y * 40)) < 28) { it.used = true; p.vy = -820; R.beep(1100, 0.06, 'triangle', 0.04); }
          }
          if (p.y + S >= floor) { p.y = floor - S; p.vy = 0; landed = true; }
          p.ground = landed;
          if (p.y > H + 40) { die(); return; }
        }
        if (p.ground) { p.rot = Math.round(p.rot / (Math.PI / 2)) * (Math.PI / 2); if (holding) { p.vy = -820; p.ground = false; R.beep(600, 0.03, 'square', 0.02); } }
        else p.rot += 7 * dt;
        cam = p.x - W * 0.25;
        if (p.x > L.len) win();
      }
      function draw() {
        var hue = (lv * 37) % 360;
        ctx.fillStyle = 'hsl(' + hue + ',55%,22%)'; ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = 'hsl(' + hue + ',55%,28%)';
        for (var bx = -(cam * 0.3 % 80); bx < W; bx += 80) ctx.fillRect(bx, 30, 40, GY - 60);
        ctx.fillStyle = 'hsl(' + hue + ',60%,12%)'; ctx.fillRect(0, GY, W, H - GY);
        ctx.fillStyle = 'hsl(' + hue + ',80%,60%)'; ctx.fillRect(0, GY, W, 3);
        L.items.forEach(function (it) {
          var x = it.x - cam;
          if (x < -200 || x > W + 50) return;
          if (it.t === 'spike') { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(x, GY); ctx.lineTo(x + 15, GY - 28); ctx.lineTo(x + 30, GY); ctx.fill(); }
          else if (it.t === 'block') { ctx.fillStyle = '#111'; ctx.fillRect(x, GY - it.h, it.w, it.h); ctx.strokeStyle = 'hsl(' + hue + ',80%,65%)'; ctx.lineWidth = 2; ctx.strokeRect(x + 1, GY - it.h + 1, it.w - 2, it.h - 2); }
          else if (it.t === 'gap') { ctx.fillStyle = '#000'; ctx.fillRect(x, GY, it.w, H - GY); }
          else if (it.t === 'pad') { ctx.fillStyle = '#ffeb3b'; ctx.fillRect(x, GY - 6, 30, 6); }
          else if (it.t === 'orb' && !it.used) { ctx.strokeStyle = '#ffeb3b'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, GY - it.y * 40, 12, 0, Math.PI * 2); ctx.stroke(); }
        });
        // ilerleme çubuğu
        ctx.fillStyle = 'rgba(255,255,255,.2)'; ctx.fillRect(W * 0.2, 10, W * 0.6, 6);
        ctx.fillStyle = '#3dff8c'; ctx.fillRect(W * 0.2, 10, W * 0.6 * Math.min(1, p.x / L.len), 6);
        if (playing) {
          ctx.save(); ctx.translate(p.x - cam + S / 2, p.y + S / 2); ctx.rotate(p.rot);
          ctx.fillStyle = '#ff1744'; ctx.fillRect(-S / 2, -S / 2, S, S);
          ctx.fillStyle = '#ffeb3b'; ctx.fillRect(-S / 2 + 5, -S / 2 + 5, S - 10, S - 10);
          ctx.fillStyle = '#ff1744'; ctx.fillRect(-4, -4, 8, 8);
          ctx.restore();
        }
        ctx.fillStyle = '#ffeb3b'; parts.forEach(function (q) { ctx.globalAlpha = q.t / 0.6; ctx.fillRect(q.x - cam - 3, q.y - 3, 6, 6); });
        ctx.globalAlpha = 1;
      }
      R.on(stage, 'touchstart', function (e) { e.preventDefault(); holding = true; });
      R.on(stage, 'touchend', function (e) { e.preventDefault(); holding = false; });
      R.on(stage, 'mousedown', function () { holding = true; });
      R.on(document, 'mouseup', function () { holding = false; });
      R.on(document, 'keydown', function (e) { if (e.keyCode === 32 || e.keyCode === 38) { holding = true; e.preventDefault(); } });
      R.on(document, 'keyup', function () { holding = false; });
      R.loop(function (dt) { if (!R.overlayOpen()) update(dt); draw(); });
      load(lv);
      playing = false;
      var btns = [];
      for (var i = Math.max(1, maxLv - 5); i <= Math.min(maxLv, LEVELS); i++) (function (n) { btns.push({ label: 'Bölüm ' + n, ghost: n !== Math.min(maxLv, LEVELS), fn: function () { load(n); } }); })(i);
      R.overlay('🔺 Ateş Topu', 'Dokun ya da basılı tut: zıpla. Dikenler ve boşluklar öldürür. Sarı halkaya basılıyken değersen havada tekrar zıplarsın. Sarı rampalar seni uçurur.', btns);
    }
  });
})();
