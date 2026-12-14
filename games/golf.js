// Mini Golf — topu geriye çekip bırak, deliğe sok. 18 delik.
(function () {
  'use strict';
  // delikler: başlangıç, delik, duvarlar [x,y,w,h], su alanları, hareketli engeller (oranlar 0..1)
  var HOLES = [
    { s: [0.5, 0.85], h: [0.5, 0.15], w: [], par: 2 },
    { s: [0.2, 0.85], h: [0.8, 0.15], w: [[0.35, 0.45, 0.65, 0.05]], par: 2 },
    { s: [0.5, 0.9], h: [0.5, 0.1], w: [[0, 0.5, 0.42, 0.05], [0.58, 0.5, 0.42, 0.05]], par: 2 },
    { s: [0.15, 0.9], h: [0.85, 0.1], w: [[0.3, 0.2, 0.05, 0.8], [0.65, 0, 0.05, 0.8]], par: 3 },
    { s: [0.5, 0.88], h: [0.5, 0.12], w: [], water: [[0.25, 0.4, 0.5, 0.2]], par: 2 },
    { s: [0.15, 0.85], h: [0.85, 0.2], w: [[0.4, 0.3, 0.2, 0.2]], water: [[0.6, 0.55, 0.4, 0.12]], par: 3 },
    { s: [0.5, 0.9], h: [0.5, 0.1], w: [], mv: [{ y: 0.5, w: 0.3, sp: 0.35 }], par: 2 },
    { s: [0.2, 0.9], h: [0.2, 0.1], w: [[0, 0.5, 0.75, 0.05]], par: 3 },
    { s: [0.85, 0.9], h: [0.15, 0.1], w: [[0.3, 0.3, 0.05, 0.7], [0.6, 0, 0.05, 0.7]], water: [[0.35, 0.75, 0.25, 0.1]], par: 4 },
    { s: [0.5, 0.9], h: [0.5, 0.1], w: [[0.2, 0.65, 0.6, 0.04], [0.2, 0.35, 0.6, 0.04]], mv: [{ y: 0.5, w: 0.25, sp: 0.5 }], par: 3 },
    { s: [0.1, 0.9], h: [0.9, 0.1], water: [[0.2, 0.2, 0.6, 0.6]], w: [], par: 3 },
    { s: [0.5, 0.92], h: [0.5, 0.08], w: [[0.1, 0.2, 0.35, 0.04], [0.55, 0.4, 0.35, 0.04], [0.1, 0.6, 0.35, 0.04], [0.55, 0.8, 0.35, 0.04]], par: 3 },
    { s: [0.5, 0.9], h: [0.5, 0.25], w: [[0.3, 0.15, 0.4, 0.04], [0.3, 0.15, 0.04, 0.25], [0.66, 0.15, 0.04, 0.25]], par: 3 },
    { s: [0.15, 0.88], h: [0.85, 0.12], w: [], mv: [{ y: 0.3, w: 0.3, sp: 0.6 }, { y: 0.55, w: 0.3, sp: -0.45 }], par: 3 },
    { s: [0.5, 0.9], h: [0.5, 0.1], water: [[0, 0.45, 0.4, 0.1], [0.6, 0.45, 0.4, 0.1]], w: [], mv: [{ y: 0.3, w: 0.2, sp: 0.7 }], par: 3 },
    { s: [0.1, 0.1], h: [0.9, 0.9], w: [[0.25, 0, 0.04, 0.7], [0.5, 0.3, 0.04, 0.7], [0.75, 0, 0.04, 0.7]], par: 4 },
    { s: [0.5, 0.92], h: [0.5, 0.08], w: [[0.05, 0.3, 0.9, 0.04]], water: [[0.3, 0.55, 0.4, 0.15]], mv: [{ y: 0.18, w: 0.25, sp: 0.8 }], par: 4 },
    { s: [0.1, 0.92], h: [0.9, 0.08], w: [[0.2, 0.15, 0.04, 0.85], [0.4, 0, 0.04, 0.85], [0.6, 0.15, 0.04, 0.85], [0.8, 0, 0.04, 0.85]], par: 5 }
  ];

  R.register({
    id: 'golf', name: 'Mini Golf', icon: '⛳', color: '#66bb6a', desc: '18 delik', cat: 'bulmaca',
    bestText: function () { var b = R.best('golf'); return b === null ? '' : 'En iyi: ' + b + ' vuruş'; },
    start: function (stage) {
      var sz = R.size();
      var W = Math.min(sz.w - 10, 420), H = Math.min(sz.h - 20, Math.round(W * 1.5));
      var cv = R.canvas(W, H), ctx = cv.ctx;
      stage.appendChild(cv.cv);
      var hole, ball, strokes, total, aim, moving, walls, water, mvs, t, sunk;

      function load(i) {
        hole = i; var Hh = HOLES[i];
        ball = { x: Hh.s[0] * W, y: Hh.s[1] * H, vx: 0, vy: 0, last: null };
        walls = (Hh.w || []).map(function (w) { return { x: w[0] * W, y: w[1] * H, w: w[2] * W, h: w[3] * H }; });
        water = (Hh.water || []).map(function (w) { return { x: w[0] * W, y: w[1] * H, w: w[2] * W, h: w[3] * H }; });
        mvs = (Hh.mv || []).map(function (m) { return { y: m.y * H, w: m.w * W, x: 0, sp: m.sp * W, h: 12 }; });
        strokes = 0; moving = false; sunk = false; aim = null; t = 0;
        status();
      }
      function status() { R.status('Delik ' + (hole + 1) + ' · Par ' + HOLES[hole].par + '<br>Vuruş ' + strokes); }
      function inside(px, py, r) { return px > r.x && px < r.x + r.w && py > r.y && py < r.y + r.h; }
      function collideRect(r) {
        var cx = Math.max(r.x, Math.min(ball.x, r.x + r.w)), cy = Math.max(r.y, Math.min(ball.y, r.y + r.h));
        var dx = ball.x - cx, dy = ball.y - cy, d2 = dx * dx + dy * dy;
        if (d2 < 49) {
          var d = Math.sqrt(d2) || 0.01, nx = dx / d, ny = dy / d;
          if (!d2) { nx = 0; ny = -1; }
          ball.x = cx + nx * 7.1; ball.y = cy + ny * 7.1;
          var dot = ball.vx * nx + ball.vy * ny;
          if (dot < 0) { ball.vx -= 2 * dot * nx; ball.vy -= 2 * dot * ny; ball.vx *= 0.8; ball.vy *= 0.8; R.beep(300, 0.03, 'square', 0.02); }
        }
      }
      function update(dt) {
        t += dt;
        mvs.forEach(function (m) { m.x += m.sp * dt; if (m.x < 0) { m.x = 0; m.sp = -m.sp; } if (m.x + m.w > W) { m.x = W - m.w; m.sp = -m.sp; } });
        if (sunk || !moving) return;
        var steps = 4;
        for (var s = 0; s < steps; s++) {
          var d = dt / steps;
          ball.x += ball.vx * d; ball.y += ball.vy * d;
          if (ball.x < 7) { ball.x = 7; ball.vx = -ball.vx * 0.8; } if (ball.x > W - 7) { ball.x = W - 7; ball.vx = -ball.vx * 0.8; }
          if (ball.y < 7) { ball.y = 7; ball.vy = -ball.vy * 0.8; } if (ball.y > H - 7) { ball.y = H - 7; ball.vy = -ball.vy * 0.8; }
          walls.forEach(collideRect);
          mvs.forEach(function (m) { collideRect({ x: m.x, y: m.y - m.h / 2, w: m.w, h: m.h }); });
        }
        var fr = Math.pow(0.42, dt);
        ball.vx *= fr; ball.vy *= fr;
        var sp = Math.sqrt(ball.vx * ball.vx + ball.vy * ball.vy);
        var Hh = HOLES[hole], hx = Hh.h[0] * W, hy = Hh.h[1] * H, dd = Math.sqrt((ball.x - hx) * (ball.x - hx) + (ball.y - hy) * (ball.y - hy));
        if (dd < 11 && sp < 380) { sunk = true; moving = false; holeDone(); return; }
        if (dd < 30 && sp < 200) { ball.vx += (hx - ball.x) * 2 * dt; ball.vy += (hy - ball.y) * 2 * dt; }
        for (var i = 0; i < water.length; i++) if (inside(ball.x, ball.y, water[i])) {
          R.beep(200, 0.2, 'sine', 0.05);
          strokes++; ball.x = ball.last.x; ball.y = ball.last.y; ball.vx = ball.vy = 0; moving = false; status(); return;
        }
        if (sp < 6) { ball.vx = ball.vy = 0; moving = false; }
      }
      function holeDone() {
        total += strokes;
        var par = HOLES[hole].par, diff = strokes - par;
        var name = strokes === 1 ? 'Tek vuruşta! 🎯' : diff <= -2 ? 'Kartal! 🦅' : diff === -1 ? 'Birdie! 🐦' : diff === 0 ? 'Par 👍' : diff === 1 ? 'Bogey' : '+' + diff;
        R.beep(880, 0.2, 'triangle', 0.06);
        status();
        R.timeout(function () {
          if (hole === HOLES.length - 1) {
            var best = R.best('golf', total, true);
            R.overlay('Tur bitti! ⛳', '18 delik: <b>' + total + '</b> vuruş<br>En iyi: ' + best, [{ label: 'Yeni tur', fn: function () { total = 0; load(0); } }]);
          } else R.overlay(name, 'Delik ' + (hole + 1) + ': ' + strokes + ' vuruş (par ' + par + ')', [{ label: 'Sonraki delik', fn: function () { load(hole + 1); } }]);
        }, 400);
      }
      function draw() {
        ctx.fillStyle = '#2e7d32'; ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#388e3c'; for (var y = 0; y < H; y += 40) ctx.fillRect(0, y, W, 20);
        water.forEach(function (w) { ctx.fillStyle = '#1e88e5'; ctx.fillRect(w.x, w.y, w.w, w.h); ctx.fillStyle = 'rgba(255,255,255,.2)'; ctx.fillRect(w.x + 6, w.y + 6 + Math.sin(t * 2) * 3, w.w * 0.4, 3); });
        ctx.fillStyle = '#6d4c41'; walls.forEach(function (w) { ctx.fillRect(w.x, w.y, w.w, w.h); });
        ctx.fillStyle = '#ef6c00'; mvs.forEach(function (m) { ctx.fillRect(m.x, m.y - m.h / 2, m.w, m.h); });
        var Hh = HOLES[hole], hx = Hh.h[0] * W, hy = Hh.h[1] * H;
        ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(hx, hy, 10, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(hx, hy - 34); ctx.stroke();
        ctx.fillStyle = '#e53935'; ctx.beginPath(); ctx.moveTo(hx, hy - 34); ctx.lineTo(hx + 16, hy - 28); ctx.lineTo(hx, hy - 22); ctx.fill();
        if (aim && !moving) {
          var dx = aim.x - ball.x, dy = aim.y - ball.y, pw = Math.min(Math.sqrt(dx * dx + dy * dy), 140);
          var ang = Math.atan2(dy, dx);
          ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.setLineDash && ctx.setLineDash([6, 6]); ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(ball.x, ball.y); ctx.lineTo(ball.x - Math.cos(ang) * pw * 1.4, ball.y - Math.sin(ang) * pw * 1.4); ctx.stroke();
          ctx.setLineDash && ctx.setLineDash([]);
          ctx.fillStyle = 'hsl(' + (120 - pw / 140 * 120) + ',80%,55%)'; ctx.fillRect(10, H - 18, pw / 140 * (W - 20), 8);
        }
        if (!sunk) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ball.x, ball.y, 7, 0, Math.PI * 2); ctx.fill(); }
      }
      function pt(e) { var r = cv.cv.getBoundingClientRect(), q = e.touches ? (e.touches[0] || e.changedTouches[0]) : e; return { x: q.clientX - r.left, y: q.clientY - r.top }; }
      function startAim(e) { if (moving || sunk || R.overlayOpen()) return; e.preventDefault(); aim = pt(e); }
      function moveAim(e) { if (!aim) return; e.preventDefault(); aim = pt(e); }
      function shoot(e) {
        if (!aim) return; e.preventDefault();
        var dx = aim.x - ball.x, dy = aim.y - ball.y, pw = Math.min(Math.sqrt(dx * dx + dy * dy), 140);
        aim = null;
        if (pw < 8) return;
        var ang = Math.atan2(dy, dx);
        ball.last = { x: ball.x, y: ball.y };
        ball.vx = -Math.cos(ang) * pw * 6.5; ball.vy = -Math.sin(ang) * pw * 6.5;
        moving = true; strokes++; status();
        R.beep(400, 0.05, 'triangle', 0.05);
      }
      R.on(cv.cv, 'touchstart', startAim); R.on(cv.cv, 'touchmove', moveAim); R.on(cv.cv, 'touchend', shoot);
      R.on(cv.cv, 'mousedown', startAim); R.on(cv.cv, 'mousemove', moveAim); R.on(document, 'mouseup', shoot);
      R.loop(function (dt) { update(dt); draw(); });
      total = 0; load(0);
      R.overlay('⛳ Mini Golf', 'Ekrana dokun, parmağını geriye çek ve bırak. Ne kadar çekersen o kadar sert vurur. Suya düşersen +1 vuruş!', [{ label: 'Başla' }]);
    }
  });
})();
