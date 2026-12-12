/* さんすうドリル — 画面の うごき */
(function (global) {
  'use strict';
  var SD = global.SD, ST = SD.store, doc = global.document;
  function $(id) { return doc.getElementById(id); }
  function fmt(s) { return SD.fmtAnswer(s).replace(/\n/g, '<br>'); }

  var session = null; // { mode, items, idx, results, title }
  var cur = null;     // { q, start, hiddenMs, hiddenAt, answered, input }
  var feelRng = SD.makeRng(Date.now());

  /* ---------- 画面きりかえ ---------- */
  function show(name) {
    ['home', 'quiz', 'result', 'check', 'review'].forEach(function (n) { $('screen-' + n).hidden = n !== name; });
    global.scrollTo(0, 0);
    if (name === 'home') renderHome();
    if (name === 'review') renderReview();
  }
  doc.querySelectorAll('[data-go]').forEach(function (b) { b.addEventListener('click', function () { show(b.getAttribute('data-go')); }); });

  /* ---------- ホーム ---------- */
  function today() { return SD.dateKey(); }
  /* ダルマの ひとこと（天気が とれたら 天気の 行も） */
  function renderBubble(t) {
    var nm = SD.getName(), W = SD.weather, wx = W ? W.cached(t) : null;
    $('home-bubble').innerHTML = (nm ? SD.esc(nm) + '、' : '') + fmt(SD.daruma.dailyMessage(t, wx));
    var btn = $('wx-btn');
    btn.hidden = !(W && W.supported() && !W.location() && !W.isOff());
    if (W && !wx && W.location()) {
      W.fetchToday(t, function (w) { if (w && today() === t && !$('screen-home').hidden) renderBubble(t); });
    }
  }
  $('wx-btn').addEventListener('click', function () {
    var b = $('wx-btn');
    b.disabled = true; b.textContent = 'しらべて いるよ…';
    SD.weather.requestLocation(function (ok) {
      b.disabled = false; b.textContent = '☀️ きょうの 天気も おしえて';
      if (!ok) { b.hidden = true; return; }
      renderBubble(today());
    });
  });
  function renderHome() {
    var t = today(), d = SD.parseKey(t);
    $('today-label').textContent = (d.getMonth() + 1) + '月' + d.getDate() + '日（' + SD.WEEK[d.getDay()] + '）';
    var nm = SD.getName();
    $('hello-line').textContent = (nm ? nm + '、' : '') + 'きょうも 来てくれて ありがとう！';
    $('to-name').textContent = nm || 'きみ';
    renderBubble(t);
    var done = ST.doneInfo(t), prog = ST.getDaily(t), nsel = ST.getUnits().length;
    var sameSel = prog && (prog.units || '') === SD.unitsKey(ST.getUnits());
    var which = nsel ? 'えらんだ ' + nsel + 'たんげんから ' : 'すべての たんげんから ';
    if (done) $('daily-sub').textContent = 'きょうは できた！ ' + done.score + '/' + done.total + ' せいかい（もう一回 とけるよ）';
    else if (prog && sameSel && prog.idx > 0 && prog.idx < prog.items.length) $('daily-sub').textContent = 'つづきから（' + prog.idx + '/' + prog.items.length + ' まで できた）';
    else $('daily-sub').textContent = which + '5もん';
    var n = ST.data().stars.length;
    $('review-sub').textContent = n ? '⭐ ' + n + 'もん ほぞん中' : '⭐を つけた もんだいを とき直せるよ';
    var days = 0;
    for (var i = 0; i < 21; i++) { if (ST.doneInfo(SD.addDays(t, -i))) days++; else if (i > 0) break; }
    $('streak').textContent = days >= 2 ? days + '日 れんぞくで がんばってるね！' : '';
    $('name-label').textContent = SD.getName() || '（まだ ないよ）';
    renderUnitPicker();
  }

  /* ホームの たんげん えらび（5こまで・この端末に ほぞん） */
  function renderUnitPicker() {
    var sel = ST.getUnits(), full = sel.length >= ST.MAX_UNITS, grid = $('unit-grid-home');
    grid.innerHTML = '';
    SD.CHECK_UNITS.forEach(function (u, i) {
      var b = doc.createElement('button'), on = sel.indexOf(u.id) >= 0;
      b.className = 'uc-btn' + (on ? ' on' : '') + (full ? ' full' : '');
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      b.innerHTML = '<span class="uc-mark">' + (on ? '✓' : '') + '</span>' + SD.ruby(u.name) +
        (u.rest ? '<small>ドリルは おやすみ</small>' : '');
      if (u.rest) b.disabled = true;
      else b.addEventListener('click', function () {
        var now = ST.getUnits(), at = now.indexOf(u.id);
        if (at >= 0) now.splice(at, 1);
        else if (now.length >= ST.MAX_UNITS) { toast('チェックは 5こまでだよ。どれかを はずしてね'); return; }
        else now.push(u.id);
        ST.setUnits(now);
        renderHome();
      });
      grid.appendChild(b);
    });
    var names = sel.map(function (id) { return SD.drillUnit(id).name; });
    $('unit-status').innerHTML = sel.length
      ? 'チェックは ' + sel.length + 'こ：まいにちドリルは ' + SD.ruby(names.join('・')) + ' から 5もん 出るよ。'
      : 'チェックは 0こ：まいにちドリルは すべての たんげんから ランダムに 5もん 出るよ。';
  }

  /* ---------- セッション ---------- */
  function startDaily() {
    var t = today(), prog = ST.getDaily(t), uk = SD.unitsKey(ST.getUnits());
    // えらんだ たんげんが かわったら、きょうの もんだいを つくり直す
    if (!prog || prog.idx >= prog.items.length || (prog.units || '') !== uk) {
      prog = { date: t, items: SD.dailyPlan(t), idx: 0, results: [], units: uk };
      ST.setDaily(prog);
    }
    session = { mode: 'daily', items: prog.items, idx: prog.idx, results: prog.results.slice(), title: 'まいにちドリル', units: uk };
    show('quiz'); renderQuestion();
  }
  function startCheck(unit) {
    var rng = SD.makeRng('check|' + unit.id + '|' + Date.now()), gens = rng.shuffle(unit.gens), lv = SD.levelFor(today()), items = [];
    for (var i = 0; i < SD.CONFIG.CHECK_COUNT; i++) {
      items.push({ key: gens[i % gens.length], seed: 'c' + Date.now().toString(36) + '-' + i + '-' + rng.int(0, 99999), lv: lv });
    }
    session = { mode: 'check', items: items, idx: 0, results: [], title: unit.name, unitId: unit.id };
    show('quiz'); renderQuestion();
  }
  function startReview(list) {
    session = { mode: 'review', items: list.map(function (s) { return { key: s.key, seed: s.seed, lv: s.lv }; }), idx: 0, results: [], title: 'ふくしゅうドリル' };
    show('quiz'); renderQuestion();
  }
  function saveDailyProgress() {
    if (session.mode !== 'daily') return;
    ST.setDaily({ date: today(), items: session.items, idx: session.idx, results: session.results, units: session.units || '' });
  }

  /* ---------- 問題を 出す ---------- */
  function renderQuestion() {
    var it = session.items[session.idx], q;
    try { q = SD.makeQuestion(it.key, it.seed, it.lv); }
    catch (e) { session.idx++; if (session.idx >= session.items.length) return finish(); return renderQuestion(); }
    cur = { q: q, item: it, start: Date.now(), hiddenMs: 0, hiddenAt: null, answered: false, input: '' };
    // 進みぐあい
    var dots = '';
    for (var i = 0; i < session.items.length; i++) {
      var r = session.results[i];
      dots += '<span class="dot' + (i === session.idx ? ' now' : '') + (r ? (r.correct ? ' ok' : ' ng') : '') + '"></span>';
    }
    $('progress').innerHTML = dots + '<span class="pnum">' + (session.idx + 1) + ' / ' + session.items.length + '</span>';
    // ラベル
    var chips = '';
    if (it.review) chips += '<span class="chip rev">きのうの ふくしゅう</span>';
    if (q.kind === 'applied') chips += '<span class="chip app">おうよう</span><span class="chip">' + SD.ruby(q.combo[0]) + ' ＋ ' + SD.ruby(q.combo[1]) + '</span>';
    else if (q.kind === 'area') chips += '<span class="chip area">めんせき</span>';
    else chips += '<span class="chip">' + SD.ruby(q.unitName) + '</span>';
    $('chips').innerHTML = chips;
    var qp = q.text.split('\n【{公式|こうしき}】'); // めんせきの 公式は 別の わくで 見せる
    $('q-text').innerHTML = fmt(qp[0]) + (qp[1] ? '<div class="formula"><span class="f-tag">' + fmt('{公式|こうしき}') + '</span>' + fmt(qp[1]) + '</div>' : '');
    $('q-fig').innerHTML = q.html || '';
    $('q-fig').hidden = !q.html;
    updateStar();
    $('feedback').hidden = true;
    $('feedback').innerHTML = '';
    var area = $('answer-area');
    area.innerHTML = '';
    if (q.choices) {
      var grid = doc.createElement('div');
      grid.className = 'choices' + (q.choiceHtml ? ' pics' : '') + (q.choices.length === 3 ? ' three' : '') + (longChoices(q) ? ' long' : '');
      q.choices.forEach(function (c) {
        var b = doc.createElement('button');
        b.className = 'choice';
        b.innerHTML = q.choiceHtml ? '<span class="pic-label">' + c + '</span>' + q.choiceHtml[c] : fmt(c);
        b.addEventListener('click', function () { answer(c, b); });
        grid.appendChild(b);
      });
      area.appendChild(grid);
    } else {
      area.innerHTML = '<div class="input-row"><div class="input-box" id="input-box"><span id="input-val"></span><span class="caret"></span></div><span class="suffix">' + SD.esc(q.suffix || '') + '</span></div>' +
        '<div class="keypad" id="keypad">' + ['7', '8', '9', '4', '5', '6', '1', '2', '3', '.', '0', '⌫'].map(function (k) {
          return '<button class="key' + (k === '⌫' ? ' del' : '') + '" data-k="' + k + '">' + k + '</button>';
        }).join('') + '</div><button class="big-btn main ok-btn" id="btn-ok" disabled><span class="bb-title">こたえる</span></button>';
      area.querySelectorAll('.key').forEach(function (k) { k.addEventListener('click', function () { keyIn(k.getAttribute('data-k')); }); });
      $('btn-ok').addEventListener('click', function () { if (cur.input) answer(cur.input, null); });
    }
    global.scrollTo(0, 0);
  }
  function longChoices(q) { return q.choices.some(function (c) { return SD.plain(c).length > 9; }); }
  function keyIn(k) {
    if (cur.answered) return;
    var v = cur.input;
    if (k === '⌫') v = v.slice(0, -1);
    else if (k === '.') { if (v && v.indexOf('.') < 0) v += '.'; }
    else if (v.length < 7) { v = (v === '0') ? k : v + k; }
    if (/\.\d{2}$/.test(v)) return;
    cur.input = v;
    $('input-val').textContent = v;
    $('btn-ok').disabled = !v || /\.$/.test(v);
  }
  function sameAnswer(given, q) {
    if (given === q.answer) return true;
    if (q.input) return Number(given) === Number(q.answer);
    return false;
  }
  function elapsedSec() {
    var ms = Date.now() - cur.start - cur.hiddenMs - (cur.hiddenAt ? Date.now() - cur.hiddenAt : 0);
    return Math.max(1, Math.round(ms / 1000));
  }
  doc.addEventListener('visibilitychange', function () { // アプリを はなれて いる 時間は 数えない
    if (!cur || cur.answered) return;
    if (doc.hidden) cur.hiddenAt = Date.now();
    else if (cur.hiddenAt) { cur.hiddenMs += Date.now() - cur.hiddenAt; cur.hiddenAt = null; }
  });

  /* ---------- 答え合わせ ---------- */
  function answer(given, btn) {
    if (cur.answered) return;
    cur.answered = true;
    var q = cur.q, ok = sameAnswer(given, q), sec = elapsedSec();
    ST.record(q, ok, sec, session.mode, today());
    session.results[session.idx] = { correct: ok, sec: sec, key: q.key, seed: q.seed, lv: q.lv, text: SD.plain(q.text), unitName: q.kind === 'applied' ? q.combo.join('＋') : q.kind === 'area' ? 'めんせき' : q.unitName, q: { key: q.key, seed: q.seed, lv: q.lv, unit: q.unit, kind: q.kind, unitName: q.unitName, combo: q.combo, text: q.text } };
    // 選択肢の 色
    $('answer-area').querySelectorAll('.choice').forEach(function (b, i) {
      b.disabled = true;
      if (q.choices[i] === q.answer) b.classList.add('right');
    });
    if (btn && !ok) btn.classList.add('wrong');
    if (!q.choices) {
      $('answer-area').querySelectorAll('button').forEach(function (b) { b.disabled = true; });
      $('input-box').classList.add(ok ? 'right' : 'wrong');
    }
    var line = ok ? SD.daruma.correct(feelRng) : SD.daruma.wrong(feelRng);
    var fb = $('feedback');
    var ex = '<ol class="explain">' + q.explain.map(function (s) { return '<li>' + fmt(s) + '</li>'; }).join('') + '</ol>';
    fb.className = 'feedback ' + (ok ? 'ok' : 'ng');
    fb.innerHTML = '<div class="fb-head"><img class="mini-daruma" src="' + SD.CONFIG.DARUMA_IMAGE + '" alt="ダルマ"><div class="fb-line"><b>' + (ok ? '⭕ せいかい！' : '❌ ざんねん') + '</b><br>' + fmt(line) + '</div></div>' +
      (ok ? '' : '<p class="fb-ans">こたえ： <b>' + (q.choiceHtml ? q.answer : fmt(q.answer + (q.input && q.suffix ? q.suffix : ''))) + '</b></p>') +
      (ok ? '<details class="ex-box"><summary>かいせつを 見る</summary>' + ex + '</details>' : '<div class="ex-box open"><p class="ex-title">かいせつ</p>' + ex + '</div>') +
      '<p class="fb-time">かかった 時間： ' + sec + '秒</p>' +
      '<button class="big-btn main next-btn" id="btn-next" disabled><span class="bb-title">' + (session.idx + 1 >= session.items.length ? 'おわり ▶' : 'つぎへ ▶') + '</span></button>';
    fb.hidden = false;
    session.idx++;
    saveDailyProgress();
    var nb = $('btn-next');
    setTimeout(function () { nb.disabled = false; }, 600); // 2どおしの 誤タップを ふせぐ
    nb.addEventListener('click', function () {
      if (session.idx >= session.items.length) finish(); else renderQuestion();
    });
    setTimeout(function () { fb.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 50);
  }

  function updateStar() {
    var on = ST.isStarred(cur.q);
    $('btn-star').textContent = on ? '⭐' : '☆';
    $('btn-star').classList.toggle('on', on);
  }
  $('btn-star').addEventListener('click', function () {
    if (!cur) return;
    var on = ST.toggleStar(cur.q);
    updateStar();
    toast(on ? 'ふくしゅうドリルに ほぞん したよ' : 'ほぞんを やめたよ');
  });

  /* ---------- おわり ---------- */
  function finish() {
    var res = session.results.filter(Boolean), score = res.filter(function (r) { return r.correct; }).length, t = today();
    if (session.mode === 'daily') { ST.markDone(t, score, res.length); }
    $('result-daruma').src = SD.CONFIG.DARUMA_IMAGE;
    $('result-bubble').innerHTML = fmt(SD.daruma.finish(t, feelRng, score, res.length));
    $('score').innerHTML = session.title + '<br><b>' + score + ' / ' + res.length + '</b> せいかい';
    var ul = $('result-list');
    ul.innerHTML = '';
    res.forEach(function (r) {
      var li = doc.createElement('li');
      var starred = ST.isStarred(r.q);
      li.innerHTML = '<span class="mark ' + (r.correct ? 'ok' : 'ng') + '">' + (r.correct ? '⭕' : '❌') + '</span><span class="rl-text"><small>' + SD.ruby(r.unitName) + '・' + r.sec + '秒</small><br>' + fmt(r.text.slice(0, 40)) + (r.text.length > 40 ? '…' : '') + '</span>';
      var sb = doc.createElement('button');
      sb.className = 'icon-btn star' + (starred ? ' on' : '');
      sb.textContent = starred ? '⭐' : '☆';
      sb.setAttribute('aria-label', 'ふくしゅうに ほぞん');
      sb.addEventListener('click', function () { var on = ST.toggleStar(r.q); sb.textContent = on ? '⭐' : '☆'; sb.classList.toggle('on', on); });
      li.appendChild(sb);
      ul.appendChild(li);
    });
    cur = null;
    show('result');
  }
  $('btn-result-home').addEventListener('click', function () { show('home'); });

  /* ---------- やめる ---------- */
  $('btn-quit').addEventListener('click', function () {
    $('modal-text').textContent = session.mode === 'daily' ? 'とちゅうで やめる？（つづきから できるよ）' : 'とちゅうで やめる？';
    $('modal').hidden = false;
  });
  $('modal-no').addEventListener('click', function () { $('modal').hidden = true; });
  $('modal-yes').addEventListener('click', function () { $('modal').hidden = true; cur = null; show('home'); });

  /* ---------- たんげんチェック ---------- */
  (function buildUnits() {
    var g = $('unit-grid');
    SD.CHECK_UNITS.forEach(function (u) {
      var b = doc.createElement('button');
      b.className = 'unit-btn';
      b.innerHTML = SD.ruby(u.name);
      b.addEventListener('click', function () { startCheck(u); });
      g.appendChild(b);
    });
  })();

  /* ---------- ふくしゅうドリル ---------- */
  function renderReview() {
    var stars = ST.data().stars, ul = $('star-list');
    $('review-lead').textContent = stars.length ? '⭐を つけた もんだいが ' + stars.length + 'もん あるよ。1つずつ とくことも できるよ。' : 'まだ ⭐を つけた もんだいは ないよ。もんだいの 右上の ☆を おすと ここに のこるよ。';
    $('btn-review-all').hidden = !stars.length;
    ul.innerHTML = '';
    stars.forEach(function (s) {
      var li = doc.createElement('li'), d = new Date(s.savedAt);
      var label = s.kind === 'applied' && s.combo ? s.combo.join('＋') : s.kind === 'area' ? 'めんせき' : (s.unitName || SD.UNIT_NAMES[s.unit] || '');
      li.innerHTML = '<div class="sl-text"><small>' + SD.ruby(label) + '・' + (d.getMonth() + 1) + '/' + d.getDate() + '</small><br>' + fmt(s.text) + '</div>';
      var solve = doc.createElement('button'); solve.className = 'mid-btn'; solve.textContent = 'とく';
      solve.addEventListener('click', function () { startReview([s]); });
      var del = doc.createElement('button'); del.className = 'mid-btn gray'; del.textContent = 'けす';
      del.addEventListener('click', function () { ST.removeStar(s.key, s.seed); renderReview(); });
      var btns = doc.createElement('div'); btns.className = 'sl-btns'; btns.appendChild(solve); btns.appendChild(del);
      li.appendChild(btns);
      ul.appendChild(li);
    });
  }
  $('btn-review-all').addEventListener('click', function () { var s = ST.data().stars; if (s.length) startReview(s.slice()); });

  /* ---------- 小さな おしらせ ---------- */
  var toastTimer = null;
  function toast(msg) {
    var el = $('toast');
    if (!el) { el = doc.createElement('div'); el.id = 'toast'; el.className = 'toast'; doc.body.appendChild(el); }
    el.textContent = msg; el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, 1600);
  }

  /* ---------- はじめ ---------- */
  $('home-daruma').src = SD.CONFIG.DARUMA_IMAGE;
  $('btn-daily').addEventListener('click', startDaily);
  $('btn-check').addEventListener('click', function () { show('check'); });
  $('btn-review').addEventListener('click', function () { show('review'); });
  // なまえ（この端末だけに ほぞん。もんだい文の {NAME} に 入る）
  $('btn-name').addEventListener('click', function () {
    var n = global.prompt('なまえを 入れてね（れい：たろうくん）\nこの きかいの 中だけで かわるよ。からっぽに すると もとの なまえに もどるよ。', SD.getName());
    if (n === null) return;
    SD.setName(n.trim().slice(0, 12));
    renderHome();
  });
  show('home');
})(window);
