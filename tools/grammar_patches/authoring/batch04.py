import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from mk import *
def X(number, heading, body, trans, note=None, **extra):
    d = expfix(number, heading, body, trans, note); d.update(extra); return d
items = [
X(25, "強い拒絶の would", "後半の「夫が何度言っても」から、would not「絶対に～しようとしなかった」とします。100% の would に、not がついて「100% 絶対にしなかった」となります。ちなみに、told her to の to は「代不定詞」といって、後ろに「原形」が省略されています (give up gambling の省略)。", "夫が何度言っても、彼女はギャンブルをやめようとしなかった。",
  q="She ------- not give up gambling, although her husband told her to a hundred times.", c=["must","has","should","would","ought"], a=3),
X(26, "might ≒ may !", "前半「行けるか確かじゃない」から、might「かもしれない」を選びます (might ≒ may でしたね)。make it「都合がつく」という熟語です。④will は「100% 必ず～する」なので文脈に合いません。", "私はそのパーティーに行けるかどうかわからない。何とか行けるかもしれないし、行けないかもしれない。", "will を「～だろう」なんて覚えてると④にひっかかる。",
  q="I am not sure if I can go to the party. I ------- make it."),
X(27, "must の過去形は?", "My parents were poor から「過去」の話です。must には過去形がないので、had to ～で代用します (have to ～の過去形)。①must have left「～だったにちがいない (過去への予想: 36ページ)」は文脈に合いません。", "私の親は貧乏だったので、私は16歳で学校を辞めなければならなかった。",
  q="My parents were poor, so I ------- school when I was 16.", c=["must have left","must have had to leave","had to leave","had to have left"]),
X(28, "can't be「はずがない」に注目", "2文目 That can't be right.「それが正しいなんてありえない」から、has gone to ～「～へ行ってしまった (今ここにはいない)」の形にします。① has been to ～ は「～へ行ったことがある・行ってきたところだ」の場合、共に「今はここにいる」ことになります。", "エブリン：昨夜図書館でラファエルを見たと思う。　マテオ：そんなはずはないよ。彼はパラグアイに行ってるんだから。",
  q="Evelyn: I think I saw Raphael last night at the library.\nMateo: That can't be right. He ------- to Paraguay."),
X(29, "過去と現在の「対比」を表すのは?", "「今は吸っていないけど、昔は吸っていた」という「過去と現在の対比」になるものを選びます。「対比」を表せるのは①used to be です。そもそも、would は「過去の状態」を表せないので、③would be はアウトです。", "私のおじは、今はまったくタバコを吸わないが、昔はヘビースモーカーだった。", "would + 動作動詞で「過去の習慣」",
  q="My uncle doesn't smoke at all, but he ------- a heavy smoker."),
X(30, "「過去の習慣」を表す would", "when she was a child「彼女が子供の頃」から「過去」を表すものを選びます。would も will と同じように「100% 必ず～した」という意味ですが、「365日～した」なんてことはあまりないので、実際には often や sometimes がくっつくのが普通です。", "彼女は子供の頃、私達によく会いに来ていた。", "空所直後の often や sometimes に注目!",
  q="She ------- often come to see us when she was a child."),
build(31, {'type': 'input',
  'q': "次の日本文が表す英文にするために、空所に「s で始まる単語」を書きなさい。\nここで食べるのは、問題ないはずです。\nEating here ------- be no problem.",
  'ans': 'should', 'prompt': 's で始まる単語を入力',
  'exp': "▶「推量」の should\n日本文「問題ないはず」から should を入れます。should の核心は「当然」で、そこから「(当然) ～すべきだ」「(当然) ～するはずだ」の2つの意味があります。should は「べき」という意味ばかりにとらわれてしまうので、推量の should には特に注意してください。\n\n正解: should"},
  "「推量」の should"),
]
write('polaris2_batch04.json', items)
