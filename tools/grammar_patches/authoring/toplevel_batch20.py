import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from toplevel_common import TL_CHOICE, TL_INPUT, TL_ORDER, write_tl

# 第 20 講 副詞・語法⑴（紙面 p.310〜327・解答 p.434〜437・復習テスト解答 p.452）
# ■復習テスト (1)〜(8) は入試問題演習の再掲（全問重複）なので登録しない。
# 紙面の「＋a【語法】ポイント【1】say 型・【2】suggest 型」は、副詞のポイント【1】【2】と番号が重なるので、
# アプリでは ポイント【3】（say 型）・【4】（suggest 型）として区別する。ポイント【0】の例題は【1】に含める。
ERROR_Q = "次の英文の下線部のうち，文法的に誤っているものを選びなさい。\n"
ORDER = "[ ]内の語句を並べかえて正しい英文を完成させなさい。"

items = [
    # ポイント【0】副詞の「判別」— 【例題】
    TL_CHOICE(
        None, 20, 1, 1,
        ERROR_Q + "Mr. Johnson is Ⓐ<u>going</u> Ⓑ<u>to abroad</u> Ⓒ<u>to sign</u> an Ⓓ<u>important</u> document.",
        ["going", "to abroad", "to sign", "important"], 2,
        "abroad は副詞 → 前置詞 to は不要",
        "abroad（海外へ）は名詞ではなく副詞なので、前に前置詞を置けません。go abroad（海外に行く）が正しく、go to abroad は誤りです。よって (B) to abroad を abroad に直します。同じように home・downtown・upstairs なども副詞なので go home のように前置詞なしで使います。(A) going（予定を表す進行形）、(C) to sign（目的を表す不定詞）、(D) important は正しい形です。",
        "ジョンソンさんは重要な書類にサインするために海外に行く予定だ。",
        badge="誤り箇所選択",
        fix="abroad",
    ),
    # ポイント【1】「位置」が狙われる副詞 — ■入試問題演習 1
    TL_ORDER(
        None, 20, 2, 1,
        ORDER, None,
        "The university welcomes [ ------- ].",
        ["always", "improve", "students", "themselves", "to", "those", "want", "who"],
        ["those", "students", "who", "always", "want", "to", "improve", "themselves"],
        "頻度の副詞 always は一般動詞の前",
        "welcomes の目的語として those students（those は「（後ろの説明に当てはまる）その」）を置き、関係代名詞 who で説明を続けます。頻度を表す副詞 always は一般動詞 want の前に置き、who always want to improve themselves「常に自分を向上させたいと思っている」とします。improve oneself は「自分を向上させる」。",
        "その大学は常に自己の向上を望む学生を歓迎する。",
    ),
    TL_CHOICE(
        "toplevel_ch20_01", 20, 3, 1,
        "I can't tell you ------- pleased I am that you came.",
        ["that", "too", "what", "how"], 4,
        "わがまま副詞 how は直後に形容詞を引き寄せる（how pleased S V）",
        "how は「どれほど」の意味のとき、修飾する形容詞・副詞を直後に引き寄せて <how 形容詞 S V> の語順になります（how pleased I am「私がどれほどうれしいか」）。tell you の 2 つ目の目的語になる名詞節で、(D) how が正解です。(A) that・(C) what は形容詞を直後に引き寄せられず、(B) too は文をつなげません。",
        "あなたが来てくれて，私がどんなにうれしいか伝えきれないです。",
    ),
    TL_CHOICE(
        "toplevel_ch20_02", 20, 4, 1,
        "A: Have you ever heard Robert sing?\nB: Yes. He is not ------- he thinks he is.",
        ["too great a singer", "as great a singer as", "so a great singer as", "as great as a singer"], 2,
        "わがまま副詞 as は <as 形容詞 a 名詞> の語順",
        "as・so・too・how などの「わがまま副詞」は、形容詞を引き寄せて <as 形容詞 a 名詞> の語順になります。not as great a singer as he thinks he is「自分で思っているほどすごい歌手ではない」となる (B) が正解です。(A) too great a singer は後ろの he thinks he is とつながらず、(C) so a great singer は形容詞の位置が誤り、(D) as great as a singer は a singer の位置が誤りです。",
        "A：ロバートが歌うのを聞いたことがある？\nB：あるよ，彼が自分で思っているほどうまくはないよね。",
    ),
    TL_ORDER(
        None, 20, 5, 1,
        ORDER, None,
        "You can [ ------- ].",
        ["have", "we", "idea", "anxious", "no", "have been", "how"],
        ["have", "no", "idea", "how", "anxious", "we", "have been"],
        "<have no idea how 形容詞 S V>「どれほど〜かまったくわからない」",
        "have no idea 〜（〜がまったくわからない）の後に、わがまま副詞 how が形容詞 anxious を引き寄せた how anxious we have been「私たちがどれほど心配していたか」を続けます。You can have no idea 〜 で「あなたには〜がまったくわからないだろう」となります。",
        "私たちがどんなに心配していたか，あなたにはまったくわからないでしょうね。",
    ),
    TL_CHOICE(
        None, 20, 6, 1,
        "It was ------- a bad snowstorm that they shut the airport down.",
        ["very", "so", "such", "not", "too"], 3,
        "<such a 形容詞 名詞 that 〜>「とても…なので〜」",
        "空所の後に a bad snowstorm（a ＋ 形容詞 ＋ 名詞）が続き、that 以下で結果を述べているので、<such a 形容詞 名詞 that 〜> にする (C) such が正解です。(B) so はわがまま副詞なので so bad a snowstorm の語順でないと使えず、(A) very・(E) too は that と組み合わせて結果を表せず、(D) not では意味が通りません。",
        "吹雪がひどかったので，空港は閉鎖された。",
    ),
    TL_CHOICE(
        None, 20, 7, 1,
        ERROR_Q + "Our new secretary is Ⓐ<u>enough efficient</u> Ⓑ<u>for</u> Ⓒ<u>any manager</u> to Ⓓ<u>rely on</u>.",
        ["enough efficient", "for", "any manager", "rely on"], 1,
        "副詞の enough は形容詞の後ろ（efficient enough）",
        "副詞の enough は、修飾する形容詞・副詞の後ろに置く「後ろから修飾する副詞」です。<形容詞 enough for 人 to do>（人が〜するのに十分…）の形になるので、(A) enough efficient を efficient enough に直します。(B) for any manager は不定詞の意味上の主語、(D) rely on（〜に頼る）の on は目的語（secretary）が欠けた形で、いずれも正しい形です。",
        "どの部長も頼るほど，新しい秘書は有能です。",
        badge="誤り箇所選択",
        fix="efficient enough",
    ),
    # ポイント【2】「まぎらわしい副詞」の判別 — ■入試問題演習 1
    TL_CHOICE(
        None, 20, 8, 2,
        "------- on the stage, Maki asked that her seat be changed or her money refunded.",
        [
            "Complaining that she could see scarcely nothing",
            "Complaining that she could hardly see anything",
            "Complaining that she couldn't see hardly anything",
            "Since she couldn't see hardly anything",
            "Maki complained that she could see hardly anything",
        ], 2,
        "hardly は否定語 — not や nothing と重ねない（hardly anything）",
        "hardly（ほとんど〜ない）・scarcely はそれ自体が否定語なので、not や nothing と一緒に使うと否定が重なってしまいます。「ほとんど何も見えない」は could hardly see anything とし、文頭は分詞構文 Complaining that 〜（〜と不満を言って）で主節につなげる (B) が正解です。(A) scarcely nothing・(C)(D) couldn't 〜 hardly は否定が重なり、(E) は主語と動詞のそろった文なので、コンマだけで後ろの文とつなげられません。",
        "舞台でほとんど何も見えないと不満を言って，席を変えるか，払い戻しをするようマキは要求した。",
    ),
    TL_CHOICE(
        None, 20, 9, 2,
        ERROR_Q + "The bus arrived Ⓐ<u>lately</u> Ⓑ<u>on account of</u> rain, so we Ⓒ<u>missed</u> the train we were supposed Ⓓ<u>to take</u>.",
        ["lately", "on account of", "missed", "to take"], 1,
        "late「遅れて」と lately「最近」の区別",
        "late は副詞でも「遅れて」という意味で、arrive late で「遅れて到着する」です。lately は「最近」という別の意味の副詞なので、(A) lately を late に直します。(B) on account of 〜（〜のために）、(C) missed（乗り遅れた）、(D) be supposed to take（乗ることになっていた）はいずれも正しい形です。",
        "雨のためバスの到着が遅れたので，私たちは乗る予定だった電車に乗り遅れた。",
        badge="誤り箇所選択",
        fix="late",
    ),
    TL_INPUT(
        None, 20, 10, 2,
        "与えられた語句を用いて，8語の英文にしなさい。\n「電車に傘を忘れるところだった。」\n[ I / left / my / in the train ]",
        [
            "I almost left my umbrella in the train.",
            "I nearly left my umbrella in the train.",
        ],
        "almost[nearly] ＋ 過去形「もう少しで〜するところだった」",
        "almost・nearly は動詞の前に置いて過去形と使うと「もう少しで〜するところだった（実際にはしなかった）」を表します。I almost left my umbrella in the train. で 8 語になります。almost は「ほとんど」という程度を表す副詞で、名詞を直接修飾できない点も確認しておきましょう。",
        "電車に傘を忘れるところだった。",
        prompt="8語の英文を入力",
    ),
    # ■入試問題演習 2
    TL_CHOICE(
        "toplevel_ch20_09", 20, 11, 2,
        "Have you seen Jim -------?",
        ["yesterday", "late", "recent", "lately"], 4,
        "lately「最近」は現在完了と使う",
        "lately（最近）は「少し前から今まで」を表すので、現在完了形とよく一緒に使われます。Have you seen Jim lately? で「最近ジムに会った？」となる (D) が正解です。(A) yesterday は過去の一時点なので現在完了と使えず、(B) late は「遅れて」、(C) recent は形容詞なので動詞を修飾できません。",
        "最近ジムに会った？",
    ),
    TL_CHOICE(
        "toplevel_ch20_10", 20, 12, 2,
        "I usually ------- straight home after work these days.",
        ["have gone", "went", "had gone", "go"], 4,
        "these days「最近（は）」は現在形と使う",
        "these days は「（昔と比べて）最近は」という意味で、現在の習慣を表す現在形と使います（lately・recently は主に現在完了・過去形と使う）。usually（たいてい）とも合う現在形の (D) go が正解です。(A) have gone・(C) had gone は完了形、(B) went は過去形で、these days の現在の習慣と合いません。",
        "最近，仕事が終わったらまっすぐに家に帰っています。",
    ),
    TL_CHOICE(
        "toplevel_ch20_11", 20, 13, 2,
        "That picture doesn't seem ugly to me; -------, I think it's rather beautiful.",
        ["however", "in opposition", "on the contrary", "on the other hand"], 3,
        "on the contrary「（とんでもない）それどころか」（前の否定を受けて強める）",
        "前半は「醜いとは思わない」、後半は「むしろかなり美しいと思う」で、前の否定を受けて「それどころか（もっと言えば）」と強めるつなぎが必要です。この働きをするのは (C) on the contrary です。(D) on the other hand は「一方で」と 2 つのことを対比するときに使い、(A) however は逆接で意味が合わず、(B) in opposition は in opposition to 〜「〜に反対して」の形で使います。",
        "その絵は私にはひどいものには思えないよ。それどころかむしろ，すごく美しいと思う。",
    ),
    TL_CHOICE(
        None, 20, 14, 2,
        ERROR_Q + "My present job Ⓐ<u>isn't very interesting</u>, but Ⓑ<u>on the contrary</u> it is Ⓒ<u>well paid</u>, so I have to Ⓓ<u>stick with</u> it.",
        ["isn't very interesting", "on the contrary", "well paid", "stick with"], 2,
        "対比の「一方で」は on the other hand（on the contrary ではない）",
        "前半「仕事は面白くない」と後半「給料は良い」は、同じ仕事の 2 つの面を対比しています。対比を表すのは on the other hand（一方で）なので、(B) on the contrary を on the other hand に直します。on the contrary は前の否定を受けて「それどころか」と強めるときに使います。(A) isn't very interesting、(C) well paid（給料が良い）、(D) stick with（〜を続ける）は正しい形です。",
        "今の私の仕事はあまり面白くないものの，給料は良い。だからがんばらなきゃいけない。",
        badge="誤り箇所選択",
        fix="on the other hand",
    ),
    # ＋a【語法】ポイント【1】say 型（アプリでは ポイント【3】）
    TL_CHOICE(
        "toplevel_ch20_13", 20, 15, 3,
        "She ------- that the game would start soon.",
        ["told", "told to me", "said me", "said to me"], 4,
        "say 型の動詞は <say to 人 that 〜>（人を直接目的語にしない）",
        "say は「人」を直接目的語にとれず、<say to 人 that 〜>（人に〜と言う）の形にします。よって (D) said to me が正解です。(A) told は <tell 人 that 〜> の形で人が必要、(B) told to me は tell の後に to が不要、(C) said me は say の後に直接人を置いているので誤りです。",
        "試合はもうすぐ始まると彼女は私に言った。",
    ),
    TL_CHOICE(
        "toplevel_ch20_14", 20, 16, 3,
        "Grandfather explained ------- how to make a kite.",
        ["me", "about me", "to me", "for me"], 3,
        "explain は say 型 → <explain to 人 物>",
        "explain（説明する）は say 型の動詞で、人を直接目的語にとれず <explain (to 人) 物> の形にします。to me how to make a kite で「私に凧の作り方を説明する」となる (C) が正解です。(A) me は explain の直後に人を置いているので誤り、(B) about me・(D) for me は意味が合いません。",
        "祖父が私に凧の作り方を教えてくれた。",
    ),
    TL_CHOICE(
        "toplevel_ch20_15", 20, 17, 3,
        "His mother ------- to be more careful in his choice of words.",
        ["advised him", "said him", "suggested him", "warned to him"], 1,
        "<advise 人 to do>（say 型・suggest 型は人 to do をとらない）",
        "後ろに to be more careful が続くので、<V 人 to do> の形をとる動詞が必要です。<advise 人 to do>（人に〜するよう助言する）の (A) advised him が正解です。(B) said him は say が人を直接目的語にとれず、(C) suggested him は suggest が <suggest 人 to do> の形をとれず、(D) warned to him は warn が <warn 人 to do> の形なので to が不要です。",
        "彼の母は，彼にもっと注意して言葉を選ぶように助言した。",
    ),
    TL_CHOICE(
        "toplevel_ch20_16", 20, 18, 3,
        "The Foreign Minister apologized ------- in the handling of the incident.",
        [
            "for the Japanese public to various improper actions",
            "for the Japanese public by various improper actions",
            "to the Japanese public for various improper actions",
            "to the Japanese public with various improper actions",
        ], 3,
        "<apologize to 人 for 〜>「人に〜のことで謝る」",
        "apologize は say 型の動詞で人を直接目的語にとれず、<apologize to 人 for 〜>（人に〜のことで謝る）の形になります。よって (C) to the Japanese public for various improper actions が正解です。(A)(B) は for と to / by の役割が逆、(D) with は謝る理由を表せません。",
        "外務大臣はその問題を扱う際に不適切な行動をたくさん取ったことを日本国民に謝罪した。",
        note="the Japanese public は「日本国民」。",
    ),
    # ＋a【語法】ポイント【2】suggest 型（アプリでは ポイント【4】）— ■入試問題演習 1
    TL_CHOICE(
        "toplevel_ch20_17", 20, 19, 4,
        "John requested that his daughter ------- go to see her teacher by herself.",
        ["can", "should", "would", "lay"], 2,
        "<request that S (should) 原形>（提案・要求の that 節）",
        "request（要求する）・suggest・demand・recommend など「提案・要求」を表す動詞の後の that 節では、動詞を <(should) 原形> にします。go が原形なので、その前に置けるのは (B) should です。(A) can・(C) would はこの that 節では使わず、(D) lay は動詞なので go と並べられません。",
        "ジョンは娘に，ひとりで先生に会いに行くように言った。",
    ),
    TL_CHOICE(
        "toplevel_ch20_18", 20, 20, 4,
        "I recommend that she ------- at the bank first, because the book she wants to buy is very expensive.",
        ["had stopped", "have stopped", "is stopping", "stop"], 4,
        "<recommend that S 原形>（三単現の -s は付けない）",
        "recommend（勧める）の後の that 節では、動詞を <(should) 原形> にします。should が省略されると、主語が she でも三単現の -s を付けない原形 stop になるので (D) が正解です。(A) had stopped・(B) have stopped・(C) is stopping は原形ではありません。",
        "まず彼女に銀行に立ち寄るように薦めた。というのは，彼女が買いたがっていた本はとても高かったので。",
    ),
    TL_CHOICE(
        "toplevel_ch20_19", 20, 21, 4,
        "People demanded that the king ------- put to death at once.",
        ["will", "should", "could", "be"], 4,
        "<demand that S (should) be p.p.>（受動態の原形 be p.p.）",
        "demand（要求する）の後の that 節では <(should) 原形> になります。「国王が死刑にされる」は受動態なので be put to death とし、should が省略された形の (D) be が正解です（put to death「死刑にする」）。(B) should は後ろに be が無いので put とつながらず受動態にならず、(A) will・(C) could はこの that 節では使いません。",
        "人々は国王をすぐに死刑にすることを求めた。",
    ),
    TL_CHOICE(
        "toplevel_ch20_20", 20, 22, 4,
        "I suggested ------- start early.",
        ["her to", "to her to", "that she", "for her to"], 3,
        "suggest は <suggest 人 to do> の形をとらない → <suggest that S (should) 原形>",
        "suggest（提案する）は <V 人 to do> の形をとれず、<suggest that S (should) 原形> の形で使います。that she start early（should が省略された原形）となる (C) が正解です。(A) her to・(B) to her to・(D) for her to はいずれも suggest が使えない形です。",
        "私は彼女に早く出発するように提案した。",
    ),
    TL_CHOICE(
        "toplevel_ch20_21", 20, 23, 4,
        "Congress accepted a recommendation that the military base -------.",
        ["was closed", "has been closed", "had been closed", "be closed"], 4,
        "名詞 recommendation の同格の that 節でも (should) 原形",
        "提案・要求を表す動詞だけでなく、その名詞（recommendation・suggestion・demand など）に続く同格の that 節でも、動詞は <(should) 原形> になります。「基地が閉鎖される」は受動態なので be closed とする (D) が正解です。(A) was closed・(B) has been closed・(C) had been closed は原形ではありません。",
        "軍事基地を閉鎖するという決議案が議会で採択された。",
    ),
    # ■入試問題演習 2（命令形容詞・感情形容詞）
    TL_CHOICE(
        "toplevel_ch20_22", 20, 24, 4,
        "It is vital that the document ------- neat and clearly worded.",
        ["be", "is", "will be", "has been"], 1,
        "命令形容詞 <It is vital that S (should) 原形>",
        "vital・essential・necessary・important など「必要・重要」を表す形容詞（命令形容詞）の後の that 節でも、動詞は <(should) 原形> になります。should が省略された原形の (A) be が正解です。(B) is・(C) will be・(D) has been は原形ではありません。",
        "書類がきちんと，わかりやすい言葉で記述されているのは必要不可欠なことだ。",
    ),
    TL_CHOICE(
        None, 20, 25, 4,
        ERROR_Q + "It is essential that Ⓐ<u>we all</u> Ⓑ<u>will listen to</u> Ⓒ<u>what</u> our coach Ⓓ<u>has to say</u> about the big game.",
        ["we all", "will listen to", "what", "has to say"], 2,
        "<It is essential that S (should) 原形> — will は使わない",
        "essential（不可欠な）は命令形容詞なので、後ろの that 節では動詞を <(should) 原形> にします。will listen to は誤りで、should listen to または listen to に直すので (B) が誤りです。(A) we all（私たちみんな）、(C) what（関係代名詞）、(D) has to say（言わなければならないこと）は正しい形です。",
        "コーチがその大きな試合に関して言いたいことに，私たちみんなが耳を傾けるのが大事だ。",
        badge="誤り箇所選択",
        fix="should listen to",
    ),
]

write_tl("toplevel_batch20.json", items)
