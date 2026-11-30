import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from toplevel_common import TL_CHOICE, TL_INPUT, write_tl

# 第 19 講 形容詞（紙面 p.296〜309・解答 p.431〜433・復習テスト解答 p.451〜452）
# ■復習テスト (1)〜(9) は入試問題演習の再掲。(2)(3) は既存 ID 3295・3296 として収録済みのため、
# 記録のキーを守って残し、dup で 3286・3288 の再掲と印を付ける（(3) は紙面では日本文が無いが同じ問題）。
# ほかは登録しない。ポイント【1】(3) の「問」（語順の並べ替え）は解答が無いので登録しない。
FREE_Q = "When are you ------- ?\n「あなたのご都合がいいのはいつですか？」"
FREE_C = ["convenient", "free", "on", "all right"]
FREE_HEAD = "convenient は人を主語にしない → 人が主語なら free"
FREE_BODY = (
    "convenient（都合がよい）は「物事が人にとって都合がよい」という意味で、人を主語にできません（When is it convenient for you? なら可）。"
    "人を主語にして「都合がつく・暇だ」を表すのは (B) free です。(A) convenient は人が主語なので不可、"
    "(C) on・(D) all right は「都合がよい」の意味になりません。"
)
CLOVER_Q = "You can rarely find a ------- clover. If you did, you'd be very fortunate.\n「四葉のクローバーはめったに見つけられない。もし見つけたら，とても運がいい。」"
CLOVER_C = ["four-leaves", "four-leaving", "four-leaf", "four-leafing"]
CLOVER_HEAD = "<数字-名詞> の形容詞は名詞を単数形にする（four-leaf）"
CLOVER_BODY = (
    "数字とハイフンで名詞を前から修飾する形容詞を作るときは、名詞は単数形のままにします（a two-week vacation, a ten-year-old boy）。"
    "「四葉の」は four-leaf なので (C) が正解です。(A) four-leaves は複数形にしているので誤り、"
    "(B) four-leaving・(D) four-leafing は -ing 形で意味をなしません。"
)
NOT_APPROPRIATE = "【不適当なものを選択】空欄に入れるのに不適切なものを 1 つ選びなさい。\n"

