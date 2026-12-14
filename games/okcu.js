// Okçu — oku geriye çekip bırak, rüzgârı hesaba kat, hareketli hedefleri vur
(function () {
  'use strict';
  R.register({
    id: 'okcu', name: 'Okçu', icon: '🏹', color: '#a1887f', desc: 'Rüzgârlı atış', cat: 'aksiyon',
    start: function (stage) {
      var sz = R.size();
      var W = Math.min(sz.w - 4, 560), H = Math.min(sz.h - 12, Math.round(W * 0.8), 440);
      var cv = R.canvas(W, H), ctx = cv.ctx;
      stage.appendChild(cv.cv);
      var GY = H - 30, BOW = { x: 40, y: GY - 60 };
      var arrows, target, wind, score, left, aim, round, parts, t;

      function newTarget() {
        var lvl = Math.min(round / 6, 1);
        target = { x: W * (0.55 + Math.random() * 0.35), y: GY - 40 - Math.random() * (H * 0.5), r: 26 - lvl * 10, vy: round > 3 ? (40 + lvl * 80) * (Math.random() < 0.5 ? 1 : -1) : 0, baseY: 0 };
        target.baseY = target.y;
        wind = Math.round((Math.random() - 0.5) * (6 + round * 2.5));
      }
      function reset() { arrows = []; score = 0; left = 10; round = 0; parts = []; t = 0; newTarget(); status(); }
      function status() { R.status('Skor ' + score + '<br>🏹 ' + left); }
      function shoot(pw, ang) {
        if (left <= 0) return;
        left--;
        arrows.push({ x: BOW.x, y: BOW.y, vx: Math.cos(ang) * pw * 9, vy: Math.sin(ang) * pw * 9, a: ang, stuck: false });
        R.beep(300, 0.08, 'triangle', 0.04); status();
      }
      function update(dt) {
        t += dt;
        if (target.vy) { target.y += target.vy * dt; if (target.y < 40 || target.y > GY - 30) target.vy = -target.vy; }
        parts.forEach(function (q) { q.x += q.vx * dt; q.y += q.vy * dt; q.t -= dt; });
        parts = parts.filter(function (q) { return q.t > 0; });
        arrows.forEach(function (a) {
          if (a.stuck) { if (a.onT) a.y += target.vy * dt; return; }
          a.vx += wind * 6 * dt; a.vy += 360 * dt;
          a.x += a.vx * dt; a.y += a.vy * dt; a.a = Math.atan2(a.vy, a.vx);
          var tipx = a.x + Math.cos(a.a) * 22, tipy = a.y + Math.sin(a.a) * 22;
          var dx = tipx - target.x, dy = tipy - target.y;
          if (Math.abs(dx) < 8 && Math.abs(dy) < target.r) {
            a.stuck = true; a.onT = true;
            var ring = Math.abs(dy) / target.r, pts = ring < 0.2 ? 10 : ring < 0.45 ? 7 : ring < 0.7 ? 4 : 2;
            score += pts; round++;
            for (var i = 0; i < 12; i++) parts.push({ x: tipx, y: tipy, vx: (Math.random() - 0.5) * 200, vy: (Math.random() - 0.5) * 200, t: 0.5 });
            R.beep(pts === 10 ? 1200 : 700, 0.12, 'triangle', 0.05);
            if (pts === 10) left++;
            R.timeout(function () { arrows = []; newTarget(); status(); }, 700);
            status();
          } else if (tipy > GY || tipx > W + 40 || tipx < -40) { a.stuck = true; R.beep(160, 0.05, 'square', 0.02); }
        });
        if (left <= 0 && arrows.every(function (a) { return a.stuck; }) && !R.overlayOpen() && !over) {
          over = true;
          R.timeout(function () {
            var best = R.best('okcu', score);
            R.overlay('Oklar bitti', 'Skor: <b>' + score + '</b> · En iyi: ' + best + '<br><span class="small">Tam on ikiden (10 puan) +1 ok kazanırsın.</span>', [{ label: 'Tekrar', fn: function () { over = false; reset(); } }]);
          }, 600);
        }
      }
      var over = false;
      function draw() {
        var g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#81d4fa'); g.addColorStop(1, '#e1f5fe');
        ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#7cb342'; ctx.fillRect(0, GY, W, H - GY);
        // rüzgâr göstergesi
        ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.font = 'bold 13px sans-serif'; ctx.fillText('Rüzgâr', W / 2 - 24, 18);
        ctx.fillStyle = wind > 0 ? '#1565c0' : '#c62828'; ctx.fillRect(W / 2, 24, wind * 4, 6);
        // hedef
        var rings = ['#fff', '#e53935', '#fff', '#e53935', '#ffd54f'];
        ctx.fillStyle = '#6d4c41'; ctx.fillRect(target.x + 4, target.y, 4, GY - target.y);
        for (var i = 0; i < 5; i++) { ctx.fillStyle = rings[i]; ctx.beginPath(); ctx.ellipse ? ctx.ellipse(target.x, target.y, 8 * (1 - i * 0.15), target.r * (1 - i * 0.2), 0, 0, Math.PI * 2) : ctx.arc(target.x, target.y, target.r * (1 - i * 0.2), 0, Math.PI * 2); ctx.fill(); }
        // yay
        ctx.strokeStyle = '#5d4037'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(BOW.x, BOW.y, 28, -Math.PI / 2.2, Math.PI / 2.2); ctx.stroke();
        var pull = 0, ang = 0;
        if (aim) { var dx = aim.x - aim.sx, dy = aim.y - aim.sy; pull = Math.min(Math.sqrt(dx * dx + dy * dy), 120); ang = Math.atan2(-dy, -dx); }
        ctx.strokeStyle = '#eee'; ctx.lineWidth = 1.5; ctx.beginPath();
        var top = { x: BOW.x + Math.cos(-Math.PI / 2.2) * 28, y: BOW.y + Math.sin(-Math.PI / 2.2) * 28 }, bot = { x: top.x, y: BOW.y * 2 - top.y };
        var nx = BOW.x - Math.cos(ang) * pull * 0.3, ny = BOW.y - Math.sin(ang) * pull * 0.3;
        ctx.moveTo(top.x, top.y); ctx.lineTo(nx, ny); ctx.lineTo(bot.x, bot.y); ctx.stroke();
        if (aim) {
          drawArrow(nx, ny, ang);
          ctx.fillStyle = 'rgba(0,0,0,.25)';
          var px = BOW.x, py = BOW.y, vx = Math.cos(ang) * pull * 9, vy = Math.sin(ang) * pull * 9;
          for (var s = 0; s < 14; s++) { vx += wind * 6 * 0.04; vy += 360 * 0.04; px += vx * 0.04; py += vy * 0.04; if (s % 2) ctx.fillRect(px - 1.5, py - 1.5, 3, 3); }
        }
        arrows.forEach(function (a) { drawArrow(a.x, a.y, a.a); });
        parts.forEach(function (q) { ctx.fillStyle = '#ffd54f'; ctx.fillRect(q.x - 2, q.y - 2, 4, 4); });
        ctx.fillStyle = '#333'; ctx.font = 'bold 16px sans-serif'; ctx.fillText('🏹 ' + left + '   ' + score + ' puan', 10, H - 8);
      }
      function drawArrow(x, y, a) {
        ctx.save(); ctx.translate(x, y); ctx.rotate(a);
        ctx.strokeStyle = '#4e342e'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-6, 0); ctx.lineTo(22, 0); ctx.stroke();
        ctx.fillStyle = '#607d8b'; ctx.beginPath(); ctx.moveTo(26, 0); ctx.lineTo(20, -3); ctx.lineTo(20, 3); ctx.fill();
        ctx.fillStyle = '#e53935'; ctx.fillRect(-8, -3, 5, 6);
        ctx.restore();
      }
      function pt(e) { var r = cv.cv.getBoundingClientRect(), q = e.touches ? (e.touches[0] || e.changedTouches[0]) : e; return { x: q.clientX - r.left, y: q.clientY - r.top }; }
      function st(e) { if (R.overlayOpen() || left <= 0) return; e.preventDefault(); var p = pt(e); aim = { sx: p.x, sy: p.y, x: p.x, y: p.y }; }
      function mv(e) { if (!aim) return; e.preventDefault(); var p = pt(e); aim.x = p.x; aim.y = p.y; }
      function en(e) {
        if (!aim) return; e.preventDefault();
        var dx = aim.x - aim.sx, dy = aim.y - aim.sy, pull = Math.min(Math.sqrt(dx * dx + dy * dy), 120);
        if (pull > 15) shoot(pull, Math.atan2(-dy, -dx));
        aim = null;
      }
      R.on(cv.cv, 'touchstart', st); R.on(cv.cv, 'touchmove', mv); R.on(cv.cv, 'touchend', en);
      R.on(cv.cv, 'mousedown', st); R.on(cv.cv, 'mousemove', mv); R.on(document, 'mouseup', en);
      R.loop(function (dt) { if (!R.overlayOpen()) update(dt); draw(); });
      reset();
      R.overlay('🏹 Okçu', 'Ekranın herhangi bir yerine dokun, parmağını geriye çek ve bırak. Rüzgâr oku sürükler! 10 okun var, tam on ikiden +1 ok kazanırsın.', [{ label: 'Başla' }]);
    }
  });
})();
