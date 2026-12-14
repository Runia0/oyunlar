// Zıpla — platformlarda yukarı zıpla, düşme
(function () {
  'use strict';

  R.register({
    id: 'zipla', name: 'Zıpla', icon: '🐸', color: '#9ccc65', desc: 'Platformlarda yüksel', cat: 'aksiyon',
    start: function (stage) {
      var sz = R.size();
      var W = Math.min(sz.w - 10, 400), H = Math.min(sz.h - 12, 640);
      var cv = R.canvas(W, H), ctx = cv.ctx;
      stage.appendChild(cv.cv);
      var p, plats, cam, score, playing, input, maxY, tilt = 0;
      var GRAV = 1250, JUMP = -620;

      function reset() {
        p = { x: W / 2, y: H - 80, vx: 0, vy: JUMP };
        plats = []; cam = 0; score = 0; input = 0; maxY = p.y; playing = true;
        var y = H - 30;
        plats.push({ x: W / 2 - 35, y: H - 30, w: 70, t: 0 });
        while (y > -H) { y -= 60 + Math.random() * 30; addPlat(y); }
        status();
      }
      function addPlat(y) {
        var lvl = Math.min(score / 1500, 1);
        var r = Math.random(), t = 0;
        if (r < 0.12 + lvl * 0.15) t = 1;       // hareketli
        else if (r < 0.2 + lvl * 0.2) t = 2;    // kırılan
        else if (r < 0.26 + lvl * 0.2) t = 3;   // yaylı
        plats.push({ x: Math.random() * (W - 70), y: y, w: Math.max(46, 70 - lvl * 20), t: t, v: (Math.random() < 0.5 ? -1 : 1) * (50 + lvl * 80), broken: false });
      }
      function status() { R.status('Skor ' + score + '<br>En iyi ' + (R.best('zipla') || 0)); }
      function update(dt) {
        if (!playing) return;
        var ax = input || tilt;
        p.vx = ax * 300;
        p.x += p.vx * dt;
        if (p.x < -15) p.x = W + 15; if (p.x > W + 15) p.x = -15;
        p.vy += GRAV * dt; p.y += p.vy * dt;
        plats.forEach(function (pl) {
          if (pl.t === 1) { pl.x += pl.v * dt; if (pl.x < 0 || pl.x + pl.w > W) pl.v = -pl.v; }
          if (pl.broken) pl.y += 400 * dt;
          if (p.vy > 0 && !pl.broken && p.x > pl.x - 10 && p.x < pl.x + pl.w + 10 && p.y + 14 >= pl.y && p.y + 14 <= pl.y + 14 + p.vy * dt) {
            if (pl.t === 2) { pl.broken = true; R.beep(200, 0.08, 'square', 0.03); return; }
            p.vy = pl.t === 3 ? JUMP * 1.6 : JUMP;
            R.beep(pl.t === 3 ? 900 : 520, 0.06, 'triangle', 0.04);
          }
        });
        // kamera
        if (p.y < H * 0.4) {
          var d = H * 0.4 - p.y;
          p.y += d; cam += d;
          plats.forEach(function (pl) { pl.y += d; });
          score = Math.max(score, Math.floor(cam / 10));
          status();
        }
        plats = plats.filter(function (pl) { return pl.y < H + 20; });
        var top = Math.min.apply(null, plats.map(function (pl) { return pl.y; }));
        while (top > -40) { top -= 60 + Math.random() * (30 + Math.min(score / 60, 50)); addPlat(top); }
        if (p.y > H + 30) {
          playing = false;
          R.beep(140, 0.4, 'sawtooth', 0.06);
          var best = R.best('zipla', score);
          R.timeout(function () { R.overlay('Düştün!', 'Skor: <b>' + score + '</b> · En iyi: ' + best, [{ label: 'Tekrar', fn: reset }]); }, 300);
        }
      }
      function draw() {
        ctx.fillStyle = '#10201a'; ctx.fillRect(0, 0, W, H);
        ctx.strokeStyle = 'rgba(255,255,255,.04)';
        for (var y = (cam % 30); y < H; y += 30) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
        plats.forEach(function (pl) {
          ctx.fillStyle = pl.t === 1 ? '#4fc3f7' : pl.t === 2 ? (pl.broken ? '#5d4037' : '#a1887f') : pl.t === 3 ? '#9ccc65' : '#66bb6a';
          ctx.fillRect(pl.x, pl.y, pl.w, 10);
          if (pl.t === 3) { ctx.fillStyle = '#ffd54f'; ctx.fillRect(pl.x + pl.w / 2 - 6, pl.y - 6, 12, 6); }
          if (pl.t === 2 && !pl.broken) { ctx.fillStyle = '#5d4037'; ctx.fillRect(pl.x + pl.w / 2 - 1, pl.y, 2, 10); }
        });
        // kurbağa
        ctx.fillStyle = '#9ccc65'; ctx.beginPath(); ctx.arc(p.x, p.y, 14, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(p.x - 6, p.y - 10, 5, 0, Math.PI * 2); ctx.arc(p.x + 6, p.y - 10, 5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(p.x - 6 + (input || tilt) * 2, p.y - 10, 2.2, 0, Math.PI * 2); ctx.arc(p.x + 6 + (input || tilt) * 2, p.y - 10, 2.2, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.font = 'bold 22px sans-serif'; ctx.fillText(String(score), 10, 30);
      }
      function setIn(clientX) { var r = cv.cv.getBoundingClientRect(); input = clientX - r.left < W / 2 ? -1 : 1; }
      R.on(stage, 'touchstart', function (e) { e.preventDefault(); setIn(e.touches[e.touches.length - 1].clientX); });
      R.on(stage, 'touchmove', function (e) { e.preventDefault(); setIn(e.touches[e.touches.length - 1].clientX); });
      R.on(stage, 'touchend', function (e) { e.preventDefault(); if (!e.touches.length) input = 0; });
      R.on(stage, 'mousedown', function (e) { setIn(e.clientX); });
      R.on(stage, 'mouseup', function () { input = 0; });
      R.on(window, 'deviceorientation', function (e) { if (e.gamma !== null && e.gamma !== undefined) tilt = Math.abs(e.gamma) < 4 ? 0 : Math.max(-1, Math.min(1, e.gamma / 25)); });
      R.on(document, 'keyup', function () { input = 0; });
      R.keys(function (k) { if (k === 'left') input = -1; else if (k === 'right') input = 1; else return false; return true; });
      R.loop(function (dt) { if (!R.overlayOpen()) update(dt); draw(); });
      reset(); playing = false;
      R.overlay('🐸 Zıpla', 'Ekranın sağına ya da soluna dokunarak (ya da telefonu eğerek) kurbağayı yönlendir. Kahverengi platformlar kırılır, sarı yaylar uçurur!', [{ label: 'Başla', fn: reset }]);
    }
  });
})();
