import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from toplevel_common import TL_CHOICE, TL_INPUT, TL_ORDER, write_tl

items = [
    # ポイント【0】 -ing と p.p. の全体像
    TL_CHOICE(
        None, 10, 1, 0,
        "見出しの英文と下線部の文法的用法が最も近いものを 1 つ選びなさい。\nMy mother's only hobby is <u>knitting</u>.",
        [
            "He is being kind to me.",
            "My friends enjoy skiing.",
            "Something surprising may happen to me.",
            "I found her skipping around in the garden.",
        ], 2,
        "名詞の働きをする -ing（動名詞）の判別",
        "見出し文の knitting は is の補語（C）として「〜すること（編み物）」を表す【動名詞】（名詞の働き）です。各選択肢の -ing（being / skiing / surprising / skipping）のうち、enjoy の目的語（O）として「〜すること（スキー）」を表す【動名詞】である (B) skiing が同じ用法で正解です。(A) being は be＋being で進行形を作る【現在分詞（分詞の形容詞的用法）】（「今だけは親切にしてくれる」）、(C) surprising は Something を後ろから修飾する【現在分詞（分詞の形容詞的用法）】、(D) skipping は find O C の補語 C となる【現在分詞（分詞の形容詞的用法）】です。",
        "母の唯一の趣味は編み物です。（正解文: 私の友達はスキーを楽しむ。）",
        note="各選択肢の訳: (A) 彼は今だけは私に親切にしてくれる。 / (B) 私の友達はスキーを楽しむ。 / (C) 何か驚くようなことが私のもとに起こるかもしれない。 / (D) 彼女が庭でスキップしているのを見た。",
    ),
    TL_CHOICE(
        None, 10, 2, 0,
        "見出しの英文と下線部の文法的用法が最も近いものを 1 つ選びなさい。\nAny coin <u>found</u> on this site must be handed to the police.",
        [
            "Papers were brought to us to sign.",
            "One of the questions debated in Parliament yesterday was to do with unemployment.",
            "I've known Joe for years.",
            "Completely defeated in this fight, he remained a popular boxer.",
        ], 2,
        "名詞を修飾する過去分詞（分詞の形容詞的用法）の判別",
        "見出し文の found（〜で見つかった）は直前の名詞 coin を後ろから修飾する【分詞の形容詞的用法（過去分詞）】です。各選択肢の過去分詞（brought / debated / known / defeated）のうち、直前の名詞 the questions を後ろから修飾する【分詞の形容詞的用法】である (B) debated が同じ用法で正解です。(A) brought は <be + p.p.> で受動態の一部、(C) known は <have + p.p.> で現在完了形の一部、(D) defeated は文全体を修飾して副詞の働きをする【分詞構文】（「完敗したものの」＝譲歩）です。",
        "ここで見つけたお金はどんなものでも，警察に届けなくてはならない。（正解文: 昨日，国会で話し合われた議題の 1 つは失業をどうするかだった。）",
        note="各選択肢の訳: (A) 署名するように紙が私たちに渡された。 / (B) 昨日，国会で話し合われた議題の1つは失業をどうするかだった。 / (C) ジョーとは何年も前からの知り合いです。 / (D) この試合では完敗したものの，彼のボクサーとしての人気は続いた。",
    ),
    TL_CHOICE(
        None, 10, 3, 0,
        "見出しの英文と下線部の文法的用法が最も近いものを 1 つ選びなさい。\n“Hello,” said Tom, <u>smiling</u>.",
        [
            "The girl, closing her eyes, listened to the music.",
            "He succeeded in solving the difficult problem.",
            "I saw many people passing by.",
            "It is from my pen pal living in England.",
        ], 1,
        "副詞の働きをする -ing（分詞構文）の判別",
        "見出し文の smiling（微笑みながら）は動詞 said を修飾して副詞の働きをする【分詞構文】（動副詞）です。各選択肢の -ing（closing / solving / passing / living）のうち、同様に動詞 listened を修飾して「目を閉じて（＝閉じながら）」を表す【分詞構文】である (A) closing が同じ用法で正解です。(B) solving は前置詞 in の目的語になる【動名詞】、(C) passing は <see O C> の補語 C になる【分詞の形容詞的用法】、(D) living は直前の名詞 my pen pal を後ろから修飾する【分詞の形容詞的用法】です。",
        "微笑みながら，「こんにちは」とトムは言った。（正解文: 彼女は目を閉じて音楽を聴いた。）",
        note="各選択肢の訳: (A) 彼女は目を閉じて音楽を聴いた。 / (B) 彼は難しい問題を解くことに成功した。 / (C) 多くの人が通り過ぎるのを見た。 / (D) これはイギリスに住んでいる私の文通相手からです。",
    ),
    # ポイント【1】 分詞の形容詞用法（名詞を修飾する分詞）
    TL_CHOICE(
        None, 10, 4, 1,
        "【不適当なものを選択】次の問いに答えなさい。\nHiring a car under an <u>assumed</u> name, he drove to Cherbourg, changed his name again and sailed on the 'Titanic'.\nQ : Which <u>one</u> of the following words does <u>not</u> have the same meaning as “<u>assumed</u>” in the text?",
        ["pretended", "artificial", "genuine", "false"], 3,
        "分詞の形容詞用法 assumed「偽りの・仮の」の同義・反意判定",
        "設問は「本文中の assumed と同じ意味を持たない（＝意味が異なる）語を 1 つ選べ」という否定（NOT）の問いです。an assumed name は過去分詞 assumed（装われた・偽りの）が後ろの名詞 name を前から修飾する分詞の形容詞的用法で、「偽名」という意味になります。(A) pretended「見せかけの・偽りの」、(B) artificial「人工の・作り物の」、(D) false「偽の」はいずれも「本物ではない・偽りの」を表すのに対し、(C) genuine は「本物の・真正の」という正反対の意味になるため、(C) genuine が正解です。",
        "彼は偽名を使って車を借りてシェルブールまで行き，また名前を変えてタイタニック号に乗船した。",
        note="設問文中の does not have the same meaning（同じ意味を持たない）を見落とさないよう注意しましょう。",
        badge="不適当選択",
    ),
    # ポイント【2】 感情他動詞（意味／ -ing と -ed の判別）
    TL_CHOICE(
        "toplevel_ch10_05", 10, 5, 2,
        "The game was -------, but I was disappointed at the result.",
        ["exciting", "excited", "boring", "bored"], 1,
        "感情他動詞 excite「ワクワクさせる」の -ing / -ed 判別",
        "感情他動詞はすべて「（人に）〜という感情を抱かせる」という意味を表します。主語 The game（その試合）は観客にワクワク感を「与える側」なので、現在分詞 -ing を選びます。後半が「しかし（but）結果にはがっかりだった」と逆接で繋がることから、「退屈させる」の (C) boring ではなく「ワクワクさせる」の (A) exciting が正解です。(B) excited と (D) bored は感情を「与えられる（抱く）側」に用いる過去分詞のため、試合を説明する補語には使えません。",
        "そのゲームには興奮したが，結果にはがっかりだった。",
    ),
    TL_CHOICE(
        "toplevel_ch10_06", 10, 6, 2,
        "Ted seemed ------- to hear the story.",
        ["frightened", "frightening", "frighten", "frightens"], 1,
        "感情他動詞 frighten「怖がらせる」の -ing / -ed 判別",
        "frighten は「（人を）怖がらせる」という感情他動詞です。主語の Ted はその話を聞いて恐怖の感情を「与えられる（抱く）側」なので、過去分詞の (A) frightened が正解です。「人が S なら -ed、物なら -ing」と機械的に当てはめるのではなく、「感情を与える側（-ing）か与えられる側（-ed）か」で判断します。(B) frightening だと「（周囲を）怖がらせるような人」になり文意に合わず、(C)(D) は動詞の原形・現在形で補語に置けません。",
        "テッドはその話を聞いて怖がっていたようだった。",
    ),
    TL_CHOICE(
        "toplevel_ch10_07", 10, 7, 2,
        "The children were ------- to see the animation film.",
        ["talking", "exciting", "enjoyed", "thrilled"], 4,
        "感情他動詞 thrill「ワクワクさせる」の -ing / -ed 判別",
        "thrill は「ワクワクさせる」という感情他動詞です。主語 The children（子供たち）はアニメ映画を見てワクワクした感情を「与えられる（抱く）側」なので、過去分詞の (D) thrilled が正解です。(B) exciting は感情を「与える側」の現在分詞なので不可、(C) enjoyed は enjoy（〜を楽しむ）が感情他動詞ではない（受動態なら「楽しまれた」になる）ため「人がワクワクした」を表せず誤り、(A) talking は直後の to see や文意に合いません。",
        "子供たちはアニメ映画を見てワクワクしていた。",
    ),
    TL_CHOICE(
        "toplevel_ch10_08", 10, 8, 2,
        "I found the movie -------.",
        ["interest", "interestingly", "interesting", "interested"], 3,
        "SVOC の C における感情他動詞 interest の判別",
        "find ＋ O（the movie）＋ C（-------）の第 5 文型で、O と C の意味上の関係（その映画が人に興味を持たせる側かどうか）を捉えます。interest は「興味を持たせる」という感情他動詞であり、映画（the movie）は人に興味を「与える側」なので現在分詞の (C) interesting が正解です。(D) interested は興味を「与えられる（抱く）側」の過去分詞なので不適、(A) interest（動詞原形・名詞）や (B) interestingly（副詞）は第 5 文型の補語 C になれません。",
        "その映画は面白かった。",
    ),
    TL_CHOICE(
        "toplevel_ch10_09", 10, 9, 2,
        "Our school excursion was not very -------.",
        ["satisfied", "satisfaction", "satisfy", "satisfactory"], 4,
        "satisfying の代用形容詞 satisfactory「満足のいく」",
        "satisfy は「満足させる」という感情他動詞で、主語 Our school excursion（修学旅行）は満足感を「与える側」です。本来は現在分詞 satisfying になるところですが、テキスト記載のとおり satisfy には satisfying の代用として使われる形容詞 satisfactory（満足のいく）があり、入試ではこの代用形容詞が狙われるため (D) satisfactory が正解です。(A) satisfied は満足を「抱く側」に使う過去分詞、(B) satisfaction は名詞、(C) satisfy は動詞原形で不適です。",
        "遠足はあまり満足のいくものではなかった。",
        note="同様の「-ing の代用形容詞」として、delightful（delighting の代用）、pleasant（pleasing の代用）、impressive（impressing の代用）、scary（scaring の代用）、terrible（terrifying の代用）、horrible（horrifying の代用）もセットで覚えましょう。",
    ),
    # ポイント【3】 付帯状況の with
    TL_ORDER(
        None, 10, 10, 3,
        "日本文に合うように、[ ]内の語句を並べかえて正しい英文を完成させなさい。",
        "「利用可能な無線技術は選択の幅がありすぎて，どれが一番高品質なのか決めかねる。」",
        "[ ------- ] available, it is difficult to determine which offers the best quality.",
        ["wireless technology", "choices", "with", "many", "so", "of"],
        ["With", "so", "many", "choices", "of", "wireless technology"],
        "付帯状況の <with O C>（C が形容詞 available）",
        "「O が C のままで／C なので」を表す付帯状況の <with O C> 構文です。前置詞 With の後ろに目的語 O となる <so many choices of wireless technology>（非常に多くの無線技術の選択肢）を置き、直後の形容詞 available（利用可能な）を補語 C として繋ぐことで「利用可能な無線技術の選択肢がとても多いので」という意味を作ります。",
        "利用可能な無線技術は選択の幅がありすぎて，どれが一番高品質なのか決めかねる。",
        note="付帯状況の <with O C> は、C の位置に形容詞（available など）・前置詞句・副詞・現在分詞・過去分詞の 5 パターンをとることができます。",
    ),
    TL_INPUT(
        None, 10, 11, 3,
        "与えられた語句を用いて，7 語の英文にしなさい。\n「彼はヒーターをつけたまま外出した。」\n[ out / heater / on ]",
        "He went out with the heater on.",
        "付帯状況の <with O C>（C が副詞 on）",
        "「彼は外出した」を He went out とし、「ヒーターをつけたまま（の状態で）」を付帯状況の <with O C> で表します。O に the heater を置き、「スイッチが入った状態で・作動中で」を表す副詞 on を補語 C に置くことで <with the heater on> となり、指定の 7 語にぴったり収まります。",
        "彼はヒーターをつけたまま外出した。",
        prompt="7語の英文を入力",
    ),
    # ■復習テスト（(1)〜(5) の全 5 問はすべてポイント【0】1(3)・ポイント【1】1(1)・ポイント【2】1(3)〜(5) と完全重複かつ既存 ID なしのため除外）
]

write_tl("toplevel_batch10.json", items)
