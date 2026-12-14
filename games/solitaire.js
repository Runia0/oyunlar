// Solitaire (Klondike) — karta dokun, gidebileceği en iyi yere kendisi gider
(function () {
  'use strict';
  var SUITS = ['♠', '♥', '♦', '♣'];
  var RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
  function red(c) { return c.s === 1 || c.s === 2; }

  R.register({
    id: 'solitaire', name: 'Solitaire', icon: '🂡', color: '#e53935', desc: 'Klasik iskambil falı', cat: 'masa',
    bestText: function () { var w = R.store.get('sol.wins', 0); return w ? 'Kazanılan: ' + w : ''; },
    start: function (stage) {
      var sz = R.size();
      var W = Math.min(sz.w - 8, 520);
      var cw = Math.floor((W - 8) / 7) - 4, ch = Math.round(cw * 1.4);
      var area = R.el('div', 'so-area');
      area.style.width = W + 'px'; area.style.height = (sz.h - 60) + 'px';
      var row = R.el('div', 'row');
      var undoB = R.el('button', 'btn sm ghost', '↶ Geri'), newB = R.el('button', 'btn sm', 'Yeni Oyun');
      row.appendChild(undoB); row.appendChild(newB);
      stage.appendChild(area); stage.appendChild(row);
      var stock, waste, found, tab, hist, moves, t0;

      function x(col) { return 4 + col * (cw + 4); }
      function deal() {
        var deck = [];
        for (var s = 0; s < 4; s++) for (var r = 0; r < 13; r++) deck.push({ s: s, r: r, up: false });
        R.shuffle(deck);
        tab = [];
        for (var c = 0; c < 7; c++) { tab.push([]); for (var k = 0; k <= c; k++) { var cd = deck.pop(); cd.up = k === c; tab[c].push(cd); } }
        stock = deck; waste = []; found = [[], [], [], []]; hist = []; moves = 0; t0 = Date.now();
        render();
      }
      function snap() { return JSON.stringify({ s: stock, w: waste, f: found, t: tab, m: moves }); }
      function restore(j) { var o = JSON.parse(j); stock = o.s; waste = o.w; found = o.f; tab = o.t; moves = o.m; }
      function cardHtml(cd, left, top, id) {
        if (!cd.up) return '<div class="so-card back" data-id="' + id + '" style="left:' + left + 'px;top:' + top + 'px;width:' + cw + 'px;height:' + ch + 'px"></div>';
        var rk = RANKS[cd.r], su = SUITS[cd.s];
        return '<div class="so-card' + (red(cd) ? ' red' : '') + '" data-id="' + id + '" style="left:' + left + 'px;top:' + top + 'px;width:' + cw + 'px;height:' + ch + 'px">' +
          '<span class="tl">' + rk + '<br>' + su + '</span><span class="mid" style="font-size:' + Math.round(cw * 0.5) + 'px">' + su + '</span></div>';
      }
      function slot(left, top, label, id) {
        return '<div class="so-slot" data-id="' + id + '" style="left:' + left + 'px;top:' + top + 'px;width:' + cw + 'px;height:' + ch + 'px">' + label + '</div>';
      }
      function render() {
        var h = '';
        h += stock.length ? cardHtml({ up: false }, x(0), 0, 'stock') : slot(x(0), 0, '↻', 'stock');
        h += waste.length ? cardHtml(waste[waste.length - 1], x(1), 0, 'waste') : slot(x(1), 0, '', 'none');
        for (var f = 0; f < 4; f++) {
          var fd = found[f];
          h += fd.length ? cardHtml(fd[fd.length - 1], x(3 + f), 0, 'f' + f) : slot(x(3 + f), 0, SUITS[f], 'f' + f);
        }
        var top0 = ch + 12, maxH = parseInt(area.style.height, 10) - top0 - ch;
        for (var c = 0; c < 7; c++) {
          var col = tab[c];
          if (!col.length) { h += slot(x(c), top0, 'K', 't' + c + '_0'); continue; }
          var down = 0, up = 0;
          col.forEach(function (cd) { if (cd.up) up++; else down++; });
          var dStep = ch * 0.16, uStep = ch * 0.3;
          var need = down * dStep + Math.max(0, up - 1) * uStep;
          if (need > maxH && up > 1) uStep = Math.max(ch * 0.14, (maxH - down * dStep) / (up - 1));
          var y = top0;
          for (var k = 0; k < col.length; k++) {
            h += cardHtml(col[k], x(c), y, 't' + c + '_' + k);
            y += col[k].up ? uStep : dStep;
          }
        }
        area.innerHTML = h;
        undoB.disabled = !hist.length;
        var n = 0; found.forEach(function (f2) { n += f2.length; });
        R.status('Hamle ' + moves + '<br>' + n + '/52');
      }
      function canFound(cd) {
        var f = found[cd.s], top = f[f.length - 1];
        return top ? top.r === cd.r - 1 : cd.r === 0;
      }
      function canTab(cd, c) {
        var col = tab[c], top = col[col.length - 1];
        if (!top) return cd.r === 12;
        return top.up && top.r === cd.r + 1 && red(top) !== red(cd);
      }
      function flipTops() { tab.forEach(function (col) { if (col.length && !col[col.length - 1].up) col[col.length - 1].up = true; }); }
      function commit() { moves++; flipTops(); R.beep(520, 0.04, 'triangle', 0.03); render(); checkWin(); }
      function checkWin() {
        var n = 0; found.forEach(function (f) { n += f.length; });
        if (n === 52) {
          var w = R.store.get('sol.wins', 0) + 1; R.store.set('sol.wins', w);
          var secs = (Date.now() - t0) / 1000;
          R.beep(880, 0.3, 'triangle', 0.06);
          R.timeout(function () { R.overlay('Kazandın! 🃏🎉', moves + ' hamle · ' + R.fmtTime(secs) + '<br>Toplam kazanılan: ' + w, [{ label: 'Yeni Oyun', fn: deal }]); }, 400);
          return;
        }
        // hepsi açık ve deste bittiyse otomatik bitir
        var allUp = !stock.length && !waste.length && tab.every(function (col) { return col.every(function (cd) { return cd.up; }); });
        if (allUp) R.timeout(autoStep, 120);
      }
      function autoStep() {
        for (var c = 0; c < 7; c++) {
          var col = tab[c], cd = col[col.length - 1];
          if (cd && canFound(cd)) { found[cd.s].push(col.pop()); moves++; R.beep(700, 0.03, 'triangle', 0.02); render(); checkWin(); return; }
        }
      }
      function tapId(id) {
        if (R.overlayOpen()) return;
        if (id === 'stock') {
          hist.push(snap());
          if (stock.length) { var cd = stock.pop(); cd.up = true; waste.push(cd); }
          else { stock = waste.reverse().map(function (c2) { c2.up = false; return c2; }); waste = []; }
          moves++; R.beep(400, 0.03, 'sine', 0.02); render(); return;
        }
        if (id === 'waste') {
          var w = waste[waste.length - 1];
          if (canFound(w)) { hist.push(snap()); found[w.s].push(waste.pop()); commit(); return; }
          for (var c = 0; c < 7; c++) if (canTab(w, c)) { hist.push(snap()); tab[c].push(waste.pop()); commit(); return; }
          R.beep(150, 0.05, 'square', 0.03); return;
        }
        if (id.charAt(0) === 'f') {
          var fi = +id.charAt(1), fc = found[fi][found[fi].length - 1];
          if (!fc) return;
          for (c = 0; c < 7; c++) if (canTab(fc, c)) { hist.push(snap()); tab[c].push(found[fi].pop()); commit(); return; }
          return;
        }
        if (id.charAt(0) === 't') {
          var parts = id.slice(1).split('_'), col = +parts[0], k = +parts[1];
          var stack = tab[col];
          if (!stack.length || !stack[k] || !stack[k].up) return;
          var moving = stack.slice(k), lead = moving[0];
          if (moving.length === 1 && canFound(lead)) { hist.push(snap()); found[lead.s].push(stack.pop()); commit(); return; }
          // önce boş olmayan sütunlar, sonra boş sütun
          var order = [];
          for (c = 1; c <= 7; c++) { var cc = (col + c) % 7; if (cc !== col) order.push(cc); }
          order.sort(function (a, b) { return (tab[a].length ? 0 : 1) - (tab[b].length ? 0 : 1); });
          for (var o = 0; o < order.length; o++) {
            var tc = order[o];
            if (lead.r === 12 && k === 0 && !tab[tc].length) continue; // en alttaki papazı boş sütuna taşımak anlamsız
            if (canTab(lead, tc)) { hist.push(snap()); tab[tc] = tab[tc].concat(stack.splice(k)); commit(); return; }
          }
          R.beep(150, 0.05, 'square', 0.03);
        }
      }
      R.tap(area, function (t) {
        while (t && t !== area && !(t.getAttribute && t.getAttribute('data-id'))) t = t.parentNode;
        if (t && t !== area) tapId(t.getAttribute('data-id'));
      });
      undoB.addEventListener('click', function () { if (hist.length) { restore(hist.pop()); render(); } }, false);
      newB.addEventListener('click', deal, false);
      deal();
    }
  });
})();
