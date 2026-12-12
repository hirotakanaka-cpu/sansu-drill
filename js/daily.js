/* さんすうドリル — まいにちドリルの 出題えらび
   ・1日5問 ＝ きほん 3問（めんせきも ここ）＋ おうよう 2問。日付シードなので、同じ日・同じ えらび方なら 同じ問題
   ・たんげんを えらんでいれば（5こまで）、その たんげんから 出す
   ・えらんでいなければ、すべての たんげんから ランダムに 5問（前の日と おなじ たんげんは さける）
   ・たんげんの もんだいには、その たんげんを つかう おうよう・めんせきの もんだいも ふくむ
   ・前日（前回）に まちがえた／時間が かかった 問題を 最大3問 さいしょに */
(function (global) {
  'use strict';
  var SD = global.SD;
  var SLOW = { basic: 90, area: 90, applied: 150 };
  var COUNT = 5, N_BASIC = 3, N_APPLIED = COUNT - N_BASIC;
  function group(kind) { return kind === 'applied' ? 'applied' : 'basic'; } // めんせきは きほん あつかい
  var cache = {};

  function unitIds() { return SD.DRILL_UNITS.map(function (u) { return u.id; }); }

  /* えらんでいない日の たんげん（EPOCH から 1日ずつ すすめる。端末に よらず 同じ） */
  function schedule(target) {
    if (cache[target]) return cache[target];
    var units = unitIds();
    var start = SD.EPOCH <= target ? SD.EPOCH : SD.addDays(target, -30);
    var last = {}, prev = [], day = start, n = 0, res = null;
    units.forEach(function (u) { last[u] = -1; });
    while (true) {
      var rng = SD.makeRng('sched2|' + day);
      var cand = units.filter(function (u) { return prev.indexOf(u) < 0; }), out = [];
      while (out.length < COUNT) {
        var rest = cand.filter(function (x) { return out.indexOf(x) < 0; });
        rest.sort(function (a, b) { return last[a] - last[b]; });
        out.push(rng.pick(rest.slice(0, Math.min(3, rest.length))));
      }
      out.forEach(function (u) { last[u] = n; });
      if (day === target) { res = { units: out }; break; }
      prev = out; day = SD.addDays(day, 1); n++;
      if (n > 40000) break;
    }
    cache[target] = res;
    return res;
  }
  SD.schedule = schedule;

  /* たんげん id から 1問 えらぶ。want: 'basic'（きほん・ときどき めんせき）か 'applied'（おうよう） */
  function pickFrom(rng, unit, used, want) {
    var pool = SD.unitPool(unit), list;
    var r = rng.next();
    if (want === 'applied') list = pool.applied;
    else list = pool.area.length && r < 0.25 ? pool.area : pool.basic;
    function notUsed(arr) { return arr.filter(function (k) { return used.indexOf(k) < 0; }); }
    var fresh = notUsed(list);
    if (!fresh.length) fresh = notUsed(want === 'applied' ? pool.applied : [].concat(pool.basic, pool.area));
    if (!fresh.length && !list.length) list = want === 'applied' ? [].concat(pool.basic, pool.area) : pool.applied; // ねんのため
    return rng.pick(fresh.length ? fresh : list); // おうようが 1つしか ない 単元は 同じ タイプ（数は ちがう）
  }

  /* おうよう 2問を 出す 2つの たんげんを きめて、うしろ 2つに ならべる
     （2つで ちがう おうようタイプが 出せる 組を えらぶ。えらべなければ そのまま） */
  function arrange(order) {
    function pairOk(a, b) {
      var A = SD.unitPool(a).applied, B = SD.unitPool(b).applied;
      return A.some(function (x) { return B.some(function (y) { return x !== y; }); });
    }
    var n = order.length, best = null;
    if (pairOk(order[n - 2], order[n - 1])) best = [n - 2, n - 1];
    for (var i = n - 1; !best && i >= 0; i--) for (var j = i - 1; j >= 0; j--) {
      if (order[i] !== order[j] && pairOk(order[j], order[i])) { best = [j, i]; break; }
    }
    if (!best) return order;
    var ap = [order[best[0]], order[best[1]]], rest = order.filter(function (u, k) { return k !== best[0] && k !== best[1]; });
    ap.sort(function (a, b) { return SD.unitPool(a).applied.length - SD.unitPool(b).applied.length; }); // せまい ほうから えらぶ
    return rest.concat(ap);
  }

  function selKey(sel) { return sel.slice().sort().join(','); }

  /* その日の 新しい 問題（5問） */
  SD.freshPlan = function (date, sel) {
    sel = (sel || []).filter(function (id) { return SD.drillUnit(id); }).sort(); // えらんだ 順番に よらず 同じ
    var lv = SD.levelFor(date), key = selKey(sel), rng, order = [], tag;
    if (sel.length) {
      rng = SD.makeRng('plan|' + date + '|' + key);
      tag = '|s' + key + '|';
      while (order.length < COUNT) order = order.concat(rng.shuffle(sel.slice()));
      order = order.slice(0, COUNT);
    } else {
      rng = SD.makeRng('plan|' + date);
      tag = '|q';
      order = schedule(date).units.slice();
    }
    var used = [];
    order = arrange(order);
    return order.map(function (unit, i) {
      var k = pickFrom(rng, unit, used, i < N_BASIC ? 'basic' : 'applied');
      used.push(k);
      return { key: k, seed: date + tag + i, lv: lv, slot: SD.GEN[k].kind, unit: unit };
    });
  };

  /* えらんだ たんげんで 出せる もんだいの キー */
  function allowedKeys(sel) {
    var keys = {};
    sel.forEach(function (id) {
      var p = SD.unitPool(id);
      if (p) [].concat(p.basic, p.applied, p.area).forEach(function (k) { keys[k] = true; });
    });
    return keys;
  }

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
    list.sort(function (a, b) {
      if (a.correct !== b.correct) return a.correct ? 1 : -1;
      return b.sec - a.sec;
    });
    return list.filter(function (r) { return SD.GEN[r.key]; });
  };

  /* 今日の 出題リスト（sel をわたさなければ 端末に ほぞんした えらび方） */
  SD.dailyPlan = function (today, sel) {
    if (sel === undefined) sel = SD.store.getUnits();
    var fresh = SD.freshPlan(today, sel), reviews = SD.reviewCandidates(today), chosen = [];
    var ok = sel.length ? allowedKeys(sel) : null, room = { basic: N_BASIC, applied: N_APPLIED }, rv = { basic: [], applied: [] };
    reviews.forEach(function (r) {
      if (chosen.length >= 3) return;
      if (ok && !ok[r.key]) return; // えらんだ たんげんの ものだけ
      var g = group(SD.GEN[r.key].kind);
      if (rv[g].length >= room[g]) return; // きほん 3・おうよう 2 の わくを こえない
      // ふくしゅうは 同じ タイプの「にた もんだい」（数や お話は きょうの もの）
      var it = { key: r.key, seed: today + '|rv' + chosen.length + '|' + r.key, lv: r.lv, slot: SD.GEN[r.key].kind, review: true, why: r.correct ? 'slow' : 'wrong', from: r.seed };
      chosen.push(it); rv[g].push(it);
    });
    // きほん → おうよう の じゅん。それぞれ ふくしゅうを さきに、のこりを 新しい もんだいで うめる
    var out = [];
    ['basic', 'applied'].forEach(function (g) {
      var mine = fresh.filter(function (f) { return group(f.slot) === g; });
      out = out.concat(rv[g], mine.slice(0, room[g] - rv[g].length));
    });
    return out;
  };
  SD.unitsKey = selKey;
})(typeof window !== 'undefined' ? window : globalThis);
