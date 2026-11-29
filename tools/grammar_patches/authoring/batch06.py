import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from mk import *
def X(number, heading, body, trans, note=None, **extra):
    d = expfix(number, heading, body, trans, note); d.update(extra); return d
def ORD(number, heading, jp, frame, tokens, ans, body, note=None, extra_tail=''):
    q = f"日本語の意味になるように、語句を並べ替えなさい。\n{jp}\n{frame}"
    exp = f"▶ {heading}\n{body}" + (f"\n【補足】{note}" if note else '') + f"\n\n正解: {' '.join(ans)}{extra_tail}"
    return build(number, {'type':'order','q':q,'tokens':tokens,'ans':ans,'exp':circ(exp)}, heading)
items = [
ORD(44, "「〜したに違いない」を表すには?", "彼女は、車のドアの鍵をかけ忘れたに違いない。", "[　　　　　　　　　　].",
  ['must','door','car','left','the','unlocked','she','have'], ['She','must','have','left','the','car','door','unlocked'],
  "日本文「かけ忘れたに違いない」から must have p.p. を作ります。今回は“leave OC”の形を使って、left the car door unlocked とします (この leave OC は頻出表現で、260ページでまとめます)。最初は must have unlocked と書いてしまっても left が余るので、そこで発想を変えられれば解けますね。", "leave the door unlocked「ドアの鍵をかけ忘れたままにする」"),
err_segs(45, ['The man you ', ('met',), ' last week can’t ', ('be',), ' Bill ', ('because',), ' he was ', ('travelling',), ' in China.'],
  1, 'have been',
  "▶ can't be は「今の予想」\nlast week や was から「過去」の話ですが、can't be「はずがない」のままだと「今の予想」になってしまうので、「過去への予想」を表す can't have p.p.「～だったはずがない」に直します。\n\n和訳: あなたが先週会った人はビルだったはずがない。なぜなら、彼は中国に旅行していたのだから。",
  'be => have been'),
ORD(46, "had better not でいいのか?", "風邪をひかないように気をつけたほうがいい。", "You [　　　　　　　　　　] catch cold.",
  ['be','to','better','not','careful','had'], ['had','better','be','careful','not','to'],
  "日本文「風邪をひかないように」は not to catch cold です (to ～ の否定形は not to ～ です)。選択肢を見て、つい had better not be careful にしてしまったかもしれませんが、「注意しないほうがいい」となってしまいます。こういったミスを克服することで、確実にレベルが上がっていきますよ。"),
ORD(47, "cannot を使った熟語", "車を運転するときには注意しすぎることはない。", "You [　　　　　　　　　　　　　　].",
  ['be','drive','you','cannot','a car','too','when','careful'], ['cannot','be','too','careful','when','you','drive','a car'],
  "cannot[can't] ～ too ... で「いくら…してもしすぎることはない」という熟語です。too は「あまりに～すぎる」で、直訳は「あまりに注意しすぎることはありえない」です。"),
choice_new(48, "I would study more if I ------- more time.", ["had","have had","will have","would have"], 0, "助動詞の過去形に反応しよう", "I would study more から、「仮定法過去」の公式通り、“if s 過去形”にします。正解の had は一般動詞 have の過去形です (had p.p. と混同しないように注意してください)。", "もっと時間があればもっと勉強するのになあ。", "過去形 had を使って、had p.p. と混乱させる問題。"),
X(49, "仮定法過去完了の公式", "If this regulation had been implemented から、「仮定法過去完了」の公式通り、主節を“S would have p.p.”にします。implement「施行する」は、法学部受験者はぜひ押さえたい単語です (この問題は法学部で出ています)。", "もしこの規制がもっと早くに施行されていたら、かなり違っていただろう。", "単語を難しくして、公式に気づきにくくしているだけ。",
  q="If this regulation had been implemented earlier, it ------- made a huge difference."),
X(50, "仮定法過去完了+仮定法過去", "If she had not taken over ～ から、「仮定法過去完了」の公式かと思いきや、文末に now があります。前半が仮定法過去完了、後半が仮定法過去という「混合文」なので、④would be が正解です。", "スーはジョンと結婚しなかったことを後悔している。もしスーが父親の仕事を継いでいなかったら、彼女は今頃彼と幸せな生活を送っているだろうに。",
  q="Sue regrets not having married John. If she had not taken over her father's business, Sue ------- leading a happy life with him now."),
X(51, "仮定法の目印は?", "she would not be ～ から、仮定法過去の公式を考え、つい①did not leave を選んでしまいそうですが、if 節には yesterday があります。これも混合文です。このように、難関大では if 節の中が問われる珍しいパターンも出ます。", "もし彼女が昨日そこを発っていなければ、彼女は今ここにいないだろう。",
  q="If she ------- there yesterday, she would not be here now."),
]
write('polaris2_batch06.json', items)
