/* さんすうドリル — 文章題の お話の 材料（人・もの・お店・まいにちの こと・場所）
   日付シードの rng で えらぶので、日が かわると お話も かわる。漢字は 3年生まで。 */
(function (global) {
  'use strict';
  var SD = global.SD;
  var WHO = ['{NAME}', '{NAME}', '{NAME}', 'お兄さん', 'お姉さん', '妹', '弟', 'お父さん', 'お母さん', 'おじいさん', 'おばあさん',
    'ともだちの はるとさん', 'ともだちの さくらさん', 'となりの けんたさん', 'いとこの みおさん', '先生'];
  // n: もの, c: 数え方, box: 入れもの
  var THINGS = [
    { n: 'あめ', c: 'こ', box: 'ふくろ' }, { n: 'クッキー', c: 'まい', box: 'はこ' }, { n: 'みかん', c: 'こ', box: 'かご' },
    { n: 'えんぴつ', c: '本', box: 'ケース' }, { n: 'シール', c: 'まい', box: 'シート' }, { n: 'ビーだま', c: 'こ', box: 'びん' },
    { n: 'たまご', c: 'こ', box: 'パック' }, { n: 'おにぎり', c: 'こ', box: 'おさら' }, { n: 'いちご', c: 'こ', box: 'パック' },
    { n: 'カード', c: 'まい', box: 'たば' }, { n: '花', c: '本', box: 'たば' }, { n: 'どんぐり', c: 'こ', box: 'ふくろ' },
    { n: 'いろがみ', c: 'まい', box: 'たば' }, { n: 'チョコ', c: 'こ', box: 'はこ' }, { n: 'ボール', c: 'こ', box: 'かご' },
    { n: 'クレヨン', c: '本', box: 'はこ' }, { n: 'ミニトマト', c: 'こ', box: 'パック' }, { n: 'ぎょうざ', c: 'こ', box: 'おさら' }
  ];
  // お店の しなもの（ねだんは 10円 きざみ）
  var SHOP = [
    { n: 'えんぴつ', c: '本', lo: 40, hi: 90 }, { n: 'ノート', c: 'さつ', lo: 100, hi: 220 }, { n: 'けしゴム', c: 'こ', lo: 50, hi: 120 },
    { n: 'ジュース', c: '本', lo: 100, hi: 160 }, { n: 'パン', c: 'こ', lo: 90, hi: 200 }, { n: 'ガム', c: 'こ', lo: 30, hi: 80 },
    { n: 'おにぎり', c: 'こ', lo: 110, hi: 180 }, { n: 'ドーナツ', c: 'こ', lo: 120, hi: 190 }, { n: 'シール', c: 'まい', lo: 60, hi: 150 },
    { n: 'ボールペン', c: '本', lo: 100, hi: 180 }, { n: 'アイス', c: 'こ', lo: 80, hi: 150 }, { n: 'りんご', c: 'こ', lo: 90, hi: 170 },
    { n: 'まんが', c: 'さつ', lo: 300, hi: 480 }, { n: 'えのぐ', c: 'こ', lo: 120, hi: 250 }
  ];
  // まいにち つづける こと（v: する こと、u: たんい）
  var DAILY = [
    { v: '本を 読みます', u: 'ページ' }, { v: 'なわとびを とびます', u: '回' }, { v: '計算もんだいを ときます', u: 'もん' },
    { v: 'かん字を 書きます', u: '字' }, { v: 'ピアノを ひきます', u: '分' }, { v: 'ちょきんを します', u: '円' },
    { v: '犬の さんぽを します', u: '分' }, { v: 'うでたてふせを します', u: '回' }, { v: '日記を 書きます', u: '行' }
  ];
  var PLACE = ['家', '学校', '公園', '駅', 'としょかん', 'スーパー', 'プール', '神社', 'ゆうびんきょく', 'おばあさんの 家', '川原', '動物園'];
  var SHARE = ['人', 'グループ', 'はん', 'チーム'];
  var MOMENT = ['きのう', 'きょう', 'あさ', 'ほうかご', 'にちようび', 'えんそくの 日', 'おまつりの 日', 'たんじょう日'];

  SD.story = {
    who: function (rng) { return rng.pick(WHO); },
    thing: function (rng) { return rng.pick(THINGS); },
    shop: function (rng) { return rng.pick(SHOP); },
    price: function (rng, it) { return rng.int(it.lo / 10, it.hi / 10) * 10; },
    daily: function (rng) { return rng.pick(DAILY); },
    places: function (rng, k) { return rng.shuffle(PLACE.slice()).slice(0, k || 2); },
    group: function (rng) { return rng.pick(SHARE); },
    moment: function (rng) { return rng.pick(MOMENT); },
    _pools: { WHO: WHO, THINGS: THINGS, SHOP: SHOP, DAILY: DAILY, PLACE: PLACE }
  };
})(typeof window !== 'undefined' ? window : globalThis);
