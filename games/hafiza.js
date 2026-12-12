// Hafıza — eşleşen kartları bul
(function () {
  'use strict';
  var EMOJI = ['🍎', '🐶', '🚀', '⚽', '🎸', '🌵', '🍕', '🐙', '🎈', '🦊', '🍉', '⭐'];
  var LEVELS = [
    { id: 'kolay', name: 'Kolay', cols: 4, rows: 3 },
    { id: 'orta', name: 'Orta', cols: 4, rows: 4 },
    { id: 'zor', name: 'Zor', cols: 4, rows: 6 }
  ];

  R.register({
    id: 'hafiza', name: 'Hafıza', icon: '🃏', color: '#ff8a3d', desc: 'Eşleri bul',
    bestText: function () {
      var b = R.best('hafiza.orta');
      return b === null ? '' : 'Orta: ' + b + ' hamle';
    },
    start: function (stage) {
      var sz = R.size();
      var L = LEVELS[R.store.get('hafiza.level', 1)] || LEVELS[1];
      var cards, els, open, moves, found, lock;

      var top = R.el('div', 'row mb');
      var lvlBtns = LEVELS.map(function (lv, i) {
        var b = R.el('button', 'btn sm ghost', lv.name);
        b.addEventListener('click', function () { L = LEVELS[i]; R.store.set('hafiza.level', i); build(); }, false);
        top.appendChild(b);
        return b;
      });
      var box = R.el('div', 'gridbox mem');
      stage.appendChild(top);
      stage.appendChild(box);

      function build() {
        lvlBtns.forEach(function (b, i) { b.className = 'btn sm ' + (LEVELS[i] === L ? 'on' : 'ghost'); });
        var n = L.cols * L.rows / 2;
        cards = R.shuffle(EMOJI.slice()).slice(0, n);
        cards = R.shuffle(cards.concat(cards));
        var cs = Math.floor(Math.min((sz.w - 16) / L.cols, (sz.h - 60) / L.rows, 100));
        box.style.width = cs * L.cols + 'px';
        box.style.height = cs * L.rows + 'px';
        box.innerHTML = ''; els = [];
        cards.forEach(function (em, i) {
          var e = R.el('div', 'cell', '<span>' + em + '</span>');
          e.setAttribute('data-i', i);
          e.style.width = e.style.height = (cs - 8) + 'px';
          e.style.fontSize = Math.round(cs * 0.5) + 'px';
          R.setTransform(e, (i % L.cols) * cs + 4, Math.floor(i / L.cols) * cs + 4);
          box.appendChild(e);
          els.push(e);
        });
        open = []; moves = 0; found = 0; lock = false;
        status();
      }
      function status() { R.status('Hamle ' + moves + '<br>' + found + '/' + cards.length / 2); }
      function flip(i) {
        if (lock || R.overlayOpen()) return;
        var e = els[i];
        if (e.className.indexOf('open') >= 0 || e.className.indexOf('done') >= 0) return;
        e.className = 'cell open';
        open.push(i);
        R.beep(520, 0.04, 'triangle', 0.03);
        if (open.length < 2) return;
        moves++;
        var a = open[0], b = open[1];
        if (cards[a] === cards[b]) {
          found++;
          open = [];
          R.timeout(function () {
            els[a].className = els[b].className = 'cell done';
            R.beep(880, 0.1, 'triangle', 0.05);
          }, 250);
          if (found === cards.length / 2) {
            var best = R.best('hafiza.' + L.id, moves, true);
            R.timeout(function () {
              R.overlay('Tebrikler! 🎉', L.name + ' · <b>' + moves + '</b> hamle<br>En iyi: ' + best + ' hamle',
                [{ label: 'Tekrar Oyna', fn: build }]);
            }, 600);
          }
        } else {
          lock = true;
          R.timeout(function () {
            els[a].className = els[b].className = 'cell';
            open = []; lock = false;
          }, 750);
        }
        status();
      }

      R.tap(box, function (t) {
        while (t && t !== box && !t.getAttribute('data-i')) t = t.parentNode;
        if (t && t !== box) flip(+t.getAttribute('data-i'));
      });
      build();
    }
  });
})();
