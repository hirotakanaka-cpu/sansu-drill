/* さんすうドリル — きょうの 天気（Open-Meteo：無料・キー なし）
   ・場所は ボタンを おした ときだけ 端末の いち情報を つかい、約10km に まるめて この端末に ほぞん（コードには 入れない）
   ・天気は 1日1回 とって、この端末に ほぞん。とれない ときは 天気の 行を 出さない */
(function (global) {
  'use strict';
  var SD = global.SD;
  var LOC_KEY = 'sansuDrill.loc', WX_KEY = 'sansuDrill.wx';
  function ls() { try { return global.localStorage; } catch (e) { return null; } }
  function getJSON(k) { try { return JSON.parse(ls().getItem(k)); } catch (e) { return null; } }
  function setJSON(k, v) { try { ls().setItem(k, JSON.stringify(v)); } catch (e) { /* むし */ } }

  var W = SD.weather = {};
  W.supported = function () { return !!(global.navigator && global.navigator.geolocation && global.fetch); };
  W.location = function () {
    var c = SD.CONFIG && SD.CONFIG.WEATHER_LOCATION;
    if (c && typeof c.lat === 'number') return c;
    var l = getJSON(LOC_KEY);
    return l && typeof l.lat === 'number' ? l : null;
  };
  W.isOff = function () { var l = getJSON(LOC_KEY); return !!(l && l.off); };
  W.cached = function (date) { var w = getJSON(WX_KEY); return w && w.date === date ? w : null; };

  W.requestLocation = function (done) {
    if (!W.supported()) return done(false);
    global.navigator.geolocation.getCurrentPosition(function (pos) {
      var r = function (x) { return Math.round(x * 10) / 10; }; // 約10km に まるめる
      setJSON(LOC_KEY, { lat: r(pos.coords.latitude), lon: r(pos.coords.longitude) });
      done(true);
    }, function (err) {
      if (err && err.code === 1) setJSON(LOC_KEY, { off: true }); // ことわられたら もう 出さない
      done(false);
    }, { enableHighAccuracy: false, timeout: 15000, maximumAge: 86400000 });
  };

  W.fetchToday = function (date, done) {
    var hit = W.cached(date);
    if (hit) return done(hit);
    var loc = W.location();
    if (!loc || !global.fetch) return done(null);
    var url = 'https://api.open-meteo.com/v1/forecast?latitude=' + loc.lat + '&longitude=' + loc.lon +
      '&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=1';
    var finished = false, timer = setTimeout(function () { if (!finished) { finished = true; done(null); } }, 8000);
    global.fetch(url).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
      if (finished) return;
      finished = true; clearTimeout(timer);
      if (!j || !j.daily) return done(null);
      var w = {
        date: date, code: j.daily.weather_code[0], hi: Math.round(j.daily.temperature_2m_max[0]),
        lo: Math.round(j.daily.temperature_2m_min[0]), pop: j.daily.precipitation_probability_max ? j.daily.precipitation_probability_max[0] : null
      };
      setJSON(WX_KEY, w);
      done(w);
    }).catch(function () { if (!finished) { finished = true; clearTimeout(timer); done(null); } });
  };

  function kind(code) {
    if (code === 0) return 'はれ';
    if (code === 1 || code === 2) return 'はれ ときどき くもり';
    if (code === 3) return 'くもり';
    if (code === 45 || code === 48) return 'きり';
    if (code >= 51 && code <= 57) return 'こさめ';
    if (code >= 61 && code <= 67) return '雨';
    if (code >= 71 && code <= 77) return '雪';
    if (code >= 80 && code <= 82) return 'にわか雨';
    if (code === 85 || code === 86) return 'にわか雪';
    if (code >= 95) return 'かみなり雨';
    return 'くもり';
  }
  function deg(t) { return t < 0 ? 'マイナス' + (-t) + '度' : t + '度'; }
  function feel(hi) {
    if (hi <= 5) return 'とても さむい 日。手ぶくろと マフラーを わすれずに。';
    if (hi <= 12) return 'ひんやり さむい 日。上ぎを しっかり きてね。';
    if (hi <= 19) return 'すずしくて すごしやすい 日 だね。';
    if (hi <= 25) return 'ぽかぽか あたたかい 日 だね。';
    if (hi <= 30) return 'あつい 日。水を こまめに のもうね。';
    return 'とても あつい 日！ ぼうしと 水を わすれずに。';
  }
  /* 天気の ひとこと（気温の ちがいで ひき算も） */
  W.describe = function (w, rng) {
    var k = kind(w.code), s = 'きょうの 天気は「' + k + '」。気温は いちばん 高くて ' + deg(w.hi) + '、ひくくて ' + deg(w.lo) + '。' + feel(w.hi);
    if (/雨|雪|かみなり/.test(k) || (w.pop !== null && w.pop >= 50)) s += ' かさを もって いこう。';
    else if (/雪/.test(k)) s += ' すべらないように 気を つけてね。';
    var diff = w.hi - w.lo;
    if (diff > 0 && (!rng || rng.chance(0.7))) s += ' 高い 気温と ひくい 気温の ちがいは ' + w.hi + ' − ' + (w.lo < 0 ? '(' + w.lo + ')' : w.lo) + ' = ' + diff + '度 だよ。';
    return s;
  };
  W._allTexts = function () { // テスト用（漢字チェック）
    var out = [];
    [0, 2, 3, 45, 53, 63, 73, 81, 85, 95].forEach(function (c) {
      [-2, 4, 10, 18, 24, 29, 34].forEach(function (t) { out.push(W.describe({ code: c, hi: t, lo: t - 6, pop: 60 }, null)); });
    });
    return out;
  };
})(typeof window !== 'undefined' ? window : globalThis);
