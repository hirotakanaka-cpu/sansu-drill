/* さんすうドリル — 基本問題のジェネレータ
   表記：ひらがな中心。3年生までの漢字だけ。むずかしい漢字は {漢字|かな} でふりがな。 */
(function (global) {
  'use strict';
  var SD = global.SD, reg = SD.reg, numQ = SD.numQ, choiceQ = SD.choiceQ, S = SD.svg;
  var HANKEI = '{半径|はんけい}', CHOKKEI = '{直径|ちょっけい}', NITOUHEN = '{二等辺三角形|にとうへんさんかくけい}';

  function digits(n) { return String(n).split('').map(Number); }
  // くり上がりをわすれた たし算（よくある まちがい）
  function addNoCarry(a, b) {
    var x = digits(a).reverse(), y = digits(b).reverse(), out = '';
    for (var i = 0; i < Math.max(x.length, y.length); i++) out = (((x[i] || 0) + (y[i] || 0)) % 10) + out;
    return +out;
  }
  // くり下がりで 大きい方から 小さい方を ひいてしまう まちがい
  function subAbsDigits(a, b) {
    var x = digits(a).reverse(), y = digits(b).reverse(), out = '';
    for (var i = 0; i < x.length; i++) out = Math.abs((x[i] || 0) - (y[i] || 0)) + out;
    return +out;
  }
  // かけ算で くり上がりを たさない まちがい（47×3 → 121）
  function mulNoCarry(a, b) {
    var x = digits(a).reverse(), out = '';
    for (var i = 0; i < x.length; i++) {
      var p = x[i] * b;
      out = (i === x.length - 1 ? String(p) : String(p % 10)) + out;
    }
    return +out;
  }
  var KURAI = ['一', '十', '百', '千', '一万', '十万', '百万', '千万'];

  /* ======================= かけざん ======================= */
  reg('k_hissan', { unit: 'kakezan', kind: 'basic' }, function (rng, lv) {
    var two = lv >= 2 && rng.chance(0.45), three = two && rng.chance(0.35);
    var a, b, ans, ex = [], wr = [];
    if (two) {
      a = three ? rng.int(102, lv >= 4 ? 489 : 349) : rng.int(12, lv >= 4 ? 89 : 48); b = rng.int(11, lv >= 4 ? 39 : 24);
      var b1 = b % 10, b10 = Math.floor(b / 10);
      ans = a * b;
      ex = ['かける数を 一のくらいと 十のくらいに 分けて 考えます。',
        '① ' + a + ' × ' + b1 + ' = ' + (a * b1),
        '② ' + a + ' × ' + b10 + ' = ' + (a * b10) + ' → 十のくらいの 計算なので 1けた 左に ずらして ' + (a * b10 * 10),
        '③ ' + (a * b1) + ' + ' + (a * b10 * 10) + ' = ' + ans,
        'こたえ ' + ans];
      wr = [a * b1 + a * b10, ans + 10, ans - 10, ans + 100];
    } else {
      a = rng.int(lv >= 3 ? 102 : 23, lv >= 3 ? 899 : 98); b = rng.int(2, 9);
      ans = a * b;
      var d = digits(a).reverse(), carry = 0, names = ['一', '十', '百'];
      ex.push('一のくらいから じゅんに かけて いきます。');
      for (var i = 0; i < d.length; i++) {
        var p = d[i] * b + carry;
        ex.push(names[i] + 'のくらい： ' + d[i] + ' × ' + b + (carry ? ' ＋ くり上がり ' + carry : '') + ' = ' + p +
          (i < d.length - 1 && p >= 10 ? '（' + (p % 10) + ' を 書いて、' + Math.floor(p / 10) + ' くり上がり）' : ''));
        carry = Math.floor(p / 10);
      }
      ex.push('こたえ ' + ans);
      wr = [mulNoCarry(a, b), ans + 10, ans - 10, ans + b];
    }
    var q = { text: '筆算で 計算しましょう。', html: S.hissan(a, b, '×'), explain: ex };
    q.verify = function () { return +q.answer === a * b; };
    return numQ(rng, q, ans, wr, { input: rng.chance(0.35) });
  });

  reg('k_bunsho', { unit: 'kakezan', kind: 'basic' }, function (rng, lv) {
    var ST = SD.story, t = rng.int(0, 4), a, b, q, ans, suf, who = ST.who(rng);
    if (t === 0) {
      var it = ST.thing(rng);
      a = rng.int(4, lv >= 3 ? 32 : 24); b = rng.int(3, 9); suf = it.c;
      q = { text: '1' + it.box + 'に ' + it.n + 'が ' + a + it.c + ' 入っています。' + b + it.box + ' では、' + it.n + 'は ぜんぶで 何' + it.c + '？' };
    } else if (t === 1) {
      var sh = ST.shop(rng);
      a = ST.price(rng, sh); b = rng.int(2, a >= 300 ? 3 : 8); suf = '円';
      q = { text: who + 'は 1' + sh.c + ' ' + a + '円の ' + sh.n + 'を ' + b + sh.c + ' 買いました。ぜんぶで 何円？' };
    } else if (t === 2) {
      var dy = ST.daily(rng);
      a = dy.u === '円' ? rng.int(2, 9) * 10 : rng.int(12, lv >= 3 ? 45 : 30); b = rng.int(3, 7); suf = dy.u;
      q = { text: who + 'は 1日に ' + a + dy.u + 'ずつ ' + dy.v.replace(/ます$/, 'ます') + '。' + b + '日間 つづけると、ぜんぶで 何' + dy.u + '？' };
    } else if (t === 3) {
      var thing2 = rng.pick([['いす', 'きゃく', 'れつ'], ['車', 'だい', 'れつ'], ['なえ', '本', 'うね'], ['つくえ', 'こ', 'れつ']]);
      a = rng.int(6, lv >= 3 ? 25 : 18); b = rng.int(3, 9); suf = thing2[1];
      q = { text: thing2[0] + 'が 1' + thing2[2] + 'に ' + a + thing2[1] + 'ずつ、' + b + thing2[2] + ' ならんで います。' + thing2[0] + 'は ぜんぶで 何' + thing2[1] + '？' };
    } else {
      var grp = ST.group(rng), it2 = ST.thing(rng);
      a = rng.int(3, 12); b = rng.int(4, 9); suf = it2.c;
      q = { text: ST.moment(rng) + '、' + b + grp + 'に ' + it2.n + 'を ' + a + it2.c + 'ずつ くばりました。くばった ' + it2.n + 'は ぜんぶで 何' + it2.c + '？' };
    }
    ans = a * b;
    q.explain = ['1つ分の 数 × いくつ分 で ぜんぶの 数が もとめられます。', '1つ分は ' + a + suf + '、いくつ分は ' + b + '。', '式： ' + a + ' × ' + b + ' = ' + ans, 'こたえ ' + ans + suf];
    q.verify = function () { return +String(q.answer).replace(/\D/g, '') === a * b; };
    return numQ(rng, q, ans, [a + b, a * b + a, a * (b - 1), ans + 10], { suffix: suf });
  });

  /* ======================= わりざん ======================= */
  reg('w_kuku', { unit: 'warizan', kind: 'basic' }, function (rng) {
    var b = rng.int(2, 9), qq = rng.int(2, 9), a = b * qq;
    var q = {
      text: a + ' ÷ ' + b + ' = ？',
      explain: [b + ' の だんの 九九で、こたえが ' + a + ' に なるのを さがします。', b + ' × ' + qq + ' = ' + a, 'だから ' + a + ' ÷ ' + b + ' = ' + qq]
    };
    q.verify = function () { return +q.answer * b === a; };
    return numQ(rng, q, qq, [qq + 1, qq - 1, b, a - b > 0 && a - b < 30 ? a - b : qq + 2], { input: rng.chance(0.5) });
  });

  reg('w_amari', { unit: 'warizan', kind: 'basic' }, function (rng) {
    var b = rng.int(3, 9), qq = rng.int(2, 9), r = rng.int(1, b - 1), a = b * qq + r;
    var ans = qq + ' あまり ' + r;
    var wr = [];
    if (qq - 1 >= 1) wr.push((qq - 1) + ' あまり ' + (r + b));
    wr.push((qq + 1) + ' あまり ' + r);
    wr.push(qq + ' あまり ' + (r + 1 < b ? r + 1 : r - 1));
    if (b - r !== r) wr.push(qq + ' あまり ' + (b - r));
    var q = {
      text: a + ' ÷ ' + b + ' = ？',
      explain: [b + ' の だんで、' + a + ' を こえない いちばん 大きい 数を さがします。',
        b + ' × ' + qq + ' = ' + (b * qq) + '（' + b + ' × ' + (qq + 1) + ' = ' + (b * (qq + 1)) + ' だと 大きすぎる）',
        'のこりは ' + a + ' − ' + (b * qq) + ' = ' + r,
        'あまり ' + r + ' は わる数 ' + b + ' より 小さいので OK。',
        'こたえ ' + ans]
    };
    q.verify = function () { return r < b && r > 0 && b * qq + r === a; };
    return choiceQ(rng, q, ans, wr);
  });

  reg('w_bunsho', { unit: 'warizan', kind: 'basic' }, function (rng) {
    var ST = SD.story, b = rng.int(2, 9), qq = rng.int(2, 9), a = b * qq, t = rng.int(0, 3), q, ans, other, suf, who = ST.who(rng), it = ST.thing(rng);
    if (t === 0) { // 同じ数ずつ 分ける → 1人分
      q = { text: who + 'は ' + it.n + 'を ' + a + it.c + ' もって います。' + b + '人で 同じ数ずつ 分けると、1人 何' + it.c + '？' };
      ans = qq; other = b; suf = it.c;
    } else if (t === 1) { // 1人分が きまって いる → 何人
      q = { text: it.n + 'が ' + a + it.c + ' あります。1人に ' + qq + it.c + 'ずつ くばると、何人に くばれる？' };
      ans = b; other = qq; suf = '人';
    } else if (t === 2) { // 入れもの
      q = { text: it.n + ' ' + a + it.c + 'を、1' + it.box + 'に ' + qq + it.c + 'ずつ 入れます。' + it.box + 'は 何' + (it.box === 'たば' ? 'たば' : 'こ') + ' できる？' };
      ans = b; other = qq; suf = it.box === 'たば' ? 'たば' : 'こ';
    } else { // 長さを 同じに 切る
      var stuff = rng.pick(['リボン', 'ひも', 'テープ', 'はりがね']);
      q = { text: a + 'm の ' + stuff + 'を ' + b + '本に 同じ 長さに 切ります。1本 何m に なる？' };
      ans = qq; other = b; suf = 'm';
    }
    var share = t === 0 || t === 3;
    q.explain = [(share ? '同じ 数（長さ）ずつ 分けるので' : 'いくつ 分 できるかは') + ' わり算を つかいます。',
      '式： ' + a + ' ÷ ' + other + ' = ' + ans, 'たしかめ： ' + other + ' × ' + ans + ' = ' + a, 'こたえ ' + ans + suf];
    q.verify = function () { return parseInt(q.answer, 10) * other === a; };
    return numQ(rng, q, ans, [a - other, ans + 1, ans - 1, other], { suffix: suf });
  });

  /* ======================= ぶんすう（分母は12まで） ======================= */
  function fracEq(ans) {
    var v = SD.fracValueLoose(ans);
    return function (x) { var w = SD.fracValueLoose(x); return w !== null && v !== null && Math.abs(w - v) < 1e-9; };
  }
  function fv(a, b) { return (a === b) ? '1' : a + '/' + b; }

  reg('f_yomi', { unit: 'bunsu', kind: 'basic' }, function (rng) {
    var b = rng.int(3, 12), a = rng.int(1, b - 1), ans = a + '/' + b;
    var q = {
      text: '色を ぬった ところは、ぜんたいの 何分の何？', html: S.tape(b, a),
      explain: ['ぜんたいを ' + b + 'こに 同じ 大きさに 分けて います。', 'その 1つ分は 1/' + b + ' です。',
        '色を ぬった ところは ' + a + 'こ分 なので ' + ans + ' です。', '下の 数（分母）＝ 分けた 数、上の 数（分子）＝ いくつ分']
    };
    var wr = [(b - a) + '/' + b, (b - a > 0 ? a + '/' + (b - a) : null), b + '/' + a, (b + 1 <= 12 ? a + '/' + (b + 1) : null)];
    return choiceQ(rng, q, ans, wr, { equal: fracEq(ans), valid: function (x) { return SD.fracValueLoose(x) !== null; } });
  });

  reg('f_numline', { unit: 'bunsu', kind: 'basic' }, function (rng) {
    var b = rng.int(3, 10), a = rng.int(1, b - 1), ans = a + '/' + b;
    var labels = {}; labels[0] = '0'; labels[b] = '1';
    var q = {
      text: '↓の 目もりが あらわす 分数は？', html: S.numberLine(b, a, labels),
      explain: ['0 から 1 までが ' + b + 'こに 分けられて います。', 'だから 1目もりは 1/' + b + ' です。',
        '↓は 0 から ' + a + '目もり → ' + ans]
    };
    var wr = [a + '/' + (b + 1), (a + 1 < b ? (a + 1) + '/' + b : null), (a > 1 ? (a - 1) + '/' + b : null), (b - a) + '/' + b];
    return choiceQ(rng, q, ans, wr, { equal: fracEq(ans) });
  });

  reg('f_tasu', { unit: 'bunsu', kind: 'basic' }, function (rng) {
    var b = rng.int(3, 12), add = rng.chance(0.6), a, c, ans, ex, wr = [];
    if (add) {
      a = rng.int(1, b - 1); c = rng.int(1, b - a);
      ans = fv(a + c, b);
      ex = ['分母が 同じ 分数の たし算は、分子どうしを たします。', '分子： ' + a + ' + ' + c + ' = ' + (a + c),
        '分母は ' + b + ' の まま（' + b + ' + ' + b + ' に しない）。'];
      if (a + c === b) ex.push(b + '/' + b + ' は 1 と 同じ。こたえ 1');
      else ex.push('こたえ ' + ans);
      if (2 * b <= 12) wr.push((a + c) + '/' + (2 * b));
      if (a + c + 1 < b) wr.push((a + c + 1) + '/' + b);
      if (a + c - 1 >= 1) wr.push((a + c - 1) + '/' + b);
      if (a * c < b) wr.push((a * c) + '/' + b);
    } else {
      a = rng.int(2, b); c = rng.int(1, a - 1);
      ans = (a - c) + '/' + b;
      ex = ['分母が 同じ 分数の ひき算は、分子どうしを ひきます。'];
      if (a === b) ex.push('1 は ' + b + '/' + b + ' と 同じ 大きさです。');
      ex.push('分子： ' + a + ' − ' + c + ' = ' + (a - c), '分母は ' + b + ' の まま。', 'こたえ ' + ans);
      if (a + c <= b) wr.push(fv(a + c, b));
      if (a - c + 1 <= b) wr.push(fv(a - c + 1, b));
      if (a - c - 1 >= 1) wr.push((a - c - 1) + '/' + b);
    }
    var left = (a === b && !add) ? '1' : a + '/' + b;
    ex.unshift(add ? '図の テープで、黄色 ' + left + ' と 青 ' + c + '/' + b + ' を あわせた 長さを 見よう。' : '図の テープで、黄色 ' + left + ' から ×の ' + c + '/' + b + ' を とった のこりを 見よう。');
    var q = { text: left + (add ? ' + ' : ' − ') + c + '/' + b + ' = ？', html: S.fracCalc(b, a, c, add), explain: ex };
    q.verify = function () { return Math.abs(SD.fracValueLoose(q.answer) - (add ? (a + c) / b : (a - c) / b)) < 1e-9; };
    return choiceQ(rng, q, ans, wr, { equal: fracEq(ans), fill: function (r) { var n = r.int(1, b - 1); return n + '/' + b; } });
  });

  reg('f_daisho', { unit: 'bunsu', kind: 'basic' }, function (rng) {
    var mode = rng.pick(['same', 'same', 'unit', 'eq']), L, Rr, ans, ex, html;
    if (mode === 'same') {
      var b = rng.int(3, 12), a = rng.int(1, b - 1), c;
      do { c = rng.int(1, b - 1); } while (c === a);
      L = a + '/' + b; Rr = c + '/' + b; ans = a > c ? '>' : '<';
      ex = ['分母が 同じ ときは、分子が 大きい ほうが 大きい。', a + ' と ' + c + ' を くらべて ' + L + ' ' + ans + ' ' + Rr];
      html = S.tape(b, a, { second: [b, c] });
    } else if (mode === 'unit') {
      var b1 = rng.int(2, 12), b2;
      do { b2 = rng.int(2, 12); } while (b2 === b1);
      L = '1/' + b1; Rr = '1/' + b2; ans = b1 < b2 ? '>' : '<';
      ex = ['1を 分ける 数が 多いほど、1つ分は 小さく なります。', b1 + 'こに 分けた 1つ分 と ' + b2 + 'こに 分けた 1つ分 を くらべて ' + L + ' ' + ans + ' ' + Rr];
      html = S.tape(b1, 1, { second: [b2, 1] });
    } else {
      var p = rng.int(1, 2), qd = p === 1 ? rng.int(2, 4) : 3, k = rng.int(2, Math.floor(12 / qd));
      L = p + '/' + qd; Rr = (p * k) + '/' + (qd * k); ans = '=';
      ex = [L + ' の 分母と 分子に 同じ ' + k + ' を かけると ' + Rr + ' です。', '図で 見ると 同じ 長さ。だから ' + L + ' = ' + Rr];
      html = S.tape(qd, p, { second: [qd * k, p * k] });
    }
    var q = { text: '□に 入る しるしは？　　' + L + ' □ ' + Rr, html: html, explain: ex };
    q.verify = function () {
      var x = SD.fracValueLoose(L), y = SD.fracValueLoose(Rr);
      return q.answer === (Math.abs(x - y) < 1e-9 ? '=' : x > y ? '>' : '<');
    };
    return choiceQ(rng, q, ans, ['>', '<', '='].filter(function (s) { return s !== ans; }), { n: 3, keepOrder: false });
  });

  reg('f_taio', { unit: 'bunsu', kind: 'basic' }, function (rng) {
    var b = rng.int(3, 12), mode = rng.int(0, 2), q, ans, wr;
    if (mode === 0) {
      var a = rng.int(2, b);
      ans = fv(a, b);
      q = { text: '1/' + b + ' を ' + a + 'こ あつめた 数は？', html: S.tape(b, a, { total: '1' }), explain: ['1/' + b + ' が ' + a + 'こ分 → 分子が ' + a + ' に なります。', a === b ? b + '/' + b + ' は 1 と 同じ。こたえ 1' : 'こたえ ' + ans] };
      wr = [a + '/' + (b * 2 <= 12 ? b * 2 : b + 1 <= 12 ? b + 1 : b - 1), (a - 1) + '/' + b, (a + 1 < b ? (a + 1) + '/' + b : null), '1/' + a];
      return choiceQ(rng, q, ans, wr, { equal: fracEq(ans) });
    }
    if (mode === 1) {
      q = { text: '1 は 1/' + b + ' を 何こ あつめた 数？', html: S.tape(b, b, { total: '1' }), explain: ['1 を ' + b + 'こに 分けた 1つ分が 1/' + b + ' です。', 'だから 1 は 1/' + b + ' の ' + b + 'こ分。'] };
      q.verify = function () { return parseInt(q.answer, 10) === b; };
      return numQ(rng, q, b, [1, b - 1, b + 1, 10], { suffix: 'こ' });
    }
    var a2 = rng.int(2, b - 1);
    q = { text: a2 + '/' + b + ' は 1/' + b + ' を 何こ あつめた 数？', html: S.tape(b, a2, { total: '1' }), explain: [a2 + '/' + b + ' の 分子 ' + a2 + ' が、1/' + b + ' が いくつ分 かを あらわします。', 'こたえ ' + a2 + 'こ'] };
    q.verify = function () { return parseInt(q.answer, 10) === a2; };
    return numQ(rng, q, a2, [b, b - a2, a2 + 1, 1], { suffix: 'こ' });
  });

  reg('f_yakubun', { unit: 'bunsu', kind: 'basic' }, function (rng) {
    var mode = rng.int(0, 2);
    if (mode === 2) { // 通分の入口
      var pair = rng.pick([[2, 3], [3, 2], [2, 5], [5, 2], [3, 4], [4, 3], [2, 6]]), b2 = pair[1], Lc = pair[0] * pair[1];
      if (Lc > 12) Lc = 12;
      var mult = Lc / b2, a = rng.int(1, b2 - 1), ans = a * mult;
      var q0 = {
        text: a + '/' + b2 + ' と 同じ 大きさで、分母が ' + Lc + ' の 分数は □/' + Lc + '。□に 入る 数は？',
        html: S.tape(b2, a, { second: [Lc, ans] }),
        explain: ['分母を ' + b2 + ' から ' + Lc + ' に するには ' + mult + ' を かけます。', '分子にも 同じ ' + mult + ' を かけます： ' + a + ' × ' + mult + ' = ' + ans,
          'だから ' + a + '/' + b2 + ' = ' + ans + '/' + Lc, '図の 2本の テープも 同じ 長さに なって います。']
      };
      q0.verify = function () { return Math.abs(+q0.answer / Lc - a / b2) < 1e-9; };
      return numQ(rng, q0, ans, [a, a + mult, ans + 1, ans - 1].filter(function (x) { return x < Lc; }), {});
    }
    var qd = rng.int(2, 6), p = rng.int(1, qd - 1);
    while (SD.gcd(p, qd) !== 1) p = rng.int(1, qd - 1);
    var k = rng.int(2, Math.floor(12 / qd)), big = (p * k) + '/' + (qd * k), small = p + '/' + qd, q, ans2, wr;
    var exs = [small + ' の 分母と 分子に 同じ ' + k + ' を かけると ' + big + ' に なります。',
      '分母と 分子に 同じ 数を かけても（わっても） 分数の 大きさは かわりません。', '図の テープでも 同じ 長さに なって います。'];
    if (mode === 0) {
      q = { text: small + ' と 同じ 大きさの 分数は どれ？', html: S.tape(qd, p, { second: [qd * k, p * k] }), explain: exs.concat(['こたえ ' + big]) };
      ans2 = big;
      wr = [(qd + k <= 12 ? (p + k) + '/' + (qd + k) : null), p + '/' + (qd * k), (p + 1) + '/' + (qd * k), (p * k + 1) + '/' + (qd * k)];
    } else {
      q = { text: big + ' と 同じ 大きさで、分母が いちばん 小さい 分数は？', html: S.tape(qd * k, p * k, { second: [qd, p] }), explain: ['分母と 分子を 同じ 数 ' + k + ' で わります。', (p * k) + ' ÷ ' + k + ' = ' + p + '、' + (qd * k) + ' ÷ ' + k + ' = ' + qd].concat(['こたえ ' + small]) };
      ans2 = small;
      wr = [p + '/' + (qd * k), (p * k) + '/' + qd, (p + 1 < qd + 1 && qd + 1 <= 12 ? p + '/' + (qd + 1) : null), (qd * k - 1 > p * k ? (p * k) + '/' + (qd * k - 1) : null)];
    }
    return choiceQ(rng, q, ans2, wr, {
      equal: fracEq(ans2),
      valid: function (x) { var m = /^(\d+)\/(\d+)$/.exec(x); return m && +m[2] <= 12 && +m[1] > 0; },
      fill: function (r) { var d = r.int(2, 12); return r.int(1, d - 1) + '/' + d; }
    });
  });

  /* ======================= しょうすう ======================= */
  reg('s_kazoe', { unit: 'shosu', kind: 'basic' }, function (rng) {
    if (rng.chance(0.5)) {
      var n = rng.int(3, 39);
      var q = { text: '0.1 を ' + n + 'こ あつめた 数は？', html: S.decTiles([{ n: n, label: '？' }]), explain: ['0.1 が 10こで 1 に なります。', n + 'こ は 10こ が ' + Math.floor(n / 10) + 'つ と ' + (n % 10) + 'こ。', 'だから ' + SD.tenths(n)] };
      q.verify = function () { return Math.round(parseFloat(q.answer) * 10) === n; };
      return numQ(rng, q, n, [n * 10, n + 1, n - 1, n + 10].map(function (x) { return x; }).concat([]), { tenths: true });
    }
    var k = rng.int(1, 19); if (k % 10 === 0) k++;
    var labels = { 0: '0', 10: '1', 20: '2' };
    var q2 = { text: '↓の 目もりが あらわす 小数は？', html: S.numberLine(20, k, labels),
      explain: ['0 から 1 までが 10こに 分けて あるので、1目もりは 0.1 です。', '↓は 0 から ' + k + '目もり。', '0.1 が ' + k + 'こ で ' + SD.tenths(k)] };
    q2.verify = function () { return Math.round(parseFloat(q2.answer) * 10) === k; };
    return numQ(rng, q2, k, [k * 10, k + 1, k - 1, k + 10], { tenths: true });
  });

  reg('s_tashihiki', { unit: 'shosu', kind: 'basic' }, function (rng, lv) {
    var add = rng.chance(0.55), x, y, ans, wr = [];
    var mix = rng.chance(0.25);
    if (add) {
      x = mix ? rng.int(1, 8) * 10 : rng.int(11, lv >= 3 ? 99 : 59); y = rng.int(11, 59);
      ans = x + y;
      if (mix) wr.push(x / 10 + y); // 3 + 2.5 を 2.8 と するまちがい
    } else {
      x = mix ? rng.int(3, 9) * 10 : rng.int(25, lv >= 3 ? 99 : 79); y = rng.int(11, x - 2);
      if (x % 10 === 0 && y % 10 === 0) y++;
      ans = x - y;
      if (mix) wr.push(Math.abs(y - x / 10));
    }
    wr.push(ans + 1, ans - 1, ans + 10, ans - 10);
    var xs = SD.tenths(x), ys = SD.tenths(y);
    var q = {
      text: xs + (add ? ' + ' : ' − ') + ys + ' = ？',
      html: S.decTiles([{ n: x, label: xs }, { n: y, label: (add ? '+' : '−') + ys }]),
      explain: ['0.1 が いくつ分 かで 考えます。', xs + ' は 0.1 が ' + x + 'こ、' + ys + ' は 0.1 が ' + y + 'こ。',
        x + (add ? ' + ' : ' − ') + y + ' = ' + ans + ' → 0.1 が ' + ans + 'こ。', 'こたえ ' + SD.tenths(ans), '筆算では 小数点の いちを そろえて 書きます。']
    };
    q.verify = function () { return Math.round(parseFloat(q.answer) * 10) === (add ? x + y : x - y); };
    return numQ(rng, q, ans, wr, { tenths: true, input: rng.chance(0.3) });
  });

  reg('s_daisho', { unit: 'shosu', kind: 'basic' }, function (rng) {
    var x = rng.int(1, 39), y;
    do { y = rng.chance(0.4) ? rng.int(1, 4) * 10 : rng.int(1, 39); } while (y === x);
    var ans = x > y ? '>' : '<';
    var q = { text: '□に 入る しるしは？　　' + SD.tenths(x) + ' □ ' + SD.tenths(y), html: S.decTiles([{ n: x, label: SD.tenths(x) }, { n: y, label: SD.tenths(y) }]),
      explain: [SD.tenths(x) + ' は 0.1 が ' + x + 'こ、' + SD.tenths(y) + ' は 0.1 が ' + y + 'こ。', x + ' と ' + y + ' を くらべて ' + SD.tenths(x) + ' ' + ans + ' ' + SD.tenths(y)] };
    q.verify = function () { return q.answer === (x > y ? '>' : '<'); };
    return choiceQ(rng, q, ans, ['>', '<', '='].filter(function (s) { return s !== ans; }), { n: 3 });
  });

  reg('s_taio', { unit: 'shosu', kind: 'basic' }, function (rng) {
    var mode = rng.int(0, 2), q, n;
    if (mode === 0) {
      n = rng.int(11, 49);
      q = { text: SD.tenths(n) + ' は 0.1 を 何こ あつめた 数？', html: S.decTiles([{ n: n, label: SD.tenths(n) }]), explain: ['1 は 0.1 が 10こ。', SD.tenths(n) + ' は 1 が ' + Math.floor(n / 10) + 'つ（0.1 が ' + Math.floor(n / 10) * 10 + 'こ）と 0.1 が ' + (n % 10) + 'こ。', 'あわせて ' + n + 'こ'] };
      q.verify = function () { return parseInt(q.answer, 10) === n; };
      return numQ(rng, q, n, [Math.floor(n / 10) + n % 10, n * 10, n + 1, n % 10], { suffix: 'こ' });
    }
    if (mode === 1) {
      n = rng.int(11, 39); if (n % 10 === 0) n++;
      q = { text: SD.tenths(n) + 'L は 何dL？', html: S.decTiles([{ n: n, label: SD.tenths(n) + 'L' }], '1L'), explain: ['1dL は 0.1L です（1L = 10dL）。', SD.tenths(n) + 'L は 0.1L が ' + n + 'こ → ' + n + 'dL'] };
      q.verify = function () { return parseInt(q.answer, 10) === n; };
      return numQ(rng, q, n, [n * 10, Math.floor(n / 10) + n % 10, n + 10, n * 100], { suffix: 'dL' });
    }
    var cm = rng.int(1, 12), mm = rng.int(1, 9); n = cm * 10 + mm;
    q = { text: cm + 'cm ' + mm + 'mm は 何cm？（小数で）', html: S.decTiles([{ n: n, label: cm + 'cm' + mm + 'mm' }], '1cm'), explain: ['1mm は 0.1cm です（1cm = 10mm）。', mm + 'mm は 0.' + mm + 'cm。', cm + 'cm と 0.' + mm + 'cm で ' + SD.tenths(n) + 'cm'] };
    q.verify = function () { return Math.round(parseFloat(q.answer) * 10) === n; };
    return numQ(rng, q, n, [cm * 100 + mm, n + 1, mm * 10 + cm, n + 10], { tenths: true, suffix: 'cm' });
  });

  /* ======================= ずけい（円） ======================= */
  reg('z_namae', { unit: 'zukei', kind: 'basic' }, function (rng) {
    var mark = rng.pick(['center', 'radius', 'diameter']);
    var names = { center: '中心', radius: HANKEI, diameter: CHOKKEI };
    var q = { text: '「？」の ところを 何と いう？', html: S.circle({ showRadius: true, showDiameter: true, mark: mark }),
      explain: ['円の まん中の 点 → 中心', '中心から 円の まわりまで ひいた 直線 → ' + HANKEI, '中心を 通って、円の まわりから まわりまで ひいた 直線 → ' + CHOKKEI, 'こたえ ' + names[mark]] };
    return choiceQ(rng, q, names[mark], ['中心', HANKEI, CHOKKEI].filter(function (x) { return x !== names[mark]; }), { n: 3 });
  });

  reg('z_hankei', { unit: 'zukei', kind: 'basic' }, function (rng, lv) {
    var r = rng.int(2, lv >= 3 ? 25 : 15), toD = rng.chance(0.5), q, ans;
    if (toD) {
      ans = r * 2;
      q = { text: HANKEI + 'が ' + r + 'cm の 円の ' + CHOKKEI + 'は 何cm？', html: S.circle({ showRadius: true, radiusLabel: r + 'cm' }),
        explain: [CHOKKEI + 'は ' + HANKEI + 'の 2ばい の 長さ です。', r + ' × 2 = ' + ans, 'こたえ ' + ans + 'cm'] };
      q.verify = function () { return parseInt(q.answer, 10) === r * 2; };
      return numQ(rng, q, ans, [r, r * 4, r + 2, r * 3], { suffix: 'cm' });
    }
    var d = r * 2; ans = r;
    q = { text: CHOKKEI + 'が ' + d + 'cm の 円の ' + HANKEI + 'は 何cm？', html: S.circle({ showDiameter: true, diameterLabel: d + 'cm' }),
      explain: [HANKEI + 'は ' + CHOKKEI + 'の 半分 の 長さ です。', d + ' ÷ 2 = ' + r, 'こたえ ' + r + 'cm'] };
    q.verify = function () { return parseInt(q.answer, 10) * 2 === d; };
    return numQ(rng, q, ans, [d, d * 2, r + 2, r - 1], { suffix: 'cm' });
  });

  reg('z_seishitsu', { unit: 'zukei', kind: 'basic' }, function (rng) {
    var mode = rng.int(0, 4), q;
    if (mode === 0) {
      q = { text: '1つの 円で、' + CHOKKEI + 'の 長さは ' + HANKEI + 'の 何ばい？', explain: [CHOKKEI + 'は 中心を 通るので、' + HANKEI + ' 2つ分 です。', 'こたえ 2ばい'] };
      return choiceQ(rng, q, '2ばい', ['3ばい', '4ばい', '半分'], {});
    }
    if (mode === 1) {
      q = { text: '1つの 円に、' + HANKEI + 'は 何本 ひける？', explain: ['中心から まわりの どこへ ひいても ' + HANKEI + 'です。', 'だから 数えきれないほど たくさん ひけます。どれも 同じ 長さです。'] };
      return choiceQ(rng, q, '数えきれないほど たくさん', ['1本', '2本', '4本'], {});
    }
    if (mode === 2) {
      q = { text: '円の 中に ひける 直線で、いちばん 長いのは どれ？', explain: ['円の まわりから まわりまで ひいた 直線の うち、中心を 通る ものが いちばん 長く なります。', 'それが ' + CHOKKEI + 'です。'] };
      return choiceQ(rng, q, CHOKKEI, [HANKEI, '中心を 通らない 直線', 'どれも 同じ'], {});
    }
    if (mode === 3) {
      q = { text: '円を 中心から 4つに 同じ 大きさに 分けました。1つ分の かど（中心の ところ）は どれ？', explain: ['円を 半分に すると まっすぐ（直角 2つ分）。', 'それを また 半分に すると 直角 です。', 'こたえ 直角'] };
      return choiceQ(rng, q, '直角', ['直角より 小さい', '直角より 大きい'], { n: 3 });
    }
    var r = rng.int(2, 9), n = rng.int(2, 4), ans = r * 2 * n;
    q = { text: HANKEI + ' ' + r + 'cm の 円を ' + n + 'こ、よこに すきまなく ならべました。はしから はしまで 何cm？', html: S.balls(n, '？cm'),
      explain: ['1つの 円の はばは ' + CHOKKEI + ' = ' + r + ' × 2 = ' + (r * 2) + 'cm。', CHOKKEI + ' ' + n + 'こ分： ' + (r * 2) + ' × ' + n + ' = ' + ans, 'こたえ ' + ans + 'cm'] };
    q.verify = function () { return parseInt(q.answer, 10) === r * 2 * n; };
    return numQ(rng, q, ans, [r * n, r * 2, ans + r, r * 2 * (n + 1)], { suffix: 'cm' });
  });

  /* ======================= おおきな かず ======================= */
  reg('o_kurai', { unit: 'ookina', kind: 'basic' }, function (rng, lv) {
    var len = rng.int(lv >= 3 ? 6 : 5, 8);
    var ds = rng.shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
    if (ds[0] === 0) { ds[0] = ds[9]; ds[9] = 0; }
    ds = ds.slice(0, len);
    var num = ds.join(''), pos = rng.int(1, len - 1), digit = ds[len - 1 - pos];
    var q = { text: num + ' の ' + KURAI[pos] + 'のくらいの 数字は？',
      explain: ['右から じゅんに 一・十・百・千・一万・十万・百万・千万 の くらい です。', KURAI[pos] + 'のくらいは 右から ' + (pos + 1) + 'ばんめ。', 'こたえ ' + digit] };
    var wr = [ds[len - pos], ds[len - 2 - pos], ds[len - 1 - (pos + 1) >= 0 ? len - 2 - pos : 0], ds[0]].filter(function (x) { return x !== undefined; });
    q.verify = function () { return +q.answer === +num.charAt(len - 1 - pos); };
    return numQ(rng, q, digit, wr, { step: 1 });
  });

  reg('o_okane', { unit: 'ookina', kind: 'basic' }, function (rng, lv) {
    var big = lv >= 3 && rng.chance(0.5), q, ans, wr;
    var lead = rng.pick(['', SD.story.who(rng) + 'の さいふに ', 'ちょきんばこに ', 'レジに ', 'ふうとうに ', 'お年玉を かぞえたら、']);
    if (big) {
      var a = rng.int(2, 9), b = rng.int(1, 9), c = rng.int(1, 9);
      ans = a * 10000 + b * 1000 + c * 100;
      q = { text: lead + '一万円さつ が ' + a + 'まい、千円さつ が ' + b + 'まい、百円玉 が ' + c + 'こ。ぜんぶで 何円？',
        explain: ['一万円 ' + a + 'まい → ' + (a * 10000) + '円', '千円 ' + b + 'まい → ' + (b * 1000) + '円', '百円 ' + c + 'こ → ' + (c * 100) + '円', 'あわせて ' + ans + '円'] };
      wr = [a * 1000 + b * 100 + c * 10, a * 10000 + b * 100 + c * 10, a * 100000 + b * 10000 + c * 1000, a * 10000 + c * 1000 + b * 100];
    } else {
      var x = rng.int(11, 39), y = rng.int(0, 9), z = rng.int(1, 9);
      ans = x * 1000 + y * 100 + z * 10;
      q = { text: lead + '千円さつ が ' + x + 'まい、百円玉 が ' + y + 'こ、十円玉 が ' + z + 'こ。ぜんぶで 何円？',
        explain: ['千円 ' + x + 'まい → ' + (x * 1000) + '円', '百円 ' + y + 'こ → ' + (y * 100) + '円', '十円 ' + z + 'こ → ' + (z * 10) + '円', 'あわせて ' + ans + '円'] };
      wr = [x * 100 + y * 10 + z, x * 1000 + y * 10 + z, x * 10000 + y * 1000 + z * 100, x * 1000 + z * 100 + y * 10];
    }
    q.verify = function () { return parseInt(q.answer, 10) === ans; };
    return numQ(rng, q, ans, wr, { suffix: '円', step: 1000 });
  });

  reg('o_daisho', { unit: 'ookina', kind: 'basic' }, function (rng, lv) {
    var len = rng.int(5, lv >= 3 ? 8 : 7), a = String(rng.int(1, 9));
    for (var i = 1; i < len; i++) a += rng.int(0, 9);
    var pos = rng.int(1, len - 1), arr = a.split(''), d = +arr[pos], nd;
    do { nd = rng.int(0, 9); } while (nd === d);
    arr[pos] = String(nd);
    var b = arr.join(''), ans = +a > +b ? '>' : '<';
    var q = { text: '□に 入る しるしは？\n' + a + ' □ ' + b,
      explain: ['けたの 数は どちらも ' + len + 'けた。', '上の くらいから じゅんに くらべます。', '左から ' + (pos + 1) + 'ばんめで ' + d + ' と ' + nd + ' が ちがう。', 'だから ' + a + ' ' + ans + ' ' + b] };
    q.verify = function () { return q.answer === (+a > +b ? '>' : '<'); };
    return choiceQ(rng, q, ans, ['>', '<', '='].filter(function (s) { return s !== ans; }), { n: 3 });
  });

  reg('o_zogen', { unit: 'ookina', kind: 'basic' }, function (rng) {
    var mode = rng.int(0, 3), x, ans, q, wr;
    if (mode === 0) {
      x = rng.int(12, 980); ans = x * 10;
      q = { text: x + ' を 10ばい した 数は？', explain: ['10ばい すると、数字が 1けた 上の くらいに うつります。', '右に 0 を 1つ つけて ' + ans] };
      wr = [x * 100, x + 10, x * 1000];
    } else if (mode === 1) {
      x = rng.int(12, 980); ans = x * 100;
      q = { text: x + ' を 100ばい した 数は？', explain: ['100ばい すると、数字が 2けた 上の くらいに うつります。', '右に 0 を 2つ つけて ' + ans] };
      wr = [x * 10, x * 1000, x + 100];
    } else if (mode === 2) {
      ans = rng.int(12, 980); x = ans * 10;
      q = { text: x + ' を 10で わった 数は？', explain: ['一のくらいが 0 の 数を 10で わると、数字が 1けた 下の くらいに うつります。', 'いちばん 右の 0 を 1つ とって ' + ans] };
      wr = [x * 10, Math.floor(ans / 10) || ans + 1, x - 10];
    } else {
      var base = rng.int(2, 9) * 10000 + rng.int(1, 9) * 1000, d = rng.pick([1000, 10000]), up = rng.chance(0.5);
      ans = up ? base + d : base - d; x = base;
      q = { text: x + ' より ' + d + ' ' + (up ? '大きい' : '小さい') + ' 数は？',
        explain: [d === 1000 ? '千のくらいが 1 かわります。' : '一万のくらいが 1 かわります。', x + (up ? ' + ' : ' − ') + d + ' = ' + ans] };
      wr = [up ? base + d / 10 : base - d / 10, up ? base - d : base + d, up ? base + d * 10 : base - d * 2];
    }
    q.verify = function () { return parseInt(q.answer, 10) === ans; };
    return numQ(rng, q, ans, wr, {});
  });

  /* ======================= じかんと たんい ======================= */
  function tstr(h, m) { return m === 0 ? h + '時' : h + '時' + m + '分'; }
  function h12(h) { h = ((h - 1) % 12 + 12) % 12 + 1; return h; }

  reg('t_tokei', { unit: 'jikan', kind: 'basic' }, function (rng, lv) {
    var h = rng.int(1, 12), m = (lv >= 3 || rng.chance(0.4)) ? rng.int(1, 59) : rng.int(1, 11) * 5;
    var ans = tstr(h, m), wr = [];
    if (m >= 30) wr.push(tstr(h12(h + 1), m));
    if (m % 5 === 0 && m / 5 !== m) wr.push(tstr(h, m / 5));
    if (m % 5 === 0 && m / 5 >= 1 && m / 5 <= 12 && h * 5 < 60 && m / 5 !== h) wr.push(tstr(m / 5, h * 5));
    wr.push(tstr(h, m + 5 <= 59 ? m + 5 : m - 5), tstr(h12(h - 1), m));
    var q = { text: 'とけいは 何時何分を さして いる？', html: S.clock(h, m),
      explain: ['みじかい はりは ' + h + ' と ' + h12(h + 1) + ' の 間 → ' + h + '時', '長い はりは 1目もりで 1分、数字 1つ分で 5分 すすみます。',
        '長い はりは ' + m + '分 の ところ。', 'こたえ ' + ans] };
    return choiceQ(rng, q, ans, wr, { fill: function (r) { return tstr(h, r.int(0, 59)); } });
  });

  reg('t_nagasa', { unit: 'jikan', kind: 'basic' }, function (rng) {
    var mode = rng.int(0, 2), q, ans, wr;
    if (mode === 0) {
      var a = rng.int(1, 9), b = rng.pick([rng.int(1, 9) * 100, rng.int(1, 9) * 10, rng.int(101, 999)]);
      ans = a * 1000 + b;
      q = { text: a + 'km ' + b + 'm は 何m？', explain: ['1km = 1000m です。', a + 'km = ' + (a * 1000) + 'm', (a * 1000) + ' + ' + b + ' = ' + ans + 'm'] };
      wr = [+(String(a) + String(b)), a * 100 + b, a * 10000 + b, ans + 100];
      q.verify = function () { return parseInt(q.answer, 10) === ans; };
      return numQ(rng, q, ans, wr, { suffix: 'm' });
    }
    if (mode === 1) {
      var n = rng.int(1, 9) * 1000 + rng.int(1, 9) * 100 + rng.pick([0, rng.int(1, 9) * 10]);
      var km = Math.floor(n / 1000), mm = n % 1000;
      ans = km + 'km ' + mm + 'm';
      q = { text: n + 'm は 何km 何m？', explain: ['1000m = 1km です。', n + 'm = ' + (km * 1000) + 'm と ' + mm + 'm', (km * 1000) + 'm は ' + km + 'km。こたえ ' + ans] };
      wr = [(km * 10 + Math.floor(mm / 100)) + 'km ' + (mm % 100) + 'm', km + 'km ' + (mm / 10) + 'm', (km + 1) + 'km ' + mm + 'm', Math.floor(n / 100) + 'km ' + (n % 100) + 'm'];
      return choiceQ(rng, q, ans, wr, {});
    }
    var m2 = rng.int(1, 9), cm = rng.pick([rng.int(1, 9) * 10, rng.int(1, 9), rng.int(11, 99)]);
    ans = m2 * 100 + cm;
    q = { text: m2 + 'm ' + cm + 'cm は 何cm？', explain: ['1m = 100cm です。', m2 + 'm = ' + (m2 * 100) + 'cm', (m2 * 100) + ' + ' + cm + ' = ' + ans + 'cm'] };
    q.verify = function () { return parseInt(q.answer, 10) === ans; };
    return numQ(rng, q, ans, [+(String(m2) + String(cm)), m2 * 1000 + cm, m2 * 10 + cm, ans + 10], { suffix: 'cm' });
  });

  reg('t_km', { unit: 'jikan', kind: 'basic' }, function (rng) {
    var a = rng.int(2, 9) * 100 + rng.pick([0, 50]), b = rng.int(3, 9) * 100, mode = rng.int(0, 1), q, ans;
    if (mode === 0) {
      var total = a + b;
      if (total < 1000) b = 1000 - a + rng.int(1, 8) * 100;
      total = a + b;
      ans = Math.floor(total / 1000) + 'km ' + (total % 1000) + 'm';
      if (total % 1000 === 0) ans = (total / 1000) + 'km';
      var pl = SD.story.places(rng, 3);
      q = { text: pl[0] + 'から ' + pl[1] + 'まで ' + a + 'm、' + pl[1] + 'から ' + pl[2] + 'まで ' + b + 'm。' + pl[0] + 'から ' + pl[1] + 'を 通って ' + pl[2] + 'まで 行くと 何km 何m？',
        explain: ['道のりを たします： ' + a + ' + ' + b + ' = ' + total + 'm', '1000m = 1km なので ' + total + 'm = ' + ans] };
      var wr = [Math.floor(total / 100) + 'km', Math.floor(total / 1000) + 'km ' + (total % 1000 / 10) + 'm', (Math.floor(total / 1000) + 1) + 'km ' + (total % 1000) + 'm', total + 'km'];
      return choiceQ(rng, q, ans, wr, {});
    }
    var k = rng.int(1, 4), m = rng.int(1, 9) * 100, d = k * 1000 + m, walked = rng.int(1, k * 10 - 1) * 100;
    if (walked >= d) walked = d - 100;
    ans = d - walked;
    var pl2 = SD.story.places(rng, 1)[0], mv = rng.pick(['歩きました', '走りました', '自てん車で 進みました']);
    q = { text: SD.story.who(rng) + 'は ' + pl2 + 'まで 行きます。' + pl2 + 'までは ' + k + 'km ' + m + 'm あります。' + walked + 'm ' + mv + '。のこりは 何m？',
      explain: [k + 'km ' + m + 'm = ' + d + 'm', d + ' − ' + walked + ' = ' + ans, 'こたえ ' + ans + 'm'] };
    q.verify = function () { return parseInt(q.answer, 10) === ans; };
    return numQ(rng, q, ans, [k * 100 + m - walked > 0 ? k * 100 + m - walked : ans + 1000, ans + 1000, ans - 100, d + walked], { suffix: 'm' });
  });
  reg('t_michinori', { unit: 'nagasa', kind: 'basic' }, function (rng, lv, opt) { return SD.GEN.t_km.fn(rng, lv, opt); });

  reg('t_kasa', { unit: 'jikan', kind: 'basic' }, function (rng) {
    var mode = rng.int(0, 2), q, ans, wr, suf;
    if (mode === 0) {
      var L = rng.int(1, 9), dl = rng.int(1, 9); ans = L * 10 + dl; suf = 'dL';
      var cont = rng.pick(['', 'ペットボトルに 入った お茶 ', 'やかんの 水 ', 'バケツの 水 ', 'なべの スープ ', '水そうの 水 ']);
      q = { text: (cont ? cont + 'が ' + L + 'L ' + dl + 'dL あります。これは 何dL？' : L + 'L ' + dl + 'dL は 何dL？'), explain: ['1L = 10dL です。', L + 'L = ' + (L * 10) + 'dL', (L * 10) + ' + ' + dl + ' = ' + ans + 'dL'] };
      wr = [L * 100 + dl, L + dl, L * 1000 + dl, ans + 10];
    } else if (mode === 1) {
      var L2 = rng.int(1, 5), ml = rng.int(1, 9) * 100; ans = L2 * 1000 + ml; suf = 'mL';
      var cont2 = rng.pick(['', 'ぎゅうにゅう', 'ジュース', 'スポーツドリンク']);
      q = { text: (cont2 ? cont2 + 'が ' + L2 + 'L ' + ml + 'mL あります。何mL？' : L2 + 'L ' + ml + 'mL は 何mL？'), explain: ['1L = 1000mL です。', L2 + 'L = ' + (L2 * 1000) + 'mL', (L2 * 1000) + ' + ' + ml + ' = ' + ans + 'mL'] };
      wr = [L2 * 100 + ml, +(String(L2) + String(ml)) === ans ? L2 * 10000 + ml : +(String(L2) + String(ml)), L2 * 10 + ml, ans + 1000];
    } else {
      var d = rng.int(2, 9); ans = d * 100; suf = 'mL';
      q = { text: d + 'dL は 何mL？', explain: ['1dL = 100mL です。', d + ' × 100 = ' + ans + 'mL'] };
      wr = [d * 10, d * 1000, d * 100 + 10];
    }
    q.verify = function () { return parseInt(q.answer, 10) === ans; };
    return numQ(rng, q, ans, wr, { suffix: suf });
  });

  reg('t_after', { unit: 'jikoku', kind: 'basic' }, function (rng) {
    var h = rng.int(1, 11), m = rng.int(3, 11) * 5, d = rng.int(2, 9) * 5, after = rng.chance(0.6), ans, wr = [], q;
    if (after) {
      if (m + d < 60) d = 60 - m + rng.int(1, 4) * 5;
      var tm = m + d, nh = h + Math.floor(tm / 60), nm = tm % 60;
      ans = tstr(h12(nh), nm);
      wr.push(tstr(h, nm), tstr(h12(nh), (nm + 10) % 60), tstr(h12(nh + 1), nm));
      q = { text: h + '時' + m + '分 から ' + d + '分後 の 時こくは？', html: S.clock(h, m),
        explain: [h + '時' + m + '分 から ' + (60 - m) + '分 たつと ' + h12(h + 1) + '時 ちょうど。', 'のこりは ' + d + ' − ' + (60 - m) + ' = ' + (d - (60 - m)) + '分。', h12(h + 1) + '時 の ' + nm + '分後 → ' + ans] };
    } else {
      if (m - d >= 0) d = m + rng.int(1, 4) * 5;
      var pm = 60 - (d - m);
      ans = tstr(h12(h - 1), pm);
      wr.push(tstr(h, pm), tstr(h12(h - 1), (pm + 10) % 60), tstr(h12(h - 2), pm));
      q = { text: h + '時' + m + '分 の ' + d + '分前 の 時こくは？', html: S.clock(h, m),
        explain: [h + '時' + m + '分 の ' + m + '分前 は ' + h + '時 ちょうど。', 'のこりは ' + d + ' − ' + m + ' = ' + (d - m) + '分。', h + '時 の ' + (d - m) + '分前 → ' + ans] };
    }
    return choiceQ(rng, q, ans, wr, { fill: function (r) { return tstr(r.int(1, 12), r.int(1, 11) * 5); } });
  });

  reg('t_between', { unit: 'jikoku', kind: 'basic' }, function (rng) {
    var h = rng.int(6, 10), m1 = rng.int(6, 11) * 5, m2 = rng.int(1, 8) * 5, extra = rng.chance(0.3) ? 1 : 0;
    var ans = (60 - m1) + m2 + extra * 60;
    var h2 = h + 1 + extra;
    var q = { text: h + '時' + m1 + '分 から ' + h2 + '時' + m2 + '分 まで 何分？',
      explain: [h + '時' + m1 + '分 から ' + (h + 1) + '時 まで → ' + (60 - m1) + '分', (extra ? (h + 1) + '時 から ' + h2 + '時 まで → 60分' : ''), h2 + '時 から ' + h2 + '時' + m2 + '分 まで → ' + m2 + '分',
        'あわせて ' + ans + '分' + (ans >= 60 ? '（' + Math.floor(ans / 60) + '時間' + (ans % 60 ? (ans % 60) + '分' : '') + '）' : '')].filter(Boolean) };
    q.verify = function () { return parseInt(q.answer, 10) === ans; };
    return numQ(rng, q, ans, [(h2 * 100 + m2) - (h * 100 + m1), ans + 10, ans - 5, m2 + m1], { suffix: '分', step: 5 });
  });

  reg('t_byou', { unit: 'jikoku', kind: 'basic' }, function (rng) {
    if (rng.chance(0.5)) {
      var mi = rng.int(1, 3), s = rng.int(5, 55), ans = mi * 60 + s;
      var q = { text: mi + '分' + s + '秒 は 何秒？', explain: ['1分 = 60秒 です。', mi + '分 = ' + (mi * 60) + '秒', (mi * 60) + ' + ' + s + ' = ' + ans + '秒'] };
      q.verify = function () { return parseInt(q.answer, 10) === ans; };
      return numQ(rng, q, ans, [mi * 100 + s, mi + s, ans + 10, mi * 10 + s], { suffix: '秒' });
    }
    var total = rng.int(61, 170), a = Math.floor(total / 60) + '分' + (total % 60) + '秒';
    if (total % 60 === 0) a = (total / 60) + '分';
    var q2 = { text: total + '秒 は 何分何秒？', explain: ['60秒 = 1分 です。', total + ' = 60 × ' + Math.floor(total / 60) + ' + ' + (total % 60), 'こたえ ' + a] };
    var wr = [Math.floor(total / 100) + '分' + (total % 100) + '秒', (Math.floor(total / 60) + 1) + '分' + (total % 60) + '秒', Math.floor(total / 60) + '分' + ((total % 60) + 10) + '秒'];
    return choiceQ(rng, q2, a, wr, {});
  });

  /* ======================= 三角形と かど ======================= */
  var KIND_NAMES = { iso: NITOUHEN, equi: '正三角形', none: 'どちらでもない' };
  function validTri(a, b, c) { return a + b > c && a + c > b && b + c > a && Math.min(a + b - c, a + c - b, b + c - a) >= 2; }

  reg('tri_shurui', { unit: 'sankaku', kind: 'basic' }, function (rng) {
    var kind = rng.pick(['iso', 'iso', 'equi', 'none']), a, b, c;
    for (var g = 0; g < 50; g++) {
      if (kind === 'equi') { a = b = c = rng.int(3, 9); }
      else if (kind === 'iso') { a = b = rng.int(4, 9); do { c = rng.int(3, 10); } while (c === a); }
      else { a = rng.int(4, 9); do { b = rng.int(3, 9); } while (b === a); do { c = rng.int(4, 10); } while (c === a || c === b); }
      if (validTri(a, b, c)) break;
    }
    var q = { text: 'この 三角形の なまえは？', html: S.triangle(a, b, c),
      explain: ['2つの へんの 長さが 同じ → ' + NITOUHEN, '3つの へんの 長さが みんな 同じ → 正三角形', 'へんの 長さは ' + c + 'cm、' + b + 'cm、' + a + 'cm。', 'こたえ ' + KIND_NAMES[kind]] };
    q.verify = function () { var k = (a === b && b === c) ? 'equi' : (a === b || b === c || a === c) ? 'iso' : 'none'; return q.answer === KIND_NAMES[k]; };
    return choiceQ(rng, q, KIND_NAMES[kind], ['iso', 'equi', 'none'].filter(function (k) { return k !== kind; }).map(function (k) { return KIND_NAMES[k]; }), { n: 3 });
  });

  reg('tri_hen', { unit: 'sankaku', kind: 'basic' }, function (rng) {
    var mode = rng.int(0, 2), q, ans, wr;
    if (mode === 0) {
      var s = rng.int(3, 15); ans = s * 3;
      q = { text: '1つの へんが ' + s + 'cm の 正三角形。3つの へんの 長さを あわせると 何cm？', explain: ['正三角形は 3つの へんが みんな 同じ 長さ。', s + ' × 3 = ' + ans, 'こたえ ' + ans + 'cm'] };
      wr = [s * 2, s + 3, s * 4];
    } else if (mode === 1) {
      var e = rng.int(4, 12), o = rng.int(3, 2 * e - 2); if (o === e) o = e - 1; ans = e * 2 + o;
      q = { text: NITOUHEN + 'で、同じ 長さの 2つの へんが ' + e + 'cm、のこりの へんが ' + o + 'cm。3つの へんを あわせると 何cm？', html: S.triangle(e, e, o),
        explain: ['同じ 長さの へんが 2つ あります。', e + ' + ' + e + ' + ' + o + ' = ' + ans, 'こたえ ' + ans + 'cm'] };
      wr = [e + o, e * 3, o * 2 + e];
    } else {
      var s2 = rng.int(3, 12), tot = s2 * 3; ans = s2;
      q = { text: '3つの へんを あわせると ' + tot + 'cm の 正三角形。1つの へんは 何cm？', explain: ['正三角形は 3つの へんが 同じ 長さ。', tot + ' ÷ 3 = ' + s2, 'こたえ ' + s2 + 'cm'] };
      wr = [tot - 3, tot / 3 * 2, s2 + 3];
    }
    q.verify = function () { return parseInt(q.answer, 10) === ans; };
    return numQ(rng, q, ans, wr, { suffix: 'cm' });
  });

  reg('tri_kaku', { unit: 'sankaku', kind: 'basic' }, function (rng) {
    var mode = rng.int(0, 2), q;
    if (mode === 0) {
      var e = rng.int(5, 9), o = rng.int(3, 8); if (o === e) o = e - 2;
      var labels = rng.shuffle(['ア', 'イ', 'ウ']); // [左下, 右下, 上]
      var ask = rng.chance(0.5) ? 0 : 1, ans = labels[1 - ask];
      q = { text: NITOUHEN + 'です。かど ' + labels[ask] + ' と 同じ 大きさの かどは どれ？', html: S.triangle(e, e, o, { vertex: labels }),
        explain: [NITOUHEN + 'は、長さが 同じ 2つの へんの 下に ある 2つの かどが 同じ 大きさ です。', '同じ 長さの へんは ' + e + 'cm の 2本。', 'その 下の かどは ' + labels[0] + ' と ' + labels[1] + '。こたえ ' + ans] };
      return choiceQ(rng, q, ans, [labels[2], 'どれも ちがう'], { n: 3 });
    }
    if (mode === 1) {
      q = { text: '正三角形の 3つの かどの 大きさは どう なって いる？', explain: ['正三角形は 3つの へんが 同じ 長さ。', 'だから 3つの かども みんな 同じ 大きさ です。'] };
      return choiceQ(rng, q, '3つとも 同じ', ['2つだけ 同じ', 'みんな ちがう', '1つだけ 直角'], {});
    }
    q = { text: NITOUHEN + 'で、同じ 大きさの かどは いくつ？', explain: [NITOUHEN + 'は 2つの へんが 同じ 長さ。', 'その 2つの へんの 下の かど 2つが 同じ 大きさ です。こたえ 2つ'] };
    return choiceQ(rng, q, '2つ', ['1つ', '3つ', 'ない'], {});
  });

  reg('tri_compass', { unit: 'sankaku', kind: 'basic' }, function (rng) {
    var r = rng.int(3, 8);
    if (rng.chance(0.6)) {
      var q = { text: HANKEI + ' ' + r + 'cm の 円の 中心と、円の まわりの 2つの 点を むすびました。できた 三角形の なまえは？', html: S.circleTriangle(r),
        explain: ['中心から まわりまでの 2本の へんは、どちらも ' + HANKEI + '。', 'だから 2本とも ' + r + 'cm で 同じ 長さ。', 'こたえ ' + NITOUHEN] };
      return choiceQ(rng, q, NITOUHEN, ['正三角形', 'ましかく', 'どちらでもない'], {});
    }
    var q2 = { text: HANKEI + ' ' + r + 'cm の 円の 中心と、まわりの 2つの 点を むすびます。のこりの へんも ' + r + 'cm に すると、何という 三角形？',
      explain: ['2本は ' + HANKEI + 'なので ' + r + 'cm。', 'のこりの へんも ' + r + 'cm なら、3つの へんが みんな 同じ。', 'こたえ 正三角形'] };
    return choiceQ(rng, q2, '正三角形', [NITOUHEN, 'ながしかく', 'どちらでもない'], {});
  });

  /* ======================= 円と 球 ======================= */
  reg('e_hankei', { unit: 'enkyu', kind: 'basic' }, function (rng) {
    var n = rng.int(2, 4), d = rng.int(2, 8) * 2, total = n * d, r = d / 2, q;
    if (rng.chance(0.6)) {
      q = { text: 'はこに 同じ 大きさの ボール（球）が ' + n + 'こ ぴったり 入って います。はこの 長さは ' + total + 'cm。ボールの ' + HANKEI + 'は 何cm？', html: S.balls(n, total + 'cm'),
        explain: ['ボール ' + n + 'こ分 の ' + CHOKKEI + 'が ' + total + 'cm。', 'ボール 1この ' + CHOKKEI + '： ' + total + ' ÷ ' + n + ' = ' + d + 'cm', HANKEI + 'は その 半分： ' + d + ' ÷ 2 = ' + r + 'cm'] };
      q.verify = function () { return parseInt(q.answer, 10) * 2 * n === total; };
      return numQ(rng, q, r, [d, total / 2, total, r + 1], { suffix: 'cm' });
    }
    q = { text: HANKEI + ' ' + r + 'cm の ボールが ' + n + 'こ、はこに ぴったり 入って います。はこの 長さは 何cm？', html: S.balls(n, '？cm'),
      explain: ['ボール 1この ' + CHOKKEI + '： ' + r + ' × 2 = ' + d + 'cm', d + ' × ' + n + ' = ' + total + 'cm'] };
    q.verify = function () { return parseInt(q.answer, 10) === total; };
    return numQ(rng, q, total, [r * n, total * 2, d, total + d], { suffix: 'cm' });
  });

  reg('e_namae', { unit: 'enkyu', kind: 'basic' }, function (rng) {
    var mode = rng.int(0, 2), q;
    if (mode === 0) {
      q = { text: 'どこから 見ても 円に 見える 形を 何と いう？', explain: ['ボールのように、どこから 見ても 円に 見える 形を 球 と いいます。'] };
      return choiceQ(rng, q, '球', ['円', 'さんかくけい', 'つつ'], {});
    }
    if (mode === 1) {
      q = { text: '球を 半分に 切りました。切り口は どんな 形？', explain: ['球を どこで 切っても、切り口は 円に なります。', '半分に 切ったとき が いちばん 大きい 円です。'] };
      return choiceQ(rng, q, '円', ['ましかく', 'さんかくけい', 'ながしかく'], {});
    }
    q = { text: '球を 切ったとき、切り口の 円が いちばん 大きく なるのは？', explain: ['球の 中心を 通るように 切ると、切り口の 円が いちばん 大きく なります。', 'その 円の ' + HANKEI + 'は、球の ' + HANKEI + 'と 同じ です。'] };
    return choiceQ(rng, q, '中心を 通るように 切ったとき', ['はしの ほうを 切ったとき', 'どこで 切っても 同じ'], { n: 3 });
  });

  /* ======================= おもさ ======================= */
  function kgg(g) { var k = Math.floor(g / 1000), r = g % 1000; return k === 0 ? r + 'g' : r === 0 ? k + 'kg' : k + 'kg ' + r + 'g'; }
  reg('m_kansan', { unit: 'omosa', kind: 'basic' }, function (rng) {
    var mode = rng.int(0, 2), q, ans;
    if (mode === 0) {
      var k = rng.int(1, 9), g = rng.pick([rng.int(1, 9) * 100, rng.int(1, 9) * 10, rng.int(101, 999)]);
      ans = k * 1000 + g;
      q = { text: k + 'kg ' + g + 'g は 何g？', explain: ['1kg = 1000g です。', k + 'kg = ' + (k * 1000) + 'g', (k * 1000) + ' + ' + g + ' = ' + ans + 'g'] };
      q.verify = function () { return parseInt(q.answer, 10) === ans; };
      return numQ(rng, q, ans, [+(String(k) + String(g)), k * 100 + g, k * 10000 + g, ans + 100], { suffix: 'g' });
    }
    if (mode === 1) {
      var n = rng.int(1, 9) * 1000 + rng.int(1, 9) * 100 + rng.pick([0, rng.int(1, 9) * 10]);
      ans = kgg(n);
      q = { text: n + 'g は 何kg 何g？', explain: ['1000g = 1kg です。', n + 'g = ' + (Math.floor(n / 1000) * 1000) + 'g と ' + (n % 1000) + 'g', 'こたえ ' + ans] };
      var wr = [Math.floor(n / 100) + 'kg ' + (n % 100) + 'g', (Math.floor(n / 1000) + 1) + 'kg ' + (n % 1000) + 'g', Math.floor(n / 1000) + 'kg ' + (n % 1000 / 10) + 'g'];
      return choiceQ(rng, q, ans, wr, {});
    }
    var t = rng.int(2, 9); ans = t * 1000;
    q = { text: t + 't は 何kg？', explain: ['1t（トン）= 1000kg です。', t + ' × 1000 = ' + ans + 'kg'] };
    q.verify = function () { return parseInt(q.answer, 10) === ans; };
    return numQ(rng, q, ans, [t * 100, t * 10, t * 10000], { suffix: 'kg' });
  });

  reg('m_daisho', { unit: 'omosa', kind: 'basic' }, function (rng) {
    var k = rng.int(1, 4), g = rng.pick([50, 80, 200, 300, 500, 700]), a = k * 1000 + g, b;
    var mode = rng.int(0, 2);
    if (mode === 0) b = +(String(k) + String(g)) * (g < 100 ? 10 : 1); // 1kg 50g と 1500g のような ひっかけ
    else if (mode === 1) b = a + rng.pick([-1, 1]) * rng.int(1, 5) * 100;
    else b = a;
    if (b === a && mode !== 2) b = a + 100;
    var ans = a > b ? '>' : a < b ? '<' : '=';
    var q = { text: '□に 入る しるしは？　　' + kgg(a) + ' □ ' + b + 'g',
      explain: ['たんいを g に そろえて くらべます。', kgg(a) + ' = ' + a + 'g', a + 'g と ' + b + 'g を くらべて ' + ans] };
    q.verify = function () { return q.answer === (a > b ? '>' : a < b ? '<' : '='); };
    return choiceQ(rng, q, ans, ['>', '<', '='].filter(function (s) { return s !== ans; }), { n: 3 });
  });

  reg('m_tasu', { unit: 'omosa', kind: 'basic' }, function (rng) {
    if (rng.chance(0.5)) {
      var c = rng.int(2, 6) * 100, k = rng.int(1, 3), g = rng.int(1, 9) * 100, sum = c + k * 1000 + g, ans = kgg(sum);
      var cb = rng.pick([['かご', 'みかん'], ['はこ', 'りんご'], ['バケツ', 'すな'], ['ふくろ', 'じゃがいも'], ['なべ', 'お米'], ['ランドセル', '教科書']]);
      var q = { text: c + 'g の ' + cb[0] + 'に、' + kgg(k * 1000 + g) + ' の ' + cb[1] + 'を 入れました。ぜんたいの 重さは 何kg 何g？',
        explain: ['g に そろえて たします。', c + 'g + ' + (k * 1000 + g) + 'g = ' + sum + 'g', '1000g = 1kg なので ' + ans] };
      var wr = [kgg(sum - 1000), kgg(sum + 1000), k + 'kg ' + (c + g) + 'g', kgg(k * 1000 + c)];
      return choiceQ(rng, q, ans, wr.filter(function (w) { return !/kg \d{4}g/.test(w); }), { fill: function (r) { return kgg(sum + r.pick([-200, -100, 100, 200])); } });
    }
    var body = rng.int(25, 32), cat = rng.int(2, 5) * 1000 + rng.int(1, 9) * 100, tot = body * 1000 + cat;
    var pet = rng.pick(['ねこ', '子犬', 'うさぎ', 'お米の ふくろ', 'すいか', 'にもつ']), verb = /ねこ|子犬|うさぎ/.test(pet) ? 'だいて' : 'もって';
    var q2 = { text: '{NAME}の 体重は ' + body + 'kg。' + pet + 'を ' + verb + ' 体重計に のると ' + kgg(tot) + ' でした。' + pet + 'の 重さは？',
      explain: ['ぜんたい − {NAME} = ' + pet, kgg(tot) + ' − ' + body + 'kg = ' + kgg(cat)] };
    var a2 = kgg(cat);
    return choiceQ(rng, q2, a2, [kgg(cat + 1000), kgg(cat - 1000 > 0 ? cat - 1000 : cat + 2000), kgg(cat + 100), kgg(tot - body)], {});
  });

  /* ======================= 表と グラフ ======================= */
  var CATS = [['いぬ', 'ねこ', 'うさぎ', 'とり', 'さかな'], ['りんご', 'みかん', 'いちご', 'バナナ', 'ぶどう'], ['サッカー', 'やきゅう', 'すいえい', 'なわとび', 'おにごっこ']];
  var TOPIC = ['すきな どうぶつ', 'すきな くだもの', 'すきな あそび'];
  function graphData(rng, lv) {
    var t = rng.int(0, 2), n = 4, step = rng.pick(lv >= 3 ? [1, 2, 5, 10] : [1, 2, 2, 5]);
    var labels = rng.shuffle(CATS[t]).slice(0, n), vals = [];
    var maxTicks = step === 1 ? 12 : 9;
    while (vals.length < n) {
      var v = rng.int(1, maxTicks) * step;
      if (vals.indexOf(v) < 0) vals.push(v);
    }
    return { t: t, step: step, labels: labels, vals: vals, unit: '人', svg: S.barGraph(labels, vals, step, '人') };
  }
  reg('g_yomi', { unit: 'hyou', kind: 'basic' }, function (rng, lv) {
    var g = graphData(rng, lv), i = rng.int(0, 3), v = g.vals[i];
    var q = { text: TOPIC[g.t] + 'の グラフです。「' + g.labels[i] + '」は 何人？', html: g.svg,
      explain: ['まず 1目もりが 何人 かを たしかめます。1目もり = ' + g.step + '人', '「' + g.labels[i] + '」の ぼうは ' + (v / g.step) + '目もり。', (v / g.step) + ' × ' + g.step + ' = ' + v + '人'] };
    q.verify = function () { return parseInt(q.answer, 10) === v; };
    return numQ(rng, q, v, [v / g.step, v + g.step, v - g.step, g.vals[(i + 1) % 4]], { suffix: '人' });
  });
  reg('g_max', { unit: 'hyou', kind: 'basic' }, function (rng, lv) {
    var g = graphData(rng, lv), most = rng.chance(0.6);
    var target = most ? Math.max.apply(null, g.vals) : Math.min.apply(null, g.vals);
    var ans = g.labels[g.vals.indexOf(target)];
    var q = { text: TOPIC[g.t] + 'の グラフです。いちばん ' + (most ? '多い' : '少ない') + 'のは どれ？', html: g.svg,
      explain: ['ぼうの 長さを くらべます。', 'いちばん ' + (most ? '長い' : 'みじかい') + ' ぼうは 「' + ans + '」（' + target + '人）。'] };
    return choiceQ(rng, q, ans, g.labels.filter(function (l) { return l !== ans; }), {});
  });
  reg('g_sa', { unit: 'hyou', kind: 'basic' }, function (rng, lv) {
    var g = graphData(rng, lv), idx = rng.shuffle([0, 1, 2, 3]), i = idx[0], j = idx[1];
    if (g.vals[i] < g.vals[j]) { var t = i; i = j; j = t; }
    var d = g.vals[i] - g.vals[j];
    var q = { text: TOPIC[g.t] + 'の グラフです。「' + g.labels[i] + '」は 「' + g.labels[j] + '」より 何人 多い？', html: g.svg,
      explain: ['1目もり = ' + g.step + '人', '「' + g.labels[i] + '」は ' + g.vals[i] + '人、「' + g.labels[j] + '」は ' + g.vals[j] + '人。', g.vals[i] + ' − ' + g.vals[j] + ' = ' + d + '人'] };
    q.verify = function () { return parseInt(q.answer, 10) === d; };
    return numQ(rng, q, d, [d / g.step, g.vals[i] + g.vals[j], d + g.step, d - g.step].filter(function (x) { return x > 0; }), { suffix: '人' });
  });
  reg('g_table', { unit: 'hyou', kind: 'basic' }, function (rng) {
    var days = ['月', '火', '水', '木', '金'], vals = days.map(function () { return rng.int(1, 9); });
    var mode = rng.int(0, 1), q, ans;
    var rows = [['曜日'].concat(days), ['さつ'].concat(vals)];
    if (mode === 0) {
      ans = vals.reduce(function (s, x) { return s + x; }, 0);
      q = { text: '1週間に 図書館で かりた 本の 数の 表です。5日間で あわせて 何さつ？', html: S.table(rows),
        explain: ['ぜんぶ たします：' + vals.join(' + ') + ' = ' + ans, 'こたえ ' + ans + 'さつ'] };
      q.verify = function () { return parseInt(q.answer, 10) === ans; };
      return numQ(rng, q, ans, [ans + 1, ans - 1, ans + 10, Math.max.apply(null, vals) * 5], { suffix: 'さつ' });
    }
    var a = rng.int(0, 4), b; do { b = rng.int(0, 4); } while (b === a || vals[b] === vals[a]);
    if (vals[a] < vals[b]) { var t = a; a = b; b = t; }
    ans = vals[a] - vals[b];
    q = { text: '本の 数の 表です。' + days[a] + '曜日は ' + days[b] + '曜日より 何さつ 多い？', html: S.table(rows),
      explain: [days[a] + '曜日は ' + vals[a] + 'さつ、' + days[b] + '曜日は ' + vals[b] + 'さつ。', vals[a] + ' − ' + vals[b] + ' = ' + ans + 'さつ'] };
    q.verify = function () { return parseInt(q.answer, 10) === ans; };
    return numQ(rng, q, ans, [vals[a] + vals[b], ans + 1, ans - 1, vals[a]].filter(function (x) { return x > 0; }), { suffix: 'さつ' });
  });

  /* ======================= □の式と 計算の じゅんじょ ======================= */
  reg('sh_box', { unit: 'shiki', kind: 'basic' }, function (rng, lv) {
    var mode = rng.int(0, 5), x, a, b, text, ex, wr;
    switch (mode) {
      case 0: x = rng.int(12, 80); a = rng.int(11, 60); b = x + a; text = '□ + ' + a + ' = ' + b; ex = ['□ に ' + a + ' を たすと ' + b + '。', '□ は ' + b + ' から ' + a + ' を ひいた 数： ' + b + ' − ' + a + ' = ' + x]; wr = [b + a, x + 10, x - 1]; break;
      case 1: x = rng.int(30, 99); a = rng.int(11, x - 5); b = x - a; text = '□ − ' + a + ' = ' + b; ex = ['□ から ' + a + ' を ひくと ' + b + '。', '□ は ' + b + ' に ' + a + ' を たした 数： ' + b + ' + ' + a + ' = ' + x]; wr = [Math.abs(b - a), x + 10, x - 10]; break;
      case 2: x = rng.int(11, 70); a = rng.int(12, 60); b = a + x; text = a + ' + □ = ' + b; ex = [a + ' に □ を たすと ' + b + '。', '□ = ' + b + ' − ' + a + ' = ' + x]; wr = [a + b, x + 1, x - 10]; break;
      case 3: x = rng.int(2, 9); a = rng.int(2, 9); b = x * a; text = '□ × ' + a + ' = ' + b; ex = ['□ に ' + a + ' を かけると ' + b + '。', '□ = ' + b + ' ÷ ' + a + ' = ' + x, a + ' の だんの 九九で たしかめ： ' + x + ' × ' + a + ' = ' + b]; wr = [b - a, b * a <= 200 ? b * a : x + 2, x + 1]; break;
      case 4: x = rng.int(2, 9); a = rng.int(2, 9); b = a * x; text = a + ' × □ = ' + b; ex = [a + ' に □ を かけると ' + b + '。', '□ = ' + b + ' ÷ ' + a + ' = ' + x]; wr = [b - a, x - 1, x + 1]; break;
      default: a = rng.int(2, 9); b = rng.int(2, 9); x = a * b; text = '□ ÷ ' + a + ' = ' + b; ex = ['□ を ' + a + ' で わると ' + b + '。', '□ = ' + b + ' × ' + a + ' = ' + x]; wr = [a + b, x + a, x - b];
    }
    var q = { text: '□に 入る 数は？\n' + text, explain: ex.concat(['こたえ ' + x]) };
    q.verify = function () {
      var v = parseInt(q.answer, 10);
      return [v + a === b, v - a === b, a + v === b, v * a === b, a * v === b, v / a === b][mode];
    };
    return numQ(rng, q, x, wr, { input: rng.chance(0.35) });
  });

  reg('sh_kshiki', { unit: 'shiki', kind: 'basic' }, function (rng) {
    if (rng.chance(0.5)) {
      var a = rng.int(3, 9), b = rng.int(3, 9); if (a === b) b++;
      var q = { text: '1はこに ケーキが ' + a + 'こ ずつ 入って います。' + b + 'はこ では ぜんぶで 何こ？　この もんだいの 式は どれ？',
        explain: ['1はこ分の 数（' + a + 'こ）が、' + b + 'はこ分 あります。', '1つ分 × いくつ分 なので ' + a + ' × ' + b] };
      return choiceQ(rng, q, a + ' × ' + b, [a + ' + ' + b, a > b ? a + ' − ' + b : b + ' − ' + a, a + ' + ' + a], {});
    }
    var s = rng.int(8, 30), add = rng.int(5, 20), tot = s + add;
    var q2 = { text: 'カードを 何まいか もって いました。' + add + 'まい もらったので ' + tot + 'まいに なりました。はじめの まい数を □ と して 式に すると？',
      explain: ['はじめの まい数 □ に、もらった ' + add + 'まいを たすと ' + tot + 'まい。', '式： □ + ' + add + ' = ' + tot, '（□ = ' + tot + ' − ' + add + ' = ' + s + 'まい）'] };
    return choiceQ(rng, q2, '□ + ' + add + ' = ' + tot, ['□ − ' + add + ' = ' + tot, add + ' − □ = ' + tot, '□ × ' + add + ' = ' + tot], {});
  });

  reg('sh_junjo', { unit: 'shiki', kind: 'basic' }, function (rng) {
    var mode = rng.int(0, 4), a, b, c, text, ans, wrong, ex;
    if (mode === 0) { a = rng.int(5, 30); b = rng.int(2, 9); c = rng.int(2, 9); text = a + ' + ' + b + ' × ' + c; ans = a + b * c; wrong = (a + b) * c; ex = ['かけ算を 先に 計算します。', b + ' × ' + c + ' = ' + (b * c), a + ' + ' + (b * c) + ' = ' + ans]; }
    else if (mode === 1) { b = rng.int(2, 6); c = rng.int(2, 6); a = b * c + rng.int(3, 30); text = a + ' − ' + b + ' × ' + c; ans = a - b * c; wrong = (a - b) * c; ex = ['かけ算を 先に 計算します。', b + ' × ' + c + ' = ' + (b * c), a + ' − ' + (b * c) + ' = ' + ans]; }
    else if (mode === 2) { a = rng.int(2, 9); b = rng.int(2, 9); c = rng.int(2, 6); text = '(' + a + ' + ' + b + ') × ' + c; ans = (a + b) * c; wrong = a + b * c; ex = ['( ) の 中を 先に 計算します。', a + ' + ' + b + ' = ' + (a + b), (a + b) + ' × ' + c + ' = ' + ans]; }
    else if (mode === 3) { c = rng.int(2, 9); var qq = rng.int(2, 9); b = rng.int(2, 20); a = qq * c + b; text = '(' + a + ' − ' + b + ') ÷ ' + c; ans = qq; wrong = (a % c === 0 ? a / c - b : a - (b % c === 0 ? b / c : b)); ex = ['( ) の 中を 先に 計算します。', a + ' − ' + b + ' = ' + (a - b), (a - b) + ' ÷ ' + c + ' = ' + ans]; }
    else { var x = rng.int(2, 9), y = rng.int(2, 9); c = rng.int(1, x * y - 1); text = x + ' × ' + y + ' − ' + c; ans = x * y - c; a = x; b = y; wrong = x * (y - c) > 0 ? x * (y - c) : ans + 10; ex = ['かけ算を 先に 計算します。', x + ' × ' + y + ' = ' + (x * y), (x * y) + ' − ' + c + ' = ' + ans]; }
    var q = { text: '計算しましょう。\n' + text + ' = ？', explain: ['きまり：( ) の 中 → かけ算・わり算 → たし算・ひき算 の じゅん。'].concat(ex) };
    q.verify = function () { return parseInt(q.answer, 10) === ans; };
    return numQ(rng, q, ans, [wrong, ans + 10, ans - 1], {});
  });

  /* ======================= たし算・ひき算の 筆算（たんげんチェック） ======================= */
  reg('h_tashi', { unit: 'hissan', kind: 'basic' }, function (rng, lv) {
    var four = lv >= 3 && rng.chance(0.4), a, b;
    do {
      a = four ? rng.int(1200, 6999) : rng.int(128, 789);
      b = four ? rng.int(1200, 2999) : rng.int(115, 199 + rng.int(0, 500));
    } while (addNoCarry(a, b) === a + b);
    var ans = a + b, x = digits(a).reverse(), y = digits(b).reverse(), carry = 0, ex = ['一のくらいから じゅんに たします。'], names = ['一', '十', '百', '千'];
    for (var i = 0; i < Math.max(x.length, y.length); i++) {
      var s = (x[i] || 0) + (y[i] || 0) + carry;
      ex.push(names[i] + 'のくらい： ' + (x[i] || 0) + ' + ' + (y[i] || 0) + (carry ? ' + 1（くり上がり）' : '') + ' = ' + s + (s >= 10 ? ' → ' + (s % 10) + ' を 書いて 1 くり上がり' : ''));
      carry = s >= 10 ? 1 : 0;
    }
    ex.push('こたえ ' + ans);
    var q = { text: '筆算で 計算しましょう。', html: S.hissan(a, b, '+'), explain: ex };
    q.verify = function () { return +q.answer === a + b; };
    return numQ(rng, q, ans, [addNoCarry(a, b), ans + 10, ans - 10, ans + 100], { input: rng.chance(0.4) });
  });

  reg('h_hiki', { unit: 'hissan', kind: 'basic' }, function (rng, lv) {
    var four = lv >= 3 && rng.chance(0.4), a, b;
    do {
      a = four ? rng.int(2000, 9000) : rng.int(301, 900);
      b = four ? rng.int(1001, a - 100) : rng.int(108, a - 50);
    } while (subAbsDigits(a, b) === a - b);
    var ans = a - b, x = digits(a).reverse(), y = digits(b).reverse(), borrow = 0, ex = ['一のくらいから じゅんに ひきます。'], names = ['一', '十', '百', '千'];
    for (var i = 0; i < x.length; i++) {
      var top = x[i] - borrow, bot = y[i] || 0, nb = 0;
      if (top < bot) { top += 10; nb = 1; }
      if (i < x.length - 1 || top - bot > 0 || bot > 0) ex.push(names[i] + 'のくらい： ' + (nb ? '上の くらいから 1 かりて ' : '') + top + ' − ' + bot + ' = ' + (top - bot) + (borrow ? '（前に 1 かしたので 1 へって いる）' : ''));
      borrow = nb;
    }
    ex.push('こたえ ' + ans);
    var q = { text: '筆算で 計算しましょう。', html: S.hissan(a, b, '−'), explain: ex };
    q.verify = function () { return +q.answer === a - b; };
    return numQ(rng, q, ans, [subAbsDigits(a, b), ans + 10, ans - 10, ans + 100], { input: rng.chance(0.4) });
  });

  /* ======================= そろばん（珠の図を読む） ======================= */
  function sbNum(rng, rods) {
    var n = String(rng.int(1, 9));
    for (var i = 1; i < rods; i++) n += rng.int(0, 9);
    return +n;
  }
  function heavenMiss(n) { // 5だまを 1と 数える まちがい
    return +String(n).split('').map(function (d) { d = +d; return d >= 5 ? d - 4 : d; }).join('');
  }
  function sbExplain(n) {
    var ds = String(n).split('').map(Number), names = ['一', '十', '百', '千', '一万'], L = ds.length, ex = ['いちばん 右の けた（点の ある ところ）が 一のくらい です。', '上の 玉（5だま）が はりに ついて いれば 5、下の 玉（1だま）は 1つ 1。'];
    for (var i = 0; i < L; i++) {
      var d = ds[i];
      ex.push(names[L - 1 - i] + 'のくらい： ' + (d >= 5 ? '5だま ＋ 1だま ' + (d - 5) + 'こ' : '1だま ' + d + 'こ') + ' → ' + d);
    }
    ex.push('こたえ ' + n);
    return ex;
  }
  reg('sb_yomi', { unit: 'soroban', kind: 'basic' }, function (rng, lv) {
    var rods = lv >= 3 ? rng.int(3, 5) : rng.int(3, 4), n = sbNum(rng, rods);
    var q = { text: 'そろばんが あらわして いる 数は？', html: S.soroban(n, rods + 1), explain: sbExplain(n) };
    q.verify = function () { return +q.answer === n; };
    var rev = +String(n).split('').reverse().join('');
    return numQ(rng, q, n, [heavenMiss(n), n * 10, rev, n + Math.pow(10, rng.int(0, rods - 1))], { step: 1 });
  });
  reg('sb_choose', { unit: 'soroban', kind: 'basic' }, function (rng, lv) {
    var rods = lv >= 3 ? 4 : 3, n = sbNum(rng, rods), cands = [n];
    var tries = [heavenMiss(n), +String(n).split('').reverse().join(''), n + 1, n + 10, n + 100, n - 1, n + 5];
    tries.forEach(function (t) { if (cands.length < 4 && t > 0 && String(t).length <= rods && cands.indexOf(t) < 0) cands.push(t); });
    while (cands.length < 4) { var t2 = sbNum(rng, rods); if (cands.indexOf(t2) < 0) cands.push(t2); }
    cands = rng.shuffle(cands);
    var letters = ['ア', 'イ', 'ウ', 'エ'], map = {}, ans;
    cands.forEach(function (c, i) { map[letters[i]] = S.soroban(c, rods); if (c === n) ans = letters[i]; });
    var q = { text: n + ' を あらわして いる そろばんは どれ？', explain: sbExplain(n), choiceHtml: map, numbers: cands };
    q.input = false; q.answer = ans; q.choices = letters.slice();
    q.verify = function () { return cands[letters.indexOf(q.answer)] === n && cands.filter(function (c) { return c === n; }).length === 1; };
    return q;
  });
  reg('sb_keisan', { unit: 'soroban', kind: 'basic' }, function (rng) {
    var n = rng.int(11, 89), add = rng.chance(0.6), m = add ? rng.int(3, 9) + (rng.chance(0.5) ? rng.int(1, 3) * 10 : 0) : rng.int(2, Math.min(9, n - 1));
    var ans = add ? n + m : n - m;
    var q = { text: 'そろばんに 数が 入って います。この 数に ' + m + ' を ' + (add ? 'たす' : 'ひく') + 'と いくつ？', html: S.soroban(n, 3),
      explain: ['まず そろばんの 数を 読みます：' + n, n + (add ? ' + ' : ' − ') + m + ' = ' + ans, 'そろばんでは 5だまと 1だまを 組みあわせて 入れたり、とったり します。'] };
    q.verify = function () { return +q.answer === ans; };
    return numQ(rng, q, ans, [add ? heavenMiss(n) + m : heavenMiss(n) - m, ans + 10, ans - 10, ans + 5].filter(function (x) { return x > 0; }), {});
  });

  /* ======================= めんせき（毎日1問、図つき、ステップ解説） ======================= */
  function multSteps(a, b) { // 2けた×1けた の 計算を 分けて見せる
    if (a >= 10 && b < 10 && a % 10 !== 0) {
      var t = Math.floor(a / 10) * 10, o = a % 10;
      return [a + ' × ' + b + ' は ' + t + ' × ' + b + ' と ' + o + ' × ' + b + ' に 分けて 考えます。', t + ' × ' + b + ' = ' + (t * b) + '、' + o + ' × ' + b + ' = ' + (o * b), (t * b) + ' + ' + (o * b) + ' = ' + (a * b)];
    }
    if (b >= 10 && a < 10) return multSteps(b, a);
    return [];
  }
  var CM2 = 'cm²';
  reg('a_rect', { unit: 'menseki', kind: 'area' }, function (rng, lv) {
    var w = rng.int(3, lv >= 3 ? 16 : 12), h = rng.int(2, 9); if (w === h) w++;
    var A = w * h;
    var q = { text: 'この 長方形の めんせきは 何' + CM2 + '？\n【{公式|こうしき}】長方形の めんせき ＝ たて × よこ', html: S.rect(w, h, { grid: A <= 40 }),
      explain: ['1つの へんが 1cm の ましかくの 大きさが 1' + CM2 + '（1平方センチメートル）です。',
        '長方形の めんせき ＝ たて × よこ', 'たて ' + h + 'cm、よこ ' + w + 'cm なので  ' + h + ' × ' + w].concat(multSteps(h, w)).concat(['＝ ' + A, 'こたえ ' + A + CM2]) };
    q.verify = function () { return parseInt(q.answer, 10) === w * h; };
    return numQ(rng, q, A, [2 * (w + h), w + h, A + w, w * (h - 1)], { suffix: CM2 });
  });
  reg('a_square', { unit: 'menseki', kind: 'area' }, function (rng, lv) {
    var s = rng.int(3, lv >= 3 ? 15 : 12), A = s * s;
    var q = { text: 'この 正方形の めんせきは 何' + CM2 + '？\n【{公式|こうしき}】正方形の めんせき ＝ 1つの へん × 1つの へん', html: S.rect(s, s, { grid: A <= 36 }),
      explain: ['正方形は 4つの へんが みんな 同じ 長さ。', '正方形の めんせき ＝ 1つの へん × 1つの へん', s + ' × ' + s].concat(multSteps(s, s)).concat(['＝ ' + A, 'こたえ ' + A + CM2]) };
    q.verify = function () { return parseInt(q.answer, 10) === s * s; };
    return numQ(rng, q, A, [s * 4, s * 2, A + s, s * (s - 1)], { suffix: CM2 });
  });
  reg('a_tri', { unit: 'menseki', kind: 'area' }, function (rng, lv) {
    var kind = rng.chance(0.5) ? 'right' : 'acute', b, h;
    do { b = rng.int(4, lv >= 3 ? 16 : 12); h = rng.int(3, 10); } while ((b * h) % 2 !== 0);
    var R = b * h, A = R / 2;
    var ex = ['三角形の まわりに 点線の 長方形が あります。'];
    if (kind === 'right') ex.push('直角三角形は、点線の 長方形を ななめに 半分に した 形 です。');
    else ex.push('赤い 点線（高さ）で 長方形を 2つに 分けると、どちらも 三角形が ちょうど 半分。', 'だから 三角形は 点線の 長方形の ちょうど 半分 です。');
    ex = ex.concat(['① 長方形の めんせき： ' + b + ' × ' + h]).concat(multSteps(b, h)).concat(['   ＝ ' + R + CM2, '② 三角形は その 半分： ' + R + ' ÷ 2 = ' + A, 'こたえ ' + A + CM2]);
    var q = { text: 'この 三角形の めんせきは 何' + CM2 + '？（' + (kind === 'right' ? 'よこ ' + b + 'cm、たて ' + h + 'cm' : '下の へん ' + b + 'cm、高さ ' + h + 'cm') + '）' + '\n【{公式|こうしき}】三角形の めんせき ＝ ' + (kind === 'right' ? 'よこ × たて ÷ 2' : '下の へん × 高さ ÷ 2') + '（長方形の 半分）', html: S.triArea(b, h, kind), explain: ex };
    q.verify = function () { return parseInt(q.answer, 10) * 2 === b * h; };
    return numQ(rng, q, A, [R, b + h, A + b, A + h], { suffix: CM2 });
  });
  reg('a_circle', { unit: 'menseki', kind: 'area' }, function (rng, lv) {
    var r = rng.int(2, lv >= 3 ? 12 : 10), useD = rng.chance(lv >= 3 ? 0.4 : 0.25), A = r * r * 3;
    var ex = ['円の めんせき ＝ ' + HANKEI + ' × ' + HANKEI + ' × 3', '（ここでは {円周率|えんしゅうりつ} を 3 と します）'];
    if (useD) ex.push('① まず ' + HANKEI + 'を もとめる：' + CHOKKEI + ' ' + (r * 2) + 'cm ÷ 2 = ' + r + 'cm');
    ex.push((useD ? '② ' : '① ') + r + ' × ' + r + ' = ' + (r * r));
    ex = ex.concat(multSteps(r * r, 3).length && r * r >= 10 ? multSteps(r * r, 3).map(function (s) { return '   ' + s; }) : []);
    ex.push((useD ? '③ ' : '② ') + (r * r) + ' × 3 = ' + A, 'こたえ ' + A + CM2);
    var q = { text: (useD ? CHOKKEI + 'が ' + (r * 2) : HANKEI + 'が ' + r) + 'cm の 円の めんせきは 何' + CM2 + '？\n【{公式|こうしき}】円の めんせき ＝ ' + HANKEI + ' × ' + HANKEI + ' × 3（{円周率|えんしゅうりつ}は 3）',
      html: S.circleArea(r, { diameter: useD }), explain: ex };
    q.verify = function () { return parseInt(q.answer, 10) === r * r * 3; };
    return numQ(rng, q, A, [(2 * r) * (2 * r) * 3, r * 2 * 3, r * r, r * 3], { suffix: CM2 });
  });
})(typeof window !== 'undefined' ? window : globalThis);
