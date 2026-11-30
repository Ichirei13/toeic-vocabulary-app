import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from toplevel_common import TL_CHOICE, TL_INPUT, TL_ORDER, write_tl

items = [
    # ポイント【1】「受動態の真意」を理解する
    TL_CHOICE(
        "toplevel_ch12_01", 12, 1, 1,
        "That sketch was ------- by Leonardo da Vinci.",
        ["drew", "drown", "drawing", "drawn"], 4,
        "受動態 <be + p.p.> と「by ＋ 新情報」の強調",
        "受動態（be ＋ 過去分詞）は、目的語だったもの（旧情報）を主語の位置に出し、動作主を文末に「by 〜」として置くことで新情報（ダ・ヴィンチによって描かれたこと）を強調する働きを持ちます。draw（描く）の過去分詞は drawn なので (D) drawn が正解です。(A) drew は過去形、(B) drown は「溺れさせる／溺死する」という別動詞の原形、(C) drawing は現在分詞で進行形能動態になってしまい文脈に合いません。",
        "あのスケッチはレオナルド・ダ・ヴィンチが描いたものだ。",
    ),
    TL_CHOICE(
        "toplevel_ch12_02", 12, 2, 1,
        "Simple telescopes were first invented by the Dutch, and later they ------- by the Italians.",
        ["were developed", "have developed", "were developing", "had been developing"], 1,
        "同じ主語（旧情報）で文をつなぎ「by ＋ 新情報」を強調する受動態",
        "前半の主語 Simple telescopes（旧情報）を後半でも代名詞 they でそのまま主語として受け継ぎ、「後にイタリア人によって改良・発達させられた」という新情報（by the Italians）を文末で強調するため、過去時制の受動態 (A) were developed が正解です。(B) have developed・(C) were developing・(D) had been developing はいずれも能動態であり、望遠鏡が自ら何かを発達させたことになって意味が通りません。",
        "単純構造の望遠鏡を最初に発明したのはオランダ人で，後にそれを発達させたのはイタリア人だ。",
    ),
    TL_CHOICE(
        None, 12, 3, 1,
        "GDP の順位でいうと，Germany は何位でしょうか。\nThe United States has the highest GDP; then come Japan and China, followed by Germany and other Western European democracies.",
        ["3 位", "4 位", "5 位"], 2,
        "followed by 〜「その次に〜が続く」（受動態から生まれた語法）",
        "followed by B は受動態の過去分詞が分詞構文・後置修飾的に用いられた表現で、文字どおりには「B に後ろから追われる」＝「A が先で，次に B が続く」という意味を表します。本文の順位をたどると、1 位がアメリカ（the highest GDP）、次いで 2 位が日本・3 位が中国（then come Japan and China の倒置）、その後に続く（followed by）のがドイツなので 4 位となり、(B) 4 位 が正解です。",
        "アメリカ合衆国はもっとも高い GDP を示している。次に日本と中国で，それに続くのは，ドイツや西洋民主国家だ。",
        note="1 位 アメリカ ／ 2 位 日本 ／ 3 位 中国 ／ 4 位 ドイツ ／ 5 位 その他の西洋民主国家。",
    ),
    TL_CHOICE(
        None, 12, 4, 1,
        "次の英文を自然な日本語に訳したものとして最も適切なものを選びなさい。\nMost men will be survived by their wives.",
        [
            "大半の男性は，その奥さんより長生きするものだ。",
            "大半の男性は，その奥さんによって生かされるだろう。",
            "大半の男性より，その奥さんの方が長生きするものだ。",
            "大半の男性は，その奥さんとともに生き延びるものだ。",
        ], 3,
        "be + p.p. を能動で訳す＋ <survive A>「A より長生きする」",
        "英語の受動態（be + p.p.）は日本語の「〜れる・られる」で機械的に訳す必要はなく、動作主「by 〜」を主語に据えて能動で訳す方が自然な場合が多くあります。また他動詞 survive A は「A より長生きする（A の死後に生き残る）」、will は習性・傾向の「〜するものだ」を表すため、直訳「大半の男性は妻に先立たれる」を能動的に言い換えた (C) が正解です。(A) は誰が長生きするかの主客関係が逆転しており誤り、(B) は機械的な受身訳で意味が破綻、(D) は by を同伴と取り違え survive A の意味を取り逃しています。",
        "大半の男性より，その奥さんの方が長生きするものだ。",
        badge="英文和訳",
    ),
    # ポイント【2】「熟語動詞」の受動態
    TL_CHOICE(
        None, 12, 5, 2,
        "On her way home from school, the little girl was ------- a stranger.",
        ["spoken", "spoken to by", "spoken to", "spoke", "spoken by to"], 2,
        "熟語動詞 <speak to 〜> の受動態（to と by を両方残す）",
        "熟語動詞（群動詞）speak to A（A に話しかける）を受動態にするときは、speak to を 1 つの他動詞のかたまりとして扱い、前置詞 to を落とさずに後ろへ動作主を表す by を続けます。したがって was spoken to by a stranger を作る (B) spoken to by が正解です。(A) spoken は to と by がどちらも欠落、(C) spoken to は動作主を導く by が不足、(D) spoke は過去形で受動態を作れず、(E) spoken by to は前置詞の語順が逆です。",
        "学校から帰る途中，少女は見知らぬ人に話しかけられた。",
        note="前置詞が 2 つ連続して spoken to by の形になっても、speak to が熟語のまとまりであるため文法的には完全に正しい表現です。",
    ),
    TL_ORDER(
        None, 12, 6, 2,
        "日本文に合うように，[ ]内の語句を並べかえて正しい英文を完成させなさい。",
        "「レストランでその女性はだれに話しかけられていたのですか。」",
        "Who [ ------- ] at the restaurant?",
        ["the lady", "by", "to", "spoken", "being", "was"],
        ["was", "the lady", "being", "spoken", "to", "by"],
        "熟語動詞 <speak to> の進行受動態＋疑問詞 Who の疑問文",
        "元の能動態（過去進行形）は <Someone was speaking to the lady at the restaurant.> です。これを受動態にすると <The lady was being spoken to by someone at the restaurant.> となり、さらに動作主 someone を尋ねる疑問文にするため、文頭に Who を置き、be 動詞 was を主語 the lady の前に倒置して Who was the lady being spoken to by at the restaurant? の語順に並べます。熟語動詞の to と動作主の by を末尾に残すのがポイントです。",
        "レストランでその女性はだれに話しかけられていたのですか。",
    ),
    TL_CHOICE(
        "toplevel_ch12_07", 12, 7, 2,
        "The question will ------- in the next lesson.",
        ["be dealt", "be dealt with", "be dealing with", "deal with"], 2,
        "熟語動詞 <deal with 〜> の受動態（前置詞 with を落とさない）",
        "熟語動詞 deal with 〜（〜を扱う・処理する）を受動態にする際は、deal with をひとまとまりの他動詞として扱うため、前置詞 with を絶対に落とさず <be dealt with> にする必要があります。主語 The question（その問題）は「扱われる」側であり、助動詞 will の後ろなので (B) be dealt with が正解です。(A) be dealt は前置詞 with が抜けた典型的な引っかけ誤答、(C) be dealing with と (D) deal with は能動態のため不適です。",
        "その問題は次の授業で扱います。",
    ),
    TL_ORDER(
        None, 12, 8, 2,
        "日本文に合うように，[ ]内の語句を並べかえて正しい英文を完成させなさい。",
        "「これらの規則はただちに廃止されるべきだ。」",
        "Those rules [ ------- ] once.",
        ["at", "away", "be", "done", "should", "with"],
        ["should", "be", "done", "away", "with", "at"],
        "熟語動詞 <do away with 〜>「〜を廃止する」の受動態",
        "do away with 〜（〜を廃止する）を受動態にする際は、動詞に結びつく副詞 away と前置詞 with を落とさず <be done away with> とします。「〜されるべきだ」を表す助動詞 should の後ろに受動態を置いて should be done away with とし、さらに後ろの once と結びついて「ただちに」を表す熟語 at once を作るために前置詞 at を末尾に置きます。",
        "これらの規則はただちに廃止されるべきだ。",
    ),
    TL_INPUT(
        None, 12, 9, 2,
        "与えられた語句を用いて，9語の英文にしなさい。\n「彼女は笑われるのを恐れて，黙っていた。」\n[ kept / fear / being ]",
        [
            "She kept silent for fear of being laughed at.",
            "She kept quiet for fear of being laughed at.",
        ],
        "<for fear of -ing> と熟語動詞の動名詞受動態 <being laughed at>",
        "まず「黙っていた」は <keep ＋ 形容詞>（〜のままでいる）を用いて She kept silent（kept quiet でも可）と表します。次に「〜するのを恐れて」を表す前置詞句 <for fear of -ing> を続け、「笑われる」にあたる部分には熟語動詞 laugh at 〜 の動名詞の受動態 <being laughed at> を置きます（前置詞 at を落とさないのが急所）。これで指定通りの 9 語が完成します。",
        "彼女は笑われるのを恐れて，黙っていた。",
        note="模範解答は silent を使った形ですが、kept quiet も同じ 9 語で正解となります。",
        prompt="9語の英文を入力",
    ),
    TL_CHOICE(
        None, 12, 10, 2,
        "次の英文と質問を読み，答えとして最も適切なものを選びなさい。\nIn order for you to follow the schedule set by the publisher, your paper must be looked over over the weekend, revised, and handed in in its final form on Monday.\nQ : What must you do on Saturday and Sunday?",
        [
            "correct your paper",
            "meet the publisher",
            "submit your paper",
            "look over the weekend",
        ], 1,
        "熟語動詞の受動態による前置詞の連続（looked over over ... / handed in in ...）",
        "文中の must be looked over over the weekend, revised, and handed in in its final form on Monday に着目します。熟語動詞 <look over>（〜に目を通す・点検する）の受動態に時の句 <over the weekend>（週末の間に）が続いたため over が 2 つ重なっています。したがって週末（Saturday and Sunday）に行うべきことは「論文に目を通し修正・改定すること（revised）」を表す (A) correct your paper が正解です。(B) meet the publisher は本文に根拠がなく、(C) submit your paper（提出する＝hand in）は月曜日（on Monday）の作業なので不正解、(D) look over the weekend は looked over と over the weekend の切れ目を見誤った引っかけ誤答です。",
        "出版社が定めたスケジュールをあなたが守るためには，レポートを週末の間に目を通し，改定し，月曜に完成版として提出しなければいけません。\nQ: 土日に何をしなければなりませんか？",
        note="後半の handed in in its final form も、熟語動詞 <hand in>（〜を提出する）の受動態に <in its final form>（完成版として）が続いたため in が 2 つ並んでいます。",
    ),
    # ポイント【3】「SVOC」の受動態
    TL_CHOICE(
        "toplevel_ch12_11", 12, 11, 3,
        "The girl was heard -------.",
        ["sang", "sing", "to be sung", "to sing"], 4,
        "知覚動詞 <hear O 原形> の受動態は to が復活する",
        "知覚動詞の能動態 <S hear O + 原形不定詞>（ここでは <They heard the girl sing.>）を受動態にすると、能動態で省略されていた to が復活し、<be heard to + 原形> の形になります。「その女の子が歌うのが聞こえた」という能動の動作を表す (D) to sing が正解です。(B) sing は原形のままで受動態に続けられず、(A) sang は過去形で接続不可、(C) to be sung は「女の子が歌われる」という意味になり不適です。",
        "その女の子が歌うのが聞こえた。",
    ),
    TL_CHOICE(
        "toplevel_ch12_12", 12, 12, 3,
        "I was made ------- all day last Sunday.",
        ["work", "to work", "to working", "be working"], 2,
        "使役動詞 <make O 原形> の受動態は <be made to 原形>",
        "使役動詞 make の第 5 文型 <make + O + 原形不定詞>（O に〜させる）を受動態にする場合、能動態では隠れていた to が必ず復活し、<be made to + 原形>（〜させられる）となります。「1 日中働かされた」を表す (B) to work が正解です。(A) work は原形不定詞のままで受動態では不可、(C) to working は不定詞の to の後ろが動名詞になっており誤り、(D) be working も文法的に繋がりません。",
        "先週の日曜日私は 1 日中働かされた。",
    ),
    TL_CHOICE(
        "toplevel_ch12_13", 12, 13, 3,
        "She was seen ------- into the theater with her boyfriend.",
        ["go", "going", "gone", "went"], 2,
        "知覚動詞 <see O -ing> の受動態は -ing のまま残す",
        "知覚動詞の能動態で補語 C に現在分詞（-ing）をとる <see + O + -ing>（O が〜しているのを見る）を受動態にする場合、原形不定詞とは違って to を補う必要はなく、現在分詞 -ing のまま補語として残して <be seen -ing> にします。したがって (B) going が正解です。(A) go は原形なので受動態では to go とする必要があり不可、(C) gone は過去分詞で「入られる」という受動になり不適、(D) went は過去形で補語になれません。",
        "彼女はボーイフレンドと劇場に入っていくのを見られた。",
    ),
    # 【補足：自習用】「特殊な受動態」を持つ動詞 — 例題
    TL_CHOICE(
        None, 12, 14, 3,
        "At the grocery store he stops by every morning, business magazines ------- well due to its location.",
        ["sell", "sells", "to sell", "are to sell"], 1,
        "見た目は能動・意味は受動の <sell well>「よく売れる」",
        "sell（売れる）、read（読める）、wash（洗える）などの一部の動詞は、様態を表す副詞（well, easily など）を伴って「見た目は能動態・意味は受動態」で使われます。ここでは「ビジネス雑誌がよく売れる」を be sold にせず能動形の sell well で表します。主語 business magazines は複数形なので、複数・現在形の (A) sell が正解です。(B) sells は三単現の -s が付き主語と不一致、(C) to sell は不定詞で述語動詞になれず、(D) are to sell は「雑誌が売ることになっている」という能動の意味になり不適です。",
        "彼が毎朝立ち寄るその食料雑貨店は，その立地のために，ビジネス雑誌がよく売れる。",
        note="「見た目『能動』，意味は『受動』」の代表として、read「読める」／ sell「売れる」／ wash「洗える」／ be to blame「責められるべき」の 4 つを押さえましょう。",
    ),
    # ■復習テスト（学習記録互換のため既存 ID 3172 のみ修復して保持。完全重複の (1)〜(3), (5) は除外）
    TL_CHOICE(
        "toplevel_ch12_17", 12, 15, 3,
        "I was made ------- all day last Sunday.",
        ["work", "to work", "to working", "be working"], 2,
        "使役動詞 <make O 原形> の受動態は <be made to 原形>",
        "使役動詞 make の受動態では、能動態 <make + O + 原形不定詞> で消えていた to が復活し、<be made to + 原形>（〜させられる）の形をとります。「1 日中働かされた」を表す (B) to work が正解です。(A) work は原形不定詞のままで受動態には使えず、(C) to working は動名詞を続けた誤り、(D) be working も文法的に接続できません。",
        "先週の日曜日私は 1 日中働かされた。",
    ),
]

write_tl("toplevel_batch12.json", items)
