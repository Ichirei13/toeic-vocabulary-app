from common import *
items = [
X(195, "scarcely は否定語", "scarcely「ほとんど～ない」は否定の意味なので、“not ～ any = no”の発想から anyone を選びます。このように not に限らず「否定語」の後ろには any がきます。ちなみに、not ～ any の語順 (any ～ not はアウト) が出ることもあります。", "会社には、警報機が鳴ったときに自分たちが何をするのかわかっている者はほとんどいなかった。", "scarcely[hardly]+any が狙われる!", ans=3,
  q="Scarcely ------- in the office knew what they were supposed to do when the alarm went off."),
X(196, "not ～ either = neither", "空所後 Let's get hamburgers! から、中華も和食も否定しています。よって全体否定 not ～ either「(2つのうち) どちらも～ない」を選びます。“not ～ either = neither”と考えてください。", "A：今夜は中華料理屋と和食料理屋のどっちに行きたい？　B：どちらも好きじゃないなあ。ハンバーガーを買おうよ！", "“not ～ either = neither”", ans=4, a=3,
  q="A: Do you want to go to a Chinese or Japanese restaurant tonight?\nB: I -------. Let's get hamburgers!"),
X(197, "部分否定", "後半の judging from the one I have read から、「1冊は読んだ」ので、haven't read both of his novels「2冊とも読んだわけではない」と、「部分否定」の形にします。“not+全部”で「部分否定」です。", "私は彼の小説を2冊とも読んだわけではないが、そのうち読んだ1冊から判断すると、彼はとても将来有望な作家だと思う。", "“not+全部”=部分否定!", ans=2,
  q="I haven't read ------- of his novels, but judging from the one I have read, I think he's a very promising writer."),
X(198, "not を使わない否定", "the last 名詞 to ～「最も～しそうにない名詞だ」の形です。今回は to ～ の代わりに関係詞がきた形で、the last person (whom) we can trust です。「私たちが信用できるランキングで last」➡「1番信用できない」ということです。", "ビルは約束を守ったことがない。彼は私たちが決して信用できない人間だ。", "last は「○○ランキングでラスト」と考える!", ans=2,
  q="Bill has never kept his promises. He is the ------- person we can trust."),
choice_new(199, "This explanation is <u>far from</u> clear.\n（下線部に最も近い意味を表す選択肢を1つ選びなさい。）", ["almost","always","very","hardly"], 3, "far from の言い換え", "far from ～ は直訳「～からほど遠い」➡「決して～ではない」となりました。これに近いのは hardly「ほとんど～ない」です。", "この説明はまったくわかりやすくない。"),
X(200, "「まだ～してない」はどう表す?", "have yet to ～「まだ～してない」の形です。have to「～しなければいけない」の真ん中に yet が割り込んで、have (yet) to ～「(まだ) ～しなければいけない状態」➡「まだ～していない」となりました。", "その若い俳優はかなり素質があるが、本格的な演技はまだ身に付いていない。", ans=3,
  q="The young actor has great potential but ------- about serious acting."),
X(201, "修辞疑問", "Who would have thought of ～? の直訳は「いったい誰が～を思いついただろうか」➡「誰も思いつかなかった」となります。英語では「修辞疑問」と言いますが、古文の「反語」と同じです。", "誰もそんな考えを思いつかなかっただろう。", ans=3,
  q="Who would have thought of such an idea?\n= ------- would have thought of such an idea."),
choice_new(202, "They were not in the ------- anxious about it.", ["all","last","latest","least"], 3, "否定の強調", "not in the least「少しも～ない」という表現になります。直訳は「1番少しにおいて (in the least) も、～でない (not)」と、「否定を強調する」働きがあります。ほかに by no means「少しも～ない」も、否定を強調します。", "彼らはそれについてまったくもって心配していなかった。"),
]
write('polaris2_batch20.json', items)
