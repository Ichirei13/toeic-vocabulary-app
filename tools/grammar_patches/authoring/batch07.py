from common import *
items = [
X(52, "未来の仮定は?", "主節 Arthur would never change ～ から仮定法を考えます。“If s were to 原形, S would 原形”という未来の仮定のパターンです。", "たとえ太陽が月の周りを回るようなことがあっても、アーサーは決して自分の態度を変えないだろう。", "If the sun were to ～ はお決まりのパターン!"),
X(53, "倒置を見抜こう!", "主節 I wouldn't have given から「仮定法過去完了」を考えます。今回は倒置のパターンで“Had s p.p.”を選びます。もとの文は If I had known that ～ です。", "アレックスがこの企画を完成させるのにこんなに長く時間がかかるとわかっていたら、彼に仕事を割り当てなかったのに。",
  q="------- that Alex would have taken so long to get this project done, I wouldn't have given him the job.", c=["Was it known","Did I know","Have I known","Had I known"]),
choice_new(54, "I would have applied, ------- known yesterday was the deadline.", ["would I","because I have","I have","so have I","had I"], 4, "倒置&後置", "主節 I would have applied から「仮定法過去完了」を考えます。選択肢に“if s had p.p.”がないので、「倒置」のパターンと考え、“had s p.p.”になっているものを選びます。倒置文が、主節の後ろに置かれたパターンです。ちなみに、空所の直前にあるコンマはなくても OK です (実際には、ないほうが多いです)。", "昨日が締め切りだと知っていたら、申し込んだのに。", "「倒置&後置」は長文でも狙われる。"),
choice_new(55, "------- you have any further queries, please feel free to contact us at any time.", ["Could","Might","Should","Would"], 2, "典型的な倒置", "未来の仮定の倒置で、“Should s 原形, please ～”の形です。ちなみに後半は would 原形ではなく、命令文 (please) がくるのもよくあることです。should を使った仮定法は、最新の入試では「前半“倒置”+後半“命令文”」の形でしか出ていないくらいです。", "もしさらに質問がありましたら、いつでもお気軽に当社までご連絡ください。", "Should you ～, please ... はビジネス英語でも多用される。"),
ORD(56, "日本文から仮定法に反応する!", "携帯電話がなければ、われわれの生活はもっと静かであろう。", "If [　　　　　　　　　　　　　　].",
  ['there','mobile','no','would','quieter','our lives','be','phones','were'], ['there','were','no','mobile','phones','our lives','would','be','quieter'],
  "「仮定法過去」の公式通り、“If s 過去形, S would 原形”の形を作れば OK です。ちなみにこの問題の if 節は There is 構文です。この問題のように「携帯電話がなければ」といった文は長文でもよく使われますし、英作文でも重宝するはずです。"),
ORD(57, "if がなくても慌てない!", "彼女の息子が怪我をしたと聞いていたら、容態を尋ねるために彼女に電話しただろうに。", "[　　　　　　] her son was hurt, I [　　　　　　　　] to ask after him.",
  ['called her','had','have','heard','I','would'], ['Had','I','heard','would','have','called her'],
  "語群 would から仮定法を考えます。if がないので倒置だと判断します。仮定法過去完了の倒置“Had s p.p., S would have p.p.”の形にすれば OK です。\n文の完成形: Had I heard her son was hurt, I would have called her to ask after him.",
  instr="2 つの［　］に入る語句を、順に 1 列に並べて文を完成させなさい。"),
ORD(58, "倒置&後置", "あなたの住所を知っていたら、手紙を書くこともできたのですが。", "I [　　　　　　　　　　　　　　].",
  ['address','could','had','have','known','I','written','your','you'], ['could','have','written','you','had','I','known','your','address'],
  "日本文の内容から仮定法だと判断します。語群に if がないので、「倒置」、さらに文頭が“I”なので、「倒置して後置」のパターンです。“S could have p.p. had s p.p.”の形になります。今回はコンマがありませんが、これが普通の形です。こういった問題がパッと解ければ MARCH・国立レベルはクリアできますよ。", "「倒置&後置」のこの文を5回暗唱しておこう。"),
]
write('polaris2_batch07.json', items)
