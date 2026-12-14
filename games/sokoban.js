// Kutu İtme (Sokoban) — kutuları hedeflere it. Bölümler geriye doğru oynanarak üretilir, hepsi çözülebilir.
(function () {
  'use strict';
  function rng(seed) { var s = seed % 2147483647; if (s <= 0) s += 2147483646; return function () { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
  var D = [[1, 0], [-1, 0], [0, 1], [0, -1]];

  // Kutuları hedeflerden geriye "çekerek" bölüm üret: her zaman çözülebilir
  function gen(level) {
    for (var attempt = 0; attempt < 60; attempt++) {
      var r = rng(level * 7919 + attempt * 31 + 5);
      var w = Math.min(6 + Math.floor(level / 6), 10), h = Math.min(6 + Math.floor(level / 5), 11);
      var nb = Math.min(1 + Math.floor((level + 1) / 3), 6);
      var g = [], x, y, i;
      for (y = 0; y < h; y++) for (x = 0; x < w; x++) g.push(x === 0 || y === 0 || x === w - 1 || y === h - 1 ? 1 : 0);
      var inner = (w - 2) * (h - 2), walls = Math.floor(inner * (0.12 + r() * 0.1));
      for (i = 0; i < walls; i++) g[(1 + Math.floor(r() * (h - 2))) * w + 1 + Math.floor(r() * (w - 2))] = 1;
      var free = []; for (i = 0; i < g.length; i++) if (!g[i]) free.push(i);
      if (free.length < nb * 3 + 6) continue;
      // bağlı mı?
      var seen = {}, q = [free[0]], cnt = 0; seen[free[0]] = 1;
      while (q.length) { var c = q.pop(); cnt++; for (var d = 0; d < 4; d++) { var n = c + D[d][0] + D[d][1] * w; if (!g[n] && !seen[n]) { seen[n] = 1; q.push(n); } } }
      if (cnt !== free.length) continue;
      var pool = free.slice(), goals = [];
      for (i = 0; i < nb; i++) goals.push(pool.splice(Math.floor(r() * pool.length), 1)[0]);
      var boxes = goals.slice(), player = pool[Math.floor(r() * pool.length)];
      var steps = 40 + level * 12, pulls = 0;
      for (var s = 0; s < steps * 6 && pulls < steps; s++) {
        var dd = D[Math.floor(r() * 4)], step = dd[0] + dd[1] * w;
        var np = player + step;
        if (g[np] || boxes.indexOf(np) >= 0) continue;
        var behind = player - step, bi = boxes.indexOf(behind);
        if (bi >= 0 && r() < 0.65) { boxes[bi] = player; pulls++; }
        player = np;
      }
      var solved = boxes.every(function (b) { return goals.indexOf(b) >= 0; });
      var onGoal = boxes.filter(function (b) { return goals.indexOf(b) >= 0; }).length;
      if (solved || onGoal > Math.floor(nb / 2) || pulls < nb * 4) continue;
      return { w: w, h: h, g: g, goals: goals, boxes: boxes, player: player, pulls: pulls };
    }
    return gen(level + 1000);
  }

  R.register({
    id: 'sokoban', name: 'Kutu İtme', icon: '📦', color: '#8d6e63', desc: 'Sokoban, sonsuz bölüm', cat: 'bulmaca',
    bestText: function () { var l = R.store.get('sokoban.level', 1); return 'Bölüm ' + l; },
    start: function (stage) {
      var sz = R.size();
      var level = R.store.get('sokoban.level', 1), L, boxes, player, moves, hist, cs, cv, ctx;
      var holder = R.el('div');
      var row = R.el('div', 'row mt');
      var undoB = R.el('button', 'btn sm ghost', '↶ Geri'), reB = R.el('button', 'btn sm ghost', '⟲ Baştan'), skipB = R.el('button', 'btn sm ghost', 'Atla ›');
      row.appendChild(undoB); row.appendChild(reB); row.appendChild(skipB);
      var pad = R.el('div', 'row pad mt');
      var bU = R.el('button', 'btn ghost', '▲'), bL = R.el('button', 'btn ghost', '◀'), bD = R.el('button', 'btn ghost', '▼'), bR = R.el('button', 'btn ghost', '▶');
      [bL, bU, bD, bR].forEach(function (b) { pad.appendChild(b); });
      stage.appendChild(holder); stage.appendChild(row); stage.appendChild(pad);

      function load(n) {
        level = n; R.store.set('sokoban.level', n);
        L = gen(n); boxes = L.boxes.slice(); player = L.player; moves = 0; hist = [];
        cs = Math.floor(Math.min((sz.w - 16) / L.w, (sz.h - 150) / L.h, 46));
        holder.innerHTML = '';
        var c = R.canvas(cs * L.w, cs * L.h); cv = c.cv; ctx = c.ctx; holder.appendChild(cv);
        draw();
      }
      function draw() {
        var w = L.w;
        ctx.fillStyle = '#14110f'; ctx.fillRect(0, 0, cs * L.w, cs * L.h);
        for (var i = 0; i < L.g.length; i++) {
          var x = (i % w) * cs, y = Math.floor(i / w) * cs;
          if (L.g[i]) { ctx.fillStyle = '#5d4037'; ctx.fillRect(x, y, cs, cs); ctx.fillStyle = '#6d4c41'; ctx.fillRect(x + 2, y + 2, cs - 4, cs / 2 - 3); }
          else { ctx.fillStyle = '#2a2420'; ctx.fillRect(x + 1, y + 1, cs - 2, cs - 2); }
          if (L.goals.indexOf(i) >= 0) { ctx.strokeStyle = '#3dff8c'; ctx.lineWidth = 3; ctx.strokeRect(x + cs * 0.3, y + cs * 0.3, cs * 0.4, cs * 0.4); }
        }
        boxes.forEach(function (b) {
          var x = (b % w) * cs, y = Math.floor(b / w) * cs, on = L.goals.indexOf(b) >= 0;
          ctx.fillStyle = on ? '#43a047' : '#ffb300'; ctx.fillRect(x + 3, y + 3, cs - 6, cs - 6);
          ctx.strokeStyle = on ? '#1b5e20' : '#8d5c00'; ctx.lineWidth = 2; ctx.strokeRect(x + 6, y + 6, cs - 12, cs - 12);
          ctx.beginPath(); ctx.moveTo(x + 6, y + 6); ctx.lineTo(x + cs - 6, y + cs - 6); ctx.moveTo(x + cs - 6, y + 6); ctx.lineTo(x + 6, y + cs - 6); ctx.stroke();
        });
        var px = (player % w) * cs + cs / 2, py = Math.floor(player / w) * cs + cs / 2;
        ctx.fillStyle = '#4fc3f7'; ctx.beginPath(); ctx.arc(px, py, cs * 0.34, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.fillRect(px - cs * 0.13, py - cs * 0.1, cs * 0.08, cs * 0.08); ctx.fillRect(px + cs * 0.05, py - cs * 0.1, cs * 0.08, cs * 0.08);
        var on2 = boxes.filter(function (b) { return L.goals.indexOf(b) >= 0; }).length;
        R.status('Bölüm ' + level + '<br>' + on2 + '/' + boxes.length + ' · Hamle ' + moves);
        undoB.disabled = !hist.length;
      }
      function step(dir) {
        if (R.overlayOpen()) return;
        var d = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] }[dir], st = d[0] + d[1] * L.w;
        var np = player + st;
        if (L.g[np]) return;
        var bi = boxes.indexOf(np);
        if (bi >= 0) {
          var bp = np + st;
          if (L.g[bp] || boxes.indexOf(bp) >= 0) { R.beep(140, 0.04, 'square', 0.02); return; }
          hist.push({ p: player, b: boxes.slice() });
          boxes[bi] = bp; R.beep(260, 0.05, 'square', 0.03);
        } else { hist.push({ p: player, b: boxes.slice() }); R.beep(500, 0.02, 'sine', 0.015); }
        player = np; moves++;
        draw();
        if (boxes.every(function (b) { return L.goals.indexOf(b) >= 0; })) {
          R.beep(880, 0.25, 'triangle', 0.06);
          R.timeout(function () { R.overlay('Bölüm ' + level + ' tamam! 📦', moves + ' hamle', [{ label: 'Bölüm ' + (level + 1), fn: function () { load(level + 1); } }]); }, 250);
        }
      }
      R.swipe(holder, step);
      R.press(bU, function () { step('up'); }, 160); R.press(bD, function () { step('down'); }, 160);
      R.press(bL, function () { step('left'); }, 160); R.press(bR, function () { step('right'); }, 160);
      R.keys(function (k) { if (k === 'left' || k === 'right' || k === 'up' || k === 'down') { step(k); return true; } if (k === 'U') { undoB.click(); return true; } return false; });
      undoB.addEventListener('click', function () { if (hist.length) { var h = hist.pop(); player = h.p; boxes = h.b; moves--; draw(); } }, false);
      reB.addEventListener('click', function () { load(level); }, false);
      skipB.addEventListener('click', function () { load(level + 1); }, false);
      load(level);
    }
  });
})();
