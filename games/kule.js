// Kule — doğru anda dokun, blokları üst üste diz
(function () {
  'use strict';

  R.register({
    id: 'kule', name: 'Kule', icon: '🏗️', color: '#26a69a', desc: 'Blokları üst üste diz', cat: 'aksiyon',
    start: function (stage) {
      var sz = R.size();
      var W = Math.min(sz.w - 10, 420), H = Math.min(sz.h - 12, 640);
      var cv = R.canvas(W, H), ctx = cv.ctx;
      stage.appendChild(cv.cv);
      var BH = 24, stack, cur, dir, speed, camY, camT, falling, score, playing, perfect;

      function color(i) { var h = (i * 23) % 360; return 'hsl(' + h + ',70%,58%)'; }
      function reset() {
        stack = [{ x: W / 2 - 70, w: 140 }];
        score = 0; perfect = 0; camY = 0; camT = 0; falling = []; playing = true;
        spawn(); status();
      }
      function spawn() {
        var top = stack[stack.length - 1];
        dir = stack.length % 2 ? 1 : -1;
        speed = Math.min(140 + stack.length * 6, 380);
        cur = { x: dir > 0 ? -top.w : W, w: top.w };
      }
      function status() { R.status('Kat ' + score + '<br>En iyi ' + (R.best('kule') || 0)); }
      function yOf(i) { return H - 60 - i * BH + camY; }
      function drop() {
        if (!playing || R.overlayOpen()) return;
        var top = stack[stack.length - 1];
        var left = Math.max(cur.x, top.x), right = Math.min(cur.x + cur.w, top.x + top.w);
        var w = right - left;
        if (w <= 0) {
          falling.push({ x: cur.x, w: cur.w, y: yOf(stack.length), vy: 0, i: stack.length });
          over(); return;
        }
        if (Math.abs(cur.x - top.x) < 4) {
          left = top.x; w = top.w; perfect++;
          if (perfect >= 3) { w = Math.min(w + 8, 220); left -= 4; }
          R.beep(660 + perfect * 60, 0.1, 'triangle', 0.05);
        } else {
          perfect = 0;
          var off = cur.x < top.x ? { x: cur.x, w: top.x - cur.x } : { x: right, w: cur.x + cur.w - right };
          falling.push({ x: off.x, w: off.w, y: yOf(stack.length), vy: 0, i: stack.length });
          R.beep(420, 0.06, 'square', 0.03);
        }
        stack.push({ x: left, w: w });
        score++;
        if (stack.length > 8) camT = (stack.length - 8) * BH;
        status(); spawn();
      }
      function over() {
        playing = false;
        R.beep(140, 0.35, 'sawtooth', 0.06);
        var best = R.best('kule', score);
        R.timeout(function () { R.overlay('Kule bitti!', '<b>' + score + '</b> kat · En iyi: ' + best, [{ label: 'Tekrar', fn: reset }]); }, 700);
      }
      function update(dt) {
        camY += (camT - camY) * Math.min(1, dt * 6);
        falling.forEach(function (f) { f.vy += 900 * dt; f.y += f.vy * dt; });
        falling = falling.filter(function (f) { return f.y < H + 60; });
        if (!playing) return;
        cur.x += dir * speed * dt;
        if (cur.x > W) dir = -1; if (cur.x + cur.w < 0) dir = 1;
      }
      function block(x, y, w, c) {
        ctx.fillStyle = c; ctx.fillRect(x, y, w, BH - 2);
        ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fillRect(x, y, w, 4);
      }
      function draw() {
        var g = ctx.createLinearGradient(0, 0, 0, H);
        var hue = (score * 6) % 360;
        g.addColorStop(0, 'hsl(' + hue + ',35%,14%)'); g.addColorStop(1, 'hsl(' + ((hue + 40) % 360) + ',35%,8%)');
        ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
        stack.forEach(function (s, i) { var y = yOf(i); if (y < H + BH && y > -BH) block(s.x, y, s.w, color(i)); });
        falling.forEach(function (f) { block(f.x, f.y, f.w, color(f.i)); });
        if (playing) block(cur.x, yOf(stack.length), cur.w, color(stack.length));
        ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.font = 'bold 44px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(String(score), W / 2, 70);
        if (perfect >= 2) { ctx.font = 'bold 16px sans-serif'; ctx.fillStyle = '#ffcf6b'; ctx.fillText('MÜKEMMEL ×' + perfect, W / 2, 96); }
        ctx.textAlign = 'left';
      }
      R.on(stage, 'touchstart', function (e) { e.preventDefault(); drop(); });
      R.on(stage, 'mousedown', drop);
      R.keys(function (k) { if (k === 'space' || k === 'down') { drop(); return true; } return false; });
      R.loop(function (dt) { update(dt); draw(); });
      reset(); playing = false;
      R.overlay('🏗️ Kule', 'Kayan blok alttakinin tam üstüne geldiğinde dokun. Taşan kısım kesilir. Üst üste 3 kusursuz yerleştirme bloğu büyütür!', [{ label: 'Başla', fn: reset }]);
    }
  });
})();
