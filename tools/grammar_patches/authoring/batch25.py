from common import *
items = [
X(244, "「今何時?」を表すには?", "Do you have the time?「今、何時ですか？」に対する返答を選びます。the は「共通認識」で、the time は「共通認識できる時間」➡「今の時刻」なので、Do you have the time?「今現在の時刻を所有してる？(してたら教えて)」となります。", "A：今お時間わかりますか？　B：いいえ、時計を持っていないんです。", "the は「共通認識」", ans=3, a=2,
  q="A: Do you have the time?\nB: No, I don't have -------.", c=["fun","time","a watch","any space"]),
X(245, "the の感覚", "a は「正体不明」なもの、the は「共通認識」できるものにつけます。今回は「(あのコーヒーショップで出される) コーヒー」なので、2人で共通認識できるため、the がつきます。", "X：あのコーヒーショップに行かない？　Y：いいね。あそこで出されるコーヒーはおいしいんだよ。", ans=3, a=2,
  q="X: Shall we go to that coffee shop?\nY: Yes, ------- they serve is delicious.", c=["coffee","a coffee","the coffee","coffees"]),
X(246, "「卵の食べかす」を表すには?", "“egg”と素の状態で使うと、卵の「量」になります (ここでは「卵の黄身」)。①a few eggs「複数の卵」、②an egg「1個の卵」、④some eggs「複数の卵」ですから、卵が丸々ネクタイにくっついていることになってしまいます。", "ネクタイに卵がついてるよ。朝ごはん、目玉焼きだったの？", ans=3, c=["a few eggs","an egg","some egg","some eggs"],
  q="You've got ------- on your tie. Did you have fried eggs for breakfast?"),
X(247, "目に見えないものは…", "information「情報」は、「目に見えない (ので具体的な形がイメージできない)」ため数えません。よって、可算・不可算どちらにも使える a lot of が正解です。その他の選択肢はすべて「可算名詞」にしか使えません。ちなみに、①quite a few「たくさんの」は形容詞 (215ページ) で解説します。", "このプロジェクトの情報がもっと必要だ。", "情報系 (information・news・advice) は数えない。", ans=3, c=["quite a few","many","a lot of","several"],
  q="We need ------- information about this project."),
X(248, "不可算名詞 news", "news「知らせ」は、「目に見えない」ので数えません。よって、不可算名詞に使う little を選びます。残りの選択肢 (a・few・a few) は可算名詞にしか使えません。", "彼からほとんど便りがなかった。", ans=4, a=3, c=["a","few","a few","little"],
  q="We have had ------- news from him."),
X(249, "homework は目に見える?", "homework「宿題」は、「目に見えない」ので数えません。あくまで「本」が見えるのであって、「宿題」自体は目に見えないという発想です。よって、a や複数の s はつきません。", "私は家に着いてすぐに宿題の一部をやった。", "宿題も仕事も「見えない」というのが英語の発想。", ans=1,
  q="I did some of ------- as soon as I got home.", c=["my homework","homeworks","a homework","my homeworks"]),
X(250, "oil は切っても OK だから…", "oil「石油」は、「切っても OK」なものなので数えません。よって、①a little と③little に絞れますが、文脈から③little「ほとんど～ない」が適切です。②few は可算名詞に使います。", "日本には石油がほとんどないので、その結果、ほぼ全てを輸入に頼っている。", ans=3, c=["a little","few","little","small"],
  q="Japan has ------- oil and therefore is almost entirely dependent on imports."),
X(251, "furniture は「家具ひとまとめ・一式」", "furniture はもともと「ひとまとめ」なので、数えません。②と④に絞れますが、文脈に合うのは、②a piece of furniture「1つの家具」です。a piece of ～「1つの～」は furniture や advice を数えるときに使う表現です。", "正直に言うと、最近私は自分のクラスの先生についてあまり考えたことがなかった。それはまるで、彼が学校にある1つの備品のようなものだった。", "furniture は「家具ひとまとめ」", ans=2, c=["a furniture","a piece of furniture","furnitures","much furniture"],
  q="To be honest, in those days, I never thought much about our class teacher, as if he had been ------- belonging to the school."),
X(252, "bread はどう数える?", "bread「パン」は、「切っても OK」なので数えません。a loaf of bread「パン1個 (1斤)」という形にします。loaf は「ロウフ」と読みます。ちなみに loaf を1枚ずつに切ると、a slice of bread「パンひと切れ」や、a piece of bread「パン (の小さい) 1個」になります。", "買い物に行ったらパンを1斤買うのを忘れないでね。", ans=3,
  q="Don't forget to buy a ------- of bread when you go shopping."),
X(253, "friend は何人必要か?", "make friends with ～「～と友達になる」という熟語です。日本語の世界では「目の前の新しい友達が1人いるだけ」ですが、英語の世界では「自分自身も含めて、この世に2人の友達が生まれた」という発想から、friends になります。", "彼女はクラスの全員と友達になろうとした。", ans=3,
  q="She tried to ------- friends with everyone in the class."),
]
write('polaris2_batch25.json', items)
