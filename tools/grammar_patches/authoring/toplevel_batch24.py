import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from toplevel_common import TL_CHOICE, TL_INPUT, TL_ORDER, write_tl

# 第 24 講 文型⑵（紙面 p.394〜410・解答 p.446〜449・復習テスト解答 p.451〜452）
# ■復習テスト (1)〜(6) は入試問題演習の再掲なので登録しない。
# 既存 ID 3348（toplevel_ch24_31）は復習テスト (5) から取り込まれていたが、元の入試問題演習
# ポイント【2】[2](2)（get your hair cut）は未収録だった。同じ問題なので 3348 をその位置（seq 18）として使い、
# 新規には追加しない。
ERROR_Q = "次の英文の下線部のうち，文法的に誤っているものを選びなさい。\n"
ORDER_JP = "日本文に合うように，[ ]内の語句を並べかえて正しい英文を完成させなさい。"

items = [
    # ポイント【1】SVOC（全体像と解法）／使役動詞・知覚動詞 — ■入試問題演習 1
    TL_INPUT(
        None, 24, 1, 1,
        "与えられた語句を用いて，11語の英文にしなさい。\n「彼は会議で自分の考えをわかってもらうのに苦労した。」\n[ a hard time / himself / at the meeting ]",
        "He had a hard time making himself understood at the meeting.",
        "<make oneself understood>「自分の考えをわかってもらう」",
        "<have a hard time -ing> は「〜するのに苦労する」。「自分の考えをわかってもらう」は使役動詞 make を使った <make oneself understood>（自分を理解される状態にする）で表します。O（himself）と C の関係は「彼が理解される」という受動なので、C は過去分詞 understood です。",
        "彼は会議で自分の考えをわかってもらうのに苦労した。",
        prompt="11語の英文を入力",
    ),
    TL_CHOICE(
        "toplevel_ch24_02", 24, 2, 1,
        "I try to ------- the message.",
        ["make him to understand, but he never gets", "make him understand, but he never gets", "make him understood, but he never receives", "making him understand, but he never catches"], 2,
        "使役動詞 <make O 原形>（O と C は「する」関係）",
        "使役動詞 make は <make O C> の形で、O（him）と C の関係が「彼が理解する」という能動なら C は原形にします。make him understand の (B) が正解で、後半の he never gets the message は「彼は決して真意を理解しない」（get the message「真意を理解する」）です。(A) は to が不要、(C) は understood で「彼が理解される」になり、(D) は try to の後なので making は使えません。",
        "彼に理解させようとするのだが，彼は決して分かってくれない。",
    ),
    TL_CHOICE(
        "toplevel_ch24_03", 24, 3, 1,
        "I couldn't make myself ------- above the loud noise.",
        ["hear", "heard", "hearing", "to hear"], 2,
        "<make oneself heard>「自分の声を聞いてもらう」（O と C は受動）",
        "O の myself と C の関係は「私（の声）が聞かれる」という受動なので、C は過去分詞の (B) heard になります。<make oneself heard> で「自分の声を（相手に）聞いてもらう」、above the loud noise は「大きな騒音に負けずに」です。(A) hear は「私が聞く」という能動になり、(C) hearing・(D) to hear は make の C の形として使えません。",
        "周囲の騒音にかき消されて，私の声は聞こえなかった。",
    ),
    TL_CHOICE(
        "toplevel_ch24_04", 24, 4, 1,
        "We had ------- in the typhoon last night.",
        ["blown off our roof", "blown our roof off", "our roof to be blown", "our roof blown off"], 4,
        "<have O p.p.>「O を〜される（被害）」",
        "使役動詞 have は <have O C> の形で、O（our roof）と C が「屋根が吹き飛ばされる」という受動なら C は過去分詞にします。have our roof blown off で「屋根を吹き飛ばされる（被害）」となる (D) が正解です。(A)(B) は had blown で過去完了になり「私たちが屋根を吹き飛ばした」となって意味が通らず、(C) は have の C に to be p.p. を使えません。",
        "昨晩の台風で屋根が吹き飛んでしまった。",
    ),
    TL_CHOICE(
        "toplevel_ch24_05", 24, 5, 1,
        "Although her parents had said \"no\" for a long time, they finally ------- her go to Europe alone.",
        ["allowed", "got", "let", "made"], 3,
        "使役動詞 <let O 原形>「O に〜させてやる（許可）」",
        "空所の後は her go（O ＋ 原形）なので、C に原形をとる使役動詞が必要です。ずっと反対していた両親が「ついに許した」という許可の意味なので (C) let が正解です。(D) made は「無理やり〜させた（強制）」で意味が合わず、(A) allowed・(B) got は <allow / get O to do> の形で to が必要です。",
        "両親はずっとダメだと言っていたのだが，ついに彼女がヨーロッパに一人で行くことを許可した。",
    ),
    # ■入試問題演習 2
    TL_INPUT(
        None, 24, 6, 1,
        "与えられた語句を用いて，7語の英文にしなさい。\n「もう一度やって見せて。」\n[ Let / it ]",
        "Let me see you do it again.",
        "<let O 原形> と知覚動詞 <see O 原形> の組み合わせ",
        "「やって見せて」は「私にあなたがそれをするのを見させて」と考え、使役動詞 let で Let me see 〜 とします。さらに知覚動詞 see の <see O 原形>（O が〜するのを見る）で see you do it again と続け、7 語になります。",
        "もう一度やって見せて。",
        prompt="7語の英文を入力",
    ),
    TL_CHOICE(
        "toplevel_ch24_07", 24, 7, 1,
        "Now a success, she soon found herself ------- to parties with the rich and famous.",
        ["invite", "invited", "inviting", "to invite"], 2,
        "<find oneself p.p.>「気がつくと〜されている」",
        "<find O C>（O が C だとわかる）で、O の herself と C の関係は「彼女がパーティーに招待される」という受動なので、C は過去分詞の (B) invited です。find oneself 〜 で「気がつくと〜している」という意味になります。(A) invite・(C) inviting・(D) to invite は「彼女が招待する」という能動の意味になります。",
        "いまやもう成功者なので，彼女は富裕層や有名人と共にパーティーに招待された。",
    ),
    # ■入試問題演習 3
    TL_CHOICE(
        "toplevel_ch24_08", 24, 8, 1,
        "I found my cat ------- under the bed in my brother's room.",
        ["lay", "laying", "lie", "lying"], 4,
        "<find O -ing>「O が〜しているのを見つける」— lie の -ing は lying",
        "<find O C> で、O の my cat と C の関係は「猫が（ベッドの下に）横たわっている」という能動・進行なので、C は現在分詞にします。自動詞 lie（横たわる）の -ing 形は lying なので (D) が正解です。(B) laying は他動詞 lay（横たえる）の -ing 形で目的語が必要、(A) lay・(C) lie は find の C の形として使えません。",
        "私の飼っている猫が，兄の部屋のベッドの下にいるのを見つけた。",
    ),
    TL_CHOICE(
        "toplevel_ch24_09", 24, 9, 1,
        "The teacher caught one of her students ------- out of the classroom.",
        ["to sneak", "sneaking", "snuck", "sneak"], 2,
        "<catch O -ing>「O が〜しているところを見つける」",
        "catch は <catch O -ing>（O が〜しているところを見つける・捕まえる）の形をとり、C に原形や to 不定詞はとりません。「生徒が教室をこっそり抜け出そうとしているところ」なので (B) sneaking が正解です。(A) to sneak・(D) sneak は catch の C の形として使えず、(C) snuck は過去形で C になりません。",
        "先生は生徒の一人がこっそり教室を抜け出そうとしているのを見つけた。",
    ),
    TL_CHOICE(
        None, 24, 10, 1,
        ERROR_Q + "Did you turn Ⓐ<u>off</u> the stove Ⓑ<u>in</u> the kitchen? I think I Ⓒ<u>can</u> smell something Ⓓ<u>to burn</u>.",
        ["off", "in", "can", "to burn"], 4,
        "知覚動詞 <smell O -ing>「O が〜しているにおいがする」",
        "smell は知覚動詞で、<smell O -ing>（O が〜しているにおいがする）の形をとり、C に to 不定詞はとりません。「何かが燃えている」という進行中の動作なので、(D) to burn を burning に直します。(A) turn off（消す）、(B) in the kitchen、(C) can smell（においがする）は正しい形です。",
        "台所のコンロを消した？ 何か燃えているにおいがする気がするんだけど。",
        badge="誤り箇所選択",
        fix="burning",
    ),
    TL_INPUT(
        None, 24, 11, 1,
        "与えられた語句を用いて，12語の英文にしなさい。\n「私は彼がその箱からなにかつぼのようなものを取りだすのを見た。」\n[ saw / out / something like a pot ]",
        [
            "I saw him take out something like a pot from the box.",
            "I saw him take something like a pot out of the box.",
        ],
        "知覚動詞 <see O 原形>「O が〜するのを見る」",
        "知覚動詞 see は <see O 原形>（O が〜するのを見る）の形をとります。「彼が取り出す」は能動なので C は原形 take で、I saw him take out something like a pot from the box. とします（take 〜 out of the box でも 12 語）。",
        "私は彼がその箱からなにかつぼのようなものを取りだすのを見た。",
        prompt="12語の英文を入力",
    ),
    # ポイント【2】使役もどき（keep・leave・get）の語法 — ■入試問題演習 1
    TL_CHOICE(
        "toplevel_ch24_12", 24, 12, 2,
        "You'd better keep the door ------- when you are out.",
        ["lock", "locked", "locking", "to lock"], 2,
        "<keep O p.p.>「O を〜された状態にしておく」",
        "keep は <keep O C>（O を C のままにしておく）の形をとります。O の the door と C の関係は「ドアが鍵をかけられる」という受動なので、C は過去分詞の (B) locked です。(A) lock・(D) to lock は keep の C の形として使えず、(C) locking は「ドアが鍵をかける」という能動になります。",
        "外出するときは，ドアに鍵をしなさい。",
    ),
    TL_CHOICE(
        "toplevel_ch24_13", 24, 13, 2,
        "You shouldn't leave your car engine ------- when you are parked.",
        ["run", "running", "to have run", "to run"], 2,
        "<leave O -ing>「O を〜させっぱなしにする」",
        "leave は <leave O C>（O を C のまま放っておく）の形をとります。O の your car engine と C の関係は「エンジンが動いている」という能動・進行なので、C は現在分詞の (B) running です（エンジンをかけっぱなしにする）。(A) run・(C) to have run・(D) to run は leave の C の形として使えません。",
        "駐車中はエンジンをかけっぱなしにしてはいけません。",
    ),
    TL_CHOICE(
        "toplevel_ch24_14", 24, 14, 2,
        "Be sure to keep your seat belt ------- until the sign is turned off.",
        ["fasten", "to fasten", "be fastened", "fastened"], 4,
        "<keep O p.p.> — シートベルトは「締められる」側",
        "<keep O C> で、O の your seat belt と C の関係は「シートベルトが締められる」という受動なので、C は過去分詞の (D) fastened です。(A) fasten・(B) to fasten・(C) be fastened は keep の C の形として使えません。",
        "サインが消えるまでシートベルトをお締め下さい。",
    ),
    TL_INPUT(
        None, 24, 15, 2,
        "与えられた語句を用いて，11語の英文にしなさい。\n「この寒いのに，彼女を外で待たせておいてはいけませんよ。」\n[ should / leave / outside in this cold weather ]",
        "You should not leave her waiting outside in this cold weather.",
        "<leave O -ing>「O を〜させたままにしておく」",
        "「彼女を外で待たせておく」は、<leave O -ing>（O を〜させっぱなしにする）を使って leave her waiting outside とします。O の her と C の関係は「彼女が待っている」という能動なので現在分詞 waiting です。should not を使って 11 語になります（shouldn't にすると 10 語）。",
        "この寒いのに，彼女を外で待たせておいてはいけませんよ。",
        prompt="11語の英文を入力",
    ),
    TL_INPUT(
        None, 24, 16, 2,
        "与えられた語句を用いて，6語の英文にしなさい。\n「このドアはふだんはロックしてあります。」\n[ This door / kept ]",
        "This door is usually kept locked.",
        "<keep O p.p.> の受動態 — O is kept p.p.",
        "能動態は (We) usually keep this door locked.（<keep O p.p.>：ドアを鍵がかかった状態にしておく）です。This door を主語にした受動態にすると、O の後ろにあった C の locked がそのまま残って This door is usually kept locked. となります。頻度の副詞 usually は be 動詞の後に置きます。",
        "このドアはふだんはロックしてあります。",
        prompt="6語の英文を入力",
    ),
    # ■入試問題演習 2
    TL_CHOICE(
        None, 24, 17, 2,
        ERROR_Q + "We Ⓐ<u>would like to</u> get a lot of people Ⓑ<u>signed</u> the letter Ⓒ<u>opposing</u> wars Ⓓ<u>in the world</u>.",
        ["would like to", "signed", "opposing", "in the world"], 2,
        "<get 人 to do>「人に〜してもらう」（get は to が必要）",
        "get は使役もどきの動詞で、O と C が「人が〜する」という能動の関係なら <get 人 to do> の形をとります（make・have と違って to が必要）。「多くの人に署名してもらう」なので、(B) signed を to sign に直します。signed にすると「人々が署名される」という受動になり、後ろの the letter ともつながりません。(A) would like to、(C) opposing（〜に反対する。the letter を後ろから修飾）、(D) in the world は正しい形です。",
        "世界中の戦争に反対するという声明に，多くの人が署名してくれたらうれしいです。",
        badge="誤り箇所選択",
        fix="to sign",
    ),
    TL_CHOICE(
        "toplevel_ch24_31", 24, 18, 2,
        "You should get your hair -------.",
        ["cutting", "to be cut", "cut", "cuts"], 3,
        "<get O p.p.>「O を〜してもらう」",
        "<get O C> で、O の your hair と C の関係は「髪が切られる」という受動なので、C は過去分詞にします。cut は過去分詞も cut なので (C) が正解です（get your hair cut「髪を切ってもらう」）。(A) cutting は「髪が切る」という能動になり、(B) to be cut・(D) cuts は get の C の形として使えません。",
        "髪を切ってもらったほうがいいよ。",
    ),
    # ポイント【3】その他の SVOC（SV 人 to 〜／help／regard 型）— ■入試問題演習 1
    TL_ORDER(
        None, 24, 19, 3,
        ORDER_JP,
        "「手厳しい批評のためにその作家は創作の執筆を断念してしまった。」",
        "[ ------- ].",
        ["to", "the author", "of fiction", "caused", "give", "bitter criticism", "the writing", "up"],
        ["Bitter criticism", "caused", "the author", "to", "give", "up", "the writing", "of fiction"],
        "<cause 人 to do>「（原因が）人に〜させる」（無生物主語）",
        "cause は <cause 人 to do>（人が〜する原因となる）の形をとる「SV 人 to 〜」型の動詞です。原因の Bitter criticism を主語にして、Bitter criticism caused the author to give up the writing of fiction. とします。give up 〜 は「〜をやめる・断念する」。",
        "手厳しい批評のためにその作家は創作の執筆を断念してしまった。",
    ),
    TL_CHOICE(
        "toplevel_ch24_20", 24, 20, 3,
        "Mariko is ------- to become a jazz singer and practices very hard every day.",
        ["aimed", "decided", "determined", "tried"], 3,
        "<be determined to do>「〜しようと決心している」",
        "determine は <determine 人 to do>（人に〜する決心をさせる）の形をとり、受動態の <be determined to do> で「〜しようと決心している」になります。よって (C) determined が正解です。(B) decided は decide が <decide 人 to do> の形をとらないので be decided to do とは言えず、(A) aimed・(D) tried も be 〜 to do の形では使いません。",
        "マリコはジャズ歌手になろうと決心していて毎日とても熱心に練習している。",
    ),
    TL_CHOICE(
        None, 24, 21, 3,
        "2 つの英文がほぼ同じ意味になるように，空所に入れるのに最も適当な語を選びなさい。\nIf you follow this street, you will get to the station.\n＝ This street will ------- you to the station.",
        ["allow", "make", "invite", "lead"], 4,
        "<lead 人 to 〜>「（道が）人を〜に導く」（無生物主語）",
        "無生物主語 This street を使って「この道があなたを駅に導く」＝「この道を行けば駅に着く」と言い換えます。<lead 人 to 場所>（人を〜に導く）の (D) lead が正解です。(A) allow・(B) make・(C) invite は「人を場所に連れて行く」という意味で to 場所 と組み合わせられません。",
        "この道を行けば駅に着く。",
    ),
    TL_ORDER(
        None, 24, 22, 3,
        "[ ]内の語句を並べかえて正しい英文を完成させなさい。",
        "A: I suppose nothing ever stays the same.",
        "B: We're [ ------- ].",
        ["expect", "foolish", "to", "if", "it", "we"],
        ["foolish", "if", "we", "expect", "it", "to"],
        "<expect 人 to do> と代不定詞 to（to stay the same の省略）",
        "We're foolish（私たちは愚かだ）に条件の if we expect 〜 を続けます。expect は <expect O to do>（O が〜すると期待する）の形をとり、it（＝ nothing / 物事）と、前の文と重なる stay the same を省略した代不定詞 to で expect it to (stay the same) とします。",
        "A：いつまでも同じままでいるものなんて，何もないと思う。\nB：ずっと同じでいることを期待するとしたら，バカだよね。",
    ),
    # ■入試問題演習 2
    TL_INPUT(
        None, 24, 23, 3,
        "与えられた語句を用いて，10語の英文にしなさい。\n「おかあさんが食器をかたづけるのを手伝ったら？」\n[ Why / you / your mother / put ]",
        [
            "Why don't you help your mother put away the dishes?",
            "Why don't you help your mother put the dishes away?",
        ],
        "<help 人 (to) 原形>「人が〜するのを手伝う」",
        "help は <help 人 (to) 原形>（人が〜するのを手伝う）の形をとり、to は省略できます。「手伝ったら？」は Why don't you 〜?（〜したらどう？）で表し、Why don't you help your mother put away the dishes? とします（put the dishes away でも可）。don't を 1 語と数えて 10 語です。",
        "おかあさんが食器をかたづけるのを手伝ったら？",
        prompt="10語の英文を入力",
    ),
    TL_ORDER(
        None, 24, 24, 3,
        ORDER_JP,
        "「私の仕事を，手伝ってくれませんか。」",
        "Would [ ------- ]?",
        ["me", "task", "help", "with", "my", "you"],
        ["you", "help", "me", "with", "my", "task"],
        "<help 人 with 物>「人の物を手伝う」",
        "help は「人」を目的語にとり、手伝う内容（物）は with で表して <help 人 with 物>（人の物を手伝う）とします。help my task のように物を直接目的語にしないのがポイントです。Would you help me with my task? で「私の仕事を手伝ってくれませんか」です。",
        "私の仕事を，手伝ってくれませんか。",
    ),
    # ■入試問題演習 3
    TL_CHOICE(
        "toplevel_ch24_25", 24, 25, 3,
        "Soccer is regarded ------- the world sport because it is played all over the world.",
        ["of", "as", "for", "to"], 2,
        "<regard A as B>「A を B とみなす」の受動態",
        "<regard A as B>（A を B とみなす）を受動態にすると <A is regarded as B> になります。サッカーが「世界的なスポーツとみなされている」となるので (B) as が正解です。同じ形をとる動詞に look on A as B・think of A as B・see A as B などがあります。(A) of・(C) for・(D) to は regard と組み合わせてこの意味になりません。",
        "サッカーは世界中でプレーされているので，世界的なスポーツとみなされている。",
    ),
    TL_CHOICE(
        None, 24, 26, 3,
        "下線部を和訳した文として最も適切なものを選びなさい。\nIt is common for Americans to offer extravagant praise both publicly (on award and recognition ceremonies) and privately (with expression like \"Great!,\" \"Good job!,\" and \"Terrific!\"). <u>Self-evidently good as this may seem to Americans, Japanese tend to regard such displays as inappropriate and embarrassing.</u>",
        [
            "アメリカ人に良く思われるように，日本人はそのような賞賛を不適切でばつの悪いものとみなしがちである。",
            "これはアメリカ人にとって明らかに良いことなので，日本人もそのような賞賛を不適切でばつの悪いものとはみなさない。",
            "このことはアメリカ人には自明なほど良いことに思えるかもしれないが，日本人はそのように賞賛することを不適切でばつの悪いことと思いがちである。",
            "アメリカ人と同じくらい，日本人もそのような賞賛を良いものとみなす傾向がある。",
        ], 3,
        "<形容詞 as S V>「〜だけれども」（譲歩）＋ <regard A as B>",
        "Self-evidently good as this may seem to Americans は <形容詞 as S V>（S は〜だけれども）という譲歩の形で、「これはアメリカ人には自明なほど良いことに思えるかもしれないが」となります。後半は <regard A as B>（A を B とみなす）で「日本人はそうした賞賛を不適切でばつの悪いことと思いがちだ」。よって (C) が正解です。(A) は as を「〜ように」、(B) は「〜なので」と読み、(D) は後半の内容を取り違えています。",
        "アメリカ人が，公の場面（賞の授与式や表彰式）や，私的な場面（「すばらしい」「よくできた」「ものすごくいい」といった表現でほめるとき）どちらであれ，公私を問わず他人を大げさにほめることはよくあることだ。そのように公私問わず他人を大げさにほめることは，アメリカ人には自明なほど良いことに思えるかもしれないが，日本人はそのように賞賛することは不適切でばつの悪いことと思いがちである。",
        badge="英文和訳",
    ),
]

write_tl("toplevel_batch24.json", items)
