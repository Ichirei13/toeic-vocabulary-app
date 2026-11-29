from common import *
items = [
X(282, "traffic は数える?", "traffic「交通量」は数えない名詞なので、a や複数の s は不要です。また、「交通量が多い」には heavy を使います。「交通量が重いのでなかなか車が進まない」イメージです。最近は、自動車の話や都市問題が長文でも英作文でも出るので、この文を書けるようにしておきましょう。", "都心ではいつも渋滞が起きている。", "「都心はいつも渋滞だ」を英作文しよう。", ans=2, c=["a heavy traffic","heavy traffic","heavy traffics","the heavy traffics"],
  q="There is always ------- in the city center."),
X(283, "「数量形容詞」は名詞で判断する", "空所直後 homework「宿題」は、目に見えないので数えません。③less と④least に絞れますが、後ろに than があるので、比較級 less を選びます。", "私はスミス先生が好きだ。彼が私たちに出す宿題はほかの先生より少ないのだ。", ans=3, c=["few","fewer","less","least"],
  q="I like Mr. Smith. He gives us ------- homework than the other teachers."),
X(284, "可算・不可算に注意", "空所後の people は「可算名詞」なので、a large number of ～「たくさんの～」を選びます。a large amount of ～「たくさんの～」は「不可算名詞」に使います。", "この歌手のコンサートにはいつも多くの人が集まるから、チケットを手に入れられたらいいなと思う。", "number は「数」、amount は「量」!", ans=2,
  q="I hope we can get tickets, because this singer's concerts always attract a large ------- of people."),
X(285, "people は可算名詞だから…", "空所直後 people は「可算名詞 (person の複数形)」なので、quite a few ～「たくさんの～」を選びます。quite a few は「すごくある」➡「たくさん」でしたね。quite a little ～ と quite a bit of ～「たくさんの～」は不可算名詞に使います (bit には of も必要)。some は可算・不可算両方 OK です。", "事故のせいでとても多くの人々の到着が遅れそうだ。", "quite a bit of ～ は新傾向で今後出題が増えるかも。", ans=2,
  q="Quite a ------- people are going to arrive late because of the accident."),
X(286, "“3つの e”は単数扱い", "空所直後 store は単数形なので、「単数扱い」する③Every を選びます。3つの e (each／every／either) は「単数扱い」ですね。ほかの選択肢はすべて、後ろに複数形がきます。", "この地域のすべてのお店は、1年に2回セールをする。", ans=3,
  q="------- store in this area holds a sale twice a year."),
X(287, "単数扱いする単語は?", "動詞 is から、主語は「単数扱い」なので、②Each を選びます。each of us is では、each (of us) is という感覚です (of us は each の説明にすぎないので、us 自体は複数形です)。", "私たちはそれぞれその会議に出席する予定だ。", "“3つの e”では動詞が決め手になることも。", ans=2,
  q="------- of us is supposed to attend the meeting."),
X(288, "either の応用", "空所直後 side という単数形に注目して、②either を選びます。ちなみに、この either は「どちらか」ではありません。either の後ろにペア (side など) がくると、「両方」という意味になります (単数形がくるということは変わりません)。either side で「両側」です。both を使えば both sides になります。", "通りの両側に食べ物の屋台が多くある。", "either＋ペアの和訳に注意。", ans=2,
  q="There are many food stands on ------- side of the street."),
X(289, "every の応用問題", "every 20 minutes「20分ごとに」となります。every の後は単数形がくるのが原則ですが、この“every 基数+複数”「数字ごとに」では「数字+複数形」を1セット (単数) と考えるので、OK となります。ここでは「20分1セットで、その都度 (every)」という感覚です。", "ピークを過ぎた時間帯では、電車は20分ごとにやってくる。", ans=3,
  q="At off-peak times, trains come ------- 20 minutes."),
]
write('polaris2_batch29.json', items)
