from common import *
items = [
choice_new(290, "正しい英文を1つ選びなさい。", ["Could you call me back whether it is not convenient for you to talk now?","Could you call me back if you are not convenient to talk now?","Could you call me back whether you are not convenient to talk now?","Could you call me back if it is not convenient for you to talk now?"], 3, "convenient の特徴は?", "convenient は「人を主語にしない」形容詞で、It is convenient for you.「あなたは都合がよい」という形で使います (前置詞 for が問われることもあります)。you を主語にはしません。また、①は「(今話をするのが不都合であろうがなかろうが) かけ直して」では意味が通りませんよね。", "今話すのに都合が悪ければ、電話をかけ直してもらえますか？"),
err_segs(291, ['I am ', ('frightfully',), ' busy ', ('because',), ' I have just ', ('got',), ' back from a ', ('two-weeks',), ' vacation.'],
  3, 'two-week',
  "▶ ハイフンで形容詞になる\n④two-weeks は「ハイフンで形容詞化」されているので、複数の s は不要です (形容詞を複数形にすることはできない)。よって、複数の s をとって、two-week に直します。\n【補足】two-week vacation と5回言ってみよう。\n\n和訳: 2週間の休みから帰ってきたばかりなので恐ろしく忙しい。",
  'two-weeks => two-week'),
X(292, "「立派な」の意味になるのは?", "下線部 decent は「立派な」なので、respectable「立派な」を選びます。respectable は、“-able”が「受動」なので、「尊敬されている」➡「立派な」となります。①proud「誇りに思う」、③suspicious「怪しい」、④tragic「悲劇的な」、⑤vulgar「下品な」です。", "立派な人間でも、友人にさえも言うのが恐い秘密をたくさん抱えている。", ans=2, c=["proud","respectable","suspicious","tragic","vulgar"],
  q="Every <u>decent</u> man has a number of secrets which he is afraid to tell even to his friends.\n（下線部に最も近い意味を表す選択肢を1つ選びなさい。）"),
choice_new(293, "There are <u>quite a few</u> suspicious-looking people around Central Station late at night.\n（下線部に最も近い意味を表す選択肢を1つ選びなさい。）", ["an extremely small number of","a fairly large number of","increasingly more","very few"], 1, "数量形容詞の言い換え", "quite a few ～「たくさんの～」に近いのは、a fairly large number of ～「かなり多くの～」です。a (large) number of ～「たくさんの～」は、quite a few と同じく、後ろに「可算名詞」がきます。④very few「ほとんど～ない」は、few を very で「強調しているだけ」です。", "夜遅くになると、セントラル駅のまわりには不審人物がたくさんいる。", "very few はダミーの選択肢でよく使われる。"),
err_segs(294, ['We ', ('have',), ' to spend a ', ('number',), ' of money ', ('on',), ' advertising to ', ('increase',), ' sales.'],
  1, 'lot',
  "▶ 不可算名詞に使えるのは?\nmoney は「お金ひとまとめ」という意味なので、数えません。②の a number of ～「たくさんの～」は「可算名詞」に使うものなので、a lot of ～「たくさんの～」に直します (これは可算・不可算両方に使える)。number は「数」という意味なので「(量ではなく) 数の概念に関するもの (可算名詞)」に使います。\n\n和訳: 当社は売り上げを伸ばすための宣伝に多額のお金を使う必要がある。",
  'number => lot'),
build(295, {'q': "<u>Each</u> people have a desire to be recognized.".replace("<u>Each</u>","①<u>Each</u>").replace("people have a desire to be recognized","people have ②<u>a</u> ③<u>desire</u> ④<u>to be recognized</u>"),
  'c': ['Each','a','desire','to be recognized'], 'a': 0, 'fix': 'All',
  'exp': circ("▶ 意外と気づかない each の誤用\n文頭 Each は「単数扱い」なので、後ろに複数形はきません。s がついた単語なら気づきやすいのですが、people だとミスする人が増えます。同様に、every も注意が必要で、英作文で、× Every people と書いてしまう受験生がたくさんいます。all people を口癖にしてください。\n\n和訳: 誰もが認められたいという欲望を持っている。")}, "意外と気づかない each の誤用"),
]
write('polaris2_batch30.json', items)
