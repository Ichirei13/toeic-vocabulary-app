// 解説の太字（H1）の純粋ロジック。DOM にも localStorage にも触れない（ブラウザでは StudyCore.*、Node では require）。
// 太字にする語句は、位置の数字ではなく「本文に現れる文字列そのもの」で持つ（data/grammar_emphasis.js）。
//   - 本文（ex.exp）は書き換えない。蛍光ペンが覚えている文字位置（s/e）が、そのまま有効のまま残る。
//   - 本文を直して一致しなくなった語句は、黙って太字にしないだけ（画面は壊れない）。
//   - 蛍光ペンの区間（buildHighlightSegments）と重なるときは、<mark> の中に太字を入れ子にする（layoutExplanation）。
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else Object.assign(root.StudyCore = root.StudyCore || {}, api);
})(typeof self !== 'undefined' ? self : this, function () {
  // 1 問あたりの個数と、1 語句の長さ（文字数）
  const EMPHASIS_LIMITS = { count: 2, min: 4, max: 40 };
  const PROTECTED_TOKENS = ['【補足】'];

  const isRange = r => r && Number.isInteger(r.s) && Number.isInteger(r.e) && r.s < r.e;

  // 本文の中で、語句が最初に現れる範囲を、開始の昇順で返す。見つからない・空・文字列でないものは飛ばし、
  // 重なるものは先に始まる方だけ残し、個数は EMPHASIS_LIMITS.count まで
  function findEmphasisRanges(text, phrases) {
    if (typeof text !== 'string' || !text || !Array.isArray(phrases)) return [];
    const found = [];
    phrases.slice(0, EMPHASIS_LIMITS.count).forEach(p => {
      if (typeof p !== 'string' || !p) return;
      const s = text.indexOf(p);
      if (s !== -1) found.push({ s, e: s + p.length });
    });
    found.sort((a, b) => a.s - b.s);
    const out = [];
    found.forEach(r => {
      const prev = out[out.length - 1];
      if (!prev || r.s >= prev.e) out.push(r);
    });
    return out;
  }

  // 本文の行（改行で分けた区間）のうち、太字にしてはいけない行の範囲: ▶ の行（要点）・和訳・正解の行
  function protectedLineRanges(text) {
    const out = [];
    let pos = 0;
    text.split('\n').forEach(line => {
      if (/^(▶|和訳[:：]|正解[:：])/.test(line)) out.push({ s: pos, e: pos + line.length, why: line[0] === '▶' ? '▶ の行' : (line[0] === '和' ? '和訳' : '正解の行') });
      pos += line.length + 1;
    });
    return out;
  }

  // 語句の配列が、生成の基準を満たしているかを検査し、違反を日本語の理由で返す（空なら問題なし）
  function validateEmphasis(text, phrases) {
    if (!Array.isArray(phrases)) return ['語句が配列ではない'];
    const problems = [];
    if (phrases.length > EMPHASIS_LIMITS.count) problems.push(`個数が多すぎる（${phrases.length} 個。最大 ${EMPHASIS_LIMITS.count}）`);
    const prot = typeof text === 'string' ? protectedLineRanges(text) : [];
    const ranges = [];
    phrases.forEach((p, i) => {
      const tag = `語句${i + 1}`;
      if (typeof p !== 'string' || !p) { problems.push(`${tag}: 文字列ではない`); return; }
      if (p.includes('\n')) problems.push(`${tag}: 改行をまたいでいる（1 行の中だけ）`);
      if (p.length < EMPHASIS_LIMITS.min) problems.push(`${tag}: 短すぎる（${p.length} 字。最小 ${EMPHASIS_LIMITS.min}）`);
      if (p.length > EMPHASIS_LIMITS.max) problems.push(`${tag}: 長すぎる（${p.length} 字。最大 ${EMPHASIS_LIMITS.max}）`);
      const s = typeof text === 'string' ? text.indexOf(p) : -1;
      if (s === -1) { problems.push(`${tag}: 本文に一致しない`); return; }
      const r = { s, e: s + p.length };
      prot.forEach(q => { if (r.s < q.e && q.s < r.e) problems.push(`${tag}: ${q.why}には付けない`); });
      PROTECTED_TOKENS.forEach(tok => {
        let at = text.indexOf(tok);
        while (at !== -1) {
          if (r.s < at + tok.length && at < r.e) { problems.push(`${tag}: ${tok} の見出しには付けない`); break; }
          at = text.indexOf(tok, at + 1);
        }
      });
      ranges.push({ i, ...r });
    });
    for (let a = 0; a < ranges.length; a++) {
      for (let b = a + 1; b < ranges.length; b++) {
        if (ranges[a].s < ranges[b].e && ranges[b].s < ranges[a].e) problems.push(`語句${ranges[a].i + 1} と 語句${ranges[b].i + 1} が重なっている`);
      }
    }
    return problems;
  }

  // 本文を、蛍光ペンの区間と太字の範囲で切り分ける。返り値は、本文の先頭から末尾まで隙間なくつながる
  // [{ hl: 蛍光ペンの区間 | null, parts: [{ s, e, em }] }]。蛍光ペンの区間の中に太字が入るときは parts で入れ子にし、
  // 区間の境界をまたぐ太字は、区間ごとに割る（本文の文字そのものは 1 文字も変えない）
  function layoutExplanation(text, hlSegs, emRanges) {
    const len = typeof text === 'string' ? text.length : 0;
    const hls = (Array.isArray(hlSegs) ? hlSegs : []).filter(isRange).slice().sort((a, b) => a.s - b.s);
    const ems = (Array.isArray(emRanges) ? emRanges : []).filter(isRange);
    const partsFor = (s, e) => {
      const cuts = new Set([s, e]);
      ems.forEach(r => { if (r.s > s && r.s < e) cuts.add(r.s); if (r.e > s && r.e < e) cuts.add(r.e); });
      const pts = [...cuts].sort((a, b) => a - b);
      const out = [];
      for (let i = 0; i < pts.length - 1; i++) {
        const em = ems.some(r => r.s <= pts[i] && r.e >= pts[i + 1]);
        const prev = out[out.length - 1];
        if (prev && prev.em === em) prev.e = pts[i + 1];
        else out.push({ s: pts[i], e: pts[i + 1], em });
      }
      return out;
    };
    const blocks = [];
    let pos = 0;
    hls.forEach(seg => {
      const s = Math.max(seg.s, pos);
      const e = Math.min(seg.e, len);
      if (s >= e) return;
      if (s > pos) blocks.push({ hl: null, parts: partsFor(pos, s) });
      blocks.push({ hl: seg, parts: partsFor(s, e) });
      pos = e;
    });
    if (pos < len || blocks.length === 0) blocks.push({ hl: null, parts: partsFor(pos, len) });
    return blocks;
  }

  // 太字の表 { 問題ID: [語句, ...] } から、その問題の語句を引く。再掲（dup）は残す方の ID を使う
  function emphasisPhrasesFor(table, ex) {
    if (!table || typeof table !== 'object' || !ex) return [];
    const own = table[String(ex.id)];
    if (Array.isArray(own)) return own;
    const via = ex.dup != null ? table[String(ex.dup)] : null;
    return Array.isArray(via) ? via : [];
  }

  return { EMPHASIS_LIMITS, findEmphasisRanges, validateEmphasis, layoutExplanation, emphasisPhrasesFor };
});
