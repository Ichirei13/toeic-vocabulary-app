import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from mk import *
def X(number, heading, body, trans, note=None, **extra):
    d = expfix(number, heading, body, trans, note); d.update(extra); return d
items = [
X(14, "過去完了形の感覚", "By the time I came back「帰ってきたときまでには」から過去の1点までに「(すでに) 結論を出していた」わけですから、過去完了形 (had p.p.) を選びます。", "私が東京から帰ってきたときには、彼らは結論を出していた。", "まずは「基準はどこか?」を探す。",
  q="By the time I came back from Tokyo, they ------- to a decision."),
X(15, "before 以下の時制に注目", "before the company filed for bankruptcy「破産申し立てをした、その前に」はすでに株を「売り払った」ということですから、過去完了形を選びます。前半の are は「(過去のことを知って) 今驚いた」だけですね。ちなみに、file for ～「～を申請する」です。", "顧客は、その会社が破産申し立てをする前に、代理店が株を全部売り払ったのを知って驚いている。", "bankruptcy「破産」は長文でも重要!"),
X(16, "未来完了形の感覚", "At the end of next month「来月末」という未来の1点まで「ずっと住んでいる」という内容から、未来完了形 (will have p.p.) を選びます。未来の一時点までの「継続」を表します。", "私たちは来月末で、そこで暮らして3年になる。",
  q="At the end of next month, we ------- there for three years."),
X(17, "by the time 以下に注目", "by the time you finish ～「～を終えるまでには」から、未来の1点までに「映画が終わっている」と考えて、未来完了形を選びます。「時・条件を表す副詞節の中では未来形の代わりに現在形」なので、現在形 finish は未来のことを表しています。", "君がその大きな入れ物に入ったポップコーンを食べ終える頃には、映画は終わっているだろう。"),
X(18, "現在完了形の感覚", "for the last two weeks「ここ2週間」から、現在完了形を選びます。has been broken で「ずっと壊れている (継続)」となります。", "水道管がここ2週間壊れたままだ。"),
X(19, "since の考え方を変えよう!", "since last April「4月からずっと今まで」から現在完了形を選びます (since は「～以来」ではなく、「～以来ずっと今まで」と考えたほうが役立ちます)。「ずっと～している」という「継続」の用法では、原則として現在完了進行形 (have been -ing) を使います (もちろん進行形にできない動詞は have p.p. のままで OK です)。", "私たちはこの前の4月からこの企画に取り組んでいる。私たちはそれを今月末までに完了させたいと思っている。", "since は「～以来ずっと今まで」",
  q="We ------- on this project since last April. We hope to complete it by the end of this month."),
X(20, "「時が過ぎる」という慣用表現", "It has been 年月 since ～. のパターンです。ages は「長い間」という意味です。本来、since があるので has been を使いますが、「時間の It is」と混同して It is 年月 since ～. も許容され、it is ages since ～ となることもあります。", "僕は日本に、ケイコはオーストラリアに住んでいるので、彼女ともう長らく会っていない。また連絡を取るのが待ち遠しい。", "What with A and B「A や B の理由で」",
  q="What with me living in Japan, and Keiko living in Australia, it ------- her, though I can't wait to get back in touch.",
  c=["has been ages since I saw","is ages that I didn't see","was ages since I saw","was ages that I haven't seen"]),
X(21, "「行ったことがある」をどう表す?", "文末 before「以前」に注目です (この before は副詞です)。have been to ～「～へ行ったことがある (経験)」を使います。①は he が意味不明ですね。ちなみに have been to ～ には「～へ行ってきたところだ (完了)」の意味もあります。", "X：この夏休みはどこに行こうか？　Y：うーん、時と場合によるけど。今まで青森に行ったことはある？",
  q="X: Where shall we go this summer vacation?\nY: Well, that depends. ------- to Aomori before?"),
]
write('polaris2_batch03.json', items)
