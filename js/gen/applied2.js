/* さんすうドリル — 応用問題（その2）
   「表や図を読んで 2〜3ステップで とく」形の 組み合わせ問題。
   問題の形だけを 参考にして、お話・数は すべて 新しく つくっている。 */
(function (global) {
  'use strict';
  var SD = global.SD, reg = SD.reg, numQ = SD.numQ, choiceQ = SD.choiceQ, S = SD.svg;
  var CHOKKEI = '{直径|ちょっけい}', HANKEI = '{半径|はんけい}';
  function pint(s) { return parseInt(String(s).replace(/[^\d]/g, ''), 10); }
  function hm(t) { var h = Math.floor(t / 60), m = t % 60; return m === 0 ? h + '時' : h + '時' + m + '分'; }

  /* 1. 時こく表 ＋ 時間の計算 */
  reg('ap_jikokuhyo', { unit: 'applied', kind: 'applied', combo: ['表', 'じこくと じかん'] }, function (rng) {
    var h0 = rng.int(7, 10), buses = [], rows = [['時', '分', '分', '分', '分']];
    for (var r = 0; r < 3; r++) {
      var step = rng.pick([15, 20, 20, 25]), m = rng.int(2, 12), mins = [];
      while (m < 60 && mins.length < 4) { mins.push(m); m += step; }
      mins.forEach(function (x) { buses.push((h0 + r) * 60 + x); });
      rows.push([(h0 + r) + '時'].concat(mins.map(String), ['', '', '', ''].slice(0, 4 - mins.length)));
    }
    var html = S.table(rows), mode = rng.int(0, 2), k, q, ans;
    if (mode === 0) { // 待ち時間
      k = rng.int(1, buses.length - 1);
      var gap = buses[k] - buses[k - 1]; if (gap < 3) return null;
      var arrive = buses[k - 1] + rng.int(1, gap - 1);
      ans = buses[k] - arrive;
      q = { text: 'バスていの 時こく表です。' + hm(arrive) + 'に バスていに 着きました。つぎの バスが 発車するまで 何分 まちますか？', html: html,
        explain: ['表から、' + hm(arrive) + 'の あとで いちばん 早い バスを さがします → ' + hm(buses[k]), hm(buses[k]) + ' − ' + hm(arrive) + ' → ' + ans + '分', 'こたえ ' + ans + '分'] };
      q.verify = function () { return pint(q.answer) === buses[k] - arrive; };
      return numQ(rng, q, ans, [buses[k + 1] ? buses[k + 1] - arrive : ans + 10, gap, ans + 5, Math.abs((buses[k] % 60) - (arrive % 60) - 40) || ans + 1], { suffix: '分' });
    }
    if (mode === 1) { // 時をまたぐ 間の時間
      var cands = [];
      for (var i = 0; i < buses.length - 1; i++) if (Math.floor(buses[i] / 60) !== Math.floor(buses[i + 1] / 60)) cands.push(i);
      k = rng.pick(cands);
      if (k === undefined) return null;
      ans = buses[k + 1] - buses[k];
      var toHour = 60 - buses[k] % 60;
      q = { text: '時こく表を 見て こたえましょう。' + hm(buses[k]) + 'の バスが 発車してから、つぎの バスが 発車するまで 何分？', html: html,
        explain: ['つぎの バスは ' + hm(buses[k + 1]) + '。', hm(buses[k]) + ' から ' + Math.floor(buses[k + 1] / 60) + '時 まで → ' + toHour + '分', Math.floor(buses[k + 1] / 60) + '時 から ' + hm(buses[k + 1]) + ' まで → ' + (buses[k + 1] % 60) + '分', toHour + ' + ' + (buses[k + 1] % 60) + ' = ' + ans + '分'] };
      q.verify = function () { return pint(q.answer) === buses[k + 1] - buses[k]; };
      return numQ(rng, q, ans, [Math.abs(buses[k] % 60 - buses[k + 1] % 60), (buses[k + 1] % 60) + 100 - (buses[k] % 60) - 40, ans + 10, toHour], { suffix: '分' });
    }
    // 乗る バス → 着く 時こく
    k = rng.int(1, buses.length - 2);
    var arr2 = buses[k] - rng.int(1, Math.max(1, buses[k] - buses[k - 1] - 1)), ride = rng.int(18, 48), end = buses[k] + ride;
    ans = hm(end);
    q = { text: '時こく表の バスに 乗ります。' + hm(arr2) + 'に バスていに 着いて、つぎの バスに 乗りました。' + ride + '分 乗って おりると、何時何分？', html: html,
      explain: ['① 乗る バス： ' + hm(arr2) + 'の つぎ → ' + hm(buses[k]), '② ' + hm(buses[k]) + ' の ' + ride + '分後 を もとめます。',
        (buses[k] % 60) + ride >= 60 ? hm(buses[k]) + ' から ' + (60 - buses[k] % 60) + '分 で ' + (Math.floor(buses[k] / 60) + 1) + '時、のこり ' + (ride - (60 - buses[k] % 60)) + '分 → ' + ans : (buses[k] % 60) + ' + ' + ride + ' = ' + (end % 60) + '分 → ' + ans, 'こたえ ' + ans] };
    var wrong1 = hm(arr2 + ride), wrong2 = Math.floor(buses[k] / 60) + '時' + ((buses[k] % 60 + ride) % 60) + '分';
    return choiceQ(rng, q, ans, [wrong1, wrong2, hm(end + 10), hm(end - 5)].filter(function (w) { return !/時0分$/.test(w); }), { fill: function (rr) { return hm(end + rr.pick([-10, 5, 15, 20])); } });
  });

  /* 2. 和差算・倍（線分図 ＋ わり算） */
  reg('ap_wasa', { unit: 'applied', kind: 'applied', combo: ['たしざん・ひきざん', 'わりざん'] }, function (rng, lv) {
    var mode = rng.int(0, 2), q, ans;
    if (mode === 0) {
      var things = [['赤い リボン', '青い リボン', 'cm', 'の 長さ'], ['お兄さん', 'ゆみさん', 'まい', 'の カード'], ['大きい 雪玉', '小さい 雪玉', 'cm', 'の ' + CHOKKEI]];
      var t = rng.pick(things), small = rng.int(12, lv >= 3 ? 60 : 40), d = rng.int(2, 15) * 2, big = small + d, sum = big + small, askBig = rng.chance(0.5);
      ans = askBig ? big : small;
      q = { text: t[0] + 'と ' + t[1] + t[3] + 'を あわせると ' + sum + t[2] + '、ちがいは ' + d + t[2] + 'です。' + (askBig ? t[0] : t[1]) + 'は 何' + t[2] + '？',
        html: S.senbun(SD.plain(t[0]).replace(/ /g, ''), SD.plain(t[1]).replace(/ /g, ''), big, small, 'ちがい ' + d + t[2], 'あわせて ' + sum + t[2]),
        explain: ['線分図を 見ます。' + t[0] + 'から ちがいの ' + d + t[2] + 'を とると、2本が 同じ 長さに なります。',
          '① ' + sum + ' − ' + d + ' = ' + (sum - d) + '（小さい ほう 2つ分）', '② ' + (sum - d) + ' ÷ 2 = ' + small + '（小さい ほう）'].concat(askBig ? ['③ ' + small + ' + ' + d + ' = ' + big + '（大きい ほう）'] : []).concat(['こたえ ' + ans + t[2]]) };
      q.verify = function () { return pint(q.answer) === (askBig ? (sum + d) / 2 : (sum - d) / 2); };
      return numQ(rng, q, ans, [askBig ? small : big, sum / 2 === Math.floor(sum / 2) ? sum / 2 : ans + 2, sum - d, ans + d], { suffix: t[2] });
    }
    if (mode === 1) { // 倍より 多い／少ない
      var k = rng.pick([2, 3]), base = rng.int(3, 12) * 100, x = rng.int(1, 4) * 100, more = rng.chance(0.5);
      var other = base * k + (more ? x : -x), total = base + other;
      ans = base;
      q = { text: 'お年玉 ' + total + '円を、つかう お金と ちょ金する お金に 分けます。ちょ金する お金は、つかう お金の ' + k + 'ばいより ' + x + '円 ' + (more ? '多い' : '少ない') + 'です。つかう お金は 何円？',
        explain: ['つかう お金を 1つ分 と すると、ちょ金は ' + k + 'つ分 ' + (more ? 'より ' + x + '円 多い' : 'より ' + x + '円 少ない') + '。',
          '① ' + (more ? total + ' − ' + x : total + ' + ' + x) + ' = ' + (more ? total - x : total + x) + '（ちょうど ' + (k + 1) + 'つ分）', '② ' + (more ? total - x : total + x) + ' ÷ ' + (k + 1) + ' = ' + base, 'こたえ ' + base + '円'] };
      q.verify = function () { var v = pint(q.answer); return v + v * k + (more ? x : -x) === total; };
      var w1 = (more ? total + x : total - x) / (k + 1), w2 = total / (k + 1);
      return numQ(rng, q, ans, [w1 === Math.floor(w1) ? w1 : ans + 100, w2 === Math.floor(w2) ? w2 : ans - 100, other, (total - x) / k === Math.floor((total - x) / k) ? (total - x) / k : ans + 200], { suffix: '円', step: 100 });
    }
    var each = rng.int(3, 9) * 100, plus = rng.int(1, 5) * 100, total3 = each * 3 + plus;
    ans = each;
    q = { text: '3人で お金を 出しあって ' + total3 + '円の プレゼントを 買います。わたしと 妹は 同じ 金がく、お兄さんは わたしより ' + plus + '円 多く 出します。わたしは 何円 出す？',
      explain: ['お兄さんの 多い ' + plus + '円を のぞくと、3人とも 同じ 金がく。', '① ' + total3 + ' − ' + plus + ' = ' + (total3 - plus), '② ' + (total3 - plus) + ' ÷ 3 = ' + each, 'こたえ ' + each + '円'] };
    q.verify = function () { return pint(q.answer) * 3 + plus === total3; };
    return numQ(rng, q, ans, [each + plus, (total3 + plus) % 3 === 0 ? (total3 + plus) / 3 : ans + 100, total3 % 3 === 0 ? total3 / 3 : ans - 100, total3 - plus], { suffix: '円', step: 100 });
  });

  /* 3. 2つの 集まりの 表（表 ＋ たし算・ひき算） */
  reg('ap_kumiawase', { unit: 'applied', kind: 'applied', combo: ['表', 'たしざん・ひきざん'] }, function (rng) {
    for (var g = 0; g < 40; g++) {
      var N = rng.int(24, 36), a = rng.int(8, 20), b = rng.int(8, 20), c = rng.int(2, Math.min(a, b) - 2), none = N - a - b + c;
      if (none < 1) continue;
      var pair = rng.pick([['りんご', 'みかん'], ['サッカー', 'なわとび'], ['犬', 'ねこ']]), A = pair[0], B = pair[1];
      var rows = [['', B + '○', B + '×', '合計'], [A + '○', String(c), '', String(a)], [A + '×', '', '？', ''], ['合計', String(b), '', String(N)]];
      var mode = rng.int(0, 1), q, ans;
      if (mode === 0) {
        ans = none;
        q = { text: 'クラスの ' + N + '人に、' + A + 'と ' + B + 'が すきか 聞きました。' + A + 'が すきな 人は ' + a + '人、' + B + 'が すきな 人は ' + b + '人、どちらも すきな 人は ' + c + '人。どちらも すきではない 人（表の ？）は 何人？', html: S.table(rows),
          explain: ['① ' + A + 'だけ すき： ' + a + ' − ' + c + ' = ' + (a - c) + '人', '② ' + B + 'だけ すき： ' + b + ' − ' + c + ' = ' + (b - c) + '人', '③ どちらかが すきな 人： ' + (a - c) + ' + ' + (b - c) + ' + ' + c + ' = ' + (a + b - c) + '人', '④ ' + N + ' − ' + (a + b - c) + ' = ' + none + '人'] };
        q.verify = (function (n, aa, bb, cc) { return function () { return pint(q.answer) === n - aa - bb + cc; }; })(N, a, b, c);
        return numQ(rng, q, ans, [N - a - b > 0 ? N - a - b : none + c + 1, none + c, a + b - c, N - c], { suffix: '人' });
      }
      ans = a + b - 2 * c;
      q = { text: N + '人に 聞くと、' + A + 'が すきな 人は ' + a + '人、' + B + 'が すきな 人は ' + b + '人、どちらも すきな 人は ' + c + '人 でした。どちらか 1つだけ すきな 人は 何人？', html: S.table(rows),
        explain: ['① ' + A + 'だけ： ' + a + ' − ' + c + ' = ' + (a - c) + '人', '② ' + B + 'だけ： ' + b + ' − ' + c + ' = ' + (b - c) + '人', '③ ' + (a - c) + ' + ' + (b - c) + ' = ' + ans + '人'] };
      q.verify = (function (aa, bb, cc) { return function () { return pint(q.answer) === aa + bb - 2 * cc; }; })(a, b, c);
      return numQ(rng, q, ans, [a + b - c, a + b, ans + c * 3, none], { suffix: '人' });
    }
    return null;
  });

  /* 4. 記録の 表 ＋ 小数 */
  reg('ap_hyou_shosu', { unit: 'applied', kind: 'applied', combo: ['表', 'しょうすう'] }, function (rng) {
    for (var g = 0; g < 40; g++) {
      var groups = ['1組', '2組', '3組'], vals = groups.map(function () { return [0, 1, 2].map(function () { return rng.int(380, 520); }); });
      var totals = vals.map(function (v) { return v[0] + v[1] + v[2]; });
      var minT = Math.min.apply(null, totals);
      if (totals.filter(function (t) { return t === minT; }).length > 1) continue;
      var rows = [['', '1組', '2組', '3組']];
      for (var r = 0; r < 3; r++) rows.push([(r + 1) + '人目'].concat(vals.map(function (v) { return SD.tenths(v[r]) + '秒'; })));
      var mode = rng.int(0, 2), q, ans;
      if (mode === 0) {
        var gi = rng.int(0, 2), v = vals[gi];
        ans = totals[gi];
        q = { text: 'リレーの 記ろくの 表です。' + groups[gi] + 'の 3人の 時間を あわせると 何秒？', html: S.table(rows),
          explain: ['小数点の いちを そろえて たします。', SD.tenths(v[0]) + ' + ' + SD.tenths(v[1]) + ' + ' + SD.tenths(v[2]) + ' = ' + SD.tenths(ans), 'こたえ ' + SD.tenths(ans) + '秒'] };
        q.verify = function () { return Math.round(parseFloat(q.answer) * 10) === v[0] + v[1] + v[2]; };
        return numQ(rng, q, ans, [ans + 10, ans - 10, ans + 1, Math.floor(ans / 10)], { tenths: true, suffix: '秒' });
      }
      if (mode === 1) {
        ans = groups[totals.indexOf(minT)];
        q = { text: 'リレーの 記ろくの 表です。3人の 合計の 時間が いちばん みじかい 組が かちです。かったのは どの組？', html: S.table(rows),
          explain: groups.map(function (gname, i) { return gname + '： ' + vals[i].map(SD.tenths).join(' + ') + ' = ' + SD.tenths(totals[i]) + '秒'; }).concat(['時間が みじかい ほうが はやい。こたえ ' + ans]) };
        return choiceQ(rng, q, ans, groups.filter(function (x) { return x !== ans; }), { n: 3 });
      }
      var ri = rng.int(0, 2), i1 = rng.int(0, 2), i2 = (i1 + 1 + rng.int(0, 1)) % 3;
      var x1 = vals[i1][ri], x2 = vals[i2][ri];
      if (x1 === x2) continue;
      var fast = x1 < x2 ? i1 : i2, d = Math.abs(x1 - x2);
      ans = groups[fast] + 'が ' + SD.tenths(d) + '秒 はやい';
      q = { text: (ri + 1) + '人目の 記ろくを くらべます。' + groups[i1] + 'と ' + groups[i2] + 'では、どちらが 何秒 はやい？', html: S.table(rows),
        explain: [groups[i1] + ' ' + SD.tenths(x1) + '秒、' + groups[i2] + ' ' + SD.tenths(x2) + '秒。時間が みじかい ほうが はやい。', SD.tenths(Math.max(x1, x2)) + ' − ' + SD.tenths(Math.min(x1, x2)) + ' = ' + SD.tenths(d), 'こたえ ' + ans] };
      var slow = fast === i1 ? i2 : i1;
      return choiceQ(rng, q, ans, [groups[slow] + 'が ' + SD.tenths(d) + '秒 はやい', groups[fast] + 'が ' + SD.tenths(d + 10) + '秒 はやい', groups[fast] + 'が ' + SD.tenths(d > 1 ? d - 1 : d + 1) + '秒 はやい'], {});
    }
    return null;
  });

  /* 5. かさ ＋ 分数（1L を 等分した ます） */
  reg('ap_kasa_bunsu', { unit: 'applied', kind: 'applied', combo: ['かさ', 'ぶんすう'] }, function (rng) {
    var b = rng.pick([5, 8, 10, 10, 12]), a = rng.int(1, b - 3), k = rng.int(1, b - a - 1), s = a + k, rest = rng.chance(0.5), q, ans;
    var html = S.tape(b, a, { total: '1L ます' });
    if (!rest) {
      ans = s + '/' + b + 'L';
      q = { text: '1L ますを ' + b + 'こに 分けた 目もりの ' + a + '目もり まで 水が 入って います。そこへ 1/' + b + 'L の コップで ' + k + 'はい 水を 入れると、水は 何L？', html: html,
        explain: ['① ますの 水： 1目もりは 1/' + b + 'L なので ' + a + '/' + b + 'L', '② コップ ' + k + 'はい： ' + k + '/' + b + 'L', '③ ' + a + '/' + b + ' + ' + k + '/' + b + ' = ' + s + '/' + b, 'こたえ ' + ans] };
      q.verify = function () { return Math.abs(SD.fracValueLoose(q.answer) - s / b) < 1e-9; };
    } else {
      ans = (b - s) + '/' + b + 'L';
      q = { text: '1L ますを ' + b + 'こに 分けた 目もりの ' + a + '目もり まで 水が 入って います。1/' + b + 'L の コップで ' + k + 'はい たすと、1L まで あと 何L？', html: html,
        explain: ['① 水は ' + a + '/' + b + ' + ' + k + '/' + b + ' = ' + s + '/' + b + 'L', '② 1L は ' + b + '/' + b + 'L', '③ ' + b + '/' + b + ' − ' + s + '/' + b + ' = ' + (b - s) + '/' + b, 'こたえ ' + ans] };
      q.verify = function () { return Math.abs(SD.fracValueLoose(q.answer) - (b - s) / b) < 1e-9; };
    }
    var v = rest ? b - s : s;
    var wr = [(v + 1 < b ? (v + 1) + '/' + b + 'L' : null), (v - 1 >= 1 ? (v - 1) + '/' + b + 'L' : null), (rest ? (s < b ? s + '/' + b + 'L' : null) : (b - s) + '/' + b + 'L'), (2 * b <= 12 ? v + '/' + (2 * b) + 'L' : null), k + '/' + b + 'L'];
    return choiceQ(rng, q, ans, wr, { equal: function (x) { var w = SD.fracValueLoose(x); return w !== null && Math.abs(w - v / b) < 1e-9; }, fill: function (r) { return r.int(1, b - 1) + '/' + b + 'L'; } });
  });

  /* 6. 球を 三角形に ならべる（円と球 ＋ 三角形） */
  reg('ap_kyu_sankaku', { unit: 'applied', kind: 'applied', combo: ['円と 球', '三角形'] }, function (rng) {
    var r = rng.int(2, 6), k = rng.int(3, 5), side = (k - 1) * 2 * r, per = side * 3, more = rng.chance(0.35), q, ans;
    if (!more) {
      ans = per;
      q = { text: HANKEI + ' ' + r + 'cm の ボールを、図のように ' + k + 'だんの 三角形に ならべました。外がわの ボールの 中心を むすんだ 三角形の まわりの 長さは 何cm？', html: S.ballTriangle(k),
        explain: ['① となりの ボールの 中心と 中心の 間は ' + CHOKKEI + '1つ分： ' + r + ' × 2 = ' + (2 * r) + 'cm', '② 1つの へんには 中心の 間が ' + (k - 1) + 'つ： ' + (2 * r) + ' × ' + (k - 1) + ' = ' + side + 'cm', '③ 正三角形なので まわりは ' + side + ' × 3 = ' + per + 'cm'] };
      q.verify = function () { return pint(q.answer) === (k - 1) * 2 * r * 3; };
      return numQ(rng, q, ans, [k * 2 * r * 3, (k - 1) * r * 3, side, per + 2 * r], { suffix: 'cm' });
    }
    ans = 2 * r * 3;
    q = { text: HANKEI + ' ' + r + 'cm の ボールを ' + k + 'だんの 三角形に ならべて います。もう 1だん ふやして ' + (k + 1) + 'だんに すると、外がわの 中心を むすんだ 三角形の まわりは 何cm 長く なる？', html: S.ballTriangle(k),
      explain: ['1だん ふえると、1つの へんが 中心の 間 1つ分（' + CHOKKEI + ' ' + (2 * r) + 'cm）のびます。', '3つの へんが のびるので ' + (2 * r) + ' × 3 = ' + ans + 'cm'] };
    q.verify = function () { return pint(q.answer) === 6 * r; };
    return numQ(rng, q, ans, [2 * r, r * 3, ans * 2, (k + 1) * 2 * r * 3], { suffix: 'cm' });
  });
})(typeof window !== 'undefined' ? window : globalThis);
