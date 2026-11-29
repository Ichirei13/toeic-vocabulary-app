from common import *
def direct(id_, heading, body, trans, q, c, a, note=None):
    """Vault の番号が紙面とずれている問題（ID 直指定）。rule.number は元のまま、見出しだけ直す。"""
    c0 = cur()[id_]; rule = dict(c0['rule']); rule['title'] = heading
    exp = circ(f"▶ {heading}\n{body}" + (f"\n【補足】{note}" if note else '')) + f"\n\n和訳: {trans}"
    return {'id': id_, 'th_title': heading, 'rule': rule, 'q': q, 'c': c, 'a': a, 'exp': exp}
items = [
X(170, "ラテン比較級", "空所直後の to に注目です。be preferable to ～「～より好ましい」というラテン比較級の形です。preferable の動詞は prefer で、prefer A to B「B より A が好き」の形をとりますね。", "イブニングパーティーにはカジュアルな格好よりもフォーマルドレスのほうがいいと思う。", ans=1,
  q="I think the formal dress is ------- to the casual one for the evening party."),
X(171, "the 比較級 of the two の形", "空所直後 of the two secretaries に注目です。「2つのうちで～なほう」という場合、“the 比較級”の形になります。この形は高校で習いますが、中学で習った最上級の形 (the 最上級 of the three) が比較級 (the 比較級 of the two) になっただけなんです。", "アマンダのほうが社内の2人の秘書の中では信頼できる。", ans=4),
choice_new(172, "I love him none the less for his fault.\n= ------- his fault, I love him.", ["In spite of","In connection with","Although he does not have","If he does not have"], 0, "none the less for ～「～にもかかわらず」", "the は「その分だけ」という特殊な意味で、for は「理由」を表します。「欠点を理由に (for his faults)、その分だけ (the) 彼を好きじゃなくなる (less) ことはない (none)」➡「欠点はあるけれども (彼が好き)」となります。", "彼には欠点があるにもかかわらず、私は彼が好きだ。"),
X(173, "クジラの構文+比較対象の省略", "後半の文は本来は Money is no less important {than love}. で「矢印2つ」で考えると、(1) no less important「大事じゃない (less) ことはない (no)」➡「超大事」、(2) no ～ than love「愛と同じくらい」で、「お金は愛と同じくらい超大事」となります。", "愛が大切だというのはもちろんだ。そうはいっても、お金もまったく同じくらい大切なのである。", "no less は「超」と考えるのもアリ!", ans=4,
  q="It is true that love is important. Still, money is ------- important.", c=["much","little","no more","no less"]),
X(174, "熟語だって「矢印2つ」", "文脈に合うのは③no less だけで、no less than ～「～も (多くの)」です。no less than a million dollars も「矢印2つ」を向けて考えると、(1) no less「少ないなんて決してない」➡「超多い」、(2) no ～ than a million dollars「100万ドルと同じ」となり、直訳「超多い額だ。それは100万ドルと同じ」➡「100万ドルもする」になります。", "彼らは何て大きい家を持ってるんだ！100万ドルもするに違いないよ。", ans=3,
  q="What a huge house they have! It must be worth ------- than a million dollars."),
direct(2140, "最上級の基本", "「今まで見たすべての試合の中で1番」という文脈から、最上級を選びます。「今まで見たすべての～の中で」という of all the 名詞 I had ever seen は英作文で問われますし、自由英作文で書く機会も多いので、この英文は書けるようにしておきましょう。", "昨夜のサッカーの試合は今まで見た中で1番興奮する試合だった。",
  "Last night's football game was ------- of all the games I had ever seen.", ["more exciting than","the most exciting","as exciting as","such an exciting game"], 1),
direct(2141, "「〇番目」を表すには?", "「1番～だ」は the -est ですが、「〇番目に～だ」には“the 序数+-est”の形で表します。the third largest「3番目に大きい」となります。自由英作文では「地元紹介」がよく出ますが、その際にこういった言い方は重宝するはずです。", "大阪が日本で3番目の大都市だというのは本当ですか？",
  "Is it true that Osaka is the third ------- city in Japan?", ["as large as","large","larger than","largest"], 3),
direct(2142, "実質「最上級」の表現", "比較級 than any other 単数形「ほかのどの単数形よりも～だ」の形です。any は「どれでも」で、「ほかの (other) どれでもいいが (any)、単数名詞よりも～だ」が直訳です。実質「1番」ということですね。比較級の構文ですから、「1 vs. 1」で比べるため、「単数形」になります。④any other mountains はアウトですね。", "日本では、富士山がほかのどの山よりも高い。",
  "Mt. Fuji is higher than ------- in Japan.", ["no other mountain","no other mountains","any other mountain","any other mountains"], 2),
ORD(178, "超ひっかけパターン", "年をとるにつれて、人はへそ曲がりだってわかってきたよ。", "The older I get, [　　　　　　　　　　] of the human mind.",
  ["I'm",'of','more','the perversity','the','aware'], ['the','more','aware',"I'm",'of','the perversity'],
  "日本文と文頭 The older から The 比較級 sv, the 比較級 SV. の形を作ります。この構文のポイントは「まとめて前に出す」です。aware (原級) が more aware (比較級) になり、さらに the がついて「まとめて」前に出します。", "× the more I'm aware of としないように!"),
ORD(179, "クジラ構文の変形パターン", "遊びが人生の目的でないのと同様に、お金は人生の目的ではあるまい。", "Money [　　　　　　　　　　　　　　　] is.",
  ['any','is','life','more','not','of','play','purpose','than','the'], ['is','not','the','purpose','of','life','any','more','than','play'],
  "日本文「…と同様に、～ではない」から、no more ～ than ... を考えます。今回は no ではなく not があるので、no = not ～ any を使って、no more ～ than ... = not ～ any more than ... の形にします。", "古いと思われてるクジラ構文、実は入試頻出!"),
ORD(180, "実質「最上級」の表現", "", "In Japan, people often perform activities in groups, and [　　　　　　　　　　　　　　　　　].",
  ['Japanese people travel','more clearly than','nothing','shows this','the way in which'], ['nothing','shows this','more clearly than','the way in which','Japanese people travel'],
  "語群の nothing と more clearly than を見て、「nothing を主語にして、実質最上級の内容にする文」だと予想しないといけません。the way in which sv「sv する方法・sv の仕方」です。",
  instr="[　]内の語句を並べ替えなさい。（和訳: 日本では、人々はよくグループになって行動している。このことを示している事実として、日本人の旅行の仕方ほど明らかなものはない。）"),
ORD(181, "比較級を使った頻出熟語", "そんな二束三文のがらくたに大金をつぎ込むようなことはすべきでない。ただし1語不要な語がある。", "You ought to [　　　　　　　　　] lots of money on such worthless junk.",
  ['than','to','know','no','spend','better'], ['know','better','than','to','spend'],
  "know better than to ～「～するほどばかじゃない・～しないだけの分別がある」という熟語です。直訳「～することよりも、よく知っている」➡「～するほどばかじゃない・～しないだけの分別がある」となりました。不要語は no です。", "熟語は「直訳」すれば理解できる。"),
]
write('polaris2_batch18.json', items)
