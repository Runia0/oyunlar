// Balon Patlat — yükselen balonları patlat, dikenli olanlara ve bombalara dikkat
(function () {
  'use strict';
  var COLS = ['#ef5350', '#42a5f5', '#66bb6a', '#ffee58', '#ab47bc', '#ffa726', '#ec407a'];
  R.register({
    id: 'balon', name: 'Balon Patlat', icon: '🎈', color: '#ec407a', desc: 'Hedef renkteki balonları patlat', cat: 'aksiyon',
    start: function (stage) {
      var sz = R.size();
      var W = Math.min(sz.w - 4, 520), H = Math.min(sz.h - 12, 620);
      var cv = R.canvas(W, H), ctx = cv.ctx;
      stage.appendChild(cv.cv);
      var balloons, pops, score, lives, target, targetT, spawnT, playing, t, streak;

      function reset() { balloons = []; pops = []; score = 0; lives = 5; spawnT = 0; playing = true; t = 0; streak = 0; newTarget(); status(); }
      function newTarget() { target = R.rand(Math.min(3 + Math.floor(score / 15), COLS.length)); targetT = 8; }
      function status() { R.status('Skor ' + score + '<br>❤️ ' + lives); }
      function spawn() {
        var lvl = Math.min(score / 60, 1), k = Math.random();
        var type = k < 0.07 + lvl * 0.08 ? 'bomb' : k < 0.12 + lvl * 0.08 ? 'gold' : 'b';
        var c = type === 'b' ? (Math.random() < 0.45 ? target : R.rand(Math.min(3 + Math.floor(score / 15), COLS.length))) : 0;
        balloons.push({ x: 30 + Math.random() * (W - 60), y: H + 40, vy: -(60 + Math.random() * 40 + lvl * 90), c: c, type: type, r: 22 + Math.random() * 8, sw: Math.random() * 6 });
      }
      function pop(b, i) {
        balloons.splice(i, 1);
        for (var k = 0; k < 10; k++) pops.push({ x: b.x, y: b.y, vx: (Math.random() - 0.5) * 260, vy: (Math.random() - 0.5) * 260, t: 0.4, c: b.type === 'bomb' ? '#333' : b.type === 'gold' ? '#ffd54f' : COLS[b.c] });
        if (b.type === 'bomb') { lives -= 2; streak = 0; R.beep(90, 0.4, 'sawtooth', 0.07); }
        else if (b.type === 'gold') { score += 5; R.beep(1300, 0.15, 'triangle', 0.05); }
        else if (b.c === target) { streak++; score += 1 + Math.floor(streak / 5); R.beep(600 + Math.min(streak, 10) * 50, 0.06, 'triangle', 0.04); }
        else { lives--; streak = 0; R.beep(160, 0.15, 'square', 0.05); }
        status(); check();
      }
      function check() {
        if (lives > 0) return;
        playing = false;
        var best = R.best('balon', score);
        R.timeout(function () { R.overlay('Oyun bitti', 'Skor: <b>' + score + '</b> · En iyi: ' + best, [{ label: 'Tekrar', fn: reset }]); }, 400);
      }
      function update(dt) {
        t += dt;
        pops.forEach(function (p) { p.x += p.vx * dt; p.y += p.vy * dt; p.t -= dt; });
        pops = pops.filter(function (p) { return p.t > 0; });
        if (!playing) return;
        targetT -= dt; if (targetT <= 0) { newTarget(); R.beep(880, 0.08, 'sine', 0.04); }
        spawnT -= dt;
        if (spawnT <= 0) { spawn(); spawnT = Math.max(0.28, 0.9 - score / 150); }
        for (var i = balloons.length - 1; i >= 0; i--) {
          var b = balloons[i];
          b.y += b.vy * dt; b.x += Math.sin(t * 2 + b.sw) * 20 * dt;
          if (b.y < -40) { balloons.splice(i, 1); if (b.type === 'b' && b.c === target) { lives--; streak = 0; status(); check(); } }
        }
      }
      function draw() {
        var g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#4fc3f7'); g.addColorStop(1, '#e1f5fe');
        ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
        balloons.forEach(function (b) {
          ctx.strokeStyle = 'rgba(0,0,0,.3)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(b.x, b.y + b.r); ctx.lineTo(b.x + Math.sin(t * 3 + b.sw) * 6, b.y + b.r + 30); ctx.stroke();
          ctx.fillStyle = b.type === 'bomb' ? '#263238' : b.type === 'gold' ? '#ffd54f' : COLS[b.c];
          ctx.beginPath(); ctx.ellipse ? ctx.ellipse(b.x, b.y, b.r * 0.85, b.r, 0, 0, Math.PI * 2) : ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,.4)'; ctx.beginPath(); ctx.arc(b.x - b.r * 0.3, b.y - b.r * 0.35, b.r * 0.2, 0, Math.PI * 2); ctx.fill();
          if (b.type === 'bomb') { ctx.fillStyle = '#fff'; ctx.font = 'bold 18px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('💣', b.x, b.y + 6); ctx.textAlign = 'left'; }
          if (b.type === 'gold') { ctx.fillStyle = '#795548'; ctx.font = 'bold 16px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('★', b.x, b.y + 6); ctx.textAlign = 'left'; }
        });
        pops.forEach(function (p) { ctx.fillStyle = p.c; ctx.fillRect(p.x - 3, p.y - 3, 6, 6); });
        // hedef göstergesi
        ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(0, 0, W, 40);
        ctx.fillStyle = '#fff'; ctx.font = 'bold 16px sans-serif'; ctx.fillText('Sadece bunu patlat:', 10, 26);
        ctx.fillStyle = COLS[target]; ctx.beginPath(); ctx.arc(172, 20, 12, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fillRect(196, 16, (W - 300) * targetT / 8, 8);
        ctx.fillStyle = '#fff'; ctx.textAlign = 'right'; ctx.fillText(score + ' · ❤️' + lives, W - 10, 26); ctx.textAlign = 'left';
      }
      function tap(e) {
        e.preventDefault();
        if (!playing || R.overlayOpen()) return;
        var r = cv.cv.getBoundingClientRect(), list = e.changedTouches || [e];
        for (var k = 0; k < list.length; k++) {
          var x = list[k].clientX - r.left, y = list[k].clientY - r.top;
          for (var i = balloons.length - 1; i >= 0; i--) { var b = balloons[i]; if ((b.x - x) * (b.x - x) + (b.y - y) * (b.y - y) < (b.r + 8) * (b.r + 8)) { pop(b, i); break; } }
        }
      }
      R.on(cv.cv, 'touchstart', tap); R.on(cv.cv, 'mousedown', tap);
      R.loop(function (dt) { if (!R.overlayOpen()) update(dt); draw(); });
      reset(); playing = false;
      R.overlay('🎈 Balon Patlat', 'Üstte gösterilen renkteki balonları patlat. Yanlış renk ya da kaçırılan hedef balon can götürür. 💣 bomba 2 can, ★ altın balon +5 puan.', [{ label: 'Başla', fn: reset }]);
    }
  });
})();
