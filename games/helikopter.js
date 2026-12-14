// Mağara Helikopteri — basılı tut yüksel, bırak alçal. Daralan mağarada ilerle.
(function () {
  'use strict';
  R.register({
    id: 'helikopter', name: 'Mağara Helikopteri', icon: '🚁', color: '#7cb342', desc: 'Daralan mağarada uç', cat: 'aksiyon',
    start: function (stage) {
      var sz = R.size();
      var W = Math.min(sz.w - 4, 520), H = Math.min(sz.h - 12, 520);
      var cv = R.canvas(W, H), ctx = cv.ctx;
      stage.appendChild(cv.cv);
      var SEG = 12, heli, segs, blocks, dist, speed, holding, playing, smoke, t;

      function reset() {
        heli = { x: W * 0.25, y: H / 2, vy: 0 };
        segs = []; var top = H * 0.15, gapH = H * 0.7;
        for (var x = 0; x <= W + SEG; x += SEG) segs.push({ top: top, gap: gapH });
        blocks = []; dist = 0; speed = 160; holding = false; playing = true; smoke = []; t = 0; shift = 0;
      }
      function addSeg() {
        var last = segs[segs.length - 1];
        var gap = Math.max(H * 0.32, H * 0.7 - dist * 0.04);
        var top = last.top + (Math.random() - 0.5) * 22 + Math.sin(dist / 120) * 4;
        top = Math.max(8, Math.min(H - gap - 8, top));
        segs.push({ top: top, gap: gap });
        if (Math.random() < 0.035 + Math.min(dist / 20000, 0.04)) blocks.push({ x: W + SEG, y: top + 20 + Math.random() * (gap - 90), h: 50 + Math.random() * 30 });
      }
      var shift = 0;
      function update(dt) {
        t += dt;
        smoke.forEach(function (s) { s.x -= speed * dt; s.t -= dt; });
        smoke = smoke.filter(function (s) { return s.t > 0; });
        if (!playing) return;
        speed = Math.min(380, 160 + dist * 0.06);
        dist += speed * dt / 4;
        heli.vy += (holding ? -900 : 700) * dt;
        heli.vy = Math.max(-300, Math.min(350, heli.vy));
        heli.y += heli.vy * dt;
        shift += speed * dt;
        while (shift >= SEG) { shift -= SEG; segs.shift(); addSeg(); }
        blocks.forEach(function (b) { b.x -= speed * dt; });
        blocks = blocks.filter(function (b) { return b.x > -30; });
        if (Math.random() < 0.6) smoke.push({ x: heli.x - 16, y: heli.y + 2, t: 0.6 });
        var i = Math.floor((heli.x + shift) / SEG), sg = segs[i];
        if (heli.y - 8 < sg.top || heli.y + 8 > sg.top + sg.gap) return crash();
        for (var k = 0; k < blocks.length; k++) { var b = blocks[k]; if (heli.x + 14 > b.x && heli.x - 14 < b.x + 22 && heli.y + 7 > b.y && heli.y - 7 < b.y + b.h) return crash(); }
        R.status(Math.floor(dist) + ' m<br>En iyi ' + (R.best('helikopter') || 0));
      }
      function crash() {
        playing = false;
        R.beep(100, 0.5, 'sawtooth', 0.07);
        var best = R.best('helikopter', Math.floor(dist));
        R.timeout(function () { R.overlay('Çarptın!', '<b>' + Math.floor(dist) + ' m</b> · En iyi: ' + best, [{ label: 'Tekrar', fn: reset }]); }, 500);
      }
      function draw() {
        ctx.fillStyle = '#1b1210'; ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#558b2f';
        ctx.beginPath(); ctx.moveTo(0, 0);
        for (var i = 0; i < segs.length; i++) ctx.lineTo(i * SEG - shift, segs[i].top);
        ctx.lineTo(W + SEG, 0); ctx.fill();
        ctx.beginPath(); ctx.moveTo(0, H);
        for (i = 0; i < segs.length; i++) ctx.lineTo(i * SEG - shift, segs[i].top + segs[i].gap);
        ctx.lineTo(W + SEG, H); ctx.fill();
        ctx.fillStyle = '#8bc34a'; blocks.forEach(function (b) { ctx.fillRect(b.x, b.y, 22, b.h); });
        smoke.forEach(function (s) { ctx.fillStyle = 'rgba(200,200,200,' + s.t * 0.5 + ')'; ctx.beginPath(); ctx.arc(s.x, s.y, 4 + (0.6 - s.t) * 8, 0, Math.PI * 2); ctx.fill(); });
        var x = heli.x, y = heli.y;
        ctx.save(); ctx.translate(x, y); ctx.rotate(Math.max(-0.3, Math.min(0.3, heli.vy / 900)));
        ctx.fillStyle = '#ffb300'; ctx.beginPath(); ctx.ellipse ? ctx.ellipse(0, 0, 14, 8, 0, 0, Math.PI * 2) : ctx.arc(0, 0, 10, 0, Math.PI * 2); ctx.fill();
        ctx.fillRect(-26, -2, 14, 4);
        ctx.fillStyle = '#81d4fa'; ctx.fillRect(3, -5, 8, 6);
        ctx.fillStyle = '#333'; var bl = Math.abs(Math.sin(t * 40)) * 22; ctx.fillRect(-bl, -12, bl * 2, 2);
        ctx.fillRect(-1, -12, 2, 5);
        ctx.restore();
        ctx.fillStyle = '#fff'; ctx.font = 'bold 18px sans-serif'; ctx.fillText(Math.floor(dist) + ' m', 10, H - 12);
      }
      R.on(stage, 'touchstart', function (e) { e.preventDefault(); holding = true; });
      R.on(stage, 'touchend', function (e) { e.preventDefault(); holding = false; });
      R.on(stage, 'mousedown', function () { holding = true; });
      R.on(document, 'mouseup', function () { holding = false; });
      R.on(document, 'keydown', function (e) { if (e.keyCode === 32 || e.keyCode === 38) { holding = true; e.preventDefault(); } });
      R.on(document, 'keyup', function () { holding = false; });
      R.loop(function (dt) { if (!R.overlayOpen()) update(dt); draw(); });
      reset(); playing = false;
      R.overlay('🚁 Mağara Helikopteri', 'Basılı tut: yüksel. Bırak: alçal. Mağara giderek daralıyor!', [{ label: 'Başla', fn: reset }]);
    }
  });
})();
