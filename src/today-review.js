// 今日の復習の出題計画（DOM にも localStorage にも触れない純粋ロジック）。
// ブラウザでは StudyCore.*、node では require で使う。
// 計画は「ブロックの配列」。1 ブロック = 単語か文法のどちらか 1 種類の問題の並び（復習 → 続きの順）。
// 今は 単語 → 文法 の 2 ブロックだが、形は配列のままなので、1 問ごとの交互出題や割合の変更にも広げられる。
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else Object.assign(root.StudyCore = root.StudyCore || {}, api);
})(typeof self !== 'undefined' ? self : this, function () {
  const FALLBACK_SIZE = 30;                      // 目標がないとき・今日の目標を達成済みのときの問題数
  const SHARE = { vocab: 0.4, grammar: 0.3 };    // 単語の続き 4 割・文法の続き 3 割。残り（3 割）が復習
  const KINDS = ['vocab', 'grammar'];            // 解く順。単語 → 文法
  const DATE_KEY = /^\d{4}-\d{2}-\d{2}$/;
  const KIND_NAMES = { vocab: '単語', grammar: '文法' };
  const isObject = v => v !== null && typeof v === 'object' && !Array.isArray(v);
  const toCount = v => (Number.isFinite(Number(v)) && Number(v) > 0 ? Math.floor(Number(v)) : 0);

  // 出す問題数。目標 − 今日すでに答えた数。目標が 0（なし）か、残りが 0 以下（達成済み）なら 30 問
  function planSize(goal, answeredToday) {
    if (!Number.isInteger(goal) || goal <= 0) return FALLBACK_SIZE;
    const left = goal - toCount(answeredToday);
    return left > 0 ? left : FALLBACK_SIZE;
  }

  // 問題数の内訳。単語・文法は四捨五入し、端数は復習で吸収する
  function splitCounts(total) {
    const n = Math.max(0, Math.floor(Number(total) || 0));
    const vocab = Math.round(n * SHARE.vocab);
    const grammar = Math.round(n * SHARE.grammar);
    return { vocab, grammar, review: Math.max(0, n - vocab - grammar) };
  }

  // 1 種類ぶんの入力を整える。due: 期限つきの要復習（重複は先のものを残す）、next: 続きの候補（本の順。復習と重複するものは除く）
  function cleanSide(side) {
    const s = isObject(side) ? side : {};
    const seen = new Set();
    const due = [];
    (Array.isArray(s.due) ? s.due : []).forEach(item => {
      if (!isObject(item) || seen.has(item.key)) return;
      seen.add(item.key);
      due.push({ key: item.key, due: Number.isFinite(Number(item.due)) ? Number(item.due) : 0 });
    });
    const next = [];
    (Array.isArray(s.next) ? s.next : []).forEach(key => {
      if (seen.has(key)) return;
      seen.add(key);
      next.push(key);
    });
    return { due, next };
  }

  // 計画を作る。input: { goal, answeredToday, vocab: { due: [{ key, due }], next: [key] }, grammar: 同じ形 }
  // 戻り値: { total（目標の問題数）, counts: { vocab, grammar, review }（実際に入れた件数）, blocks: [{ kind, keys }] }
  // 候補が足りなければ水増しせず、出題数を減らす。単語のブロックの key の意味（添字か語か）は呼び出し側が決める
  function buildTodayPlan(input) {
    const o = isObject(input) ? input : {};
    const total = planSize(o.goal, o.answeredToday);
    const side = { vocab: cleanSide(o.vocab), grammar: cleanSide(o.grammar) };
    const want = splitCounts(total);

    // 復習: 単語と文法をまとめて、期限の古い順（同じなら単語が先）に上から取る
    const merged = [];
    KINDS.forEach(kind => side[kind].due.forEach(item => merged.push({ kind, key: item.key, due: item.due, order: merged.length })));
    merged.sort((a, b) => a.due - b.due || a.order - b.order);
    const review = merged.slice(0, want.review);

    // 復習が足りない分は、続きで埋める（単語 : 文法 = 4 : 3）
    const lackReview = want.review - review.length;
    const extraVocab = Math.round((lackReview * SHARE.vocab) / (SHARE.vocab + SHARE.grammar));
    const wantNext = { vocab: want.vocab + extraVocab, grammar: want.grammar + (lackReview - extraVocab) };

    // 続きが尽きた種類の不足分は、もう片方の続きが引き受ける
    const take = {
      vocab: Math.min(wantNext.vocab, side.vocab.next.length),
      grammar: Math.min(wantNext.grammar, side.grammar.next.length),
    };
    const lack = { vocab: wantNext.vocab - take.vocab, grammar: wantNext.grammar - take.grammar };
    take.grammar = Math.min(side.grammar.next.length, take.grammar + lack.vocab);
    take.vocab = Math.min(side.vocab.next.length, take.vocab + lack.grammar);

    const blocks = [];
    const counts = { vocab: take.vocab, grammar: take.grammar, review: review.length };
    KINDS.forEach(kind => {
      const keys = review.filter(r => r.kind === kind).map(r => r.key).concat(side[kind].next.slice(0, take[kind]));
      if (keys.length > 0) blocks.push({ kind, keys });
    });
    return { total, counts, blocks };
  }

  // 計画に入っている問題の総数
  function countKeys(plan) {
    return isObject(plan) && Array.isArray(plan.blocks) ? plan.blocks.reduce((n, b) => n + (Array.isArray(b.keys) ? b.keys.length : 0), 0) : 0;
  }

  // 並びを、条件を満たす最初の要素から始め直す（そこから最後まで → 先頭から手前まで）。見つからなければそのまま。
  // 「前回の章から続ける」ために使う
  function startFrom(items, isStart) {
    const list = Array.isArray(items) ? items.slice() : [];
    const at = list.findIndex(isStart);
    return at <= 0 ? list : list.slice(at).concat(list.slice(0, at));
  }

  // 保存した計画を読み込む。形が正しくない・今日の計画でない・知らない問題がある・全部解き終えているときは null。
  // isKnown(kind, key, mode): その問題が今のデータに実在するか（呼び出し側が決める）
  function sanitizePlan(raw, today, isKnown) {
    if (!isObject(raw) || !DATE_KEY.test(String(today)) || raw.date !== today) return null;
    if (!Array.isArray(raw.blocks) || raw.blocks.length === 0 || raw.blocks.length > KINDS.length) return null;
    const blocks = [];
    for (const b of raw.blocks) {
      if (!isObject(b) || !KINDS.includes(b.kind) || !Array.isArray(b.keys) || b.keys.length === 0) return null;
      if (!b.keys.every(k => Number.isInteger(k))) return null;
      if (b.kind === 'vocab' && (typeof b.mode !== 'string' || b.mode === '')) return null;
      if (typeof isKnown === 'function' && !b.keys.every(k => isKnown(b.kind, k, b.mode))) return null;
      blocks.push(b.kind === 'vocab' ? { kind: b.kind, mode: b.mode, keys: b.keys.slice() } : { kind: b.kind, keys: b.keys.slice() });
    }
    if (!Number.isInteger(raw.block) || raw.block < 0 || raw.block >= blocks.length) return null;
    if (!Number.isInteger(raw.index) || raw.index < 0 || raw.index > blocks[raw.block].keys.length) return null;
    const plan = {
      date: raw.date,
      blocks,
      block: raw.block,
      index: raw.index,
      score: Number.isInteger(raw.score) && raw.score >= 0 ? raw.score : 0,
      answered: Number.isInteger(raw.answered) && raw.answered >= 0 ? raw.answered : 0,
    };
    // ブロックを解き終えた位置で止まっていたら、次のブロックの先頭から再開する。最後のブロックなら残すものがない
    if (plan.index >= blocks[plan.block].keys.length) {
      if (plan.block + 1 >= blocks.length) return null;
      plan.block += 1;
      plan.index = 0;
      plan.score = 0;
      plan.answered = 0;
    }
    return plan;
  }

  // 残りの問題数（今のブロックの残りと、あとのブロックの全部）
  function remaining(plan) {
    if (!isObject(plan) || !Array.isArray(plan.blocks)) return 0;
    return plan.blocks.reduce((n, b, i) => {
      if (i < plan.block) return n;
      const len = Array.isArray(b.keys) ? b.keys.length : 0;
      return n + (i === plan.block ? Math.max(0, len - toCount(plan.index)) : len);
    }, 0);
  }

  // 画面に出す短い名前。例: 「単語 12 問（1/2）」
  function blockLabel(plan) {
    const b = plan.blocks[plan.block];
    return `${KIND_NAMES[b.kind]} ${b.keys.length} 問（${plan.block + 1}/${plan.blocks.length}）`;
  }

  return { FALLBACK_SIZE, planSize, splitCounts, buildTodayPlan, countKeys, startFrom, sanitizePlan, remaining, blockLabel };
});
