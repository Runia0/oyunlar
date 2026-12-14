// Trafik Avcısı — otoyolda şerit değiştir, arabalara çarpmadan hızlan, nitro topla
(function () {
  'use strict';
  R.register({
    id: 'trafik', name: 'Trafik Avcısı', icon: '🏎️', color: '#e53935', desc: 'Otoyolda makas at', cat: 'aksiyon',
    start: function (stage) {
      var sz = R.size();
      var W = Math.min(sz.w - 6, 400), H = Math.min(sz.h - 12, 640);
      var cv = R.canvas(W, H), ctx = cv.ctx;
      stage.appendChild(cv.cv);
      var LANES = 4, LW = (W - 40) / LANES;
      var car, cars, coins, speed, dist, scoreC, playing, roadOff, nitro, close, spawnT, shake;
      var COLORS = ['#42a5f5', '#ab47bc', '#ffa726', '#26a69a', '#ec407a', '#8d6e63', '#bdbdbd'];

      function laneX(l) { return 20 + LW * (l + 0.5); }
      function reset() {
        car = { lane: 1, x: laneX(1) }; cars = []; coins = []; speed = 300; dist = 0; scoreC = 0; playing = true; roadOff = 0; nitro = 0; close = 0; spawnT = 0; shake = 0;
        status();
      }
      function status() { R.status(Math.floor(dist) + ' m<br>🪙 ' + scoreC + ' · ✂️' + close); }
      function move(d) { if (!playing || R.overlayOpen()) return; car.lane = Math.max(0, Math.min(LANES - 1, car.lane + d)); R.beep(500, 0.03, 'square', 0.02); }
      function update(dt) {
        shake = Math.max(0, shake - dt);
        if (!playing) return;
        var sp = speed * (nitro > 0 ? 1.8 : 1);
        nitro = Math.max(0, nitro - dt);
        speed = Math.min(900, speed + 8 * dt);
        dist += sp * dt / 20;
        roadOff = (roadOff + sp * dt) % 60;
        car.x += (laneX(car.lane) - car.x) * Math.min(1, dt * 14);
        spawnT -= dt;
        if (spawnT <= 0) {
          var free = [0, 1, 2, 3];
          var n = Math.random() < 0.35 + Math.min(dist / 6000, 0.35) ? 2 : 1;
          for (var k = 0; k < n; k++) {
            var l = free.splice(R.rand(free.length), 1)[0];
            cars.push({ lane: l, y: -80, v: 120 + Math.random() * 100, c: COLORS[R.rand(COLORS.length)], truck: Math.random() < 0.2, passed: false });
          }
          if (Math.random() < 0.5) coins.push({ lane: free[R.rand(free.length)], y: -40, nitro: Math.random() < 0.15 });
          spawnT = Math.max(0.35, 1.1 - dist / 5000) * 300 / speed + Math.random() * 0.3;
        }
        var cy = H - 90;
        for (var i = cars.length - 1; i >= 0; i--) {
          var c = cars[i], len = c.truck ? 110 : 66;
          c.y += (sp - c.v) * dt;
          var cx = laneX(c.lane);
          if (Math.abs(cx - car.x) < LW * 0.6 && c.y + len > cy + 4 && c.y < cy + 60) {
            if (nitro > 0) { cars.splice(i, 1); R.beep(200, 0.15, 'sawtooth', 0.05); shake = 0.2; continue; }
            crash(); return;
          }
          if (!c.passed && c.y > cy + 60) {
            c.passed = true;
            if (Math.abs(cx - car.x) < LW * 1.2) { close++; scoreC += 2; R.beep(1100, 0.04, 'triangle', 0.03); }
          }
          if (c.y > H + 120) cars.splice(i, 1);
        }
        for (i = coins.length - 1; i >= 0; i--) {
          var co = coins[i]; co.y += sp * dt;
          if (Math.abs(laneX(co.lane) - car.x) < LW * 0.6 && co.y > cy && co.y < cy + 60) {
            coins.splice(i, 1);
            if (co.nitro) { nitro = 3; R.beep(300, 0.3, 'sawtooth', 0.05); } else { scoreC++; R.beep(1300, 0.04, 'square', 0.02); }
          } else if (co.y > H + 20) coins.splice(i, 1);
        }
        status();
      }
      function crash() {
        playing = false; shake = 0.5;
        R.beep(90, 0.6, 'sawtooth', 0.08);
        var total = Math.floor(dist) + scoreC * 10 + close * 5;
        var best = R.best('trafik', total);
        R.timeout(function () { R.overlay('Kaza! 💥', Math.floor(dist) + ' m · 🪙 ' + scoreC + ' · Makas ' + close + '<br>Puan: <b>' + total + '</b> · En iyi: ' + best, [{ label: 'Tekrar', fn: reset }]); }, 700);
      }
      function drawCar(x, y, c, len, me) {
        var w = LW * 0.62;
        ctx.fillStyle = c; ctx.fillRect(x - w / 2, y, w, len);
        ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fillRect(x - w / 2 + 4, y + (me ? 14 : len - 26), w - 8, 12);
        ctx.fillStyle = 'rgba(255,255,255,.2)'; ctx.fillRect(x - w / 2 + 4, y + len * 0.35, w - 8, len * 0.3);
        if (me) { ctx.fillStyle = '#ffeb3b'; ctx.fillRect(x - w / 2 + 3, y, 6, 4); ctx.fillRect(x + w / 2 - 9, y, 6, 4); }
        else { ctx.fillStyle = '#ff1744'; ctx.fillRect(x - w / 2 + 3, y + len - 4, 6, 4); ctx.fillRect(x + w / 2 - 9, y + len - 4, 6, 4); }
      }
      function draw() {
        ctx.save();
        if (shake > 0) ctx.translate((Math.random() - 0.5) * 12 * shake, (Math.random() - 0.5) * 12 * shake);
        ctx.fillStyle = '#2e7d32'; ctx.fillRect(-10, -10, W + 20, H + 20);
        ctx.fillStyle = '#37474f'; ctx.fillRect(16, -10, W - 32, H + 20);
        ctx.fillStyle = '#eceff1';
        for (var l = 1; l < LANES; l++) for (var y = -60 + roadOff; y < H; y += 60) ctx.fillRect(20 + LW * l - 2, y, 4, 30);
        ctx.fillRect(16, -10, 4, H + 20); ctx.fillRect(W - 20, -10, 4, H + 20);
        coins.forEach(function (c) {
          ctx.fillStyle = c.nitro ? '#00e5ff' : '#ffd54f';
          ctx.beginPath(); ctx.arc(laneX(c.lane), c.y + 20, 10, 0, Math.PI * 2); ctx.fill();
          if (c.nitro) { ctx.fillStyle = '#003'; ctx.font = 'bold 10px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('N', laneX(c.lane), c.y + 24); ctx.textAlign = 'left'; }
        });
        cars.forEach(function (c) { drawCar(laneX(c.lane), c.y, c.c, c.truck ? 110 : 66, false); });
        if (nitro > 0) { ctx.fillStyle = 'rgba(0,229,255,.5)'; for (var k = 0; k < 4; k++) ctx.fillRect(car.x - 8 + Math.random() * 16, H - 30 + Math.random() * 20, 3, 14); }
        drawCar(car.x, H - 90, '#e53935', 60, true);
        ctx.fillStyle = '#fff'; ctx.font = 'bold 18px sans-serif'; ctx.fillText(Math.round(speed * (nitro > 0 ? 1.8 : 1) / 3) + ' km/s', 26, 26);
        ctx.restore();
      }
      R.swipe(stage, function (d) { if (d === 'left') move(-1); else if (d === 'right') move(1); }, function (touch) {
        var r = cv.cv.getBoundingClientRect(); move(touch.clientX - r.left < W / 2 ? -1 : 1);
      });
      R.on(cv.cv, 'mousedown', function (e) { var r = cv.cv.getBoundingClientRect(); move(e.clientX - r.left < W / 2 ? -1 : 1); });
      R.keys(function (k) { if (k === 'left') move(-1); else if (k === 'right') move(1); else return false; return true; });
      R.loop(function (dt) { if (!R.overlayOpen()) update(dt); draw(); });
      reset(); playing = false;
      R.overlay('🏎️ Trafik Avcısı', 'Ekranın soluna/sağına dokun ya da kaydır: şerit değiştir. Arabaların yanından kıl payı geçmek (makas) ekstra puan verir. Mavi <b>N</b> = nitro, çarptığını uçurur!', [{ label: 'Başla', fn: reset }]);
    }
  });
})();
