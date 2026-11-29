from common import *
items = [
ORD(254, "「〜につき」を表す a", "", "Volunteers are [　　　　　　　　　　　　　] convenience.",
  ['at','two days','their','for','a','month','needed'], ['needed','for','two days','a','month','at','their'],
  "最初は are needed で問題ないと思います。その後は a「～につき」という用法を使って、for two days a month「ひと月につき2日間」とします。最後は、at one's convenience「都合がつくときに」という表現を続ければ OK です。", "a は「～につき」。",
  instr="[　]内の語句を並べ替えなさい。（和訳: ボランティアは都合がつくときに、ひと月に2日間必要とされている。）"),
err_segs(255, ['I would be ', ('grateful',), ' ', ('if',), ' you could send me ', ('an information',), ' about ', ('admission',), ' to the university.'],
  2, 'information (some information)',
  "▶ information は数えない\ninformation は「目に見えない」ので数えません。よって、an がついている時点で間違いだとわかります。an をとるか、some (可算・不可算どちらにも使える) に変えれば OK です。\n【補足】不可算名詞は「誤問題」で超頻出。\n\n和訳: 大学入学に関する情報を送っていただけると嬉しいのですが。",
  'an information => information [some information]'),
err_segs(256, ['There are ', ('much',), ' old pieces ', ('of',), ' equipment ', ('in',), ' the factory ', ('outside of',), ' town.'],
  0, 'many',
  "▶ 不可算名詞の数え方\nmuch old pieces of ～ に注目です。不可算名詞を数える表現“a piece of ～”が複数形になるのは OK なんですが、much がアウトですね。可算名詞に使う many に直します (piece 自体は数えるわけです)。ちなみに、equipment は「設備ひとまとめ／設備一式」という意味なので数えません。この単語は今後要注意です。\n\n和訳: 町のはずれにある工場には古い装置がたくさんある。",
  'much => many'),
ORD(257, "「関係」には2人が必要", "私たちは田舎に引っ越してから隣人と親しい間柄にある。", "We've [　　　　　　　　　　　　　　　　　　] to the country.",
  ['been','friendly','moved','neighbors','on','our','since','terms','we','with'], ['been','on','friendly','terms','with','our','neighbors','since','we','moved'],
  "be on 形容詞 terms with ～「～とは形容詞の関係だ」という熟語にします。term「関係」も、人との関係には最低でも「2人」必要なので、terms となるわけです。ちなみに、on は「接触」➡「(時間に接触して) ～が進行中」という意味です。"),
]
write('polaris2_batch26.json', items)
