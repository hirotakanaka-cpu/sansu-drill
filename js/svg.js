/* さんすうドリル — 図（SVG）をかく道具。画像ファイルは使わない。 */
(function (global) {
  'use strict';
  var SD = global.SD = global.SD || {};
  var C = {
    line: '#33415c', fill: '#ffe08a', fill2: '#bfe3ff', red: '#e5484d', blue: '#2f6fde',
    green: '#2f9e6b', gray: '#9aa5b8', light: '#eef2f8', text: '#1f2a44'
  };
  function f(n) { return Math.round(n * 10) / 10; }
  function svg(w, h, body, label) {
    return '<svg class="fig" viewBox="0 0 ' + w + ' ' + h + '" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="' +
      (label || 'ず') + '" font-family="inherit">' + body + '</svg>';
  }
  function text(x, y, s, opt) {
    opt = opt || {};
    return '<text x="' + f(x) + '" y="' + f(y) + '" font-size="' + (opt.size || 18) + '" text-anchor="' + (opt.anchor || 'middle') +
      '" dominant-baseline="middle" fill="' + (opt.color || C.text) + '"' + (opt.bold ? ' font-weight="bold"' : '') + '>' +
      SD.esc(s) + '</text>';
  }
  function line(x1, y1, x2, y2, opt) {
    opt = opt || {};
    return '<line x1="' + f(x1) + '" y1="' + f(y1) + '" x2="' + f(x2) + '" y2="' + f(y2) + '" stroke="' + (opt.color || C.line) +
      '" stroke-width="' + (opt.w || 2) + '"' + (opt.dash ? ' stroke-dasharray="6 5"' : '') + ' stroke-linecap="round"/>';
  }
  function arrowHead(x, y, dir, color) { // dir: 'down' | 'left' | 'right'
    var p;
    if (dir === 'down') p = [[x, y], [x - 7, y - 12], [x + 7, y - 12]];
    else if (dir === 'left') p = [[x, y], [x + 12, y - 7], [x + 12, y + 7]];
    else p = [[x, y], [x - 12, y - 7], [x - 12, y + 7]];
    return '<polygon points="' + p.map(function (q) { return f(q[0]) + ',' + f(q[1]); }).join(' ') + '" fill="' + (color || C.red) + '"/>';
  }
  var S = SD.svg = {};

  /* 円：中心・半径・直径の線、ラベルつき
     opt: { label: 'cm のラベル', mark: 'center'|'radius'|'diameter', showRadius, showDiameter } */
  S.circle = function (opt) {
    opt = opt || {};
    var w = 260, h = 220, cx = 130, cy = 110, r = 90, b = '';
    b += '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="' + C.fill2 + '" stroke="' + C.line + '" stroke-width="3"/>';
    if (opt.showDiameter) {
      b += line(cx - r, cy, cx + r, cy, { color: opt.mark === 'diameter' ? C.red : C.line, w: opt.mark === 'diameter' ? 4 : 2 });
      if (opt.diameterLabel) b += text(cx, cy + 18, opt.diameterLabel, { bold: true, color: C.red });
    }
    if (opt.showRadius) {
      var ex = cx + r * Math.cos(-Math.PI / 4), ey = cy + r * Math.sin(-Math.PI / 4);
      b += line(cx, cy, ex, ey, { color: opt.mark === 'radius' ? C.red : C.line, w: opt.mark === 'radius' ? 4 : 2 });
      if (opt.radiusLabel) b += text(cx + 52, cy - 24, opt.radiusLabel, { bold: true, color: C.red });
    }
    b += '<circle cx="' + cx + '" cy="' + cy + '" r="' + (opt.mark === 'center' ? 6 : 4) + '" fill="' + (opt.mark === 'center' ? C.red : C.line) + '"/>';
    if (opt.mark) {
      var tx, ty;
      if (opt.mark === 'center') { tx = cx - 40; ty = cy + 40; b += line(tx + 10, ty - 10, cx - 6, cy + 6, { color: C.red }); }
      else if (opt.mark === 'radius') { tx = cx + 95; ty = 30; b += line(tx - 10, ty + 8, cx + 40, cy - 40, { color: C.red }); }
      else { tx = cx - 95; ty = 30; b += line(tx + 6, ty + 10, cx - 60, cy - 2, { color: C.red }); }
      b += text(tx, ty, '？', { size: 26, bold: true, color: C.red });
    }
    return svg(w, h, b, 'えん');
  };

  /* 三角形（3つのへんの長さから形をつくる） */
  S.triangle = function (a, bb, c, opt) {
    opt = opt || {};
    // へん c を下に、へん b を左、へん a を右
    var x = (bb * bb + c * c - a * a) / (2 * c), y = Math.sqrt(Math.max(0, bb * bb - x * x));
    var pts = [[0, 0], [c, 0], [x, y]];
    var minX = Math.min(0, x), maxX = Math.max(c, x);
    var W = 280, H = 220, pad = 36;
    var sc = Math.min((W - pad * 2) / (maxX - minX), (H - pad * 2) / Math.max(y, 1));
    var P = pts.map(function (p) { return [pad + (p[0] - minX) * sc + ((W - pad * 2) - (maxX - minX) * sc) / 2, H - pad - p[1] * sc]; });
    var body = '<polygon points="' + P.map(function (p) { return f(p[0]) + ',' + f(p[1]); }).join(' ') +
      '" fill="' + C.fill + '" stroke="' + C.line + '" stroke-width="3" stroke-linejoin="round"/>';
    var cx = (P[0][0] + P[1][0] + P[2][0]) / 3, cy = (P[0][1] + P[1][1] + P[2][1]) / 3;
    function lab(p, q, s) {
      var mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2, dx = mx - cx, dy = my - cy, L = Math.sqrt(dx * dx + dy * dy) || 1;
      return text(mx + dx / L * 22, my + dy / L * 22, s, { bold: true });
    }
    if (opt.labels !== false) {
      var u = opt.unit || 'cm';
      body += lab(P[0], P[1], c + u) + lab(P[0], P[2], bb + u) + lab(P[1], P[2], a + u);
    }
    if (opt.vertex) { // ちょう点の名前（ア・イ・ウ）
      for (var i = 0; i < 3; i++) {
        var dx = P[i][0] - cx, dy = P[i][1] - cy, L = Math.sqrt(dx * dx + dy * dy) || 1;
        body += text(P[i][0] + dx / L * 20, P[i][1] + dy / L * 20, opt.vertex[i], { bold: true, color: C.blue, size: 20 });
      }
    }
    return svg(W, H, body, 'さんかくけい');
  };

  /* 円と中心から2本の半径でできる三角形 */
  S.circleTriangle = function (r) {
    var cx = 130, cy = 115, R = 90, a1 = -Math.PI * 0.85, a2 = -Math.PI * 0.2;
    var p1 = [cx + R * Math.cos(a1), cy + R * Math.sin(a1)], p2 = [cx + R * Math.cos(a2), cy + R * Math.sin(a2)];
    var b = '<circle cx="' + cx + '" cy="' + cy + '" r="' + R + '" fill="none" stroke="' + C.gray + '" stroke-width="2"/>';
    b += '<polygon points="' + [[cx, cy], p1, p2].map(function (p) { return f(p[0]) + ',' + f(p[1]); }).join(' ') + '" fill="' + C.fill + '" stroke="' + C.line + '" stroke-width="3"/>';
    b += '<circle cx="' + cx + '" cy="' + cy + '" r="4" fill="' + C.line + '"/>';
    b += text(cx - 50, cy - 10, r + 'cm', { bold: true }) + text(cx + 52, cy - 2, r + 'cm', { bold: true });
    return svg(260, 220, b, 'えんと さんかくけい');
  };

  /* テープ図：parts 等分、filled 個に色 */
  S.tape = function (parts, filled, opt) {
    opt = opt || {};
    var W = 320, x0 = 20, w = 280, y = 34, h = 44, b = '';
    for (var i = 0; i < parts; i++) {
      var xx = x0 + w * i / parts;
      b += '<rect x="' + f(xx) + '" y="' + y + '" width="' + f(w / parts) + '" height="' + h + '" fill="' + (i < filled ? C.fill : '#fff') +
        '" stroke="' + C.line + '" stroke-width="2"/>';
    }
    if (opt.total) {
      b += line(x0, y - 14, x0 + w, y - 14, { color: C.gray }) + line(x0, y - 20, x0, y - 8, { color: C.gray }) + line(x0 + w, y - 20, x0 + w, y - 8, { color: C.gray });
      b += text(x0 + w / 2, y - 26, opt.total, { size: 16 });
    }
    var H = y + h + 14;
    if (opt.second) { // 下にもう1本（大きさくらべ用）
      var p2 = opt.second[0], f2 = opt.second[1], y2 = y + h + 16;
      for (var j = 0; j < p2; j++) {
        b += '<rect x="' + f(x0 + w * j / p2) + '" y="' + y2 + '" width="' + f(w / p2) + '" height="' + h + '" fill="' + (j < f2 ? C.fill2 : '#fff') +
          '" stroke="' + C.line + '" stroke-width="2"/>';
      }
      H = y2 + h + 14;
    }
    return svg(W, H, b, 'テープず');
  };

  /* 分数の たし算・ひき算の テープ：1 を b こに 分けた テープ。
     add: 黄 a こ ＋ 青 c こ。 sub: 黄 a こ の うち 右の c こに × （とる） */
  S.fracCalc = function (b, a, c, add) {
    var W = 340, x0 = 20, w = 300, y = 46, h = 44, cw = w / b, bd = '';
    for (var i = 0; i < b; i++) {
      var xx = x0 + cw * i, fill = '#fff';
      if (add) fill = i < a ? C.fill : i < a + c ? C.fill2 : '#fff';
      else fill = i < a ? C.fill : '#fff';
      bd += '<rect x="' + f(xx) + '" y="' + y + '" width="' + f(cw) + '" height="' + h + '" fill="' + fill + '" stroke="' + C.line + '" stroke-width="2"/>';
      if (!add && i >= a - c && i < a) { // とる ところ
        bd += line(xx + 4, y + 4, xx + cw - 4, y + h - 4, { color: C.red, w: 3 }) + line(xx + cw - 4, y + 4, xx + 4, y + h - 4, { color: C.red, w: 3 });
      }
    }
    function brace(from, to, label, color, up) {
      var x1 = x0 + cw * from + 3, x2 = x0 + cw * to - 3, yy = up ? y - 10 : y + h + 10, s = '';
      s += line(x1, yy, x2, yy, { color: color, w: 2 }) + line(x1, yy, x1, yy + (up ? 6 : -6), { color: color, w: 2 }) + line(x2, yy, x2, yy + (up ? 6 : -6), { color: color, w: 2 });
      s += text((x1 + x2) / 2, up ? yy - 14 : yy + 15, label, { size: 15, color: color, bold: true });
      return s;
    }
    var top = a === b ? '1' : a + '/' + b;
    bd += brace(0, a, add ? top : (a === b ? '1（= ' + b + '/' + b + '）' : top), '#a8661a', true);
    if (add) bd += brace(a, a + c, c + '/' + b, C.blue, true);
    else bd += brace(a - c, a, 'とる ' + c + '/' + b, C.red, false);
    var H = y + h + (add ? 34 : 40);
    if (add) bd += text(x0 + w / 2, y + h + 18, 'テープ ぜんぶで 1（1/' + b + ' が ' + b + 'こ）', { size: 13, color: C.gray });
    return svg(W, H, bd, 'ぶんすうの テープ');
  };

  /* 小数の タイル：1 = タイル 1まい、0.1 = タイルを 10に 分けた 1本。
     rows: [{ n: 0.1が いくつ, label: '2.4' }], unit: '1' / '1L' / '1cm' など */
  S.decTiles = function (rows, unit) {
    var W = 340, lx = 56, maxT = 1;
    rows.forEach(function (r) { maxT = Math.max(maxT, Math.ceil(r.n / 10)); lx = Math.max(lx, String(r.label).length * 10 + 14); });
    var tw = Math.min(42, (W - lx - 6) / maxT - 4), th = 34, gap = 4, rowH = th + 18, b = '';
    rows.forEach(function (r, ri) {
      var y = 14 + ri * rowH, full = Math.floor(r.n / 10), part = r.n % 10;
      b += text(lx - 8, y + th / 2, r.label, { anchor: 'end', size: 16, bold: true, color: ri ? C.blue : '#a8661a' });
      var tiles = full + (part ? 1 : 0);
      for (var t = 0; t < tiles; t++) {
        var x = lx + t * (tw + gap), cols = t < full ? 10 : part, cwid = tw / 10;
        b += '<rect x="' + f(x) + '" y="' + y + '" width="' + f(tw) + '" height="' + th + '" fill="#fff" stroke="' + C.line + '" stroke-width="1.5"/>';
        b += '<rect x="' + f(x) + '" y="' + y + '" width="' + f(cwid * cols) + '" height="' + th + '" fill="' + (ri ? C.fill2 : C.fill) + '"/>';
        for (var k = 1; k < 10; k++) b += line(x + cwid * k, y, x + cwid * k, y + th, { color: '#c3cbd8', w: 0.8 });
        b += '<rect x="' + f(x) + '" y="' + y + '" width="' + f(tw) + '" height="' + th + '" fill="none" stroke="' + C.line + '" stroke-width="1.5"/>';
      }
    });
    var H = 14 + rows.length * rowH + 6;
    b += text(W / 2, H + 2, 'タイル 1まい = ' + (unit || '1') + '　／　ほそい 1本 = 0.' + '1' + (unit && unit !== '1' ? unit.replace(/^1/, '') : ''), { size: 13, color: C.gray });
    return svg(W, H + 14, b, 'しょうすうの タイル');
  };

  /* 数直線：min〜max を divisions 等分。arrowAt は目もりの番号。labels: {目もり番号: 'ラベル'} */
  S.numberLine = function (divisions, arrowAt, labels, opt) {
    opt = opt || {};
    var W = 340, x0 = 24, w = 292, y = 70, b = '';
    b += line(x0 - 8, y, x0 + w + 12, y, { w: 3 });
    for (var i = 0; i <= divisions; i++) {
      var xx = x0 + w * i / divisions, big = labels && labels[i] !== undefined;
      b += line(xx, y - (big ? 12 : 8), xx, y + (big ? 12 : 8), { w: big ? 3 : 2 });
      if (big) b += text(xx, y + 30, labels[i], { size: 18, bold: true });
    }
    if (arrowAt !== null && arrowAt !== undefined) {
      var ax = x0 + w * arrowAt / divisions;
      b += line(ax, 18, ax, y - 18, { color: C.red, w: 3 }) + arrowHead(ax, y - 12, 'down', C.red);
      b += text(ax, 12, opt.arrowLabel || '？', { color: C.red, bold: true, size: 18 });
    }
    return svg(W, 110, b, 'すうちょくせん');
  };

  /* 時計 */
  S.clock = function (h, m) {
    var cx = 110, cy = 110, R = 96, b = '';
    b += '<circle cx="' + cx + '" cy="' + cy + '" r="' + R + '" fill="#fff" stroke="' + C.line + '" stroke-width="5"/>';
    for (var i = 0; i < 60; i++) {
      var a = i * Math.PI / 30, big = i % 5 === 0;
      var r1 = big ? R - 12 : R - 7;
      b += line(cx + r1 * Math.sin(a), cy - r1 * Math.cos(a), cx + (R - 3) * Math.sin(a), cy - (R - 3) * Math.cos(a), { w: big ? 3 : 1 });
    }
    for (var n = 1; n <= 12; n++) {
      var an = n * Math.PI / 6;
      b += text(cx + (R - 28) * Math.sin(an), cy - (R - 28) * Math.cos(an) + 1, String(n), { size: 19, bold: true });
    }
    var ha = ((h % 12) + m / 60) * Math.PI / 6, ma = m * Math.PI / 30;
    b += line(cx, cy, cx + 50 * Math.sin(ha), cy - 50 * Math.cos(ha), { w: 8, color: C.line });
    b += line(cx, cy, cx + 78 * Math.sin(ma), cy - 78 * Math.cos(ma), { w: 4, color: C.blue });
    b += '<circle cx="' + cx + '" cy="' + cy + '" r="6" fill="' + C.line + '"/>';
    return svg(220, 220, b, 'とけい');
  };

  /* ぼうグラフ */
  S.barGraph = function (labels, values, step, unit, opt) {
    opt = opt || {};
    var max = Math.max.apply(null, values);
    var ticks = Math.ceil(max / step) + 1;
    var W = 340, H = 250, x0 = 52, y0 = 200, top = 30, gw = W - x0 - 12;
    var sh = (y0 - top) / ticks, b = '';
    for (var t = 0; t <= ticks; t++) {
      var yy = y0 - t * sh;
      b += line(x0, yy, x0 + gw, yy, { color: t === 0 ? C.line : '#d5dbe6', w: t === 0 ? 2 : 1 });
      if (t % (opt.labelEvery || 1) === 0) b += text(x0 - 8, yy, String(t * step), { size: 14, anchor: 'end' });
    }
    b += line(x0, y0, x0, top - 6);
    b += text(x0 - 20, top - 16, '(' + unit + ')', { size: 13 });
    var bw = gw / labels.length;
    for (var i = 0; i < labels.length; i++) {
      var bh = values[i] / step * sh, bx = x0 + bw * i + bw * 0.2;
      b += '<rect x="' + f(bx) + '" y="' + f(y0 - bh) + '" width="' + f(bw * 0.6) + '" height="' + f(bh) + '" fill="' + (opt.colors ? opt.colors[i] : C.blue) + '" opacity="0.85"/>';
      b += text(bx + bw * 0.3, y0 + 20, labels[i], { size: labels[i].length > 4 ? 12 : 15 });
    }
    return svg(W, H, b, 'ぼうグラフ');
  };

  /* 表（SVGで） rows: [[見出し…],[…]] */
  S.table = function (rows) {
    var cols = rows[0].length, cw = Math.min(110, 320 / cols), rh = 40, W = cw * cols + 4, H = rh * rows.length + 4, b = '';
    for (var r = 0; r < rows.length; r++) {
      for (var c = 0; c < cols; c++) {
        b += '<rect x="' + f(2 + c * cw) + '" y="' + (2 + r * rh) + '" width="' + f(cw) + '" height="' + rh + '" fill="' + (r === 0 ? C.light : '#fff') + '" stroke="' + C.line + '" stroke-width="1.5"/>';
        b += text(2 + c * cw + cw / 2, 2 + r * rh + rh / 2 + 1, String(rows[r][c]), { size: String(rows[r][c]).length > 5 ? 13 : 16, bold: r === 0 });
      }
    }
    return svg(W, H, b, 'ひょう');
  };

  /* そろばん：数（整数）を rods 本のけたで */
  S.soroban = function (num, rods) {
    var digits = String(num).split('').map(Number);
    while (digits.length < rods) digits.unshift(0);
    var gap = 44, W = rods * gap + 30, H = 210, beam = 72, top = 14, bottom = H - 14, b = '';
    b += '<rect x="4" y="' + (top - 8) + '" width="' + (W - 8) + '" height="' + (bottom - top + 16) + '" rx="8" fill="#8a5a2b"/>';
    b += '<rect x="12" y="' + top + '" width="' + (W - 24) + '" height="' + (bottom - top) + '" fill="#f6ead7"/>';
    var bw = 34, bh = 18;
    function bead(x, y) {
      return '<polygon points="' + f(x - bw / 2) + ',' + f(y) + ' ' + f(x) + ',' + f(y - bh / 2) + ' ' + f(x + bw / 2) + ',' + f(y) + ' ' + f(x) + ',' + f(y + bh / 2) +
        '" fill="#4a3220" stroke="#2a1c10" stroke-width="1"/>';
    }
    for (var i = 0; i < rods; i++) {
      var x = 15 + gap * i + gap / 2, d = digits[i];
      b += line(x, top, x, bottom, { color: '#b08560', w: 3 });
      // 5の玉（上）
      var up5 = top + bh / 2 + 2, down5 = beam - bh / 2 - 3;
      b += bead(x, d >= 5 ? down5 : up5);
      // 1の玉（下）4つ
      var k = d % 5;
      for (var j = 0; j < 4; j++) {
        var y;
        if (j < k) y = beam + bh / 2 + 3 + j * bh;
        else y = bottom - bh / 2 - 2 - (3 - j) * bh;
        b += bead(x, y);
      }
    }
    b += '<rect x="12" y="' + (beam - 3) + '" width="' + (W - 24) + '" height="6" fill="#4a3220"/>';
    // 定位点（一の位＝いちばん右）
    for (var p = rods - 1; p >= 0; p -= 3) {
      b += '<circle cx="' + f(15 + gap * p + gap / 2) + '" cy="' + beam + '" r="3" fill="#fff"/>';
    }
    return svg(W, H, b, 'そろばん');
  };

  /* 長方形（めんせき用） */
  S.rect = function (w, h, opt) {
    opt = opt || {};
    var W = 300, H = 230, maxW = 210, maxH = 150, sc = Math.min(maxW / w, maxH / h);
    var rw = w * sc, rh = h * sc, x = (W - rw) / 2 + 10, y = (H - rh) / 2 - 6, b = '';
    if (opt.grid) {
      for (var i = 0; i <= w; i++) b += line(x + i * sc, y, x + i * sc, y + rh, { color: '#c9d6ea', w: 1 });
      for (var j = 0; j <= h; j++) b += line(x, y + j * sc, x + rw, y + j * sc, { color: '#c9d6ea', w: 1 });
    }
    b = '<rect x="' + f(x) + '" y="' + f(y) + '" width="' + f(rw) + '" height="' + f(rh) + '" fill="' + C.fill + '" stroke="' + C.line + '" stroke-width="3"/>' + b;
    b += text(x + rw / 2, y + rh + 22, w + 'cm', { bold: true }) + text(x - 30, y + rh / 2, h + 'cm', { bold: true });
    return svg(W, H, b, 'ながしかく');
  };

  /* 三角形のめんせき：kind 'right'（直角三角形） | 'acute'（ふつう） */
  S.triArea = function (base, height, kind) {
    var W = 300, H = 230, sc = Math.min(210 / base, 150 / height), bw = base * sc, hh = height * sc;
    var x = (W - bw) / 2 + 10, y = (H + hh) / 2 - 10, b = '';
    var topX = kind === 'right' ? x : x + bw * 0.35;
    // 外がわの長方形（点線）
    b += '<rect x="' + f(x) + '" y="' + f(y - hh) + '" width="' + f(bw) + '" height="' + f(hh) + '" fill="none" stroke="' + C.gray + '" stroke-width="2" stroke-dasharray="6 5"/>';
    b += '<polygon points="' + f(x) + ',' + f(y) + ' ' + f(x + bw) + ',' + f(y) + ' ' + f(topX) + ',' + f(y - hh) + '" fill="' + C.fill + '" stroke="' + C.line + '" stroke-width="3"/>';
    if (kind !== 'right') {
      b += line(topX, y - hh, topX, y, { color: C.red, dash: true });
      b += '<polyline points="' + f(topX) + ',' + f(y - 12) + ' ' + f(topX + 12) + ',' + f(y - 12) + ' ' + f(topX + 12) + ',' + f(y) + '" fill="none" stroke="' + C.red + '" stroke-width="2"/>';
    } else {
      b += '<polyline points="' + f(x) + ',' + f(y - 14) + ' ' + f(x + 14) + ',' + f(y - 14) + ' ' + f(x + 14) + ',' + f(y) + '" fill="none" stroke="' + C.line + '" stroke-width="2"/>';
    }
    b += text(x + bw / 2, y + 22, base + 'cm', { bold: true });
    b += text(x - 30, y - hh / 2, height + 'cm', { bold: true, color: kind === 'right' ? C.text : C.red });
    if (kind !== 'right') b += text(topX + 26, y - hh / 2, '高さ', { size: 14, color: C.red });
    return svg(W, H, b, 'さんかくけい');
  };

  /* 円のめんせき：半径を示す */
  S.circleArea = function (r, opt) {
    opt = opt || {};
    var cx = 130, cy = 110, R = 88, b = '';
    b += '<circle cx="' + cx + '" cy="' + cy + '" r="' + R + '" fill="' + C.fill + '" stroke="' + C.line + '" stroke-width="3"/>';
    if (opt.diameter) {
      b += line(cx - R, cy, cx + R, cy, { color: C.red, w: 3 }) + text(cx, cy - 16, (r * 2) + 'cm', { bold: true, color: C.red });
    } else {
      b += line(cx, cy, cx + R, cy, { color: C.red, w: 3 }) + text(cx + R / 2, cy - 16, r + 'cm', { bold: true, color: C.red });
    }
    b += '<circle cx="' + cx + '" cy="' + cy + '" r="4" fill="' + C.line + '"/>';
    return svg(260, 220, b, 'えん');
  };

  /* 正方形の中にぴったり入る円（cut=true でのこりに色） */
  S.squareCircle = function (side, cut) {
    var x = 50, y = 20, s = 180, b = '';
    b += '<rect x="' + x + '" y="' + y + '" width="' + s + '" height="' + s + '" fill="' + (cut ? C.fill : '#fff') + '" stroke="' + C.line + '" stroke-width="3"/>';
    b += '<circle cx="' + (x + s / 2) + '" cy="' + (y + s / 2) + '" r="' + (s / 2) + '" fill="' + (cut ? '#fff' : C.fill2) + '" stroke="' + C.line + '" stroke-width="3"/>';
    b += '<circle cx="' + (x + s / 2) + '" cy="' + (y + s / 2) + '" r="4" fill="' + C.line + '"/>';
    b += text(x + s / 2, y + s + 22, side + 'cm', { bold: true });
    return svg(280, 240, b, 'ましかくと えん');
  };

  /* はこにボールがならぶ図 */
  S.balls = function (n, totalLabel) {
    var W = 320, r = Math.min(40, 280 / n / 2), x0 = (W - 2 * r * n) / 2, y = 30, b = '';
    b += '<rect x="' + f(x0 - 4) + '" y="' + (y - 4) + '" width="' + f(2 * r * n + 8) + '" height="' + f(2 * r + 8) + '" fill="#fff" stroke="' + C.line + '" stroke-width="3"/>';
    for (var i = 0; i < n; i++) {
      b += '<circle cx="' + f(x0 + r + 2 * r * i) + '" cy="' + f(y + r) + '" r="' + f(r) + '" fill="' + C.fill2 + '" stroke="' + C.line + '" stroke-width="2"/>';
    }
    var ly = y + 2 * r + 22;
    b += line(x0 - 4, ly, x0 + 2 * r * n + 4, ly, { color: C.gray }) + text(W / 2, ly + 18, totalLabel, { bold: true });
    return svg(W, ly + 34, b, 'ボール');
  };

  /* てんびん：left/right は [{label, n}] */
  S.balance = function (leftLabel, leftN, rightLabel, rightN) {
    var W = 340, H = 200, b = '';
    b += '<polygon points="170,120 150,180 190,180" fill="' + C.gray + '"/>';
    b += line(30, 120, 310, 120, { w: 6 });
    b += line(70, 120, 70, 140, {}) + line(270, 120, 270, 140, {});
    b += '<rect x="20" y="140" width="100" height="8" fill="' + C.line + '"/><rect x="220" y="140" width="100" height="8" fill="' + C.line + '"/>';
    function pile(cx, n, color, label, round) {
      var s = '', per = Math.min(n, 4), rows = Math.ceil(n / 4), size = 22;
      for (var i = 0; i < n; i++) {
        var row = Math.floor(i / 4), col = i % 4, cnt = Math.min(4, n - row * 4);
        var x = cx - (cnt * size) / 2 + col * size + size / 2, y = 128 - row * size;
        s += round ? '<circle cx="' + f(x) + '" cy="' + f(y) + '" r="10" fill="' + color + '" stroke="' + C.line + '"/>'
          : '<rect x="' + f(x - 10) + '" y="' + f(y - 10) + '" width="20" height="20" fill="' + color + '" stroke="' + C.line + '"/>';
      }
      s += text(cx, 128 - rows * size - 14, label, { size: 15, bold: true });
      return s;
    }
    b += pile(70, leftN, C.red, leftLabel, true);
    b += pile(270, rightN, C.gray, rightLabel, false);
    return svg(W, H, b, 'てんびん');
  };

  /* 木をうえる道（植木算） */
  S.trees = function (gaps, ends, lenLabel) { // ends: 'both' | 'none'
    var W = 340, x0 = 24, w = 292, y = 70, b = '';
    b += line(x0, y, x0 + w, y, { w: 4, color: '#b08560' });
    var start = ends === 'both' ? 0 : 1, end = ends === 'both' ? gaps : gaps - 1;
    for (var i = start; i <= end; i++) {
      var x = x0 + w * i / gaps;
      b += '<circle cx="' + f(x) + '" cy="' + (y - 22) + '" r="11" fill="' + C.green + '"/>' + line(x, y - 12, x, y, { color: '#8a5a2b', w: 3 });
    }
    if (ends === 'none') {
      b += '<rect x="' + (x0 - 14) + '" y="' + (y - 36) + '" width="14" height="36" fill="' + C.gray + '"/>';
      b += '<rect x="' + (x0 + w) + '" y="' + (y - 36) + '" width="14" height="36" fill="' + C.gray + '"/>';
    }
    b += line(x0, y + 18, x0 + w, y + 18, { color: C.gray }) + text(x0 + w / 2, y + 34, lenLabel, { bold: true });
    return svg(W, 120, b, 'みちと 木');
  };

  /* 線分図：2本の線。big/small は長さ（数）、labels は左の名前。diffLabel・totalLabel は「？cm」など */
  S.senbun = function (bigName, smallName, big, small, diffLabel, totalLabel) {
    var W = 350, x0 = 92, maxW = 150, sc = maxW / big, y1 = 40, y2 = 100, b = '';
    var wb = big * sc, ws = small * sc;
    b += text(x0 - 10, y1, bigName, { anchor: 'end', size: 16, bold: true }) + text(x0 - 10, y2, smallName, { anchor: 'end', size: 16, bold: true });
    b += '<rect x="' + x0 + '" y="' + (y1 - 10) + '" width="' + f(ws) + '" height="20" fill="' + C.fill + '" stroke="' + C.line + '" stroke-width="2"/>';
    b += '<rect x="' + f(x0 + ws) + '" y="' + (y1 - 10) + '" width="' + f(wb - ws) + '" height="20" fill="' + C.fill2 + '" stroke="' + C.line + '" stroke-width="2" stroke-dasharray="5 4"/>';
    b += '<rect x="' + x0 + '" y="' + (y2 - 10) + '" width="' + f(ws) + '" height="20" fill="' + C.fill + '" stroke="' + C.line + '" stroke-width="2"/>';
    if (diffLabel) b += text(x0 + ws + (wb - ws) / 2, y1 - 22, diffLabel, { size: 15, color: C.blue, bold: true });
    b += line(x0 + ws, y1 + 12, x0 + ws, y2 - 12, { color: C.gray, dash: true });
    if (totalLabel) {
      var bx = x0 + wb + 14;
      b += '<path d="M' + f(bx) + ' ' + (y1 - 10) + ' q10 0 10 10 v' + (y2 - y1 - 10) + ' q0 10 -10 10" fill="none" stroke="' + C.red + '" stroke-width="2"/>';
      var tl = String(totalLabel).split(' ');
      var tail = tl.length > 1 ? tl.slice(1).join(' ') : '';
      b += text(bx + 14, (y1 + y2) / 2 - (tail ? 9 : 0), tl[0], { anchor: 'start', size: 15, color: C.red, bold: true });
      if (tail) b += text(bx + 14, (y1 + y2) / 2 + 11, tail, { anchor: 'start', size: 15, color: C.red, bold: true });
    }
    return svg(W, 130, b, 'せんぶんず');
  };

  /* ボールを三角形にならべた図（k だん）。外がわの中心を むすぶ */
  S.ballTriangle = function (k) {
    var W = 300, r = Math.min(26, 120 / k), H = 2 * r * k * 0.87 + 2 * r + 20, b = '', pts = [];
    for (var row = 0; row < k; row++) {
      for (var i = 0; i <= row; i++) {
        var x = W / 2 + (i - row / 2) * 2 * r, y = 10 + r + row * 2 * r * 0.87;
        b += '<circle cx="' + f(x) + '" cy="' + f(y) + '" r="' + f(r) + '" fill="' + C.fill2 + '" stroke="' + C.line + '" stroke-width="1.5"/>';
        if ((row === 0) || (row === k - 1 && (i === 0 || i === row))) pts.push([x, y]);
      }
    }
    b += '<polygon points="' + pts.map(function (p) { return f(p[0]) + ',' + f(p[1]); }).join(' ') + '" fill="none" stroke="' + C.red + '" stroke-width="3"/>';
    return svg(W, H, b, 'ボールの さんかく');
  };

  /* ひっ算（HTML） */
  S.hissan = function (a, b, op) {
    var as = String(a), bs = String(b), w = Math.max(as.length, bs.length + 1) + 1;
    function row(s, pre) {
      s = String(s);
      var cells = '';
      for (var i = 0; i < w; i++) {
        var idx = i - (w - s.length);
        var ch = idx >= 0 ? s[idx] : '';
        if (i === 0 && pre) ch = pre;
        cells += '<span>' + ch + '</span>';
      }
      return '<div class="hs-row">' + cells + '</div>';
    }
    return '<div class="hissan">' + row(as) + row(bs, op) + '<div class="hs-bar"></div><div class="hs-row hs-ans">' + '<span>？</span>' + '</div></div>';
  };
})(typeof window !== 'undefined' ? window : globalThis);
