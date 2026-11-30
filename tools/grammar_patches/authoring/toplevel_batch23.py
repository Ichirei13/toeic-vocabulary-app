import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from toplevel_common import TL_CHOICE, TL_INPUT, TL_ORDER, write_tl

# 第 23 講 文型⑴・語法⑵（紙面 p.384〜393・解答 p.444〜445・復習テスト解答 p.451）
# ■復習テスト (1)〜(5) は入試問題演習の再掲（全問重複）なので登録しない。
# ポイント【1】の「予習課題」（get を使った 5 文の和訳）は解答が無いので登録しない。

items = [
    # ポイント【1】5 文型の「意味」— ■入試問題演習 1
    TL_CHOICE(
        None, 23, 1, 1,
        "下線部を和訳した文として最も適切なものを選びなさい。\nThe woman tried to shout out \"Help!\" but <u>the word stuck in her throat</u>.",
        [
            "その言葉を何度も繰り返した",
            "のどを痛めてしまった",
            "声にならなかった",
            "その言葉が心に刻まれた",
        ], 3,
        "第 1 文型（SV）は「存在・移動」— stick in one's throat「のどにひっかかって出てこない」",
        "the word stuck in her throat は第 1 文型（SV ＋ 場所の M）で、「その言葉がのど（の中）にくっついて（とどまって）いた」＝「言葉がのどにつかえて出てこなかった」を表します。「助けて」と叫ぼうとしたが、という前半とつなげて「声にならなかった」と訳す (C) が正解です。第 1 文型の動詞は「いる・ある（存在）」「動く（移動）」の意味になると考えるとわかりやすくなります。(A)(B)(D) はいずれも英文に無い内容です。",
        "その女性は「助けて」と叫ぼうとしたが，声にならなかった。",
        badge="英文和訳",
    ),
    # ポイント【2】第 4 文型の「2 面性」— ■入試問題演習 1
    TL_CHOICE(
        "toplevel_ch23_02", 23, 2, 2,
        "We must keep in mind that smoking ------- us more harm than good.",
        ["damages", "does", "gets", "makes"], 2,
        "<do 人 harm>「人に害を与える」（give 型の第 4 文型）",
        "第 4 文型 <SVO₁O₂> の基本の意味は「与える」で、do も <do 人 harm[good]>（人に害［利益］を与える）の形で使います。smoking does us more harm than good で「喫煙は私たちに利益より害を与える」となるので (B) does が正解です。(A) damages は直後に人を置くと目的語が 2 つ取れず、(C) gets・(D) makes は harm と組み合わせて「害を与える」の意味になりません。",
        "たばこは体に利益というより害を与えると心に留めておかないといけない。",
    ),
    TL_CHOICE(
        "toplevel_ch23_03", 23, 3, 2,
        "Would you ------- me a favor?",
        ["do", "get", "find", "take"], 1,
        "<do 人 a favor>「人の頼みを聞く」",
        "<do 人 a favor> は「人に好意（親切な行い）を与える」＝「人の頼みを聞く」という give 型の第 4 文型です。Would you do me a favor? で「お願いがあるのですが」となる (A) do が正解です。(B) get・(C) find・(D) take は a favor と組み合わせてこの意味になりません。",
        "お願いがあるのですが。",
        note="May I ask you a favor? / May I ask a favor of you? も同じ意味の決まった言い方です。",
    ),
    TL_INPUT(
        None, 23, 4, 2,
        "次の 3 つの英文の空所を共通の 1 語で埋めるとすれば，どのような語が最も適切か。英単語 1 つを書きなさい。\n(1) To do him -------, he is a hard-working man.\n(2) The terrorists were finally brought to -------.\n(3) It is very important to treat all people with -------.",
        "justice",
        "<do 人 justice>「人を公平に評価する」— justice「公正・裁き」",
        "(1) は <do 人 justice>（人に公正さを与える＝人を公平に扱う・正当に評価する）で、To do him justice は「公平に判断すると」。(2) は bring 〜 to justice「〜を裁判にかける」、(3) は treat 人 with justice「人を公正に扱う」です。3 つとも justice（公正・裁き）が入ります。",
        "(1) 公平に判断すると，彼は熱心な労働者です。\n(2) テロリストはついに裁判にかけられた。\n(3) どんな人に対しても公平に接するのはとても大切なことです。",
        prompt="1語を入力",
    ),
    # ■入試問題演習 2
    TL_INPUT(
        None, 23, 5, 2,
        "日本文に合うように，c で始まる適切な 1 語を入れなさい。\n「過労のため彼は命をなくした。」\nOverwork (c-------) him his life.",
        "cost",
        "take 型の第 4 文型 <cost 人 物>「人から物を奪う」",
        "第 4 文型には「与える」の give 型のほかに、「奪う」の take 型があります。cost は take 型で <cost 人 物>（人から物を奪う・人に物を犠牲にさせる）の形をとり、Overwork cost him his life. で「過労が彼から命を奪った」＝「過労のため彼は命をなくした」です。cost は過去形も cost。",
        "過労のため彼は命をなくした。",
        prompt="c で始まる 1 語を入力",
    ),
    TL_ORDER(
        None, 23, 6, 2,
        "日本文に合うように，[ ]内の語句を並べかえて正しい英文を完成させなさい。",
        "「彼が e メールをくれたので，わざわざそこに出かける手間が省けました。」",
        "[ ------- ].",
        ["me", "e-mail", "going", "trouble", "his", "there", "the", "saved", "of"],
        ["His", "e-mail", "saved", "me", "the", "trouble", "of", "going", "there"],
        "take 型の第 4 文型 <save 人 the trouble of -ing>「人の〜する手間を省く」",
        "save は take 型の第 4 文型で、<save 人 物>（人から物を取り除く＝人の物を省く）の形をとります。無生物主語 His e-mail を S にして、His e-mail saved me the trouble of going there.「彼のメールが私からそこへ行く手間を省いた」とします。",
        "彼が e メールをくれたので，わざわざそこに出かける手間が省けました。",
    ),
    TL_CHOICE(
        "toplevel_ch23_09", 23, 7, 2,
        "I ------- Susan some money and must pay her back by next Tuesday.",
        ["borrowed", "loaned", "owe", "own"], 3,
        "<owe 人 物>「人に物を借りている」",
        "owe は <owe 人 物>（人に物を借りている・負っている）の形をとる第 4 文型の動詞です。後半の must pay her back（彼女に返さなければならない）とつながるのは「スーザンにお金を借りている」の (C) owe です。(A) borrowed は <borrow 物 from 人> の形で人を直接置けず、(B) loaned は「貸した」で意味が逆、(D) own は「所有する」で目的語を 2 つとれません。",
        "私はスーザンにお金を借りていて，来週の火曜日までに返さなくてはならない。",
    ),
    TL_CHOICE(
        "toplevel_ch23_10", 23, 8, 2,
        "Could you ------- me a few minutes?",
        ["borrow", "take", "spare", "make"], 3,
        "<spare 人 時間>「人に時間を割く」（give 型の spare）",
        "spare は give 型で <spare 人 物>（人に物を割いてあげる）、take 型で <spare 人 物>（人に物を省いてやる）の 2 つの意味があります。ここは「少し時間を割いてもらえますか」という give 型の (C) spare が正解です。(A) borrow は人を直接目的語にとれず、(B) take・(D) make では「時間を割く」の意味になりません。",
        "少しだけお時間よろしいでしょうか？",
    ),
    # ポイント【3】SV 人 to 〜 は「第 5 文型」— ■入試問題演習 1
    TL_CHOICE(
        None, 23, 9, 3,
        "次の文を直接話法に書き換えた場合，正しいものを選びなさい。\nI asked the doctor to send me to a psychiatrist.\n（psychiatrist「精神科医」）",
        [
            "I said to the doctor, \"Would you like me to send a psychiatrist to you?\"",
            "I said to the doctor, \"Where do you want me to send a psychiatrist?\"",
            "I said to the doctor, \"Please send me to a psychiatrist.\"",
            "I said to the doctor, \"Do you send me to a psychiatrist?\"",
        ], 3,
        "<ask 人 to do>（第 5 文型）＝「人に〜するよう頼む」→ 直接話法は Please 〜",
        "<ask 人 to do> は第 5 文型で、「人が〜する」という関係（the doctor が send me to a psychiatrist する）を頼む形です。直接話法にすると、医者に向かって「私を精神科医のところに行かせてください」と依頼する Please send me to a psychiatrist. になるので (C) が正解です。(A)(B) は精神科医を送るのが「私」になり、(D) は依頼ではなく単なる疑問文です。",
        "医者が私を精神科医のところへ連れていって欲しいと，私が頼んだ。",
    ),
    TL_CHOICE(
        None, 23, 10, 3,
        "次の英文を読み，問いの答えとして最も適切なものを選びなさい。\nWhen I was a child, I begged my parents to tell me a story about the old days. Most often, my father told the stories, and it was he who taught me to love stories.\nQ: The writer of this passage -------",
        [
            "owes his love of stories to his father.",
            "raised two hound dogs.",
            "cried when he parted with two little foxes.",
            "asked his parents to live in a log cabin.",
        ], 1,
        "<teach 人 to do>（第 5 文型）と <owe A to B>「A は B のおかげだ」",
        "it was he who taught me to love stories は強調構文で、<teach 人 to do>（人に〜するように教える）を使って「物語を好きになるよう私に教えたのは父だった」と述べています。これを <owe A to B>（A は B のおかげだ）で言い換えた (A)「物語好きは父のおかげだ」が正解です。(B)(C)(D) は本文に書かれていません。begged my parents to tell me 〜 も <beg 人 to do>（人に〜してと頼む）の第 5 文型です。",
        "私は子どものころ，昔の話をしてくれるように両親に頼んだものだ。たいていは私の父が話をしてくれた。そして，物語が好きになるようにと私に教育したのは他の誰でもない，私の父であった。",
    ),
]

write_tl("toplevel_batch23.json", items)
