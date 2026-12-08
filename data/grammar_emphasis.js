// tools/build_grammar_emphasis.mjs が作る。手で直さない（元: docs/emphasis/results/emphasis.json）
// 問題 ID → 解説で太字にする語句（本文に現れる文字列。最初の一致を太字にする）。ドリルを始めるときに遅延で読む（js/grammar-emphasis.js）。
const GRAMMAR_EMPHASIS = {
"125":["「notを無視」して考える","No は「まだ屋根が修理されていない」を表し"],
"1090":["空所後の名詞のカタマリと結びつくのは前置詞","during と while の品詞の違い"],
"2164":["make for ～「～に向かう」"],
"3109":["道具を表す前置詞 (C) with が正解"]
};
