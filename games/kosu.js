// Koşu — engellerin üstünden zıpla, ne kadar uzağa gidebilirsin?
(function () {
  'use strict';

  R.register({
    id: 'kosu', name: 'Koşu', icon: '🦖', color: '#bdbdbd', desc: 'Zıpla, engellerden kaç', cat: 'aksiyon',
    start: function (stage) {
      var sz = R.size();
      var W = Math.min(sz.w - 6, 520), H = Math.min(Math.round(W * 0.75), sz.h - 40);
      var cv = R.canvas(W, H), ctx = cv.ctx;
      stage.appendChild(cv.cv);
      stage.appendChild(R.el('div', 'muted mt', 'Dokun: zıpla · Basılı tut: daha yükseğe'));
      var G = H - 30, dino, obs, clouds, speed, dist, playing, spawn, night, holding;

      function reset() {
        dino = { y: 0, vy: 0, duck: false };
        obs = []; clouds = []; speed = 260; dist = 0; spawn = 1; playing = true; night = 0;
        for (var i = 0; i < 4; i++) clouds.push({ x: Math.random() * W, y: 20 + Math.random() * 60 });
        status();
      }
      function status() { R.status('Skor ' + Math.floor(dist / 10) + '<br>En iyi ' + (R.best('kosu') || 0)); }
      function jump() {
        if (!playing || R.overlayOpen()) return;
        if (dino.y === 0) { dino.vy = -620; R.beep(600, 0.05, 'square', 0.03); }
      }
      function update(dt) {
        clouds.forEach(function (c) { c.x -= speed * 0.15 * dt; if (c.x < -60) { c.x = W + 20; c.y = 20 + Math.random() * 60; } });
        if (!playing) return;
        dist += speed * dt; speed += 6 * dt;
        var g = holding && dino.vy < 0 ? 1300 : 2400;
        dino.vy += g * dt; dino.y += dino.vy * dt;
        if (dino.y > 0) { dino.y = 0; dino.vy = 0; }
        spawn -= dt;
        if (spawn <= 0) {
          var bird = dist > 3000 && Math.random() < 0.3;
          obs.push(bird ? { x: W + 20, w: 30, h: 18, y: G - 40 - R.rand(2) * 34, bird: true } : { x: W + 20, w: 12 + R.rand(3) * 10, h: 26 + R.rand(3) * 10, y: 0 });
          spawn = 0.75 + Math.random() * 1.1 - Math.min(speed / 1500, 0.35);
        }
        obs.forEach(function (o) { o.x -= speed * dt; });
        obs = obs.filter(function (o) { return o.x > -50; });
        var dx = 40, dy = G + dino.y - 40, dw = 30, dh = 40;
        for (var i = 0; i < obs.length; i++) {
          var o = obs[i], oy = o.bird ? o.y : G - o.h;
          if (dx + dw - 6 > o.x && dx + 6 < o.x + o.w && dy + dh - 4 > oy && dy + 4 < oy + o.h) { die(); return; }
        }
        var sc = Math.floor(dist / 10);
        if (sc % 100 === 0 && sc) R.beep(1000, 0.05, 'triangle', 0.03);
        night = Math.floor(sc / 700) % 2;
        if (sc % 10 === 0) status();
      }
      function die() {
        playing = false;
        R.beep(120, 0.35, 'sawtooth', 0.06);
        var best = R.best('kosu', Math.floor(dist / 10));
        R.timeout(function () { R.overlay('Oyun bitti', 'Skor: <b>' + Math.floor(dist / 10) + '</b> · En iyi: ' + best, [{ label: 'Tekrar', fn: reset }]); }, 400);
      }
      function draw() {
        var fg = night ? '#e0e0e0' : '#535353', bg = night ? '#1b1b1b' : '#f7f7f7';
        ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = night ? '#444' : '#ddd';
        clouds.forEach(function (c) { ctx.fillRect(c.x, c.y, 46, 10); ctx.fillRect(c.x + 10, c.y - 6, 24, 8); });
        ctx.fillStyle = fg; ctx.fillRect(0, G, W, 2);
        for (var x = -(dist % 40); x < W; x += 40) ctx.fillRect(x, G + 8, 6, 2);
        // dino
        var dx = 40, dy = G + dino.y - 40;
        ctx.fillRect(dx + 12, dy, 20, 14); ctx.fillRect(dx + 4, dy + 12, 20, 18); ctx.fillRect(dx, dy + 16, 6, 8);
        ctx.fillStyle = bg; ctx.fillRect(dx + 25, dy + 3, 3, 3); ctx.fillStyle = fg;
        var leg = dino.y === 0 && playing ? Math.floor(dist / 30) % 2 : 0;
        ctx.fillRect(dx + 8, dy + 30, 4, leg ? 6 : 10); ctx.fillRect(dx + 17, dy + 30, 4, leg ? 10 : 6);
        obs.forEach(function (o) {
          if (o.bird) {
            var f = Math.floor(dist / 25) % 2;
            ctx.fillRect(o.x, o.y + 6, o.w, 6); ctx.fillRect(o.x + 8, o.y + (f ? 0 : 10), 12, 6);
          } else {
            ctx.fillRect(o.x, G - o.h, o.w, o.h);
            ctx.fillRect(o.x - 5, G - o.h * 0.65, 5, 10); ctx.fillRect(o.x + o.w, G - o.h * 0.8, 5, 10);
          }
        });
        ctx.font = 'bold 16px monospace'; ctx.textAlign = 'right';
        ctx.fillText(('00000' + Math.floor(dist / 10)).slice(-5), W - 10, 24); ctx.textAlign = 'left';
      }
      R.on(stage, 'touchstart', function (e) { e.preventDefault(); holding = true; jump(); });
      R.on(stage, 'touchend', function (e) { e.preventDefault(); holding = false; });
      R.on(stage, 'mousedown', function () { holding = true; jump(); });
      R.on(stage, 'mouseup', function () { holding = false; });
      R.on(document, 'keyup', function () { holding = false; });
      R.keys(function (k) { if (k === 'space' || k === 'up') { holding = true; jump(); return true; } return false; });
      R.loop(function (dt) { if (!R.overlayOpen()) update(dt); draw(); });
      reset(); playing = false;
      R.overlay('🦖 Koşu', 'Dokunarak zıpla, basılı tutarsan daha yükseğe zıplarsın. Kaktüslerden ve kuşlardan kaç!', [{ label: 'Başla', fn: reset }]);
    }
  });
})();
