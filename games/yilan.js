// Yılan — klasik snake
(function () {
  'use strict';
  var N = 17;

  R.register({
    id: 'yilan', name: 'Yılan', icon: '🐍', color: '#58d68d', desc: 'Ye, büyü, çarpma',
    start: function (stage) {
      var sz = R.size();
      var cs = Math.floor(Math.min(sz.w - 16, sz.h - 30, 480) / N);
      var W = cs * N;
      var cv = R.canvas(W, W), ctx = cv.ctx;
      stage.appendChild(cv.cv);
      stage.appendChild(R.el('div', 'muted mt', 'Kaydırarak yön ver'));

      var snake, dir, queue, food, score, acc, speed, alive = false, flash = 0;

      function reset() {
        var m = Math.floor(N / 2);
        snake = [{ x: m, y: m }, { x: m - 1, y: m }, { x: m - 2, y: m }];
        dir = { x: 1, y: 0 }; queue = []; score = 0; acc = 0; speed = 0.14;
        placeFood(); alive = true; status();
      }
      function status() { R.status('Skor ' + score + '<br>En iyi ' + (R.best('yilan') || 0)); }
      function placeFood() {
        var free = [];
        for (var y = 0; y < N; y++) for (var x = 0; x < N; x++) {
          var hit = false;
          for (var i = 0; i < snake.length; i++) if (snake[i].x === x && snake[i].y === y) { hit = true; break; }
          if (!hit) free.push({ x: x, y: y });
        }
        food = free[R.rand(free.length)];
      }
      function turn(d) {
        var v = { left: { x: -1, y: 0 }, right: { x: 1, y: 0 }, up: { x: 0, y: -1 }, down: { x: 0, y: 1 } }[d];
        if (!v || !alive) return;
        var last = queue.length ? queue[queue.length - 1] : dir;
        if (last.x === -v.x && last.y === -v.y) return;
        if (last.x === v.x && last.y === v.y) return;
        if (queue.length < 2) queue.push(v);
      }
      function step() {
        if (queue.length) dir = queue.shift();
        var h = { x: snake[0].x + dir.x, y: snake[0].y + dir.y };
        var dead = h.x < 0 || h.y < 0 || h.x >= N || h.y >= N;
        for (var i = 0; i < snake.length - 1 && !dead; i++) if (snake[i].x === h.x && snake[i].y === h.y) dead = true;
        if (dead) { die(); return; }
        snake.unshift(h);
        if (h.x === food.x && h.y === food.y) {
          score++; flash = 1;
          speed = Math.max(0.065, speed - 0.004);
          R.beep(520 + score * 8, 0.06, 'square', 0.04);
          if (snake.length === N * N) { die(true); return; }
          placeFood(); status();
        } else snake.pop();
      }
      function die(win) {
        alive = false;
        R.beep(140, 0.35, 'sawtooth', 0.06);
        var best = R.best('yilan', score);
        status();
        R.overlay(win ? 'Tebrikler!' : 'Çarptın!', 'Skor: <b>' + score + '</b> · En iyi: ' + best,
          [{ label: 'Tekrar Oyna', fn: reset }]);
      }
      function draw() {
        ctx.fillStyle = '#1b1714'; ctx.fillRect(0, 0, W, W);
        ctx.fillStyle = '#211c18';
        for (var y = 0; y < N; y++) for (var x = (y % 2); x < N; x += 2) ctx.fillRect(x * cs, y * cs, cs, cs);
        // yem
        ctx.fillStyle = '#ff5a4e';
        ctx.beginPath(); ctx.arc(food.x * cs + cs / 2, food.y * cs + cs / 2, cs * 0.38, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#58d68d';
        ctx.fillRect(food.x * cs + cs * 0.48, food.y * cs + cs * 0.05, cs * 0.12, cs * 0.25);
        // yılan
        for (var i = snake.length - 1; i >= 0; i--) {
          var s = snake[i], t = i / snake.length;
          ctx.fillStyle = i === 0 ? '#a9f5c4' : 'rgb(' + Math.round(60 + 40 * t) + ',' + Math.round(200 - 70 * t) + ',' + Math.round(110 - 30 * t) + ')';
          var p = i === 0 ? 1 : 2;
          ctx.fillRect(s.x * cs + p, s.y * cs + p, cs - p * 2, cs - p * 2);
        }
        // gözler
        var hd = snake[0];
        ctx.fillStyle = '#14110f';
        var cx = hd.x * cs + cs / 2 + dir.x * cs * 0.15, cy = hd.y * cs + cs / 2 + dir.y * cs * 0.15;
        var pxp = -dir.y * cs * 0.22, pyp = dir.x * cs * 0.22, e = cs * 0.15;
        ctx.fillRect(cx + pxp - e / 2, cy + pyp - e / 2, e, e);
        ctx.fillRect(cx - pxp - e / 2, cy - pyp - e / 2, e, e);
        if (flash > 0) {
          ctx.fillStyle = 'rgba(255,207,107,' + (flash * 0.15) + ')';
          ctx.fillRect(0, 0, W, W);
        }
      }

      R.swipe(stage, turn);
      R.keys(function (k) {
        if (k === 'left' || k === 'right' || k === 'up' || k === 'down') { turn(k); return true; }
        return false;
      });
      R.loop(function (dt) {
        if (alive && !R.overlayOpen()) {
          acc += dt;
          while (acc >= speed && alive) { acc -= speed; step(); }
        }
        flash = Math.max(0, flash - dt * 4);
        draw();
      });

      reset();
      alive = false;
      R.overlay('🐍 Yılan', 'Parmağını kaydırarak yılanı yönlendir. Duvara ve kendine çarpma!',
        [{ label: 'Başla', fn: function () { reset(); } }]);
    }
  });
})();
