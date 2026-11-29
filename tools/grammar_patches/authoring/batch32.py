from common import *
items = [
X(307, "形容詞の前にくるのは自動詞", "空所直後には形容詞 open があるので、「自動詞」が入ります。自動詞 lie の過去形 lay を選びます。lie open「開いたままになる」です。④は be to 構文「～することになっている」になって、意味が合いません。", "彼のベッドの側で本が開いたままになっていた。前の晩に眠りに落ちる前に彼はそれを読んでいたのだった。", "形容詞 open は「開いている (状態)」", ans=2,
  q="On the floor beside his bed a book ------- open. He had been reading it before he fell asleep the previous night."),
X(308, "rise と raise の区別", "空所直前 was から、(他動詞 raise の) 過去分詞 raised を選びます (受動態の形)。raise は「上げる」から、「育てる」や「昇進させる」という意味があります。①arose は、arise の過去形です (rise と同じ自動詞)。④risen は自動詞 rise の過去分詞です。自動詞は絶対に受動態になりません。", "ジョージはもっと責任をともなう地位に昇進した。", "難関大では「昇進させる」の raise もよく出る。", ans=2,
  q="George was ------- to a position of greater responsibility."),
X(309, "arise は自動詞", "空所直後には simply because ～ という副詞節があるので、「自動詞」が入ります。自動詞 arise の過去分詞 arisen を選びます。自動詞 arise は、rise と同じ (厳密には違いがありますが) と考えれば入試問題はすべて解けます。arise - arose - arisen と変化も rise と同じパターンです。", "学生が先生の指示に従わなかったというだけの理由で、その問題は生じた。", "rear「育てる」、rouse「起こす」は他動詞。", ans=3,
  q="The problem has ------- simply because the students did not follow the teacher's instructions."),
X(310, "grow up と bring up の区別", "他動詞 bring up ～「～を育てる」が受動態で使われた②が正解です。bring up・raise・rear は「(人を) 育てる」です。grow up「育つ」は自動詞なので、受動態にはなりません (目的語をとらない自動詞は受動態に変えようがありませんね)。", "私は東京で育った。", ans=2,
  q="I ------- in Tokyo.", c=["was grown up","was brought up","raised","reared"]),
X(311, "seat は他動詞", "seat は「他動詞」なので後ろに名詞が必要ですが、空所の後には名詞がありません。そこで受動態の形と考え、過去分詞 seated を選びます。remain seated は、直訳「座らされたままでいる」➡「座ったままでいる」です。", "客室乗務員は次のようにアナウンスした。「安全のため、機体が完全に止まるまでシートベルトをしっかり締めてご着席していてください」", "with your seat belt fastened は、“with OC”「O を C のままで」", ans=2,
  q="A flight attendant announced, “For your safety, please remain ------- with your seat belt fastened until the aircraft has completely stopped.”"),
]
write('polaris2_batch32.json', items)
