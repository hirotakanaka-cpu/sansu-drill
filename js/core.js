/* さんすうドリル — 共通の道具（乱数・日付・選択肢づくり・表記） */
(function (global) {
  'use strict';
  var SD = global.SD = global.SD || {};

  /* ---------- 乱数（シード付き） ---------- */
  function hashStr(str) {
    var h = 2166136261 >>> 0;
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    return h >>> 0;
  }
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function makeRng(seed) {
    var f = mulberry32(typeof seed === 'number' ? seed : hashStr(String(seed)));
    var r = {
      next: f,
      int: function (lo, hi) { return lo + Math.floor(f() * (hi - lo + 1)); },
      pick: function (arr) { return arr[Math.floor(f() * arr.length)]; },
      chance: function (p) { return f() < p; },
      shuffle: function (arr) {
        var a = arr.slice();
        for (var i = a.length - 1; i > 0; i--) {
          var j = Math.floor(f() * (i + 1));
          var t = a[i]; a[i] = a[j]; a[j] = t;
        }
        return a;
      }
    };
    return r;
  }
  SD.hashStr = hashStr;
  SD.makeRng = makeRng;

  /* ---------- 日付 ---------- */
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function dateKey(d) {
    d = d || new Date();
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }
  function parseKey(k) {
    var p = k.split('-');
    return new Date(+p[0], +p[1] - 1, +p[2]);
  }
  function dayNumber(k) { // 日付 → 通し日数（タイムゾーンに左右されない）
    var p = k.split('-');
    return Math.round(Date.UTC(+p[0], +p[1] - 1, +p[2]) / 86400000);
  }
  function addDays(k, n) {
    var d = parseKey(k); d.setDate(d.getDate() + n); return dateKey(d);
  }
  SD.dateKey = dateKey;
  SD.parseKey = parseKey;
  SD.dayNumber = dayNumber;
  SD.addDays = addDays;

  /* 難易度：とてもゆるやかに上がる（6週間ごとに +1、最大 5）。
     開始時点で 2（分数は分母12まで、面積は大きめの数もOK）。 */
  SD.EPOCH = '2026-12-01';
  SD.levelFor = function (k) {
    var d = dayNumber(k) - dayNumber(SD.EPOCH);
    if (d < 0) d = 0;
    return Math.min(5, 2 + Math.floor(d / 42));
  };

  /* ---------- 数・文字の整形 ---------- */
  function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { var t = a % b; a = b; b = t; } return a; }
  SD.gcd = gcd;
  // 10分の1単位の整数 → 文字（23 → "2.3", 30 → "3"）
  SD.tenths = function (n) {
    var neg = n < 0; n = Math.abs(n);
    var s = (n % 10 === 0) ? String(n / 10) : (Math.floor(n / 10) + '.' + (n % 10));
    return (neg ? '-' : '') + s;
  };
  SD.frac = function (a, b) { return a + '/' + b; };
  SD.fracValue = function (s) {
    var m = /^(\d+)\/(\d+)$/.exec(s);
    if (m) return +m[1] / +m[2];
    return null;
  };
  SD.WEEK = ['日', '月', '火', '水', '木', '金', '土'];
  SD.timeStr = function (h, m) { return h + '時' + m + '分'; };

  /* ---------- 表記：{漢字|かな} を ふりがなに ---------- */
  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }
  SD.esc = esc;
  /* 子どもの名前：端末で入れた名前（localStorage）→ なければ SD.CONFIG.DEFAULT_NAME */
  var NAME_KEY = 'sansuDrill.name';
  SD.getName = function () {
    var n = '';
    try { n = (global.localStorage && global.localStorage.getItem(NAME_KEY)) || ''; } catch (e) { n = ''; }
    return n || (SD.CONFIG && SD.CONFIG.DEFAULT_NAME) || '';
  };
  SD.setName = function (n) {
    try { if (n) global.localStorage.setItem(NAME_KEY, n); else global.localStorage.removeItem(NAME_KEY); } catch (e) { /* むし */ }
  };
  function withName(s) { return String(s).replace(/\{NAME\}/g, SD.getName() || 'きみ'); }
  SD.withName = withName;
  SD.ruby = function (s) {
    return esc(withName(s)).replace(/\{([^|{}]+)\|([^{}]+)\}/g, '<ruby>$1<rt>$2</rt></ruby>');
  };
  SD.plain = function (s) { // ふりがな記法をかなにする（ふつうの文字だけ欲しいとき）
    return withName(s).replace(/\{([^|{}]+)\|([^{}]+)\}/g, '$2');
  };
  // 選択肢・答えの表示（分数はたて書き）
  SD.fmtAnswer = function (s) {
    var str = String(s);
    var m = /^(\d+)\/(\d+)(.*)$/.exec(str);
    if (m) {
      return '<span class="fr"><span class="fr-n">' + m[1] + '</span><span class="fr-d">' + m[2] + '</span></span>' + SD.ruby(m[3]);
    }
    return SD.ruby(str).replace(/(\d+)\/(\d+)/g, function (_, a, b) {
      return '<span class="fr"><span class="fr-n">' + a + '</span><span class="fr-d">' + b + '</span></span>';
    });
  };

  /* ---------- 選択肢づくり ----------
     answer: 正解（文字列）
     wrongs: よくあるまちがいから作った誤答の候補（文字列）
     fill:   たりないときの予備の候補を返す関数（なくてもよい）
     equal:  正解と「同じ値」とみなす判定（分数の 1/2 と 2/4 など）  */
  SD.makeChoices = function (rng, answer, wrongs, opts) {
    opts = opts || {};
    var n = opts.n || 4;
    var ans = String(answer);
    var sameAsAnswer = opts.equal || function (x) { return x === ans; };
    var out = [];
    function add(x) {
      if (x === null || x === undefined) return;
      x = String(x);
      if (x === ans || sameAsAnswer(x)) return;
      if (opts.valid && !opts.valid(x)) return;
      if (out.indexOf(x) >= 0) return;
      out.push(x);
    }
    for (var i = 0; i < wrongs.length && out.length < n - 1; i++) add(wrongs[i]);
    var guard = 0;
    while (out.length < n - 1 && opts.fill && guard++ < 60) add(opts.fill(rng));
    out.push(ans);
    return opts.keepOrder ? out : rng.shuffle(out);
  };
  // 数の答え用：まちがい候補＋近い数で埋める
  SD.numChoices = function (rng, answer, wrongs, suffix, opts) {
    opts = opts || {};
    suffix = suffix || '';
    var a = Number(answer);
    var min = opts.min === undefined ? 0 : opts.min;
    var step = opts.step || (a >= 100 ? 10 : 1);
    var ws = [];
    wrongs.forEach(function (w) {
      if (typeof w === 'number' && isFinite(w) && w >= min && Math.round(w) === w) ws.push(w + suffix);
    });
    return SD.makeChoices(rng, a + suffix, ws, {
      n: opts.n || 4,
      fill: function (r) {
        var d = r.int(1, 3) * step * (r.chance(0.5) ? 1 : -1);
        var v = a + d;
        return v >= min ? v + suffix : null;
      }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
