// Tuğla Kırma — raketle topu sektir, tuğlaları kır
(function () {
  'use strict';
  var COLORS = ['#e57373', '#ffb74d', '#ffd54f', '#81c784', '#64b5f6', '#ba68c8', '#4dd0e1'];

  R.register({
    id: 'tugla', name: 'Tuğla Kır', icon: '🧨', color: '#ffb74d', desc: 'Topla tuğlaları kır',
    start: function (stage) {
      var sz = R.size();
      var W = Math.min(sz.w - 10, 420), H = Math.min(sz.h - 30, Math.round(W * 1.5));
      var cv = R.canvas(W, H), ctx = cv.ctx;
      stage.appendChild(cv.cv);
      stage.appendChild(R.el('div', 'muted mt', 'Raketi parmağınla sürükle · dokun: fırlat'));

      var COLS = 8, BH = Math.round(H * 0.035), TOP = Math.round(H * 0.1), GAPB = 3;
      var BW = (W - GAPB * (COLS + 1)) / COLS;
      var paddle, ball, bricks, lives, level, score, stuck, targetX, particles;

      function buildLevel() {
        bricks = [];
        var rows = Math.min(4 + level, 8);
        for (var r = 0; r < rows; r++) for (var c = 0; c < COLS; c++) {
          if (level % 3 === 0 && (r + c) % 4 === 0) continue; // her 3 bölümde desenli
          var hp = (level >= 3 && r < 2) ? 2 : 1;
          bricks.push({ x: GAPB + c * (BW + GAPB), y: TOP + r * (BH + GAPB), hp: hp, col: COLORS[r % COLORS.length] });
        }
      }
      function reset() {
        level = 1; score = 0; lives = 3; particles = [];
        paddle = { w: W * 0.24, h: 10, x: W / 2, y: H - 34 };
        targetX = paddle.x;
        buildLevel(); serve(); status();
      }
      function serve() {
        stuck = true;
        var sp = H * (0.62 + level * 0.06);
        ball = { x: paddle.x, y: paddle.y - 10, vx: 0, vy: 0, r: 6, sp: sp };
      }
      function launch() {
        if (!stuck || R.overlayOpen()) return;
        stuck = false;
        var a = (-0.25 + Math.random() * 0.5) - Math.PI / 2;
        ball.vx = Math.cos(a) * ball.sp; ball.vy = Math.sin(a) * ball.sp;
      }
      function status() { R.status('Skor ' + score + '<br>♥' + lives + ' · Sv.' + level); }
      function burst(x, y, col) {
        for (var i = 0; i < 6; i++) particles.push({ x: x, y: y, vx: (Math.random() - 0.5) * 220, vy: (Math.random() - 0.5) * 220, t: 0.4, col: col });
      }
      function update(dt) {
        paddle.x += (targetX - paddle.x) * Math.min(1, dt * 20);
        paddle.x = Math.max(paddle.w / 2, Math.min(W - paddle.w / 2, paddle.x));
        particles.forEach(function (p) { p.x += p.vx * dt; p.y += p.vy * dt; p.t -= dt; });
        particles = particles.filter(function (p) { return p.t > 0; });
        if (stuck) { ball.x = paddle.x; ball.y = paddle.y - ball.r - 1; return; }

        var steps = 3, sdt = dt / steps;
        for (var s = 0; s < steps; s++) {
          ball.x += ball.vx * sdt; ball.y += ball.vy * sdt;
          if (ball.x < ball.r) { ball.x = ball.r; ball.vx = Math.abs(ball.vx); R.beep(300, 0.03, 'square', 0.02); }
          if (ball.x > W - ball.r) { ball.x = W - ball.r; ball.vx = -Math.abs(ball.vx); R.beep(300, 0.03, 'square', 0.02); }
          if (ball.y < ball.r) { ball.y = ball.r; ball.vy = Math.abs(ball.vy); R.beep(300, 0.03, 'square', 0.02); }
          // raket
          if (ball.vy > 0 && ball.y + ball.r >= paddle.y && ball.y + ball.r <= paddle.y + paddle.h + 8 &&
              Math.abs(ball.x - paddle.x) <= paddle.w / 2 + ball.r) {
            var off = (ball.x - paddle.x) / (paddle.w / 2);
            var ang = -Math.PI / 2 + off * 1.05;
            ball.vx = Math.cos(ang) * ball.sp; ball.vy = Math.sin(ang) * ball.sp;
            ball.y = paddle.y - ball.r;
            R.beep(440, 0.04, 'square', 0.03);
          }
          // tuğlalar
          for (var i = 0; i < bricks.length; i++) {
            var b = bricks[i];
            if (ball.x + ball.r < b.x || ball.x - ball.r > b.x + BW || ball.y + ball.r < b.y || ball.y - ball.r > b.y + BH) continue;
            var ox = Math.min(ball.x + ball.r - b.x, b.x + BW - (ball.x - ball.r));
            var oy = Math.min(ball.y + ball.r - b.y, b.y + BH - (ball.y - ball.r));
            if (ox < oy) ball.vx = -ball.vx; else ball.vy = -ball.vy;
            b.hp--;
            if (b.hp <= 0) {
              burst(b.x + BW / 2, b.y + BH / 2, b.col);
              bricks.splice(i, 1);
              score += 10 * level;
              ball.sp *= 1.004;
            }
            R.beep(620 + R.rand(200), 0.04, 'triangle', 0.03);
            status();
            break;
          }
          if (ball.y > H + 20) {
            lives--;
            R.beep(150, 0.3, 'sawtooth', 0.05);
            status();
            if (lives <= 0) { over(); return; }
            serve();
            return;
          }
        }
        if (!bricks.length) {
          level++;
          R.beep(880, 0.25, 'triangle', 0.06);
          buildLevel(); serve(); status();
        }
      }
      function over() {
        stuck = true;
        var best = R.best('tugla', score);
        R.overlay('Oyun Bitti', 'Skor: <b>' + score + '</b> · Bölüm ' + level + '<br>En iyi: ' + best,
          [{ label: 'Tekrar Oyna', fn: reset }]);
      }
      function rr(x, y, w, h, r) {
        ctx.beginPath();
        ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
        ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
        ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
        ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.fill();
      }
      function draw() {
        ctx.fillStyle = '#1b1714'; ctx.fillRect(0, 0, W, H);
        bricks.forEach(function (b) {
          ctx.fillStyle = b.col; rr(b.x, b.y, BW, BH, 3);
          if (b.hp > 1) { ctx.fillStyle = 'rgba(255,255,255,.45)'; ctx.fillRect(b.x + 3, b.y + BH / 2 - 1, BW - 6, 2); }
        });
        particles.forEach(function (p) { ctx.globalAlpha = Math.max(0, p.t / 0.4); ctx.fillStyle = p.col; ctx.fillRect(p.x - 2, p.y - 2, 4, 4); });
        ctx.globalAlpha = 1;
        ctx.fillStyle = '#ff8a3d'; rr(paddle.x - paddle.w / 2, paddle.y, paddle.w, paddle.h, 5);
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2); ctx.fill();
        if (stuck && !R.overlayOpen()) {
          ctx.fillStyle = '#a3968a'; ctx.font = 'bold 15px sans-serif'; ctx.textAlign = 'center';
          ctx.fillText('Bölüm ' + level + ' — fırlatmak için dokun', W / 2, H * 0.6);
          ctx.textAlign = 'left';
        }
      }

      function pointX(clientX) {
        var rect = cv.cv.getBoundingClientRect();
        targetX = clientX - rect.left;
      }
      R.on(stage, 'touchstart', function (e) { e.preventDefault(); pointX(e.touches[0].clientX); });
      R.on(stage, 'touchmove', function (e) { e.preventDefault(); pointX(e.touches[0].clientX); });
      R.on(stage, 'touchend', function (e) { e.preventDefault(); launch(); });
      R.on(stage, 'mousemove', function (e) { pointX(e.clientX); });
      R.on(stage, 'click', launch);
      R.keys(function (k) {
        if (k === 'left') targetX = paddle.x - 40;
        else if (k === 'right') targetX = paddle.x + 40;
        else if (k === 'space' || k === 'up') launch();
        else return false;
        return true;
      });
      R.loop(function (dt) { if (!R.overlayOpen()) update(dt); draw(); });
      reset();
    }
  });
})();
