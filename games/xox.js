// XOX — bilgisayara ya da arkadaşına karşı
(function () {
  'use strict';
  var LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];

  function winner(b) {
    for (var i = 0; i < LINES.length; i++) {
      var l = LINES[i];
      if (b[l[0]] && b[l[0]] === b[l[1]] && b[l[0]] === b[l[2]]) return { p: b[l[0]], line: l };
    }
    return b.indexOf('') < 0 ? { p: 'draw' } : null;
  }
  function minimax(b, me, turn, depth) {
    var w = winner(b);
    if (w) return w.p === 'draw' ? 0 : (w.p === me ? 10 - depth : depth - 10);
    var best = turn === me ? -99 : 99;
    for (var i = 0; i < 9; i++) {
      if (b[i]) continue;
      b[i] = turn;
      var s = minimax(b, me, turn === 'X' ? 'O' : 'X', depth + 1);
      b[i] = '';
      best = turn === me ? Math.max(best, s) : Math.min(best, s);
    }
    return best;
  }
  function bestMove(b, me) {
    var best = -999, moves = [];
    for (var i = 0; i < 9; i++) {
      if (b[i]) continue;
      b[i] = me;
      var s = minimax(b, me, me === 'X' ? 'O' : 'X', 1);
      b[i] = '';
      if (s > best) { best = s; moves = [i]; } else if (s === best) moves.push(i);
    }
    return moves[R.rand(moves.length)];
  }

  R.register({
    id: 'xox', name: 'XOX', icon: '❌', color: '#5dade2', desc: 'Üçünü yan yana diz',
    bestText: function () {
      var s = R.store.get('xox.score', null);
      return s ? 'Sen ' + s.X + ' – ' + s.O + ' Bilgisayar' : '';
    },
    start: function (stage) {
      var sz = R.size();
      var mode = R.store.get('xox.mode', 'ai'), diff = R.store.get('xox.diff', 'zor');
      var board, turn, starter = 'X', done, score = R.store.get('xox.score', { X: 0, O: 0, D: 0 });

      var top = R.el('div', 'row mb');
      var bAI = R.el('button', 'btn sm', '🤖 Bilgisayar'), b2P = R.el('button', 'btn sm', '👥 İki Kişi');
      var bDiff = R.el('button', 'btn sm ghost', '');
      top.appendChild(bAI); top.appendChild(b2P); top.appendChild(bDiff);
      var cs = Math.floor(Math.min(sz.w - 30, sz.h - 150, 360) / 3);
      var box = R.el('div', 'gridbox xox');
      box.style.width = box.style.height = cs * 3 + 'px';
      var els = [];
      for (var i = 0; i < 9; i++) {
        var e = R.el('div', 'cell');
        e.setAttribute('data-i', i);
        e.style.width = e.style.height = (cs - 8) + 'px';
        e.style.fontSize = Math.round(cs * 0.6) + 'px';
        R.setTransform(e, (i % 3) * cs + 4, Math.floor(i / 3) * cs + 4);
        box.appendChild(e);
        els.push(e);
      }
      var info = R.el('div', 'muted mt', '');
      info.style.fontSize = '16px';
      stage.appendChild(top); stage.appendChild(box); stage.appendChild(info);

      function ui() {
        bAI.className = 'btn sm ' + (mode === 'ai' ? 'on' : 'ghost');
        b2P.className = 'btn sm ' + (mode === '2p' ? 'on' : 'ghost');
        bDiff.style.display = mode === 'ai' ? '' : 'none';
        bDiff.innerHTML = diff === 'zor' ? '😈 Zor' : '🙂 Kolay';
        R.status(mode === 'ai' ? 'Sen ' + score.X + '<br>PC ' + score.O : 'X ' + score.X + ' · O ' + score.O + '<br>Ber. ' + score.D);
      }
      function newRound() {
        board = ['', '', '', '', '', '', '', '', ''];
        done = false; turn = starter;
        starter = starter === 'X' ? 'O' : 'X';
        render(); ui();
        if (mode === 'ai' && turn === 'O') R.timeout(aiMove, 400);
      }
      function render(line) {
        for (var k = 0; k < 9; k++) {
          els[k].className = 'cell' + (board[k] ? ' ' + board[k].toLowerCase() : '') + (line && line.indexOf(k) >= 0 ? ' win' : '');
          els[k].innerHTML = board[k] === 'X' ? '✕' : board[k] === 'O' ? '◯' : '';
        }
        if (!done) info.innerHTML = mode === 'ai' ? (turn === 'X' ? 'Sıra sende (✕)' : 'Bilgisayar düşünüyor…') : 'Sıra: ' + (turn === 'X' ? '✕' : '◯');
      }
      function play(i) {
        if (done || board[i]) return;
        board[i] = turn;
        R.beep(turn === 'X' ? 520 : 390, 0.06, 'triangle', 0.04);
        var w = winner(board);
        turn = turn === 'X' ? 'O' : 'X';
        if (w) { finish(w); return; }
        render();
        if (mode === 'ai' && turn === 'O') R.timeout(aiMove, 350);
      }
      function aiMove() {
        if (done) return;
        var m;
        if (diff === 'kolay' && Math.random() < 0.55) {
          var free = []; for (var k = 0; k < 9; k++) if (!board[k]) free.push(k);
          m = free[R.rand(free.length)];
        } else m = bestMove(board, 'O');
        play(m);
      }
      function finish(w) {
        done = true;
        if (w.p === 'draw') { score.D++; info.innerHTML = 'Berabere!'; }
        else {
          score[w.p]++;
          info.innerHTML = mode === 'ai' ? (w.p === 'X' ? 'Kazandın! 🎉' : 'Bilgisayar kazandı') : (w.p === 'X' ? '✕' : '◯') + ' kazandı!';
          R.beep(w.p === 'X' || mode === '2p' ? 880 : 200, 0.25, 'triangle', 0.06);
        }
        if (mode === 'ai') R.store.set('xox.score', score);
        render(w.line); ui();
        R.timeout(newRound, 1500);
      }

      R.tap(box, function (t) {
        while (t && t !== box && !t.getAttribute('data-i')) t = t.parentNode;
        if (!t || t === box) return;
        if (mode === 'ai' && turn !== 'X') return;
        play(+t.getAttribute('data-i'));
      });
      bAI.addEventListener('click', function () {
        mode = 'ai'; R.store.set('xox.mode', mode); score = R.store.get('xox.score', { X: 0, O: 0, D: 0 }); starter = 'X'; newRound();
      }, false);
      b2P.addEventListener('click', function () {
        mode = '2p'; R.store.set('xox.mode', mode); score = { X: 0, O: 0, D: 0 }; starter = 'X'; newRound();
      }, false);
      bDiff.addEventListener('click', function () {
        diff = diff === 'zor' ? 'kolay' : 'zor'; R.store.set('xox.diff', diff); ui();
      }, false);

      if (mode === '2p') score = { X: 0, O: 0, D: 0 };
      newRound();
    }
  });
})();
