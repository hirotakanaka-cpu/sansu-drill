/* さんすうドリル — まいにちドリルの 出題えらび
   ・日付シード：同じ日なら どの端末でも 同じ 新しい問題
   ・前日に 出た 単元／応用タイプは さけて、しばらく 出ていない ものを 優先
   ・前日（前回）に まちがえた／時間が かかった 問題を 最大3問 さいしょに */
(function (global) {
  'use strict';
  var SD = global.SD;
  var SLOW = { basic: 90, area: 90, applied: 150 };
  var cache = {};

  /* EPOCH から 1日ずつ すすめて、その日の 単元・応用タイプを きめる（端末に よらず 同じ） */
  function schedule(target) {
    if (cache[target]) return cache[target];
    var basicUnits = Object.keys(SD.DAILY_UNITS), applied = SD.APPLIED;
    var start = SD.EPOCH <= target ? SD.EPOCH : SD.addDays(target, -30);
    var lastB = {}, lastA = {}, prevB = [], prevA = [], day = start, n = 0, res = null;
    basicUnits.forEach(function (u) { lastB[u] = -1; });
    applied.forEach(function (a) { lastA[a] = -1; });
    function pickLRU(rng, items, last, avoid, count, pool) {
      var cand = items.filter(function (x) { return avoid.indexOf(x) < 0; });
      var out = [];
      while (out.length < count) {
        var rest = cand.filter(function (x) { return out.indexOf(x) < 0; });
        rest.sort(function (a, b) { return last[a] - last[b]; });
        out.push(rng.pick(rest.slice(0, Math.min(pool, rest.length))));
      }
      return out;
    }
    while (true) {
      var rng = SD.makeRng('sched|' + day);
      var b = pickLRU(rng, basicUnits, lastB, prevB, 1, 3);
      var a = pickLRU(rng, applied, lastA, prevA, 3, 5);
      b.forEach(function (u) { lastB[u] = n; });
      a.forEach(function (x) { lastA[x] = n; });
      if (day === target) { res = { basic: b[0], applied: a }; break; }
      prevB = b; prevA = a; day = SD.addDays(day, 1); n++;
      if (n > 40000) break;
    }
    cache[target] = res;
    return res;
  }
  SD.schedule = schedule;

  /* その日の 新しい 問題（5問：基本1＋めんせき1＋応用3） */
  SD.freshPlan = function (date) {
    var sc = schedule(date), rng = SD.makeRng('plan|' + date), lv = SD.levelFor(date);
    var gens = SD.DAILY_UNITS[sc.basic];
    var areaSet = SD.AREA_ROTATION[((SD.dayNumber(date) % 3) + 3) % 3];
    return [
      { key: rng.pick(gens), seed: date + '|b', lv: lv, slot: 'basic' },
      { key: rng.pick(areaSet), seed: date + '|area', lv: lv, slot: 'area' },
      { key: sc.applied[0], seed: date + '|a1', lv: lv, slot: 'applied' },
      { key: sc.applied[1], seed: date + '|a2', lv: lv, slot: 'applied' },
      { key: sc.applied[2], seed: date + '|a3', lv: lv, slot: 'applied' }
    ];
  };

  /* ふくしゅう候補：前回の日の まちがい・時間が かかった 問題 */
  SD.reviewCandidates = function (today) {
    var prev = SD.store.previousDay(today);
    if (!prev) return [];
    var seen = {}, list = [];
    prev.recs.forEach(function (r) {
      var id = r.key + '#' + r.seed;
      var slow = r.sec >= (SLOW[r.kind] || 90);
      if (!r.correct || slow) {
        if (seen[id]) { // 同じ問題が2回 → まちがいを 優先して 1つに まとめる
          seen[id].correct = seen[id].correct && r.correct;
          seen[id].sec = Math.max(seen[id].sec, r.sec);
          return;
        }
        seen[id] = { key: r.key, seed: r.seed, lv: r.lv, kind: r.kind, correct: r.correct, sec: r.sec };
        list.push(seen[id]);
      }
    });
    // その後 正解に なおして いる 問題（同じ日に ふくしゅう済み）も いちおう のこす
    list.sort(function (a, b) {
      if (a.correct !== b.correct) return a.correct ? 1 : -1;
      return b.sec - a.sec;
    });
    return list.filter(function (r) { return SD.GEN[r.key]; });
  };

  /* 今日の 出題リスト */
  SD.dailyPlan = function (today) {
    var fresh = SD.freshPlan(today), reviews = SD.reviewCandidates(today), chosen = [];
    var used = { basic: 0, area: 0, applied: 0 }, cap = { basic: 1, area: 1, applied: 3 };
    reviews.forEach(function (r) {
      if (chosen.length >= 3) return;
      var slot = r.kind === 'applied' ? 'applied' : r.kind === 'area' ? 'area' : 'basic';
      if (used[slot] >= cap[slot]) return;
      used[slot]++;
      chosen.push({ key: r.key, seed: r.seed, lv: r.lv, slot: slot, review: true, why: r.correct ? 'slow' : 'wrong' });
    });
    // のこりの わくを 新しい問題で うめる（同じ わくの 種類から）
    var rest = [], count = { basic: 0, area: 0, applied: 0 };
    fresh.forEach(function (f) {
      count[f.slot]++;
      if (count[f.slot] > used[f.slot]) rest.push(f);
    });
    return chosen.concat(rest);
  };
})(typeof window !== 'undefined' ? window : globalThis);
