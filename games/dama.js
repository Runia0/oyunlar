// Türk Daması — taşlar ileri ve yana gider, alma zorunludur, en çok taş alan hamle seçilir
(function () {
  'use strict';
  var N = 8;
  // taş: 1 = senin taşın, 2 = senin daman, -1 = rakip taşı, -2 = rakip daması
  function side(v) { return v > 0 ? 1 : v < 0 ? -1 : 0; }
  function inb(r, c) { return r >= 0 && r < N && c >= 0 && c < N; }

  function captures(b, i, p, lastDir, seq, caps, out) {
    var v = b[i], r = Math.floor(i / N), c = i % N, king = Math.abs(v) === 2, found = false;
    var fwd = p === 1 ? -1 : 1;
    var dirs = king ? [[1, 0], [-1, 0], [0, 1], [0, -1]] : [[fwd, 0], [0, 1], [0, -1]];
    for (var d = 0; d < dirs.length; d++) {
      var dr = dirs[d][0], dc = dirs[d][1];
      if (lastDir && dr === -lastDir[0] && dc === -lastDir[1]) continue; // dama 180° dönemez
      var rr = r + dr, cc = c + dc;
      if (king) while (inb(rr, cc) && !b[rr * N + cc]) { rr += dr; cc += dc; }
      if (!inb(rr, cc) || side(b[rr * N + cc]) !== -p) continue;
      var cap = rr * N + cc, lr = rr + dr, lc = cc + dc;
      while (inb(lr, lc) && !b[lr * N + lc]) {
        var to = lr * N + lc, nb = b.slice();
        nb[to] = v; nb[i] = 0; nb[cap] = 0;
        found = true;
        captures(nb, to, p, [dr, dc], seq.concat([to]), caps.concat([cap]), out);
        if (!king) break;
        lr += dr; lc += dc;
      }
    }
    if (!found && caps.length) out.push({ path: seq, caps: caps });
  }
  function legal(b, p) {
    var caps = [], simple = [], i;
    for (i = 0; i < N * N; i++) if (side(b[i]) === p) captures(b, i, p, null, [i], [], caps);
    if (caps.length) {
      var mx = 0; caps.forEach(function (m) { mx = Math.max(mx, m.caps.length); });
      return caps.filter(function (m) { return m.caps.length === mx; });
    }
    var fwd = p === 1 ? -1 : 1;
    for (i = 0; i < N * N; i++) {
      if (side(b[i]) !== p) continue;
      var r = Math.floor(i / N), c = i % N, king = Math.abs(b[i]) === 2;
      var dirs = king ? [[1, 0], [-1, 0], [0, 1], [0, -1]] : [[fwd, 0], [0, 1], [0, -1]];
      dirs.forEach(function (d) {
        var rr = r + d[0], cc = c + d[1];
        while (inb(rr, cc) && !b[rr * N + cc]) {
          simple.push({ path: [i, rr * N + cc], caps: [] });
          if (!king) break;
          rr += d[0]; cc += d[1];
        }
      });
    }
    return simple;
  }
  function apply(b, m) {
    var nb = b.slice(), from = m.path[0], to = m.path[m.path.length - 1], v = nb[from];
    m.caps.forEach(function (k) { nb[k] = 0; });
    nb[from] = 0;
    var row = Math.floor(to / N);
    if (v === 1 && row === 0) v = 2;
    if (v === -1 && row === N - 1) v = -2;
    nb[to] = v;
    return nb;
  }
  function evalB(b) {
    var s = 0;
    for (var i = 0; i < N * N; i++) {
      var v = b[i]; if (!v) continue;
      var r = Math.floor(i / N);
      if (v === -1) s += 10 + r; else if (v === -2) s += 35;
      else if (v === 1) s -= 10 + (N - 1 - r); else s -= 35;
    }
    return s; // bilgisayar açısından
  }
  function search(b, p, depth, a, be) {
    var ms = legal(b, p);
    if (!ms.length) return p === -1 ? -9999 : 9999;
    if (!depth) return evalB(b);
    var best = p === -1 ? -1e9 : 1e9;
    for (var k = 0; k < ms.length; k++) {
      var v = search(apply(b, ms[k]), -p, depth - 1, a, be);
      if (p === -1) { if (v > best) best = v; if (best > a) a = best; }
      else { if (v < best) best = v; if (best < be) be = best; }
      if (a >= be) break;
    }
    return best;
  }

  R.register({
    id: 'dama', name: 'Türk Daması', icon: '🟤', color: '#8d6e63', desc: 'Klasik dama, bilgisayara karşı', cat: 'masa',
    bestText: function () { var s = R.store.get('dama.score', null); return s ? 'Sen ' + s.me + ' – ' + s.ai + ' PC' : ''; },
    start: function (stage) {
      var sz = R.size();
      var cs = Math.floor(Math.min(sz.w - 16, sz.h - 100, 440) / N);
      var box = R.el('div', 'gridbox dm');
      box.style.width = box.style.height = cs * N + 'px';
      var els = [];
      for (var i = 0; i < N * N; i++) {
        var e = R.el('div', 'cell' + (((i % N) + Math.floor(i / N)) % 2 ? ' dk' : ''), '<span></span>');
        e.setAttribute('data-i', i);
        e.style.width = e.style.height = cs + 'px';
        R.setTransform(e, (i % N) * cs, Math.floor(i / N) * cs);
        box.appendChild(e); els.push(e);
      }
      var info = R.el('div', 'muted mt', ''); info.style.fontSize = '15px';
      var row = R.el('div', 'row mt');
      var lvB = R.el('button', 'btn sm ghost', ''), newB = R.el('button', 'btn sm', 'Yeni Oyun'), helpB = R.el('button', 'btn sm ghost', 'Kurallar');
      row.appendChild(lvB); row.appendChild(newB); row.appendChild(helpB);
      stage.appendChild(box); stage.appendChild(info); stage.appendChild(row);
      var b, sel, ms, busy, lv = R.store.get('dama.lv', 1), score = R.store.get('dama.score', { me: 0, ai: 0 }), lastMove = null;

      function reset() {
        b = []; for (var k = 0; k < N * N; k++) { var r = Math.floor(k / N); b.push(r === 1 || r === 2 ? -1 : r === 5 || r === 6 ? 1 : 0); }
        sel = -1; busy = false; lastMove = null; ms = legal(b, 1);
        render(); info.innerHTML = 'Sıra sende: bir taşına dokun';
      }
      function render() {
        var targets = sel >= 0 ? ms.filter(function (m) { return m.path[0] === sel; }).map(function (m) { return m.path[m.path.length - 1]; }) : [];
        var movable = ms.map(function (m) { return m.path[0]; });
        var c1 = 0, c2 = 0;
        for (var k = 0; k < N * N; k++) {
          var v = b[k];
          if (side(v) === 1) c1++; else if (side(v) === -1) c2++;
          els[k].className = 'cell' + (((k % N) + Math.floor(k / N)) % 2 ? ' dk' : '') +
            (v === 1 ? ' p1' : v === 2 ? ' p1 k' : v === -1 ? ' p2' : v === -2 ? ' p2 k' : '') +
            (k === sel ? ' sel' : '') + (targets.indexOf(k) >= 0 ? ' tgt' : '') +
            (!busy && sel < 0 && movable.indexOf(k) >= 0 && ms[0] && ms[0].caps.length ? ' must' : '') +
            (lastMove && lastMove.path.indexOf(k) >= 0 ? ' last' : '');
        }
        R.status('Sen ' + c1 + ' · PC ' + c2 + '<br>' + score.me + '–' + score.ai);
        lvB.innerHTML = ['🙂 Kolay', '😐 Orta', '😈 Zor'][lv];
      }
      function end(win) {
        busy = true;
        if (win) score.me++; else score.ai++;
        R.store.set('dama.score', score); render();
        R.timeout(function () { R.overlay(win ? 'Kazandın! 🎉' : 'Bilgisayar kazandı', '', [{ label: 'Yeni Oyun', fn: reset }]); }, 500);
      }
      function play(m) {
        b = apply(b, m); lastMove = m; sel = -1;
        R.beep(m.caps.length ? 720 : 460, 0.07, 'triangle', 0.04);
        busy = true; ms = []; render();
        if (!legal(b, -1).length) { end(true); return; }
        info.innerHTML = 'Bilgisayar düşünüyor…';
        R.timeout(ai, 450);
      }
      function ai() {
        var opts = legal(b, -1), best = opts[0], bv = -1e9, depth = [1, 2, 3][lv];
        R.shuffle(opts);
        opts.forEach(function (m) {
          var v = lv === 0 ? evalB(apply(b, m)) + Math.random() * 8 : search(apply(b, m), 1, depth - 1, -1e9, 1e9);
          if (v > bv) { bv = v; best = m; }
        });
        b = apply(b, best); lastMove = best;
        R.beep(best.caps.length ? 600 : 360, 0.07, 'triangle', 0.04);
        ms = legal(b, 1); busy = false;
        if (!ms.length) { render(); end(false); return; }
        info.innerHTML = ms[0].caps.length ? 'Alma zorunlu! En çok taş alan hamleyi yap.' : 'Sıra sende';
        render();
      }
      R.tap(box, function (t) {
        while (t && t !== box && !(t.getAttribute && t.getAttribute('data-i'))) t = t.parentNode;
        if (!t || t === box || busy || R.overlayOpen()) return;
        var i2 = +t.getAttribute('data-i');
        if (side(b[i2]) === 1) {
          var can = ms.some(function (m) { return m.path[0] === i2; });
          sel = can ? i2 : -1;
          if (!can) { R.beep(150, 0.05, 'square', 0.03); if (ms[0] && ms[0].caps.length) info.innerHTML = 'Alma zorunlu! Parlayan taşla oyna.'; }
          render(); return;
        }
        if (sel < 0) return;
        var m = ms.filter(function (x) { return x.path[0] === sel && x.path[x.path.length - 1] === i2; })[0];
        if (m) play(m);
      });
      lvB.addEventListener('click', function () { lv = (lv + 1) % 3; R.store.set('dama.lv', lv); render(); }, false);
      newB.addEventListener('click', reset, false);
      helpB.addEventListener('click', function () {
        R.overlay('Türk Daması kuralları', '<div style="text-align:left;font-size:14px">• Taşlar bir kare <b>ileri ya da yana</b> gider, geri gitmez.<br>• Rakip taşın üstünden atlayarak alırsın. <b>Alma zorunludur</b>, en çok taş alan hamle seçilmelidir.<br>• Son sıraya ulaşan taş <b>dama</b> olur: düz çizgide istediği kadar gider, uzaktan alabilir.<br>• Rakibin hiç hamlesi kalmazsa kazanırsın.</div>', [{ label: 'Tamam' }]);
      }, false);
      reset();
    }
  });
})();
