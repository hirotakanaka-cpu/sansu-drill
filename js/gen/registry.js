/* さんすうドリル — ジェネレータの登録・検算・単元の一覧 */
(function (global) {
  'use strict';
  var SD = global.SD;
  SD.GEN = {};

  /* key: ジェネレータ名
     meta: { unit: 単元キー, kind: 'basic'|'area'|'applied', combo: ['単元A','単元B'] }
     fn(rng, lv, opt) → 問題 */
  SD.reg = function (key, meta, fn) {
    meta.key = key; meta.fn = fn;
    SD.GEN[key] = meta;
  };

  /* 数の答えの問題をつくる（選択肢 or 数字入力） */
  SD.numQ = function (rng, q, ans, wrongs, opt) {
    opt = opt || {};
    q.suffix = opt.suffix || '';
    if (opt.input) {
      q.input = true;
      q.answer = String(ans);
      q.choices = null;
    } else {
      q.input = false;
      if (opt.tenths) { // 小数（10分の1単位の整数で渡す）
        var ws = wrongs.filter(function (w) { return typeof w === 'number' && w >= 0; }).map(function (w) { return SD.tenths(w) + q.suffix; });
        q.answer = SD.tenths(ans) + q.suffix;
        q.choices = SD.makeChoices(rng, q.answer, ws, {
          fill: function (r) { var v = ans + r.pick([-2, -1, 1, 2, 10, -10]); return v > 0 ? SD.tenths(v) + q.suffix : null; }
        });
        q.answerRaw = SD.tenths(ans);
      } else {
        q.answer = ans + q.suffix;
        q.choices = SD.numChoices(rng, ans, wrongs, q.suffix, opt);
      }
    }
    if (opt.tenths && opt.input) q.answer = SD.tenths(ans);
    return q;
  };

  /* 文字の答えの問題（選択肢） */
  SD.choiceQ = function (rng, q, ans, wrongs, opt) {
    opt = opt || {};
    q.input = false;
    q.answer = String(ans);
    q.choices = SD.makeChoices(rng, q.answer, wrongs, opt);
    return q;
  };

  /* ---------- 検算（仕様チェック） ---------- */
  function allText(q) {
    var parts = [q.text, q.answer, q.suffix || ''].concat(q.explain || []).concat(q.choices || []);
    return parts.join('\n');
  }
  SD.allText = allText;

  SD.validate = function (q) {
    var errs = [];
    if (!q || !q.text) errs.push('もんだい文がない');
    if (q.answer === undefined || q.answer === null || q.answer === '') errs.push('こたえがない');
    if (!q.explain || !q.explain.length) errs.push('かいせつがない');
    if (q.choices) {
      var cnt = q.choices.filter(function (c) { return c === q.answer; }).length;
      if (cnt !== 1) errs.push('正解が選択肢に ' + cnt + ' こ');
      var uniq = {};
      q.choices.forEach(function (c) { if (uniq[c]) errs.push('同じ選択肢: ' + c); uniq[c] = 1; });
      if (q.choices.length < 2) errs.push('選択肢が少ない');
      // 分数の選択肢で、正解と同じ大きさのものがないか
      var av = SD.fracValueLoose(q.answerRaw || q.answer);
      if (av !== null) {
        q.choices.forEach(function (c) {
          if (c !== q.answer) {
            var cv = SD.fracValueLoose(c);
            if (cv !== null && Math.abs(cv - av) < 1e-9) errs.push('正解と同じ大きさの選択肢: ' + c);
          }
        });
      }
      if (q.choiceHtml) q.choices.forEach(function (c) { if (!q.choiceHtml[c]) errs.push('選択肢の図がない: ' + c); });
    } else if (q.input) {
      if (!/^\d+(\.\d)?$/.test(q.answer)) errs.push('入力式の答えが数でない: ' + q.answer);
    } else errs.push('選択肢も入力もない');
    var t = allText(q);
    if (/3\.14/.test(t)) errs.push('3.14 がある');
    var re = /(\d+)\/(\d+)/g, m;
    while ((m = re.exec(t))) {
      if (+m[2] > 12) errs.push('分母が12より大きい: ' + m[0]);
      if (+m[2] === 0) errs.push('分母が0: ' + m[0]);
    }
    if (/NaN|undefined|Infinity|null/.test(t)) errs.push('おかしな文字: ' + t.match(/NaN|undefined|Infinity|null/)[0]);
    if (/-\d/.test(q.answer)) errs.push('答えがマイナス');
    if (q.verify && !q.verify()) errs.push('検算が合わない');
    return errs;
  };
  // "3/8m" や "1" も数として読む（大きさくらべ用）
  SD.fracValueLoose = function (s) {
    var m = /^(\d+)\/(\d+)([a-zA-Z]*)$/.exec(String(s));
    if (m) return +m[1] / +m[2];
    var n = /^(\d+)([a-zA-Z]*)$/.exec(String(s));
    if (n) return +n[1];
    return null;
  };

  /* 問題をつくる：同じ key と seed なら いつでも 同じ問題 */
  SD.makeQuestion = function (key, seed, lv, opt) {
    var g = SD.GEN[key];
    if (!g) throw new Error('ジェネレータがない: ' + key);
    lv = lv || 2;
    for (var attempt = 0; attempt < 30; attempt++) {
      var rng = SD.makeRng(key + '|' + seed + '|' + attempt);
      var q;
      try { q = g.fn(rng, lv, opt || {}); } catch (e) { q = null; }
      if (!q) continue;
      var errs = SD.validate(q);
      if (errs.length === 0) {
        q.key = key; q.seed = seed; q.lv = lv; q.unit = g.unit; q.kind = g.kind; q.attempt = attempt;
        q.combo = g.combo || null;
        q.unitName = SD.UNIT_NAMES[g.unit] || '';
        return q;
      }
    }
    throw new Error('問題がつくれない: ' + key + ' / ' + seed);
  };

  /* ---------- 単元 ---------- */
  SD.UNIT_NAMES = {
    kakezan: 'かけざん', warizan: 'わりざん', bunsu: 'ぶんすう', shosu: 'しょうすう', zukei: 'ずけい（円）',
    ookina: 'おおきな かず', jikan: 'じかんと たんい', sankaku: '三角形と かど', enkyu: '円と 球',
    omosa: 'おもさ', hyou: '表と グラフ', shiki: '□の しきと けいさんの じゅんじょ', menseki: 'めんせき',
    hissan: 'たしざん・ひきざんの 筆算', nagasa: '長さ（km）', jikoku: 'じこくと じかん', soroban: 'そろばん',
    applied: 'おうよう'
  };
  // まいにちドリルの基本問題で使う単元（めんせき は毎日べつに1問）
  SD.DAILY_UNITS = {
    kakezan: ['k_hissan', 'k_bunsho'],
    warizan: ['w_kuku', 'w_amari', 'w_bunsho'],
    bunsu: ['f_yomi', 'f_numline', 'f_tasu', 'f_daisho', 'f_taio', 'f_yakubun'],
    shosu: ['s_kazoe', 's_tashihiki', 's_daisho', 's_taio'],
    zukei: ['z_namae', 'z_hankei', 'z_seishitsu'],
    ookina: ['o_kurai', 'o_okane', 'o_daisho', 'o_zogen'],
    jikan: ['t_tokei', 't_nagasa', 't_kasa', 't_km'],
    sankaku: ['tri_shurui', 'tri_hen', 'tri_kaku', 'tri_compass'],
    enkyu: ['e_hankei', 'e_namae'],
    omosa: ['m_kansan', 'm_daisho', 'm_tasu'],
    hyou: ['g_yomi', 'g_max', 'g_sa', 'g_table'],
    shiki: ['sh_box', 'sh_kshiki', 'sh_junjo']
  };
  SD.AREA_ROTATION = [['a_rect', 'a_square'], ['a_tri'], ['a_circle']];
  // たんげんチェック（14こ）
  SD.CHECK_UNITS = [
    { id: 'ookina', name: 'おおきな かず', gens: ['o_kurai', 'o_okane', 'o_daisho', 'o_zogen'] },
    { id: 'hissan', name: 'たしざん・ひきざんの ひっさん', gens: ['h_tashi', 'h_hiki'], rest: true },
    { id: 'kakezan', name: 'かけざんの ひっさん', gens: ['k_hissan', 'k_hissan', 'k_bunsho'] },
    { id: 'warizan', name: 'わりざん', gens: ['w_kuku', 'w_amari', 'w_bunsho'] },
    { id: 'shosu', name: 'しょうすう', gens: ['s_kazoe', 's_tashihiki', 's_daisho', 's_taio'] },
    { id: 'bunsu', name: 'ぶんすう', gens: ['f_yomi', 'f_numline', 'f_tasu', 'f_daisho', 'f_taio', 'f_yakubun'] },
    { id: 'shiki', name: '□を つかった しき', gens: ['sh_box', 'sh_kshiki', 'sh_junjo'] },
    { id: 'enkyu', name: '円と 球', gens: ['z_namae', 'z_hankei', 'z_seishitsu', 'e_hankei', 'e_namae'] },
    { id: 'sankaku', name: '三角形と かど', gens: ['tri_shurui', 'tri_hen', 'tri_kaku', 'tri_compass'] },
    { id: 'nagasa', name: '長さ（km）', gens: ['t_km', 't_nagasa', 't_michinori'] },
    { id: 'omosa', name: '重さ', gens: ['m_kansan', 'm_daisho', 'm_tasu'] },
    { id: 'jikoku', name: 'じこくと じかん', gens: ['t_tokei', 't_after', 't_between', 't_byou'] },
    { id: 'hyou', name: '表と グラフ', gens: ['g_yomi', 'g_max', 'g_sa', 'g_table'] },
    { id: 'soroban', name: 'そろばん', gens: ['sb_yomi', 'sb_choose', 'sb_keisan'], rest: true }
  ];
  // rest: true の たんげんは まいにちドリルでは おやすみ（たんげんチェックでは とける）
  SD.APPLIED = ['ap_otsuri', 'ap_kake_tasu', 'ap_kake_waru', 'ap_ueki', 'ap_calendar', 'ap_warikireru',
    'ap_tenbin', 'ap_en_menseki', 'ap_hyou_keisan', 'ap_jikan_kake', 'ap_shiki_okane', 'ap_nagasa_bunsu',
    'ap_jikokuhyo', 'ap_wasa', 'ap_kumiawase', 'ap_hyou_shosu', 'ap_kasa_bunsu', 'ap_kyu_sankaku'];
  // おうようもんだいが つかう たんげん（CHECK_UNITS の id）
  SD.APPLIED_UNITS = {
    ap_otsuri: ['kakezan', 'ookina'], ap_kake_tasu: ['kakezan'], ap_kake_waru: ['kakezan', 'warizan'],
    ap_ueki: ['warizan', 'nagasa'], ap_calendar: ['warizan'], ap_warikireru: ['warizan'],
    ap_tenbin: ['omosa', 'warizan'], ap_en_menseki: ['enkyu'], ap_hyou_keisan: ['hyou', 'kakezan'],
    ap_jikan_kake: ['jikoku', 'kakezan'], ap_shiki_okane: ['shiki', 'ookina'], ap_nagasa_bunsu: ['nagasa', 'bunsu'],
    ap_jikokuhyo: ['hyou', 'jikoku'], ap_wasa: ['warizan'], ap_kumiawase: ['hyou'],
    ap_hyou_shosu: ['hyou', 'shosu'], ap_kasa_bunsu: ['bunsu'], ap_kyu_sankaku: ['enkyu', 'sankaku']
  };
  // めんせきの もんだいが つかう たんげん
  SD.AREA_UNITS = { a_rect: 'kakezan', a_square: 'kakezan', a_tri: 'sankaku', a_circle: 'enkyu' };
  // まいにちドリルで えらべる たんげん（12こ）
  SD.DRILL_UNITS = SD.CHECK_UNITS.filter(function (u) { return !u.rest; });
  SD.drillUnit = function (id) {
    for (var i = 0; i < SD.DRILL_UNITS.length; i++) if (SD.DRILL_UNITS[i].id === id) return SD.DRILL_UNITS[i];
    return null;
  };
  // その たんげんから 出せる もんだい（きほん・おうよう・めんせき）
  SD.unitPool = function (id) {
    var u = SD.drillUnit(id);
    if (!u) return null;
    var basic = u.gens.filter(function (k, i, a) { return a.indexOf(k) === i; });
    var applied = SD.APPLIED.filter(function (k) { return (SD.APPLIED_UNITS[k] || []).indexOf(id) >= 0; });
    var area = Object.keys(SD.AREA_UNITS).filter(function (k) { return SD.AREA_UNITS[k] === id; });
    return { basic: basic, applied: applied, area: area };
  };
})(typeof window !== 'undefined' ? window : globalThis);
