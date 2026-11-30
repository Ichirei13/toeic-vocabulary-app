import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from toplevel_common import TL_CHOICE, TL_INPUT, TL_ORDER, write_tl

# 第 15 講 比較⑴（紙面 p.242〜253・解答 p.418〜420・復習テスト解答 p.451〜452）
# ■復習テスト (1)〜(4) は入試問題演習の再掲なので登録しない。(5) は既存 ID 3226 として収録済みのため
# 記録のキーを守って残し、dup で 3225 の再掲と印を付ける。(6) は再掲ではないので新規に登録する。
ORDER_JP = "日本文に合うように，[ ]内の語句を並べかえて正しい英文を完成させなさい。"
NEVER_BETTER_Q = "“How are you?” — “------- !”"
NEVER_BETTER_C = ["Never better", "Better never", "Better much", "Much never"]
NEVER_BETTER_BODY = (
    "<never 比較級> は直訳「決してより〜ではない」から「最高に〜」を表します。Never better! は I have never been better. の省略で、"
    "比較対象（than now）が省略された形です。「今より良かったことはない」＝「今が最高に元気だ」となるので (A) Never better が正解です。"
    "(B) Better never は語順が逆で意味をなさず、(C) Better much・(D) Much never も英語として成り立ちません。"
)

items = [
    # ポイント【1】原級（as 〜 as）の基本 — ■入試問題演習 1
    TL_CHOICE(
        "toplevel_ch15_01", 15, 1, 1,
        "The committee did not think that Mike was quite as qualified for the scholarship as the successful candidate -------.",
        ["did", "does", "was", "would"], 3,
        "as 〜 as の後ろは前半と同じ形（代動詞は be 動詞 was）",
        "as 〜 as の比較では、後ろの as の後に前半と同じ形が省略されて続きます。前半は Mike was (qualified) なので、後半も the successful candidate was (qualified) となり、be 動詞の代わりは be 動詞の (C) was です。(A) did・(B) does は一般動詞の代わりなので be 動詞の文には使えず、(D) would は時制も意味も合いません。",
        "委員会の考えでは，マイクは，その受賞者（直訳：うまくいった候補者）ほど奨学金の資格に達していなかった。",
    ),
    TL_ORDER(
        None, 15, 2, 1,
        ORDER_JP,
        "「あの強い風は吹き出すのも突然であったが，やむのも突然であった。」",
        "[ ------- ].",
        ["as", "had", "it", "started", "stopped", "strong", "as suddenly", "the", "wind"],
        ["The", "strong", "wind", "stopped", "as suddenly", "as", "it", "had", "started"],
        "副詞の原級比較 <V as 副詞 as S V>",
        "「やむのも突然であった」を文の中心にして The strong wind stopped とし、「吹き出したのと同じくらい突然に」を副詞の原級比較 as suddenly as it had started で続けます。風が吹き出したのはやむより前なので、後ろの as の後は過去完了 had started になります。",
        "あの強い風は吹き出すのも突然であったが，やむのも突然であった。",
    ),
    TL_CHOICE(
        None, 15, 3, 1,
        "Solve as many ------- you can by yourself.",
        ["as problems", "of problems", "problems", "problems as", "the problems"], 4,
        "<as many 名詞 as S can>「できるだけ多くの名詞」",
        "as many は直後に名詞を伴い、<as many 名詞 as S can>（S ができるだけ多くの名詞）の形になります。many problems のカタマリを as 〜 as で挟むので (D) problems as が正解です。(A) as problems は名詞と as の語順が逆、(C) problems は後ろの as が欠け、(B) of problems・(E) the problems ではこの形になりません。",
        "自分ひとりで，できるだけたくさんの問題を解きなさい。",
    ),
    TL_CHOICE(
        None, 15, 4, 1,
        "次の英文の下線部Ⓐ〜Ⓓのうち，誤っているものを選びなさい。\nOne of the Ⓐ<u>ways</u> you Ⓑ<u>can improve</u> your English reading ability is Ⓒ<u>by</u> reading as Ⓓ<u>many as books</u> as you can.",
        ["ways", "can improve", "by", "many as books"], 4,
        "as many 名詞 as 〜 — many と名詞の間に as を入れない",
        "<as many 名詞 as 〜> では、many books をカタマリのまま as 〜 as で挟みます。as many as books as you can のように many と books の間に as を入れるのは誤りで、正しくは as many books as you can です。よって (D) が誤りで、many books に訂正します。(A) ways（you can improve ... の先行詞）、(B) can improve、(C) by reading（〜することによって）はいずれも正しい形です。",
        "英語の読解力を伸ばす方法の 1 つは，できるだけ多くの本を読むことだ。",
        badge="誤り箇所選択",
        fix="many books",
    ),
    TL_CHOICE(
        "toplevel_ch15_05", 15, 5, 1,
        "John is ------- at negotiating as he is at developing new products.",
        ["as good", "as good as", "best", "better"], 1,
        "as 形容詞 as の後ろの as は文中にある（be good at を as 〜 as で挟む）",
        "be good at 〜（〜が得意だ）を as 〜 as で挟んだ形で、後ろの as は空所の後の as he is at ... にすでにあります。したがって空所には前の as と形容詞だけが入り、(A) as good が正解です（John is as good at negotiating as he is at developing ...）。(B) as good as にすると as が 1 つ多くなり、(C) best・(D) better は後ろの as と合いません。",
        "ジョンは新しい製品の開発と同様に交渉も得意だ。",
    ),
    # ■入試問題演習 2
    TL_ORDER(
        None, 15, 6, 1,
        ORDER_JP,
        "「事態は見かけほど悪くはありません。」",
        "Things are [ ------- ] they seem.",
        ["so", "as", "bad", "not"],
        ["not", "so", "bad", "as"],
        "<not so[as] 〜 as ...>「…ほど〜ではない」",
        "否定の原級比較 <not so[as] 〜 as ...>（…ほど〜ではない）を使います。否定文では前の as を so にしてもよいので、Things are not so bad as they seem「事態は見かけほど悪くない」とします。",
        "事態は見かけほど悪くはありません。",
    ),
    TL_INPUT(
        None, 15, 7, 1,
        "与えられた語句を用いて，10語の英文にしなさい。\n「これははじめに思ったほどむずかしくない。」\n[ as / seemed / first ]",
        [
            "This is not as difficult as it seemed at first.",
            "This is not so difficult as it seemed at first.",
            "This is not as hard as it seemed at first.",
            "This is not so hard as it seemed at first.",
        ],
        "<not as[so] 〜 as it seemed at first>「はじめに思ったほど〜ではない」",
        "否定の原級比較 <not as[so] 〜 as ...> で This is not as difficult as ... とし、比べる相手「はじめに思った（見えた）」を it seemed at first で表します（it は this を受ける）。at first は「はじめは」。difficult の代わりに hard、前の as の代わりに so を使っても 10 語になります。",
        "これははじめに思ったほどむずかしくない。",
        prompt="10語の英文を入力",
    ),
    TL_CHOICE(
        None, 15, 8, 1,
        "A result of global warming is that it doesn't snow here now ------- it used to fifty years ago.",
        ["as much", "as much as", "as for", "as many as", "as many"], 2,
        "動詞 snow の量の比較は as much as（副詞の much）",
        "it doesn't snow（雪が降らない）の程度を比べるので、動詞を修飾する副詞 much を as 〜 as で挟んだ as much as が入ります。比べる相手は it used to (snow) fifty years ago です。よって (B) as much as が正解です。(A) as much は後ろの as が欠け、(D) as many as・(E) as many は数えられる名詞の数に使い、(C) as for は「〜に関しては」で意味が通りません。",
        "温暖化の結果，ここでは 50 年前ほど雪が降らない。",
    ),
    TL_ORDER(
        None, 15, 9, 1,
        ORDER_JP,
        "「二国間の経済関係は，本来あるべき姿からすればそれほど緊密なものではない。」",
        "The economic relationship between the two countries has not been [ ------- ].",
        ["as", "it", "be", "as strong", "should"],
        ["as strong", "as", "it", "should", "be"],
        "<not as 〜 as S should be>「本来あるべきほど〜ではない」",
        "has not been の後に否定の原級比較 as strong as ... を続け、比べる相手「本来あるべき姿」を it should be（it ＝ the economic relationship）で表します。<as 〜 as S should be> で「本来〜であるべきほど」という意味になります。",
        "二国間の経済関係は，本来あるべき姿からすればそれほど緊密なものではない。",
    ),
    TL_INPUT(
        None, 15, 10, 1,
        "与えられた語句を用いて，12語の英文にしなさい。\n「彼の妻は，以前ほどわたしを愛してくれない，と彼を責めた。」\n[ accused / as before ]",
        [
            "His wife accused him of not loving her as much as before.",
            "His wife accused him of not loving her so much as before.",
        ],
        "<accuse 人 of -ing> ＋ 否定の原級比較 as much as before",
        "「人を〜だと責める」は <accuse 人 of -ing> で表し、動名詞の否定は not を -ing の直前に置いて of not loving her とします（her は妻）。「以前ほど」は動詞 love の程度を比べる副詞の原級比較 as much as before で表します（否定なので前の as は so でもよい）。",
        "彼の妻は，以前ほどわたしを愛してくれない，と彼を責めた。",
        note="日本文の「わたし」は妻の言葉の中の妻自身なので、英文では her になります。",
        prompt="12語の英文を入力",
    ),
    TL_CHOICE(
        "toplevel_ch15_11", 15, 11, 1,
        "The problem with our new project is not ------- the cost as it is the time required.",
        ["so", "only", "because of", "so much"], 4,
        "<not so much A as B>「A というより B」",
        "<not so much A as B> は「A というよりむしろ B」という原級の慣用表現です。ここでは A が the cost、B が (it is) the time required で、「問題は費用というより必要な時間だ」となるので (D) so much が正解です。(A) so だけでは後ろの as と組み合わせても A と B を比べる意味にならず、(B) only・(C) because of は後ろの as と合いません。",
        "新しいプロジェクトの問題は費用というより，それにかかる時間だ。",
    ),
    # ■入試問題演習 3
    TL_CHOICE(
        "toplevel_ch15_12", 15, 12, 1,
        "She speaks English ------- fluently as any student in her class.",
        ["more", "much", "as", "so"], 3,
        "<as 〜 as any 名詞>「どんな名詞にも負けず劣らず〜」",
        "後ろの as any student と組み合わせて <as 〜 as any 名詞>（どんな名詞にも負けず劣らず〜）を作るので、前にも (C) as が入ります。肯定文なので (D) so は使えず（so 〜 as は否定文で使う）、(A) more は than と組み合わせる比較級、(B) much は as 〜 as の前の位置に置けません。",
        "彼女はクラスのどんな生徒にも負けず劣らず英語を流暢に話す。",
    ),
    TL_CHOICE(
        "toplevel_ch15_13", 15, 13, 1,
        "“That earthquake in Mexico happened a long time ago, didn't it?”\n“No, it was ------- last year.”",
        ["as early as", "as recently as", "early as", "recently as"], 2,
        "<as recently as 〜>「つい〜に」（as 〜 as で強調）",
        "<as 〜 as 時の表現> は「〜ほども早く／最近に」と時を強調する言い方で、as recently as last year は「つい去年」です。ずいぶん前だろうと言う相手に「いや、つい去年だ」と答えるので (B) as recently as が正解です。(A) as early as は「早くも〜に」で、去年について使うと意味が合わず、(C)(D) は前の as が欠けています。",
        "「ずいぶん前にメキシコで地震が起きたよね？」「いや，つい去年のことだよ。」",
    ),
    # ポイント【2】倍数表現 — ■入試問題演習 1
    TL_CHOICE(
        "toplevel_ch15_14", 15, 14, 2,
        "In spring there are ------- tourists in this city as in winter.",
        ["twice as many", "as twice many", "so many twice", "twice so many"], 1,
        "倍数表現 <X times as 〜 as> — 倍数は前の as の直前",
        "倍数表現は <倍数 as 〜 as ...> の語順で、倍数（twice）は前の as の直前に置きます。tourists は数えられる名詞なので twice as many tourists as ... となり (A) が正解です。(B) as twice many は倍数の位置が誤り、(C) so many twice・(D) twice so many は so を使えず語順も誤りです。",
        "春には，冬の 2 倍の観光客がこの街を訪れる。",
    ),
    TL_ORDER(
        None, 15, 15, 2,
        ORDER_JP,
        "「メタボリック症候群になると，心臓病におよそ 2 倍なりやすい。」",
        "People with metabolic syndrome [ ------- ] heart disease.",
        ["are", "twice", "to", "almost", "have", "likely", "as"],
        ["are", "almost", "twice", "as", "likely", "to", "have"],
        "倍数表現＋ <be likely to do>「〜しそうだ」",
        "be likely to do（〜しそうだ・〜しやすい）の likely を倍数表現 twice as 〜 で挟み、are twice as likely to have heart disease とします。「およそ」の almost は倍数 twice の前に置きます。比べる相手（as people without it）は文脈から明らかなので省略されています。",
        "メタボリック症候群になると，心臓病におよそ 2 倍なりやすい。",
    ),
    TL_CHOICE(
        "toplevel_ch15_16", 15, 16, 2,
        "Although she doesn't know her job, she earns ------- I do.",
        ["as nearly much as", "more nearly than", "nearly as much as", "nearly more than"], 3,
        "<nearly as 〜 as>「ほぼ同じくらい〜」— 修飾語は前の as の前",
        "earns の程度を比べる as much as の前に、「ほぼ」を表す nearly を置きます。倍数や nearly・almost などは前の as の直前に置くので (C) nearly as much as が正解です。(A) as nearly much as は nearly の位置が誤り、(B) more nearly than・(D) nearly more than は「ほぼ同じくらい」の意味になりません。",
        "彼女は自分の仕事をわかっていないけれども，私と同じくらい稼いでいる。",
    ),
    TL_INPUT(
        None, 15, 17, 2,
        "次の 2 文がほぼ同じ意味になるように，空所に適切な 1 語を入れなさい。\nThis house is three times as large as that one.\n＝ This house is three times the ------- of that one.",
        "size",
        "倍数表現 <X times the size of 〜> ＝ <X times as large as 〜>",
        "倍数表現は <X times as 〜 as ...> のほかに、名詞を使った <X times the 名詞 of ...> の形でも表せます。large（大きい）に対応する名詞は size（大きさ）なので、three times the size of that one「あの家の 3 倍の大きさ」となります。",
        "この家はあの家の 3 倍の大きさです。",
        note="同じ形で the length of（長さ）・the weight of（重さ）・the number of（数）なども使えます。",
        prompt="1語を入力",
    ),
    TL_CHOICE(
        "toplevel_ch15_18", 15, 18, 2,
        "Our school ground is twice ------- this soccer field.",
        ["as large as", "as the size of", "larger than", "more the size of"], 1,
        "倍数表現 twice as large as 〜",
        "倍数表現 <倍数 as 〜 as ...> で twice as large as this soccer field「このサッカー場の 2 倍の広さ」とする (A) が正解です。名詞を使う形なら twice the size of 〜 で、(B) as the size of は as が余分、(D) more the size of は more が余分です。(C) larger than は twice と組み合わせる倍数表現としては使いません（英米では使われることもありますが、入試では as 〜 as が正解）。",
        "私たちの校庭はこのサッカー場の 2 倍の広さだ。",
    ),
    TL_ORDER(
        None, 15, 19, 2,
        "[ ]内の語句を並べかえて正しい英文を完成させなさい。",
        None,
        "Many are surprised to learn that Antarctica is [ ------- ] the United States.",
        ["the", "of", "twice", "size", "nearly"],
        ["nearly", "twice", "the", "size", "of"],
        "<nearly twice the size of 〜>「〜のほぼ 2 倍の大きさ」",
        "倍数表現の名詞を使う形 <倍数 the size of 〜> で twice the size of the United States とし、「ほぼ」の nearly を倍数 twice の前に置きます。",
        "南極大陸がアメリカ合衆国のほぼ 2 倍の広さがあることを知ると，多くの人が驚く。",
    ),
    # ポイント【3】比較対象の省略 — ■入試問題演習 1
    TL_CHOICE(
        None, 15, 20, 3,
        "下線部を和訳した文として最も適切なものを選びなさい。\nIt is important to acknowledge the past rather than to deny or ignore it. However, <u>it is just as crucial to focus your attention on where you'd like to be</u>.",
        [
            "自分がいたい場所に注意を向けることは，ちょうど重大な点である。",
            "自分がこれからいたいと望む未来という場所に意識を集中することも，そのことと同じくらい重要である。",
            "自分がこれからいたい場所に意識を集中するほうが，過去を認めるよりもずっと重要である。",
            "過去を認めるのと同じように，今いる場所に意識を集中することが重要である。",
        ], 2,
        "比較対象の省略 just as crucial (as that)「それと同じくらい重要」",
        "just as crucial の後には、比べる相手 as acknowledging the past（過去を認めることと）が省略されています。前の文と同じ内容は書かなくてもわかるので省略されるのが普通で、訳すときは「そのことと同じくらい重要」と補います。where you'd like to be は「これからいたい場所（＝目指す未来）」です。よって (B) が正解。(A) は as の比較を訳しておらず、(C) は原級を比較級（ずっと重要）と取り違え、(D) は where you'd like to be を「今いる場所」と誤っています。",
        "過去を否定したり，過去から目をそらすことより，過去を認める方が大切だ。しかしながら，自分がこれからいたいと望む未来という場所に意識を集中することも，そのことと同じくらい重要である。",
        badge="英文和訳",
    ),
    TL_CHOICE(
        "toplevel_ch15_21", 15, 21, 3,
        NEVER_BETTER_Q, NEVER_BETTER_C, 1,
        "Never better!「最高だよ」（比較対象 than now の省略）",
        NEVER_BETTER_BODY,
        "「元気？」「最高だよ。」",
    ),
    TL_INPUT(
        None, 15, 22, 3,
        "与えられた語句を用いて，5語の英文にしなさい。\n「これほどばかげたことはない。」\n[ could / absurd ]",
        "Nothing could be more absurd.",
        "<Nothing could be 比較級>「これ以上〜なものはない」（than this の省略）",
        "「これほどばかげたことはない」は、否定語 nothing を主語にした比較級で Nothing could be more absurd (than this). と表します。比べる相手 than this は省略されるのが普通です。could は仮定法で「（仮にあったとしても）〜はありえない」という気持ちを表します。",
        "これほどばかげたことはない。",
        prompt="5語の英文を入力",
    ),
    TL_CHOICE(
        None, 15, 23, 3,
        "下線部を和訳した文として最も適切なものを選びなさい。\nThe antithesis to labor is play. When we play a game, we enjoy what we are doing, otherwise we should not play it, but it is a purely private activity; <u>society could not care less whether we play it or not</u>.",
        [
            "世間の人は我々が遊ぶかどうかを，これ以上ないほど気にかけている。",
            "世間の人は我々が遊ぶかどうかを，少しは気にかけるはずだ。",
            "世間の人は我々が遊んでも遊ばなくても全く気にかけないのである。",
            "社会は我々が遊ぶかどうかを，もっと気にかけるべきだ。",
        ], 3,
        "could not care less「これ以上気にかけないことはできない」＝「全く気にしない」",
        "could not care less は、比べる相手（than now）が省略された比較級の表現で、直訳「（今より）少なく気にかけることはできない」＝「今が最も気にかけていない」から「全く気にしない」を表します。whether we play it or not は「我々が遊ぼうが遊ぶまいが」。よって (C) が正解です。(A) は意味を正反対に取り違え、(B) は could を「〜するはずだ」、(D) は「もっと〜すべき」と読み誤っています。",
        "労働の対極は遊びである。遊んでいるときはそれを楽しんでいるのであり，そうでなければ，遊ぶべきではない。しかしながらそれはきわめて個人的な活動である。世間の人は我々が遊んでも遊ばなくても全く気にかけないのである。",
        badge="英文和訳",
    ),
    # ■復習テスト (5)（既存 ID 3226。3225 と同じ問題なので dup 付き）
    TL_CHOICE(
        "toplevel_ch15_28", 15, 24, 3,
        NEVER_BETTER_Q, NEVER_BETTER_C, 1,
        "Never better!「最高だよ」（比較対象 than now の省略）",
        NEVER_BETTER_BODY,
        "「元気？」「最高だよ。」",
    ),
    # ■復習テスト (6)（再掲ではない会話文の問題）
    TL_CHOICE(
        None, 15, 25, 3,
        "Harry: Would you mind taking a look at this?\nNick: This is a great plan, Harry! -------\nHarry: Yeah, but there's one thing I'm concerned about. Our boss might not like the extra costs.\nNick: Well, he may not be happy with the extra costs, but this plan has so many advantages. I'm certain he'll say yes.",
        [
            "I can't agree with that. There are too many disadvantages.",
            "I couldn't agree more. I'm sure it'll work.",
            "That depends. I have no idea what to do.",
            "Your idea doesn't make sense to me.",
        ], 2,
        "I couldn't agree more.「大賛成だ」（比較対象 than now の省略）",
        "I couldn't agree more. は、比べる相手（than I do now）が省略された比較級の表現で、直訳「（今以上に）賛成することはできない」＝「今が最大限に賛成している」から「大賛成だ」を表します。Nick は直前で This is a great plan! とほめ、最後も this plan has so many advantages と言っているので、賛成を表す (B) が正解です。(A)・(D) は反対、(C) は判断を保留する表現で、Nick の発言と合いません。",
        "Harry：これ見てくれない？\nNick：いい計画だね，ハリー。大賛成だよ。きっと上手くいくよ。\nHarry：うん。でも，心配なことが 1 つあって。もしかしたら上司が余計にかかる費用を気にするかもしれないんだ。\nNick：そうだね。多分費用に関しては不満かもしれないけど，この計画にはいいとこがいっぱいあるよ。きっと OK をくれるよ。",
    ),
]

write_tl("toplevel_batch15.json", items)
