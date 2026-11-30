// モデル + 座標 → data/grammar_graph.js の JS ソース（列ごとの配列）。
// members: 各ノード配下の問題の序数（qids の添字）。本・章・ルール・概念・Trap が対象で、問題ノード自身は自分の序数だけを持つ（理解度の集計を全ノード同じ経路で行うため）。

export function encodeGraph(model, xs, ys) {
  const n = model.id.length;
  if (xs.length !== n || ys.length !== n) throw new Error(`座標の長さがノード数と違います: ${xs.length}/${ys.length} vs ${n}`);
  const round = (v, name, i) => {
    if (!Number.isFinite(v)) throw new Error(`${name}[${i}] が数値ではありません`);
    return Math.round(v);
  };
  const x = xs.map((v, i) => round(v, 'x', i));
  const y = ys.map((v, i) => round(v, 'y', i));

  const qk = model.kinds.indexOf('question');
  const qids = [];
  const ordinal = new Map(); // ノード添字 → 問題の序数
  for (let i = 0; i < n; i++) if (model.kind[i] === qk) { ordinal.set(i, qids.length); qids.push(model.qid[i]); }

  // 配下の問題 = 親エッジの子孫 + 主概念(1)/Trap(2) エッジの逆向き（副概念(3)は members に含めない）。重複なし・昇順
  const children = Array.from({ length: n }, () => []);
  const linked = Array.from({ length: n }, () => []);
  for (const [a, b, t] of model.edges) {
    if (t === 0) children[a].push(b);
    else if (t === 1 || t === 2) linked[b].push(a);
  }
  const memo = new Map();
  const questionsUnder = i => {
    if (ordinal.has(i)) return [ordinal.get(i)]; // 問題ノード: 自分だけ（概念・Trap のエッジは辿らない）
    if (memo.has(i)) return memo.get(i);
    const set = new Set();
    for (const c of children[i]) {
      if (ordinal.has(c)) set.add(ordinal.get(c));
      else for (const o of questionsUnder(c)) set.add(o);
    }
    for (const q of linked[i]) if (ordinal.has(q)) set.add(ordinal.get(q));
    const out = [...set].sort((p, q) => p - q);
    memo.set(i, out);
    return out;
  };
  const memberStart = [0];
  const members = [];
  for (let i = 0; i < n; i++) {
    for (const o of questionsUnder(i)) members.push(o);
    memberStart.push(members.length);
  }

  const solveTypes = [];
  const solveTypeIdx = new Map();
  const qSolveType = [];
  const qPoint = [];
  const qMeta = model.qMeta instanceof Map ? model.qMeta : new Map();
  for (const qid of qids) {
    const meta = qMeta.get(qid);
    const st = meta && typeof meta.solveType === 'string' ? meta.solveType : '';
    if (st) {
      if (!solveTypeIdx.has(st)) { solveTypeIdx.set(st, solveTypes.length); solveTypes.push(st); }
      qSolveType.push(solveTypeIdx.get(st));
    } else {
      qSolveType.push(-1);
    }
    qPoint.push(meta && typeof meta.point === 'string' ? meta.point : '');
  }

  const graph = {
    version: 4,
    kinds: model.kinds,
    id: model.id,
    kind: model.kind,
    label: model.label,
    x, y,
    qid: model.qid,
    edges: model.edges.flat(),
    text: model.text,
    qids,
    memberStart,
    members,
    solveTypes,
    qSolveType,
    qPoint,
  };
  return 'const GRAMMAR_GRAPH = ' + JSON.stringify(graph) + ';\n';
}

// 文法の絞り込み（「文法テーマ」）が起動時に同期で引く表 data/grammar_concepts.js の JS ソース。
// グラフ本体（data/grammar_graph.js）は大きく、開いたときだけ遅延して読むので、概念の対応だけを小さく切り出す。
//   names: 概念の名前（order の並び。order にない概念は、ノードの順で末尾に足す）  short: レーダーと同じ短い名前
//   of: 問題の ID → 主概念の番号（names の添字）。副概念は載せない。概念リンクのない問題・未対応の問題は載せない
// 1 問の主概念は 1 つ（グラフの members と同じ。tests/unit/grammar-concepts.test.js が突き合わせる）
export function encodeConcepts(model, { order = [], shortOf = s => s } = {}) {
  const ck = model.kinds.indexOf('concept');
  const conceptNodes = [];
  for (let i = 0; i < model.id.length; i++) if (model.kind[i] === ck) conceptNodes.push(i);
  const rank = new Map(order.map((id, k) => [id, k]));
  const sorted = conceptNodes.slice().sort((a, b) => {
    const ra = rank.has(model.id[a]) ? rank.get(model.id[a]) : Infinity;
    const rb = rank.has(model.id[b]) ? rank.get(model.id[b]) : Infinity;
    return ra === rb ? a - b : ra - rb;
  });
  const indexOf = new Map(sorted.map((node, k) => [node, k]));
  const qk = model.kinds.indexOf('question');
  const of = {};
  for (const [from, to, type] of model.edges) {
    if (type !== 1 || model.kind[from] !== qk || !indexOf.has(to)) continue;
    if (!(model.qid[from] in of)) of[model.qid[from]] = indexOf.get(to); // 主概念が複数あるデータ（v3 互換）では最初のもの
  }
  const names = sorted.map(node => model.label[node]);
  const body = { names, short: names.map(shortOf), of };
  return 'const GRAMMAR_CONCEPTS = ' + JSON.stringify(body) + ';\n';
}
