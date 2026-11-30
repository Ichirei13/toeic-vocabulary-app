import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from toplevel_common import TL_CHOICE, TL_ORDER, write_tl

# 第 13 講 関係詞⑴（紙面 p.208〜220・解答 p.411〜413）
# ■復習テスト (1)〜(8) は入試問題演習の再掲（全問重複）なので登録しない。
items = [
    # ポイント【1】関係代名詞と関係副詞の識別 — ■入試問題演習 1
    TL_CHOICE(
        "toplevel_ch13_01", 13, 1, 1,
        "I live in Chiba, ------- is located to the east of Tokyo.",
        ["where", "which", "in which", "that"], 2,
        "空所の後ろが「S が欠けた不完全な文」なら関係代名詞（非制限用法は which）",
        "空所の後ろ is located to the east of Tokyo は主語が欠けた不完全な文なので、主格の関係代名詞が入ります。先行詞 Chiba の後にコンマがある非制限用法なので (B) which が正解です。(A) where と (C) in which は後ろに完全な文が続くときに使う形、(D) that は非制限用法（コンマの後）では使えません。",
        "私は千葉に住んでいるのだが，千葉は東京の東側に位置している。",
    ),
    TL_CHOICE(
        "toplevel_ch13_02", 13, 2, 1,
        "You must not forget that all ------- glitters is not gold.",
        ["it", "whose", "that", "which"], 3,
        "先行詞が all のときの関係代名詞は that（主格）",
        "空所の後ろ glitters is not gold のうち glitters（光る）の主語が欠けているので、主格の関係代名詞が入ります。先行詞が all・every・the only などのときは that が好まれるため (C) that が正解です。all that glitters で「光るものすべて」、全体は not と all で部分否定「光るものすべてが金というわけではない」になります。(A) it では動詞が 2 つ（glitters と is）並んでしまい、(B) whose は後ろに名詞が必要です。",
        "光るもの必ずしも金ならず，ということを忘れてはいけない。",
    ),
    TL_CHOICE(
        "toplevel_ch13_03", 13, 3, 1,
        "There was no comment from the lady ------- I thought was sure to protest.",
        ["whom", "of whom", "who", "whose"], 3,
        "連鎖関係代名詞 ( ) sv V — I thought を挟んでも主格",
        "空所の後ろ I thought was sure to protest は「I thought を挟んで was の主語が欠けた」形です（連鎖関係代名詞）。I thought をカッコに入れると ( ) was sure to protest となり、主格の (C) who が正解とわかります。I thought の目的語と考えて (A) whom を選ぶのは典型的な引っかけ。(B) of whom は後ろに完全な文が必要で、(D) whose は後ろに無冠詞の名詞が必要です。",
        "絶対に抗議すると思っていた女性からは何もコメントがなかった。",
        note="元の 2 文は The lady was sure to protest. ＋ I thought (that) she was sure to protest. で、she が主格なので who になります。",
    ),
    TL_CHOICE(
        "toplevel_ch13_04", 13, 4, 1,
        "The old man who they decided ------- in the river proved to be alive.",
        ["drowning", "have drowned", "was drowned", "were drowned"], 3,
        "連鎖関係代名詞 who (they decided) V — 欠けた主語は先行詞",
        "who they decided ( ) は連鎖関係代名詞で、they decided を挟んだ後ろに who を主語とする述語動詞が必要です。主語は先行詞 The old man（単数）で、「（川で）溺れ死んだ」は be drowned で表すので (C) was drowned が正解です。(A) drowning は述語動詞になれず、(B) have drowned は主語が単数なので has でないと合わず、(D) were drowned は主語の数が合いません。",
        "彼らが川で溺死したと判断した老人は，生きていると判明した。",
        note="they decided (that) the old man was drowned in the river の the old man が who になって前に出た形です。",
    ),
    # ■入試問題演習 2
    TL_CHOICE(
        "toplevel_ch13_05", 13, 5, 1,
        "This is the very dictionary ------- I have been looking for.",
        ["what", "that", "all", "where"], 2,
        "前置詞 for の目的語が欠ける不完全な文＋先行詞に the very → that",
        "空所の後ろ I have been looking for は、前置詞 for の目的語が欠けた不完全な文なので、目的格の関係代名詞が入ります。先行詞に the very（まさにその）が付くときは that が好まれるので (B) that が正解です。(A) what は先行詞を含むので名詞 dictionary の後には置けず、(C) all は接続の働きを持たず、(D) where は後ろに完全な文が必要です。",
        "これこそ私がずっと探していた辞書だ。",
    ),
    TL_CHOICE(
        "toplevel_ch13_06", 13, 6, 1,
        "“Are you going somewhere during the vacation?”\n“Yes, I've found a nice beach ------- I can enjoy swimming even in February.”",
        ["how", "when", "where", "which"], 3,
        "後ろが完全な文で先行詞が「場所」なら関係副詞 where",
        "空所の後ろ I can enjoy swimming even in February は、enjoy の目的語 swimming もそろった完全な文です。完全な文が続き、先行詞 a nice beach が場所なので関係副詞の (C) where が正解です。(D) which は後ろが不完全な文のときに使い、(B) when は先行詞が時、(A) how は先行詞を取りません。",
        "「休暇中にどこかに行く予定ある？」「うん，2 月でも泳げる素敵なビーチを見つけたんだ。」",
    ),
    TL_CHOICE(
        "toplevel_ch13_07", 13, 7, 1,
        "Last night Cindy told me about her new job in Tokyo, ------- she appears to be enjoying very much.",
        ["which", "where", "what", "when"], 1,
        "enjoy の目的語が欠けた不完全な文 → 関係代名詞 which（非制限用法）",
        "空所の後ろ she appears to be enjoying very much は、他動詞 enjoy の目的語が欠けた不完全な文です。先行詞 her new job（in Tokyo）を受ける目的格の関係代名詞で、コンマの後の非制限用法なので (A) which が正解です。in Tokyo という場所を見て (B) where を選ぶのは引っかけで、where は後ろが完全な文のときだけ使えます。(C) what は先行詞を含むので不可、(D) when は先行詞が時で、後ろが完全な文のときに使います。",
        "昨晩，シンディーは東京での新しい仕事について私に語ったのだが，とても楽しんでいるようだ。",
    ),
    TL_CHOICE(
        "toplevel_ch13_08", 13, 8, 1,
        "The exact time ------- the murder was committed is not known.",
        ["how", "when", "where", "which"], 2,
        "受動態の完全な文＋先行詞が「時」→ 関係副詞 when",
        "空所の後ろ the murder was committed は受動態の完全な文（受動態に O は不要）なので、関係副詞が入ります。先行詞 The exact time が時を表すので (B) when が正解です。(D) which は後ろが不完全な文のときに使い、(C) where は先行詞が場所、(A) how は先行詞を取りません。",
        "殺人が行われた正確な時間はわかっていない。",
    ),
    TL_CHOICE(
        "toplevel_ch13_09", 13, 9, 1,
        "I will show you ------- he opened the window and broke into the house.",
        ["way", "what", "how", "which"], 3,
        "関係副詞 how は先行詞なしで「〜する方法」",
        "空所以下 he opened the window and broke into the house は完全な文で、show you の 2 つ目の目的語（名詞節）になります。完全な文を名詞節にまとめて「〜するやり方」を表すのは関係副詞の (C) how です（the way how とは言わず、the way か how のどちらか一方を使う）。(A) way は無冠詞では使えず、(B) what と (D) which は後ろが不完全な文のときに使います。",
        "彼がどうやって窓を開けて家に侵入したかをあなたに教えましょう。",
    ),
    TL_CHOICE(
        "toplevel_ch13_10", 13, 10, 1,
        "The professor recommended a book ------- I found very interesting.",
        ["where", "which", "what", "whom"], 2,
        "find O C の O が欠けた不完全な文 → 目的格 which",
        "空所の後ろ I found very interesting は <find O C>（O が C だとわかる）の O が欠けた不完全な文なので、目的格の関係代名詞が入ります。先行詞 a book は物なので (B) which が正解です。(A) where は後ろが完全な文のとき、(C) what は先行詞を含むので名詞の後には置けず、(D) whom は先行詞が人のときに使います。",
        "教授は僕がとても面白いと思った本を紹介した。",
    ),
    # ■入試問題演習 3
    TL_CHOICE(
        None, 13, 11, 1,
        "They settled in a town ------- called Virginia City.",
        ["that", "they", "was", "where", "which"], 2,
        "目的格の関係代名詞の省略 — call O C の S を補う",
        "a town の後ろに called Virginia City が続く形で、call O C（O を C と呼ぶ）の O が欠けています。目的格の関係代名詞は省略できるので、主語を補って a town (that) they called Virginia City「彼らがヴァージニア・シティと呼んでいた街」とする (B) they が正解です。(A) that・(E) which を入れると「街が（何かを）ヴァージニア・シティと呼んだ」となり意味が通らず（「呼ばれた」なら was called が必要）、(C) was は settled と述語動詞が 2 つになり、(D) where は後ろに完全な文が必要です。",
        "彼らはヴァージニア・シティと呼んでいた街に住みついた。",
    ),
    TL_CHOICE(
        "toplevel_ch13_12", 13, 12, 1,
        "He is the perfect accountant, ------- his predecessor was not.",
        ["that", "which", "who", "whom"], 2,
        "補語の働きをする関係代名詞は which（人の性質・地位を受ける）",
        "空所の後ろ his predecessor was not は be 動詞 was の補語が欠けた不完全な文です。補語の働きをする関係代名詞は、先行詞が人でも「性質・地位（ここでは完璧な会計士であること）」を受けるので which を使います。コンマの後の非制限用法でもあるので (B) which が正解です。(A) that は非制限用法では使えず、(C) who・(D) whom は人そのものを受けるので補語の位置には合いません。",
        "彼は完璧な会計士である。彼の前任者はそうではなかったが。",
    ),
    TL_CHOICE(
        "toplevel_ch13_13", 13, 13, 1,
        "He boasted about the news ------- his team won.",
        ["that", "what", "which", "who"], 1,
        "後ろが完全な文 → 同格の that（the news that SV）",
        "空所の後ろ his team won は、win が自動詞（優勝する）として使われた完全な文です。完全な文を続けて直前の名詞 the news の中身を説明するのは同格の接続詞 that なので (A) that が正解です。(B) what・(C) which・(D) who はいずれも後ろが不完全な文のときに使う関係代名詞です。",
        "彼は自分のチームが優勝したという知らせを自慢した。",
    ),
    TL_CHOICE(
        "toplevel_ch13_14", 13, 14, 1,
        "John visited the university ------- his father taught.",
        ["which", "what", "where", "there"], 3,
        "自動詞 teach（教鞭をとる）の後ろは完全な文 → 関係副詞 where",
        "teach は「教える」の他動詞のイメージが強いですが、ここでは「教鞭をとる」という自動詞で、his father taught は完全な文です。完全な文が続き、先行詞 the university が場所なので関係副詞の (C) where が正解です。taught の目的語が欠けていると考えて (A) which を選ぶのは引っかけ。(B) what は先行詞を含むので名詞の後に置けず、(D) there は副詞で 2 つの文をつなげません。",
        "ジョンは父が教鞭をとっていた大学を訪れた。",
    ),
    TL_CHOICE(
        None, 13, 15, 1,
        "Is that all ------- is to this story?",
        ["here", "it", "that", "there", "this"], 4,
        "直後に there is がくると主格の関係代名詞も省略できる",
        "all の後ろに関係代名詞 that が省略されていて、all (that) ( ) is to this story の空所に主語を補います。関係代名詞の直後に there is がくる場合は、主格の that も省略できるので、all (that) there is to this story「この話に関してあるすべてのこと」となる (D) there が正解です。(C) that を入れると、that が主格の関係代名詞になり all that is to this story となって意味が通りません。(A) here・(E) this・(B) it ではこの構文が成り立ちません。",
        "その話についてはそれだけですか？",
        note="【発展】主格の省略: This is all (that) there is to this story.「この話に関しては，これがすべてです」のように、関係代名詞の直後に there is がくると主格でも省略されます。",
    ),
    # ポイント【2】「前置詞＋関係代名詞」の考え方 — ■入試問題演習 1
    TL_CHOICE(
        "toplevel_ch13_18", 13, 16, 2,
        "I don't know the name of the man ------- I spoke on the phone.",
        ["in which", "from which", "by whose", "to whom"], 4,
        "前置詞＋関係代名詞の後ろは完全な文（speak to 〜 の to を前に出す）",
        "空所の後ろ I spoke on the phone は、自動詞 speak の完全な文なので「前置詞＋関係代名詞」が入ります。元の文は I spoke to the man on the phone で、speak to 〜（〜と話す）の to を関係代名詞と一緒に前に出した (D) to whom が正解です。先行詞 the man は人なので、which を使う (A) in which・(B) from which は不可、(C) by whose は後ろに名詞が必要です。",
        "電話で話した男性の名前が分からない。",
    ),
    TL_CHOICE(
        "toplevel_ch13_19", 13, 17, 2,
        "The professor sternly told the student, “Read the passage ------- I referred in my lecture.”",
        ["that", "to that", "to which", "which"], 3,
        "refer to 〜 の to を前に出す「前置詞＋関係代名詞」（前置詞＋that は不可）",
        "空所の後ろ I referred in my lecture は、自動詞 refer で終わる完全な文です。refer to 〜（〜に言及する）の to を関係代名詞と一緒に前に出した (C) to which が正解です（I referred to the passage in my lecture が元の文）。(A) that と (D) which では to が足りず、(B) to that は「前置詞＋that」が使えないので不可です。",
        "教授は生徒にきつい口調で言った。「講義で言ったこの箇所を読みなさい。」",
    ),
    # ■入試問題演習 2
    TL_ORDER(
        None, 13, 18, 2,
        "[ ]内の語句を並べかえて正しい英文を完成させなさい。",
        None,
        "He seemed to be [ ------- ] which I couldn't imagine.",
        ["the", "with", "of", "anxieties", "cause", "filled"],
        ["filled", "with", "anxieties", "the", "cause", "of"],
        "<名詞＋of which> の形 — the cause of which の which が前に出る",
        "まず be filled with 〜（〜でいっぱいだ）で He seemed to be filled with anxieties とします。残る the / cause / of と後ろの which を合わせて、関係代名詞 which（先行詞 anxieties）を含む名詞のカタマリ the cause of which「その（不安の）原因」を作ります。元の文は I couldn't imagine the cause of them で、the cause of which ごと前に出して節の頭に置いた形です。",
        "彼は不安でさいなまれている様だったが，その原因は私には想像できなかった。",
    ),
    TL_CHOICE(
        "toplevel_ch13_21", 13, 19, 2,
        "Charles gave me two books, neither of ------- I have read.",
        ["that", "them", "which", "what"], 3,
        "neither of which — 前置詞の後の関係代名詞（非制限用法）",
        "空所は前置詞 of の目的語で、neither of ( ) の後に I have read という文が続くので、文と文をつなぐ関係代名詞が必要です。先行詞 two books（物）を受けて neither of which「そのどちらも〜ない」とする (C) which が正解です。(B) them は代名詞で接続の働きがないため、2 つの文をつなげません（コンマだけで文はつなげない）。(A) that は前置詞の後にも非制限用法にも使えず、(D) what は先行詞を含むので不可です。",
        "チャールズは私に 2 冊の本をくれたが，まだどちらも読んでいない。",
    ),
    TL_CHOICE(
        "toplevel_ch13_22", 13, 20, 2,
        "This is a game the rules ------- I am quite ignorant of.",
        ["which", "what", "of which", "of what"], 3,
        "the rules of which — <名詞＋前置詞＋関係代名詞> のカタマリ",
        "元の文は I am quite ignorant of the rules of the game で、the game を which にした the rules of which「そのゲームのルール」をカタマリごと前に出した形です。よって (C) of which が正解です（a game the rules of which ... ＝ a game whose rules ...）。(A) which では the rules と which のつながりがなく、(B) what・(D) of what は先行詞を含むので名詞 a game の後には置けません。",
        "これは私がルールをまったく知らないゲームだ。",
    ),
    # 【自習用】所有格 — 【例題】
    TL_CHOICE(
        "toplevel_ch13_27", 13, 21, 2,
        "A child ------- parents are dead is called an orphan.",
        ["who", "which", "whom", "whose"], 4,
        "空所の後ろに無冠詞名詞 → 所有格 whose",
        "空所の直後 parents are dead は、無冠詞の名詞 parents で始まっています（本来は the や his が必要）。さらに「a child's parents（子供の両親）」という所有関係が成り立つので、所有格の (D) whose が正解です。所有格の関係代名詞は「主格・目的格でなければ所有格」という消去法で解くのが効率的で、(A) who・(C) whom は後ろが不完全な文、(B) which は先行詞が物のときに使います。",
        "両親を亡くした子供を孤児と呼ぶ。",
        note="whose の直後には father・parents（家族）、eyes・name（体）、top・roof（物）など「部分」を表す名詞がよくきます。",
    ),
    TL_CHOICE(
        "toplevel_ch13_28", 13, 22, 2,
        "Is there any student ------- name hasn't been called?",
        ["that", "who", "whom", "whose"], 4,
        "無冠詞名詞 name ＋「生徒の名前」の所有関係 → whose",
        "空所の直後 name hasn't been called は無冠詞の名詞 name で始まり、「a student's name（生徒の名前）」という所有関係が成り立つので、所有格の (D) whose が正解です。name は whose と結びつきやすい名詞の代表です。(A) that・(B) who・(C) whom は後ろが S または O の欠けた不完全な文のときに使います。",
        "名前を呼ばれていない生徒はいますか？",
    ),
    TL_CHOICE(
        "toplevel_ch13_29", 13, 23, 2,
        "Applicants ------- resumes are received before May 31st will be given priority.",
        ["who", "whom", "whose", "whoever"], 3,
        "無冠詞名詞 resumes ＋「応募者の履歴書」→ whose",
        "空所の直後 resumes are received は無冠詞の名詞 resumes（履歴書）で始まり、「applicants' resumes（応募者の履歴書）」という所有関係が成り立つので、所有格の (C) whose が正解です。(A) who・(B) whom は後ろが不完全な文のときに使い、(D) whoever は先行詞を含む複合関係代名詞なので名詞 Applicants の後には置けません。",
        "5 月 31 日までに履歴書を提出した応募者を優先します。",
    ),
]

write_tl("toplevel_batch13.json", items)
