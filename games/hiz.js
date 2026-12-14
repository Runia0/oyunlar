// Hız paketi: Ritim (4 şeritli nota), Tünel (dönen tünelde kaç), Gece Yarışı (sahte 3D yarış)
(function () {
  'use strict';

  // ---------------- Ritim ----------------
  R.register({
    id: 'ritim', name: 'Ritim', icon: '🎵', color: '#e040fb', desc: 'Notaları zamanında yakala', cat: 'aksiyon',
    start: function (stage) {
      var sz = R.size(), W = Math.min(sz.w - 6, 400), H = Math.min(sz.h - 10, 620);
      var cv = R.canvas(W, H), ctx = cv.ctx; stage.appendChild(cv.cv);
      var LANES = 4, LW = W / LANES, HIT = H - 80, notes, t, bpm, beatT, score, combo, maxC, lives, flash, playing, pressed = [0, 0, 0, 0], song;
      var FREQ = [262, 330, 392, 523], CLR = ['#ff4081', '#40c4ff', '#69f0ae', '#ffd740'];
      // Prosedürel melodi: her ölçü 8 vuruş, desenler zorlaştıkça yoğunlaşır
      function genBar(level) {
        var bar = [], dens = Math.min(0.35 + level * 0.06, 0.85), last = R.rand(4);
        for (var i = 0; i < 8; i++) {
          if (Math.random() < dens || i === 0) {
            var l = (last + (R.rand(3) - 1) + 4) % 4; last = l; bar.push([i, l]);
            if (level >= 4 && Math.random() < 0.12) bar.push([i, (l + 2) % 4]);
          }
        }
        return bar;
      }
      function reset() { notes = []; t = 0; bpm = 100; beatT = 0; score = 0; combo = 0; maxC = 0; lives = 10; flash = []; playing = true; song = 0; status(); }
      function status() { R.status('Skor ' + score + '<br>x' + combo + ' · ♥' + lives); }
      var speed = function () { return 260 + song * 9; };
      function update(dt) {
        if (!playing) return;
        t += dt;
        beatT -= dt;
        if (beatT <= 0) {
          var lvl = Math.floor(song / 4) + 1, spb = 60 / bpm / 2;
          genBar(lvl).forEach(function (n) { notes.push({ l: n[1], y: -n[0] * spb * speed() - 20, hit: false }); });
          beatT += spb * 8; song++; bpm = Math.min(200, 100 + song * 2.5);
        }
        var sp = speed();
        for (var i = notes.length - 1; i >= 0; i--) {
          var n = notes[i]; n.y += sp * dt;
          if (!n.hit && n.y > HIT + 45) { notes.splice(i, 1); combo = 0; lives--; flash.push({ l: n.l, t: 0.3, ok: false }); R.beep(110, 0.08, 'square', 0.03); status(); if (lives <= 0) return over(); }
          else if (n.hit) notes.splice(i, 1);
        }
        flash.forEach(function (f) { f.t -= dt; }); flash = flash.filter(function (f) { return f.t > 0; });
        for (i = 0; i < 4; i++) pressed[i] = Math.max(0, pressed[i] - dt);
      }
      function hit(l) {
        if (!playing || R.overlayOpen()) return;
        pressed[l] = 0.12;
        var best = null, bd = 1e9;
        notes.forEach(function (n) { if (n.l === l && !n.hit) { var d = Math.abs(n.y - HIT); if (d < bd) { bd = d; best = n; } } });
        if (best && bd < 55) {
          best.hit = true; combo++; maxC = Math.max(maxC, combo);
          var q = bd < 18 ? 3 : bd < 35 ? 2 : 1;
          score += q * 10 * (1 + Math.floor(combo / 10)); flash.push({ l: l, t: 0.25, ok: true, q: q });
          R.beep(FREQ[l] * (q === 3 ? 2 : 1), 0.12, 'triangle', 0.05);
          if (combo % 25 === 0 && lives < 10) lives++;
        } else { combo = 0; R.beep(140, 0.05, 'square', 0.02); }
        status();
      }
      function over() {
        playing = false; var best = R.best('ritim', score);
        R.timeout(function () { R.overlay('Ritim koptu', 'Skor: <b>' + score + '</b><br>En uzun kombo: ' + maxC + '<br>En iyi: ' + best, [{ label: 'Tekrar', fn: reset }]); }, 400);
      }
      function draw() {
        ctx.fillStyle = '#0b0614'; ctx.fillRect(0, 0, W, H);
        for (var i = 0; i < 4; i++) {
          ctx.fillStyle = pressed[i] ? 'rgba(255,255,255,.08)' : 'rgba(255,255,255,.02)'; ctx.fillRect(i * LW + 1, 0, LW - 2, H);
          ctx.strokeStyle = CLR[i]; ctx.lineWidth = pressed[i] ? 5 : 2; ctx.beginPath(); ctx.arc(i * LW + LW / 2, HIT, LW * 0.32, 0, 7); ctx.stroke();
        }
        notes.forEach(function (n) {
          if (n.y < -30) return;
          var x = n.l * LW + LW / 2;
          ctx.fillStyle = CLR[n.l]; ctx.beginPath(); ctx.arc(x, n.y, LW * 0.28, 0, 7); ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.beginPath(); ctx.arc(x - 4, n.y - 4, LW * 0.1, 0, 7); ctx.fill();
        });
        flash.forEach(function (f) {
          ctx.globalAlpha = f.t * 3; ctx.fillStyle = f.ok ? '#fff' : '#ff1744'; ctx.font = 'bold 16px sans-serif'; ctx.textAlign = 'center';
          ctx.fillText(f.ok ? ['', 'İyi', 'Harika', 'MÜKEMMEL'][f.q] : 'Kaçtı', f.l * LW + LW / 2, HIT - 50 - (0.3 - f.t) * 60);
        });
        ctx.globalAlpha = 1;
        if (combo >= 10) { ctx.fillStyle = 'rgba(255,255,255,.15)'; ctx.font = 'bold 60px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(combo, W / 2, H * 0.4); }
      }
      R.on(cv.cv, 'touchstart', function (e) { e.preventDefault(); var r = cv.cv.getBoundingClientRect(); for (var i = 0; i < e.changedTouches.length; i++) hit(Math.max(0, Math.min(3, Math.floor((e.changedTouches[i].clientX - r.left) / LW)))); });
      R.on(cv.cv, 'mousedown', function (e) { var r = cv.cv.getBoundingClientRect(); hit(Math.max(0, Math.min(3, Math.floor((e.clientX - r.left) / LW)))); });
      R.keys(function (k) { var m = { D: 0, F: 1, J: 2, K: 3, '1': 0, '2': 1, '3': 2, '4': 3, left: 0, down: 1, up: 2, right: 3 }[k]; if (m !== undefined) { hit(m); return true; } return false; });
      R.loop(function (dt) { if (!R.overlayOpen()) update(dt); draw(); });
      reset(); playing = false;
      R.overlay('🎵 Ritim', 'Notalar çembere geldiği anda o şeride dokun. Birden çok parmak kullanabilirsin. Tempo giderek artar; 10 nota kaçırırsan biter. Her 25 kombo bir can verir.<br><span class="small">Klavye: D F J K</span>', [{ label: 'Başla', fn: reset }]);
    }
  });

  // ---------------- Tünel ----------------
  R.register({
    id: 'tunel', name: 'Tünel', icon: '🌌', color: '#3d5afe', desc: 'Dönen tünelde engellerden kaç', cat: 'aksiyon',
    start: function (stage) {
      var sz = R.size(), W = Math.min(sz.w - 6, 460), H = Math.min(sz.h - 10, 600);
      var cv = R.canvas(W, H), ctx = cv.ctx; stage.appendChild(cv.cv);
      var SEG = 12, rings, ang, vang, dist, speed, playing, hold = 0, score, hue;
      function ring(z) {
        // her halkada bazı dilimler dolu (engel); en az 3 boşluk
        var lvl = Math.min(dist / 4000, 1), r = { z: z, s: [] }, n = 0;
        for (var i = 0; i < SEG; i++) { var f = Math.random() < 0.25 + lvl * 0.35; r.s.push(f); if (f) n++; }
        if (Math.random() < 0.35) for (i = 0; i < SEG; i++) r.s[i] = false;
        var start = R.rand(SEG); for (i = 0; i < 3; i++) r.s[(start + i) % SEG] = false;
        r.rot = Math.random() < lvl * 0.5 ? (Math.random() - 0.5) * 1.2 : 0;
        return r;
      }
      function reset() { rings = []; ang = 0; vang = 0; dist = 0; speed = 9; score = 0; playing = true; hue = 220; for (var z = 30; z < 160; z += 10) rings.push(ring(z)); }
      function update(dt) {
        if (!playing) return;
        vang += hold * 9 * dt; vang *= Math.pow(0.02, dt); ang += vang * dt;
        speed = 9 + dist / 300; dist += speed * dt * 10; score = Math.floor(dist / 10);
        R.status('Mesafe ' + score + '<br>Hız ' + Math.round(speed));
        hue = (220 + dist / 30) % 360;
        rings.forEach(function (r) { r.z -= speed * dt; r.off = (r.off || 0) + r.rot * dt; });
        var zc = Math.min(W, H) * 0.5 * 8 / Math.max(40, H / 2 - 45);
        rings.forEach(function (r0) {
          if (r0.done || r0.z > zc || !playing) return;
          r0.done = true;
          // oyuncu dilimi (ekranın altı = açı PI/2)
          var a = Math.PI / 2 - ang - (r0.off || 0), k = Math.floor((((a % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)) / (Math.PI * 2 / SEG));
          if (r0.s[k]) return over();
          R.beep(200 + (score % 7) * 30, 0.02, 'triangle', 0.015);
        });
        while (playing && rings.length && rings[0].z < 0.6) { rings.shift(); rings.push(ring(rings[rings.length - 1].z + 10)); }
      }
      function over() { playing = false; R.beep(90, 0.5, 'sawtooth', 0.06); var best = R.best('tunel', score); R.timeout(function () { R.overlay('Çarptın!', 'Mesafe: <b>' + score + '</b><br>En iyi: ' + best, [{ label: 'Tekrar', fn: reset }]); }, 400); }
      function draw() {
        ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
        var cx = W / 2, cy = H / 2, F = Math.min(W, H) * 0.5;
        for (var i = rings.length - 1; i >= 0; i--) {
          var r = rings[i], R1 = F * 8 / Math.max(r.z, 0.5), R2 = F * 8 / Math.max(r.z + 10, 0.5), L = Math.max(8, 55 - r.z * 0.35);
          for (var s = 0; s < SEG; s++) {
            var a0 = s / SEG * Math.PI * 2 + ang + (r.off || 0), a1 = a0 + Math.PI * 2 / SEG;
            ctx.beginPath(); ctx.arc(cx, cy, R1, a0, a1); ctx.arc(cx, cy, R2, a1, a0, true); ctx.closePath();
            if (r.s[s]) { ctx.fillStyle = 'hsl(' + hue + ',90%,' + L + '%)'; ctx.fill(); }
            else { ctx.strokeStyle = 'hsla(' + hue + ',60%,' + L + '%,.25)'; ctx.lineWidth = 1; ctx.stroke(); }
          }
        }
        // oyuncu
        var py = cy + F * 8 / 1.2 * 0.9; py = Math.min(py, H - 30);
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(cx, H - 60); ctx.lineTo(cx - 14, H - 30); ctx.lineTo(cx + 14, H - 30); ctx.closePath(); ctx.fill();
        ctx.fillStyle = 'hsl(' + hue + ',90%,60%)'; ctx.fillRect(cx - 4, H - 30, 8, 6 + Math.random() * 6);
      }
      function setHold(e) { var t = e.touches ? e.touches[0] : e; if (!t) { hold = 0; return; } var r = cv.cv.getBoundingClientRect(); hold = t.clientX - r.left < W / 2 ? 1 : -1; }
      R.on(cv.cv, 'touchstart', function (e) { e.preventDefault(); setHold(e); });
      R.on(cv.cv, 'touchmove', function (e) { e.preventDefault(); setHold(e); });
      R.on(cv.cv, 'touchend', function (e) { e.preventDefault(); setHold(e); });
      R.on(cv.cv, 'mousedown', setHold); R.on(cv.cv, 'mouseup', function () { hold = 0; });
      R.on(document, 'keydown', function (e) { if (e.keyCode === 37) hold = 1; if (e.keyCode === 39) hold = -1; });
      R.on(document, 'keyup', function (e) { if (e.keyCode === 37 || e.keyCode === 39) hold = 0; });
      R.loop(function (dt) { if (!R.overlayOpen()) update(dt); draw(); });
      reset(); playing = false;
      R.overlay('🌌 Tünel', 'Ekranın soluna ya da sağına basılı tut: tünel döner. Gemin hep altta; dolu dilimlere çarpma. Hız sürekli artar, ileride halkalar kendi kendine döner.', [{ label: 'Başla', fn: reset }]);
    }
  });

  // ---------------- Gece Yarışı (sahte 3D) ----------------
  R.register({
    id: 'yaris', name: 'Gece Yarışı', icon: '🏎️', color: '#ff1744', desc: 'Virajlı otoyolda trafiği geç', cat: 'aksiyon',
    start: function (stage) {
      var sz = R.size(), W = Math.min(sz.w - 6, 480), H = Math.min(sz.h - 10, 560);
      var cv = R.canvas(W, H), ctx = cv.ctx; stage.appendChild(cv.cv);
      var SEGL = 200, RW = 2200, CAM_H = 1100, DEPTH = 0.84, DRAW = 110;
      var segs, pos, px, speed, maxS = 12000, cars, steer = 0, gas = true, time, dist, playing, crashT, check, lap;
      function build() {
        segs = []; var curve = 0, hill = 0, len = 0, y = 0;
        function add(n, c, h) { for (var i = 0; i < n; i++) { y += h; segs.push({ c: c, y: y, i: segs.length, even: Math.floor(segs.length / 3) % 2 }); } }
        for (var k = 0; k < 40; k++) {
          var n = 30 + R.rand(60), c = R.rand(3) ? (Math.random() - 0.5) * 7 : 0, h = R.rand(2) ? (Math.random() - 0.5) * 60 : 0;
          add(n, c, h); add(n, c, -h);
        }
        void curve; void hill; void len;
      }
      function reset() {
        build(); pos = 0; px = 0; speed = 0; time = 45; dist = 0; playing = true; crashT = 0; check = 1; lap = 0;
        cars = []; for (var i = 0; i < 60; i++) cars.push({ z: (300 + i * 40 + R.rand(30)) * SEGL, x: [-0.6, 0, 0.6][R.rand(3)], v: 3000 + Math.random() * 3000, c: ['#2979ff', '#ffea00', '#00e676', '#fff', '#ff9100'][R.rand(5)] });
      }
      function seg(z) { return segs[Math.floor(z / SEGL) % segs.length]; }
      function update(dt) {
        if (!playing) return;
        var trackLen = segs.length * SEGL;
        time -= dt; if (time <= 0) { time = 0; return over(); }
        if (crashT > 0) { crashT -= dt; speed *= Math.pow(0.1, dt); }
        else { speed += (gas ? 5200 : -6000) * dt; }
        if (Math.abs(px) > 1) speed -= 9000 * dt; // çim
        speed = Math.max(0, Math.min(maxS, speed));
        var s = seg(pos), sp = speed / maxS;
        px += steer * dt * 1.5 * (0.3 + sp);
        px -= s.c * sp * sp * dt * 0.2;
        px = Math.max(-2.2, Math.min(2.2, px));
        pos += speed * dt; dist += speed * dt;
        if (pos >= trackLen) { pos -= trackLen; lap++; }
        if (dist / SEGL > check * 400) { check++; time += 20; flashT = 1.5; R.beep(880, 0.3, 'triangle', 0.05); }
        cars.forEach(function (c) {
          c.z += c.v * dt; if (c.z >= trackLen) c.z -= trackLen;
          var dz = c.z - pos; if (dz < -trackLen / 2) dz += trackLen;
          if (crashT <= 0 && dz > 0 && dz < 220 && Math.abs(c.x - px) < 0.42 && speed > c.v) { speed = c.v * 0.5; crashT = 0.7; R.beep(80, 0.3, 'sawtooth', 0.06); }
        });
        R.status('⏱ ' + Math.ceil(time) + ' · ' + Math.floor(dist / SEGL / 10) + ' m<br>' + Math.round(speed / 50) + ' km/s');
      }
      var flashT = 0;
      function over() { playing = false; var sc = Math.floor(dist / SEGL / 10), best = R.best('yaris', sc); R.overlay('Süre doldu', 'Gidilen: <b>' + sc + ' m</b><br>En iyi: ' + best, [{ label: 'Tekrar', fn: reset }]); }
      function project(wx, wy, wz, camX, camY, camZ) {
        var sc = DEPTH / Math.max(wz - camZ, 1);
        return { x: Math.round(W / 2 + sc * (wx - camX) * W / 2), y: Math.round(H / 2 - sc * (wy - camY) * H / 2), w: Math.round(sc * RW * W / 2), s: sc };
      }
      function draw(dt) {
        flashT = Math.max(0, flashT - (dt || 0));
        var g = ctx.createLinearGradient(0, 0, 0, H / 2); g.addColorStop(0, '#0d0221'); g.addColorStop(1, '#4a148c');
        ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#ff6e40'; ctx.beginPath(); ctx.arc(W / 2 - seg(pos).c * 20, H * 0.46, W * 0.12, Math.PI, 0); ctx.fill();
        ctx.fillStyle = '#1a0b2e'; for (var m = 0; m < 8; m++) { ctx.beginPath(); ctx.moveTo(m * W / 7 - 40, H / 2); ctx.lineTo(m * W / 7 + 20, H * 0.36 + (m % 3) * 10); ctx.lineTo(m * W / 7 + 80, H / 2); ctx.fill(); }
        var base = seg(pos), baseI = base.i, pct = (pos % SEGL) / SEGL;
        var camY = CAM_H + base.y, x = 0, dx = -base.c * pct, maxY = H, clip = [], drawn = [];
        var trackLen = segs.length * SEGL;
        for (var n = 0; n < DRAW; n++) {
          var s = segs[(baseI + n) % segs.length], loop = (baseI + n) >= segs.length ? trackLen : 0;
          var s2 = segs[(baseI + n + 1) % segs.length];
          var p1 = project(px * RW - x, s.y, s.i * SEGL + loop, 0, camY, pos);
          var p2 = project(px * RW - x - dx, s2.y, (s.i + 1) * SEGL + loop, 0, camY, pos);
          p1.x = W - p1.x; p2.x = W - p2.x;
          x += dx; dx += s.c;
          clip[n] = maxY;
          if (p2.y >= maxY || p1.y <= p2.y - 0.5) continue;
          var fog = Math.min(1, n / DRAW);
          ctx.fillStyle = s.even ? '#1b5e20' : '#145218'; ctx.fillRect(0, p2.y, W, p1.y - p2.y + 1);
          quad(p1.x, p1.y, p1.w * 1.2, p2.x, p2.y, p2.w * 1.2, s.even ? '#e0e0e0' : '#d50000');
          quad(p1.x, p1.y, p1.w, p2.x, p2.y, p2.w, s.even ? '#424242' : '#3d3d3d');
          if (s.even) { quad(p1.x - p1.w * 0.33, p1.y, p1.w * 0.02, p2.x - p2.w * 0.33, p2.y, p2.w * 0.02, '#fff'); quad(p1.x + p1.w * 0.33, p1.y, p1.w * 0.02, p2.x + p2.w * 0.33, p2.y, p2.w * 0.02, '#fff'); }
          if (fog > 0.4) { ctx.fillStyle = 'rgba(40,10,70,' + (fog - 0.4) * 1.4 + ')'; ctx.fillRect(0, p2.y, W, p1.y - p2.y + 1); }
          s.sx = p1.x; s.sy = p1.y; s.sw = p1.w; s.n = n; drawn.push(s);
          maxY = p2.y;
        }
        // arabalar (uzaktan yakına)
        var vis = [];
        cars.forEach(function (c) { var dz = c.z - pos; if (dz < 0) dz += trackLen; if (dz > 0 && dz < DRAW * SEGL) vis.push({ c: c, dz: dz }); });
        vis.sort(function (a, b) { return b.dz - a.dz; });
        vis.forEach(function (v) {
          var s = seg(v.c.z); if (s.n === undefined || s.sw === undefined) return;
          var w = s.sw * 0.28, h = w * 0.55, cx = s.sx + s.sw * v.c.x, cy = s.sy;
          if (cy > clip[s.n] + 2 || w < 2) return;
          ctx.fillStyle = v.c.c; ctx.fillRect(cx - w / 2, cy - h, w, h);
          ctx.fillStyle = '#ff1744'; ctx.fillRect(cx - w / 2 + 2, cy - h * 0.45, w * 0.18, h * 0.18); ctx.fillRect(cx + w / 2 - 2 - w * 0.18, cy - h * 0.45, w * 0.18, h * 0.18);
        });
        drawn.forEach(function (s) { s.n = undefined; });
        // oyuncu arabası
        var bw = W * 0.2, bh = bw * 0.5, bx = W / 2 - bw / 2 + steer * 4, by = H - bh - 12 + (Math.abs(px) > 1 && speed > 0 ? Math.random() * 3 : 0);
        ctx.fillStyle = crashT > 0 && Math.floor(crashT * 10) % 2 ? '#fff' : '#ff1744'; ctx.fillRect(bx, by, bw, bh);
        ctx.fillStyle = '#212121'; ctx.fillRect(bx + bw * 0.15, by - bh * 0.4, bw * 0.7, bh * 0.45);
        ctx.fillStyle = '#ffeb3b'; ctx.fillRect(bx + 3, by + bh * 0.3, bw * 0.15, bh * 0.2); ctx.fillRect(bx + bw - 3 - bw * 0.15, by + bh * 0.3, bw * 0.15, bh * 0.2);
        ctx.fillStyle = '#000'; ctx.fillRect(bx - 4, by + bh - 6, 10, 10); ctx.fillRect(bx + bw - 6, by + bh - 6, 10, 10);
        if (flashT > 0) { ctx.fillStyle = '#ffeb3b'; ctx.font = 'bold 24px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('KONTROL NOKTASI +20 sn', W / 2, H * 0.3); }
      }
      function quad(x1, y1, w1, x2, y2, w2, c) { ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(x1 - w1, y1); ctx.lineTo(x2 - w2, y2); ctx.lineTo(x2 + w2, y2); ctx.lineTo(x1 + w1, y1); ctx.closePath(); ctx.fill(); }
      function setSteer(e) {
        var t = e.touches, r = cv.cv.getBoundingClientRect(), L = false, Rr = false, B = false;
        if (t) for (var i = 0; i < t.length; i++) { var xx = t[i].clientX - r.left, yy = t[i].clientY - r.top; if (yy > H * 0.82 && xx > W * 0.35 && xx < W * 0.65) B = true; else if (xx < W / 2) L = true; else Rr = true; }
        steer = L && !Rr ? -1 : Rr && !L ? 1 : 0; gas = !B;
      }
      R.on(cv.cv, 'touchstart', function (e) { e.preventDefault(); setSteer(e); });
      R.on(cv.cv, 'touchmove', function (e) { e.preventDefault(); setSteer(e); });
      R.on(cv.cv, 'touchend', function (e) { e.preventDefault(); setSteer(e); });
      R.on(document, 'keydown', function (e) { if (e.keyCode === 37) steer = -1; if (e.keyCode === 39) steer = 1; if (e.keyCode === 40) gas = false; });
      R.on(document, 'keyup', function (e) { if (e.keyCode === 37 || e.keyCode === 39) steer = 0; if (e.keyCode === 40) gas = true; });
      R.loop(function (dt) { if (!R.overlayOpen()) update(dt); draw(dt); });
      reset(); playing = false;
      R.overlay('🏎️ Gece Yarışı', 'Gaz otomatik. Ekranın soluna/sağına basarak direksiyonu çevir, alt ortaya basarak fren yap. Çimde yavaşlarsın, arabalara çarpma. Her kontrol noktası +20 saniye.', [{ label: 'Başla', fn: reset }]);
    }
  });
})();
