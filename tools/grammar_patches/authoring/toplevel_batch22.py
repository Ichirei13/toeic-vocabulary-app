import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from toplevel_common import TL_CHOICE, TL_INPUT, write_tl

# 第 22 講 接続詞（紙面 p.366〜383・解答 p.440〜443・復習テスト解答 p.451〜452）
# ■復習テスト (1)〜(10) は入試問題演習の再掲（全問重複）なので登録しない。
# ポイント【3】■入試問題演習 (1)「( ) he knew the answer was no surprise to me.」は、第 14 講 seq 7 として
# 登録済みの問題と問題文・選択肢・正解が完全に同じなので、二重に登録しない。
# 同 (2) は第 14 講の 3198 と選択肢が 1 つ違う（When → That）ので、別の問題として登録する。
ERROR_Q = "次の英文の下線部のうち，文法的に誤っているものを選びなさい。\n"

items = [
    # ポイント【1】いろいろな従属接続詞 — ■入試問題演習 1
    TL_CHOICE(
        "toplevel_ch22_01", 22, 1, 1,
        "I knew something was wrong with the engine ------- I started the car.",
        ["suddenly", "at once", "the moment", "soon"], 3,
        "the moment SV「〜した瞬間に」（接続詞の働きをする名詞）",
        "空所の後に I started the car という文が続くので、2 つの文をつなぐ接続詞が必要です。the moment は名詞ですが、<the moment SV> で「〜した瞬間に」（＝ as soon as）という接続詞の働きをするので (C) が正解です。(A) suddenly・(B) at once・(D) soon は副詞なので、文と文をつなげません。",
        "車を始動させた瞬間に，エンジンに何かトラブルがあることに気付いた。",
        note="同じ働きをする語句に the instant / the minute / immediately / directly などがあります。",
    ),
    TL_CHOICE(
        "toplevel_ch22_02", 22, 2, 1,
        "------- we miss the train, what shall we do?",
        ["Having", "Looking", "Being", "Supposing"], 4,
        "Supposing (that) SV「もし〜なら」（条件の接続詞）",
        "Supposing (that) SV は分詞から生まれた接続詞で、「もし〜なら」という条件を表します（Suppose も同じ）。「もし電車に乗り遅れたらどうしよう」となるので (D) Supposing が正解です。(A) Having・(B) Looking・(C) Being は接続詞の働きを持たず、後ろの文をつなげません。",
        "もし電車に乗り遅れたらどうしましょう？",
    ),
    TL_CHOICE(
        "toplevel_ch22_03", 22, 3, 1,
        "I would prefer to go by bus, ------- the roads aren't crowded.",
        ["considered", "decided", "provided", "supposed"], 3,
        "provided (that) SV「もし〜なら」",
        "provided (that) SV（＝ providing (that) SV）は「もし〜なら・〜という条件で」を表す接続詞です。「道が混んでいなければバスで行きたい」となるので (C) provided が正解です。(A) considered・(B) decided・(D) supposed は過去分詞で、接続詞としては使えません（supposing なら可）。",
        "もし道が混んでいなければ，バスで行きたいのですが。",
    ),
    TL_CHOICE(
        None, 22, 4, 1,
        "------- that I've got a car, I don't get as much exercise as I used to.",
        ["So", "Now", "Because", "For", "Since"], 2,
        "Now that SV「今や〜なので」",
        "<now that SV> は「今や〜なので」という理由を表す接続詞で、that は省略されることもあります。「今は車があるので、昔ほど運動しない」となるので (B) Now が正解です。(C) Because・(E) Since は接続詞なので、後ろに that を続けられません。(A) So・(D) For は文頭で「〜なので」の副詞節を作れません。",
        "今は車があるので，昔ほど運動をしない。",
    ),
    TL_INPUT(
        None, 22, 5, 1,
        "日本文に合うように，空所に適切な語を入れなさい。\n「いったん使い方がわかってしまえば，コンピューターは手放せない。」\n------- ------- know how to use a computer, it'll become essential.",
        ["Once you", "once you"],
        "once SV「いったん〜すると」（接続詞の once）",
        "once は副詞（一度・かつて）のほかに、<once SV> で「いったん〜すると」という接続詞の働きがあります。空所の後の know の主語 you を補って Once you know how to use a computer とします。",
        "いったん使い方がわかってしまえば，コンピューターは手放せない。",
        prompt="2語を入力",
    ),
    TL_INPUT(
        None, 22, 6, 1,
        "与えられた語句を用いて，9語の英文にしなさい。\n「その本のあった場所にもどしておいてください。」\n[ Please put the book / you / found ]",
        "Please put the book back where you found it.",
        "接続詞の where「〜するところに」",
        "where には「〜するところに」という場所を表す接続詞（副詞節）の働きがあります。put the book back（本を元に戻す）の後に where you found it「それを見つけたところに」を続けます。found の目的語 it（the book）を忘れないようにしましょう。",
        "その本のあった場所にもどしておいてください。",
        prompt="9語の英文を入力",
    ),
    # ■入試問題演習 2
    TL_CHOICE(
        "toplevel_ch22_07", 22, 7, 1,
        "Refreshments will be served ------- the break in the afternoon session of the seminar.",
        ["because", "due", "during", "while"], 3,
        "前置詞 during と接続詞 while の区別（後ろが名詞なら during）",
        "空所の後は the break（休憩）という名詞なので、前置詞が必要です。「休憩の間に」は前置詞の (C) during です。(D) while は同じ「〜の間」でも接続詞なので、後ろに SV が必要です。(A) because は接続詞、(B) due は due to の形で使い、意味も合いません。",
        "本セミナーの午後の休憩時に軽い飲食物が出されます。",
    ),
    TL_CHOICE(
        "toplevel_ch22_08", 22, 8, 1,
        "------- the widespread belief that microorganisms in general are harmful, the exact opposite is true.",
        ["Instead", "Despite", "Although", "Though"], 2,
        "前置詞 despite と接続詞 although の区別",
        "空所の後は the widespread belief（that 以下はその内容を表す同格の節）という名詞のカタマリで、SV が続いていません。名詞の前に置いて「〜にもかかわらず」を表すのは前置詞の (B) Despite です。(C) Although・(D) Though は接続詞なので、後ろに SV が必要です。(A) Instead は instead of の形で使います。",
        "一般的に微生物が有害であるということが通説になっているが，事実はその正反対である。",
    ),
    TL_CHOICE(
        None, 22, 9, 1,
        ERROR_Q + "He Ⓐ<u>left the building</u> without an overcoat Ⓑ<u>despite of</u> the fact Ⓒ<u>that</u> it Ⓓ<u>was raining</u> heavily.",
        ["left the building", "despite of", "that", "was raining"], 2,
        "despite は 1 語で前置詞（despite of とは言わない）",
        "despite はそれだけで前置詞なので、of を付けずに despite the fact that 〜（〜という事実にもかかわらず）とします。in spite of と混同した despite of は誤りなので、(B) を despite に直します。(C) that は the fact の内容を表す同格の接続詞、(A)(D) は正しい形です。",
        "大雨が降っていたにもかかわらず，彼はコートを着ずにビルを出て行った。",
        badge="誤り箇所選択",
        fix="despite",
    ),
    # ポイント【2】特に注意が必要な従属接続詞 — ■入試問題演習 1
    TL_CHOICE(
        "toplevel_ch22_10", 22, 10, 2,
        "We should not keep dogs ------- we can take good care of them.",
        ["if", "unless", "when", "which"], 2,
        "unless「〜しない限り（例外的な条件）」",
        "「犬を十分に世話できるのでない限り、飼うべきではない」という意味にするには、unless（〜しない限り）が必要です。よって (B) unless が正解です。(A) if・(C) when では「世話できるなら飼うべきでない」となり意味が通らず、(D) which は関係代名詞で後ろが不完全な文のときに使います。",
        "犬を十分に世話できないのなら，飼うべきではない。",
    ),
    TL_CHOICE(
        "toplevel_ch22_11", 22, 11, 2,
        "I'll be surprised ------- an accident. He drives too fast.",
        ["if Tom doesn't have", "if Tom has", "unless Tom doesn't have", "unless Tom has"], 1,
        "unless は「唯一の例外」— 驚く条件には if 〜 not",
        "飛ばしすぎるトムが「事故を起こさなかったら驚く」という意味なので if Tom doesn't have an accident とする (A) が正解です。unless は「〜する場合を除いて」という唯一の例外の条件を表すので、驚き・喜びなどの感情を表す文の条件には使いにくく、(D) unless Tom has は意味も逆になります。(B) は「事故を起こしたら驚く」で後の文と合わず、(C) は unless と not が重なっています。",
        "トムが事故を起こさなかったら驚きだね。飛ばしすぎるんだもん。",
    ),
    TL_CHOICE(
        "toplevel_ch22_12", 22, 12, 2,
        "You should write down Satsuki's number ------- you forget it.",
        ["in case", "in the case", "so far as", "so long as"], 1,
        "in case SV「〜するといけないから」",
        "<in case SV> は「〜するといけないから・〜する場合に備えて」を表す接続詞です。「忘れるといけないから番号を書きとめておくべきだ」となるので (A) in case が正解です。(B) in the case は in the case of 〜 の形で使い、(C) so far as（〜する限り［範囲］）・(D) so long as（〜する限り［条件］）は意味が合いません。",
        "忘れないようにサツキの電話番号を書きとめておくべきだ。",
    ),
    TL_CHOICE(
        "toplevel_ch22_13", 22, 13, 2,
        "Take an umbrella with you in case -------.",
        ["it rains", "it shall rain", "it will be raining", "it will rain"], 1,
        "in case の後は現在形（副詞節の中は未来でも現在形）",
        "in case SV は「時・条件」を表す副詞節なので、未来のことでも中の動詞は現在形にします。よって (A) it rains が正解です。(B) it shall rain・(C) it will be raining・(D) it will rain は未来を表す助動詞を使っているので誤りです。",
        "雨が降るといけないから，傘を持っていきなさい。",
    ),
    # ■入試問題演習 2
    TL_CHOICE(
        "toplevel_ch22_14", 22, 14, 2,
        "You can stay here as ------- as you promise to be quiet.",
        ["long", "far", "many", "well"], 1,
        "as long as SV「〜する限り（条件）」",
        "<as long as SV> は「〜する限り・〜しさえすれば」という条件を表します。「静かにすると約束するなら、ここにいてもよい」となるので (A) long が正解です。(B) as far as は「〜する範囲では」という範囲を表し、(C) many・(D) well では条件の意味になりません。",
        "静かにしているなら，ここにいてもいいですよ。",
    ),
    TL_CHOICE(
        None, 22, 15, 2,
        "As ------- as I know, Tom has never made such a mistake.",
        ["much", "well", "long", "far", "many"], 4,
        "as far as SV「〜する範囲では（範囲）」",
        "<as far as SV> は「〜する範囲では・〜する限り」という範囲を表します。as far as I know で「僕の知っている範囲では」となるので (D) far が正解です。(C) as long as は「〜しさえすれば」という条件を表すので I know とは合いません。(A) much・(B) well・(E) many はこの意味になりません。",
        "僕の知っている限り，トムはそんなミスをしたことは一度もない。",
        note="範囲の as far as と条件の as long as は、どちらも「〜する限り」と訳せるので区別に注意します。",
    ),
    TL_CHOICE(
        "toplevel_ch22_16", 22, 16, 2,
        "Any bread will do as ------- as it's fresh.",
        ["many", "far", "much", "long"], 4,
        "as long as SV「〜しさえすれば（条件）」",
        "「新鮮でさえあればどんなパンでもよい」という条件を表すので、<as long as SV>（〜しさえすれば）の (D) long が正解です。(B) as far as は範囲を表すので条件の意味にならず、(A) many・(C) much も意味をなしません。will do は「間に合う・役に立つ」。",
        "新鮮ならどんなパンでも構わない。",
    ),
    # ■入試問題演習 3
    TL_CHOICE(
        "toplevel_ch22_17", 22, 17, 2,
        "Cold chicken is delicious ------- salad.",
        ["when eaten with", "when eating with", "with when eaten", "with when eating"], 1,
        "接続詞の後の <S + be> の省略 — when (it is) eaten",
        "時・条件・譲歩を表す接続詞の後では、主節と同じ主語と be 動詞をまとめて省略できます。when (it is) eaten with salad で「サラダと一緒に食べられると」となり、主語 cold chicken は「食べられる」側なので受動の eaten を使う (A) が正解です。(B) eating では chicken が食べることになり、(C)(D) は with の位置が誤りです。",
        "サラダと一緒に食べると冷たいチキンはおいしい。",
    ),
    TL_CHOICE(
        "toplevel_ch22_18", 22, 18, 2,
        "Children are not admitted here ------- accompanied by adults.",
        ["as", "because", "unless", "for"], 3,
        "unless (they are) accompanied「同伴されない限り」",
        "空所の後の accompanied by adults は、接続詞の後で <S + be> が省略された形です（unless (they are) accompanied by adults）。「大人に同伴されない限り入れない」となるので (C) unless が正解です。(A) as・(B) because は理由を表して意味が合わず、(D) for は接続詞として文頭の副詞節を作れず、省略の形もとりません。",
        "子供は大人同伴でなければ，ここには入れません。",
    ),
    TL_CHOICE(
        None, 22, 19, 2,
        "次の英文と同じ意味になるものを 1 つ選びなさい。\nWhile attempting to smuggle drugs into the country, the tourists were apprehended by customs officials.",
        [
            "Attempting to smuggle drugs into the country, customs officials arrested the criminals.",
            "Tourists who were attempting to smuggle drugs into the country worried about customs officials.",
            "Customs officials caught the tourists who were trying to bring drugs into the country illegally.",
            "By smuggling drugs into the country, customs officials attempted to trap the tourists.",
        ], 3,
        "While (they were) attempting 〜 の省略された主語は主節の主語",
        "While attempting 〜 は While (they were) attempting 〜 の省略で、麻薬を密輸しようとしていたのは主節の主語 the tourists です。apprehend は「逮捕する」なので、全体は「旅行者が麻薬を密輸しようとして税関の職員に逮捕された」となり、同じ意味は (C) です。(A)(D) は密輸しようとしたのが税関の職員になってしまい、(B) は「税関の職員を心配した」で意味が違います。",
        "麻薬を密輸しようとして，旅行者は税関の職員に逮捕された。",
    ),
    # ポイント【3】「名詞節」も作る従属接続詞（that・if・whether）— ■入試問題演習 1
    # (1) は第 14 講 seq 7 と同一のため登録しない。
    TL_CHOICE(
        None, 22, 20, 3,
        "------- students need to know is written in the school handbook.",
        ["Which", "That", "Whose", "What"], 4,
        "後ろが不完全な名詞節 → What（that は後ろが完全）",
        "文の動詞は is written で、( ) students need to know が主語の名詞節です。know の目的語が欠けた不完全な文なので、名詞節を作り後ろが不完全になる関係代名詞 (D) What が正解です。(B) That も名詞節を作りますが、接続詞 that の後は完全な文でなければなりません。(A) Which は疑問詞として「どれを〜か」になり意味が合わず、(C) Whose は直後に名詞が必要です。",
        "生徒が知る必要のあることは，学校の案内書に書かれている。",
    ),
    TL_CHOICE(
        "toplevel_ch22_22", 22, 21, 3,
        "I wonder ------- they need help.",
        ["if", "around", "who", "what"], 1,
        "名詞節の if「〜かどうか」— I wonder if SV",
        "wonder（〜かなと思う）の目的語になる名詞節が必要で、空所の後の they need help は完全な文です。完全な文をまとめて「〜かどうか」という名詞節を作る (A) if が正解です。(C) who・(D) what は後ろが不完全な文のときに使い、(B) around は文をつなげません。",
        "彼らは助けを必要としてるのかなあ。",
    ),
    TL_CHOICE(
        None, 22, 22, 3,
        ERROR_Q + "Ⓐ<u>If</u> we should Ⓑ<u>give it up</u> now Ⓒ<u>is</u> the biggest decision Ⓓ<u>that</u> we have to make.",
        ["If", "give it up", "is", "that"], 1,
        "名詞節の if は主語にできない → Whether",
        "( ) we should give it up now が文の主語（名詞節）になっています。「〜かどうか」の名詞節を作る if は、動詞の目的語としてしか使えず、主語の位置には置けません。主語にできるのは whether なので、(A) If を Whether に直します。(B) give it up、(C) is（主語の名詞節は単数扱い）、(D) that（関係代名詞）は正しい形です。",
        "今それをあきらめるかどうかは，我々がしなければならない最も大きな決断だ。",
        badge="誤り箇所選択",
        fix="Whether",
    ),
    TL_INPUT(
        None, 22, 23, 3,
        "与えられた語句を用いて，11語の英文にしなさい。\n「君が今日行こうと明日行こうと，どちらでも同じことだ。」\n[ It / no difference / you will go ]",
        "It makes no difference whether you will go today or tomorrow.",
        "<It makes no difference whether 〜 or ...>「〜でも…でも同じことだ」",
        "make no difference は「違いを生まない」＝「どうでもいい・同じことだ」。It は形式主語で、真主語に名詞節 whether 〜 or ...（〜か…か）を置きます。名詞節の whether の中なので、未来のことは will を使って whether you will go today or tomorrow とします（副詞節ではないので will が使える）。",
        "君が今日行こうと明日行こうと，どちらでも同じことだ。",
        prompt="11語の英文を入力",
    ),
    TL_CHOICE(
        "toplevel_ch22_25", 22, 24, 3,
        "I don't know ------- their wedding is going to be held, but if they decide on Kyoto, I definitely will go.",
        ["how", "if", "where", "why"], 3,
        "後半の Kyoto（場所）から where を選ぶ",
        "空所以下は know の目的語の名詞節で、their wedding is going to be held は受動態の完全な文なので、疑問詞の how・where・why や接続詞の if がどれも形の上では入ります。後半の if they decide on Kyoto（京都に決まったら）から、知らないのは「どこで」結婚式が行われるかだとわかるので (C) where が正解です。(B) if（〜かどうか）では結婚式をやるかどうかを知らないことになり、後半とつながりません。",
        "どこで彼らの結婚式が開かれるのか知らないけど，京都に決まれば，絶対に行くつもりだ。",
    ),
]

write_tl("toplevel_batch22.json", items)
