from common import *
items = [
X(355, "tell 型の基本", "told に注目して、tell 人 to ～「人に～するように言う」の形を選びます。tell 型の基本形です (その他の基本形は、tell 人 of ～／tell 人 that ～ ですね)。", "彼は私に部屋で待つように言った。", ans=4,
  q="He told me ------- in the room."),
X(356, "remind の語法", "remind は tell 型の動詞なので、remind 人 to ～「人に～を思い出させる」の形を選びます。", "明日の朝一番に、ベンジャミンに E メールを送るよう私に念押ししてね。", "remind は、of 以外に、that と to もとる。", ans=3,
  q="Please remind me ------- an email to Benjamin first thing tomorrow morning."),
X(357, "受動態のパターン", "convince は tell 型なので、convince 人 that ～「人に～を確信させる・納得させる」の形です。さらに今回はその受動態“人 is convinced that ～”「人は～に納得している」になっています。", "遅かれ早かれ、彼らは私が会議で言ったことが正しかったと納得するだろう。", "tell 型は「受動態」の形でもよく狙われる。", ans=2,
  q="Sooner or later, they will ------- that what I said at the meeting was true.", c=["be convinced of","be convinced","convince","be convincing"]),
X(358, "“V 人 to ～”をとる動詞は?", "空所直後の me to buy に注目です。“V 人 to ～”になっているので、persuade 人 to ～「～するように人を説得する」の形を選びます。persuade は tell 型の動詞です。", "先日、あるセールスマンが新しいコンピューターを買うように私を説得しようとした。", "① retreat「撤退する」、④ applaud「拍手する」", ans=3,
  q="The other day, a salesman tried to ------- me to buy a new computer.", c=["retreat","listen","persuade","applaud","disagree"]),
X(359, "inform の語法は?", "informed に注目です。tell 型の動詞なので、inform 人 of ～「人に～を知らせる」の形を選びます。", "警察は交通事故が起きたと伝えた。", ans=3,
  q="The police informed us ------- the traffic accident."),
X(360, "explain はどう使う?", "空所直前 explain に注目です。say 型なので、explain 物 to 人「物を人に説明する」の形を選びます。“to 人”の部分を押さえておけば、簡単に解けますね。また、物が長いときは explain to 人 物 という形になることもあります。", "あなたがそのカードゲームをするのは今回が初めてだから、ルールを説明するね。", "explain は“to 人”がポイント!", ans=2,
  q="Since this is the first time for you to play the card game, I'll explain -------.", c=["the rules of you","the rules to you","you of the rules","you the rules"]),
X(361, "suggest は要注意!", "空所直前 suggested に注目です。suggest は say 型なので、後ろは“to 人”になります。suggest といえば「that 以下に should 原形／原形がくる」ことが有名ですが (292ページ参照)、このように“to 人”も狙われます。", "先生は彼女に1人で病院に行くように言った。", "suggest が say 型なのは盲点。", ans=4,
  q="My teacher suggested ------- go to see a doctor alone.", c=["her to","her","her that she","to her that she"], a=3),
X(362, "“V to 人 for ～”になるのは…", "空所後の to Miss Suzuki for your rude behavior に注目します。( ) to 人 for ～ の形をとるのは、③apologize です。apologize は say 型と thank 型を兼ねた動詞で、apologize to 人 for ～「人に～を理由に謝る」です。", "君はスズキさんに昨夜の無礼な行いを謝らなければならない。彼女はそれですごく傷ついていたから。", "apologize の語法を覚えよう。", ans=3,
  q="You must ------- to Miss Suzuki for your rude behavior last night because she was very hurt by it."),
]
write('polaris2_batch37.json', items)
