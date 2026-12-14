// Tank Düellosu — açını ve gücünü ayarla, rüzgârı hesaba kat, bilgisayarın tankını vur. Arazi patladıkça değişir.
(function () {
  'use strict';
  R.register({
    id: 'tank', name: 'Tank Düellosu', icon: '💣', color: '#8d6e63', desc: 'Açı, güç, rüzgâr', cat: 'aksiyon',
    bestText: function () { var s = R.store.get('tank.score', null); return s ? 'Sen ' + s.me + ' – ' + s.ai + ' PC' : ''; },
    start: function (stage) {
      var sz = R.size();
      var W = Math.min(sz.w - 6, 560), H = Math.min(sz.h - 110, Math.round(W * 0.75));
      var cv = R.canvas(W, H), ctx = cv.ctx;
      stage.appendChild(cv.cv);
      var ctrl = R.el('div', 'row mt');
      var aDn = R.el('button', 'btn sm ghost', '◀ Açı'), aUp = R.el('button', 'btn sm ghost', 'Açı ▶'), pDn = R.el('button', 'btn sm ghost', '− Güç'), pUp = R.el('button', 'btn sm ghost', 'Güç +');
      var fire = R.el('button', 'btn', '🔥 ATEŞ');
      [aDn, aUp, pDn, pUp].forEach(function (b) { ctrl.appendChild(b); });
      var row2 = R.el('div', 'row'); row2.appendChild(fire);
      stage.appendChild(ctrl); stage.appendChild(row2);
      var ground, tanks, turn, shell, parts, wind, busy, score = R.store.get('tank.score', { me: 0, ai: 0 }), aiErr;

      function gen() {
        ground = [];
        var base = H * 0.65, a = Math.random() * 6, b = Math.random() * 6;
        for (var x = 0; x <= W; x++) ground.push(base - Math.sin(x / W * 3 + a) * H * 0.12 - Math.sin(x / W * 9 + b) * H * 0.05);
      }
      function gy(x) { return ground[Math.max(0, Math.min(W, Math.round(x)))]; }
      function reset() {
        gen();
        tanks = [{ x: W * 0.12, hp: 100, ang: 45, pow: 60, c: '#4fc3f7' }, { x: W * 0.88, hp: 100, ang: 135, pow: 60, c: '#ef5350' }];
        turn = 0; shell = null; parts = []; busy = false; aiErr = 18;
        newWind(); status();
      }
      function newWind() { wind = Math.round((Math.random() - 0.5) * 40); }
      function status() { R.status('Sen ' + tanks[0].hp + '<br>PC ' + tanks[1].hp); }
      function fireShot(tk) {
        var a = tk.ang * Math.PI / 180, v = tk.pow * 7.2;
        shell = { x: tk.x + Math.cos(a) * 18, y: gy(tk.x) - 14 - Math.sin(a) * 18, vx: Math.cos(a) * v, vy: -Math.sin(a) * v, owner: tanks.indexOf(tk), trail: [] };
        busy = true; R.beep(160, 0.15, 'sawtooth', 0.06);
      }
      function explode(x, y) {
        var rad = 26;
        for (var gx = Math.max(0, Math.floor(x - rad)); gx <= Math.min(W, Math.ceil(x + rad)); gx++) {
          var dy = Math.sqrt(rad * rad - (gx - x) * (gx - x));
          if (ground[gx] < y + dy) ground[gx] = Math.max(ground[gx], y + dy);
          ground[gx] = Math.min(ground[gx], H - 4);
        }
        for (var i = 0; i < 24; i++) parts.push({ x: x, y: y, vx: (Math.random() - 0.5) * 300, vy: -Math.random() * 260, t: 0.8, c: Math.random() < 0.5 ? '#ff7043' : '#ffd54f' });
        R.beep(90, 0.4, 'sawtooth', 0.08);
        tanks.forEach(function (tk) {
          var d = Math.sqrt((tk.x - x) * (tk.x - x) + (gy(tk.x) - 8 - y) * (gy(tk.x) - 8 - y));
          if (d < 50) tk.hp = Math.max(0, tk.hp - Math.round((50 - d) * 1.4 + 10));
        });
        status();
      }
      function endTurn() {
        shell = null;
        if (tanks[0].hp <= 0 || tanks[1].hp <= 0) {
          var win = tanks[1].hp <= 0 && tanks[0].hp > 0;
          if (win) score.me++; else score.ai++;
          R.store.set('tank.score', score);
          R.timeout(function () { R.overlay(win ? 'Kazandın! 🎖️' : 'Tankın vuruldu', 'Sen ' + score.me + ' – ' + score.ai + ' Bilgisayar', [{ label: 'Yeni savaş', fn: reset }]); }, 700);
          return;
        }
        turn = 1 - turn; newWind(); status();
        if (turn === 1) R.timeout(aiTurn, 800); else busy = false;
      }
      function aiTurn() {
        // en iyi açıyı/gücü simülasyonla bul, sonra hata ekle (her turda biraz daha isabetli)
        var tk = tanks[1], target = tanks[0], best = null, bd = 1e9;
        for (var ang = 100; ang <= 170; ang += 5) for (var pw = 30; pw <= 100; pw += 5) {
          var a = ang * Math.PI / 180, v = pw * 7.2, x = tk.x, y = gy(tk.x) - 14, vx = Math.cos(a) * v, vy = -Math.sin(a) * v;
          for (var s = 0; s < 400; s++) {
            vx += wind * 3 * 0.02; vy += 400 * 0.02; x += vx * 0.02; y += vy * 0.02;
            if (x < 0 || x > W || y > gy(x)) break;
          }
          var d = Math.abs(x - target.x);
          if (d < bd) { bd = d; best = { ang: ang, pow: pw }; }
        }
        tk.ang = best.ang + (Math.random() - 0.5) * aiErr * 0.5;
        tk.pow = Math.max(20, Math.min(100, best.pow + (Math.random() - 0.5) * aiErr));
        aiErr = Math.max(3, aiErr - 4);
        fireShot(tk);
      }
      function update(dt) {
        parts.forEach(function (q) { q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 500 * dt; q.t -= dt; });
        parts = parts.filter(function (q) { return q.t > 0; });
        if (!shell) return;
        for (var s = 0; s < 3; s++) {
          var d = dt / 3;
          shell.vx += wind * 3 * d; shell.vy += 400 * d;
          shell.x += shell.vx * d; shell.y += shell.vy * d;
          if (shell.x < -20 || shell.x > W + 20 || shell.y > H) { endTurn(); return; }
          var hitTank = tanks.some(function (tk, i) { return i !== shell.owner && Math.abs(tk.x - shell.x) < 14 && Math.abs(gy(tk.x) - 8 - shell.y) < 12; });
          if (hitTank || (shell.x >= 0 && shell.x <= W && shell.y > gy(shell.x))) { explode(shell.x, shell.y); endTurn(); return; }
        }
        shell.trail.push({ x: shell.x, y: shell.y }); if (shell.trail.length > 30) shell.trail.shift();
      }
      function draw() {
        var g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#263445'); g.addColorStop(1, '#4a6178');
        ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#5d4037'; ctx.beginPath(); ctx.moveTo(0, H);
        for (var x = 0; x <= W; x += 2) ctx.lineTo(x, ground[x]);
        ctx.lineTo(W, H); ctx.fill();
        ctx.strokeStyle = '#7cb342'; ctx.lineWidth = 3; ctx.beginPath();
        for (x = 0; x <= W; x += 2) { if (x) ctx.lineTo(x, ground[x]); else ctx.moveTo(x, ground[x]); }
        ctx.stroke();
        tanks.forEach(function (tk, i) {
          var y = gy(tk.x);
          ctx.fillStyle = tk.c; ctx.fillRect(tk.x - 13, y - 12, 26, 10); ctx.beginPath(); ctx.arc(tk.x, y - 12, 7, Math.PI, 0); ctx.fill();
          var a = tk.ang * Math.PI / 180;
          ctx.strokeStyle = tk.c; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(tk.x, y - 14); ctx.lineTo(tk.x + Math.cos(a) * 18, y - 14 - Math.sin(a) * 18); ctx.stroke();
          ctx.fillStyle = '#222'; ctx.fillRect(tk.x - 18, y - 30, 36, 5); ctx.fillStyle = tk.hp > 40 ? '#66bb6a' : '#ef5350'; ctx.fillRect(tk.x - 18, y - 30, 36 * tk.hp / 100, 5);
          if (i === turn && !shell && turn === 0) { ctx.fillStyle = '#fff'; ctx.font = 'bold 12px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(Math.round(tk.ang) + '° · ' + Math.round(tk.pow), tk.x, y - 36); ctx.textAlign = 'left'; }
        });
        if (shell) {
          ctx.fillStyle = 'rgba(255,255,255,.4)'; shell.trail.forEach(function (p) { ctx.fillRect(p.x - 1, p.y - 1, 2, 2); });
          ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(shell.x, shell.y, 4, 0, Math.PI * 2); ctx.fill();
        }
        parts.forEach(function (q) { ctx.globalAlpha = q.t; ctx.fillStyle = q.c; ctx.fillRect(q.x - 2, q.y - 2, 4, 4); });
        ctx.globalAlpha = 1;
        ctx.fillStyle = '#fff'; ctx.font = 'bold 13px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('Rüzgâr ' + (wind > 0 ? '→ ' : wind < 0 ? '← ' : '') + Math.abs(wind), W / 2, 18); ctx.textAlign = 'left';
      }
      function adj(k, d) { return function () { if (busy || turn !== 0) return; var tk = tanks[0]; if (k === 'a') tk.ang = Math.max(5, Math.min(175, tk.ang + d)); else tk.pow = Math.max(10, Math.min(100, tk.pow + d)); }; }
      R.press(aDn, adj('a', 1), 60); R.press(aUp, adj('a', -1), 60); R.press(pDn, adj('p', -1), 60); R.press(pUp, adj('p', 1), 60);
      fire.addEventListener('click', function () { if (!busy && turn === 0 && !R.overlayOpen()) fireShot(tanks[0]); }, false);
      R.keys(function (k) {
        if (k === 'left') adj('a', 2)(); else if (k === 'right') adj('a', -2)(); else if (k === 'up') adj('p', 2)(); else if (k === 'down') adj('p', -2)();
        else if (k === 'space') fire.click(); else return false; return true;
      });
      R.loop(function (dt) { update(dt); draw(); });
      reset();
    }
  });
})();
