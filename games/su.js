// Su Sıralama — renkli suları tüplere ayır
(function () {
  'use strict';
  var COLS = ['#e53935', '#1e88e5', '#43a047', '#fdd835', '#8e24aa', '#fb8c00', '#00acc1', '#ec407a', '#8d6e63', '#c0ca33', '#5c6bc0', '#f4ece4'];
  var CAP = 4;

  R.register({
    id: 'su', name: 'Su Sıralama', icon: '🧪', color: '#00acc1', desc: 'Renkleri tüplere ayır', cat: 'bulmaca',
    bestText: function () { var l = R.store.get('su.level', 1); return l > 1 ? 'Bölüm ' + l : ''; },
    start: function (stage) {
      var sz = R.size();
      var level = R.store.get('su.level', 1);
      var tubes, sel, history, extraUsed;
      var box = R.el('div', 'ws-box');
      var row = R.el('div', 'row mt');
      var undoB = R.el('button', 'btn sm ghost', '↶ Geri'), resetB = R.el('button', 'btn sm ghost', '⟲ Baştan'), addB = R.el('button', 'btn sm ghost', '+ Boş tüp');
      row.appendChild(undoB); row.appendChild(resetB); row.appendChild(addB);
      stage.appendChild(box); stage.appendChild(row);
      var startState;

      function gen() {
        var n = Math.min(3 + Math.floor((level - 1) / 3), COLS.length);
        var seg = [];
        for (var c = 0; c < n; c++) for (var k = 0; k < CAP; k++) seg.push(c);
        // tam ayrık başlamasın
        do { R.shuffle(seg); } while (solvedArr(split(seg, n)));
        var t = split(seg, n);
        t.push([]); t.push([]);
        return t;
      }
      function split(seg, n) { var t = []; for (var i = 0; i < n; i++) t.push(seg.slice(i * CAP, i * CAP + CAP)); return t; }
      function solvedArr(t) {
        for (var i = 0; i < t.length; i++) {
          if (!t[i].length) continue;
          if (t[i].length !== CAP) return false;
          for (var k = 1; k < CAP; k++) if (t[i][k] !== t[i][0]) return false;
        }
        return true;
      }
      function clone(t) { return t.map(function (x) { return x.slice(); }); }
      function load() {
        tubes = gen(); startState = clone(tubes); sel = -1; history = []; extraUsed = false;
        render();
      }
      function render() {
        var per = tubes.length > 7 ? Math.ceil(tubes.length / 2) : tubes.length;
        var rowsN = Math.ceil(tubes.length / per);
        var tw = Math.floor(Math.min((sz.w - 20) / per - 10, 46));
        var th = Math.floor(Math.min(tw * 3.6, (sz.h - 120) / rowsN - 30));
        var segH = (th - 10) / CAP;
        var h = '';
        tubes.forEach(function (t, i) {
          h += '<div class="ws-tube' + (i === sel ? ' sel' : '') + '" data-i="' + i + '" style="width:' + tw + 'px;height:' + th + 'px">';
          for (var k = 0; k < t.length; k++) {
            h += '<i style="height:' + segH + 'px;bottom:' + (4 + k * segH) + 'px;background:' + COLS[t[k]] + '"></i>';
          }
          h += '</div>';
          if ((i + 1) % per === 0 && i < tubes.length - 1) h += '<br>';
        });
        box.innerHTML = h;
        addB.disabled = extraUsed;
        undoB.disabled = !history.length;
        R.status('Bölüm ' + level + '<br>Hamle ' + history.length);
      }
      function pour(a, b) {
        var A = tubes[a], B = tubes[b];
        if (!A.length || B.length >= CAP) return false;
        var c = A[A.length - 1];
        if (B.length && B[B.length - 1] !== c) return false;
        history.push(clone(tubes));
        while (A.length && A[A.length - 1] === c && B.length < CAP) B.push(A.pop());
        return true;
      }
      function tap(i) {
        if (R.overlayOpen()) return;
        if (sel < 0) { if (tubes[i].length) { sel = i; R.beep(500, 0.04, 'sine', 0.03); } render(); return; }
        if (sel === i) { sel = -1; render(); return; }
        if (pour(sel, i)) {
          R.beep(300, 0.12, 'sine', 0.05);
          sel = -1; render();
          if (solvedArr(tubes)) {
            level++; R.store.set('su.level', level);
            R.beep(880, 0.3, 'triangle', 0.06);
            R.timeout(function () { R.overlay('Harika! 🎉', 'Bölüm ' + (level - 1) + ' tamam.', [{ label: 'Bölüm ' + level, fn: load }]); }, 400);
          }
        } else { R.beep(150, 0.08, 'square', 0.03); sel = tubes[i].length ? i : -1; render(); }
      }
      R.tap(box, function (t) {
        while (t && t !== box && !(t.getAttribute && t.getAttribute('data-i'))) t = t.parentNode;
        if (t && t !== box) tap(+t.getAttribute('data-i'));
      });
      undoB.addEventListener('click', function () { if (history.length) { tubes = history.pop(); sel = -1; render(); } }, false);
      resetB.addEventListener('click', function () { tubes = clone(startState); history = []; sel = -1; extraUsed = false; render(); }, false);
      addB.addEventListener('click', function () { if (!extraUsed) { extraUsed = true; tubes.push([]); render(); } }, false);
      load();
    }
  });
})();
