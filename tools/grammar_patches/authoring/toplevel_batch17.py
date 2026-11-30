import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from toplevel_common import TL_CHOICE, TL_INPUT, write_tl

# 第 17 講 冠詞・名詞（紙面 p.274〜283・解答 p.425〜426・復習テスト解答 p.451）
# ■復習テスト (1)〜(8) は入試問題演習の再掲。(1) だけは既存 ID 3260 として収録済みのため、
# 記録のキーを守って残し、dup で 3245 の再掲と印を付ける。ほかは登録しない。
# ポイント【2】冒頭の「●問」（My brother ate ( ) for dessert.）は紙面・解答ページに答えが無いので登録しない。
TIME_Q = "【不適当なものを選択】応答として不適当なものを 1 つ選びなさい。\nA: Do you have the time?\nB: -------"
TIME_C = [
    "Yes, It's eleven-thirty.",
    "Let me see. It's about eleven-thirty.",
    "No, I'm sorry. I don't have a watch.",
    "No, I'm sorry, but I have no time to spare.",
]
TIME_BODY = (
    "Do you have the time? は、the が付いて「（あなたも私も知っている）あの時刻を持っていますか」＝「今何時かわかりますか」という意味です。"
    "これに対して時刻を答える (A)(B) や、時計を持っていないと答える (C) は自然な応答です。"
    "(D) は「時間（暇）がない」という答えで、the の無い Do you have time?（時間ある？）への応答なので不適当です。"
)
TIME_TRANS = "A：今，何時かわかる？\n(A) 11 時半だよ。 (B) えっと，11 時半くらいだよ。 (C) ごめん。時計持っていないんだ。 (D) ごめんね，時間ないんだ。"

