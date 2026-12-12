// Pong — bilgisayara karşı, 7 sayı alan kazanır
(function () {
  'use strict';
  var WIN = 7;

  R.register({
    id: 'pong', name: 'Pong', icon: '🏓', color: '#4dd0e1', desc: 'Raketle karşılaş',
    bestText: function () {
      var w = R.store.get('pong.wins', 0);
      return w ? 'Galibiyet: ' + w : '';
    },
    start: function (stage) {
      var sz = R.size();
      var W = Math.min(sz.w - 10, 420), H = Math.min(sz.h - 30, Math.round(W * 1.55));
      var cv = R.canvas(W, H), ctx = cv.ctx;
      stage.appendChild(cv.cv);
      stage.appendChild(R.el('div', 'muted mt', 'Alttaki raketi parmağınla sürükle'));

      var me, ai, ball, sMe, sAi, targetX, serveT, playing;
      var PW = W * 0.24, PH = 10;

      function reset() {
        me = { x: W / 2, y: H - 26 }; ai = { x: W / 2, y: 16 };
        targetX = W / 2; sMe = 0; sAi = 0; playing = true;
        serve(Math.random() < 0.5 ? 1 : -1);
        status();
      }
      function status() { R.status('Sen ' + sMe + '<br>PC ' + sAi); }
      function serve(dir) {
        var sp = H * 0.55;
        var a = (Math.random() - 0.5) * 0.8;
        ball = { x: W / 2, y: H / 2, vx: Math.sin(a) * sp, vy: Math.cos(a) * sp * dir, r: 7, sp: sp };
        serveT = 0.8;
      }
      function point(mine) {
        if (mine) sMe++; else sAi++;
        R.beep(mine ? 880 : 180, 0.2, 'triangle', 0.06);
        status();
        if (sMe >= WIN || sAi >= WIN) {
          playing = false;
          var won = sMe > sAi;
          if (won) R.store.set('pong.wins', R.store.get('pong.wins', 0) + 1);
          R.overlay(won ? 'Kazandın! 🏆' : 'Kaybettin', sMe + ' – ' + sAi, [{ label: 'Rövanş', fn: reset }]);
          return;
        }
        serve(mine ? -1 : 1);
      }
      function update(dt) {
        me.x += (targetX - me.x) * Math.min(1, dt * 22);
        me.x = Math.max(PW / 2, Math.min(W - PW / 2, me.x));
        // bilgisayar: topu sınırlı hızla takip eder
        var aiSpeed = W * (0.75 + Math.min(sMe, 6) * 0.06);
        var aim = ball.vy < 0 ? ball.x : W / 2;
        var d = aim - ai.x;
        ai.x += Math.max(-aiSpeed * dt, Math.min(aiSpeed * dt, d));
        ai.x = Math.max(PW / 2, Math.min(W - PW / 2, ai.x));
        if (serveT > 0) { serveT -= dt; return; }
        for (var st = 0; st < 3; st++) { if (stepBall(dt / 3)) return; }
      }
      function stepBall(dt) {
        ball.x += ball.vx * dt; ball.y += ball.vy * dt;
        if (ball.x < ball.r) { ball.x = ball.r; ball.vx = Math.abs(ball.vx); R.beep(300, 0.03, 'square', 0.02); }
        if (ball.x > W - ball.r) { ball.x = W - ball.r; ball.vx = -Math.abs(ball.vx); R.beep(300, 0.03, 'square', 0.02); }
        if (ball.vy > 0 && ball.y + ball.r >= me.y && ball.y < me.y + PH && Math.abs(ball.x - me.x) <= PW / 2 + ball.r) hitPaddle(me, -1);
        if (ball.vy < 0 && ball.y - ball.r <= ai.y + PH && ball.y > ai.y && Math.abs(ball.x - ai.x) <= PW / 2 + ball.r) hitPaddle(ai, 1);
        if (ball.y > H + 20) { point(false); return true; }
        if (ball.y < -20) { point(true); return true; }
        return false;
      }
      function hitPaddle(p, dir) {
        ball.sp = Math.min(ball.sp * 1.06, H * 1.6);
        var off = (ball.x - p.x) / (PW / 2);
        var a = off * 0.9;
        ball.vx = Math.sin(a) * ball.sp; ball.vy = Math.cos(a) * ball.sp * dir;
        ball.y = dir < 0 ? p.y - ball.r : p.y + PH + ball.r;
        R.beep(dir < 0 ? 520 : 440, 0.04, 'square', 0.03);
      }
      function draw() {
        ctx.fillStyle = '#10202a'; ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = 'rgba(255,255,255,.15)';
        for (var x = 0; x < W; x += 20) ctx.fillRect(x, H / 2 - 1, 10, 2);
        ctx.font = 'bold 48px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(String(sAi), W / 2, H / 2 - 30);
        ctx.fillText(String(sMe), W / 2, H / 2 + 66);
        ctx.textAlign = 'left';
        ctx.fillStyle = '#ff8a3d'; ctx.fillRect(me.x - PW / 2, me.y, PW, PH);
        ctx.fillStyle = '#4dd0e1'; ctx.fillRect(ai.x - PW / 2, ai.y, PW, PH);
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2); ctx.fill();
      }

      function pointX(clientX) { targetX = clientX - cv.cv.getBoundingClientRect().left; }
      R.on(stage, 'touchstart', function (e) { e.preventDefault(); pointX(e.touches[0].clientX); });
      R.on(stage, 'touchmove', function (e) { e.preventDefault(); pointX(e.touches[0].clientX); });
      R.on(stage, 'mousemove', function (e) { pointX(e.clientX); });
      R.keys(function (k) {
        if (k === 'left') targetX = me.x - 50; else if (k === 'right') targetX = me.x + 50; else return false;
        return true;
      });
      R.loop(function (dt) { if (playing && !R.overlayOpen()) update(dt); draw(); });
      reset();
      playing = false;
      R.overlay('🏓 Pong', 'Raketini parmağınla sürükle. ' + WIN + ' sayıya ulaşan kazanır.', [{ label: 'Başla', fn: reset }]);
    }
  });
})();
