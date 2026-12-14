// Spor paketi: Basket Atışı, Penaltı, Hava Hokeyi, Bowling, Dart
(function () {
  'use strict';
  function rel(cv, t) { var r = cv.getBoundingClientRect(); return { x: t.clientX - r.left, y: t.clientY - r.top }; }
  // Sürükle-bırak (fırlatma) yardımcı: onStart(p), onMove(p), onEnd(p, vx, vy)
  function drag(el, onStart, onMove, onEnd) {
    var hist = [], down = false;
    function pt(e) { var t = e.touches ? (e.touches[0] || e.changedTouches[0]) : e; return rel(el, t); }
    function now() { return Date.now ? Date.now() : +new Date(); }
    function s(e) { e.preventDefault(); down = true; var p = pt(e); hist = [{ p: p, t: now() }]; onStart(p); }
    function m(e) { if (!down) return; e.preventDefault(); var p = pt(e); hist.push({ p: p, t: now() }); if (hist.length > 6) hist.shift(); if (onMove) onMove(p); }
    function u(e) {
      if (!down) return; down = false; var p = pt(e), a = hist[0], vx = 0, vy = 0, dt;
      if (a) { dt = Math.max(16, now() - a.t) / 1000; vx = (p.x - a.p.x) / dt; vy = (p.y - a.p.y) / dt; }
      onEnd(p, vx, vy);
    }
    R.on(el, 'touchstart', s); R.on(el, 'touchmove', m); R.on(el, 'touchend', u);
    R.on(el, 'mousedown', s); R.on(el, 'mousemove', m); R.on(el, 'mouseup', u);
  }

  // ---------------- Basket Atışı ----------------
  R.register({
    id: 'basket', name: 'Basket Atışı', icon: '🏀', color: '#ff7043', desc: 'Topu potaya fırlat', cat: 'aksiyon',
    start: function (stage) {
      var sz = R.size(), W = Math.min(sz.w - 6, 460), H = Math.min(sz.h - 10, 600);
      var cv = R.canvas(W, H), ctx = cv.ctx; stage.appendChild(cv.cv);
      var ball, hoop, score, streak, timeLeft, aiming, playing, msg, msgT, swish;
      var G = 1300, BR = 15;
      function newBall() { ball = { x: W / 2, y: H - 70, vx: 0, vy: 0, fly: false, scored: false, hitRim: false }; }
      function newHoop() {
        var lvl = Math.min(score / 2, 10);
        hoop = { x: W * 0.3 + Math.random() * W * 0.4, y: H * 0.28 + Math.random() * H * 0.12, w: 54, move: score >= 6 ? (40 + lvl * 8) * (Math.random() < 0.5 ? -1 : 1) : 0 };
      }
      function reset() { score = 0; streak = 0; timeLeft = 45; playing = true; msg = ''; newBall(); newHoop(); status(); }
      function status() { R.status('Sayı ' + score + '<br>⏱ ' + Math.ceil(timeLeft) + (streak > 1 ? ' · 🔥' + streak : '')); }
      function rimPts() { return [{ x: hoop.x - hoop.w / 2, y: hoop.y }, { x: hoop.x + hoop.w / 2, y: hoop.y }]; }
      function update(dt) {
        if (!playing) return;
        timeLeft -= dt; if (timeLeft <= 0) { timeLeft = 0; return over(); }
        msgT -= dt;
        if (hoop.move) { hoop.x += hoop.move * dt; if (hoop.x < 50 || hoop.x > W - 50) hoop.move = -hoop.move; }
        if (!ball.fly) return;
        var steps = 3;
        for (var s = 0; s < steps; s++) {
          var d = dt / steps, py = ball.y;
          ball.vy += G * d; ball.x += ball.vx * d; ball.y += ball.vy * d;
          // çember uçları ile çarpışma
          rimPts().forEach(function (r) {
            var dx = ball.x - r.x, dy = ball.y - r.y, l = Math.sqrt(dx * dx + dy * dy);
            if (l < BR + 3 && l > 0) {
              var nx = dx / l, ny = dy / l, dot = ball.vx * nx + ball.vy * ny;
              if (dot < 0) { ball.vx -= 1.6 * dot * nx; ball.vy -= 1.6 * dot * ny; ball.hitRim = true; R.beep(200, 0.04, 'square', 0.02); }
              ball.x = r.x + nx * (BR + 3); ball.y = r.y + ny * (BR + 3);
            }
          });
          // pano
          if (ball.x > hoop.x + hoop.w / 2 + 4 && ball.x < hoop.x + hoop.w / 2 + 14 && ball.y > hoop.y - 70 && ball.y < hoop.y + 6 && ball.vx > 0) { ball.vx = -ball.vx * 0.6; }
          if (!ball.scored && py < hoop.y && ball.y >= hoop.y && ball.vy > 0 && Math.abs(ball.x - hoop.x) < hoop.w / 2 - 4) {
            ball.scored = true; streak++; var pts = ball.hitRim ? 2 : 3; score += pts + (streak >= 3 ? 1 : 0);
            swish = 0.5; msg = ball.hitRim ? 'Sayı!' : 'Swish! +3'; msgT = 1; timeLeft += ball.hitRim ? 1 : 2;
            R.beep(ball.hitRim ? 660 : 990, 0.12, 'triangle', 0.05); status();
          }
        }
        if (ball.y > H + 40 || ball.x < -40 || ball.x > W + 40) {
          if (!ball.scored) { streak = 0; msg = 'Kaçtı'; msgT = 0.8; } else newHoop();
          newBall(); status();
        }
        swish = Math.max(0, (swish || 0) - dt);
      }
      function over() {
        playing = false;
        var best = R.best('basket', score);
        R.overlay('Süre bitti', '<b>' + score + '</b> sayı<br>En iyi: ' + best, [{ label: 'Tekrar', fn: reset }]);
      }
      function draw() {
        var g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#1a2338'); g.addColorStop(1, '#3e2723');
        ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#6d4c41'; ctx.fillRect(0, H - 40, W, 40);
        // pano
        ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.fillRect(hoop.x + hoop.w / 2 + 4, hoop.y - 70, 8, 80);
        ctx.strokeStyle = '#90a4ae'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(hoop.x + hoop.w / 2 + 12, hoop.y - 30); ctx.lineTo(W + 10, hoop.y - 30); ctx.stroke();
        // file
        ctx.strokeStyle = swish ? '#fff' : 'rgba(255,255,255,.55)'; ctx.lineWidth = 1.2;
        for (var i = 0; i <= 6; i++) { var x0 = hoop.x - hoop.w / 2 + i * hoop.w / 6, x1 = hoop.x - hoop.w / 3 + i * hoop.w / 9; ctx.beginPath(); ctx.moveTo(x0, hoop.y); ctx.lineTo(x1, hoop.y + 40); ctx.stroke(); }
        // top
        if (ball.fly && ball.y < hoop.y) drawBall();
        ctx.strokeStyle = '#ff5722'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(hoop.x - hoop.w / 2, hoop.y); ctx.lineTo(hoop.x + hoop.w / 2, hoop.y); ctx.stroke();
        if (!ball.fly || ball.y >= hoop.y) drawBall();
        if (aiming) {
          ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.setLineDash && ctx.setLineDash([4, 6]);
          ctx.beginPath(); ctx.moveTo(ball.x, ball.y); ctx.lineTo(ball.x - (aiming.x - ball.x), ball.y - (aiming.y - ball.y)); ctx.stroke();
          ctx.setLineDash && ctx.setLineDash([]);
        }
        if (msgT > 0) { ctx.globalAlpha = Math.min(1, msgT * 2); ctx.fillStyle = '#ffeb3b'; ctx.font = 'bold 26px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(msg, W / 2, H * 0.6); ctx.globalAlpha = 1; }
      }
      function drawBall() {
        ctx.fillStyle = '#ff7043'; ctx.beginPath(); ctx.arc(ball.x, ball.y, BR, 0, 7); ctx.fill();
        ctx.strokeStyle = '#3e2723'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(ball.x - BR, ball.y); ctx.lineTo(ball.x + BR, ball.y); ctx.moveTo(ball.x, ball.y - BR); ctx.lineTo(ball.x, ball.y + BR); ctx.stroke();
      }
      drag(cv.cv, function (p) { if (!ball.fly && playing) aiming = p; }, function (p) { if (aiming) aiming = p; }, function (p, vx, vy) {
        if (!aiming || ball.fly) return; aiming = null;
        if (vy > -200) return; // yukarı fırlatma gerekli
        var k = 1.15; ball.vx = Math.max(-700, Math.min(700, vx * 0.55 * k)); ball.vy = Math.max(-1250, vy * k * 0.8); ball.fly = true;
        R.beep(300, 0.05, 'triangle', 0.03);
      });
      R.loop(function (dt) { if (!R.overlayOpen()) update(dt); draw(); });
      reset(); playing = false;
      R.overlay('🏀 Basket Atışı', 'Topa dokunup yukarı doğru hızla kaydır ve bırak. Çembere değmeden giren atış 3 sayı ve +2 saniye. Pota zamanla hareket etmeye başlar.', [{ label: 'Başla', fn: reset }]);
    }
  });

  // ---------------- Penaltı ----------------
  R.register({
    id: 'penalti', name: 'Penaltı', icon: '⚽', color: '#43a047', desc: 'Kaleciyi geç, kurtar', cat: 'aksiyon',
    start: function (stage) {
      var sz = R.size(), W = Math.min(sz.w - 6, 460), H = Math.min(sz.h - 10, 560);
      var cv = R.canvas(W, H), ctx = cv.ctx; stage.appendChild(cv.cv);
      var goal = { x: W * 0.12, y: H * 0.18, w: W * 0.76, h: H * 0.22 };
      var ball, keeper, phase, round, me, ai, hist, msg, playing, shotTarget, aim;
      function reset() { round = 0; me = 0; ai = 0; hist = []; playing = true; next(); }
      function next() {
        round++;
        phase = round % 2 === 1 ? 'shoot' : 'save';
        ball = { x: W / 2, y: H * 0.82, s: 1, t: 0, fly: false };
        keeper = { x: goal.x + goal.w / 2, y: goal.y + goal.h - 30, tx: goal.x + goal.w / 2, ty: goal.y + goal.h - 30, dive: 0 };
        msg = phase === 'shoot' ? 'Şut çek: kaleye doğru kaydır' : 'Kurtar: topun gideceği yere dokun!';
        status();
        if (phase === 'save') R.timeout(aiShoot, 1100 + Math.random() * 800);
      }
      function status() { R.status('Sen ' + me + ' – ' + ai + ' Rakip<br>' + hist.join(' ')); }
      function aiShoot() {
        if (!playing || phase !== 'save' || R.overlayOpen()) return;
        shotTarget = { x: goal.x + 20 + Math.random() * (goal.w - 40), y: goal.y + 14 + Math.random() * (goal.h - 24) };
        ball.fly = true; ball.t = 0; ball.dur = 0.55 + Math.random() * 0.2; ball.sx = ball.x; ball.sy = ball.y; ball.curve = (Math.random() - 0.5) * 60;
        R.beep(150, 0.08, 'square', 0.04);
      }
      function shoot(vx, vy, p) {
        if (phase !== 'shoot' || ball.fly) return;
        if (vy > -150) return;
        // hedef: hız yönünden kalede bir nokta
        var tt = (ball.y - (goal.y + goal.h * 0.5)) / Math.max(1, -vy);
        var tx = ball.x + vx * tt, power = Math.min(1, -vy / 1800);
        var ty = goal.y + goal.h - power * goal.h * 1.25;
        shotTarget = { x: tx, y: ty };
        ball.fly = true; ball.t = 0; ball.dur = 0.65 - power * 0.25; ball.sx = ball.x; ball.sy = ball.y; ball.curve = 0;
        // kaleci tahmin: bazen doğru tarafa atlar
        var guess = Math.random() < 0.45 + round * 0.02 ? tx : goal.x + Math.random() * goal.w;
        keeper.tx = Math.max(goal.x + 10, Math.min(goal.x + goal.w - 10, guess)); keeper.ty = Math.max(goal.y + 10, Math.min(goal.y + goal.h - 30, ty)); keeper.dive = 1;
        R.beep(150, 0.08, 'square', 0.04);
      }
      function resolve() {
        var inGoal = shotTarget.x > goal.x + 6 && shotTarget.x < goal.x + goal.w - 6 && shotTarget.y > goal.y + 6 && shotTarget.y < goal.y + goal.h;
        var kd = Math.abs(keeper.x - shotTarget.x) < 34 && Math.abs(keeper.y + 15 - shotTarget.y) < 40;
        var goalScored = inGoal && !kd;
        if (phase === 'shoot') { if (goalScored) me++; hist.push(goalScored ? '✅' : '❌'); msg = !inGoal ? 'Dışarı!' : kd ? 'Kaleci kurtardı!' : 'GOL!'; }
        else { if (goalScored) ai++; hist.push(goalScored ? '🔴' : '🧤'); msg = goalScored ? 'Gol yedin' : 'KURTARDIN!'; }
        R.beep(goalScored ? (phase === 'shoot' ? 880 : 140) : (phase === 'shoot' ? 140 : 880), 0.25, 'triangle', 0.05);
        status();
        var shotsEach = Math.ceil(round / 2), done = false;
        if (round >= 10 && round % 2 === 0 && me !== ai) done = true;
        if (round < 10 && round % 2 === 0) { var rem = 5 - round / 2; if (me > ai + rem || ai > me + rem) done = true; }
        R.timeout(function () {
          if (done) { playing = false; var won = me > ai; if (won) R.store.set('penalti.w', R.store.get('penalti.w', 0) + 1); R.overlay(won ? '🏆 Kazandın!' : 'Kaybettin', me + ' – ' + ai + '<br>Toplam galibiyet: ' + R.store.get('penalti.w', 0), [{ label: 'Tekrar', fn: reset }]); }
          else next();
        }, 1300);
        void shotsEach;
      }
      function update(dt) {
        if (!playing) return;
        keeper.x += (keeper.tx - keeper.x) * Math.min(1, dt * (keeper.dive ? 9 : 4));
        keeper.y += (keeper.ty - keeper.y) * Math.min(1, dt * (keeper.dive ? 9 : 4));
        if (!ball.fly && phase === 'shoot') keeper.tx = goal.x + goal.w / 2 + Math.sin(Date.now() / 300) * 20;
        if (ball.fly) {
          ball.t += dt / ball.dur;
          var k = Math.min(1, ball.t);
          ball.x = ball.sx + (shotTarget.x - ball.sx) * k + Math.sin(k * Math.PI) * ball.curve;
          ball.y = ball.sy + (shotTarget.y - ball.sy) * k;
          ball.s = 1 - k * 0.55;
          if (ball.t >= 1 && !ball.done) { ball.done = true; ball.fly = false; resolve(); }
        }
      }
      function draw() {
        ctx.fillStyle = '#2e7d32'; ctx.fillRect(0, 0, W, H);
        for (var i = 0; i < 8; i++) { ctx.fillStyle = i % 2 ? '#2e7d32' : '#388e3c'; ctx.fillRect(0, goal.y + goal.h + i * (H - goal.y - goal.h) / 8, W, (H - goal.y - goal.h) / 8); }
        ctx.fillStyle = '#1b5e20'; ctx.fillRect(0, 0, W, goal.y + goal.h);
        ctx.strokeStyle = 'rgba(255,255,255,.2)'; ctx.lineWidth = 1;
        for (var x = goal.x; x <= goal.x + goal.w; x += 12) { ctx.beginPath(); ctx.moveTo(x, goal.y); ctx.lineTo(x, goal.y + goal.h); ctx.stroke(); }
        for (var y = goal.y; y <= goal.y + goal.h; y += 12) { ctx.beginPath(); ctx.moveTo(goal.x, y); ctx.lineTo(goal.x + goal.w, y); ctx.stroke(); }
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(goal.x, goal.y + goal.h); ctx.lineTo(goal.x, goal.y); ctx.lineTo(goal.x + goal.w, goal.y); ctx.lineTo(goal.x + goal.w, goal.y + goal.h); ctx.stroke();
        ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, goal.y + goal.h); ctx.lineTo(W, goal.y + goal.h); ctx.stroke();
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(W / 2, H * 0.82, 3, 0, 7); ctx.fill();
        // kaleci
        var kx = keeper.x, ky = keeper.y, tilt = (keeper.tx - (goal.x + goal.w / 2)) / goal.w;
        ctx.save(); ctx.translate(kx, ky); ctx.rotate(keeper.dive ? tilt * 1.4 : 0);
        ctx.fillStyle = phase === 'save' ? '#ffeb3b' : '#e53935'; ctx.fillRect(-11, -10, 22, 30);
        ctx.fillStyle = '#ffcc80'; ctx.beginPath(); ctx.arc(0, -17, 8, 0, 7); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.fillRect(-26, -12, 15, 7); ctx.fillRect(11, -12, 15, 7);
        ctx.fillStyle = '#212121'; ctx.fillRect(-10, 20, 8, 16); ctx.fillRect(2, 20, 8, 16);
        ctx.restore();
        // top
        var r = 13 * ball.s;
        ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.arc(ball.x + 4, ball.y + r * 0.8, r * 0.8, 0, 7); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ball.x, ball.y, r, 0, 7); ctx.fill();
        ctx.fillStyle = '#212121'; ctx.beginPath(); ctx.arc(ball.x, ball.y, r * 0.35, 0, 7); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.font = 'bold 15px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(msg, W / 2, H - 14);
        if (aim && phase === 'shoot' && !ball.fly) { ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(ball.x, ball.y); ctx.lineTo(aim.x, aim.y); ctx.stroke(); }
      }
      drag(cv.cv, function (p) {
        if (!playing) return;
        if (phase === 'save' && !keeper.dive) {
          keeper.tx = Math.max(goal.x + 10, Math.min(goal.x + goal.w - 10, p.x)); keeper.ty = Math.max(goal.y + 10, Math.min(goal.y + goal.h - 30, p.y)); keeper.dive = 1; R.beep(300, 0.04, 'triangle', 0.03);
        } else aim = p;
      }, function (p) { if (aim) aim = p; }, function (p, vx, vy) { aim = null; shoot(vx, vy, p); });
      R.loop(function (dt) { if (!R.overlayOpen()) update(dt); draw(); });
      reset(); playing = false;
      R.overlay('⚽ Penaltı', 'Sırayla 5\'er penaltı. Şut sırasında topu kaleye doğru kaydır: yön ve hız önemli (sert şut yükseğe gider). Kaleci sırasında rakip vurmadan topun gideceği yere dokun ve atla! Berabere biterse seri penaltılar.', [{ label: 'Başla', fn: reset }]);
    }
  });

  // ---------------- Hava Hokeyi ----------------
  R.register({
    id: 'hokey', name: 'Hava Hokeyi', icon: '🏒', color: '#29b6f6', desc: 'Bilgisayara karşı 7 gol', cat: 'aksiyon',
    start: function (stage) {
      var sz = R.size(), W = Math.min(sz.w - 6, 420), H = Math.min(sz.h - 10, 640);
      var cv = R.canvas(W, H), ctx = cv.ctx; stage.appendChild(cv.cv);
      var GW = W * 0.36, PR = Math.round(W * 0.085), KR = Math.round(W * 0.055);
      var me, ai, puck, sc, playing, level = 1, target, pause;
      function serve(toMe) { puck = { x: W / 2, y: toMe ? H * 0.6 : H * 0.4, vx: 0, vy: 0 }; pause = 0.6; }
      function reset() { me = { x: W / 2, y: H - 60, px: W / 2, py: H - 60 }; ai = { x: W / 2, y: 60, px: W / 2, py: 60 }; sc = [0, 0]; playing = true; target = null; serve(true); status(); }
      function status() { R.status('Sen ' + sc[0] + ' – ' + sc[1] + ' CPU<br>Seviye ' + level); }
      function hit(p, prevx, prevy, dt) {
        var dx = puck.x - p.x, dy = puck.y - p.y, d = Math.sqrt(dx * dx + dy * dy), m = PR + KR;
        if (d < m && d > 0) {
          var nx = dx / d, ny = dy / d;
          puck.x = p.x + nx * m; puck.y = p.y + ny * m;
          var pvx = (p.x - prevx) / Math.max(dt, 0.001), pvy = (p.y - prevy) / Math.max(dt, 0.001);
          var rvx = puck.vx - pvx, rvy = puck.vy - pvy, dot = rvx * nx + rvy * ny;
          if (dot < 0) { puck.vx -= 1.9 * dot * nx; puck.vy -= 1.9 * dot * ny; R.beep(500, 0.03, 'square', 0.03); }
        }
      }
      function update(dt) {
        if (!playing) return;
        me.px = me.x; me.py = me.y; ai.px = ai.x; ai.py = ai.y;
        if (target) { me.x += (target.x - me.x) * Math.min(1, dt * 25); me.y += (target.y - me.y) * Math.min(1, dt * 25); }
        me.x = Math.max(PR, Math.min(W - PR, me.x)); me.y = Math.max(H / 2 + PR, Math.min(H - PR, me.y));
        // yapay zekâ
        var spd = 220 + level * 70, tx, ty;
        if (puck.y < H / 2 && puck.vy < 120) { tx = puck.x; ty = puck.y - (puck.y < ai.y ? -PR : PR * 0.3); if (puck.y < ai.y) ty = puck.y - PR * 2; }
        else { tx = W / 2 + (puck.x - W / 2) * 0.4; ty = 70; }
        var ddx = tx - ai.x, ddy = ty - ai.y, dl = Math.sqrt(ddx * ddx + ddy * ddy);
        if (dl > 1) { var mv = Math.min(dl, spd * dt); ai.x += ddx / dl * mv; ai.y += ddy / dl * mv; }
        ai.x = Math.max(PR, Math.min(W - PR, ai.x)); ai.y = Math.max(PR, Math.min(H / 2 - PR, ai.y));
        if (pause > 0) { pause -= dt; return; }
        var n = 4;
        for (var i = 0; i < n; i++) {
          var d = dt / n;
          puck.x += puck.vx * d; puck.y += puck.vy * d;
          if (puck.x < KR) { puck.x = KR; puck.vx = Math.abs(puck.vx) * 0.9; R.beep(300, 0.02, 'square', 0.02); }
          if (puck.x > W - KR) { puck.x = W - KR; puck.vx = -Math.abs(puck.vx) * 0.9; R.beep(300, 0.02, 'square', 0.02); }
          var inGoalX = Math.abs(puck.x - W / 2) < GW / 2;
          if (puck.y < KR && !inGoalX) { puck.y = KR; puck.vy = Math.abs(puck.vy) * 0.9; }
          if (puck.y > H - KR && !inGoalX) { puck.y = H - KR; puck.vy = -Math.abs(puck.vy) * 0.9; }
          hit(me, me.px, me.py, dt); hit(ai, ai.px, ai.py, dt);
          if (puck.y < -KR) return goal(0);
          if (puck.y > H + KR) return goal(1);
        }
        puck.vx *= Math.pow(0.7, dt); puck.vy *= Math.pow(0.7, dt);
        var sp = Math.sqrt(puck.vx * puck.vx + puck.vy * puck.vy), MX = 1500;
        if (sp > MX) { puck.vx *= MX / sp; puck.vy *= MX / sp; }
      }
      function goal(who) {
        sc[who]++; status(); R.beep(who === 0 ? 880 : 140, 0.3, 'triangle', 0.05);
        if (sc[who] >= 7) {
          playing = false;
          if (who === 0) { level++; R.best('hokey', level - 1); }
          R.overlay(who === 0 ? '🏆 Kazandın!' : 'Kaybettin', sc[0] + ' – ' + sc[1] + (who === 0 ? '<br>Sıradaki seviye: ' + level : ''), [{ label: who === 0 ? 'Sonraki' : 'Tekrar', fn: reset }]);
        } else serve(who === 1);
      }
      function draw() {
        ctx.fillStyle = '#e3f2fd'; ctx.fillRect(0, 0, W, H);
        ctx.strokeStyle = '#ef9a9a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, H / 2); ctx.lineTo(W, H / 2); ctx.stroke();
        ctx.beginPath(); ctx.arc(W / 2, H / 2, W * 0.15, 0, 7); ctx.stroke();
        ctx.strokeStyle = '#90caf9'; ctx.beginPath(); ctx.arc(W / 2, 0, GW * 0.7, 0, Math.PI); ctx.stroke(); ctx.beginPath(); ctx.arc(W / 2, H, GW * 0.7, Math.PI, 0); ctx.stroke();
        ctx.fillStyle = '#263238'; ctx.fillRect(W / 2 - GW / 2, 0, GW, 6); ctx.fillRect(W / 2 - GW / 2, H - 6, GW, 6);
        [[me, '#e53935'], [ai, '#1e88e5']].forEach(function (o) {
          ctx.fillStyle = o[1]; ctx.beginPath(); ctx.arc(o[0].x, o[0].y, PR, 0, 7); ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.arc(o[0].x, o[0].y, PR * 0.45, 0, 7); ctx.fill();
        });
        ctx.fillStyle = '#212121'; ctx.beginPath(); ctx.arc(puck.x, puck.y, KR, 0, 7); ctx.fill();
      }
      function setT(e) { var t = e.touches ? e.touches[0] : e; if (!t) return; var p = rel(cv.cv, t); target = { x: p.x, y: p.y - (e.touches ? 30 : 0) }; }
      R.on(cv.cv, 'touchstart', function (e) { e.preventDefault(); setT(e); });
      R.on(cv.cv, 'touchmove', function (e) { e.preventDefault(); setT(e); });
      R.on(cv.cv, 'mousemove', setT);
      R.loop(function (dt) { if (!R.overlayOpen()) update(dt); draw(); });
      reset(); playing = false;
      R.overlay('🏒 Hava Hokeyi', 'Parmağını kendi yarı sahanda gezdir, kırmızı tokmak onu izler. 7 gole ilk ulaşan kazanır. Her galibiyette bilgisayar hızlanır.', [{ label: 'Başla', fn: reset }]);
    }
  });

  // ---------------- Bowling ----------------
  R.register({
    id: 'bowling', name: 'Bowling', icon: '🎳', color: '#ab47bc', desc: '10 frame, gerçek puanlama', cat: 'aksiyon',
    start: function (stage) {
      var sz = R.size(), W = Math.min(sz.w - 6, 360), H = Math.min(sz.h - 10, 620);
      var cv = R.canvas(W, H), ctx = cv.ctx; stage.appendChild(cv.cv);
      var LX = W * 0.18, LW = W * 0.64, BR = LW * 0.075, PR = LW * 0.045, PIN_Y = H * 0.14;
      var pins, ball, frames, fi, roll, standing, playing, aim, settleT, spinX;
      function rack() {
        pins = []; var gap = LW * 0.15;
        for (var r = 0; r < 4; r++) for (var i = 0; i <= r; i++) pins.push({ x: W / 2 + (i - r / 2) * gap, y: PIN_Y + (3 - r) * gap * 0.87, vx: 0, vy: 0, down: false, gone: false });
      }
      function newBall() { ball = { x: W / 2, y: H - 50, vx: 0, vy: 0, fly: false }; spinX = 0; }
      function reset() { frames = []; for (var i = 0; i < 10; i++) frames.push([]); fi = 0; roll = 0; playing = true; rack(); newBall(); status(); }
      function scoreAll() {
        var rolls = [], i, t = 0, idx = 0, out = [];
        frames.forEach(function (f) { f.forEach(function (x) { rolls.push(x); }); });
        for (i = 0; i < 10; i++) {
          if (rolls[idx] === undefined) break;
          if (rolls[idx] === 10) { if (rolls[idx + 2] === undefined) break; t += 10 + rolls[idx + 1] + rolls[idx + 2]; idx += 1; }
          else { if (rolls[idx + 1] === undefined) break; if (rolls[idx] + rolls[idx + 1] === 10) { if (rolls[idx + 2] === undefined) break; t += 10 + rolls[idx + 2]; } else t += rolls[idx] + rolls[idx + 1]; idx += 2; }
          out.push(t);
        }
        return out;
      }
      function status() { var s = scoreAll(); R.status('Frame ' + Math.min(fi + 1, 10) + '/10<br>Puan ' + (s.length ? s[s.length - 1] : 0)); }
      function knocked() { var n = 0; pins.forEach(function (p) { if (p.down && !p.counted) n++; }); return n; }
      function finishRoll() {
        var n = knocked(); pins.forEach(function (p) { if (p.down) { p.counted = true; p.gone = true; } });
        var f = frames[fi]; f.push(n);
        var allDown = pins.every(function (p) { return p.gone; });
        var msg = '';
        if (fi < 9) {
          if (f.length === 1 && n === 10) { msg = 'STRIKE!'; fi++; rack(); }
          else if (f.length === 2) { msg = f[0] + f[1] === 10 ? 'SPARE!' : ''; fi++; rack(); }
        } else {
          if (allDown) { msg = f.length === 1 || (f.length === 2 && f[0] === 10) ? 'STRIKE!' : 'SPARE!'; rack(); }
          var tot = f[0] + (f[1] || 0);
          if (f.length === 3 || (f.length === 2 && tot < 10)) { fi = 10; }
        }
        if (msg) { R.beep(990, 0.3, 'triangle', 0.05); flash = { t: 1.2, m: msg }; }
        status(); newBall();
        if (fi >= 10) {
          playing = false; var s = scoreAll(), tot2 = s[s.length - 1];
          var best = R.best('bowling', tot2);
          R.timeout(function () { R.overlay('Oyun bitti', '<b>' + tot2 + '</b> puan<br>En iyi: ' + best + '<br><span class="small">Mükemmel oyun 300</span>', [{ label: 'Tekrar', fn: reset }]); }, 900);
        }
      }
      var flash = null;
      function update(dt) {
        if (flash) { flash.t -= dt; if (flash.t <= 0) flash = null; }
        if (!playing || !ball.fly) return;
        var n = 4;
        for (var s = 0; s < n; s++) {
          var d = dt / n;
          ball.vx += spinX * d * (ball.y < H * 0.6 ? 1 : 0.3);
          ball.x += ball.vx * d; ball.y += ball.vy * d;
          if (ball.x < LX + BR) { ball.x = LX + BR; ball.vx = 0; ball.gutter = true; }
          if (ball.x > LX + LW - BR) { ball.x = LX + LW - BR; ball.vx = 0; ball.gutter = true; }
          pins.forEach(function (p) {
            if (p.gone) return;
            p.x += p.vx * d; p.y += p.vy * d;
            if (!ball.gutter) col(ball, p, BR, 5);
          });
          for (var i = 0; i < pins.length; i++) for (var j = i + 1; j < pins.length; j++) if (!pins[i].gone && !pins[j].gone) col(pins[i], pins[j], PR, 1);
        }
        pins.forEach(function (p) {
          p.vx *= Math.pow(0.15, dt); p.vy *= Math.pow(0.15, dt);
          if (p.x < LX || p.x > LX + LW || p.y < PIN_Y - LW * 0.3) p.down = true;
        });
        if (ball.y < -BR) { ball.vy = 0; ball.vx = 0; settleT = (settleT || 0) + dt; }
        if (settleT > 0.9 || (ball.y < -BR && settleT === undefined)) { settleT = undefined; ball.fly = false; finishRoll(); }
      }
      function col(a, b, ra, ma) {
        var dx = b.x - a.x, dy = b.y - a.y, dd = Math.sqrt(dx * dx + dy * dy), m = ra + PR;
        if (dd < m && dd > 0) {
          var nx = dx / dd, ny = dy / dd, ov = m - dd, mb = 1, tot = ma + mb;
          a.x -= nx * ov * mb / tot; a.y -= ny * ov * mb / tot; b.x += nx * ov * ma / tot; b.y += ny * ov * ma / tot;
          var rv = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
          if (rv < 0) { var imp = -1.85 * rv / tot; a.vx -= imp * mb * nx; a.vy -= imp * mb * ny; b.vx += imp * ma * nx; b.vy += imp * ma * ny; }
          if (Math.sqrt((b.vx * b.vx) + (b.vy * b.vy)) > 40) { b.down = true; if (Math.random() < 0.3) R.beep(700 + Math.random() * 300, 0.03, 'square', 0.02); }
          if (a !== ball && Math.sqrt(a.vx * a.vx + a.vy * a.vy) > 40) a.down = true;
        }
      }
      function draw() {
        ctx.fillStyle = '#1a1220'; ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#3a2a3e'; ctx.fillRect(LX - 14, 0, 14, H); ctx.fillRect(LX + LW, 0, 14, H);
        var g = ctx.createLinearGradient(LX, 0, LX + LW, 0); g.addColorStop(0, '#c8a06a'); g.addColorStop(0.5, '#e6c48f'); g.addColorStop(1, '#c8a06a');
        ctx.fillStyle = g; ctx.fillRect(LX, 0, LW, H);
        ctx.strokeStyle = 'rgba(0,0,0,.08)'; for (var x = LX; x < LX + LW; x += LW / 12) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
        ctx.fillStyle = '#7b1fa2'; for (var k = 0; k < 7; k++) { ctx.beginPath(); ctx.moveTo(LX + LW * (k + 1) / 8, H * 0.55); ctx.lineTo(LX + LW * (k + 1) / 8 - 5, H * 0.55 + 12); ctx.lineTo(LX + LW * (k + 1) / 8 + 5, H * 0.55 + 12); ctx.fill(); }
        ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.fillRect(LX, H - 90, LW, 2);
        pins.forEach(function (p) {
          if (p.gone) return;
          ctx.fillStyle = p.down ? 'rgba(255,255,255,.45)' : '#fff'; ctx.beginPath(); ctx.arc(p.x, p.y, PR, 0, 7); ctx.fill();
          ctx.fillStyle = '#e53935'; ctx.beginPath(); ctx.arc(p.x, p.y, PR * 0.45, 0, 7); ctx.fill();
        });
        if (ball.y > -BR) { ctx.fillStyle = '#283593'; ctx.beginPath(); ctx.arc(ball.x, ball.y, BR, 0, 7); ctx.fill(); ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(ball.x - 3, ball.y - 4, 2, 0, 7); ctx.arc(ball.x + 3, ball.y - 4, 2, 0, 7); ctx.arc(ball.x, ball.y + 2, 2, 0, 7); ctx.fill(); }
        if (aim) { ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(ball.x, ball.y); ctx.lineTo(aim.x, aim.y); ctx.stroke(); }
        // skor tablosu
        var sc = scoreAll(), bw = W / 10;
        ctx.font = '10px sans-serif'; ctx.textAlign = 'center';
        for (var i = 0; i < 10; i++) {
          ctx.fillStyle = i === fi ? 'rgba(171,71,188,.5)' : 'rgba(0,0,0,.55)'; ctx.fillRect(i * bw + 1, H - 30, bw - 2, 29);
          ctx.fillStyle = '#fff'; var f = frames[i], t = '';
          f.forEach(function (v, j) { t += (j && i < 9 && f[0] + v === 10 && f[0] !== 10 ? '/' : v === 10 ? 'X' : v === 0 ? '-' : v) + ' '; });
          ctx.fillText(t, i * bw + bw / 2, H - 19); if (sc[i] !== undefined) ctx.fillText(sc[i], i * bw + bw / 2, H - 6);
        }
        if (flash) { ctx.globalAlpha = Math.min(1, flash.t * 2); ctx.fillStyle = '#ffeb3b'; ctx.font = 'bold 32px sans-serif'; ctx.fillText(flash.m, W / 2, H * 0.45); ctx.globalAlpha = 1; }
      }
      var startP = null;
      drag(cv.cv, function (p) { if (playing && !ball.fly) { startP = p; ball.x = Math.max(LX + BR, Math.min(LX + LW - BR, p.x)); aim = { x: ball.x, y: ball.y }; } }, function (p) {
        if (!startP || ball.fly) return;
        if (p.y > H - 110) ball.x = Math.max(LX + BR, Math.min(LX + LW - BR, p.x)); aim = p;
      }, function (p, vx, vy) {
        aim = null; if (!startP || ball.fly) return; startP = null;
        if (vy > -250) return;
        ball.vy = Math.max(-1100, vy * 0.9); ball.vx = Math.max(-140, Math.min(140, vx * 0.12)); spinX = Math.max(-260, Math.min(260, vx * 0.15)); ball.fly = true; ball.gutter = false;
        R.beep(120, 0.3, 'triangle', 0.04);
      });
      R.loop(function (dt) { if (!R.overlayOpen()) update(dt); draw(); });
      reset(); playing = false;
      R.overlay('🎳 Bowling', 'Topu alt kısımda sağa-sola konumla, sonra yukarı doğru kaydırarak at. Kaydırırken yana çekersen top falso alır (kavis yapar). 10 frame, gerçek strike/spare puanlaması.', [{ label: 'Başla', fn: reset }]);
    }
  });

  // ---------------- Dart ----------------
  R.register({
    id: 'dart', name: 'Dart 301', icon: '🎯', color: '#d32f2f', desc: '301\'den sıfıra in', cat: 'aksiyon',
    start: function (stage) {
      var sz = R.size(), W = Math.min(sz.w - 6, 440), H = Math.min(sz.h - 10, 560);
      var cv = R.canvas(W, H), ctx = cv.ctx; stage.appendChild(cv.cv);
      var NUM = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5];
      var cx = W / 2, cy = H * 0.4, RB = Math.min(W, H * 0.8) * 0.44;
      var left, throws, turnStart, darts, cross, wob, playing, msg, total, hold;
      function reset() { left = 301; throws = 0; total = 0; darts = []; turnStart = 301; wob = 0; playing = true; msg = '3 dart · tam sıfıra in'; status(); }
      function status() { R.status('Kalan ' + left + '<br>Dart ' + (throws % 3 + 1) + '/3 · Toplam ' + total); }
      function scoreAt(x, y) {
        var dx = x - cx, dy = y - cy, r = Math.sqrt(dx * dx + dy * dy) / RB;
        if (r > 1) return [0, 'Dışarı'];
        if (r < 0.04) return [50, 'BULLSEYE'];
        if (r < 0.1) return [25, '25'];
        var a = Math.atan2(dx, -dy) * 180 / Math.PI; if (a < 0) a += 360;
        var n = NUM[Math.floor(((a + 9) % 360) / 18)];
        if (r > 0.92) return [n * 2, 'D' + n];
        if (r > 0.55 && r < 0.62) return [n * 3, 'T' + n];
        return [n, '' + n];
      }
      function throwAt(x, y) {
        if (!playing || darts.length >= 3 && throws % 3 === 0 && false) return;
        var sway = 10 + Math.min(throws, 30) * 0.3;
        x += (Math.random() - 0.5) * sway * 2; y += (Math.random() - 0.5) * sway * 2;
        var s = scoreAt(x, y);
        if (throws % 3 === 0) { darts = []; turnStart = left; }
        darts.push({ x: x, y: y, t: 0 });
        throws++; total++;
        var nl = left - s[0];
        if (nl < 0 || nl === 1) { msg = s[1] + ' → BUST! Tur iptal'; left = turnStart; throws += (3 - throws % 3) % 3; R.beep(140, 0.3, 'square', 0.04); }
        else { left = nl; msg = s[1] + (s[0] ? ' (+' + s[0] + ')' : ''); R.beep(s[0] >= 50 ? 990 : 500 + s[0] * 4, 0.08, 'triangle', 0.04); }
        status();
        if (left === 0) {
          playing = false; var best = R.best('dart', total, true);
          R.timeout(function () { R.overlay('🎯 Bitirdin!', '<b>' + total + '</b> dartla 301 bitti<br>En iyi: ' + best + ' dart', [{ label: 'Tekrar', fn: reset }]); }, 700);
        }
      }
      function draw(dt) {
        wob += dt;
        ctx.fillStyle = '#1b1b1b'; ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(cx, cy, RB * 1.12, 0, 7); ctx.fill();
        for (var i = 0; i < 20; i++) {
          var a0 = (i * 18 - 9 - 90) * Math.PI / 180, a1 = a0 + Math.PI / 10, dark = i % 2 === 0;
          [[1, 0.92, dark ? '#c62828' : '#2e7d32'], [0.92, 0.62, dark ? '#212121' : '#f5e6c8'], [0.62, 0.55, dark ? '#c62828' : '#2e7d32'], [0.55, 0.1, dark ? '#212121' : '#f5e6c8']].forEach(function (b) {
            ctx.fillStyle = b[2]; ctx.beginPath(); ctx.arc(cx, cy, RB * b[0], a0, a1); ctx.arc(cx, cy, RB * b[1], a1, a0, true); ctx.closePath(); ctx.fill();
          });
          var am = (i * 18 - 90) * Math.PI / 180;
          ctx.fillStyle = '#fff'; ctx.font = 'bold ' + Math.round(RB * 0.09) + 'px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(NUM[i], cx + Math.cos(am) * RB * 1.06, cy + Math.sin(am) * RB * 1.06);
        }
        ctx.fillStyle = '#2e7d32'; ctx.beginPath(); ctx.arc(cx, cy, RB * 0.1, 0, 7); ctx.fill();
        ctx.fillStyle = '#c62828'; ctx.beginPath(); ctx.arc(cx, cy, RB * 0.04, 0, 7); ctx.fill();
        darts.forEach(function (d) { d.t = Math.min(1, d.t + dt * 6); ctx.strokeStyle = '#ffeb3b'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(d.x, d.y); ctx.lineTo(d.x + 10 * d.t, d.y + 14 * d.t); ctx.stroke(); ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(d.x, d.y, 2.5, 0, 7); ctx.fill(); });
        if (cross && hold) {
          var sw = 6 + Math.min(throws, 30) * 0.2, ox = Math.sin(wob * 2.3) * sw, oy = Math.cos(wob * 1.7) * sw;
          cross.dx = ox; cross.dy = oy;
          ctx.strokeStyle = '#00e5ff'; ctx.lineWidth = 2; var X = cross.x + ox, Y = cross.y + oy;
          ctx.beginPath(); ctx.arc(X, Y, 9, 0, 7); ctx.moveTo(X - 14, Y); ctx.lineTo(X + 14, Y); ctx.moveTo(X, Y - 14); ctx.lineTo(X, Y + 14); ctx.stroke();
        }
        ctx.fillStyle = '#fff'; ctx.font = '15px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(msg, W / 2, H - 50);
        ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.font = '12px sans-serif'; ctx.fillText('Bitiriş ipucu: 40 kaldıysa D20 · 50 = Bullseye', W / 2, H - 28);
      }
      drag(cv.cv, function (p) { if (playing) { hold = true; cross = { x: p.x, y: p.y - 50 }; } }, function (p) { if (cross) { cross.x = p.x; cross.y = p.y - 50; } }, function () {
        if (cross && hold) throwAt(cross.x + (cross.dx || 0), cross.y + (cross.dy || 0)); hold = false; cross = null;
      });
      R.loop(function (dt) { draw(dt); });
      reset(); playing = false;
      R.overlay('🎯 Dart 301', 'Parmağını bas, nişangâh parmağının biraz üstünde çıkar. Sallanan nişangâhı hedefe getir ve bırak. 301\'den tam 0\'a in; eksiye düşersen ya da 1 kalırsa tur iptal (BUST). İç dar halka ×3, dış dar halka ×2.', [{ label: 'Başla', fn: reset }]);
    }
  });
})();
