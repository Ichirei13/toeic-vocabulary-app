import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from mk import *
def X(number, heading, body, trans, note=None, **extra):
    d = expfix(number, heading, body, trans, note); d.update(extra); return d
items = [
X(36, "「〜だったにちがいない」を表すには?", "must have p.p.「～だったにちがいない」の形にします。④would have happened だと仮定法「起きただろうに (実際は起きなかった)」になってしまいます。①could have happened は仮定法以外に「～した可能性がある」にもなりますが、「救急車が来ている」から考えると、弱気すぎる発言になってしまいます。", "救急車が来るよ！　近くで何かあったにちがいない。", "選択肢①と④のことも考えられれば上級者!",
  q="There's an ambulance coming! Something ------- have happened in the neighborhood."),
X(37, "「後悔」を表すには?", "空所直後 have mentioned から“助動詞 have p.p.”の形です。「もっと早く言わなくてごめん」＝「もっと早く言うべきだったのに」という、「過去への後悔」と考え、should have p.p. の形にします。①ought は ought to have mentioned の形です。", "もっと早く言わなくてごめんね。＝もっと早く言っておくべきだったね。",
  q="I am sorry I didn't mention it earlier.\n= I ------- have mentioned it earlier."),
X(38, "「イヤミ」を表すには?", "2文目 It's worth a fortune「値打ちがある」から、「売るべきではなかったのに」と考えます。should not have p.p.「～すべきではなかったのに」です (この問題では not の代わりに never が使われています)。", "あの漫画売らないほうがよかったのに！　今すごく値打ちがあるんだよ！", "否定文のときは確実に「後悔・イヤミ」",
  q="You ------- never have sold that comic book! It's worth a fortune now!", c=["could","would","should","might"]),
X(39, "might have p.p.", "They は (1文目) his books です。「本は送られる」という受動関係なので、③have been sent「送られた」が正解です。might have p.p. = may have p.p.「～だったかもしれない」です。", "ジェイソンはまだ本を受け取っていない。間違った住所に送られてしまったのかもしれない。",
  q="Jason hasn't received his books yet. They might ------- to the wrong address."),
X(40, "may well の「推量」の意味", "may well「すごく～かもしれない」➡「きっと～だろう」となります。may well は「～するのももっともだ」ばかり強調されますが、今回のように「きっと～だろう」のほうが難関大では出ます。ほかの選択肢の形は無視して OK です。", "サッカーはおそらく世界で一番人気があるスポーツだが、アメリカでは野球のほうが人気がある。",
  q="Soccer ------- be the world's most popular sport; however, baseball is more popular in the US."),
X(41, "had better は助動詞扱い", "had better は「助動詞扱い」で、直後に原形がきます。had better は「～したほうがよい」と訳されることが多いのですが、実際には「～しないと知らないよ」という「命令・脅迫」のニュアンスを持つこともあります。", "旅行者は、休暇シーズンに飛行機で旅行に行きたいなら早いうちに予約をしたほうがいい (そうしないと後で大変だよ)。",
  q="Travelers ------- their reservations early if they want to fly during the holiday seasons."),
X(42, "not の位置は?", "“had better not 原形”の形にします。意味は「～しないほうがよい」となります。ちなみに、company は「いっしょにいること・つきあい」です。大学生の言う「コンパ (company)」とは「みんなでいっしょにいる (いっしょに飲み食いする) こと」が本来の意味です。", "彼とは付き合わないほうがいいよ。"),
X(43, "助動詞の need", "助動詞 need を使って、“need not 原形”の形にします。空所直後に原形 worry があるので、①aren't、②haven't はアウト、④wouldn't「どうしても～しなかった (過去の拒絶)」は文脈と合いません。", "君はそんなに心配する必要はないよ。彼女はきっと大丈夫だよ！", "助動詞 need は否定文・疑問文でだけ使う。",
  c=["aren't","haven't","needn't","wouldn't"]),
]
write('polaris2_batch05.json', items)
