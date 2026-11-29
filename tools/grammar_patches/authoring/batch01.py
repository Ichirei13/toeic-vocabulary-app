import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from mk import *
items = []
items.append(err_segs(11, ['If you learn ', ('from',), ' a bitter experience, you change how you behave so that it does not happen again ', ('or',), ' so that, if it ', ('will happen',), ' again, you can deal ', ('with',), ' it better.'],
  2, 'happens',
  "▶ 時・条件を表す副詞節の中では?\n③の前にある if から「副詞節」を作るので、「未来のことには現在形」を使うため、will happen ではダメですね。現在形 happens に直します。ちなみに文頭の If も副詞節を作り、この中は「現在形 (learn)」になっています。\n【補足】②or は、2つある so that ～ を並列。\n\n和訳: つらい経験から学べば、同じことが起きないように行動を変えるか、もう1回起きても、より上手く対処できる。",
  'will happen => happens'))
items.append(err_segs(12, ['We ', ('had better',), ' cut ', ('it',), ' out ', ('before',), ' ', ('it',), ' ', ('started',), ' ', ('raining',), '.'],
  4, 'starts',
  "▶ had better に惑わされるな\nbefore から副詞節を作ります。副詞節の中なので現在形 starts に直します。ちなみに、主節 had better「〜したほうがよい」は（助動詞扱いなので）未来を表しますね。ですから①にミスはありません。\n【補足】難関大は、主節に will 以外を使ってくる。\n\n和訳: 雨が降り始める前にそれを切り離したほうがよい。",
  'started => starts'))
items.append(err_segs(13, [('The tall building',), ' ', ('is standing',), ' ', ('in the middle of the city',), ' ', ('where I live',), '.'],
  1, 'stands',
  "▶ 進行形が問われるパターン\n②is standing に注目です。stand は[人]が主語の場合は「中断・再開できる」ので進行形にできます。しかし、今回は The tall building が主語で、「中断・再開できない」ので、進行形にできません。「stand は主語に応じて、進行形にできるときとできないことがある」などと丸暗記しないで大丈夫です。\n【補足】このように5秒ルールを使えば、どんな動詞でも判別できる!\n\n和訳: 私が住んでいる街の真ん中には、高いビルがある。",
  'is standing => stands'))
items.append(build(22, {'type': 'order',
  'q': '日本語の意味になるように、語を並べ替えなさい。ただし1語不要な語がある。\nここ数か月間、物価が急上昇している。',
  'tokens': ['rose','last','sharply','prices','months','risen','the','over','few','have'],
  'ans': ['Prices','have','risen','sharply','over','the','last','few','months'],
  'exp': "▶「ここ数か月間」の時制は?\n日本文「ここ数か月間」とは「数か月前（過去）から現在まで」のことなので、現在完了形を使います。過去形 rose は不要語だとわかります。「ここ数か月間」は、over the last few months「最近数か月にわたって」とします。\n【補足】そのまま英作文でも出そうなので、書けるように!\n\n正解: Prices have risen sharply over the last few months.（不要語: rose）"},
  '「ここ数か月間」の時制は?'))
items.append(err_segs(23, [('By the time',), ' she arrived, the lecture ', ('on',), ' leadership ', ('has started',), ' already, and the room was packed ', ('with',), ' eager students.'],
  2, 'had started',
  "▶ 常に完了形のイメージを!\nBy the time she arrived「到着したときまでには」と、過去の1点までに「講義は（すでに）始まっていた」から、過去完了形を使わないといけません。\n【補足】また By the time の節に過去形が使われています。\n\n和訳: 彼女が到着したときには、もうリーダーシップについての講義は始まっていて、部屋は熱心な生徒でいっぱいだった。",
  'has started => had started'))
items.append(err_segs(24, [('Even though',), ' the singer has been ', ('died',), ' for ', ('nearly',), ' two years, his albums are still ', ('selling',), ' well.'],
  1, 'dead',
  "▶ dead・die・death の品詞は?\n「〜年前に亡くなった」は“S have been dead for ～ years.”と表します。dead は形容詞「死んでいる」です。die「死ぬ」は自動詞なので、そもそも受動態（be died）にはできません。ちなみに death は名詞「死」ですね。\n【補足】④selling は、「売れる」という意味の sell。\n\n和訳: その歌手が亡くなって2年近く経つにもかかわらず、彼のアルバムはまだ売れ行きがよい。",
  'died => dead'))
items.append(build(32, {
  'q': "次の英文の下線部を修正せずに日本語の意味を表すことができる場合は○、修正が必要な場合は×とし、×のときは下線部を書き換える候補として最も適切なものを選びなさい。\n来ていただくには及びません。\nYou <u>must not</u> come over.\n（○のときは「修正不要」を選ぶ）",
  'c': ['○（修正不要）', "don't need", "don't have to", 'may not'], 'a': 2,
  'exp': "答え: ×（don't have to に書き換える）\n▶ must not と don't have to\nmust not は「禁止（～してはいけません）」になってしまいます。日本文「～には及びません」とは「～する必要はありません」ということなので、don't have to を選びます。don't need には直後に to が必要です（もしくは助動詞 need ならば、need not になります）。"},
  "must not と don't have to"))
items.append(build(33, {'type': 'order',
  'q': '日本語の意味になるように、語句を並べ替えなさい。\n彼女がそんなことをしたのには理由があるに違いない。\n[　　　　　　　　] what she did.',
  'tokens': ['to','there','be','a reason','has','for'],
  'ans': ['There','has','to','be','a reason','for'],
  'exp': "▶ have to の2つの意味\n日本文「違いない」から must be ～ を考えます。しかし今回は語群にないので、代用表現の has to be ～ を使います。have to は従来「～しなければならない」しか教えられませんでしたが、must 同様「推量（～にちがいない）」の意味もあり、実際の会話ではよく使われているのです。\n【補足】have to にも「推量」の意味が!\n\n正解: There has to be a reason for what she did."},
  'have to の2つの意味'))
items.append(err_segs(34, ['Near my house there ', ('was used to be',), ' a small park, ', ('where',), ' we ', ('would',), ' often play soccer ', ('until',), ' it got dark.'],
  0, 'used to be',
  "▶ used to を使った表現\n以下の3つを整理しておきましょう。(1) used to 原形「よく～したものだ・昔は～であった」、(2) be used to -ing「～するのに慣れている」、(3) be used to 原形「～するために使われる（to は不定詞の副詞的用法）」\n【補足】used to を使った表現は3つある。\n\n和訳: 私の家の近くにかつて小さな公園があって、私たちはよくそこで暗くなるまでサッカーをしたものだった。",
  'was used to be => used to be'))
items.append(err_segs(35, ['Many citizens ', ('present',), ' at the meeting feel that they ', ("don't ought",), ' to take part ', ('in',), ' the war, ', ('though',), ' it is a ', ('just one',), '.'],
  1, 'ought not',
  "▶ not の位置に注意\nought to ～ の否定形は ought not to ～ です。to 不定詞の前に not を置く感覚です。ちなみに、ought to ～ も should と同じように「(当然) ～すべきだ」と「(当然) ～するはずだ」の2つの意味があります。\n\n和訳: 会議に出席している多くの市民は、たとえ正当なものであっても戦争に参加すべきではないと思っている。",
  "don't ought => ought not"))
write('polaris2_batch01.json', items)
