import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from toplevel_common import TL_CHOICE, write_tl

# 第 18 講 代名詞（紙面 p.284〜295・解答 p.427〜430・復習テスト解答 p.451〜452）
# ■復習テスト (1)〜(8) は入試問題演習の再掲。(3) だけは既存 ID 3283 として収録済みのため、
# 記録のキーを守って残し、dup で 3266 の再掲と印を付ける。ほかは登録しない。
# 説明ページの「問」（アリかナシか・either の和訳・正しくないものをあるだけ選ぶ）は解答が無いので登録しない。
ERROR_Q = "次の英文の下線部のうち，文法的に誤っているものを選びなさい。\n"
FEW_DAYS_Q = "I was scheduled to leave here tomorrow, but I have decided to stay in this city ------- days."
FEW_DAYS_C = ["few more", "another few", "more few", "one more few"]
FEW_DAYS_BODY = (
    "another は「もう 1 つの」が基本ですが、後ろに <few[数字] ＋ 複数名詞> がくると、そのカタマリを 1 つとみなして"
    "「もう〜」を表せます（another few days「もう数日」、another two years「もう 2 年」）。よって (B) another few が正解です。"
    "(A) few more days なら a few more days とする必要があり、(C) more few・(D) one more few は語順・形が誤りです。"
)

