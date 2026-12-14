// Satranç — bilgisayara karşı (alfa-beta, 3 zorluk). Rok, geçerken alma, terfi dahil.
(function () {
  'use strict';
  var GLYPH = { K: '♚', Q: '♛', R: '♜', B: '♝', N: '♞', P: '♟' };
  var VAL = { P: 100, N: 320, B: 330, R: 500, Q: 900, K: 0 };
  // Konum tabloları (beyaz açısından, 0 = a8)
  var PST = {
    P: [0, 0, 0, 0, 0, 0, 0, 0, 50, 50, 50, 50, 50, 50, 50, 50, 10, 10, 20, 30, 30, 20, 10, 10, 5, 5, 10, 25, 25, 10, 5, 5, 0, 0, 0, 20, 20, 0, 0, 0, 5, -5, -10, 0, 0, -10, -5, 5, 5, 10, 10, -20, -20, 10, 10, 5, 0, 0, 0, 0, 0, 0, 0, 0],
    N: [-50, -40, -30, -30, -30, -30, -40, -50, -40, -20, 0, 0, 0, 0, -20, -40, -30, 0, 10, 15, 15, 10, 0, -30, -30, 5, 15, 20, 20, 15, 5, -30, -30, 0, 15, 20, 20, 15, 0, -30, -30, 5, 10, 15, 15, 10, 5, -30, -40, -20, 0, 5, 5, 0, -20, -40, -50, -40, -30, -30, -30, -30, -40, -50],
    B: [-20, -10, -10, -10, -10, -10, -10, -20, -10, 0, 0, 0, 0, 0, 0, -10, -10, 0, 5, 10, 10, 5, 0, -10, -10, 5, 5, 10, 10, 5, 5, -10, -10, 0, 10, 10, 10, 10, 0, -10, -10, 10, 10, 10, 10, 10, 10, -10, -10, 5, 0, 0, 0, 0, 5, -10, -20, -10, -10, -10, -10, -10, -10, -20],
    R: [0, 0, 0, 0, 0, 0, 0, 0, 5, 10, 10, 10, 10, 10, 10, 5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, 0, 0, 0, 5, 5, 0, 0, 0],
    Q: [-20, -10, -10, -5, -5, -10, -10, -20, -10, 0, 0, 0, 0, 0, 0, -10, -10, 0, 5, 5, 5, 5, 0, -10, -5, 0, 5, 5, 5, 5, 0, -5, 0, 0, 5, 5, 5, 5, 0, -5, -10, 5, 5, 5, 5, 5, 0, -10, -10, 0, 5, 0, 0, 0, 0, -10, -20, -10, -10, -5, -5, -10, -10, -20],
    K: [-30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -20, -30, -30, -40, -40, -30, -30, -20, -10, -20, -20, -20, -20, -20, -20, -10, 20, 20, 0, 0, 0, 0, 20, 20, 20, 30, 10, 0, 0, 10, 30, 20]
  };
  var DN = [-8, 8, -1, 1], DD = [-9, -7, 7, 9], KN = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];

  function Game() {
    var init = 'rnbqkbnrpppppppp' + '................................' + 'PPPPPPPPRNBQKBNR';
    this.b = init.split('').map(function (c) { return c === '.' ? null : c; });
    this.turn = 'w'; this.cast = { K: 1, Q: 1, k: 1, q: 1 }; this.ep = -1; this.hist = [];
  }
  function col(p) { return p ? (p === p.toUpperCase() ? 'w' : 'b') : null; }
  Game.prototype.pseudo = function (side) {
    var b = this.b, mv = [], self = this;
    function add(f, t, extra) {
      var p = b[f];
      if (p.toUpperCase() === 'P' && (t < 8 || t >= 56)) { ['Q', 'N', 'R', 'B'].forEach(function (q) { mv.push({ f: f, t: t, promo: side === 'w' ? q : q.toLowerCase() }); }); }
      else mv.push(extra ? { f: f, t: t, ep: extra.ep, castle: extra.castle } : { f: f, t: t });
    }
    for (var i = 0; i < 64; i++) {
      var p = b[i]; if (!p || col(p) !== side) continue;
      var u = p.toUpperCase(), r = i >> 3, c = i & 7, k, t, d, s;
      if (u === 'P') {
        var dir = side === 'w' ? -8 : 8, start = side === 'w' ? 6 : 1;
        t = i + dir;
        if (t >= 0 && t < 64 && !b[t]) { add(i, t); if (r === start && !b[t + dir]) add(i, t + dir); }
        [-1, 1].forEach(function (dc) {
          var cc = c + dc; if (cc < 0 || cc > 7) return;
          var tt = i + dir + dc;
          if (tt < 0 || tt >= 64) return;
          if (b[tt] && col(b[tt]) !== side) add(i, tt);
          else if (tt === self.ep) add(i, tt, { ep: true });
        });
      } else if (u === 'N') {
        for (k = 0; k < 8; k++) { var nr = r + KN[k][0], nc = c + KN[k][1]; if (nr < 0 || nr > 7 || nc < 0 || nc > 7) continue; t = nr * 8 + nc; if (!b[t] || col(b[t]) !== side) add(i, t); }
      } else if (u === 'K') {
        for (var dr = -1; dr <= 1; dr++) for (var dc2 = -1; dc2 <= 1; dc2++) {
          if (!dr && !dc2) continue; var kr = r + dr, kc = c + dc2; if (kr < 0 || kr > 7 || kc < 0 || kc > 7) continue;
          t = kr * 8 + kc; if (!b[t] || col(b[t]) !== side) add(i, t);
        }
        var opp = side === 'w' ? 'b' : 'w';
        if (side === 'w' && i === 60) {
          if (this.cast.K && !b[61] && !b[62] && b[63] === 'R' && !this.attacked(60, opp) && !this.attacked(61, opp) && !this.attacked(62, opp)) add(60, 62, { castle: 'K' });
          if (this.cast.Q && !b[59] && !b[58] && !b[57] && b[56] === 'R' && !this.attacked(60, opp) && !this.attacked(59, opp) && !this.attacked(58, opp)) add(60, 58, { castle: 'Q' });
        }
        if (side === 'b' && i === 4) {
          if (this.cast.k && !b[5] && !b[6] && b[7] === 'r' && !this.attacked(4, opp) && !this.attacked(5, opp) && !this.attacked(6, opp)) add(4, 6, { castle: 'k' });
          if (this.cast.q && !b[3] && !b[2] && !b[1] && b[0] === 'r' && !this.attacked(4, opp) && !this.attacked(3, opp) && !this.attacked(2, opp)) add(4, 2, { castle: 'q' });
        }
      } else {
        var dirs = u === 'R' ? [[-1, 0], [1, 0], [0, -1], [0, 1]] : u === 'B' ? [[-1, -1], [-1, 1], [1, -1], [1, 1]] : [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [-1, 1], [1, -1], [1, 1]];
        for (d = 0; d < dirs.length; d++) {
          var rr = r, cc2 = c;
          for (s = 0; s < 7; s++) {
            rr += dirs[d][0]; cc2 += dirs[d][1]; if (rr < 0 || rr > 7 || cc2 < 0 || cc2 > 7) break;
            t = rr * 8 + cc2;
            if (!b[t]) add(i, t); else { if (col(b[t]) !== side) add(i, t); break; }
          }
        }
      }
    }
    return mv;
  };
  Game.prototype.attacked = function (sq, by) {
    var b = this.b, r = sq >> 3, c = sq & 7, i, t, s;
    var P = by === 'w' ? 'P' : 'p', N = by === 'w' ? 'N' : 'n', K = by === 'w' ? 'K' : 'k';
    var pr = by === 'w' ? r + 1 : r - 1;
    if (pr >= 0 && pr <= 7) { if (c > 0 && b[pr * 8 + c - 1] === P) return true; if (c < 7 && b[pr * 8 + c + 1] === P) return true; }
    for (i = 0; i < 8; i++) { var nr = r + KN[i][0], nc = c + KN[i][1]; if (nr >= 0 && nr <= 7 && nc >= 0 && nc <= 7 && b[nr * 8 + nc] === N) return true; }
    for (var dr = -1; dr <= 1; dr++) for (var dc = -1; dc <= 1; dc++) { if (!dr && !dc) continue; var kr = r + dr, kc = c + dc; if (kr >= 0 && kr <= 7 && kc >= 0 && kc <= 7 && b[kr * 8 + kc] === K) return true; }
    var lines = [[-1, 0, 'R'], [1, 0, 'R'], [0, -1, 'R'], [0, 1, 'R'], [-1, -1, 'B'], [-1, 1, 'B'], [1, -1, 'B'], [1, 1, 'B']];
    for (i = 0; i < 8; i++) {
      var rr = r, cc = c;
      for (s = 0; s < 7; s++) {
        rr += lines[i][0]; cc += lines[i][1]; if (rr < 0 || rr > 7 || cc < 0 || cc > 7) break;
        t = b[rr * 8 + cc];
        if (t) { if (col(t) === by) { var u = t.toUpperCase(); if (u === 'Q' || u === lines[i][2]) return true; } break; }
      }
    }
    return false;
  };
  Game.prototype.make = function (m) {
    var b = this.b, p = b[m.f], u = { m: m, cap: b[m.t], cast: { K: this.cast.K, Q: this.cast.Q, k: this.cast.k, q: this.cast.q }, ep: this.ep, epCap: null };
    b[m.t] = m.promo || p; b[m.f] = null;
    if (m.ep) { var cs = m.t + (col(p) === 'w' ? 8 : -8); u.epCap = b[cs]; u.epSq = cs; b[cs] = null; }
    if (m.castle === 'K') { b[61] = 'R'; b[63] = null; } if (m.castle === 'Q') { b[59] = 'R'; b[56] = null; }
    if (m.castle === 'k') { b[5] = 'r'; b[7] = null; } if (m.castle === 'q') { b[3] = 'r'; b[0] = null; }
    this.ep = (p === 'P' || p === 'p') && Math.abs(m.t - m.f) === 16 ? (m.t + m.f) / 2 : -1;
    if (p === 'K') { this.cast.K = 0; this.cast.Q = 0; } if (p === 'k') { this.cast.k = 0; this.cast.q = 0; }
    if (m.f === 63 || m.t === 63) this.cast.K = 0; if (m.f === 56 || m.t === 56) this.cast.Q = 0;
    if (m.f === 7 || m.t === 7) this.cast.k = 0; if (m.f === 0 || m.t === 0) this.cast.q = 0;
    this.turn = this.turn === 'w' ? 'b' : 'w';
    this.hist.push(u);
  };
  Game.prototype.undo = function () {
    var u = this.hist.pop(), m = u.m, b = this.b;
    this.turn = this.turn === 'w' ? 'b' : 'w';
    var p = m.promo ? (this.turn === 'w' ? 'P' : 'p') : b[m.t];
    b[m.f] = p; b[m.t] = u.cap;
    if (m.ep) b[u.epSq] = u.epCap;
    if (m.castle === 'K') { b[63] = 'R'; b[61] = null; } if (m.castle === 'Q') { b[56] = 'R'; b[59] = null; }
    if (m.castle === 'k') { b[7] = 'r'; b[5] = null; } if (m.castle === 'q') { b[0] = 'r'; b[3] = null; }
    this.cast = u.cast; this.ep = u.ep;
  };
  Game.prototype.kingSq = function (side) { var K = side === 'w' ? 'K' : 'k'; for (var i = 0; i < 64; i++) if (this.b[i] === K) return i; return -1; };
  Game.prototype.inCheck = function (side) { return this.attacked(this.kingSq(side), side === 'w' ? 'b' : 'w'); };
  Game.prototype.legal = function () {
    var side = this.turn, out = [], mv = this.pseudo(side);
    for (var i = 0; i < mv.length; i++) { this.make(mv[i]); if (!this.inCheck(side)) out.push(mv[i]); this.undo(); }
    return out;
  };
  Game.prototype.evaluate = function () {
    var s = 0, b = this.b;
    for (var i = 0; i < 64; i++) {
      var p = b[i]; if (!p) continue;
      var u = p.toUpperCase();
      if (p === u) s += VAL[u] + PST[u][i]; else s -= VAL[u] + PST[u][(7 - (i >> 3)) * 8 + (i & 7)];
    }
    return this.turn === 'w' ? s : -s;
  };
  var nodes = 0;
  function order(g, mv) {
    var b = g.b;
    mv.forEach(function (m) { m.o = (b[m.t] ? VAL[b[m.t].toUpperCase()] * 10 - VAL[b[m.f].toUpperCase()] : 0) + (m.promo ? 800 : 0); });
    mv.sort(function (a, c) { return c.o - a.o; });
    return mv;
  }
  function quiesce(g, a, be, d) {
    nodes++;
    var st = g.evaluate(); if (st >= be) return be; if (st > a) a = st;
    if (d <= 0) return a;
    var mv = order(g, g.pseudo(g.turn).filter(function (m) { return g.b[m.t] || m.promo; })), side = g.turn;
    for (var i = 0; i < mv.length; i++) {
      g.make(mv[i]); if (g.inCheck(side)) { g.undo(); continue; }
      var sc = -quiesce(g, -be, -a, d - 1); g.undo();
      if (sc >= be) return be; if (sc > a) a = sc;
    }
    return a;
  }
  function search(g, depth, a, be, ply) {
    if (depth <= 0) return quiesce(g, a, be, 3);
    nodes++;
    var mv = order(g, g.pseudo(g.turn)), side = g.turn, any = false;
    for (var i = 0; i < mv.length; i++) {
      g.make(mv[i]); if (g.inCheck(side)) { g.undo(); continue; }
      any = true;
      var sc = -search(g, depth - 1, -be, -a, ply + 1); g.undo();
      if (sc >= be) return be; if (sc > a) a = sc;
    }
    if (!any) return g.inCheck(side) ? -100000 + ply : 0;
    return a;
  }
  function bestMove(g, depth, noise) {
    var mv = order(g, g.legal()), best = null, bs = -1e9;
    nodes = 0;
    for (var i = 0; i < mv.length; i++) {
      g.make(mv[i]);
      var sc = -search(g, depth - 1, -1e9, -bs + (noise ? 0 : 0), 1) + (noise ? Math.random() * noise : 0);
      g.undo();
      if (sc > bs) { bs = sc; best = mv[i]; }
    }
    return best;
  }

  R.register({
    id: 'satranc', name: 'Satranç', icon: '♞', color: '#8d6e63', desc: 'Bilgisayara karşı, 3 zorluk', cat: 'masa',
    bestText: function () { var w = R.store.get('satranc.w', 0); return w ? w + ' galibiyet' : 'Kolay · Orta · Zor'; },
    start: function (stage) {
      var sz = R.size(), S = Math.min(sz.w - 8, sz.h - 80, 440), cs = S / 8;
      var box = R.el('div', 'chess'); box.style.width = box.style.height = S + 'px';
      var ctr = R.el('div', 'row mt'), bUndo = R.el('button', 'btn ghost sm', '↶ Geri al'), bNew = R.el('button', 'btn ghost sm', 'Yeni oyun');
      ctr.appendChild(bUndo); ctr.appendChild(bNew);
      stage.appendChild(box); stage.appendChild(ctr);
      var g, sel, legalFrom, last, thinking, over, depth = R.store.get('satranc.d', 2), cells = [];
      for (var i = 0; i < 64; i++) {
        var c = R.el('div', 'sq ' + (((i >> 3) + (i & 7)) % 2 ? 'dk' : 'lt'));
        c.style.width = c.style.height = cs + 'px'; c.style.lineHeight = cs + 'px'; c.style.fontSize = Math.round(cs * 0.78) + 'px';
        c.setAttribute('data-i', i); box.appendChild(c); cells.push(c);
      }
      function render() {
        var moves = legalFrom || [], chk = g.inCheck(g.turn) ? g.kingSq(g.turn) : -1;
        for (var i = 0; i < 64; i++) {
          var p = g.b[i], c = cells[i], cls = 'sq ' + (((i >> 3) + (i & 7)) % 2 ? 'dk' : 'lt');
          if (sel === i) cls += ' sel';
          if (last && (last.f === i || last.t === i)) cls += ' last';
          if (i === chk) cls += ' chk';
          var tgt = false; for (var k = 0; k < moves.length; k++) if (moves[k].t === i) tgt = true;
          if (tgt) cls += p ? ' cap' : ' dot';
          c.className = cls;
          c.innerHTML = p ? '<span class="' + (col(p) === 'w' ? 'pw' : 'pb') + '">' + GLYPH[p.toUpperCase()] + '</span>' : '';
        }
        R.status((over || (thinking ? 'Düşünüyor…' : g.turn === 'w' ? 'Sıra sende' : '')) + '<br>' + ['', 'Kolay', 'Orta', 'Zor'][depth]);
      }
      function endCheck() {
        var lm = g.legal();
        if (!lm.length) {
          if (g.inCheck(g.turn)) {
            var won = g.turn === 'b'; over = won ? 'Şah mat! Kazandın' : 'Şah mat';
            if (won) R.store.set('satranc.w', R.store.get('satranc.w', 0) + 1);
            R.timeout(function () { R.overlay(won ? '🏆 Şah mat!' : '♚ Şah mat', won ? 'Bilgisayarı yendin.' : 'Bilgisayar kazandı.', [{ label: 'Yeni oyun', fn: newGame }]); }, 500);
          } else { over = 'Pat — berabere'; R.timeout(function () { R.overlay('Pat', 'Berabere.', [{ label: 'Yeni oyun', fn: newGame }]); }, 500); }
          return true;
        }
        var only = g.b.filter(function (p) { return p; }); if (only.length === 2) { over = 'Berabere'; R.overlay('Berabere', 'Sadece şahlar kaldı.', [{ label: 'Yeni oyun', fn: newGame }]); return true; }
        return false;
      }
      function aiMove() {
        thinking = true; render();
        R.timeout(function () {
          var m = bestMove(g, depth, depth === 1 ? 60 : depth === 2 ? 15 : 0);
          if (m) { g.make(m); last = m; R.beep(g.b[m.t] ? 260 : 340, 0.05, 'triangle', 0.04); }
          thinking = false; render(); endCheck();
        }, 60);
      }
      function tap(i) {
        if (thinking || over || g.turn !== 'w' || R.overlayOpen()) return;
        if (sel !== null && legalFrom) {
          var mv = legalFrom.filter(function (m) { return m.t === i; });
          if (mv.length) {
            var m = mv[0]; if (mv.length > 1) m = mv.filter(function (x) { return x.promo === 'Q'; })[0];
            g.make(m); last = m; sel = null; legalFrom = null; R.beep(440, 0.05, 'triangle', 0.04); render();
            if (!endCheck()) aiMove();
            return;
          }
        }
        if (g.b[i] && col(g.b[i]) === 'w') { sel = i; legalFrom = g.legal().filter(function (m) { return m.f === i; }); }
        else { sel = null; legalFrom = null; }
        render();
      }
      function newGame() { g = new Game(); sel = null; legalFrom = null; last = null; thinking = false; over = ''; render(); }
      R.tap(box, function (t) { while (t && t !== box && !(t.getAttribute && t.getAttribute('data-i'))) t = t.parentNode; if (t && t !== box) tap(+t.getAttribute('data-i')); });
      R.tap(bUndo, function () { if (thinking || g.hist.length < 2) return; g.undo(); g.undo(); over = ''; last = null; sel = null; legalFrom = null; render(); });
      R.tap(bNew, function () { askLevel(); });
      function askLevel() {
        R.overlay('♞ Satranç', 'Beyazla sen oynarsın. Taşa dokun, sonra gideceği kareye dokun. Piyon terfisi otomatik vezir olur.<br>Zorluk seç:', [
          { label: 'Kolay', fn: function () { depth = 1; R.store.set('satranc.d', 1); newGame(); } },
          { label: 'Orta', fn: function () { depth = 2; R.store.set('satranc.d', 2); newGame(); } },
          { label: 'Zor', fn: function () { depth = 3; R.store.set('satranc.d', 3); newGame(); } }
        ]);
      }
      newGame(); askLevel();
    }
  });
})();