items = [
    # ポイント【1】「用法」が狙われる形容詞 — ■入試問題演習 1
    TL_CHOICE(
        "toplevel_ch19_01", 19, 1, 1,
        "The Browns live in a ------- house.",
        ["big, white, two-story", "two-story, white, big", "white, big, two-story", "white, two-story, big"], 1,
        "形容詞の語順: 大小 → 色 → 材料・種類",
        "複数の形容詞を並べるときは、おおむね「主観・大小 → 形・新旧 → 色 → 出所・材料（種類）→ 名詞」の順になり、名詞の性質に近い語ほど名詞の近くに置きます。big（大小）→ white（色）→ two-story（2 階建ての＝家の種類）の順の (A) が正解です。(B)(C)(D) はいずれもこの順番を崩しています。",
        "ブラウンさん一家は大きな白い 2 階建ての家に住んでいます。",
    ),
    TL_CHOICE(
        "toplevel_ch19_02", 19, 2, 1,
        "A: When shall we meet next week?\nB: How about Friday?\nA: Fine. What time?\nB: I would say at lunch time -------.",
        ["if it is convenience for you.", "if you are convenience for you.", "if it is convenient for you.", "if you are convenient for it."], 3,
        "convenient は人を主語にしない — if it is convenient for you",
        "convenient（都合がよい）は人を主語にできず、<it is convenient for 人>（人にとって都合がよい）の形で使います。よって (C) if it is convenient for you が正解です。(D) は人（you）を主語にしているので誤り、(A)(B) の convenience は名詞「便利さ」なので be 動詞の補語として「都合がよい」の意味になりません。",
        "A：来週のいつ会おうか？\nB：金曜日はどう？\nA：いいよ。何時？\nB：都合がよければ，お昼なんかどうでしょう？",
    ),
    TL_CHOICE(
        "toplevel_ch19_03", 19, 3, 1,
        FREE_Q, FREE_C, 2,
        FREE_HEAD, FREE_BODY,
        "あなたのご都合がいいのはいつですか？",
    ),
    TL_CHOICE(
        "toplevel_ch19_04", 19, 4, 1,
        "Some people have a ------- vacation in spring.",
        ["two-week", "two-weeks", "two weeks", "two weeks long"], 1,
        "<数字-名詞> の形容詞は単数形（a two-week vacation）",
        "数字とハイフンで作った形容詞が名詞の前から修飾するときは、名詞は単数形にします。a two-week vacation「2 週間の休暇」となる (A) が正解です。(B) two-weeks は複数形にしているので誤り、(C) two weeks・(D) two weeks long はハイフンが無く、a と vacation の間に入れられません（a vacation two weeks long の語順なら可）。",
        "春に 2 週間の休みがある人もいる。",
    ),
    TL_CHOICE(
        "toplevel_ch19_05", 19, 5, 1,
        CLOVER_Q, CLOVER_C, 3,
        CLOVER_HEAD, CLOVER_BODY,
        "四葉のクローバーはめったに見つけられない。もし見つけたら，とても運がいい。",
    ),
    # ポイント【2】「意味」が狙われる形容詞 — ■入試問題演習 2
    TL_INPUT(
        None, 19, 6, 2,
        "（ ）内の単語を適切な形に直しなさい。\nYou should bring your shoes home from school at the weekend — you're so ( forget ) !",
        "forgetful",
        "forget の形容詞は forgetful「忘れっぽい」",
        "be 動詞 are と副詞 so の後なので、補語になる形容詞が必要です。forget の形容詞は forgetful（忘れっぽい）で、「靴を持ち帰らないと、お前は本当に忘れっぽいね」となります。forgettable（忘れられやすい）と混同しないよう注意します。",
        "週末には学校から家に靴を持ち帰らないと。お前は本当に忘れっぽいね！",
        prompt="適切な形を入力",
    ),
    TL_CHOICE(
        "toplevel_ch19_07", 19, 7, 2,
        "We always try to be ------- of each other's opinions, no matter how much we disagree.",
        ["respective", "respectful", "respecting", "respectable"], 2,
        "まぎらわしい形容詞 respectful「敬意を払う」",
        "respect から派生した形容詞は意味が分かれます。respectful は「（人が）敬意を払う」、respectable は「（尊敬されるほど）立派な」、respective は「それぞれの」です。<be respectful of 〜>（〜を尊重する）で「お互いの意見を尊重する」となる (B) respectful が正解です。(A) respective・(D) respectable は意味が合わず、(C) respecting は前置詞「〜に関して」として使います。",
        "たとえどんなに意見が食い違っても，私たちはいつもお互いの意見を尊重するように努めている。",
    ),
    TL_CHOICE(
        "toplevel_ch19_08", 19, 8, 2,
        "In the cross-country race, Michael and Ben came first and third -------.",
        ["comparatively", "respectively", "comparably", "respectfully"], 2,
        "respectively「それぞれ」（前の順番どおりに対応させる）",
        "respectively は「それぞれ（前に挙げた順番どおりに）」という副詞で、Michael and Ben came first and third respectively で「マイケルが 1 位、ベンが 3 位」と対応させます。よって (B) が正解です。(A) comparatively（比較的）・(C) comparably（同程度に）・(D) respectfully（丁寧に）は意味が合いません。",
        "クロスカントリー・レースでは，それぞれマイケルが 1 位，ベンが 3 位だった。",
    ),
    TL_CHOICE(
        None, 19, 9, 2,
        NOT_APPROPRIATE + "Listening to jazz music always makes me feel -------.",
        ["energetic", "enjoyable", "happy", "relaxed", "sleepy"], 2,
        "enjoyable は「（物事が）楽しい」で人の気分には使わない",
        "<make 人 feel 形容詞> で「人に〜な気分にさせる」なので、空所には人の気分を表す形容詞が入ります。enjoyable は「（物事が）楽しめる・楽しい」という意味で、人を主語にして気分を表すことはできないので、(B) enjoyable が不適切です。(A) energetic（元気な）、(C) happy、(D) relaxed（くつろいだ）、(E) sleepy（眠い）はいずれも人の状態を表せます。",
        "ジャズを聞くといつも，エネルギッシュな／幸せな／リラックスした／眠い気分になる。",
    ),
    TL_CHOICE(
        "toplevel_ch19_10", 19, 10, 2,
        "There were no tickets ------- for Friday's concert.",
        ["useful", "available", "optional", "profitable"], 2,
        "available「（物が）手に入る・利用できる」",
        "available は物について「手に入る・利用できる」という意味で、no tickets available で「手に入るチケットが無い」となります。よって (B) が正解です。(A) useful（役に立つ）、(C) optional（選択の）、(D) profitable（利益が出る）では意味がおかしくなります。",
        "金曜日のコンサートのチケットは 1 枚も手に入らなかった。",
    ),
    TL_CHOICE(
        None, 19, 11, 2,
        "下線部の意味に最も近い語を 1 つ選びなさい。\nAre you <u>available</u> this afternoon?",
        ["helpful", "useful", "sleepy", "free"], 4,
        "人が主語の available は「手が空いている」（＝ free）",
        "available は物なら「手に入る」ですが、人が主語のときは「（人が）手が空いている・都合がつく」という意味になります。Are you available this afternoon? は「今日の午後は空いていますか」なので、最も近いのは (D) free です。(A) helpful（役に立つ）・(B) useful（便利な）・(C) sleepy（眠い）は意味が合いません。",
        "今日の午後は空いていますか。",
    ),
    TL_CHOICE(
        "toplevel_ch19_12", 19, 12, 2,
        "I arrived here early today because the traffic was ------- than usual.",
        ["busier", "heavier", "lighter", "weaker"], 3,
        "traffic は heavy / light で多い・少ないを表す",
        "traffic（交通量）の多い・少ないは heavy / light で表すのがコロケーションです（busy・weak は使わない）。早く着いたのは道がすいていたからなので、「いつもより交通量が少ない」の (C) lighter が正解です。(B) heavier は「混んでいた」となり理由として合わず、(A) busier・(D) weaker は traffic と結びつきません。",
        "いつもより道路がすいていたから今日はここに早く着いた。",
    ),
    # ポイント【3】数量形容詞 — ■入試問題演習 3
    TL_CHOICE(
        None, 19, 13, 3,
        "以下の文に最も近い意味を持つものを 1 つ選びなさい。\nShe knows quite a few of the people who work at the university.",
        [
            "She knows only one or two of the people who work at the university.",
            "She knows very few of the people working for the university.",
            "She knows a large number of the university employees.",
            "She hardly knows any one of the university employees.",
        ], 3,
        "quite a few「かなり多くの」（＝ a large number of）",
        "quite a few は「少しではない」から「かなり多くの」を表す数量の表現で、a large number of と同じ意味です。よって「大学職員をたくさん知っている」の (C) が正解です。(A) only one or two（1、2 人だけ）・(B) very few（ほとんどいない）・(D) hardly any（ほとんど知らない）はいずれも少ないことを表します。",
        "彼女はその大学で働いている人をたくさん知っている。",
    ),
    TL_CHOICE(
        None, 19, 14, 3,
        NOT_APPROPRIATE + "------- eat too much fat and sugar but not enough fruit and vegetables.",
        ["Every people", "Many people", "Most people", "People", "Some people"], 1,
        "every の後は単数名詞 — every people は不可",
        "every は「どの〜も」と 1 つずつ見る語なので、後ろには単数名詞がきて、動詞も単数で受けます。people は複数扱いの名詞なので every people とは言えず、(A) が不適切です。(B) Many people、(C) Most people、(D) People、(E) Some people はいずれも複数扱いで動詞 eat と合います。",
        "脂質や糖質をたくさん摂取するが，果物や野菜を十分に食べない人が多い／人が大半だ／のが普通の人だ／人もいる。",
    ),
    TL_CHOICE(
        "toplevel_ch19_15", 19, 15, 3,
        "------- a car.",
        ["Each of the brothers has", "Each of brothers have", "The brothers each has", "Each brothers have"], 1,
        "<each of the 複数名詞> は単数扱い",
        "<each of the 複数名詞>（〜のそれぞれ）は each が主語なので単数扱いで、動詞は has になります。よって (A) が正解です。(B) は of の後に the が無く、動詞も have で誤り、(C) は主語 The brothers が複数なので has と合わず（The brothers each have なら可）、(D) は each の後が複数形で誤りです。",
        "兄弟たちみんながそれぞれ車を持っています。",
    ),
    TL_CHOICE(
        "toplevel_ch19_16", 19, 16, 3,
        "The street was lined with spectators on ------- side.",
        ["opposite", "both", "two", "either"], 4,
        "<either 単数名詞（side / end / hand）>「両方の〜」",
        "空所の後は単数形の side なので、複数名詞が必要な (B) both・(C) two は使えません。either は直後に side・end・hand など「対になる語」がくると「両方の」という意味になり、on either side で「両側に」となるので (D) either が正解です。(A) opposite は the opposite side（反対側）としないと使えません。",
        "道路の両側には見物者が列をなしていた。",
    ),
    TL_CHOICE(
        None, 19, 17, 3,
        "During the first week of the experiment, the mice were fed ------- three hours.",
        ["no", "few", "most", "every", "whenever"], 4,
        "<every 数字 複数名詞>「〜おきに・〜ごとに」",
        "every は「〜ごとに」の意味で、<every 数字 複数名詞> の形をとると「〜おきに」を表します（every three hours「3 時間おきに」）。every の後に複数名詞がくる例外的な形です。よって (D) every が正解です。(A) no・(B) few・(C) most は「〜おきに」の意味にならず、(E) whenever は接続詞なので後ろに文が必要です。",
        "実験の最初の 1 週間は，マウスは 3 時間おきにエサを与えられた。",
    ),
    TL_CHOICE(
        None, 19, 18, 3,
        "The questionnaire revealed that ------- third student has a car.",
        ["all", "another", "both", "every", "some"], 4,
        "<every 序数 単数名詞>「〜人に 1 人」",
        "every は <every 序数 単数名詞> の形でも「〜ごとに」を表し、every third student で「3 人目ごとの学生」＝「3 人に 1 人の学生」になります。単数名詞 student と単数の動詞 has とも合う (D) every が正解です。(A) all・(C) both は複数名詞に付け、(B) another・(E) some では「3 人に 1 人」の意味になりません。",
        "アンケートでは，3 人に 1 人の学生が車を持っていることが明らかになった。",
    ),
    # ■復習テスト (2)(3)（既存 ID 3295・3296。3286・3288 と同じ問題なので dup 付き）
    TL_CHOICE(
        "toplevel_ch19_20", 19, 19, 3,
        FREE_Q, FREE_C, 2,
        FREE_HEAD, FREE_BODY,
        "あなたのご都合がいいのはいつですか？",
    ),
    TL_CHOICE(
        "toplevel_ch19_21", 19, 20, 3,
        CLOVER_Q, CLOVER_C, 3,
        CLOVER_HEAD, CLOVER_BODY,
        "四葉のクローバーはめったに見つけられない。もし見つけたら，とても運がいい。",
    ),
]

write_tl("toplevel_batch19.json", items)