items = [
    # ポイント【1】the other と another など — ■入試問題演習 1
    TL_CHOICE(
        "toplevel_ch18_01", 18, 1, 1,
        "I have two brothers. One is in Kumamoto and ------- is in Tokyo.",
        ["another", "others", "the other", "the others"], 3,
        "2 つのうちの「残りの 1 つ」→ the other",
        "兄弟は 2 人で、1 人目を One で表したので、残りは「残りの 1 人」に特定されます。特定できるので the を付け、1 人なので単数の (C) the other が正解です。(A) another は「（ほかにもいる中の）別の 1 人」で、残りが 1 人に決まるときには使えません。(B) others・(D) the others は複数で、動詞 is と合いません。",
        "私には兄弟が 2 人います。1 人は熊本，もう 1 人は東京にいます。",
    ),
    TL_CHOICE(
        "toplevel_ch18_02", 18, 2, 1,
        "Before you enter the sickroom, you need to wash your hands very carefully. First you should put one hand on the back of ------- hand and rub them together.",
        ["another", "the contrary", "the opposite", "the other"], 4,
        "2 つ（両手）のうち one と the other",
        "手は 2 つなので、one hand（片方の手）に対して残りの手は 1 つに特定され、the other hand「もう片方の手」とします。よって (D) the other が正解です。(A) another は残りが 1 つに決まるときには使えず、(B) the contrary（反対のこと）・(C) the opposite（反対のもの）は hand と結びつきません。",
        "病室に入る前には注意深く手を洗ってください。まず，片方の手をもう片方の手の甲において，こすり合わせてください。",
    ),
    TL_CHOICE(
        None, 18, 3, 1,
        "A mere glance is not enough for us to tell one from -------.",
        ["the news", "many reports", "much information", "the sight", "the other"], 5,
        "tell one from the other「一方をもう一方と区別する」",
        "<tell A from B> は「A を B と区別する」。A が one（一方）なので、B は 2 つのうちの残りの 1 つ the other になり、tell one from the other「一方ともう一方を区別する」となる (E) が正解です。(A) the news・(B) many reports・(C) much information・(D) the sight は one と対になりません。",
        "一回見ただけでは，私たちは一方ともう一方を区別できない。",
    ),
    TL_CHOICE(
        "toplevel_ch18_04", 18, 4, 1,
        "Because the first pair of shoes did not fit properly, he asked to try on -------.",
        ["one another", "others shoes", "some another", "another one"], 4,
        "another one「（ほかにもある中の）別の 1 つ」",
        "最初の靴が合わなかったので、店にたくさんある中から「別の 1 足」を試したいという場面です。残りが特定されないので another を使い、another one（＝ another pair）「別の 1 足」とする (D) が正解です。(A) one another は「お互い」、(B) others shoes は others が形容詞として使えず（other shoes なら可）、(C) some another は形が誤りです。",
        "最初の靴はサイズがあわなかったので，彼はもう 1 足試着させて欲しいと頼んだ。",
    ),
    TL_CHOICE(
        "toplevel_ch18_05", 18, 5, 1,
        "These shoes are a little too big. Please show me some smaller -------.",
        ["another", "ones", "other", "others"], 2,
        "形容詞＋ ones（前に出た複数名詞の代わり）",
        "前に出た名詞 shoes（複数）と同じ種類の別のものを指すときは one（複数なら ones）を使い、形容詞を付けて smaller ones「もっと小さいもの」とします。よって (B) ones が正解です。(A) another は複数の some と合わず、(C) other は後ろに名詞が必要、(D) others は形容詞 smaller を前に付けられません。",
        "この靴は少し大きすぎる。小さいやつを見せてください。",
    ),
    TL_CHOICE(
        "toplevel_ch18_06", 18, 6, 1,
        "Jane has to study ------- two years before she graduates.",
        ["more", "much", "another", "other"], 3,
        "another ＋ 数字 ＋ 複数名詞「もう〜」",
        "another の後には普通は単数名詞がきますが、<数字 ＋ 複数名詞> をひとまとまりと考えて another two years「もう 2 年」と言えます。よって (C) another が正解です。(A) more は two more years の語順なら可能、(B) much は複数名詞に使えず、(D) other two years では「ほかの 2 年」となり意味が合いません。",
        "ジェーンは卒業前にもう 2 年勉強しなければならない。",
    ),
    TL_CHOICE(
        "toplevel_ch18_07", 18, 7, 1,
        FEW_DAYS_Q, FEW_DAYS_C, 2,
        "another few 複数名詞「もう少しの〜」",
        FEW_DAYS_BODY,
        "明日ここを発つ予定だったが，もう数日この街にいることにした。",
    ),
    # ■入試問題演習 2
    TL_CHOICE(
        "toplevel_ch18_08", 18, 8, 1,
        "He has three sisters: one is a college student, and ------- are office workers.",
        ["another", "other", "rest", "the others"], 4,
        "残り全部（複数）→ the others",
        "姉妹は 3 人で、1 人目を one で表したので、残りは 2 人に特定されます。特定できるので the を付け、複数なので (D) the others（残り全員）が正解です。(A) another は単数で are と合わず、(B) other は後ろに名詞が必要、(C) rest は the rest としないと使えません。",
        "彼には 3 人女のきょうだいがいて，1 人は大学生，残りは会社員だ。",
    ),
    TL_CHOICE(
        None, 18, 9, 1,
        "日本文に合う英文として，最も適切なものを選びなさい。\n「お茶が好きな人もいれば，コーヒーのほうが好きな人もいるし，ただの水が好きな人もいる。」",
        [
            "Some people like tea, the others prefer coffee, and others like plain water.",
            "Some people like tea, others prefer coffee, and some other like plain water.",
            "Some people like tea, some other prefer coffee, and the others like plain water.",
            "Some people like tea, some prefer coffee, and some like plain water.",
        ], 4,
        "残りが特定されない「〜もいれば…もいる」は some 〜, some[others] ...",
        "人々全体のうち一部ずつを挙げていく場面で、残りが特定されないので the others は使えません。some 〜, some ..., and some ...（〜な人もいれば…な人もいる）と並べた (D) が正解です。(A) the others は「残り全員」なので後にさらに others が続くのは矛盾し、(B) some other は後に名詞が必要、(C) some other は同じく誤りで the others も合いません。",
        "お茶が好きな人もいれば，コーヒーのほうが好きな人もいるし，ただの水が好きな人もいる。",
        note="2 番目は others prefer coffee としても構いません（Some 〜, others ...）。",
    ),
    TL_CHOICE(
        "toplevel_ch18_10", 18, 10, 1,
        "Some teachers are from America and ------- teachers are from Britain.\n「米国出身の先生方もいれば，英国出身の先生方もいる。」",
        ["another", "other", "others", "the others"], 2,
        "後ろに名詞があれば形容詞の other（other teachers）",
        "空所の直後に名詞 teachers があるので、名詞を修飾する形容詞が入ります。「ほかの先生方」は other teachers なので (B) other が正解です（Some 〜, other 名詞 ...）。(A) another は単数名詞に付けるので teachers と合わず、(C) others・(D) the others は代名詞なので後ろに名詞を置けません。",
        "米国出身の先生方もいれば，英国出身の先生方もいる。",
    ),
    # ポイント【2】it / one / that の使い分け — ■入試問題演習 1
    TL_CHOICE(
        "toplevel_ch18_11", 18, 11, 2,
        "He bought a computer recently. I already have -------.",
        ["it", "some", "one", "that"], 3,
        "同じ種類の別のもの（a ＋ 名詞）→ one",
        "私が持っているのは、彼が買ったそのコンピューターではなく、同じ種類の別のコンピューターです。<a ＋ 名詞> の代わりになる (C) one（＝ a computer）が正解です。(A) it は「そのコンピューター」そのものを指してしまい、(D) that は修飾語を伴って比較の文などで使い、(B) some は単数の computer の代わりになりません。",
        "彼は最近コンピューターを買った。私はもうすでにコンピューターを持っている。",
    ),
    TL_CHOICE(
        "toplevel_ch18_12", 18, 12, 2,
        "He lost his pen this morning, but he found ------- later.",
        ["it", "their", "they", "with"], 1,
        "同じそのもの（the ＋ 名詞）→ it",
        "後で見つけたのは、なくしたその同じペン（his pen）なので、<the ＋ 名詞> にあたる「そのもの」を指す (A) it が正解です。(B) their は所有格で後ろに名詞が必要、(C) they は主格で found の目的語になれず数も合わず、(D) with は前置詞です。",
        "今朝，彼はペンをなくしたが，後になって見つかった。",
    ),
    TL_CHOICE(
        "toplevel_ch18_13", 18, 13, 2,
        "X: Are there any tables in the non-smoking area? There are just two of us.\nY: Sorry, they are all taken. Would you like to wait for ------- to become available?",
        ["anything", "it", "one", "them"], 3,
        "不特定の 1 つ（a table）→ one",
        "空くのを待つのは、どれか決まっていない「テーブル 1 つ」なので、<a ＋ 名詞>（a table）の代わりになる (C) one が正解です。(D) them は「すべてのテーブル」になり、全部空くのを待つことになって不自然、(B) it は特定の 1 卓を指し、(A) anything は「何か」で意味が合いません。",
        "X：禁煙席は空いていますか？ 2 人なんですが。\nY：申し訳ございません。ただいま満席でございます。空くまでお待ちいただけますか？",
    ),
    # ■入試問題演習 2
    TL_CHOICE(
        "toplevel_ch18_14", 18, 14, 2,
        "Susie has got some yellow socks, but I've got -------.",
        ["blue ones", "blue them", "ones blue", "them blue"], 1,
        "形容詞＋ ones（形容詞は ones の前）",
        "スージーの黄色の靴下とは別の、同じ種類（靴下）の青いものを指すので ones を使い、形容詞は前に置いて blue ones とします。よって (A) が正解です。(C) ones blue は語順が逆、(B) blue them・(D) them blue は them に形容詞を付けられず、スージーの靴下そのものを指してしまいます。",
        "スージーは黄色の靴下を買ったが，私は青色のを買った。",
    ),
    TL_CHOICE(
        None, 18, 15, 2,
        ERROR_Q + "Believe it Ⓐ<u>or</u> not, people in the U.S. Ⓑ<u>work</u> longer hours than Ⓒ<u>that</u> in any other modern industrialized Ⓓ<u>nation</u>.",
        ["or", "work", "that", "nation"], 3,
        "比較の文で前の複数名詞を受けるのは those",
        "比較の文で、前に出た名詞の繰り返しを避けて <that of 〜 / that in 〜> のように修飾語を付けて使うのが that です。ただし受ける名詞が複数（people）なら those にします。よって (C) that が誤りで those に訂正します。(A) Believe it or not（信じようと信じまいと）、(B) work、(D) any other 単数名詞 の nation はいずれも正しい形です。",
        "信じようと信じまいと，アメリカ人は他のどの工業国の人よりも長く働く。",
        badge="誤り箇所選択",
        fix="those",
    ),
    # ■入試問題演習 3
    TL_CHOICE(
        "toplevel_ch18_16", 18, 16, 2,
        "The bread she makes is much better than ------- which you can buy at a store.",
        ["one", "it", "the one", "that"], 4,
        "不可算名詞 bread の繰り返し → that（修飾語付き）",
        "比べているのは「彼女が作るパン」と「お店で買えるパン」で、the bread の繰り返しを避けて、後ろに修飾語（which you can buy at a store）を伴う (D) that を使います。bread は不可算名詞なので、可算名詞の代わりになる (A) one・(C) the one は使えません。(B) it は修飾語を伴えず、彼女のパンそのものを指してしまいます。",
        "彼女が作るパンはお店で買うものよりもずっとおいしい。",
    ),
    TL_CHOICE(
        "toplevel_ch18_17", 18, 17, 2,
        "Can you tell the difference between rice grown in Japan and -------?",
        ["American one", "American rice", "one of America", "rice of America"], 2,
        "不可算名詞 rice は one で受けられない → American rice",
        "one は可算名詞の代わりにしか使えないので、不可算名詞 rice は one で受けられません。名詞をそのまま繰り返した (B) American rice が正解です。(A) American one・(C) one of America は one を使っているので誤り、(D) rice of America は「アメリカ産の米」を表す自然な形ではありません。",
        "日本で作られたお米とアメリカ産のお米の違いがわかりますか？",
    ),
    # ポイント【3】2 vs. 3 以上 — ■入試問題演習 1
    TL_CHOICE(
        "toplevel_ch18_18", 18, 18, 3,
        "We have two toys here. You may choose ------- of them.",
        ["this", "either", "the other", "that"], 2,
        "2 つのうちの「どちらか一方」→ either",
        "おもちゃは 2 つなので、「2 つのうちどちらか 1 つ」を表す (B) either が正解です（either of them）。3 つ以上なら any of them を使います。(A) this・(D) that は of them と組み合わせず、(C) the other は「もう一方」で、1 つ目が決まっていないこの文では使えません。",
        "ここに 2 つおもちゃがある。どちらか 1 つを選んでもいいよ。",
    ),
    TL_CHOICE(
        None, 18, 19, 3,
        ERROR_Q + "The prime minister Ⓐ<u>of</u> Japan refuses Ⓑ<u>to accept</u> Ⓒ<u>either</u> of Ⓓ<u>the</u> five new proposals Ⓔ<u>made by</u> the politicians.",
        ["of", "to accept", "either", "the", "made by"], 3,
        "3 つ以上には either ではなく any",
        "either は「2 つのうちのどちらか」にしか使えません。ここは the five new proposals（5 つの提案）なので、3 つ以上に使う any にして any of the five new proposals とします。よって (C) either が誤りで、any に訂正します。refuse to accept any of 〜 で「〜をどれも受け入れない」です。(A) of、(B) to accept（refuse to do）、(D) the、(E) made by（過去分詞の後置修飾）はいずれも正しい形です。",
        "日本の総理大臣は，その政治家たちが発案した 5 つの提案をすべて認めない。",
        badge="誤り箇所選択",
        fix="any",
    ),
    TL_CHOICE(
        "toplevel_ch18_20", 18, 20, 3,
        "“Which would you prefer, coffee or tea?”\n“-------, thank you.”",
        ["Neither", "No, I don't", "Why not", "Yes, I do"], 1,
        "2 つのうち「どちらも〜ない」→ Neither",
        "コーヒーと紅茶の 2 つから選ぶ質問に「どちらも結構です」と答えるので、2 つを両方否定する (A) Neither が正解です（3 つ以上なら None）。Which 〜? という疑問詞の疑問文には (B) No, I don't・(D) Yes, I do のように Yes / No で答えられず、(C) Why not は「もちろん」と誘いに応じる表現で、どちらかを選んでいません。",
        "「コーヒーと紅茶，どちらがいいですか？」「どちらも結構です」",
    ),
    TL_CHOICE(
        "toplevel_ch18_21", 18, 21, 3,
        "Mr. Roberts did not choose any of the three jackets because he found ------- satisfactory.",
        ["both of them", "either of them", "neither of them", "none of them"], 4,
        "3 つ以上のどれも〜ない → none of them",
        "ジャケットは 3 着なので、「どれも満足できなかった」は 3 つ以上を全部否定する none of them で表します。よって (D) が正解です。(C) neither of them は 2 つのときに使い、(A) both of them・(B) either of them は「満足できた」となって、どれも選ばなかったことと矛盾します。",
        "3 着のジャケットのうち，気に入るものが 1 つもなかったので，ロバートはどれも選ばなかった。",
    ),
    TL_CHOICE(
        "toplevel_ch18_22", 18, 22, 3,
        "Fortunately, ------- of the three school children were hurt yesterday.",
        ["either", "neither", "nobody", "none"], 4,
        "3 人以上のうち「誰も〜ない」→ none of 〜",
        "子供は 3 人なので、「3 人のうち誰もけがをしなかった」は 3 つ以上を全部否定する none of 〜 で表し、(D) none が正解です（Fortunately とも合う）。(A) either・(B) neither は 2 つのときに使い、(C) nobody は後ろに of 〜 を続けられません。",
        "幸運にも昨日，3 人の子供のうち，怪我をした子は 1 人もいなかった。",
    ),
    # ポイント【4】most などの用法 — ■入試問題演習 1
    TL_CHOICE(
        "toplevel_ch18_23", 18, 23, 4,
        "------- artists paint pictures to show other people what is important about life.",
        ["Almost", "Almost of", "Most", "Most of"], 3,
        "<most 名詞>「ほとんどの〜」（almost は副詞）",
        "空所の直後に名詞 artists があるので、名詞を修飾する形容詞の most を使い、Most artists「ほとんどの画家」とする (C) が正解です。(A) Almost は副詞なので名詞を直接修飾できず、(B) Almost of は almost に代名詞の用法が無いので不可、(D) Most of は後ろに the や所有格の付いた名詞（most of the artists）が必要です。",
        "画家のほとんどが他人に人生における重要なことを示すために絵を描く。",
    ),
    TL_CHOICE(
        None, 18, 24, 4,
        ERROR_Q + "I realized Ⓐ<u>most of</u> money Ⓑ<u>had been</u> spent, and the trip wasn't Ⓒ<u>even</u> half Ⓓ<u>over</u>.",
        ["most of", "had been", "even", "over"], 1,
        "<most of the 名詞> — of の後には the や所有格が必要",
        "代名詞の most を使う <most of 〜> では、of の後に the・所有格・these などの付いた特定の名詞がきます。most of money は誤りで、most of the money（そのお金のほとんど）または most money とします。よって (A) が誤りで、most of the に訂正します。(B) had been spent（過去完了の受動態）、(C) even（〜さえ）、(D) over（終わって）は正しい形です。",
        "ほとんどのお金を使い果たしたと気付いたが，旅行はまだ半分も終わっていなかった。",
        badge="誤り箇所選択",
        fix="most of the",
    ),
    TL_CHOICE(
        "toplevel_ch18_25", 18, 25, 4,
        "------- parents will go abroad next month.",
        ["Her both", "Both her", "Her both of", "Both her of"], 2,
        "<both 所有格 名詞>（both は所有格の前）",
        "both は the や所有格より前に置き、<both 所有格 名詞> の語順になります（both her parents ＝ both of her parents）。よって (B) Both her が正解です。(A) Her both は語順が逆、(C) Her both of・(D) Both her of は of の位置が誤りです。",
        "来月，彼女の両親が海外に行く予定だ。",
    ),
    TL_CHOICE(
        "toplevel_ch18_26", 18, 26, 4,
        "各英文の内容が合うように，空欄に入る最も適切なものを選びなさい。\nBecause she bought various things, she now has very little money left.\n＝ She has spent ------- money on various things.",
        ["almost", "most of", "most all", "almost all her"], 4,
        "<almost all 所有格 名詞>「ほとんどすべての〜」",
        "almost は副詞なので名詞 money を直接修飾できませんが、all を修飾して almost all（ほとんどすべての）とすることはできます。all の後には所有格の付いた名詞を続けられるので、(D) almost all her money「ほとんどすべてのお金」が正解です。(A) almost は名詞を修飾できず、(B) most of は後ろに the や所有格が必要、(C) most all という形はありません。",
        "彼女はいろんなものを買ったので，お金がほとんど手元に残っていない。＝彼女はいろんなものに，ほとんどすべてのお金を使った。",
    ),
    TL_CHOICE(
        "toplevel_ch18_27", 18, 27, 4,
        "------- of the three boys got a prize.",
        ["Both", "Each", "Every", "Almost"], 2,
        "<each of the 複数名詞>「〜のそれぞれ」（every は代名詞にならない）",
        "<each of the 複数名詞> は「〜のそれぞれ」で、each は代名詞として使えます。3 人の男の子それぞれが受賞したので (B) Each が正解です（動詞は単数扱い）。(A) Both は 2 つのときに使い、(C) Every・(D) Almost は代名詞の用法が無いので後ろに of を続けられません。",
        "3 人の男の子はそれぞれみな，受賞した。",
    ),
    # ■復習テスト (3)（既存 ID 3283。3266 と同じ問題なので dup 付き）
    TL_CHOICE(
        "toplevel_ch18_30", 18, 28, 4,
        FEW_DAYS_Q, FEW_DAYS_C, 2,
        "another few 複数名詞「もう少しの〜」",
        FEW_DAYS_BODY,
        "明日ここを発つ予定だったが，もう数日この街にいることにした。",
    ),
]

write_tl("toplevel_batch18.json", items)
