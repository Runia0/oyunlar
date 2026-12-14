// Dilim — havaya fırlayan meyveleri parmağınla kes, bombalara dokunma
(function () {
  'use strict';
  var FRUITS = [
    { e: '🍉', c: '#e53935' }, { e: '🍊', c: '#fb8c00' }, { e: '🍎', c: '#d32f2f' }, { e: '🍋', c: '#fdd835' },
    { e: '🍐', c: '#c0ca33' }, { e: '🍑', c: '#ff8a65' }, { e: '🥝', c: '#7cb342' }, { e: '🍍', c: '#fbc02d' }
  ];
  R.register({
    id: 'dilim', name: 'Dilim', icon: '🍉', color: '#e53935', desc: 'Meyveleri kes', cat: 'aksiyon',
    start: function (stage) {
      var sz = R.size();
      var W = Math.min(sz.w - 4, 520), H = Math.min(sz.h - 12, 620);
      var cv = R.canvas(W, H), ctx = cv.ctx;
      stage.appendChild(cv.cv);
      var items, halves, splats, trail, score, lives, combo, comboT, spawnT, playing, t, down;

      function reset() { items = []; halves = []; splats = []; trail = []; score = 0; lives = 3; combo = 0; comboT = 0; spawnT = 0.5; playing = true; t = 0; status(); }
      function status() { R.status('Skor ' + score + '<br>' + ['', '❌', '❌❌', '❌❌❌'][3 - lives] + ' ' + (R.best('dilim') ? 'En iyi ' + R.best('dilim') : '')); }
      function launch() {
        var n = 1 + R.rand(Math.min(2 + Math.floor(score / 40), 5));
        for (var i = 0; i < n; i++) {
          var bomb = Math.random() < Math.min(0.08 + score / 1500, 0.22);
          var x = W * (0.15 + Math.random() * 0.7);
          items.push({ x: x, y: H + 30, vx: (W / 2 - x) * (0.3 + Math.random() * 0.5), vy: -(H * 1.05 + Math.random() * H * 0.35), r: 26, rot: 0, vr: (Math.random() - 0.5) * 6, bomb: bomb, f: FRUITS[R.rand(FRUITS.length)], cut: false });
        }
      }
      function cut(it, ang) {
        it.cut = true;
        if (it.bomb) {
          playing = false; R.beep(80, 0.7, 'sawtooth', 0.09);
          var best = R.best('dilim', score);
          for (var k = 0; k < 40; k++) splats.push({ x: it.x, y: it.y, vx: (Math.random() - 0.5) * 600, vy: (Math.random() - 0.5) * 600, t: 0.8, c: Math.random() < 0.5 ? '#ff7043' : '#fff' });
          R.timeout(function () { R.overlay('BOMBA! 💣', 'Skor: <b>' + score + '</b> · En iyi: ' + best, [{ label: 'Tekrar', fn: reset }]); }, 700);
          return;
        }
        score++; combo++; comboT = 0.25;
        R.beep(500 + combo * 80, 0.06, 'triangle', 0.05);
        for (var s = -1; s <= 1; s += 2) halves.push({ x: it.x, y: it.y, vx: it.vx + Math.cos(ang + Math.PI / 2) * 120 * s, vy: it.vy * 0.3 + Math.sin(ang + Math.PI / 2) * 120 * s, rot: it.rot, vr: s * 5, e: it.f.e, side: s, t: 1.2 });
        for (var k2 = 0; k2 < 10; k2++) splats.push({ x: it.x, y: it.y, vx: (Math.random() - 0.5) * 300, vy: (Math.random() - 0.5) * 300, t: 0.5, c: it.f.c });
        status();
      }
      function segHit(ax, ay, bx, by, cx, cy, r) {
        var dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy, u = l ? Math.max(0, Math.min(1, ((cx - ax) * dx + (cy - ay) * dy) / l)) : 0;
        var px = ax + u * dx - cx, py = ay + u * dy - cy; return px * px + py * py < r * r;
      }
      function update(dt) {
        t += dt;
        var G = H * 1.1;
        splats.forEach(function (s) { s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 400 * dt; s.t -= dt; });
        splats = splats.filter(function (s) { return s.t > 0; });
        halves.forEach(function (h) { h.x += h.vx * dt; h.y += h.vy * dt; h.vy += G * dt; h.rot += h.vr * dt; h.t -= dt; });
        halves = halves.filter(function (h) { return h.t > 0 && h.y < H + 60; });
        trail = trail.filter(function (p) { return t - p.t < 0.15; });
        if (!playing) return;
        if (comboT > 0) { comboT -= dt; if (comboT <= 0) { if (combo >= 3) { score += combo; status(); R.beep(1200, 0.15, 'triangle', 0.05); } combo = 0; } }
        spawnT -= dt;
        if (spawnT <= 0) { launch(); spawnT = Math.max(0.7, 1.8 - score / 120) + Math.random() * 0.6; }
        for (var i = items.length - 1; i >= 0; i--) {
          var it = items[i];
          it.x += it.vx * dt; it.y += it.vy * dt; it.vy += G * dt; it.rot += it.vr * dt;
          if (it.cut) { items.splice(i, 1); continue; }
          if (it.y > H + 50 && it.vy > 0) {
            items.splice(i, 1);
            if (!it.bomb) { lives--; status(); R.beep(150, 0.2, 'square', 0.05); if (lives <= 0) { playing = false; var best = R.best('dilim', score); R.overlay('Oyun bitti', 'Skor: <b>' + score + '</b> · En iyi: ' + best, [{ label: 'Tekrar', fn: reset }]); return; } }
          }
        }
      }
      function draw() {
        ctx.fillStyle = '#3e2723'; ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#4e342e'; for (var x = 0; x < W; x += 60) ctx.fillRect(x, 0, 3, H);
        splats.forEach(function (s) { ctx.globalAlpha = Math.max(0, s.t * 1.6); ctx.fillStyle = s.c; ctx.fillRect(s.x - 3, s.y - 3, 6, 6); });
        ctx.globalAlpha = 1;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = '46px sans-serif';
        items.forEach(function (it) {
          ctx.save(); ctx.translate(it.x, it.y); ctx.rotate(it.rot);
          if (it.bomb) {
            ctx.fillStyle = '#212121'; ctx.beginPath(); ctx.arc(0, 0, 22, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = '#ff1744'; ctx.lineWidth = 3; ctx.stroke();
            ctx.fillStyle = Math.floor(t * 10) % 2 ? '#ffeb3b' : '#ff7043'; ctx.fillRect(-2, -30, 4, 10);
          } else ctx.fillText(it.f.e, 0, 0);
          ctx.restore();
        });
        halves.forEach(function (h) {
          ctx.save(); ctx.translate(h.x, h.y); ctx.rotate(h.rot);
          ctx.beginPath(); ctx.rect(h.side < 0 ? -30 : 0, -30, 30, 60); ctx.clip();
          ctx.fillText(h.e, 0, 0); ctx.restore();
        });
        ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
        if (trail.length > 1) {
          ctx.strokeStyle = '#fff'; ctx.lineCap = 'round';
          for (var i = 1; i < trail.length; i++) {
            ctx.lineWidth = 1 + i / trail.length * 6; ctx.globalAlpha = i / trail.length;
            ctx.beginPath(); ctx.moveTo(trail[i - 1].x, trail[i - 1].y); ctx.lineTo(trail[i].x, trail[i].y); ctx.stroke();
          }
          ctx.globalAlpha = 1;
        }
        ctx.fillStyle = '#ffd54f'; ctx.font = 'bold 28px sans-serif'; ctx.fillText(String(score), 12, 36);
        if (combo >= 3) { ctx.fillStyle = '#ff7043'; ctx.font = 'bold 20px sans-serif'; ctx.fillText('KOMBO ×' + combo, 12, 62); }
      }
      function pt(e) { var r = cv.cv.getBoundingClientRect(), q = e.touches ? e.touches[0] : e; return { x: q.clientX - r.left, y: q.clientY - r.top, t: t }; }
      function addPt(p) {
        var last = trail[trail.length - 1];
        trail.push(p);
        if (!last || !playing) return;
        var ang = Math.atan2(p.y - last.y, p.x - last.x);
        items.forEach(function (it) { if (!it.cut && segHit(last.x, last.y, p.x, p.y, it.x, it.y, it.r)) cut(it, ang); });
      }
      R.on(cv.cv, 'touchstart', function (e) { e.preventDefault(); trail = []; addPt(pt(e)); });
      R.on(cv.cv, 'touchmove', function (e) { e.preventDefault(); addPt(pt(e)); });
      R.on(cv.cv, 'mousedown', function (e) { down = true; trail = []; addPt(pt(e)); });
      R.on(cv.cv, 'mousemove', function (e) { if (down) addPt(pt(e)); });
      R.on(document, 'mouseup', function () { down = false; });
      R.loop(function (dt) { if (!R.overlayOpen()) update(dt); draw(); });
      reset(); playing = false;
      R.overlay('🍉 Dilim', 'Parmağını kaydırarak meyveleri kes. Bir seferde 3+ meyve kesersen kombo! Bombaya dokunursan oyun biter, 3 meyve kaçırırsan da.', [{ label: 'Başla', fn: reset }]);
    }
  });
})();
