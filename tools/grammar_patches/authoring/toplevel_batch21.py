import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from toplevel_common import TL_CHOICE, TL_INPUT, write_tl

# 第 21 講 前置詞（紙面 p.328〜365・解答 p.438〜439・復習テスト解答 p.451〜452）
# ■復習テスト (1)〜(5) は入試問題演習の再掲（全問重複）なので登録しない。
# 巻末の【付録】前置詞から攻める「英熟語」は熟語の一覧で設問ではないので登録しない。

items = [
    # ポイント【1】「原義」から考える前置詞 — ■入試問題演習 1
    TL_INPUT(
        None, 21, 1, 1,
        "次の空欄に前置詞を 1 語入れ，日本語で示された意味になるようにしなさい。\nThe ship is bound ------- Japan.\n「その船は日本行きだ。」",
        "for",
        "for の原義は「方向（〜に向かって）」— be bound for 〜「〜行きだ」",
        "for の原義は「〜に向かって」という方向です。be bound for 〜 で「〜行きだ・〜に向かう途中だ」を表し、The ship is bound for Japan. となります。同じ方向の for は leave for 〜（〜に向けて出発する）・a train for Osaka（大阪行きの電車）などでも使います。",
        "その船は日本行きだ。",
        prompt="前置詞を入力",
    ),
    TL_INPUT(
        None, 21, 2, 1,
        "与えられた語句を用いて，8語の英文にしなさい。\n「マジシャンはカーテンのうしろから出てきた。」\n[ The magician / out ]",
        "The magician came out from behind the curtain.",
        "from behind 〜「〜のうしろから」（前置詞＋前置詞句）",
        "「出てきた」は came out。「カーテンのうしろから」は、出発点の from の後に「カーテンのうしろ（という場所）」を表す behind the curtain を続けて from behind the curtain とします。前置詞の後に場所を表す前置詞句を置く形です。",
        "マジシャンはカーテンのうしろから出てきた。",
        note="同じ形に from under the table（テーブルの下から）などがあります。",
        prompt="8語の英文を入力",
    ),
    TL_CHOICE(
        None, 21, 3, 1,
        "Now that you have found a job, you should be financially ------- of your parents.",
        ["ashamed", "unaware", "convinced", "impatient", "independent"], 5,
        "of の原義は「分離」— be independent of 〜「〜から自立している」",
        "of には「〜から離れて」という分離の意味があり、be independent of 〜 で「〜から独立している・自立している」を表します。仕事が見つかったのだから「親から経済的に自立すべきだ」となる (E) independent が正解です。(A) ashamed of（〜を恥じる）、(B) unaware of（〜に気づかない）、(C) convinced of（〜を確信している）、(D) impatient of（〜に我慢できない）はいずれも of と結びつきますが、意味が合いません。",
        "もう手に職をつけたのだから，親から経済的に自立しなくてはいけない。",
        note="反対の「〜に頼っている」は be dependent on 〜。",
    ),
    TL_CHOICE(
        "toplevel_ch21_04", 21, 4, 1,
        "Britain raised taxes ------- American colonies.",
        ["beyond", "by", "above", "on"], 4,
        "on の原義は「接触」→「影響・負担（〜にのしかかる）」— tax on 〜",
        "on の原義は「接触」で、そこから「（負担が）〜にのしかかる」という影響の意味になります。税をかける相手は tax on 〜（〜に課される税）で表すので、raised taxes on American colonies「アメリカの植民地に対して増税した」となる (D) on が正解です。(A) beyond（〜を越えて）、(B) by（〜によって）、(C) above（〜より上に）は意味が合いません。",
        "イギリスはアメリカの植民地に対し，増税を行った。",
    ),
    TL_CHOICE(
        "toplevel_ch21_05", 21, 5, 1,
        "次の組の英文の空欄にはそれぞれ同一の語が入る。その空欄に入れるべき最も適切な語を 1 つ選びなさい。\nDo you mind helping me ------- this a minute?\nWe're now competing ------- foreign business.",
        ["from", "on", "to", "with"], 4,
        "with の原義は「関連・相手」— help 人 with 〜 / compete with 〜",
        "with には「〜に関して」「〜を相手に」という意味があります。<help 人 with 〜> は「人の〜を手伝う」、<compete with 〜> は「〜と競う」で、どちらも with が入るので (D) が正解です。(A) from・(B) on・(C) to はどちらの文にも当てはまりません。",
        "ちょっとこれを手伝って頂けませんか？／我々は今，海外の企業と競合している。",
    ),
    # ポイント【2】注意すべき前置詞 — ■入試問題演習 1
    TL_CHOICE(
        "toplevel_ch21_06", 21, 6, 2,
        "The announcement of our captain's resignation took us -------.",
        ["by surprise", "in astonishing", "per alarm", "to startled"], 1,
        "take 人 by surprise「人を驚かせる」",
        "<take 人 by surprise> は「（不意をついて）人を驚かせる」という熟語です。The announcement ... took us by surprise で「その発表は私たちを驚かせた」となる (A) が正解です。(B) in astonishing・(C) per alarm・(D) to startled はいずれも英語として成り立たない形です。",
        "我々は船長の引退の発表にびっくりした。",
    ),
    TL_INPUT(
        None, 21, 7, 2,
        "与えられた語句を用いて，7語の英文にしなさい。\n「彼は歳のわりにはたいへん若く見える。」\n[ looks / his ]",
        "He looks very young for his age.",
        "「限定」の for「〜のわりには」— for one's age",
        "for には「〜のわりには・〜としては」という限定（基準）の意味があり、for his age で「彼の年齢のわりには」となります。「若く見える」は <look 形容詞> で looks very young とし、He looks very young for his age. で 7 語です。",
        "彼は歳のわりにはたいへん若く見える。",
        prompt="7語の英文を入力",
    ),
    TL_CHOICE(
        None, 21, 8, 2,
        "下線部を和訳した文として最も適切なものを選びなさい。\nThe great whales are completely streamlined and well suited to water life. Their bones are soft and spongy, making them light in weight and <u>not very strong for their size</u>. But, since the whale's heavy body is supported by water, a strong skeleton is not as important as it is for a land animal.",
        [
            "大きさのせいで，それほど強くはない",
            "大きさの割には，それほど強くはない",
            "大きさに比べて，とても強い",
            "大きさに関係なく，まったく強くない",
        ], 2,
        "「限定」の for「〜の割には」＋ not very「それほど〜ない」",
        "for their size の for は「〜の割には」という限定（基準）の for で、「（骨の）大きさの割には」となります。not very strong は「それほど強くない」という部分否定です。よって (B) が正解です。(A) は for を理由（〜のせいで）と取り違え、(C) は not を訳し落とし、(D) は not very を「まったく〜ない」と全否定に読み違えています。",
        "クジラは完全に流線型の体をしていて，水中の生活によく適応している。クジラの骨はやわらかく，海綿状なので，重量は軽く，大きさの割にはそれほど強くはない。しかし，クジラの重い体は水に支えられているので，強い骨格は陸上動物ほど重要ではないのだ。",
        badge="英文和訳",
    ),
    TL_CHOICE(
        "toplevel_ch21_09", 21, 9, 2,
        "I'm a student ------- St. Patrick's University.",
        ["at", "for", "to", "with"], 1,
        "所属の学校は「〜の学生」でも at（a student at 〜）",
        "日本語では「〜大学の学生」と「の」を使いますが、英語では学生が所属・在籍している「地点」として at を使い、a student at St. Patrick's University とします（of は使わない）。よって (A) at が正解です。(B) for・(C) to・(D) with は所属を表しません。",
        "私はセントパトリック大学の学生です。",
    ),
    TL_INPUT(
        None, 21, 10, 2,
        "空所に適当な前置詞を入れなさい。何も補う必要のない場合もあります。\nShe is a psychology major ------- Columbia University and is graduating this spring.",
        "at",
        "所属の大学は at（a psychology major at 〜）",
        "「〜大学で心理学を専攻している学生」は、所属の地点を表す at を使って a psychology major at Columbia University とします。日本語の「〜大学の」につられて of にしないよう注意しましょう。",
        "彼女はコロンビア大学で心理学を専攻していて，今春卒業の予定です。",
        prompt="前置詞を入力",
    ),
    # ポイント【3】注意すべき「時」の表現 — ■入試問題演習 1
    TL_CHOICE(
        None, 21, 11, 3,
        "下線部を和訳した文として最も適切なものを選びなさい。\nSingle letters are read as quickly as possible, and the reaction-time is about four-tenths of a second. <u>Short words, too, are read in four-tenths of a second.</u>\n（letter「文字」）",
        [
            "短い単語だけは，0.4 秒より速く読まれる。",
            "短い単語であっても，0.4 秒で読むのである。",
            "短い単語も，0.4 秒以内に読まなければならない。",
            "短い単語でさえ，読むのに 4 秒から 10 秒かかる。",
        ], 2,
        "<in 時間>「〜かかって・〜で」（所要時間）",
        "in four-tenths of a second の in は、かかる時間を表して「0.4 秒で」という意味です。four-tenths は分数で「10 分の 4」＝ 0.4。too は「〜もまた」で、1 文字と同じように短い単語も 0.4 秒で読まれる、という流れになるので (B) が正解です。(A) は too を「だけ」と読み、(C) は「〜しなければならない」を加え、(D) は four-tenths を読み違えています。",
        "一つの文字をできるだけ速く読んでみると，その反応にかかる時間は約 0.4 秒である。短い単語であっても，0.4 秒で読むのである。",
        badge="英文和訳",
    ),
    TL_CHOICE(
        "toplevel_ch21_12", 21, 12, 3,
        "Susan and Tom said they would be home at ten ------- nine.",
        ["to", "for", "from", "until"], 1,
        "<分 to 時>「〜時…分前」",
        "時刻の「〜時…分前」は <分 to 時> で表し、ten to nine で「9 時 10 分前（8 時 50 分）」です。to は「〜に向かって（あと〜分で）」という方向・到達の意味です。よって (A) to が正解です。「〜時…分過ぎ」なら past を使います（ten past nine）。(B) for・(C) from・(D) until はこの意味になりません。",
        "スーザンとトムは 9 時 10 分前には家にいるだろうと言った。",
    ),
]

write_tl("toplevel_batch21.json", items)
