// Kanat — dokun, kanat çırp, borulara çarpma
(function () {
  'use strict';

  R.register({
    id: 'kanat', name: 'Kanat', icon: '🐤', color: '#ffd54f', desc: 'Dokun ve uç',
    start: function (stage) {
      var sz = R.size();
      var W = Math.min(sz.w - 10, 420), H = Math.min(sz.h - 10, 640);
      var cv = R.canvas(W, H), ctx = cv.ctx;
      stage.appendChild(cv.cv);

      var GROUND = 50, k = H / 560; // ölçek
      var bird, pipes, score, state, spawnT, groundX, clouds;
      var GAP = Math.max(120, 150 * k), PIPE_W = 58, SPEED = 140 * Math.max(0.85, k);
      var G = 1300 * k, FLAP = -400 * k;

      function reset() {
        bird = { x: W * 0.3, y: H * 0.42, vy: 0, r: 13 };
        pipes = []; score = 0; spawnT = 0; groundX = 0; state = 'ready';
        clouds = [];
        for (var i = 0; i < 4; i++) clouds.push({ x: Math.random() * W, y: 20 + Math.random() * H * 0.4, s: 0.6 + Math.random() * 0.8 });
        status();
      }
      function status() { R.status('Skor ' + score + '<br>En iyi ' + (R.best('kanat') || 0)); }
      function flap() {
        if (R.overlayOpen()) return;
        if (state === 'dead') return;
        if (state === 'ready') state = 'play';
        bird.vy = FLAP;
        R.beep(700, 0.05, 'triangle', 0.03);
      }
      function addPipe() {
        var min = 60, max = H - GROUND - GAP - 60;
        pipes.push({ x: W + 10, top: min + Math.random() * (max - min), passed: false });
      }
      function die() {
        if (state === 'dead') return;
        state = 'dead';
        R.beep(130, 0.35, 'sawtooth', 0.07);
        var best = R.best('kanat', score);
        status();
        R.timeout(function () {
          R.overlay('Çarptın!', 'Skor: <b>' + score + '</b> · En iyi: ' + best, [{ label: 'Tekrar', fn: reset }]);
        }, 500);
      }
      function update(dt) {
        if (state !== 'dead') groundX = (groundX - SPEED * dt) % 24;
        clouds.forEach(function (c) { c.x -= SPEED * 0.2 * c.s * dt; if (c.x < -60) { c.x = W + 30; c.y = 20 + Math.random() * H * 0.4; } });
        if (state === 'ready') { bird.y = H * 0.42 + Math.sin(Date.now() / 250) * 6; return; }
        bird.vy += G * dt;
        bird.y += bird.vy * dt;
        if (bird.y + bird.r > H - GROUND) { bird.y = H - GROUND - bird.r; die(); }
        if (bird.y - bird.r < 0) { bird.y = bird.r; bird.vy = 0; }
        if (state !== 'play') return;
        spawnT -= dt;
        if (spawnT <= 0) { addPipe(); spawnT = 1.55; }
        for (var i = pipes.length - 1; i >= 0; i--) {
          var p = pipes[i];
          p.x -= SPEED * dt;
          if (p.x < -PIPE_W) { pipes.splice(i, 1); continue; }
          if (!p.passed && p.x + PIPE_W < bird.x) { p.passed = true; score++; status(); R.beep(980, 0.06, 'square', 0.03); }
          var r = bird.r - 3;
          if (bird.x + r > p.x && bird.x - r < p.x + PIPE_W && (bird.y - r < p.top || bird.y + r > p.top + GAP)) die();
        }
      }
      function draw() {
        var sky = ctx.createLinearGradient(0, 0, 0, H);
        sky.addColorStop(0, '#2b6cb0'); sky.addColorStop(1, '#90cdf4');
        ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = 'rgba(255,255,255,.75)';
        clouds.forEach(function (c) {
          ctx.beginPath();
          ctx.arc(c.x, c.y, 16 * c.s, 0, Math.PI * 2);
          ctx.arc(c.x + 18 * c.s, c.y - 6 * c.s, 20 * c.s, 0, Math.PI * 2);
          ctx.arc(c.x + 38 * c.s, c.y, 15 * c.s, 0, Math.PI * 2);
          ctx.fill();
        });
        pipes.forEach(function (p) {
          ctx.fillStyle = '#4caf50';
          ctx.fillRect(p.x, 0, PIPE_W, p.top);
          ctx.fillRect(p.x, p.top + GAP, PIPE_W, H - GROUND - p.top - GAP);
          ctx.fillStyle = '#388e3c';
          ctx.fillRect(p.x - 4, p.top - 22, PIPE_W + 8, 22);
          ctx.fillRect(p.x - 4, p.top + GAP, PIPE_W + 8, 22);
          ctx.fillStyle = 'rgba(255,255,255,.18)';
          ctx.fillRect(p.x + 6, 0, 8, p.top - 22);
          ctx.fillRect(p.x + 6, p.top + GAP + 22, 8, H - GROUND - p.top - GAP - 22);
        });
        // zemin
        ctx.fillStyle = '#d7b46a'; ctx.fillRect(0, H - GROUND, W, GROUND);
        ctx.fillStyle = '#7cb342'; ctx.fillRect(0, H - GROUND, W, 10);
        ctx.fillStyle = '#c49a50';
        for (var x = groundX; x < W; x += 24) ctx.fillRect(x, H - GROUND + 18, 12, 6);
        // kuş
        ctx.save();
        ctx.translate(bird.x, bird.y);
        ctx.rotate(Math.max(-0.5, Math.min(1.2, bird.vy / 600)));
        ctx.fillStyle = '#ffd54f';
        ctx.beginPath(); ctx.arc(0, 0, bird.r, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffb300';
        var wing = Math.sin(Date.now() / 70) * 4;
        ctx.beginPath(); ctx.ellipse ? ctx.ellipse(-4, 2 + wing * 0.5, 7, 4, 0, 0, Math.PI * 2) : ctx.arc(-4, 2, 6, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(5, -4, 4.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(6.5, -4, 2, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ff7043'; ctx.beginPath(); ctx.moveTo(10, 0); ctx.lineTo(19, 3); ctx.lineTo(10, 6); ctx.fill();
        ctx.restore();
        // skor
        ctx.fillStyle = '#fff'; ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 4;
        ctx.font = 'bold 40px sans-serif'; ctx.textAlign = 'center';
        if (state !== 'ready') { ctx.strokeText(String(score), W / 2, 60); ctx.fillText(String(score), W / 2, 60); }
        else {
          ctx.font = 'bold 20px sans-serif';
          ctx.strokeText('Başlamak için dokun', W / 2, H * 0.25);
          ctx.fillText('Başlamak için dokun', W / 2, H * 0.25);
        }
        ctx.textAlign = 'left';
      }

      R.on(stage, 'touchstart', function (e) { e.preventDefault(); flap(); });
      R.on(stage, 'mousedown', function () { flap(); });
      R.keys(function (k2) { if (k2 === 'space' || k2 === 'up') { flap(); return true; } return false; });
      R.loop(function (dt) { if (!R.overlayOpen()) update(dt); draw(); });
      reset();
    }
  });
})();
