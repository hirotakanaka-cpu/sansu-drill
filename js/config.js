/* さんすうドリル — せってい（ここを かえるだけで 差し替えできます） */
(function (global) {
  'use strict';
  var SD = global.SD = global.SD || {};
  SD.CONFIG = {
    // ダルマの画像。img/ に 新しい画像（例：daruma.png）を 置いて、ここを 書きかえてください。
    DARUMA_IMAGE: 'img/daruma.svg?v=3',
    // 子どもの名前（ここは GitHub で公開されます）。端末の「なまえ ✎」で入れた名前が あれば そちらを つかいます。
    DEFAULT_NAME: 'ゆうま',
    CHECK_COUNT: 5 // たんげんチェックの 1回の 問題数
  };
})(typeof window !== 'undefined' ? window : globalThis);
