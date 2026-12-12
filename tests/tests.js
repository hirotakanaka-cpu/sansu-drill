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
  (function () {
    var start = '2026-12-01', prev = null, unitCount = {}, appCount = {};
    for (var d = 0; d < 400; d++) {
      var day = SD.addDays(start, d), p = SD.freshPlan(day), sc = SD.schedule(day);
      ok(p.length === 5, day + ' 5問でない');
      ok(p.filter(function (x) { return x.slot === 'basic'; }).length === 1 && p.filter(function (x) { return x.slot === 'area'; }).length === 1 && p.filter(function (x) { return x.slot === 'applied'; }).length === 3, day + ' 基本2(うち面積1)+応用3 でない');
      ok(SD.GEN[p[1].key].kind === 'area', day + ' 面積の問題がない');
      var rot = ['a_rect', 'a_tri', 'a_circle'][((SD.dayNumber(day) % 3) + 3) % 3];
      ok(rot === 'a_rect' ? /a_rect|a_square/.test(p[1].key) : p[1].key === rot, day + ' 面積のローテーションがちがう');
      ok(new Set(sc.applied).size === 3, day + ' 応用タイプがかぶる');
      p.forEach(function (x) { if (x.slot === 'applied') ok(SD.GEN[x.key].kind === 'applied', day + ' 応用わくに応用でない問題'); });
      if (prev) {
        ok(prev.basic !== sc.basic, day + ' 前日と同じ単元 ' + sc.basic);
        sc.applied.forEach(function (a) { ok(prev.applied.indexOf(a) < 0, day + ' 前日と同じ応用タイプ ' + a); });
      }
      var again = SD.freshPlan(day);
      ok(JSON.stringify(again) === JSON.stringify(p), day + ' 同じ日なのに問題がかわる');
      unitCount[sc.basic] = (unitCount[sc.basic] || 0) + 1;
      sc.applied.forEach(function (a) { appCount[a] = (appCount[a] || 0) + 1; });
      prev = sc;
    }
    var uc = Object.keys(unitCount).map(function (k) { return unitCount[k]; }), ac = Object.keys(appCount).map(function (k) { return appCount[k]; });
    ok(Object.keys(unitCount).length === 12, '400日で 12単元 すべて 出ていない');
    ok(Object.keys(appCount).length === SD.APPLIED.length, '400日で 応用タイプ すべて 出ていない');
    planLog.push('400日間：単元ごとの回数 ' + Math.min.apply(null, uc) + '〜' + Math.max.apply(null, uc) + '回、応用タイプごとの回数 ' + Math.min.apply(null, ac) + '〜' + Math.max.apply(null, ac) + '回');
    // 難易度は ゆるやか
    var lvs = [];
    for (var w = 0; w < 400; w += 7) lvs.push(SD.levelFor(SD.addDays(start, w)));
    var jump = false;
    for (var i = 1; i < lvs.length; i++) if (lvs[i] - lvs[i - 1] > 1) jump = true;
    ok(!jump && lvs[0] === 2, '難易度が急に上がる');
    planLog.push('難易度レベル：開始 ' + lvs[0] + ' → 400日後 ' + lvs[lvs.length - 1] + '（6週間ごとに +1）');
  })();

  /* ---------- 3. 前日の ふくしゅう ---------- */
  (function () {
    var today = '2027-01-10', yest = SD.addDays(today, -1);
    var fake = { history: {}, stars: [], daily: null, doneDays: {} };
    var plan = SD.freshPlan(yest);
    fake.history[yest] = [
      { key: plan[0].key, seed: plan[0].seed, lv: 2, kind: 'basic', correct: false, sec: 30 },
      { key: plan[1].key, seed: plan[1].seed, lv: 2, kind: 'area', correct: true, sec: 120 },
      { key: plan[2].key, seed: plan[2].seed, lv: 2, kind: 'applied', correct: true, sec: 60 },
      { key: plan[3].key, seed: plan[3].seed, lv: 2, kind: 'applied', correct: true, sec: 200 },
      { key: plan[4].key, seed: plan[4].seed, lv: 2, kind: 'applied', correct: false, sec: 40 }
    ];
    SD.store._setMem(fake);
    var dp = SD.dailyPlan(today);
    var rv = dp.filter(function (x) { return x.review; });
    ok(dp.length === 5, 'ふくしゅうありでも 5問');
    ok(rv.length === 3, 'ふくしゅうは最大3問（期待3, 実際' + rv.length + '）');
    ok(dp[0].review && dp[1].review && dp[2].review, 'ふくしゅうが さいしょに 来ていない');
    ok(rv[0].why === 'wrong', 'まちがいを 時間かかった問題より 先に');
    ok(!rv.some(function (r) { return r.key === plan[2].key && r.seed === plan[2].seed; }), '正解で はやかった問題は ふくしゅうに 入らない');
    ok(dp.filter(function (x) { return x.slot === 'applied'; }).length === 3 && dp.filter(function (x) { return x.slot === 'area'; }).length === 1, 'ふくしゅう後も 基本2＋応用3 の わく');
    // 21日より古い記録は 消える
    fake.history = {}; fake.history['2026-12-01'] = [{ key: 'w_kuku', seed: 'x', kind: 'basic', correct: false, sec: 10 }];
    SD.store._setMem(fake);
    var q = SD.makeQuestion('w_kuku', 'y', 2);
    var saved = global.localStorage.getItem('sansuDrill.v1');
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
