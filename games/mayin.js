// Mayın Tarlası
(function () {
  'use strict';
  var LEVELS = [
    { id: 'kolay', name: 'Kolay', cols: 9, rows: 9, mines: 10 },
    { id: 'orta', name: 'Orta', cols: 10, rows: 12, mines: 20 },
    { id: 'zor', name: 'Zor', cols: 12, rows: 15, mines: 34 }
  ];

  R.register({
    id: 'mayin', name: 'Mayın Tarlası', icon: '💣', color: '#e57373', desc: 'Mayınlardan kaçın',
    bestText: function () {
      var b = R.best('mayin.kolay');
      return b === null ? '' : 'Kolay: ' + R.fmtTime(b);
    },
    start: function (stage) {
      var sz = R.size();
      var L = LEVELS[R.store.get('mayin.level', 0)] || LEVELS[0];
      var cells, cellEls, first, alive, flagMode = false, opened, flags, t0, timer = 0;

      var top = R.el('div', 'row mb');
      var lvlBtns = LEVELS.map(function (lv, i) {
        var b = R.el('button', 'btn sm ghost', lv.name);
        b.addEventListener('click', function () { L = LEVELS[i]; R.store.set('mayin.level', i); build(); }, false);
        top.appendChild(b);
        return b;
      });
      var box = R.el('div', 'gridbox mine');
      var bottom = R.el('div', 'row mt');
      var modeBtn = R.el('button', 'btn ghost', '⛏ Kaz');
      var newBtn = R.el('button', 'btn', 'Yeni');
      bottom.appendChild(modeBtn);
      bottom.appendChild(newBtn);
      stage.appendChild(top);
      stage.appendChild(box);
      stage.appendChild(bottom);
      stage.appendChild(R.el('div', 'muted mt', 'Bayrak için basılı tut'));

      function build() {
        lvlBtns.forEach(function (b, i) { b.className = 'btn sm ' + (LEVELS[i] === L ? 'on' : 'ghost'); });
        var cs = Math.floor(Math.min((sz.w - 16) / L.cols, (sz.h - 150) / L.rows, 40));
        box.style.width = cs * L.cols + 'px';
        box.style.height = cs * L.rows + 'px';
        box.innerHTML = '';
        cells = []; cellEls = [];
        for (var i = 0; i < L.cols * L.rows; i++) {
          cells.push({ mine: false, n: 0, open: false, flag: false });
          var e = R.el('div', 'cell');
          e.setAttribute('data-i', i);
          e.style.width = (cs - 2) + 'px';
          e.style.height = (cs - 2) + 'px';
          e.style.fontSize = Math.round(cs * 0.55) + 'px';
          R.setTransform(e, (i % L.cols) * cs + 1, Math.floor(i / L.cols) * cs + 1);
          box.appendChild(e);
          cellEls.push(e);
        }
        first = true; alive = true; opened = 0; flags = 0; t0 = 0; timer = 0;
        status();
      }
      function status() {
        R.status('💣 ' + (L.mines - flags) + '<br>⏱ ' + R.fmtTime(timer));
      }
      function nb(i) {
        var x = i % L.cols, y = Math.floor(i / L.cols), out = [];
        for (var dy = -1; dy <= 1; dy++) for (var dx = -1; dx <= 1; dx++) {
          if (!dx && !dy) continue;
          var X = x + dx, Y = y + dy;
          if (X >= 0 && Y >= 0 && X < L.cols && Y < L.rows) out.push(Y * L.cols + X);
        }
        return out;
      }
      function plant(safe) {
        var avoid = nb(safe).concat([safe]);
        var pool = [];
        for (var i = 0; i < cells.length; i++) if (avoid.indexOf(i) < 0) pool.push(i);
        R.shuffle(pool);
        for (i = 0; i < L.mines; i++) cells[pool[i]].mine = true;
        for (i = 0; i < cells.length; i++) {
          cells[i].n = nb(i).filter(function (j) { return cells[j].mine; }).length;
        }
      }
      function paint(i) {
        var c = cells[i], e = cellEls[i];
        if (c.open) {
          e.className = 'cell open' + (c.n ? ' n' + c.n : '');
          e.innerHTML = c.mine ? '💣' : (c.n || '');
        } else {
          e.className = 'cell';
          e.innerHTML = c.flag ? '🚩' : '';
        }
      }
      function reveal(i) {
        var stack = [i];
        while (stack.length) {
          var k = stack.pop(), c = cells[k];
          if (c.open || c.flag) continue;
          c.open = true; opened++;
          paint(k);
          if (c.n === 0 && !c.mine) stack.push.apply(stack, nb(k));
        }
      }
      function dig(i) {
        if (!alive || R.overlayOpen()) return;
        var c = cells[i];
        if (c.flag) return;
        if (first) { plant(i); first = false; t0 = Date.now(); }
        if (c.open) {
          // açık sayıya dokununca, bayraklar tamamsa çevresini aç
          var around = nb(i), f = around.filter(function (j) { return cells[j].flag; }).length;
          if (c.n && f === c.n) {
            for (var k = 0; k < around.length; k++) if (!cells[around[k]].open && !cells[around[k]].flag) {
              if (cells[around[k]].mine) { lose(around[k]); return; }
              reveal(around[k]);
            }
            R.beep(500, 0.05, 'triangle', 0.04);
            check();
          }
          return;
        }
        if (c.mine) { lose(i); return; }
        reveal(i);
        R.beep(500, 0.05, 'triangle', 0.04);
        check();
      }
      function flag(i) {
        if (!alive || cells[i].open || R.overlayOpen()) return;
        cells[i].flag = !cells[i].flag;
        flags += cells[i].flag ? 1 : -1;
        paint(i); status();
        R.beep(800, 0.04, 'square', 0.03);
      }
      function lose(i) {
        alive = false;
        for (var k = 0; k < cells.length; k++) if (cells[k].mine) { cells[k].open = true; paint(k); }
        cellEls[i].className += ' boom';
        R.beep(90, 0.5, 'sawtooth', 0.08);
        R.timeout(function () {
          R.overlay('Patladı! 💥', 'Bir dahaki sefere…', [{ label: 'Tekrar Oyna', fn: build }]);
        }, 700);
      }
      function check() {
        if (opened !== cells.length - L.mines) return;
        alive = false;
        for (var k = 0; k < cells.length; k++) if (cells[k].mine && !cells[k].flag) { cells[k].flag = true; paint(k); }
        flags = L.mines; status();
        var best = R.best('mayin.' + L.id, timer, true);
        R.beep(880, 0.25, 'triangle', 0.06);
        R.timeout(function () {
          R.overlay('Kazandın! 🎉', L.name + ' · Süre: <b>' + R.fmtTime(timer) + '</b><br>En iyi: ' + R.fmtTime(best),
            [{ label: 'Yeni Oyun', fn: build }]);
        }, 400);
      }
      function idx(t) {
        while (t && t !== box && !t.getAttribute('data-i')) t = t.parentNode;
        return t && t !== box ? +t.getAttribute('data-i') : -1;
      }

      R.tap(box, function (t) {
        var i = idx(t);
        if (i < 0) return;
        if (flagMode && !cells[i].open) flag(i); else dig(i);
      }, function (t) {
        var i = idx(t);
        if (i >= 0) flag(i);
      });
      modeBtn.addEventListener('click', function () {
        flagMode = !flagMode;
        modeBtn.innerHTML = flagMode ? '🚩 Bayrak' : '⛏ Kaz';
        modeBtn.className = 'btn ' + (flagMode ? 'on' : 'ghost');
      }, false);
      newBtn.addEventListener('click', build, false);
      R.interval(function () {
        if (alive && !first) { timer = (Date.now() - t0) / 1000; status(); }
      }, 500);

      build();
    }
  });
})();
