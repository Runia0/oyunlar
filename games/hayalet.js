// Hayalet Kovalamaca — labirentte noktaları ye, hayaletlerden kaç
(function () {
  'use strict';
  var MAP = [
    '###################',
    '#o.......#.......o#',
    '#.##.###.#.###.##.#',
    '#.................#',
    '#.##.#.#####.#.##.#',
    '#....#...#...#....#',
    '####.### # ###.####',
    '   #.#   G   #.#   ',
    '####.# ##-## #.####',
    '    .  #GGG#  .    ',
    '####.# ##### #.####',
    '   #.#       #.#   ',
    '####.# ##### #.####',
    '#........#........#',
    '#.##.###.#.###.##.#',
    '#o.#.....P.....#.o#',
    '##.#.#.#####.#.#.##',
    '#....#...#...#....#',
    '#.######.#.######.#',
    '#.................#',
    '###################'
  ];
  R.register({
    id: 'hayalet', name: 'Hayalet Kovalamaca', icon: '👻', color: '#ffeb3b', desc: 'Noktaları ye, hayaletlerden kaç', cat: 'aksiyon',
    start: function (stage) {
      var sz = R.size(), C = 19, Rw = 21;
      var cs = Math.floor(Math.min((sz.w - 6) / C, (sz.h - 70) / Rw));
      var W = cs * C, H = cs * Rw;
      var cv = R.canvas(W, H), ctx = cv.ctx;
      stage.appendChild(cv.cv);
      var grid, dots, pac, ghosts, score, lives, level, fright, playing, want, mouth = 0, deathT;
      var DIR = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
      var COL = ['#ff5252', '#ff80ab', '#40c4ff', '#ffab40'];

      function wall(x, y) { if (x < 0 || x >= C) return false; var c = grid[y] && grid[y][x]; return c === '#' || c === '-' || c === undefined; }
      function load() {
        grid = []; dots = 0; ghosts = [];
        for (var y = 0; y < Rw; y++) {
          grid.push(MAP[y].split(''));
          for (var x = 0; x < C; x++) {
            var c = grid[y][x];
            if (c === '.' || c === 'o') dots++;
            if (c === 'P') { pac = { x: x, y: y, fx: x, fy: y, d: 'left', p: 0 }; grid[y][x] = ' '; }
            if (c === 'G') { ghosts.push({ x: x, y: y, sx: x, sy: y, fx: x, fy: y, d: 'up', p: 0, c: COL[ghosts.length], wait: ghosts.length * 2.5, dead: false }); grid[y][x] = ' '; }
          }
        }
      }
      function resetPos() {
        pac.x = 9; pac.y = 15; pac.p = 0; pac.d = 'left'; want = 'left';
        ghosts.forEach(function (g, i) { g.x = g.sx; g.y = g.sy; g.p = 0; g.dead = false; g.wait = i * 2.5; });
        fright = 0; deathT = 0;
      }
      function newGame() { score = 0; lives = 3; level = 1; load(); resetPos(); playing = true; status(); }
      function status() { R.status('Skor ' + score + '<br>♥' + lives + ' · Sv ' + level); }
      function canGo(o, d, ghost) {
        var v = DIR[d], nx = o.x + v[0], ny = o.y + v[1];
        if (nx < 0 || nx >= C) return true; // tünel
        var c = grid[ny][nx];
        if (c === '-') return ghost && (o.dead || o.y > 7);
        return c !== '#';
      }
      function step(o, speed, dt, choose) {
        var gh = o !== pac;
        if (o.p === 0 && !canGo(o, o.d, gh)) { choose(o); if (!canGo(o, o.d, gh)) return; }
        o.p += speed * dt;
        while (o.p >= 1) {
          o.p -= 1;
          var v = DIR[o.d]; o.x += v[0]; o.y += v[1];
          if (o.x < 0) o.x = C - 1; if (o.x >= C) o.x = 0;
          choose(o);
          if (!canGo(o, o.d, o !== pac)) { o.p = 0; break; }
        }
      }
      var OPP = { up: 'down', down: 'up', left: 'right', right: 'left' };
      function ghostChoose(g, i) {
        return function () {
          var tx, ty;
          if (g.dead) { tx = 9; ty = 9; if (g.x === 9 && (g.y === 9 || g.y === 8)) { g.dead = false; } }
          else if (fright > 0) { tx = R.rand(C); ty = R.rand(Rw); }
          else if (i === 0) { tx = pac.x; ty = pac.y; }
          else if (i === 1) { tx = pac.x + DIR[pac.d][0] * 4; ty = pac.y + DIR[pac.d][1] * 4; }
          else if (i === 2) { tx = pac.x * 2 - ghosts[0].x; ty = pac.y * 2 - ghosts[0].y; }
          else { var dd = Math.abs(g.x - pac.x) + Math.abs(g.y - pac.y); if (dd > 8) { tx = pac.x; ty = pac.y; } else { tx = 0; ty = Rw; } }
          if (g.y >= 8 && g.y <= 9 && g.x >= 7 && g.x <= 11 && !g.dead) { tx = 9; ty = 5; }
          var best = null, bd = 1e9;
          ['up', 'left', 'down', 'right'].forEach(function (d) {
            if (d === OPP[g.d] || !canGo(g, d, true)) return;
            var nx = g.x + DIR[d][0], ny = g.y + DIR[d][1], dist = (nx - tx) * (nx - tx) + (ny - ty) * (ny - ty);
            if (dist < bd) { bd = dist; best = d; }
          });
          if (!best) best = OPP[g.d];
          g.d = best;
        };
      }
      function update(dt) {
        if (!playing) return;
        if (deathT > 0) { deathT -= dt; if (deathT <= 0) { if (lives <= 0) over(); else resetPos(); } return; }
        mouth += dt * 10;
        if (want === OPP[pac.d] && pac.p > 0) { var v0 = DIR[pac.d]; pac.x += v0[0]; pac.y += v0[1]; if (pac.x < 0) pac.x = C - 1; if (pac.x >= C) pac.x = 0; pac.p = 1 - pac.p; pac.d = want; }
        fright = Math.max(0, fright - dt);
        step(pac, 6.5 + level * 0.3, dt, function (o) {
          if (canGo(o, want, false)) o.d = want;
          var c = grid[o.y][o.x];
          if (c === '.') { grid[o.y][o.x] = ' '; score += 10; dots--; if (Math.random() < 0.3) R.beep(520, 0.02, 'square', 0.015); }
          if (c === 'o') { grid[o.y][o.x] = ' '; score += 50; dots--; fright = Math.max(3, 8 - level); ghosts.forEach(function (g) { if (!g.dead) g.d = OPP[g.d]; }); R.beep(220, 0.2, 'triangle', 0.04); }
          status();
        });
        ghosts.forEach(function (g, i) {
          if (g.wait > 0) { g.wait -= dt; return; }
          var sp = g.dead ? 12 : fright > 0 ? 3.5 : 5.5 + level * 0.4;
          step(g, sp, dt, ghostChoose(g, i));
          var gx = g.x + DIR[g.d][0] * g.p, gy = g.y + DIR[g.d][1] * g.p, px = pac.x + DIR[pac.d][0] * pac.p, py = pac.y + DIR[pac.d][1] * pac.p;
          if (!g.dead && Math.abs(gx - px) < 0.6 && Math.abs(gy - py) < 0.6) {
            if (fright > 0) { g.dead = true; score += 200; R.beep(900, 0.15, 'triangle', 0.05); status(); }
            else { lives--; deathT = 1.2; R.beep(90, 0.6, 'sawtooth', 0.06); status(); }
          }
        });
        if (dots <= 0) { level++; R.beep(990, 0.3, 'triangle', 0.05); load(); resetPos(); status(); }
      }
      function over() {
        playing = false;
        var best = R.best('hayalet', score);
        R.overlay('Yakalandın!', 'Skor: <b>' + score + '</b> · Seviye ' + level + '<br>En iyi: ' + best, [{ label: 'Tekrar', fn: newGame }]);
      }
      function draw() {
        ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
        for (var y = 0; y < Rw; y++) for (var x = 0; x < C; x++) {
          var c = grid[y][x];
          if (c === '#') { ctx.fillStyle = '#1a237e'; ctx.fillRect(x * cs + 1, y * cs + 1, cs - 2, cs - 2); }
          else if (c === '-') { ctx.fillStyle = '#f8bbd0'; ctx.fillRect(x * cs, y * cs + cs / 2 - 1, cs, 2); }
          else if (c === '.') { ctx.fillStyle = '#ffe0b2'; ctx.fillRect(x * cs + cs / 2 - 1.5, y * cs + cs / 2 - 1.5, 3, 3); }
          else if (c === 'o' && Math.floor(mouth) % 2) { ctx.fillStyle = '#ffe0b2'; ctx.beginPath(); ctx.arc(x * cs + cs / 2, y * cs + cs / 2, cs * 0.3, 0, 7); ctx.fill(); }
        }
        var px = (pac.x + DIR[pac.d][0] * pac.p + 0.5) * cs, py = (pac.y + DIR[pac.d][1] * pac.p + 0.5) * cs;
        var ang = { right: 0, down: Math.PI / 2, left: Math.PI, up: -Math.PI / 2 }[pac.d], m = deathT > 0 ? (1.2 - deathT) * 2.6 : Math.abs(Math.sin(mouth)) * 0.7;
        ctx.fillStyle = '#ffeb3b'; ctx.beginPath(); ctx.moveTo(px, py); ctx.arc(px, py, cs * 0.45, ang + m / 2, ang + Math.PI * 2 - m / 2); ctx.fill();
        if (deathT > 0) return;
        ghosts.forEach(function (g) {
          var gx = (g.x + DIR[g.d][0] * g.p + 0.5) * cs, gy = (g.y + DIR[g.d][1] * g.p + 0.5) * cs, r = cs * 0.45;
          if (!g.dead) {
            ctx.fillStyle = fright > 0 ? (fright < 2 && Math.floor(fright * 6) % 2 ? '#fff' : '#3949ab') : g.c;
            ctx.beginPath(); ctx.arc(gx, gy - r * 0.15, r, Math.PI, 0); ctx.lineTo(gx + r, gy + r);
            for (var k = 0; k < 3; k++) { ctx.lineTo(gx + r - (k + 0.5) * r * 2 / 3, gy + r * 0.6); ctx.lineTo(gx + r - (k + 1) * r * 2 / 3, gy + r); }
            ctx.closePath(); ctx.fill();
          }
          ctx.fillStyle = '#fff'; ctx.fillRect(gx - r * 0.55, gy - r * 0.45, r * 0.4, r * 0.45); ctx.fillRect(gx + r * 0.15, gy - r * 0.45, r * 0.4, r * 0.45);
          ctx.fillStyle = '#1a237e'; var dx = DIR[g.d][0] * r * 0.12, dy = DIR[g.d][1] * r * 0.12;
          ctx.fillRect(gx - r * 0.45 + dx, gy - r * 0.3 + dy, r * 0.2, r * 0.22); ctx.fillRect(gx + r * 0.25 + dx, gy - r * 0.3 + dy, r * 0.2, r * 0.22);
        });
      }
      R.swipe(cv.cv, function (d) { want = d; });
      R.keys(function (k) { if (DIR[k]) { want = k; return true; } return false; });
      R.loop(function (dt) { if (!R.overlayOpen()) update(dt); draw(); });
      newGame(); playing = false;
      R.overlay('👻 Hayalet Kovalamaca', 'Kaydırarak yön ver. Tüm noktaları ye. Büyük noktalar hayaletleri bir süre korkutur, o sırada onları yiyebilirsin. Kenarlardaki tünelden geçebilirsin.', [{ label: 'Başla', fn: newGame }]);
    }
  });
})();
