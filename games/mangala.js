// Mangala — geleneksel Türk zekâ ve strateji oyunu
// Kurallar: 6'şar kuyu, kuyu başına 4 taş. Alınan kuyudaki taşlar, ilk taş aynı kuyuya konarak saatin tersine dağıtılır
// (kuyuda tek taş varsa bir sonrakine). Son taş hazineye düşerse tekrar oynanır. Son taş rakip kuyusundaki
// sayıyı çift yaparsa o taşlar alınır. Son taş kendi boş kuyuna düşer ve karşı kuyu doluysa ikisi de alınır.
// Bir taraf boşalınca, diğer taraftaki taşları boşaltan oyuncu alır.
(function () {
  'use strict';
  // dizin: 0-5 senin kuyuların (soldan sağa), 6 senin hazinen, 7-12 rakip kuyuları (sağdan sola), 13 rakip hazinesi

  function sow(b, pit, side) {
    b = b.slice();
    var store = side === 0 ? 6 : 13, oppStore = side === 0 ? 13 : 6;
    var n = b[pit]; b[pit] = 0;
    var i = pit;
    if (n === 1) { i = (i + 1) % 14; if (i === oppStore) i = (i + 1) % 14; b[i]++; }
    else {
      b[i]++; n--;
      while (n > 0) { i = (i + 1) % 14; if (i === oppStore) continue; b[i]++; n--; }
    }
    var again = i === store;
    var mine = side === 0 ? (i >= 0 && i <= 5) : (i >= 7 && i <= 12);
    var theirs = side === 0 ? (i >= 7 && i <= 12) : (i >= 0 && i <= 5);
    if (theirs && b[i] % 2 === 0) { b[store] += b[i]; b[i] = 0; }
    else if (mine && b[i] === 1) { var opp = 12 - i; if (b[opp] > 0) { b[store] += b[opp] + 1; b[opp] = 0; b[i] = 0; } }
    // oyun sonu
    var s0 = 0, s1 = 0, k;
    for (k = 0; k < 6; k++) s0 += b[k];
    for (k = 7; k < 13; k++) s1 += b[k];
    var over = false;
    if (s0 === 0 || s1 === 0) {
      over = true;
      // kendi tarafını boşaltan, rakibin kalan taşlarını alır
      if (s0 === 0) { b[6] += s1; for (k = 7; k < 13; k++) b[k] = 0; }
      else { b[13] += s0; for (k = 0; k < 6; k++) b[k] = 0; }
    }
    return { b: b, again: again && !over, over: over };
  }
  function legal(b, side) { var m = []; for (var k = 0; k < 6; k++) { var p = side === 0 ? k : 7 + k; if (b[p]) m.push(p); } return m; }
  function search(b, side, depth, a, be) {
    var ms = legal(b, side);
    if (!depth || !ms.length) return (b[13] - b[6]) * (side === 1 ? 1 : -1);
    var best = -1e9;
    for (var k = 0; k < ms.length; k++) {
      var r = sow(b, ms[k], side), v;
      if (r.over) v = (r.b[13] - r.b[6]) * (side === 1 ? 1 : -1) * 10;
      else if (r.again) v = search(r.b, side, depth - 1, a, be);
      else v = -search(r.b, 1 - side, depth - 1, -be, -a);
      if (v > best) best = v;
      if (best > a) a = best;
      if (a >= be) break;
    }
    return best;
  }

  R.register({
    id: 'mangala', name: 'Mangala', icon: '🫘', color: '#a1887f', desc: 'Geleneksel Türk oyunu', cat: 'masa',
    bestText: function () { var s = R.store.get('mangala.score', null); return s ? 'Sen ' + s.me + ' – ' + s.ai + ' PC' : ''; },
    start: function (stage) {
      var sz = R.size();
      var W = Math.min(sz.w - 12, 520);
      var pw = Math.floor((W - 20) / 8);
      var box = R.el('div', 'mg-board');
      box.style.width = W + 'px';
      var info = R.el('div', 'muted mt', ''); info.style.fontSize = '15px';
      var row = R.el('div', 'row mt');
      var lvB = R.el('button', 'btn sm ghost', ''), newB = R.el('button', 'btn sm', 'Yeni Oyun'), helpB = R.el('button', 'btn sm ghost', 'Kurallar');
      row.appendChild(lvB); row.appendChild(newB); row.appendChild(helpB);
      stage.appendChild(box); stage.appendChild(info); stage.appendChild(row);
      var b, busy, lv = R.store.get('mangala.lv', 1), score = R.store.get('mangala.score', { me: 0, ai: 0 }), last = -1;

      function pit(i, cls) {
        var n = b[i], stones = '';
        for (var k = 0; k < Math.min(n, 12); k++) stones += '<b></b>';
        return '<div class="mg-pit ' + (cls || '') + (i === last ? ' last' : '') + '" data-i="' + i + '" style="width:' + pw + 'px;height:' + pw + 'px">' +
          '<div class="st">' + stones + '</div><span>' + n + '</span></div>';
      }
      function render() {
        var h = '<div class="mg-store" style="width:' + pw + 'px">' + '<small>PC</small><span>' + b[13] + '</span></div><div class="mg-mid">';
        h += '<div class="mg-row">'; for (var k = 12; k >= 7; k--) h += pit(k, 'ai'); h += '</div>';
        h += '<div class="mg-row">'; for (k = 0; k <= 5; k++) h += pit(k, 'me' + (b[k] && !busy ? ' can' : '')); h += '</div>';
        h += '</div><div class="mg-store me" style="width:' + pw + 'px"><small>SEN</small><span>' + b[6] + '</span></div>';
        box.innerHTML = h;
        R.status('Sen ' + b[6] + ' · PC ' + b[13] + '<br>' + score.me + '–' + score.ai);
        lvB.innerHTML = ['🙂 Kolay', '😐 Orta', '😈 Zor'][lv];
      }
      function reset() { b = [4, 4, 4, 4, 4, 4, 0, 4, 4, 4, 4, 4, 4, 0]; busy = false; last = -1; render(); info.innerHTML = 'Sıra sende: alttaki kuyulardan birine dokun'; }
      function end() {
        busy = true; render();
        var msg = b[6] > b[13] ? 'Kazandın! 🎉' : b[6] < b[13] ? 'Bilgisayar kazandı' : 'Berabere';
        if (b[6] > b[13]) score.me++; else if (b[13] > b[6]) score.ai++;
        R.store.set('mangala.score', score);
        R.timeout(function () { R.overlay(msg, 'Sen ' + b[6] + ' – ' + b[13] + ' Bilgisayar', [{ label: 'Yeni Oyun', fn: reset }]); }, 600);
      }
      function move(p, side) {
        var r = sow(b, p, side);
        b = r.b; last = p;
        R.beep(side === 0 ? 480 : 360, 0.07, 'triangle', 0.04);
        if (r.over) { end(); return; }
        if (side === 0) {
          if (r.again) { info.innerHTML = 'Son taş hazinene düştü, tekrar oyna! ⭐'; busy = false; render(); }
          else { busy = true; render(); info.innerHTML = 'Bilgisayar düşünüyor…'; R.timeout(ai, 700); }
        } else {
          if (r.again) { render(); info.innerHTML = 'Bilgisayar tekrar oynuyor…'; R.timeout(ai, 700); }
          else { busy = false; render(); info.innerHTML = 'Sıra sende'; }
        }
      }
      function ai() {
        var ms = legal(b, 1), best = ms[0], bv = -1e9, depth = [1, 4, 6][lv];
        R.shuffle(ms);
        ms.forEach(function (m) {
          var r = sow(b, m, 1), v;
          if (lv === 0) v = Math.random() * 3 + (r.b[13] - b[13]) + (r.again ? 2 : 0);
          else if (r.over) v = (r.b[13] - r.b[6]) * 10;
          else if (r.again) v = search(r.b, 1, depth - 1, -1e9, 1e9);
          else v = -search(r.b, 0, depth - 1, -1e9, 1e9);
          if (v > bv) { bv = v; best = m; }
        });
        move(best, 1);
      }
      R.tap(box, function (t) {
        while (t && t !== box && !(t.getAttribute && t.getAttribute('data-i'))) t = t.parentNode;
        if (!t || t === box || busy || R.overlayOpen()) return;
        var i = +t.getAttribute('data-i');
        if (i > 5 || !b[i]) return;
        move(i, 0);
      });
      lvB.addEventListener('click', function () { lv = (lv + 1) % 3; R.store.set('mangala.lv', lv); render(); }, false);
      newB.addEventListener('click', reset, false);
      helpB.addEventListener('click', function () {
        R.overlay('Mangala kuralları', '<div style="text-align:left;font-size:14px">• Bir kuyu seç, taşları (ilki aynı kuyuya) saatin tersine birer birer dağıt.<br>• Son taş <b>hazinene</b> düşerse tekrar oynarsın.<br>• Son taş rakip kuyusundaki taşları <b>çift</b> yaparsa hepsini alırsın.<br>• Son taş kendi <b>boş</b> kuyuna düşerse, karşısındaki taşlarla birlikte alırsın.<br>• Kendi tarafını ilk boşaltan, rakibin kalan taşlarını da alır.</div>', [{ label: 'Tamam' }]);
      }, false);
      reset();
    }
  });
})();
