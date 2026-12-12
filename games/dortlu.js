// Dört Bir Arada — 4 taşı yan yana getir
(function () {
  'use strict';
  var C = 7, Rw = 6;

  function idx(r, c) { return r * C + c; }
  function dropRow(b, c) { for (var r = Rw - 1; r >= 0; r--) if (!b[idx(r, c)]) return r; return -1; }
  function winLine(b, p) {
    var dirs = [[0, 1], [1, 0], [1, 1], [1, -1]];
    for (var r = 0; r < Rw; r++) for (var c = 0; c < C; c++) {
      if (b[idx(r, c)] !== p) continue;
      for (var d = 0; d < 4; d++) {
        var line = [idx(r, c)], ok = true;
        for (var k = 1; k < 4; k++) {
          var rr = r + dirs[d][0] * k, cc = c + dirs[d][1] * k;
          if (rr < 0 || rr >= Rw || cc < 0 || cc >= C || b[idx(rr, cc)] !== p) { ok = false; break; }
          line.push(idx(rr, cc));
        }
        if (ok) return line;
      }
    }
    return null;
  }
  function evalWindow(a, p, o) {
    var mine = 0, theirs = 0, empty = 0;
    for (var i = 0; i < 4; i++) { if (a[i] === p) mine++; else if (a[i] === o) theirs++; else empty++; }
    if (mine === 4) return 1000;
    if (mine === 3 && empty === 1) return 6;
    if (mine === 2 && empty === 2) return 2;
    if (theirs === 3 && empty === 1) return -8;
    if (theirs === 2 && empty === 2) return -1;
    return 0;
  }
  function heuristic(b, p, o) {
    var s = 0, r, c, k;
    for (r = 0; r < Rw; r++) if (b[idx(r, 3)] === p) s += 3; else if (b[idx(r, 3)] === o) s -= 3;
    for (r = 0; r < Rw; r++) for (c = 0; c < C; c++) {
      var dirs = [[0, 1], [1, 0], [1, 1], [1, -1]];
      for (var d = 0; d < 4; d++) {
        var er = r + dirs[d][0] * 3, ec = c + dirs[d][1] * 3;
        if (er < 0 || er >= Rw || ec < 0 || ec >= C) continue;
        var w = [];
        for (k = 0; k < 4; k++) w.push(b[idx(r + dirs[d][0] * k, c + dirs[d][1] * k)]);
        s += evalWindow(w, p, o);
      }
    }
    return s;
  }
  var ORDER = [3, 2, 4, 1, 5, 0, 6];
  function negamax(b, depth, alpha, beta, p, o) {
    var moves = [];
    for (var i = 0; i < 7; i++) if (dropRow(b, ORDER[i]) >= 0) moves.push(ORDER[i]);
    if (!moves.length) return 0;
    if (depth === 0) return heuristic(b, p, o);
    for (i = 0; i < moves.length; i++) {
      var c = moves[i], r = dropRow(b, c);
      b[idx(r, c)] = p;
      var score;
      if (winLine(b, p)) score = 10000 + depth;
      else score = -negamax(b, depth - 1, -beta, -alpha, o, p);
      b[idx(r, c)] = '';
      if (score > alpha) alpha = score;
      if (alpha >= beta) break;
    }
    return alpha;
  }
  function aiPick(b, depth) {
    var best = -Infinity, choices = [];
    for (var i = 0; i < 7; i++) {
      var c = ORDER[i], r = dropRow(b, c);
      if (r < 0) continue;
      b[idx(r, c)] = 'y';
      var s = winLine(b, 'y') ? 100000 : -negamax(b, depth - 1, -Infinity, Infinity, 'r', 'y');
      b[idx(r, c)] = '';
      if (s > best) { best = s; choices = [c]; } else if (s === best) choices.push(c);
    }
    return choices[R.rand(choices.length)];
  }

  var LEVELS = [{ id: 'kolay', name: 'Kolay', depth: 2 }, { id: 'orta', name: 'Orta', depth: 4 }, { id: 'zor', name: 'Zor', depth: 5 }];

  R.register({
    id: 'dortlu', name: 'Dörtlü', icon: '🔴', color: '#ff4d4d', desc: '4 taşı yan yana diz',
    bestText: function () {
      var s = R.store.get('dortlu.score', null);
      return s ? 'Sen ' + s.r + ' – ' + s.y + ' PC' : '';
    },
    start: function (stage) {
      var sz = R.size();
      var L = LEVELS[R.store.get('dortlu.level', 1)] || LEVELS[1];
      var score = R.store.get('dortlu.score', { r: 0, y: 0 });
      var board, done, busy, starter = 'r';

      var top = R.el('div', 'row mb');
      var lvlBtns = LEVELS.map(function (lv, i) {
        var b = R.el('button', 'btn sm ghost', lv.name);
        b.addEventListener('click', function () { L = LEVELS[i]; R.store.set('dortlu.level', i); ui(); }, false);
        top.appendChild(b);
        return b;
      });
      var cs = Math.floor(Math.min((sz.w - 20) / C, (sz.h - 110) / Rw, 60));
      var box = R.el('div', 'gridbox c4');
      box.style.width = cs * C + 8 + 'px';
      box.style.height = cs * Rw + 8 + 'px';
      var els = [];
      for (var i = 0; i < C * Rw; i++) {
        var e = R.el('div', 'cell');
        e.setAttribute('data-c', i % C);
        e.style.width = e.style.height = (cs - 6) + 'px';
        R.setTransform(e, 4 + (i % C) * cs + 3, 4 + Math.floor(i / C) * cs + 3);
        box.appendChild(e);
        els.push(e);
      }
      var info = R.el('div', 'muted mt', '');
      info.style.fontSize = '16px';
      stage.appendChild(top); stage.appendChild(box); stage.appendChild(info);

      function ui() {
        lvlBtns.forEach(function (b, k) { b.className = 'btn sm ' + (LEVELS[k] === L ? 'on' : 'ghost'); });
        R.status('Sen ' + score.r + '<br>PC ' + score.y);
      }
      function newRound() {
        board = []; for (var k = 0; k < C * Rw; k++) board.push('');
        done = false; busy = false;
        for (k = 0; k < els.length; k++) els[k].className = 'cell';
        var first = starter; starter = starter === 'r' ? 'y' : 'r';
        ui();
        if (first === 'y') { info.innerHTML = 'Bilgisayar başlıyor…'; busy = true; R.timeout(ai, 400); }
        else info.innerHTML = 'Sıra sende 🔴 — bir sütuna dokun';
      }
      function put(c, p) {
        var r = dropRow(board, c);
        if (r < 0) return false;
        board[idx(r, c)] = p;
        els[idx(r, c)].className = 'cell ' + p + ' drop';
        R.beep(p === 'r' ? 420 : 320, 0.06, 'triangle', 0.04);
        var line = winLine(board, p);
        if (line) { end(p, line); return true; }
        if (board.indexOf('') < 0) { end('draw'); return true; }
        return true;
      }
      function end(p, line) {
        done = true; busy = false;
        if (line) line.forEach(function (k) { els[k].className += ' win'; });
        if (p === 'r') { score.r++; info.innerHTML = 'Kazandın! 🎉'; R.beep(880, 0.3, 'triangle', 0.06); }
        else if (p === 'y') { score.y++; info.innerHTML = 'Bilgisayar kazandı'; R.beep(180, 0.3, 'sawtooth', 0.05); }
        else info.innerHTML = 'Berabere!';
        R.store.set('dortlu.score', score); ui();
        R.timeout(function () {
          R.overlay(info.innerHTML, '', [{ label: 'Yeni Tur', fn: newRound }]);
        }, 1200);
      }
      function ai() {
        if (done) return;
        info.innerHTML = 'Bilgisayar düşünüyor…';
        R.timeout(function () {
          var c = aiPick(board.slice(), L.depth);
          put(c, 'y');
          busy = false;
          if (!done) info.innerHTML = 'Sıra sende 🔴';
        }, 60);
      }

      R.tap(box, function (t) {
        if (done || busy || R.overlayOpen()) return;
        var c = t && t.getAttribute ? t.getAttribute('data-c') : null;
        if (c === null) {
          return;
        }
        if (!put(+c, 'r')) return;
        if (!done) { busy = true; R.timeout(ai, 250); }
      });
      newRound();
    }
  });
})();
