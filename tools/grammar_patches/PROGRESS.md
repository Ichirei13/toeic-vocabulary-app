# ポラリス2 の紙面からの読み直し（Sub-project 2）

紙面の画像（PDF を `pdftoppm -r 60` で書き出したもの）を見て、問題・選択肢・正解・解説を起こし直している。
パッチ（`polaris2_batchNN.json`）は `authoring/batchNN.py` が作る（`mk.py` / `common.py` は共通の道具）。
`python3 tools/apply_grammar_patches.py` で `data/grammar.js` に当てる。

- 追加した問題の ID は 2335 から、本の番号の順ではなく、起こした順に振る（旧 ID は学習記録のキーなので振り直さない）。
- 既存の問題は、本の番号 ↔ ID を Vault の `polaris2_grammar.json` の並びから決める（番号 12 → ID 2011 など）。

## 進み具合

- 済み: 本の番号 1〜181（PDF の 1〜71 ページ）。バッチ 18 まで
- 次: 本の番号 182〜（PDF の 72 ページ〜。Unit 4 の続き、Unit 5・6）
- 注意: Vault の番号は本の番号と 1 つずれている箇所がある（175 付近。ID 2140〜2142 は ID 直指定で直した）。
  選択式は `X(..., ans=本の正解番号)` で旧データの答えと突き合わせる（165 番は旧データの答えが誤りだった）
- 未修復の旧データ（ダミー選択肢・整序の偽 4 択）: `tests/known_unrepaired_ids.json`
