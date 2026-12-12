/* さんすうドリル — 自動テスト（ブラウザで tests/index.html を開くと実行） */
(function (global) {
  'use strict';
  var SD = global.SD;
  var N = +(new URLSearchParams(global.location.search).get('n') || 300); // 1ジェネレータ×1レベルあたりの生成数
  var LEVELS = [2, 3, 4, 5];
  var out = [], fails = 0, checks = 0;
  function log(s, cls) { out.push('<div class="' + (cls || '') + '">' + SD.esc(s) + '</div>'); }
  function ok(cond, msg) { checks++; if (!cond) { fails++; log('NG: ' + msg, 'ng'); } return cond; }

  /* ---------- 1. ジェネレータ ---------- */
  function checkQuestion(q, tag) {
    var errs = [];
    // 正解が選択肢に ちょうど1つ
    if (q.choices) {
      var c = q.choices.filter(function (x) { return x === q.answer; }).length;
      if (c !== 1) errs.push('正解の数=' + c);
      if (new Set(q.choices).size !== q.choices.length) errs.push('選択肢がかぶる');
      if (q.choices.length < 2 || q.choices.length > 4) errs.push('選択肢の数=' + q.choices.length);
    } else if (!q.input) errs.push('回答方法がない');
    else if (!/^\d+(\.\d)?$/.test(q.answer)) errs.push('入力の答えが数でない');
    var t = SD.allText(q);
    // 円周率は3（3.14 を使わない）
    if (/3\.14|3,14/.test(t)) errs.push('3.14 がある');
    // 分母12まで
    var re = /(\d+)\/(\d+)/g, m;
    while ((m = re.exec(t))) if (+m[2] > 12 || +m[2] < 2 && m[2] !== '1') errs.push('分母が範囲外 ' + m[0]);
    // 漢字（3年生まで。ふりがな付きはOK）
    var hard = global.findHardKanji(t);
    if (hard.length) errs.push('むずかしい漢字: ' + hard.join(''));
    // 仕様のチェック（各ジェネレータの検算）
    var v = SD.validate(q);
    if (v.length) errs = errs.concat(v);
    // 応用は2単元の組み合わせ
    if (q.kind === 'applied' && (!q.combo || q.combo.length !== 2 || q.combo[0] === q.combo[1])) errs.push('応用が2単元の組み合わせでない');
    // 図の SVG は 画像ファイルを 使わない
    if (q.html && /<img|\.png|\.jpg/.test(q.html)) errs.push('画像ファイルを使っている');
    if (/a_circle|ap_en_menseki/.test(q.key) && !/× 3/.test(q.explain.join(''))) errs.push('円の面積の解説に ×3 がない');
    return errs.map(function (e) { return tag + ': ' + e; });
  }

  var rows = [], totalGen = 0, totalRetry = 0;
  Object.keys(SD.GEN).forEach(function (key) {
    var g = SD.GEN[key], made = 0, bad = [], retries = 0, throwN = 0, answers = {};
    LEVELS.forEach(function (lv) {
      for (var i = 0; i < N; i++) {
        var seed = 'test-' + lv + '-' + i, q;
        try { q = SD.makeQuestion(key, seed, lv); } catch (e) { throwN++; bad.push(seed + ': つくれない ' + e.message); continue; }
        made++; retries += q.attempt;
        answers[q.answer] = 1;
        var errs = checkQuestion(q, seed);
        if (errs.length) bad = bad.concat(errs);
        if (i < 3) { // 同じ seed なら 同じ問題（日付シード方式の前提）
          var q2 = SD.makeQuestion(key, seed, lv);
          if (q2.text !== q.text || q2.answer !== q.answer || String(q2.choices) !== String(q.choices)) bad.push(seed + ': 同じseedで問題がかわる');
        }
      }
    });
    totalGen += made; totalRetry += retries;
    checks += made;
    if (bad.length) fails += bad.length;
    rows.push({ key: key, kind: g.kind, unit: g.unit, made: made, bad: bad, retry: (retries / Math.max(1, made)).toFixed(3), variety: Object.keys(answers).length });
  });

  /* ---------- 2. まいにちドリルの えらび方 ---------- */
  var planLog = [];
  function poolKeys(id) { var p = SD.unitPool(id); return [].concat(p.basic, p.applied, p.area); }
  // 5問 ＝ きほん3（めんせき ふくむ）→ おうよう2 の じゅん
  function shapeOk(p) { return p.length === 5 && p.every(function (x, i) { return (x.slot === 'applied') === (i >= 3); }); }
  (function () {
    var start = '2026-12-01', prevUnits = null, unitCount = {}, kindCount = { basic: 0, area: 0, applied: 0 };
    ok(SD.DRILL_UNITS.length === 12, 'えらべる たんげんが 12こ でない');
    SD.CHECK_UNITS.forEach(function (u) { ok(!!u.rest === (u.id === 'hissan' || u.id === 'soroban'), u.id + ' の おやすみ設定がちがう'); });
    SD.APPLIED.forEach(function (k) { ok((SD.APPLIED_UNITS[k] || []).length > 0, k + ' の たんげんが ない'); });
    SD.DRILL_UNITS.forEach(function (u) { poolKeys(u.id).forEach(function (k) { ok(!!SD.GEN[k], u.id + ' に ない問題 ' + k); }); });
    // えらんでいない日：すべての たんげんから 5問
    for (var d = 0; d < 400; d++) {
      var day = SD.addDays(start, d), p = SD.freshPlan(day, []);
      ok(p.length === 5, day + ' 5問でない');
      ok(shapeOk(p), day + ' きほん3＋おうよう2 に なっていない');
      var units = p.map(function (x) { return x.unit; });
      ok(new Set(units).size === 5, day + ' 同じ たんげんが かぶる');
      p.forEach(function (x) {
        ok(poolKeys(x.unit).indexOf(x.key) >= 0, day + ' たんげんに ない問題 ' + x.key);
        unitCount[x.unit] = (unitCount[x.unit] || 0) + 1; kindCount[x.slot]++;
      });
      ok(new Set(p.map(function (x) { return x.key; })).size === 5, day + ' 同じ問題タイプが かぶる');
      if (prevUnits) units.forEach(function (u) { ok(prevUnits.indexOf(u) < 0, day + ' 前日と同じ たんげん ' + u); });
      ok(JSON.stringify(SD.freshPlan(day, [])) === JSON.stringify(p), day + ' 同じ日なのに問題がかわる');
      prevUnits = units;
    }
    var uc = Object.keys(unitCount).map(function (k) { return unitCount[k]; });
    ok(Object.keys(unitCount).length === 12, '400日で 12たんげん すべて 出ていない');
    planLog.push('えらんでいない時（400日）：たんげんごとの回数 ' + Math.min.apply(null, uc) + '〜' + Math.max.apply(null, uc) + '回、きほん ' + kindCount.basic + '・めんせき ' + kindCount.area + '・おうよう ' + kindCount.applied + '問');
    // たんげんを えらんだ日：えらんだ たんげんだけから
    var ids = SD.DRILL_UNITS.map(function (u) { return u.id; }), rng = SD.makeRng('seltest'), selChecks = 0;
    for (var t = 0; t < 600; t++) {
      var n = 1 + (t % 5), sel = rng.shuffle(ids.slice()).slice(0, n), day2 = SD.addDays(start, t % 200);
      var q = SD.freshPlan(day2, sel), allowed = {};
      sel.forEach(function (id) { poolKeys(id).forEach(function (k) { allowed[k] = true; }); });
      ok(q.length === 5, 'えらんだ時 5問でない');
      ok(shapeOk(q), sel + ' きほん3＋おうよう2 に なっていない');
      q.forEach(function (x) { ok(sel.indexOf(x.unit) >= 0 && allowed[x.key], sel + ' で えらんでいない たんげんの問題 ' + x.key); });
      sel.forEach(function (id) { ok(q.some(function (x) { return x.unit === id; }), sel + ' で ' + id + ' が 1もんも 出ない'); });
      ok(JSON.stringify(SD.freshPlan(day2, sel.slice().reverse())) === JSON.stringify(q), 'えらぶ順番で 問題が かわる');
      selChecks++;
    }
    planLog.push('たんげんを えらんだ時：' + selChecks + 'とおりの えらび方で、えらんだ たんげんだけから 出ることを 確認');
    // 難易度は ゆるやか
    var lvs = [];
    for (var w = 0; w < 400; w += 7) lvs.push(SD.levelFor(SD.addDays(start, w)));
    var jump = false;
    for (var i = 1; i < lvs.length; i++) if (lvs[i] - lvs[i - 1] > 1) jump = true;
    ok(!jump && lvs[0] === 2, '難易度が急に上がる');
    planLog.push('難易度レベル：開始 ' + lvs[0] + ' → 400日後 ' + lvs[lvs.length - 1] + '（6週間ごとに +1）');
  })();

  /* ---------- 3. 前日の ふくしゅう・たんげんの ほぞん ---------- */
  (function () {
    var saved = global.localStorage.getItem('sansuDrill.v1'); // 本番の記録を あとで もどす
    var today = '2027-01-10', yest = SD.addDays(today, -1);
    var fake = { history: {}, stars: [], daily: null, doneDays: {} };
    var plan = SD.freshPlan(yest, []);
    function rec(i, correct, sec) { return { key: plan[i].key, seed: plan[i].seed, lv: 2, kind: plan[i].slot, correct: correct, sec: sec }; }
    fake.history[yest] = [rec(0, false, 30), rec(1, true, 400), rec(2, true, 20), rec(3, true, 400), rec(4, false, 40)];
    SD.store._setMem(fake);
    var dp = SD.dailyPlan(today, []);
    var rv = dp.filter(function (x) { return x.review; });
    ok(dp.length === 5, 'ふくしゅうありでも 5問');
    ok(rv.length === 3, 'ふくしゅうは最大3問（期待3, 実際' + rv.length + '）');
    ok(shapeOk(dp), 'ふくしゅうありで きほん3＋おうよう2 に なっていない');
    ok(dp[0].review && dp[1].review && !dp[2].review && dp[3].review && !dp[4].review, 'ふくしゅうが きほん・おうようの さいしょに 来ていない');
    ok(rv.filter(function (r) { return r.why === 'wrong'; }).length === 2, 'まちがいを 時間かかった問題より 先に えらぶ');
    ok(!rv.some(function (r) { return r.key === plan[2].key && r.seed === plan[2].seed; }), '正解で はやかった問題は ふくしゅうに 入らない');
    // おうようの ふくしゅうが 3つ あっても おうようは 2問まで
    fake.history[yest] = ['ap_otsuri', 'ap_ueki', 'ap_kake_tasu'].map(function (k, i) { return { key: k, seed: 'a' + i, lv: 2, kind: 'applied', correct: false, sec: 30 }; });
    var dp3 = SD.dailyPlan(today, []);
    ok(shapeOk(dp3) && dp3.filter(function (x) { return x.review; }).length === 2, 'おうようの ふくしゅうが わくを こえる');
    // えらんだ たんげんの ふくしゅうだけ
    fake.history[yest] = [
      { key: 'w_kuku', seed: 'r1', lv: 2, kind: 'basic', correct: false, sec: 20 },
      { key: 'f_yomi', seed: 'r2', lv: 2, kind: 'basic', correct: false, sec: 20 }
    ];
    var dp2 = SD.dailyPlan(today, ['bunsu']), rv2 = dp2.filter(function (x) { return x.review; });
    ok(rv2.length === 1 && rv2[0].key === 'f_yomi', 'えらんでいない たんげんの ふくしゅうが 出る');
    ok(dp2.length === 5 && shapeOk(dp2), 'えらんだ時の ふくしゅうありで きほん3＋おうよう2 でない');
    // えらんだ たんげんの ほぞん（5こまで・おやすみは のぞく）
    SD.store.setUnits(['kakezan', 'warizan', 'bunsu', 'shosu', 'hyou', 'omosa']);
    ok(SD.store.getUnits().length === 5, 'たんげんが 6こ ほぞんできて しまう');
    fake.units = ['soroban', 'bunsu'];
    ok(JSON.stringify(SD.store.getUnits()) === '["bunsu"]', 'おやすみの たんげんが えらべて しまう');
    ok(JSON.stringify(SD.dailyPlan(today)) === JSON.stringify(SD.dailyPlan(today, ['bunsu'])), 'ほぞんした たんげんが つかわれない');
    delete fake.units;
    // 21日より古い記録は 消える
    fake.history = {}; fake.history['2026-12-01'] = [{ key: 'w_kuku', seed: 'x', kind: 'basic', correct: false, sec: 10 }];
    SD.store._setMem(fake);
    var q = SD.makeQuestion('w_kuku', 'y', 2);
    SD.store.record(q, true, 12, 'test', today);
    ok(!fake.history['2026-12-01'] && fake.history[today].length === 1, '21日より古い記録が消えない');
    SD.store.toggleStar(q);
    ok(SD.store.isStarred(q), '⭐保存できない');
    SD.store.toggleStar(q);
    ok(!SD.store.isStarred(q), '⭐を外せない');
    // テストで本番の記録を こわさないよう もどす
    if (saved === null) global.localStorage.removeItem('sansuDrill.v1'); else global.localStorage.setItem('sansuDrill.v1', saved);
    SD.store._setMem(null);
    planLog.push('ふくしゅう：前日の まちがい・時間がかかった問題から ' + rv.length + '問を さいしょに出題（' + rv.map(function (r) { return r.key + '(' + r.why + ')'; }).join(', ') + '）');
  })();

  /* ---------- 4. 画面の文字・ダルマのセリフの 漢字 ---------- */
  var uiTexts = SD.daruma._all().concat(Object.keys(SD.UNIT_NAMES).map(function (k) { return SD.UNIT_NAMES[k]; }))
    .concat(SD.CHECK_UNITS.map(function (u) { return u.name; }));
  uiTexts.forEach(function (t) { var h = global.findHardKanji(t); ok(!h.length, 'セリフ・単元名の漢字: ' + h.join('') + ' 「' + t + '」'); });
  ok(SD.CHECK_UNITS.length === 14, 'たんげんチェックが14項目でない');
  ok(Object.keys(SD.DAILY_UNITS).length === 12, '日替わり単元が12でない（＋面積）');

  function render(htmlExtra) {
    var html = '<h2>結果：' + (fails === 0 ? '<span class="okc">すべて合格</span>' : '<span class="ngc">' + fails + ' 件の問題</span>') + '</h2>';
    html += '<p>ジェネレータ ' + rows.length + ' 種類 × レベル ' + LEVELS.join('/') + ' × ' + N + '問 = <b>' + totalGen + '問</b> を生成して確認。' +
      '検算で作り直した割合（平均）: ' + (totalRetry / totalGen).toFixed(3) + ' 回/問。チェック数 ' + checks + '。</p>';
    html += '<p>漢字表：1年 ' + global.KANJI_COUNT.g1 + '字・2年 ' + global.KANJI_COUNT.g2 + '字・3年 ' + global.KANJI_COUNT.g3 + '字</p>';
    html += '<ul>' + planLog.map(function (s) { return '<li>' + SD.esc(s) + '</li>'; }).join('') + '</ul>';
    html += (htmlExtra || '');
    html += '<table><tr><th>ジェネレータ</th><th>種類</th><th>単元</th><th>生成数</th><th>答えの種類</th><th>作り直し/問</th><th>結果</th></tr>';
    rows.forEach(function (r) {
      html += '<tr class="' + (r.bad.length ? 'ngr' : '') + '"><td>' + r.key + '</td><td>' + r.kind + '</td><td>' + r.unit + '</td><td>' + r.made + '</td><td>' + r.variety + '</td><td>' + r.retry + '</td><td>' +
        (r.bad.length ? 'NG ' + r.bad.length + '<br><small>' + r.bad.slice(0, 4).map(SD.esc).join('<br>') + '</small>' : 'OK') + '</td></tr>';
    });
    html += '</table>' + out.join('');
    document.getElementById('result').innerHTML = html;
    global.TEST_RESULT = { fails: fails, checks: checks, generated: totalGen, gens: rows.length };
  }

  // index.html の 画面の文字も チェック（http で 開いたとき）
  fetch('../index.html').then(function (r) { return r.text(); }).then(function (t) {
    var body = t.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<!--[\s\S]*?-->/g, '').replace(/<[^>]+>/g, ' ');
    var h = global.findHardKanji(body);
    ok(!h.length, 'index.html の漢字: ' + h.join(''));
    render('<p>index.html の画面の文字：' + (h.length ? 'NG ' + h.join('') : 'OK') + '</p>');
  }).catch(function () { render('<p>index.html の文字チェックは http で開いたときだけ実行</p>'); });
})(window);
