// Ters Labirent — topu değil labirenti döndür. 200 bölüm, her bölüm çözülebilir olarak üretilir.
(function () {
  'use strict';

  var TOTAL = 200, PER_PAGE = 30;
  // Yerçekimi yönleri (labirent koordinatında): aşağı, sağ, yukarı, sol
  var DIRS = [[0, 1], [1, 0], [0, -1], [-1, 0]];
  var WALL = [4, 2, 1, 8]; // her yön için duvar biti: S, E, N, W
  var N_ = 1, E_ = 2, S_ = 4, W_ = 8;

  var WORLDS = [
    { name: 'Taş Bahçe', from: 1, wall: '#ff9f45', bg: '#1d1712', floor: '#241d17' },
    { name: 'Buz Mağarası', from: 26, wall: '#6fe3f2', bg: '#0f1a1f', floor: '#132229' },
    { name: 'Orman', from: 51, wall: '#8bd48f', bg: '#111a12', floor: '#162217' },
    { name: 'Lav', from: 76, wall: '#ff6a4d', bg: '#1f0f0c', floor: '#2a1410' },
    { name: 'Gece', from: 101, wall: '#c08bff', bg: '#140f1f', floor: '#1b1429' },
    { name: 'Altın', from: 126, wall: '#ffd54f', bg: '#1c170b', floor: '#251e0e' },
    { name: 'Kaos', from: 151, wall: '#f4ece4', bg: '#121212', floor: '#1a1a1a' }
  ];
  function world(lv) {
    var w = WORLDS[0];
    for (var i = 0; i < WORLDS.length; i++) if (lv >= WORLDS[i].from) w = WORLDS[i];
    return w;
  }

  // Tohumlu rastgele sayı: aynı bölüm her zaman aynı labirenti üretir
  function rng(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul ? Math.imul(t ^ (t >>> 15), t | 1) : ((t ^ (t >>> 15)) * (t | 1)) >>> 0;
      t ^= t + (Math.imul ? Math.imul(t ^ (t >>> 7), t | 61) : ((t ^ (t >>> 7)) * (t | 61)) >>> 0);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // ---------- Bölüm üretici ----------
  function makeMaze(n, rand, braid) {
    var cells = [], i, x, y;
    for (i = 0; i < n * n; i++) cells.push(15);
    var seen = [], stack = [0];
    for (i = 0; i < n * n; i++) seen.push(false);
    seen[0] = true;
    while (stack.length) {
      var cur = stack[stack.length - 1];
      x = cur % n; y = Math.floor(cur / n);
      var opts = [];
      for (var d = 0; d < 4; d++) {
        var nx = x + DIRS[d][0], ny = y + DIRS[d][1];
        if (nx >= 0 && ny >= 0 && nx < n && ny < n && !seen[ny * n + nx]) opts.push(d);
      }
      if (!opts.length) { stack.pop(); continue; }
      var dd = opts[Math.floor(rand() * opts.length)];
      var nxt = (y + DIRS[dd][1]) * n + (x + DIRS[dd][0]);
      cells[cur] &= ~WALL[dd];
      cells[nxt] &= ~WALL[(dd + 2) % 4];
      seen[nxt] = true;
      stack.push(nxt);
    }
    // bazı iç duvarları kaldırarak döngüler oluştur (kayma yolları uzar)
    var tries = Math.floor(n * n * braid);
    for (i = 0; i < tries; i++) {
      x = Math.floor(rand() * n); y = Math.floor(rand() * n);
      var d2 = Math.floor(rand() * 4);
      var ax = x + DIRS[d2][0], ay = y + DIRS[d2][1];
      if (ax < 0 || ay < 0 || ax >= n || ay >= n) continue;
      cells[y * n + x] &= ~WALL[d2];
      cells[ay * n + ax] &= ~WALL[(d2 + 2) % 4];
    }
    return cells;
  }

  // Top, yerçekimi yönünde duvara (ya da dikene) kadar kayar
  function slide(L, pos, g) {
    var n = L.n, path = [pos], p = pos;
    while (true) {
      if (L.spikes[p] && p !== pos) return { path: path, end: p, dead: true };
      if (L.cells[p] & WALL[g]) break;
      var x = p % n + DIRS[g][0], y = Math.floor(p / n) + DIRS[g][1];
      p = y * n + x;
      path.push(p);
    }
    return { path: path, end: p, dead: !!L.spikes[p] && p !== pos };
  }

  function build(lv) {
    var n = Math.min(5 + Math.floor((lv - 1) / 10), 16);
    var target = Math.min(2 + Math.floor((lv - 1) / 6), 30);
    var spikeCount = lv < 20 ? 0 : Math.min(1 + Math.floor((lv - 20) / 12), 14);
    var best = null;
    for (var attempt = 0; attempt < 40; attempt++) {
      var rand = rng(lv * 7919 + attempt * 104729 + 17);
      var L = { n: n, cells: makeMaze(n, rand, 0.12 + rand() * 0.1), spikes: {} };
      var start = Math.floor(rand() * n * n);
      for (var s = 0; s < spikeCount; s++) {
        var sp = Math.floor(rand() * n * n);
        if (sp !== start) L.spikes[sp] = true;
      }
      // başlangıç: top aşağı düşüp yerleşir
      var first = slide(L, start, 0);
      if (first.dead) continue;
      var startPos = first.end;
      // durum: (konum, yerçekimi). Hamleler: saat yönünde ya da tersine çevirme
      var key = function (p, g) { return p * 4 + g; };
      var dist = {}, q = [[startPos, 0]], exitDepth = {}, blocked = {};
      dist[key(startPos, 0)] = 0;
      first.path.forEach(function (c) { blocked[c] = true; });
      while (q.length) {
        var st = q.shift(), d0 = dist[key(st[0], st[1])];
        for (var r = -1; r <= 1; r += 2) {
          var g2 = (st[1] + r + 4) % 4;
          var res = slide(L, st[0], g2);
          // dikene çarpmadan önce geçilen hücreler de çıkış olabilir
          var upto = res.dead ? res.path.length - 1 : res.path.length;
          for (var k = 1; k < upto; k++) {
            var c = res.path[k];
            if (!blocked[c] && exitDepth[c] === undefined) exitDepth[c] = d0 + 1;
          }
          if (res.dead) continue;
          var kk = key(res.end, g2);
          if (dist[kk] === undefined) { dist[kk] = d0 + 1; q.push([res.end, g2]); }
        }
      }
      // hedef zorluğa en yakın çıkışı seç
      var pick = -1, pd = -1, score = 1e9;
      for (var cell in exitDepth) {
        if (!exitDepth.hasOwnProperty(cell)) continue;
        var dep = exitDepth[cell];
        var sc = Math.abs(dep - target) + (dep < target ? 0.5 : 0);
        if (sc < score) { score = sc; pick = +cell; pd = dep; }
      }
      if (pick < 0) continue;
      var cand = { lv: lv, n: n, cells: L.cells, spikes: L.spikes, start: startPos, exit: pick, par: pd };
      if (!best || Math.abs(pd - target) < Math.abs(best.par - target)) best = cand;
      if (pd >= target) break;
    }
    return best;
  }

  R._tersBuild = build; // test için

  R.register({
    id: 'ters', name: 'Ters Labirent', icon: '🌀', color: '#6fe3f2', desc: 'Labirenti döndür',
    bestText: function () {
      var u = R.store.get('ters.unlocked', 1);
      return u > 1 ? 'Bölüm ' + Math.min(u, TOTAL) + '/' + TOTAL : '';
    },
    start: function (stage) {
      var sz = R.size();
      var unlocked = R.store.get('ters.unlocked', 1);
      var stars = R.store.get('ters.stars', {});
      var L, pos, g, angle, moves, busy, page;

      var S = Math.floor(Math.min(sz.w - 30, sz.h - 130, 440));
      var wrap = R.el('div', 'tl-wrap');
      wrap.style.width = wrap.style.height = S + 'px';
      var board = R.el('div', 'tl-board');
      board.style.width = board.style.height = S + 'px';
      var cv = R.canvas(S, S);
      board.appendChild(cv.cv);
      var ball = R.el('div', 'tl-ball', '<i></i>');
      board.appendChild(ball);
      wrap.appendChild(board);
      var ctrl = R.el('div', 'row mt');
      var bL = R.el('button', 'btn ghost tl-rot', '↺');
      var bRe = R.el('button', 'btn sm ghost', '⟲ Baştan');
      var bLv = R.el('button', 'btn sm ghost', '☰ Bölümler');
      var bR = R.el('button', 'btn ghost tl-rot', '↻');
      ctrl.appendChild(bL); ctrl.appendChild(bRe); ctrl.appendChild(bLv); ctrl.appendChild(bR);
      var hint = R.el('div', 'muted mt', 'Kaydır ya da ↺ ↻ ile labirenti döndür, topu çıkışa düşür');
      var picker = R.el('div', 'tl-picker');
      picker.style.display = 'none';
      stage.appendChild(wrap); stage.appendChild(ctrl); stage.appendChild(hint); stage.appendChild(picker);

      var cs, ballSize;

      function setRot(deg, animate) {
        var v = 'rotate(' + deg + 'deg)';
        board.style.webkitTransition = board.style.transition = animate ? '' : 'none';
        board.style.webkitTransform = v;
        board.style.transform = v;
      }
      function ballAt(p, dur, ease) {
        var x = (p % L.n) * cs + (cs - ballSize) / 2, y = Math.floor(p / L.n) * cs + (cs - ballSize) / 2;
        var t = dur ? ('-webkit-transform ' + dur + 's ' + (ease || 'ease-in')) : 'none';
        ball.style.webkitTransition = t;
        ball.style.transition = dur ? ('transform ' + dur + 's ' + (ease || 'ease-in')) : 'none';
        R.setTransform(ball, x, y);
      }

      function draw() {
        var ctx = cv.ctx, n = L.n, W = world(L.lv);
        cs = S / n;
        ctx.fillStyle = W.bg; ctx.fillRect(0, 0, S, S);
        ctx.fillStyle = W.floor;
        for (var i = 0; i < n * n; i++) if ((i % n + Math.floor(i / n)) % 2) ctx.fillRect((i % n) * cs, Math.floor(i / n) * cs, cs, cs);
        // çıkış
        var ex = (L.exit % n + 0.5) * cs, ey = (Math.floor(L.exit / n) + 0.5) * cs;
        var grd = ctx.createRadialGradient(ex, ey, 1, ex, ey, cs * 0.55);
        grd.addColorStop(0, '#000'); grd.addColorStop(0.55, '#000'); grd.addColorStop(1, 'rgba(61,255,140,0)');
        ctx.fillStyle = 'rgba(61,255,140,.35)';
        ctx.beginPath(); ctx.arc(ex, ey, cs * 0.42, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = grd;
        ctx.beginPath(); ctx.arc(ex, ey, cs * 0.36, 0, Math.PI * 2); ctx.fill();
        // dikenler
        for (var sp in L.spikes) {
          if (!L.spikes.hasOwnProperty(sp)) continue;
          var sx = (sp % n) * cs, sy = Math.floor(sp / n) * cs, m = cs * 0.18;
          ctx.fillStyle = '#ff4d4d';
          for (var k = 0; k < 4; k++) {
            ctx.save();
            ctx.translate(sx + cs / 2, sy + cs / 2);
            ctx.rotate(k * Math.PI / 2);
            ctx.beginPath(); ctx.moveTo(-cs / 2 + m, -cs / 2 + m); ctx.lineTo(0, -cs * 0.05); ctx.lineTo(cs / 2 - m, -cs / 2 + m); ctx.closePath(); ctx.fill();
            ctx.restore();
          }
        }
        // duvarlar
        var t = Math.max(2, cs * 0.13);
        ctx.strokeStyle = W.wall; ctx.lineWidth = t; ctx.lineCap = 'round';
        ctx.beginPath();
        for (i = 0; i < n * n; i++) {
          var x0 = (i % n) * cs, y0 = Math.floor(i / n) * cs, c = L.cells[i];
          if (c & N_) { ctx.moveTo(x0, y0); ctx.lineTo(x0 + cs, y0); }
          if (c & W_) { ctx.moveTo(x0, y0); ctx.lineTo(x0, y0 + cs); }
          if ((c & E_) && i % n === n - 1) { ctx.moveTo(x0 + cs, y0); ctx.lineTo(x0 + cs, y0 + cs); }
          if ((c & S_) && Math.floor(i / n) === n - 1) { ctx.moveTo(x0, y0 + cs); ctx.lineTo(x0 + cs, y0 + cs); }
        }
        ctx.stroke();
        // dış çerçeve
        ctx.lineWidth = t * 1.6; ctx.strokeRect(t * 0.8, t * 0.8, S - t * 1.6, S - t * 1.6);
        ballSize = Math.max(8, cs * 0.56);
        ball.style.width = ball.style.height = ballSize + 'px';
      }

      function status() {
        R.status('Bölüm ' + L.lv + '<br>Hamle ' + moves + '/' + L.par);
      }

      function load(lv) {
        lv = Math.max(1, Math.min(lv, TOTAL));
        picker.style.display = 'none';
        wrap.style.display = ''; ctrl.style.display = ''; hint.style.display = '';
        L = build(lv);
        R.store.set('ters.last', lv);
        pos = L.start; g = 0; angle = 0; moves = 0; busy = false;
        draw();
        setRot(0, false);
        ball.className = 'tl-ball';
        ballAt(pos, 0);
        status();
        hint.innerHTML = world(lv).name + ' · ' + (lv === 1 ? 'Kaydır ya da ↺ ↻ ile labirenti döndür' : 'Topu yeşil çıkışa düşür');
      }

      function turn(dir) {
        if (busy || R.overlayOpen() || picker.style.display !== 'none') return;
        busy = true;
        moves++;
        g = (g + dir + 4) % 4;
        angle += dir * 90;
        setRot(angle, true);
        R.beep(dir > 0 ? 330 : 290, 0.06, 'triangle', 0.03);
        status();
        R.timeout(function () { roll(); }, 330);
      }

      function roll() {
        var res = slide(L, pos, g);
        var path = res.path, end = res.end, win = false;
        var ei = path.indexOf(L.exit);
        if (ei > 0) { path = path.slice(0, ei + 1); end = L.exit; win = true; }
        var cells = path.length - 1;
        if (!cells) { busy = false; return; }
        var dur = Math.min(0.55, 0.09 + Math.sqrt(cells) * 0.09);
        ballAt(end, dur, 'cubic-bezier(.45,0,.9,.6)');
        pos = end;
        R.timeout(function () {
          if (win) { finish(); return; }
          if (res.dead) { die(); return; }
          R.beep(140, 0.05, 'square', 0.04);
          busy = false;
        }, dur * 1000 + 20);
      }

      function die() {
        ball.className = 'tl-ball pop';
        R.beep(110, 0.35, 'sawtooth', 0.06);
        R.timeout(function () {
          R.overlay('Dikene çarptın! 💥', 'Kırmızı dikenlerden uzak dur.', [
            { label: 'Tekrar Dene', fn: function () { load(L.lv); } }
          ]);
        }, 450);
      }

      function finish() {
        ball.className = 'tl-ball sink';
        var st = moves <= L.par ? 3 : moves <= L.par + 2 ? 2 : 1;
        var key = String(L.lv);
        if (!stars[key] || stars[key] < st) { stars[key] = st; R.store.set('ters.stars', stars); }
        if (L.lv + 1 > unlocked) { unlocked = Math.min(L.lv + 1, TOTAL); R.store.set('ters.unlocked', unlocked); }
        R.best('ters', L.lv);
        R.beep(660, 0.1, 'triangle', 0.05);
        R.timeout(function () { R.beep(880, 0.18, 'triangle', 0.05); }, 110);
        var starTxt = '<span class="tl-stars">' + '★★★'.slice(0, st) + '<span>' + '★★★'.slice(0, 3 - st) + '</span></span>';
        var last = L.lv >= TOTAL;
        var newWorld = !last && world(L.lv + 1) !== world(L.lv);
        R.timeout(function () {
          R.overlay(last ? 'Hepsini bitirdin! 🏆' : 'Bölüm ' + L.lv + ' tamam!',
            starTxt + '<br>' + moves + ' hamle · Hedef ' + L.par +
            (newWorld ? '<br><b>Yeni dünya açıldı: ' + world(L.lv + 1).name + '</b>' : ''),
            last ? [{ label: 'Bölümler', fn: showPicker }] : [
              { label: '⟲ Tekrar', ghost: true, fn: function () { load(L.lv); } },
              { label: 'Sonraki ›', fn: function () { load(L.lv + 1); } }
            ]);
        }, 500);
      }

      function showPicker(p) {
        page = typeof p === 'number' ? p : Math.floor((Math.min(unlocked, TOTAL) - 1) / PER_PAGE);
        wrap.style.display = 'none'; ctrl.style.display = 'none'; hint.style.display = 'none';
        picker.style.display = '';
        picker.innerHTML = '';
        var from = page * PER_PAGE + 1, to = Math.min(from + PER_PAGE - 1, TOTAL);
        var head = R.el('div', 'tl-ph', world(from).name + (world(to) !== world(from) ? ' / ' + world(to).name : '') +
          ' <span>' + from + '–' + to + '</span>');
        picker.appendChild(head);
        var grid = R.el('div', 'tl-grid');
        var bw = Math.floor(Math.min((sz.w - 30) / 6, 52));
        grid.style.maxWidth = (bw * 6 + 2) + 'px';
        for (var i = from; i <= to; i++) {
          var b = R.el('button', 'tl-lv' + (i > unlocked ? ' locked' : ''));
          b.style.width = b.style.height = (bw - 6) + 'px';
          b.style.borderColor = world(i).wall;
          var s = stars[String(i)] || 0;
          b.innerHTML = (i > unlocked ? '🔒' : i) + '<small>' + (s ? '★★★'.slice(0, s) : '&nbsp;') + '</small>';
          b.setAttribute('data-lv', i);
          grid.appendChild(b);
        }
        picker.appendChild(grid);
        var nav = R.el('div', 'row mt');
        var prev = R.el('button', 'btn sm ghost', '‹ Önceki'), next = R.el('button', 'btn sm ghost', 'Sonraki ›');
        var back = R.el('button', 'btn sm', 'Oyuna dön');
        prev.disabled = page === 0;
        next.disabled = to >= TOTAL;
        prev.addEventListener('click', function () { showPicker(page - 1); }, false);
        next.addEventListener('click', function () { showPicker(page + 1); }, false);
        back.addEventListener('click', function () { load(L ? L.lv : unlocked); }, false);
        nav.appendChild(prev); nav.appendChild(back); nav.appendChild(next);
        picker.appendChild(nav);
        var total = 0;
        for (var k in stars) if (stars.hasOwnProperty(k)) total += stars[k];
        picker.appendChild(R.el('div', 'muted mt', '★ ' + total + ' / ' + TOTAL * 3));
        R.status('Bölüm seç<br>' + Math.min(unlocked, TOTAL) + '/' + TOTAL);
      }

      R.on(picker, 'click', function (e) {
        var t = e.target;
        while (t && t !== picker && !(t.getAttribute && t.getAttribute('data-lv'))) t = t.parentNode;
        if (!t || t === picker) return;
        var lv = +t.getAttribute('data-lv');
        if (lv <= unlocked) load(lv);
      });
      R.swipe(wrap, function (d) {
        if (d === 'right' || d === 'down') turn(1); else turn(-1);
      }, function (touch) {
        // dokunma: sol yarı ↺, sağ yarı ↻
        var rect = wrap.getBoundingClientRect();
        turn(touch.clientX < rect.left + rect.width / 2 ? -1 : 1);
      });
      R.press(bL, function () { turn(-1); });
      R.press(bR, function () { turn(1); });
      bRe.addEventListener('click', function () { if (!busy) load(L.lv); }, false);
      bLv.addEventListener('click', function () { if (!busy) showPicker(); }, false);
      R.keys(function (k) {
        if (k === 'left') turn(-1); else if (k === 'right') turn(1);
        else if (k === 'R') load(L.lv); else return false;
        return true;
      });

      load(Math.min(R.store.get('ters.last', unlocked), unlocked));
    }
  });
})();
