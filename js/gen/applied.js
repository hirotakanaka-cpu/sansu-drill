/* さんすうドリル — 応用問題（かならず 2つの単元の 組み合わせ） */
(function (global) {
  'use strict';
  var SD = global.SD, reg = SD.reg, numQ = SD.numQ, choiceQ = SD.choiceQ, S = SD.svg;
  var HANKEI = '{半径|はんけい}', CHOKKEI = '{直径|ちょっけい}', CM2 = 'cm²';
  function tstr(h, m) { return m === 0 ? h + '時' : h + '時' + m + '分'; }
  function h12(h) { return ((h - 1) % 12 + 12) % 12 + 1; }
  function pint(s) { return parseInt(String(s).replace(/[^\d]/g, ''), 10); }

  /* 1. お金の おつり（かけ算 ＋ お金） */
  var ITEMS = [['ノート', 'さつ', 100, 180], ['えんぴつ', '本', 50, 90], ['けしゴム', 'こ', 60, 120], ['ジュース', '本', 110, 150], ['パン', 'こ', 90, 160]];
  reg('ap_otsuri', { unit: 'applied', kind: 'applied', combo: ['かけざん', 'おかね'] }, function (rng, lv) {
    var sh = SD.story.shop(rng), it = [sh.n, sh.c, sh.lo, sh.hi], p = SD.story.price(rng, sh), n = rng.int(2, lv >= 3 ? 8 : 6), who = SD.story.who(rng);
    var pay = p * n < 500 ? rng.pick([500, 1000]) : 1000;
    if (p * n >= pay) { n = Math.floor((pay - 1) / p); }
    if (n < 2) return null;
    var cost = p * n, ans = pay - cost;
    var place = rng.pick(['お店で', 'スーパーで', 'コンビニで', 'ぶんぼうぐ屋さんで', 'おまつりの お店で', '']);
    var q = { text: who + 'は ' + (place ? place + ' ' : '') + '1' + it[1] + ' ' + p + '円の ' + it[0] + 'を ' + n + it[1] + ' 買って、' + pay + '円 出しました。おつりは 何円？',
      explain: ['① まず だい金を もとめる（かけ算）： ' + p + ' × ' + n + ' = ' + cost + '円', '② おつり ＝ 出した お金 − だい金', pay + ' − ' + cost + ' = ' + ans + '円', 'こたえ ' + ans + '円'] };
    q.verify = function () { return pint(q.answer) + p * n === pay; };
    return numQ(rng, q, ans, [pay - p, cost, ans - p, ans + p], { suffix: '円' });
  });

  /* 2. かけ算 ＋ たし算 */
  reg('ap_kake_tasu', { unit: 'applied', kind: 'applied', combo: ['かけざん', 'たしざん'] }, function (rng, lv) {
    var per = rng.int(4, 12), a = rng.int(3, lv >= 3 ? 9 : 7), b = rng.int(1, per - 1), ans = per * a + b;
    var th = SD.story.thing(rng), thing = [th.n, th.box], c = th.c, who = SD.story.who(rng);
    var q = { text: who + 'の 家に、' + thing[0] + 'が ' + per + c + ' 入った ' + thing[1] + 'が ' + a + 'つ と、ばらの ' + thing[0] + 'が ' + b + c + ' あります。' + thing[0] + 'は ぜんぶで 何' + c + '？',
      explain: ['① ' + thing[1] + 'の 中の 数（かけ算）： ' + per + ' × ' + a + ' = ' + (per * a) + c, '② ばらの 数を たす（たし算）： ' + (per * a) + ' + ' + b + ' = ' + ans + c, 'こたえ ' + ans + c] };
    q.verify = function () { return pint(q.answer) === per * a + b; };
    return numQ(rng, q, ans, [per * a, per + a + b, per * (a + b), ans + per], { suffix: c });
  });

  /* 3. かけ算 ＋ わり算 */
  reg('ap_kake_waru', { unit: 'applied', kind: 'applied', combo: ['かけざん', 'わりざん'] }, function (rng) {
    for (var g = 0; g < 40; g++) {
      var x = rng.int(2, 9), y = rng.int(2, 9), total = x * y;
      var zs = [2, 3, 4, 5, 6, 7, 8, 9].filter(function (z) { return z !== y && z !== x && total % z === 0 && total / z <= 20; });
      if (!zs.length) continue;
      var z = rng.pick(zs), ans = total / z;
      var th = SD.story.thing(rng), nm = th.n, c = th.c;
      var q = { text: nm + 'を 1人に ' + x + c + 'ずつ ' + y + '人に くばると、ちょうど なくなります。同じ ' + nm + 'を ' + z + '人で 同じ数ずつ 分けると、1人 何' + c + '？',
        explain: ['① ' + nm + 'の ぜんぶの 数（かけ算）： ' + x + ' × ' + y + ' = ' + total + c, '② ' + z + '人で 分ける（わり算）： ' + total + ' ÷ ' + z + ' = ' + ans + c, 'こたえ ' + ans + c] };
      q.verify = (function (t, zz) { return function () { return pint(q.answer) * zz === t; }; })(total, z);
      return numQ(rng, q, ans, [total, x, ans + 1, total - z], { suffix: c });
    }
    return null;
  });

  /* 4. 植木算（わり算 ＋ 長さ） */
  reg('ap_ueki', { unit: 'applied', kind: 'applied', combo: ['わりざん', '長さ'] }, function (rng) {
    var d = rng.pick([2, 3, 4, 5, 6, 10]), gaps = rng.int(3, 9), L = d * gaps, mode = rng.pick(['both', 'both', 'none', 'round', 'cm', 'kankaku']), ans, q;
    if (mode === 'cm') { // m と cm の 単位を そろえてから
      var Lm = rng.int(2, 9), sp = rng.pick([10, 20, 25, 50]), Lc = Lm * 100, g2 = Lc / sp;
      ans = g2 + 1;
      q = { text: Lm + 'm の 花だんに、はしから はしまで ' + sp + 'cm おきに たねを 1こずつ まきます。たねは ぜんぶで 何こ？', html: S.trees(Math.min(g2, 10), 'both', Lm + 'm（' + sp + 'cm おき）'),
        explain: ['① たんいを cm に そろえる： ' + Lm + 'm = ' + Lc + 'cm', '② 間の 数： ' + Lc + ' ÷ ' + sp + ' = ' + g2 + 'こ', '③ はしから はしまで まくので、たねは 間の 数より 1こ 多い： ' + g2 + ' + 1 = ' + ans + 'こ', '（図は 間の 数を へらして かいて います）'] };
      q.verify = function () { return pint(q.answer) === Lc / sp + 1; };
      return numQ(rng, q, ans, [g2, Lm * sp + 1 === ans ? g2 - 1 : Lm * sp + 1, Lm * 100 / 10 + 1 === ans ? g2 + 2 : Lm * 100 / 10 + 1, g2 - 1], { suffix: 'こ' });
    }
    if (mode === 'kankaku') { // 木の数から 間の 長さを もとめる
      var trees = gaps + 1;
      ans = d;
      q = { text: '長さ ' + L + 'm の まっすぐな 道に、はしから はしまで ' + trees + '本の 木が 同じ 間かくで うえて あります。木と 木の 間は 何m？', html: S.trees(gaps, 'both', L + 'm'),
        explain: ['① 木が ' + trees + '本の とき、木と 木の 間の 数は 1つ 少ない： ' + trees + ' − 1 = ' + gaps + 'こ', '② ' + L + ' ÷ ' + gaps + ' = ' + d + 'm', '（' + L + ' ÷ ' + trees + ' と しないように 気を つけよう）'] };
      q.verify = function () { return pint(q.answer) * gaps === L; };
      var wrongTrees = L % trees === 0 ? L / trees : d + 1;
      return numQ(rng, q, ans, [wrongTrees, L % (gaps - 1) === 0 ? L / (gaps - 1) : d + 2, d * 2, L - trees], { suffix: 'm' });
    }
    if (mode === 'both') {
      ans = gaps + 1;
      q = { text: L + 'm の 道の かた方に、はしから はしまで ' + d + 'm おきに 木を うえます。両はしにも うえると、木は 何本 いる？', html: S.trees(gaps, 'both', L + 'm'),
        explain: ['① 間の 数（わり算）： ' + L + ' ÷ ' + d + ' = ' + gaps + 'こ', '② 両はしにも うえるので、木は 間の 数より 1本 多い。', gaps + ' + 1 = ' + ans + '本', '図で 数えても たしかめられるよ。'] };
    } else if (mode === 'none') {
      ans = gaps - 1;
      q = { text: L + 'm はなれた 2つの いえの 間に、' + d + 'm おきに 木を うえます。いえの ところには うえません。木は 何本？', html: S.trees(gaps, 'none', L + 'm'),
        explain: ['① 間の 数（わり算）： ' + L + ' ÷ ' + d + ' = ' + gaps + 'こ', '② 両はしには うえないので、木は 間の 数より 1本 少ない。', gaps + ' − 1 = ' + ans + '本'] };
    } else {
      ans = gaps;
      q = { text: 'まわりが ' + L + 'm の 池の まわりに、' + d + 'm おきに 木を うえます。木は 何本？',
        explain: ['① 間の 数（わり算）： ' + L + ' ÷ ' + d + ' = ' + gaps + 'こ', '② ぐるっと 1しゅう まるい ときは、はじめと おわりが つながるので 木の 数 ＝ 間の 数。', 'こたえ ' + ans + '本'] };
    }
    q.verify = function () { var v = pint(q.answer); return v === (mode === 'both' ? L / d + 1 : mode === 'none' ? L / d - 1 : L / d); };
    return numQ(rng, q, ans, [gaps, gaps + 1, gaps - 1, gaps + 2, L], { suffix: '本' });
  });

  /* 5. カレンダー（日にち・曜日 ＋ わり算のあまり） */
  reg('ap_calendar', { unit: 'applied', kind: 'applied', combo: ['カレンダー', 'わりざん'] }, function (rng) {
    var month = rng.int(1, 12), b = rng.int(1, 9), k = rng.int(6, 20), t = b + k, w = rng.int(0, 6);
    var mode = rng.pick(['day', 'day', 'month', 'weeks']);
    if (mode === 'month') { // 月を またぐ
      var DAYS = { 1: 31, 3: 31, 4: 30, 5: 31, 6: 30, 7: 31, 8: 31, 9: 30, 10: 31, 11: 30, 12: 31 };
      var mo = rng.pick([1, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]), nd = DAYS[mo], d1 = rng.int(1, 20), d2 = rng.int(1, 15), next = mo === 12 ? 1 : mo + 1;
      var diff = nd - d1 + d2, rr = diff % 7, aw = (w + rr) % 7, ans3 = SD.WEEK[aw] + '曜日';
      var q3 = { text: '今日は ' + mo + '月' + d1 + '日 ' + SD.WEEK[w] + '曜日 です。' + (mo === 12 ? '来年の ' : '') + next + '月' + d2 + '日は 何曜日？（' + mo + '月は ' + nd + '日まで）',
        explain: ['① ' + mo + '月の のこり： ' + nd + ' − ' + d1 + ' = ' + (nd - d1) + '日', '② ' + next + '月' + d2 + '日 までは ' + (nd - d1) + ' + ' + d2 + ' = ' + diff + '日後', '③ ' + diff + ' ÷ 7 = ' + Math.floor(diff / 7) + ' あまり ' + rr,
          rr === 0 ? 'あまり 0 なので 同じ ' + SD.WEEK[w] + '曜日' : SD.WEEK[w] + '曜日 から ' + rr + '日 すすめて ' + ans3, 'こたえ ' + ans3] };
      q3.verify = function () { return q3.answer === SD.WEEK[(w + nd - d1 + d2) % 7] + '曜日'; };
      return choiceQ(rng, q3, ans3, [SD.WEEK[(aw + 1) % 7] + '曜日', SD.WEEK[(aw + 6) % 7] + '曜日', SD.WEEK[(w + (30 - d1 + d2) % 7 + (nd === 30 ? 1 : 0)) % 7] + '曜日', SD.WEEK[(w + d2 % 7) % 7] + '曜日'], { fill: function (r2) { return SD.WEEK[r2.int(0, 6)] + '曜日'; } });
    }
    if (mode === 'day') {
      var r = k % 7, ansW = (w + r) % 7, ans = SD.WEEK[ansW] + '曜日';
      var q = { text: month + '月' + b + '日は ' + SD.WEEK[w] + '曜日 です。同じ 月の ' + month + '月' + t + '日は 何曜日？',
        explain: ['① 何日 あとか： ' + t + ' − ' + b + ' = ' + k + '日あと', '② 1週間は 7日。7日ごとに 同じ 曜日に もどります。', k + ' ÷ 7 = ' + Math.floor(k / 7) + ' あまり ' + r,
          r === 0 ? 'あまり 0 なので ' + SD.WEEK[w] + '曜日 と 同じ。' : SD.WEEK[w] + '曜日 から ' + r + '日 すすめる → ' + ans, 'こたえ ' + ans] };
      q.verify = function () { return q.answer === SD.WEEK[(w + (t - b)) % 7] + '曜日'; };
      var wr = [SD.WEEK[(ansW + 1) % 7] + '曜日', SD.WEEK[(ansW + 6) % 7] + '曜日', SD.WEEK[(w + Math.floor(k / 7)) % 7] + '曜日', SD.WEEK[w] + '曜日'];
      return choiceQ(rng, q, ans, wr, { fill: function (rr) { return SD.WEEK[rr.int(0, 6)] + '曜日'; } });
    }
    var days = rng.int(9, 30), wk = Math.floor(days / 7), rd = days % 7;
    var a2 = rd === 0 ? wk + '週間' : wk + '週間と ' + rd + '日';
    var q2 = { text: 'なつ休みの 宿題を ' + days + '日間 で おわらせます。' + days + '日間は 何週間と 何日？',
      explain: ['1週間は 7日。', days + ' ÷ 7 = ' + wk + ' あまり ' + rd, 'こたえ ' + a2] };
    q2.verify = function () { return true; };
    var wr2 = [(wk + 1) + '週間と ' + rd + '日', wk + '週間と ' + (rd + 1) + '日', Math.floor(days / 10) + '週間と ' + (days % 10) + '日', (wk - 1 >= 1 ? (wk - 1) + '週間と ' + (rd + 7) + '日' : null)];
    return choiceQ(rng, q2, a2, wr2, {});
  });

  /* 6. わり切れるかどうかの はんだん ＋ 計算 */
  reg('ap_warikireru', { unit: 'applied', kind: 'applied', combo: ['わりざん', 'はんだん'] }, function (rng) {
    var mode = rng.int(0, 3);
    if (mode === 3) { // 位の 数字を たして しらべる（3 と 9）
      var dv = rng.pick([3, 9]), nums = [], ok = null;
      function dsum(n) { return String(n).split('').reduce(function (s, c) { return s + +c; }, 0); }
      var guard = 0;
      while (nums.length < 4 && guard++ < 200) {
        var n = rng.int(102, 9998), good = n % dv === 0;
        if (good && ok === null) { ok = n; nums.push(n); }
        else if (!good && nums.indexOf(n) < 0 && (dv === 9 || n % 3 !== 0) && nums.length - (ok === null ? 0 : 1) < 3) nums.push(n);
      }
      if (ok === null || nums.length < 4) return null;
      var q5 = { text: '「ぜんぶの くらいの 数字を たした 数が ' + dv + 'で わり切れると、もとの 数も ' + dv + 'で わり切れる」きまりが あります。' + dv + 'で わり切れる 数は どれ？',
        explain: nums.map(function (x) { return x + ' → ' + String(x).split('').join(' + ') + ' = ' + dsum(x) + (dsum(x) % dv === 0 ? '（' + dv + 'で わり切れる）' : ''); }).concat([ok + ' ÷ ' + dv + ' = ' + (ok / dv) + ' で たしかめ OK', 'こたえ ' + ok]) };
      q5.verify = function () { return +q5.answer % dv === 0 && nums.filter(function (x) { return x % dv === 0; }).length === 1; };
      return choiceQ(rng, q5, String(ok), nums.filter(function (x) { return x !== ok; }).map(String), {});
    }
    if (mode === 0) {
      for (var g = 0; g < 50; g++) {
        var d0 = rng.int(3, 9), qq = rng.int(3, 9), T = d0 * qq;
        var others = [2, 3, 4, 5, 6, 7, 8, 9].filter(function (d) { return d !== d0 && T % d !== 0; });
        if (others.length < 3) continue;
        others = rng.shuffle(others).slice(0, 3);
        var ans = d0 + '人ずつ';
        var q = { text: T + '人を 同じ 人数ずつの グループに 分けます。あまりの 人が 出ないのは どれ？',
          explain: ['わり算を して、あまりが 0 に なるものを さがします。', T + ' ÷ ' + d0 + ' = ' + qq + '（あまり なし）→ ' + qq + 'グループ']
            .concat(others.map(function (d) { return T + ' ÷ ' + d + ' = ' + Math.floor(T / d) + ' あまり ' + (T % d); })).concat(['こたえ ' + ans]) };
        q.verify = (function (TT, dd) { return function () { return TT % parseInt(q.answer, 10) === 0 && parseInt(q.answer, 10) === dd; }; })(T, d0);
        return choiceQ(rng, q, ans, others.map(function (d) { return d + '人ずつ'; }), {});
      }
      return null;
    }
    var d = rng.int(3, 8), qq2 = rng.int(3, 9), r = rng.int(1, d - 1), T2 = d * qq2 + r, q2;
    if (mode === 1) {
      var thw = SD.story.thing(rng);
      q2 = { text: thw.n + 'が ' + T2 + thw.c + ' あります。' + d + thw.c + 'ずつ ふくろに 入れます。ぜんぶ ふくろに 入れるには、ふくろは 何まい いる？',
        explain: ['① ' + T2 + ' ÷ ' + d + ' = ' + qq2 + ' あまり ' + r, '② わり切れないので、のこりの ' + r + 'こ を 入れる ふくろが もう 1まい いります。', qq2 + ' + 1 = ' + (qq2 + 1) + 'まい'] };
      q2.verify = function () { return pint(q2.answer) === Math.ceil(T2 / d); };
      return numQ(rng, q2, qq2 + 1, [qq2, r, qq2 + 2, qq2 + r], { suffix: 'まい' });
    }
    q2 = { text: '長いすに ' + d + '人ずつ すわります。' + T2 + '人 ぜんいんが すわるには、長いすは 何きゃく いる？',
      explain: ['① ' + T2 + ' ÷ ' + d + ' = ' + qq2 + ' あまり ' + r, '② あまりの ' + r + '人も すわるので、長いすが もう 1きゃく いります。', qq2 + ' + 1 = ' + (qq2 + 1) + 'きゃく'] };
    q2.verify = function () { return pint(q2.answer) === Math.ceil(T2 / d); };
    return numQ(rng, q2, qq2 + 1, [qq2, r, qq2 + 2, d], { suffix: 'きゃく' });
  });

  /* 7. てんびん（重さ ＋ わり算） */
  reg('ap_tenbin', { unit: 'applied', kind: 'applied', combo: ['重さ', 'わりざん'] }, function (rng) {
    var mode = rng.int(0, 3);
    if (mode === 3) { // おもりを 両方の 皿に のせる
      var set = rng.pick([[1, 3, 9], [1, 4, 8], [2, 5, 10]]), L = rng.pick(set.slice(1)), Rw = rng.pick(set.filter(function (x) { return x < L; }));
      var salt = L - Rw;
      var q4 = { text: set.join('g、') + 'g の おもりが 1こずつ あります。左の 皿に ' + L + 'g の おもり、右の 皿に ' + Rw + 'g の おもりと しおを のせると つりあいました。しおは 何g？', html: S.balance(L + 'g', 1, Rw + 'g と しお', 2),
        explain: ['つりあって いるので、左と 右は 同じ 重さ。', '右： ' + Rw + 'g ＋ しお ＝ 左： ' + L + 'g', 'しお ＝ ' + L + ' − ' + Rw + ' = ' + salt + 'g', '（おもりを 両方の 皿に のせると、ひき算の 重さも はかれるね）'] };
      q4.verify = function () { return pint(q4.answer) + Rw === L; };
      return numQ(rng, q4, salt, [L + Rw, L, Rw, salt + 1], { suffix: 'g' });
    }
    if (mode === 0) {
      for (var g = 0; g < 40; g++) {
        var n = rng.int(2, 5), m = rng.int(2, 8), w = rng.pick([50, 100, 100, 200]), tot = m * w;
        if (tot % n !== 0 || n === m) continue;
        var ans = tot / n;
        var q = { text: 'てんびんの 左に りんごを ' + n + 'こ、右に ' + w + 'g の おもりを ' + m + 'こ のせると つりあいました。りんご 1こは 何g？', html: S.balance('りんご ' + n + 'こ', n, w + 'g × ' + m, m),
          explain: ['つりあって いるので、左と 右は 同じ 重さ。', '① 右の 重さ（かけ算）： ' + w + ' × ' + m + ' = ' + tot + 'g', '② りんご ' + n + 'こ で ' + tot + 'g なので（わり算）： ' + tot + ' ÷ ' + n + ' = ' + ans + 'g'] };
        q.verify = (function (t2, nn) { return function () { return pint(q.answer) * nn === t2; }; })(tot, n);
        return numQ(rng, q, ans, [tot, w, ans + w, tot - n], { suffix: 'g' });
      }
      return null;
    }
    if (mode === 1) {
      var n2 = rng.int(2, 5), each = rng.int(12, 35) * 10, box = rng.int(1, 4) * 100, tot2 = box + each * n2;
      var q2 = { text: box + 'g の かごに、同じ 重さの なしを ' + n2 + 'こ 入れて はかると ' + tot2 + 'g でした。なし 1こは 何g？',
        explain: ['① なしだけの 重さ（ひき算）： ' + tot2 + ' − ' + box + ' = ' + (tot2 - box) + 'g', '② 1こ分（わり算）： ' + (tot2 - box) + ' ÷ ' + n2 + ' = ' + each + 'g'] };
      q2.verify = function () { return pint(q2.answer) * n2 + box === tot2; };
      return numQ(rng, q2, each, [Math.floor(tot2 / n2) === each ? each + 10 : (tot2 % n2 === 0 ? tot2 / n2 : each + 20), tot2 - box, each + box, each - 10], { suffix: 'g' });
    }
    for (var g2 = 0; g2 < 40; g2++) {
      var balls = rng.int(2, 6), kg = 1, smalls = rng.int(1, 4), sw = rng.pick([100, 200, 250]), right = kg * 1000 + smalls * sw;
      if (right % balls !== 0) continue;
      var a3 = right / balls;
      if (a3 % 10 !== 0) continue;
      var q3 = { text: 'てんびんの 左に ボールを ' + balls + 'こ、右に 1kg の おもり 1こ と ' + sw + 'g の おもり ' + smalls + 'こ を のせると つりあいました。ボール 1こは 何g？', html: S.balance('ボール ' + balls + 'こ', balls, '1kg と ' + sw + 'g×' + smalls, smalls + 1),
        explain: ['① 右の 重さを g に そろえる： 1kg = 1000g', '1000 + ' + sw + ' × ' + smalls + ' = ' + right + 'g', '② ボール 1こ分（わり算）： ' + right + ' ÷ ' + balls + ' = ' + a3 + 'g'] };
      q3.verify = (function (rr, bb) { return function () { return pint(q3.answer) * bb === rr; }; })(right, balls);
      return numQ(rng, q3, a3, [right, (1 + smalls * sw) % balls === 0 ? (1 + smalls * sw) / balls : a3 + 10, a3 + 50, a3 - 10], { suffix: 'g' });
    }
    return null;
  });

  /* 8. 円の めんせき がらみの 図形（円と球 ＋ めんせき） */
  reg('ap_en_menseki', { unit: 'applied', kind: 'applied', combo: ['円と 球', 'めんせき'] }, function (rng, lv) {
    var s = rng.int(2, lv >= 3 ? 10 : 8) * 2, r = s / 2, circ = r * r * 3, sq = s * s, cut = rng.chance(0.45), ans, q;
    if (!cut) {
      ans = circ;
      q = { text: '1つの へんが ' + s + 'cm の 正方形に、ぴったり 入る 円を かきました。円の めんせきは 何' + CM2 + '？\n【{公式|こうしき}】円の めんせき ＝ ' + HANKEI + ' × ' + HANKEI + ' × 3（{円周率|えんしゅうりつ}は 3）', html: S.squareCircle(s, false),
        explain: ['① 円の ' + CHOKKEI + 'は 正方形の へんと 同じ ' + s + 'cm。', '② ' + HANKEI + '： ' + s + ' ÷ 2 = ' + r + 'cm', '③ 円の めんせき ＝ ' + HANKEI + ' × ' + HANKEI + ' × 3', r + ' × ' + r + ' = ' + (r * r) + '、' + (r * r) + ' × 3 = ' + circ, 'こたえ ' + circ + CM2] };
      q.verify = function () { return pint(q.answer.replace('²', '')) === r * r * 3; };
      return numQ(rng, q, ans, [s * s * 3, sq, r * 2 * 3, r * r], { suffix: CM2 });
    }
    ans = sq - circ;
    q = { text: '1つの へんが ' + s + 'cm の 正方形から、ぴったり 入る 円を 切りぬきました。色の ついた のこりの めんせきは 何' + CM2 + '？\n【{公式|こうしき}】正方形の めんせき ＝ 1つの へん × 1つの へん\n円の めんせき ＝ ' + HANKEI + ' × ' + HANKEI + ' × 3（{円周率|えんしゅうりつ}は 3）', html: S.squareCircle(s, true),
      explain: ['① 正方形の めんせき： ' + s + ' × ' + s + ' = ' + sq + CM2, '② 円の ' + HANKEI + '： ' + s + ' ÷ 2 = ' + r + 'cm', '③ 円の めんせき： ' + r + ' × ' + r + ' × 3 = ' + circ + CM2, '④ のこり： ' + sq + ' − ' + circ + ' = ' + ans + CM2] };
    q.verify = function () { return pint(q.answer.replace('²', '')) === s * s - r * r * 3; };
    return numQ(rng, q, ans, [circ, sq, sq - s * s * 3 > 0 ? sq - s * s * 3 : ans + r, sq - r * r], { suffix: CM2 });
  });

  /* 9. 表の 読み取り ＋ 計算 */
  reg('ap_hyou_keisan', { unit: 'applied', kind: 'applied', combo: ['表', 'かけざん'] }, function (rng) {
    if (rng.chance(0.6)) {
      var names = rng.shuffle(['りんご', 'みかん', 'もも', 'なし', 'かき']).slice(0, 3), prices = [];
      while (prices.length < 3) { var p = rng.int(3, 15) * 10; if (prices.indexOf(p) < 0) prices.push(p); }
      var i = rng.int(0, 2), j; do { j = rng.int(0, 2); } while (j === i);
      var a = rng.int(2, 5), b = rng.int(1, 4); if (a === b) a++;
      var ans = prices[i] * a + prices[j] * b;
      var q = { text: 'くだもの やさんの ねだんの 表です。' + names[i] + 'を ' + a + 'こ と ' + names[j] + 'を ' + b + 'こ 買うと、ぜんぶで 何円？', html: S.table([['くだもの'].concat(names), ['1この ねだん'].concat(prices.map(function (x) { return x + '円'; }))]),
        explain: ['表から ねだんを 読みます：' + names[i] + ' ' + prices[i] + '円、' + names[j] + ' ' + prices[j] + '円', '① ' + names[i] + '： ' + prices[i] + ' × ' + a + ' = ' + (prices[i] * a) + '円', '② ' + names[j] + '： ' + prices[j] + ' × ' + b + ' = ' + (prices[j] * b) + '円', '③ あわせて ' + (prices[i] * a) + ' + ' + (prices[j] * b) + ' = ' + ans + '円'] };
      q.verify = function () { return pint(q.answer) === ans; };
      return numQ(rng, q, ans, [prices[i] + prices[j], prices[i] * b + prices[j] * a, prices[i] * a + prices[j], (prices[i] + prices[j]) * (a + b)], { suffix: '円' });
    }
    var cls = ['1組', '2組', '3組'], vals = cls.map(function () { return rng.int(24, 33); }), k = rng.int(0, 2), per = rng.int(2, 4);
    var ans2 = vals[k] * per;
    var q2 = { text: '3年生の 人数の 表です。' + cls[k] + 'の みんなに えんぴつを ' + per + '本ずつ くばります。えんぴつは 何本 いる？', html: S.table([['組'].concat(cls), ['人数'].concat(vals)]),
      explain: ['表から ' + cls[k] + 'の 人数を 読みます：' + vals[k] + '人', vals[k] + ' × ' + per + ' = ' + ans2 + '本'] };
    q2.verify = function () { return pint(q2.answer) === ans2; };
    return numQ(rng, q2, ans2, [vals[k] + per, vals[(k + 1) % 3] * per, ans2 + per, ans2 + 10], { suffix: '本' });
  });

  /* 10. 時こく ＋ かけ算 */
  reg('ap_jikan_kake', { unit: 'applied', kind: 'applied', combo: ['じこくと じかん', 'かけざん'] }, function (rng) {
    if (rng.chance(0.6)) {
      var a = rng.int(3, 8), n = rng.int(2, 6), tot = a * n; if (tot > 50) n = Math.floor(50 / a);
      tot = a * n;
      var h = rng.int(7, 11), m = rng.int(4, 11) * 5, em = m + tot, eh = h12(h + Math.floor(em / 60)), mm = em % 60, ans = tstr(eh, mm);
      var q = { text: '1しゅう ' + a + '分 で 走る コースを ' + n + 'しゅう 走ります。' + h + '時' + m + '分 に 走りはじめると、おわるのは 何時何分？', html: S.clock(h, m),
        explain: ['① 走る 時間（かけ算）： ' + a + ' × ' + n + ' = ' + tot + '分', '② ' + h + '時' + m + '分 の ' + tot + '分後 を もとめます。'].concat(em >= 60 ?
          [h + '時' + m + '分 から ' + (60 - m) + '分 で ' + h12(h + 1) + '時。のこり ' + (tot - (60 - m)) + '分 → ' + ans] : [m + ' + ' + tot + ' = ' + em + '分 → ' + ans]).concat(['こたえ ' + ans]) };
      var wr = [em >= 60 ? tstr(h, mm) : tstr(h12(h + 1), mm), tstr(h12(h + Math.floor((m + a) / 60)), (m + a) % 60), tstr(h12(h + Math.floor((em + a) / 60)), (em + a) % 60)];
      return choiceQ(rng, q, ans, wr, { fill: function (r) { return tstr(eh, (mm + r.pick([5, 10, 55, 50])) % 60); } });
    }
    if (rng.chance(0.4)) { // 時間 と 分 の かけ算
      var hh = rng.int(1, 2), mm = rng.pick([15, 30, 45, 20, 40]), nn = rng.int(2, 4), tm = (hh * 60 + mm) * nn, H2 = Math.floor(tm / 60), M2 = tm % 60;
      var a4 = M2 === 0 ? H2 + '時間' : H2 + '時間' + M2 + '分';
      var q4 = { text: '1回 ' + hh + '時間' + mm + '分 の 水えいの 練習を、1週間に ' + nn + '回 します。1週間で あわせて 何時間何分？',
        explain: ['① 時間と 分に 分けて かける： ' + hh + '時間 × ' + nn + ' = ' + (hh * nn) + '時間、' + mm + '分 × ' + nn + ' = ' + (mm * nn) + '分', '② ' + (mm * nn) + '分 = ' + Math.floor(mm * nn / 60) + '時間' + (mm * nn % 60 ? (mm * nn % 60) + '分' : ''), '③ あわせて ' + a4] };
      var wr4 = [(hh * nn) + '時間' + (mm * nn) + '分', (H2 + 1) + '時間' + M2 + '分', (hh * nn) + '時間' + ((mm * nn) % 60 || 10) + '分', Math.floor(tm / 100) + '時間' + (tm % 100) + '分'];
      return choiceQ(rng, q4, a4, wr4.filter(function (w) { return !/時間0分$/.test(w) && w !== a4; }), { fill: function (r) { return (H2 + r.pick([-1, 1, 2])) + '時間' + (M2 || 30) + '分'; } });
    }
    var per = rng.pick([10, 15, 20, 25]), days = rng.int(3, 7), total = per * days;
    if (total < 60) days = Math.ceil(70 / per), total = per * days;
    var H = Math.floor(total / 60), M = total % 60, a2 = M === 0 ? H + '時間' : H + '時間' + M + '分';
    var q2 = { text: '1日 ' + per + '分ずつ ピアノを ' + days + '日間 れんしゅう しました。あわせて 何時間何分？',
      explain: ['① あわせた 時間（かけ算）： ' + per + ' × ' + days + ' = ' + total + '分', '② 60分 = 1時間。' + total + ' ÷ 60 = ' + H + ' あまり ' + M, 'こたえ ' + a2] };
    var wr2 = [Math.floor(total / 100) + '時間' + (total % 100) + '分', (H + 1) + '時間' + M + '分', total + '時間', H + '時間' + (M + 10) + '分'];
    return choiceQ(rng, q2, a2, wr2.filter(function (w) { return !/時間0分$/.test(w); }), {});
  });

  /* 11. □の 式 ＋ お金 */
  reg('ap_shiki_okane', { unit: 'applied', kind: 'applied', combo: ['□の しき', 'おかね'] }, function (rng, lv) {
    if (rng.chance(0.5) || lv < 3) {
      var sh1 = SD.story.shop(rng), who1 = SD.story.who(rng);
      while (sh1.hi < 150) sh1 = SD.story.shop(rng);
      var p = Math.max(120, SD.story.price(rng, sh1)), r = rng.int(5, 40) * 10, x = p + r;
      var q = { text: who1 + 'は □円 もって いました。' + p + '円の ' + sh1.n + 'を 買ったら、のこりが ' + r + '円に なりました。□に 入る 数は？',
        explain: ['式に すると □ − ' + p + ' = ' + r, '□ は ' + r + ' に ' + p + ' を たした 数。', r + ' + ' + p + ' = ' + x + '円'] };
      q.verify = function () { return pint(q.answer) - p === r; };
      return numQ(rng, q, x, [Math.abs(p - r), x + 100, x - 10, p], { suffix: '円' });
    }
    var n = rng.int(2, 5), price = rng.int(8, 30) * 10, pay = 1000;
    if (price * n >= pay) n = 2;
    var change = pay - price * n;
    var sh2 = SD.story.shop(rng);
    while (sh2.hi > 250) sh2 = SD.story.shop(rng);
    var q2 = { text: '1' + sh2.c + ' □円の ' + sh2.n + 'を ' + n + sh2.c + ' 買って 1000円 出すと、おつりは ' + change + '円 でした。□に 入る 数は？',
      explain: ['式に すると 1000 − □ × ' + n + ' = ' + change, '① ノートの だい金： 1000 − ' + change + ' = ' + (price * n) + '円', '② 1さつ分（わり算）： ' + (price * n) + ' ÷ ' + n + ' = ' + price + '円'] };
    q2.verify = function () { return pint(q2.answer) * n + change === pay; };
    return numQ(rng, q2, price, [price * n, pay - change, price + 10, (pay + change) % n === 0 ? (pay + change) / n : price - 10], { suffix: '円' });
  });

  /* 12. 長さ ＋ 分数 */
  reg('ap_nagasa_bunsu', { unit: 'applied', kind: 'applied', combo: ['長さ', 'ぶんすう'] }, function (rng) {
    if (rng.chance(0.5)) {
      var b = rng.int(4, 12), a = rng.int(1, b - 2), c = rng.int(1, b - a), s = a + c, ans = s === b ? '1m' : s + '/' + b + 'm';
      var q = { text: '1m の テープを ' + b + 'こに 同じ 長さに 分けました。' + a + 'こ分 と ' + c + 'こ分 を つなぐと 何m？', html: S.tape(b, 0, { total: '1m' }),
        explain: ['① 1こ分は 1m を ' + b + 'こに 分けた 1つ → 1/' + b + 'm', '② ' + a + 'こ分 は ' + a + '/' + b + 'm、' + c + 'こ分 は ' + c + '/' + b + 'm', '③ ' + a + '/' + b + ' + ' + c + '/' + b + ' = ' + (s === b ? b + '/' + b + ' = 1' : s + '/' + b), 'こたえ ' + ans] };
      var wr = [(2 * b <= 12 ? s + '/' + (2 * b) + 'm' : null), (s + 1 < b ? (s + 1) + '/' + b + 'm' : null), (s - 1 >= 1 ? (s - 1) + '/' + b + 'm' : null), (a * c < b && a * c !== s ? (a * c) + '/' + b + 'm' : null), (b - s >= 1 ? (b - s) + '/' + b + 'm' : null)];
      q.verify = function () { return Math.abs(SD.fracValueLoose(q.answer) - s / b) < 1e-9; };
      return choiceQ(rng, q, ans, wr, { equal: function (x) { var v = SD.fracValueLoose(x); return v !== null && Math.abs(v - s / b) < 1e-9; } });
    }
    var bb = rng.pick([2, 4, 5, 10]), aa = rng.int(1, bb - 1); if (bb === 2) aa = 1;
    var unit = 100 / bb, ans2 = unit * aa;
    var q2 = { text: '1m の ' + aa + '/' + bb + ' の 長さは 何cm？', html: S.tape(bb, aa, { total: '1m = 100cm' }),
      explain: ['① 1m = 100cm', '② 1m の 1/' + bb + ' は 100cm を ' + bb + 'こに 分けた 1つ分： 100 ÷ ' + bb + ' = ' + unit + 'cm', '③ その ' + aa + 'こ分： ' + unit + ' × ' + aa + ' = ' + ans2 + 'cm'] };
    q2.verify = function () { return pint(q2.answer) * bb === 100 * aa; };
    return numQ(rng, q2, ans2, [aa * 10, unit, aa * bb, ans2 + 10], { suffix: 'cm' });
  });
})(typeof window !== 'undefined' ? window : globalThis);
