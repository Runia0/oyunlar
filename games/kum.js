// Kum Havuzu — kum, su, ateş, taş ve bitki döküp etkileşimlerini izle
(function () {
  'use strict';
  var EMPTY = 0, SAND = 1, WATER = 2, STONE = 3, FIRE = 4, PLANT = 5, SMOKE = 6, LAVA = 7;
  var TOOLS = [
    { id: SAND, n: 'Kum', c: '#e6c27a' }, { id: WATER, n: 'Su', c: '#42a5f5' }, { id: STONE, n: 'Taş', c: '#8d8d8d' },
    { id: PLANT, n: 'Bitki', c: '#66bb6a' }, { id: FIRE, n: 'Ateş', c: '#ff7043' }, { id: LAVA, n: 'Lav', c: '#ff3d00' }, { id: EMPTY, n: 'Sil', c: '#333' }
  ];

  R.register({
    id: 'kum', name: 'Kum Havuzu', icon: '⏳', color: '#e6c27a', desc: 'Element simülasyonu', cat: 'aksiyon',
    bestText: function () { return 'Serbest mod'; },
    start: function (stage) {
      var sz = R.size();
      var GW = 80, CELL = Math.max(2, Math.floor(Math.min(sz.w - 10, 480) / GW));
      var GH = Math.floor(Math.min(sz.h - 90, 600) / CELL);
      var W = GW * CELL, H = GH * CELL;
      var cv = document.createElement('canvas'); cv.width = GW; cv.height = GH;
      cv.style.width = W + 'px'; cv.style.height = H + 'px';
      cv.style.imageRendering = 'pixelated'; cv.style.borderRadius = '8px'; cv.style.background = '#111';
      var ctx = cv.getContext('2d');
      var img = ctx.createImageData(GW, GH);
      var tools = R.el('div', 'row mt');
      TOOLS.forEach(function (t, i) {
        var b = R.el('button', 'btn sm ghost kt', t.n);
        b.style.borderBottom = '3px solid ' + t.c; b.setAttribute('data-t', i);
        tools.appendChild(b);
      });
      var clearB = R.el('button', 'btn sm', '🗑');
      tools.appendChild(clearB);
      stage.appendChild(cv); stage.appendChild(tools);
      var g = new Array(GW * GH), life = new Array(GW * GH), tool = 0, painting = false, px = -1, py = -1, frame = 0;
      for (var i = 0; i < g.length; i++) { g[i] = EMPTY; life[i] = 0; }
      // başlangıçta küçük bir sahne
      for (var x = 0; x < GW; x++) for (var y = GH - 4; y < GH; y++) g[y * GW + x] = STONE;
      for (x = 20; x < 60; x++) g[(GH - 14) * GW + x] = STONE;

      function setTool(i) {
        tool = i;
        var bs = tools.querySelectorAll('.kt');
        for (var k = 0; k < bs.length; k++) bs[k].className = 'btn sm kt ' + (k === i ? 'on' : 'ghost');
      }
      function at(x2, y2) { return x2 < 0 || x2 >= GW || y2 < 0 || y2 >= GH ? STONE : g[y2 * GW + x2]; }
      function swap(a, b) { var t = g[a]; g[a] = g[b]; g[b] = t; var l = life[a]; life[a] = life[b]; life[b] = l; }
      function step() {
        frame++;
        var dirFirst = frame % 2 ? 1 : -1;
        for (var y2 = GH - 1; y2 >= 0; y2--) {
          for (var k = 0; k < GW; k++) {
            var x2 = dirFirst > 0 ? k : GW - 1 - k, i2 = y2 * GW + x2, v = g[i2];
            if (v === EMPTY || v === STONE) continue;
            var below = (y2 + 1) * GW + x2, side = Math.random() < 0.5 ? -1 : 1;
            if (v === SAND) {
              var b = at(x2, y2 + 1);
              if (b === EMPTY || b === WATER) swap(i2, below);
              else if (at(x2 + side, y2 + 1) === EMPTY || at(x2 + side, y2 + 1) === WATER) swap(i2, below + side);
            } else if (v === WATER || v === LAVA) {
              if (v === LAVA && frame % 3) continue;
              if (at(x2, y2 + 1) === EMPTY) swap(i2, below);
              else if (at(x2 + side, y2 + 1) === EMPTY) swap(i2, below + side);
              else if (at(x2 + side, y2) === EMPTY) swap(i2, i2 + side);
              else if (at(x2 - side, y2) === EMPTY) swap(i2, i2 - side);
              if (v === LAVA) {
                [[0, 1], [0, -1], [1, 0], [-1, 0]].forEach(function (d) {
                  var t = at(x2 + d[0], y2 + d[1]), j = (y2 + d[1]) * GW + x2 + d[0];
                  if (t === WATER) { g[j] = STONE; g[i2] = STONE; }
                  else if (t === PLANT || t === SAND && Math.random() < 0.002) { g[j] = FIRE; life[j] = 20 + R.rand(20); }
                });
              }
            } else if (v === FIRE) {
              life[i2]--;
              if (life[i2] <= 0) { g[i2] = Math.random() < 0.4 ? SMOKE : EMPTY; life[i2] = 30; continue; }
              [[0, 1], [0, -1], [1, 0], [-1, 0]].forEach(function (d) {
                var t = at(x2 + d[0], y2 + d[1]), j = (y2 + d[1]) * GW + x2 + d[0];
                if (t === PLANT && Math.random() < 0.3) { g[j] = FIRE; life[j] = 15 + R.rand(20); }
                if (t === WATER) { g[i2] = SMOKE; life[i2] = 20; }
              });
              if (at(x2, y2 - 1) === EMPTY && Math.random() < 0.5) swap(i2, i2 - GW);
            } else if (v === SMOKE) {
              life[i2]--;
              if (life[i2] <= 0) { g[i2] = EMPTY; continue; }
              var up = at(x2 + side, y2 - 1);
              if (up === EMPTY) swap(i2, i2 - GW + side);
              else if (at(x2, y2 - 1) === EMPTY) swap(i2, i2 - GW);
            } else if (v === PLANT) {
              if (Math.random() < 0.02) {
                var d2 = [[0, -1], [1, 0], [-1, 0], [0, 1]][R.rand(4)];
                var j2 = (y2 + d2[1]) * GW + x2 + d2[0];
                if (at(x2 + d2[0], y2 + d2[1]) === WATER) { g[j2] = PLANT; }
              }
            }
          }
        }
      }
      var COLORS = {};
      COLORS[SAND] = [230, 194, 122]; COLORS[WATER] = [66, 165, 245]; COLORS[STONE] = [120, 120, 120]; COLORS[FIRE] = [255, 112, 67];
      COLORS[PLANT] = [102, 187, 106]; COLORS[SMOKE] = [90, 90, 90]; COLORS[LAVA] = [255, 61, 0];
      function draw() {
        var d = img.data;
        for (var k = 0; k < g.length; k++) {
          var v = g[k], o = k * 4;
          if (v === EMPTY) { d[o] = 17; d[o + 1] = 17; d[o + 2] = 20; d[o + 3] = 255; continue; }
          var c = COLORS[v], j = ((k * 2654435761) >>> 28) - 8;
          if (v === FIRE) j = R.rand(60) - 30;
          d[o] = Math.max(0, Math.min(255, c[0] + j)); d[o + 1] = Math.max(0, Math.min(255, c[1] + j)); d[o + 2] = Math.max(0, Math.min(255, c[2] + j)); d[o + 3] = 255;
        }
        ctx.putImageData(img, 0, 0);
      }
      function paintAt(cx, cy) {
        var r = cv.getBoundingClientRect();
        var gx = Math.floor((cx - r.left) / CELL), gy = Math.floor((cy - r.top) / CELL);
        var t = TOOLS[tool].id, rad = t === EMPTY ? 3 : 2;
        var pts = [[gx, gy]];
        if (px >= 0) { var steps = Math.max(Math.abs(gx - px), Math.abs(gy - py)); for (var s = 1; s < steps; s++) pts.push([Math.round(px + (gx - px) * s / steps), Math.round(py + (gy - py) * s / steps)]); }
        pts.forEach(function (p) {
          for (var dy = -rad; dy <= rad; dy++) for (var dx = -rad; dx <= rad; dx++) {
            var x3 = p[0] + dx, y3 = p[1] + dy;
            if (x3 < 0 || y3 < 0 || x3 >= GW || y3 >= GH || dx * dx + dy * dy > rad * rad) continue;
            if (t !== EMPTY && t !== STONE && Math.random() < 0.4) continue;
            var k2 = y3 * GW + x3;
            if (t === EMPTY || g[k2] === EMPTY || t === FIRE) { g[k2] = t; life[k2] = t === FIRE ? 20 + R.rand(20) : 0; }
          }
        });
        px = gx; py = gy;
      }
      R.on(cv, 'touchstart', function (e) { e.preventDefault(); painting = true; px = -1; paintAt(e.touches[0].clientX, e.touches[0].clientY); });
      R.on(cv, 'touchmove', function (e) { e.preventDefault(); if (painting) paintAt(e.touches[0].clientX, e.touches[0].clientY); });
      R.on(cv, 'touchend', function () { painting = false; px = -1; });
      R.on(cv, 'mousedown', function (e) { painting = true; px = -1; paintAt(e.clientX, e.clientY); });
      R.on(cv, 'mousemove', function (e) { if (painting) paintAt(e.clientX, e.clientY); });
      R.on(document, 'mouseup', function () { painting = false; px = -1; });
      R.tap(tools, function (t) { var v = t && t.getAttribute && t.getAttribute('data-t'); if (v !== null && v !== undefined) setTool(+v); });
      clearB.addEventListener('click', function () { for (var k = 0; k < g.length; k++) { g[k] = EMPTY; life[k] = 0; } for (var xx = 0; xx < GW; xx++) for (var yy = GH - 4; yy < GH; yy++) g[yy * GW + xx] = STONE; }, false);
      var lastPaint = 0;
      R.loop(function () {
        if (painting && px >= 0 && TOOLS[tool].id !== STONE && TOOLS[tool].id !== EMPTY) {
          // parmak dururken de dökmeye devam et
          if (++lastPaint % 2 === 0) { var r2 = cv.getBoundingClientRect(); paintAt(r2.left + (px + 0.5) * CELL, r2.top + (py + 0.5) * CELL); }
        }
        step(); draw();
      });
      setTool(0);
      R.status('Kum Havuzu<br>Çiz ve izle');
    }
  });
})();
