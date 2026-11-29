from common import *
items = [
X(408, "for と相性がいいのは?", "空所直後 for に注目して、hope for ～「～を望む」の形にします。①expected は expect 人 to ～ の形、④thought は think 型なので、think of ～／think that ～ の形です。ちなみに今回選択肢にはないですが、× want for ～ の形はとらないという点も重要です。", "ビルは試合に勝てるか自信がなかったが、指を組んで祈りベストを尽くせるよう願った。", "hope と want は仲が悪い!", ans=3,
  q="Bill was not sure if he would win the game, but he crossed his fingers and ------- for the best."),
X(409, "「疑う」の識別", "suspect と doubt の識別がポイントです。後半「ピーターはとても正直な男」から、「嘘をつくとは思わない」と予想します。suspect = think で、doubt = don't think なので、doubt「～でないと思う」を選びます。", "ピーターはとても正直な男なので、彼が見たものについて嘘をついたとは思わない。", "suspect と doubt は「think を使って」考える!", ans=1,
  q="I ------- Peter lied about what he had seen because he is such an honest man."),
X(410, "appreciate の語法", "appreciate it if ～「もし～していただけたらありがたいのですが」の形です。感謝する行為を it と漠然と言っておいて、その後に if 以下で詳しく述べるわけです。", "アドバイスをしていただけませんか？＝アドバイスをしていただけるとありがたいのですが。", "会話でも便利な I'd appreciate it if ～", ans=3,
  q="Could you give me some advice?\n= I'd ------- it if you'd give me some advice."),
X(411, "worth は「前置詞」", "空所直前 worth に注目します。worth は「前置詞」なので、後ろには名詞がきます。動名詞 reading を選んで、be worth -ing「～する価値がある」の形にすれば OK です。worth は辞書によっては「形容詞」と書いてありますが (考え方により異なるだけです)、前置詞と考えたほうが絶対に理解しやすいです。", "この教育に関する記事は読む価値がある。", "be worth -ing は、たまに be も問われる。", ans=1,
  q="This article on education is worth -------."),
choice_new(412, "Students might <u>hit on</u> some ideas the teacher had not thought of.\n（下線部に最も近い意味を表すものを選択肢から1つ選びなさい）", ["keep in mind","come up with","think over","leave behind"], 1, "「思いつく」をどう言う?", "英文は、人 hit on 考え「人が考えを思いつく」なので、人 come up with 考え「人が考えを思いつく」を選びます。ほかの選択肢は、①keep in mind「覚えておく」、③think over「～について熟考する」、④leave behind「～を置き去りにする」という意味です。", "生徒たちは先生が思いつかなかったような考えを思いつくかもしれない。"),
ORD(413, "occur を使った「思いつく」は?", "僕の言葉が彼女を傷つけるなんて思いもしなかった。ただし1語不要語がある。", "[　　　　　　　　　　　　　　　　　　　　　　].",
  ['never','feelings','occurred','it','me','injured','might','words','my','her','to','that','hurt'], ['it','never','occurred','to','me','that','my','words','might','hurt','her','feelings'],
  "仮主語 it、真主語 that ～ を使って、“It occur to 人 that ～”「～という考えが人の心に浮かぶ」の形にします。that 節中の動詞は、助動詞 might があることから、原形 hurt を使います (injured は過去形なのでダメですね)。不要語は injured です。", "occur を使った「思いつく」"),
ORD(414, "spend の語法", "私は昨夜5時間かけて宿題を済ませた。", "I [　　　　　　　　　　　　　　　　] night.",
  ['doing','last','five hours','my','spent','homework'], ['spent','five hours','doing','my','homework','last'],
  "spend に注目して、spend 時間 -ing「～して時間を過ごす」の形にします。今回のように、-ing の前では前置詞 in/on が省略された形で使われることがほとんどです。", "spend 時間 -ing、spend お金 on 物"),
ORD(415, "accuse の語法", "彼は学生が期末テストでカンニングをしたと非難した。", "He [　　　　　　　　　　　　　　] the final examination.",
  ['accused','cheating','his','of','student','on'], ['accused','his','student','of','cheating','on'],
  "語群 accused に注目して、accuse 人 of ～「人を～で非難する」の形にします (この of は「～に関して」です)。cheat は「ずるをする・カンニングする」という意味です。", "「責める」のまとめ: accuse 人 of ～ / blame 人 for ～ / charge 人 with ～"),
]
write('polaris2_batch42.json', items)
