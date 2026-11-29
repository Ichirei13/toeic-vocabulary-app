# ポラリス2 の紙面からの読み直し（Sub-project 2）

紙面の画像（PDF を `pdftoppm -r 60` で書き出したもの）を見て、問題・選択肢・正解・解説を起こし直している。
パッチ（`polaris2_batchNN.json`）は `authoring/batchNN.py` が作る（`mk.py` / `common.py` は共通の道具）。
`python3 tools/apply_grammar_patches.py` で `data/grammar.js` に当てる。

- 追加した問題の ID は 2335 から、本の番号の順ではなく、起こした順に振る（旧 ID は学習記録のキーなので振り直さない）。
- 既存の問題は、本の番号 ↔ ID を Vault の `polaris2_grammar.json` の並びから決める（番号 12 → ID 2011 など）。

## 進み具合

- 済み: 本の番号 1〜72（PDF の 1〜28 ページ）
- 次: 本の番号 73〜（PDF の 29 ページ〜）
- 未修復の旧データ（ダミー選択肢・整序の偽 4 択）: `tests/known_unrepaired_ids.json`