items = [
    # ポイント【1】the と a について — ■入試問題演習 1
    TL_CHOICE(
        "toplevel_ch17_01", 17, 1, 1,
        TIME_Q, TIME_C, 4,
        "Do you have the time?「今何時ですか」（the の有無で意味が変わる）",
        TIME_BODY,
        TIME_TRANS,
        note="spare は「（時間を）割く」。Do you have time? は「時間ある？」。",
    ),
    TL_CHOICE(
        "toplevel_ch17_02", 17, 2, 1,
        "In ------- 1930s there was a lot of unemployment.",
        ["a", "an", "the", "無冠詞"], 3,
        "<the 1930s>「1930 年代」— 年代には the を付ける",
        "「〜年代」は <the 数字s> で表し、the 1930s で「1930 年代（1930〜1939 年）」になります。the は「（10 年分をひとまとめにした）その年代」と特定する働きです。よって (C) the が正解です。(A) a・(B) an は複数形の 1930s には付けられず、(D) 無冠詞では「1930 年代」の意味になりません。",
        "1930 年代は失業者が多かった。",
    ),
    # ■入試問題演習 2
    TL_CHOICE(
        None, 17, 3, 1,
        "We are two of ------- kind.",
        ["same", "a", "such", "very"], 2,
        "a ＝「同じ（the same）」— two of a kind「似た者同士」",
        "a には「1 つの」から転じて「同じ」（＝ the same）の意味があり、two of a kind で「同じ種類の 2 人」＝「似た者同士」となります。よって (B) a が正解です。(A) same は the same kind としないと使えず、(C) such・(D) very はこの形では使いません。",
        "私たちは似たもの同士です。",
    ),
    TL_CHOICE(
        "toplevel_ch17_04", 17, 4, 1,
        "Birds of ------- feather flock together.",
        ["a", "any", "some", "the"], 1,
        "a ＝「同じ」— Birds of a feather flock together.「類は友を呼ぶ」",
        "ことわざ Birds of a feather flock together. の a は「同じ」（＝ the same）の意味で、「同じ羽の鳥は群れる」＝「類は友を呼ぶ」となります。よって (A) a が正解です。(B) any・(C) some・(D) the では「同じ羽の」という意味になりません。",
        "類は友を呼ぶ。",
    ),
    TL_INPUT(
        None, 17, 5, 1,
        "与えられた語句を用いて，9語の英文にしなさい。\n「この工場は日産 80 台の自動車生産能力がある。」\n[ can turn out ]",
        [
            "This factory can turn out eighty cars a day.",
            "This factory can turn out 80 cars a day.",
        ],
        "a ＝「〜につき（per）」— eighty cars a day「1 日に 80 台」",
        "turn out は「（製品を）生産する」。「日産 80 台」は「1 日につき 80 台」と考え、a に「〜につき」（＝ per）の意味があることを使って eighty cars a day とします。This factory can turn out eighty cars a day. で 9 語になります。",
        "この工場は日産 80 台の自動車生産能力がある。",
        note="同じ a の使い方に once a week（週に 1 回）・100 km an hour（時速 100 km）などがあります。",
        prompt="9語の英文を入力",
    ),
    # ポイント【2】可算名詞の特徴 — ■入試問題演習 1
    TL_CHOICE(
        "toplevel_ch17_06", 17, 6, 2,
        "Wash your face before you go out. You have ------- egg on your chin.",
        ["an", "any", "one", "some"], 4,
        "形のはっきりしない「量」としての egg は不可算 → some egg",
        "egg は丸ごとの卵なら可算名詞（an egg）ですが、あごに付いているのは卵の「かけら（量）」で、形のはっきりした 1 個の卵ではありません。量として扱うので不可算名詞になり、肯定文で「いくらか」を表す (D) some を付けます。(A) an・(C) one は形のある 1 個の卵になってしまい、(B) any は肯定文のこの位置では使いません。",
        "出かける前に顔を洗いなさい。あごに卵がついているよ。",
        note="同じ考え方で，食べ物として切り分けた果物なども some pineapple のように不可算扱いになります。",
    ),
    TL_CHOICE(
        "toplevel_ch17_07", 17, 7, 2,
        "Miyuki and I have been ------- since we were little girls.",
        ["friend", "friends", "a friend", "friendship"], 2,
        "友達関係は 2 人以上 → be friends（複数形）",
        "友達という関係は 2 人以上で成り立つので、主語が Miyuki and I（2 人）であることと合わせて複数形の (B) friends を使います（I'm friends with him. のように主語が単数でも friends になる）。(A) friend は冠詞が無く、(C) a friend は主語の 2 人と数が合わず、(D) friendship は「友情」で、人を表す補語になりません。",
        "みゆきと私は小さい頃からの友達だ。",
    ),
    TL_CHOICE(
        "toplevel_ch17_08", 17, 8, 2,
        "You must ------- trains at Ueno Station and take the Yamanote Line to Ikebukuro.",
        ["ride", "follow", "change", "transform"], 3,
        "change trains「電車を乗り換える」（複数形に注意）",
        "乗り換えには「降りる電車」と「乗る電車」の 2 本が必要なので、<change trains>（電車を乗り換える）と複数形で表します。trains と合わせて意味が通るのは (C) change です。(A) ride は「乗る」で複数形の trains と合わず、(B) follow・(D) transform は意味が合いません。",
        "上野駅で乗り換えて，山手線で池袋に行かなければならない。",
        note="同じ発想の熟語: shake hands with 〜「〜と握手する」、exchange seats「席を交換する」、make friends with 〜「〜と友達になる」。",
    ),
    TL_CHOICE(
        "toplevel_ch17_09", 17, 9, 2,
        "We drove into New York, taking ------- at the wheel.",
        ["changes", "rides", "turns", "ways"], 3,
        "take turns「交替でする」（複数形）",
        "<take turns (in[at] -ing)> は「交替で（〜）する」という熟語で、順番（turn）が何回も回ってくるので複数形になります。at the wheel は「ハンドルを握って」なので、taking turns at the wheel で「交替で運転しながら」となり (C) turns が正解です。(A) changes・(B) rides・(D) ways はこの熟語を作りません。",
        "私たちは交代で運転しながらニューヨークに行った。",
    ),
    # ポイント【3】不可算名詞の特徴 — ■入試問題演習 1
    TL_CHOICE(
        "toplevel_ch17_10", 17, 10, 3,
        "Please contact the office for -------.",
        ["another information", "more informations", "far more informations", "further information"], 4,
        "information は不可算名詞（a / -s を付けない）",
        "information（情報）は不可算名詞なので、an を含む another を付けたり、複数形 informations にしたりはできません。「さらなる情報」は further information と表すので (D) が正解です。(A) another information、(B) more informations、(C) far more informations はいずれも information を可算名詞として扱っているので誤りです。",
        "さらに詳しい情報がほしい方は事務所にご連絡ください。",
    ),
    TL_CHOICE(
        "toplevel_ch17_11", 17, 11, 3,
        "My friend gave me ------- about purchasing land.",
        ["an advice", "a piece of advice", "advices", "many advice"], 2,
        "advice は不可算名詞 → a piece of advice",
        "advice（助言）は不可算名詞なので、an を付けたり複数形にしたりできず、many も使えません。数えるときは a piece of advice（1 つの助言）のように piece を使うので (B) が正解です。(A) an advice・(C) advices・(D) many advice はいずれも advice を可算名詞として扱っているので誤りです。",
        "友だちが土地の購入に関してアドバイスをくれた。",
    ),
    TL_CHOICE(
        "toplevel_ch17_12", 17, 12, 3,
        "The seven o'clock news ------- it's going to rain.",
        ["say", "says", "was said", "are saying"], 2,
        "news は不可算名詞 → 単数扱い（says）",
        "news は -s で終わりますが不可算名詞で、単数として扱います。主語 The seven o'clock news に合わせて三単現の (B) says（〜と言っている・伝えている）が正解です。(A) say・(D) are saying は複数扱いになり、(C) was said は受動態で「ニュースが言われた」となり意味が通りません。",
        "7 時のニュースによると，これから雨が降るということだ。",
    ),
    TL_CHOICE(
        "toplevel_ch17_13", 17, 13, 3,
        "There ------- for one more at the table.",
        ["is room", "is a room", "are some rooms", "are rooms"], 1,
        "room「空間・余地」の意味では不可算名詞",
        "room は「部屋」の意味なら可算名詞ですが、「空間・余地・スペース」の意味では不可算名詞になります。ここは for one more at the table（テーブルにもう 1 人分）なので「スペース」の意味で、冠詞の付かない (A) is room が正解です。(B) is a room・(C) are some rooms・(D) are rooms は「部屋」の意味になって文が成り立ちません。",
        "テーブルにはもう 1 人分のスペースがあります。",
    ),
    TL_CHOICE(
        "toplevel_ch17_14", 17, 14, 3,
        "His new apartment was comfortably decorated with -------.",
        ["few furniture", "a lot of furniture", "many furnitures", "several furnitures"], 2,
        "furniture は不可算名詞 → a lot of furniture",
        "furniture（家具）は家具全体をまとめて指す不可算名詞なので、複数形にできず、数を表す few・many・several も使えません。量を表せる a lot of を付けた (B) a lot of furniture が正解です。(A) few furniture は few が可算名詞用、(C) many furnitures・(D) several furnitures は複数形にしているので誤りです。",
        "彼の新しいアパートはたくさんの家具で彩られていた。",
        note="furniture・baggage・equipment など「〜類」をまとめて指す名詞は不可算名詞です。",
    ),
    TL_CHOICE(
        "toplevel_ch17_15", 17, 15, 3,
        "She bought ------- at that store.",
        ["much equipments", "many equipments", "a lot of equipment", "a lot of equipments"], 3,
        "equipment は不可算名詞 → a lot of equipment",
        "equipment（備品・装置）は furniture と同じく、まとめて指す不可算名詞なので、複数形 equipments にはできません。複数形を使っていないのは (C) a lot of equipment だけで、これが正解です。(A) much equipments・(B) many equipments・(D) a lot of equipments はいずれも複数形なので誤りです。",
        "彼女はそのお店で，沢山の備品を購入した。",
    ),
    TL_CHOICE(
        "toplevel_ch17_16", 17, 16, 3,
        "Could we have more ------- here, please?",
        ["cup of coffee", "cups of coffee", "cup of coffees", "cups of coffees"], 2,
        "不可算名詞 coffee は cup で数える（cups of coffee）",
        "coffee は不可算名詞なので複数形にせず、容器の cup を数えて表します。more の後なので cup を複数形にした (B) cups of coffee が正解です（more cups of coffee「コーヒーのおかわり」）。(A) cup of coffee は cup が単数で more と合わず、(C)(D) は coffee を複数形にしているので誤りです。",
        "コーヒーのおかわりをお願いできますか。",
    ),
    TL_CHOICE(
        "toplevel_ch17_17", 17, 17, 3,
        "Carol told the secretary to put ------- in the tray of the copier.",
        ["more papers", "a lot more papers", "some more paper", "more piece of paper"], 3,
        "paper「紙」の意味では不可算名詞 → some more paper",
        "paper は「紙」の意味では不可算名詞なので、複数形にしません（papers は「書類・論文」の意味）。コピー機に補給するのは紙なので、不可算名詞のまま some more（もう少し）を付けた (C) some more paper が正解です。(A) more papers・(B) a lot more papers は「書類」の意味になり、(D) more piece of paper は piece が単数で more と合いません。",
        "キャロルは秘書にコピー機のトレイに用紙を補給するように言った。",
    ),
    # ■復習テスト (1)（既存 ID 3260。3245 と同じ問題なので dup 付き）
    TL_CHOICE(
        "toplevel_ch17_18", 17, 18, 3,
        TIME_Q, TIME_C, 4,
        "Do you have the time?「今何時ですか」（the の有無で意味が変わる）",
        TIME_BODY,
        TIME_TRANS,
        note="spare は「（時間を）割く」。Do you have time? は「時間ある？」。",
    ),
]

write_tl("toplevel_batch17.json", items)
