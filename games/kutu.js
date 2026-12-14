// Kutu Kapmaca — çizgi çek, kutuyu kapat (dots & boxes)
(function () {
  'use strict';

  R.register({
    id: 'kutu', name: 'Kutu Kapmaca', icon: '🔲', color: '#5c6bc0', desc: 'Çizgi çek, kutu kap', cat: 'masa',
    bestText: function () { var s = R.store.get('kutu.score', null); return s ? 'Sen ' + s.me + ' – ' + s.ai + ' PC' : ''; },
    start: function (stage) {
      var sz = R.size();
      var N = R.store.get('kutu.n', 4);
      var holder = R.el('div');
      var info = R.el('div', 'muted mt', ''); info.style.fontSize = '15px';
      var row = R.el('div', 'row mt');
      var sizeB = R.el('button', 'btn sm ghost', ''), newB = R.el('button', 'btn sm', 'Yeni Oyun');
      row.appendChild(sizeB); row.appendChild(newB);
      stage.appendChild(holder); stage.appendChild(info); stage.appendChild(row);
      var lines, owner, turn, busy, sc, cv, ctx, S, gap, pad, score = R.store.get('kutu.score', { me: 0, ai: 0 });

      // çizgi kimliği: 'h' + r + '_' + c ya da 'v' + r + '_' + c
      function allLines() {
        var out = [], r, c;
        for (r = 0; r <= N; r++) for (c = 0; c < N; c++) out.push('h' + r + '_' + c);
        for (r = 0; r < N; r++) for (c = 0; c <= N; c++) out.push('v' + r + '_' + c);
        return out;
      }
      function sides(r, c, L) { L = L || lines; return (L['h' + r + '_' + c] ? 1 : 0) + (L['h' + (r + 1) + '_' + c] ? 1 : 0) + (L['v' + r + '_' + c] ? 1 : 0) + (L['v' + r + '_' + (c + 1)] ? 1 : 0); }
      function boxesOf(id) {
        var t = id.charAt(0), p = id.slice(1).split('_'), r = +p[0], c = +p[1], out = [];
        if (t === 'h') { if (r > 0) out.push([r - 1, c]); if (r < N) out.push([r, c]); }
        else { if (c > 0) out.push([r, c - 1]); if (c < N) out.push([r, c]); }
        return out;
      }
      function reset() {
        lines = {}; owner = {}; turn = 0; busy = false; sc = [0, 0];
        S = Math.floor(Math.min(sz.w - 20, sz.h - 120, 420)); pad = 14; gap = (S - pad * 2) / N;
        holder.innerHTML = '';
        var c = R.canvas(S, S); cv = c.cv; ctx = c.ctx; holder.appendChild(cv);
        R.tap(cv, function (t, e) {
          var p = e.changedTouches ? e.changedTouches[0] : e;
          var rect = cv.getBoundingClientRect();
          tapAt(p.clientX - rect.left, p.clientY - rect.top);
        });
        sizeB.innerHTML = N + '×' + N;
        draw(); info.innerHTML = 'Sıra sende: iki nokta arasına dokun';
      }
      function place(id, who) {
        lines[id] = who + 1;
        var got = 0;
        boxesOf(id).forEach(function (b) {
          if (sides(b[0], b[1]) === 4) { owner[b[0] + '_' + b[1]] = who; sc[who]++; got++; }
        });
        return got;
      }
      function free() { return allLines().filter(function (id) { return !lines[id]; }); }
      function draw() {
        ctx.clearRect(0, 0, S, S);
        var r, c;
        for (var k in owner) {
          if (!owner.hasOwnProperty(k)) continue;
          var p = k.split('_');
          ctx.fillStyle = owner[k] === 0 ? 'rgba(255,138,61,.35)' : 'rgba(92,107,192,.45)';
          ctx.fillRect(pad + p[1] * gap + 3, pad + p[0] * gap + 3, gap - 6, gap - 6);
          ctx.fillStyle = owner[k] === 0 ? '#ff8a3d' : '#9fa8da';
          ctx.font = 'bold ' + Math.round(gap * 0.32) + 'px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(owner[k] === 0 ? 'SEN' : 'PC', pad + (+p[1] + 0.5) * gap, pad + (+p[0] + 0.5) * gap);
        }
        ctx.lineCap = 'round'; ctx.lineWidth = Math.max(4, gap * 0.08);
        allLines().forEach(function (id) {
          var t = id.charAt(0), q = id.slice(1).split('_'), rr = +q[0], cc = +q[1];
          ctx.strokeStyle = lines[id] === 1 ? '#ff8a3d' : lines[id] === 2 ? '#7986cb' : 'rgba(255,255,255,.07)';
          ctx.beginPath();
          if (t === 'h') { ctx.moveTo(pad + cc * gap, pad + rr * gap); ctx.lineTo(pad + (cc + 1) * gap, pad + rr * gap); }
          else { ctx.moveTo(pad + cc * gap, pad + rr * gap); ctx.lineTo(pad + cc * gap, pad + (rr + 1) * gap); }
          ctx.stroke();
        });
        ctx.fillStyle = '#f4ece4';
        for (r = 0; r <= N; r++) for (c = 0; c <= N; c++) { ctx.beginPath(); ctx.arc(pad + c * gap, pad + r * gap, Math.max(4, gap * 0.07), 0, Math.PI * 2); ctx.fill(); }
        R.status('Sen ' + sc[0] + ' · PC ' + sc[1] + '<br>' + score.me + '–' + score.ai);
      }
      function nearest(x, y) {
        var best = null, bd = 1e9;
        allLines().forEach(function (id) {
          if (lines[id]) return;
          var t = id.charAt(0), q = id.slice(1).split('_'), rr = +q[0], cc = +q[1];
          var mx = t === 'h' ? pad + (cc + 0.5) * gap : pad + cc * gap, my = t === 'h' ? pad + rr * gap : pad + (rr + 0.5) * gap;
          var d = (mx - x) * (mx - x) + (my - y) * (my - y);
          if (d < bd) { bd = d; best = id; }
        });
        return bd < gap * gap * 0.35 ? best : null;
      }
      function tapAt(x, y) {
        if (busy || turn !== 0 || R.overlayOpen()) return;
        var id = nearest(x, y);
        if (!id) return;
        var got = place(id, 0);
        R.beep(got ? 760 : 480, 0.06, 'triangle', 0.04);
        draw();
        after(got, 0);
      }
      function after(got, who) {
        if (!free().length) { end(); return; }
        if (got) { if (who === 1) R.timeout(ai, 380); else info.innerHTML = 'Kutu kaptın, tekrar oyna! ⭐'; return; }
        turn = 1 - who;
        if (turn === 1) { busy = true; info.innerHTML = 'Bilgisayar düşünüyor…'; R.timeout(ai, 450); }
        else { busy = false; info.innerHTML = 'Sıra sende'; }
      }
      // rakibe kaç kutu hediye edeceğini zincirleme hesapla
      function giveaway(id) {
        var L = {}; for (var k in lines) if (lines.hasOwnProperty(k)) L[k] = 1;
        L[id] = 1;
        var taken = 0, changed = true;
        while (changed) {
          changed = false;
          for (var r = 0; r < N; r++) for (var c = 0; c < N; c++) {
            if (sides(r, c, L) === 3) {
              ['h' + r + '_' + c, 'h' + (r + 1) + '_' + c, 'v' + r + '_' + c, 'v' + r + '_' + (c + 1)].forEach(function (x) { if (!L[x]) L[x] = 1; });
              taken++; changed = true;
            }
          }
        }
        return taken;
      }
      function ai() {
        var fr = free(), pick = null;
        // 1) kutu tamamlayan çizgi
        for (var i = 0; i < fr.length && !pick; i++) {
          if (boxesOf(fr[i]).some(function (b) { return sides(b[0], b[1]) === 3; })) pick = fr[i];
        }
        // 2) rakibe 3 kenarlı kutu bırakmayan güvenli çizgi
        if (!pick) {
          var safe = fr.filter(function (id) { return !boxesOf(id).some(function (b) { return sides(b[0], b[1]) === 2; }); });
          if (safe.length) pick = safe[R.rand(safe.length)];
        }
        // 3) en az kutu hediye eden çizgi
        if (!pick) {
          var bv = 1e9;
          R.shuffle(fr).forEach(function (id) { var g = giveaway(id); if (g < bv) { bv = g; pick = id; } });
        }
        var got = place(pick, 1);
        R.beep(got ? 600 : 360, 0.06, 'triangle', 0.04);
        draw();
        after(got, 1);
      }
      function end() {
        busy = true;
        var msg = sc[0] > sc[1] ? 'Kazandın! 🎉' : sc[0] < sc[1] ? 'Bilgisayar kazandı' : 'Berabere';
        if (sc[0] > sc[1]) score.me++; else if (sc[1] > sc[0]) score.ai++;
        R.store.set('kutu.score', score); draw();
        R.timeout(function () { R.overlay(msg, 'Sen ' + sc[0] + ' – ' + sc[1] + ' Bilgisayar', [{ label: 'Yeni Oyun', fn: reset }]); }, 500);
      }
      sizeB.addEventListener('click', function () { N = N === 3 ? 4 : N === 4 ? 5 : 3; R.store.set('kutu.n', N); reset(); }, false);
      newB.addEventListener('click', reset, false);
      reset();
    }
  });
})();
