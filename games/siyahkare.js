// Siyah Kare — sadece siyah karelere dokun, beyazlara değil (piano tiles)
(function () {
  'use strict';
  var NOTES = [262, 294, 330, 349, 392, 440, 494, 523, 587, 659];

  R.register({
    id: 'siyahkare', name: 'Siyah Kare', icon: '🎹', color: '#90a4ae', desc: 'Siyahlara dokun', cat: 'aksiyon',
    start: function (stage) {
      var sz = R.size();
      var W = Math.min(sz.w - 10, 400), H = Math.min(sz.h - 12, 640);
      var cv = R.canvas(W, H), ctx = cv.ctx;
      stage.appendChild(cv.cv);
      var COLS = 4, RH = H / 4, rows, off, speed, score, playing, started, flash, note;

      function reset() {
        rows = []; for (var i = 0; i < 6; i++) rows.push({ c: R.rand(COLS), hit: false });
        off = 0; speed = H * 0.55; score = 0; playing = true; started = false; flash = null; note = 0;
        status();
      }
      function status() { R.status('Skor ' + score + '<br>En iyi ' + (R.best('siyahkare') || 0)); }
      // rows[0] en alttaki satır
      function rowY(i) { return H - (i + 1) * RH + off; }
      function tapAt(x, y) {
        if (!playing || R.overlayOpen()) return;
        var col = Math.floor(x / (W / COLS));
        // en alttaki vurulmamış satır
        var idx = -1;
        for (var i = 0; i < rows.length; i++) if (!rows[i].hit) { idx = i; break; }
        if (idx < 0) return;
        var ry = rowY(idx);
        if (y < ry - RH * 0.3 || y > ry + RH * 1.3) return;
        if (rows[idx].c === col) {
          rows[idx].hit = true; score++; started = true;
          R.beep(NOTES[note % NOTES.length] * (score % 16 < 8 ? 1 : 1.5), 0.15, 'triangle', 0.06); note += [1, 2, -1, 1, 3, -2][score % 6];
          if (note < 0) note = 0;
          speed = H * (0.55 + score * 0.012);
          status();
        } else {
          flash = { c: col, y: ry }; over();
        }
      }
      function over() {
        playing = false;
        R.beep(110, 0.4, 'sawtooth', 0.07);
        var best = R.best('siyahkare', score);
        R.timeout(function () { R.overlay('Yanlış kare!', 'Skor: <b>' + score + '</b> · En iyi: ' + best, [{ label: 'Tekrar', fn: reset }]); }, 600);
      }
      function update(dt) {
        if (!playing || !started) return;
        off += speed * dt;
        while (off >= RH) {
          var gone = rows.shift();
          off -= RH;
          rows.push({ c: R.rand(COLS), hit: false });
          if (!gone.hit) { flash = { c: gone.c, y: H - RH, miss: true }; off += RH; rows.unshift(gone); over(); return; }
        }
      }
      function draw() {
        ctx.fillStyle = '#f4f1ec'; ctx.fillRect(0, 0, W, H);
        var cw = W / COLS;
        ctx.strokeStyle = '#cfc8bf'; ctx.lineWidth = 1;
        for (var c = 1; c < COLS; c++) { ctx.beginPath(); ctx.moveTo(c * cw, 0); ctx.lineTo(c * cw, H); ctx.stroke(); }
        rows.forEach(function (r, i) {
          var y = rowY(i);
          if (y > H || y < -RH) return;
          ctx.fillStyle = r.hit ? '#cfd8dc' : '#1b1b1b';
          ctx.fillRect(r.c * cw + 1, y + 1, cw - 2, RH - 2);
          if (i === 0 && !started && !r.hit) {
            ctx.fillStyle = '#fff'; ctx.font = 'bold 16px sans-serif'; ctx.textAlign = 'center';
            ctx.fillText('BAŞLA', r.c * cw + cw / 2, y + RH / 2 + 6); ctx.textAlign = 'left';
          }
        });
        if (flash) { ctx.fillStyle = flash.miss ? 'rgba(229,57,53,.8)' : '#e53935'; ctx.fillRect(flash.c * cw, flash.y, cw, RH); }
        ctx.fillStyle = '#e53935'; ctx.font = 'bold 36px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(String(score), W / 2, 50); ctx.textAlign = 'left';
      }
      function pt(cx, cy) { var r = cv.cv.getBoundingClientRect(); tapAt(cx - r.left, cy - r.top); }
      R.on(cv.cv, 'touchstart', function (e) { e.preventDefault(); for (var i = 0; i < e.changedTouches.length; i++) pt(e.changedTouches[i].clientX, e.changedTouches[i].clientY); });
      R.on(cv.cv, 'mousedown', function (e) { pt(e.clientX, e.clientY); });
      R.keys(function (k) {
        var map = { D: 0, F: 1, J: 2, K: 3 };
        if (map[k] === undefined) return false;
        var idx = -1; for (var i = 0; i < rows.length; i++) if (!rows[i].hit) { idx = i; break; }
        if (idx >= 0) tapAt((map[k] + 0.5) * (W / COLS), rowY(idx) + RH / 2);
        return true;
      });
      R.loop(function (dt) { if (!R.overlayOpen()) update(dt); draw(); });
      reset();
    }
  });
})();
