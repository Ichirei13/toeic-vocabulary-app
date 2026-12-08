// 解説の読書レイヤー（全画面ビュー）の設定。文字サイズ（小・中・大）と、回答したら自動で開くか。
// DOM にも localStorage にも触れない純関数（ブラウザでは StudyCore.*、Node では require）。
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else Object.assign(root.StudyCore = root.StudyCore || {}, api);
})(typeof self !== 'undefined' ? self : this, function () {
  const READER_SIZES = ['sm', 'md', 'lg'];
  const READER_FONT_PX = { sm: 14, md: 15, lg: 17 };
  const DEFAULT_SIZE = 'md';

  // 保存された値から設定を作る。無い・壊れている・知らない値は既定（中サイズ・自動で開かない）に戻す
  function normalizeReaderPrefs(raw) {
    const o = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
    return {
      size: READER_SIZES.includes(o.size) ? o.size : DEFAULT_SIZE,
      auto: o.auto === true,
    };
  }

  // 文字サイズを 1 段階変える（dir: +1 で大きく、-1 で小さく）。端で止まる。知らないサイズは中として数える
  function stepReaderSize(size, dir) {
    const cur = READER_SIZES.includes(size) ? READER_SIZES.indexOf(size) : READER_SIZES.indexOf(DEFAULT_SIZE);
    const next = Math.min(READER_SIZES.length - 1, Math.max(0, cur + (dir < 0 ? -1 : 1)));
    return READER_SIZES[next];
  }

  return { READER_SIZES, READER_FONT_PX, normalizeReaderPrefs, stepReaderSize };
});
