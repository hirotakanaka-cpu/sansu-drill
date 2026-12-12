/* さんすうドリル — 学習記録（localStorage、21日分） */
(function (global) {
  'use strict';
  var SD = global.SD;
  var KEY = 'sansuDrill.v1';
  var KEEP_DAYS = 21;
  var mem = null;

  function blank() { return { history: {}, stars: [], daily: null, doneDays: {} }; }
  function load() {
    if (mem) return mem;
    try {
      mem = JSON.parse(global.localStorage.getItem(KEY)) || blank();
    } catch (e) { mem = blank(); }
    ['history', 'doneDays'].forEach(function (k) { if (!mem[k]) mem[k] = {}; });
    if (!mem.stars) mem.stars = [];
    return mem;
  }
  function save() {
    try { global.localStorage.setItem(KEY, JSON.stringify(mem)); } catch (e) { /* 容量オーバーなどは むし */ }
  }
  function prune(today) {
    var d = load(), oldest = SD.addDays(today, -(KEEP_DAYS - 1));
    Object.keys(d.history).forEach(function (k) { if (k < oldest) delete d.history[k]; });
    Object.keys(d.doneDays).forEach(function (k) { if (k < oldest) delete d.doneDays[k]; });
  }
  function shortText(q) { return SD.plain(q.text).replace(/\s+/g, ' ').slice(0, 60); }

  var ST = SD.store = {};
  ST.data = load;
  ST.reset = function () { mem = blank(); save(); };
  ST.record = function (q, correct, sec, mode, today) {
    var d = load();
    today = today || SD.dateKey();
    (d.history[today] = d.history[today] || []).push({
      key: q.key, seed: q.seed, lv: q.lv, unit: q.unit, kind: q.kind, text: shortText(q),
      correct: !!correct, sec: sec, mode: mode, t: Date.now()
    });
    prune(today);
    save();
  };
  // いちばん新しい「前の日」の記録（前日に やっていなければ その前）
  ST.previousDay = function (today) {
    var d = load(), days = Object.keys(d.history).filter(function (k) { return k < today; }).sort();
    return days.length ? { date: days[days.length - 1], recs: d.history[days[days.length - 1]] } : null;
  };
  /* ⭐ ふくしゅうリスト */
  ST.isStarred = function (q) { return load().stars.some(function (s) { return s.key === q.key && s.seed === q.seed; }); };
  ST.toggleStar = function (q) {
    var d = load(), i = -1;
    d.stars.forEach(function (s, idx) { if (s.key === q.key && s.seed === q.seed) i = idx; });
    if (i >= 0) d.stars.splice(i, 1);
    else d.stars.unshift({ key: q.key, seed: q.seed, lv: q.lv, unit: q.unit, kind: q.kind, unitName: q.unitName, combo: q.combo, text: shortText(q), savedAt: Date.now() });
    save();
    return i < 0;
  };
  ST.removeStar = function (key, seed) {
    var d = load();
    d.stars = d.stars.filter(function (s) { return !(s.key === key && s.seed === seed); });
    save();
  };
  /* まいにちドリルの とちゅう経過 */
  ST.getDaily = function (today) { var d = load(); return d.daily && d.daily.date === today ? d.daily : null; };
  ST.setDaily = function (obj) { load().daily = obj; save(); };
  ST.markDone = function (today, score, total) { load().doneDays[today] = { score: score, total: total }; save(); };
  ST.doneInfo = function (today) { return load().doneDays[today] || null; };
  // まいにちドリルで えらんだ たんげん（この端末だけ・5こまで）
  ST.MAX_UNITS = 5;
  ST.getUnits = function () {
    var s = load().units;
    return Array.isArray(s) ? s.filter(function (id) { return SD.drillUnit(id); }).slice(0, ST.MAX_UNITS) : [];
  };
  ST.setUnits = function (list) { load().units = list.slice(0, ST.MAX_UNITS); save(); };
  ST.KEEP_DAYS = KEEP_DAYS;
  ST._setMem = function (m) { mem = m; }; // テスト用
})(typeof window !== 'undefined' ? window : globalThis);
