import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from toplevel_common import TL_CHOICE, write_tl

items = [
    # ポイント【1】各助動詞の核心をつかむ
    TL_CHOICE(
        "toplevel_ch05_01", 5, 1, 1,
        "He was a very stubborn person and ------- not listen to me.",
        ["would", "could", "should", "might"], 1,
        "would not「どうしても〜しようとしなかった」",
        "will の核心は「強い意志」であり、その過去形 would の否定 <would not + 原形> は「（過去の強い拒絶で）どうしても〜しようとしなかった」を表します。主語が a very stubborn person（とても頑固な人）である文脈と一致するため (A) would が正解です。(B) could not は能力や可能性の否定「聞くことができなかった」、(C) should not は「聞くべきではない」、(D) might not は「聞かないかもしれない」で頑固な拒絶の意味になりません。",
        "彼はすごく頑固だったから，私の言うことを聞こうとしなかった。",
        note="無生物が主語の The door wouldn't open.（どうしてもドアが開かなかった）のように、「人・物が頑なに動かない／拒絶する」場面でも would not が使われます。",
    ),
    TL_CHOICE(
        None, 5, 2, 1,
        "下線部の単語とほぼ同じ意味と用法を持つ英文を選びなさい。\nFrom time to time he <u>would</u> go fishing in the river.",
        [
            "I thought that he would be free in a day or two.",
            "Tom knocked at the door, but Mary would not let him in.",
            "My grandfather would often watch television for hours.",
            "Would you mind opening the window?",
        ], 3,
        "過去の不規則な習慣を表す would（よく〜したものだ）",
        "問題文の From time to time he would go fishing in the river. は、From time to time（時折）を伴って「よく川に釣りに行ったものだった」という【過去の不規則な習慣】を表しています。同じく過去の習慣（would often + 原形）を表す (C) My grandfather would often watch television for hours. が正解です。(A) は時制の一致による will の過去形「〜だろう」、(B) は過去の拒絶「どうしても〜しようとしなかった」、(D) は丁寧な依頼「〜していただけませんか」の用法です。",
        "時折，彼は川に釣りに行ったものだった。（正解文: 私の祖父はよく何時間もテレビを見ていたものだった。）",
        note="過去の習慣を表す would は、often や sometimes・from time to time などの頻度を表す語句とよく一緒に使われます。",
    ),
    TL_CHOICE(
        "toplevel_ch05_03", 5, 3, 1,
        "I remember that whenever my parents went out in the evening, I ------- the job of looking after my younger sister.",
        ["must have got", "ought to get", "have got", "would get"], 4,
        "would 原形 は「過去の不規則な習慣」",
        "whenever my parents went out in the evening（両親が夜出かけるときはいつでも＝過去形）という不規則に繰り返された過去の出来事を受け、「妹の面倒を見る役目がよく回ってきたものだ」という過去の習慣を表す <would + 原形> の (D) would get が正解です。(A) must have got は「〜したに違いない（過去の推量）」、(B) ought to get と (C) have got は現在の時制で過去の文脈 went out と時制が一致しません。",
        "両親が夕方出かけるときはいつでも，妹の面倒を見なければならなかったということを覚えている。",
    ),
    TL_CHOICE(
        "toplevel_ch05_04", 5, 4, 1,
        "Meiji students are expected to work with all their -------.",
        ["would", "might", "could", "can"], 2,
        "名詞の might「力」と熟語 with all one's might",
        "空欄の直前が所有格 all their であるため、品詞は【名詞】が必要です。助動詞 may の過去形として知られる might には名詞で「力・精力（power）」という意味があり、熟語 <with all one's might>（全力を尽くして・力のかぎり）を作るため (B) might が正解です。(A) would・(C) could・(D) can はいずれも名詞としてこの句では使えません。",
        "明治の学生は全力で勉強することを期待されている。",
        note="形容詞 mighty（強大な・力強い）もこの名詞 might「力」から派生した語です。",
    ),
    TL_CHOICE(
        None, 5, 5, 1,
        "下線部に最も近い意味を表すものを選びなさい。\nI <u>have got to</u> turn in some papers next week.",
        ["must", "may", "shall", "could"], 1,
        "have got to 〜 ＝ have to 〜 ＝ must 〜「〜しなければならない」",
        "have got to + 原形（口語では gotta とも言う）は、have to 〜 と同じ「〜しなければならない」という義務・必要性を表す表現です。したがって同じ義務の意味を持つ助動詞 (A) must が正解です。(B) may は「〜してもよい／〜かもしれない」、(C) shall は「〜するつもりだ／しましょうか」、(D) could は「〜できるだろう／〜できた」となり意味が異なります。",
        "来週レポートをいくつか提出しなくてはいけない。",
        note="turn in は「提出する（＝ hand in / submit）」、papers は大学などの「レポート・論文」の意味です。",
    ),
    TL_CHOICE(
        "toplevel_ch05_06", 5, 6, 1,
        "The car broke down, and we ------- a taxi.",
        ["must have gotten", "had got to get", "had to get", "must get"], 3,
        "must に過去形はなく、過去の義務は had to 原形",
        "The car broke down（車が故障した＝過去形）という客観的な状況から生じた「タクシーを拾わなければならなかった」という過去の必要性を述べる文です。助動詞 must には過去形が存在しないため、過去の義務には助動詞もどき have to の過去形 <had to + 原形> を使う必要があり、(C) had to get が正解です。(A) must have gotten は「〜したに違いない（過去の推量）」、(B) had got to get は had に完了形を重ねた誤り、(D) must get は現在・未来の義務で過去の文脈に合いません。",
        "車が故障して，私たちはタクシーを拾わなければならなかった。",
    ),
    TL_CHOICE(
        "toplevel_ch05_07", 5, 7, 1,
        "Miki and her family ------- out of town. I have called several times, but there is no answer.",
        ["could go", "must be", "should go", "would be"], 2,
        "must ＋ 状態動詞（be）は「〜に違いない（強い推量）」",
        "「何度も電話したのに応答がない」という確固たる根拠に基づき、「ミキと家族は町にいないに違いない」と100%に近い強い推量（推定）を表すため <must + be> の (B) must be が正解です。助動詞は動作動詞につくと動作系（義務など）、be などの状態動詞につくと予想系（推量）になります。(A) could go と (C) should go は動作動詞 go で状態を表す out of town と繋がらず、(D) would be では強い確信のニュアンスが出ません。",
        "ミキと彼女の家族は町にいないに違いない。何度も電話したのだが，返事がないんだ。",
    ),
    TL_CHOICE(
        "toplevel_ch05_08", 5, 8, 1,
        "A: I heard Ikeda died suddenly.\nB: That -------. I saw him yesterday.",
        ["can't be", "must be", "may be", "won't be"], 1,
        "推量の must の否定は can't「〜のはずがない」",
        "I saw him yesterday（昨日彼を見かけたばかりだ）という確実な反証から、「急死したなんてそんなはずがない」と可能性を0%で否定する推量表現です。推量の must（〜に違いない）の否定形は must not（〜してはいけない＝禁止）ではなく can't（〜のはずがない）になるため、(A) can't be が正解です。(B) must be は「その通りに違いない」、(C) may be は「そうかもしれない」、(D) won't be は未来の推量で反証と噛み合いません。",
        "A: イケダさんが急に亡くなったって聞いたのだけど。\nB: そんなはずないわ。昨日彼を見たわよ。",
    ),
    TL_CHOICE(
        "toplevel_ch05_09", 5, 9, 1,
        "Dorothy isn't in the office; she ------- coffee in the cafeteria.",
        ["can be having", "can have", "might be having", "might have"], 3,
        "控えめな推量 might ＋ 進行形「今頃〜しているかもしれない」",
        "「ドロシーが今オフィスにいない」という状況から、「今頃カフェテリアでコーヒーを飲んでいるのかもしれない」と現在の控えめな推量（may ≒ might）と一時的動作の進行形を組み合わせて表す (C) might be having が正解です。(A)(B) の肯定文の can は「〜しうる（理論上の可能性）」を表し、「今まさに〜しているかもしれない」という個別の推量には使えません。(D) might have だと習慣や今後の動作のように響き、いま席を外している説明になりません。",
        "ドロシーはオフィスにいない。彼女は今頃カフェテリアでコーヒーを飲んでいるのかもしれない。",
    ),
    # ポイント【2】助動詞 vs. 助動詞もどき（will と be going to の違いなど）
    TL_CHOICE(
        "toplevel_ch05_10", 5, 10, 2,
        "Sam ------- TV every night.",
        ["used to watching", "was used to watch", "used to watch", "was using to watching"], 3,
        "過去の規則的習慣 <used to + 動詞の原形>",
        "every night（毎晩）という規則的・常習的な過去の習慣「（以前は）毎晩テレビを見たものだった（が今は違う）」を表すため、助動詞もどき <used to + 動詞の原形> の (C) used to watch が正解です。(A) used to watching は不定詞 to の後ろが動名詞になっており誤り、(B) was used to watch は受動態「見るために使われた」で意味が通じず、(D) was using to watching は構文として成立しません。",
        "サムは毎晩テレビを見たものだった。",
        note="「〜するのに慣れている」は be used to -ing（to が前置詞）、「〜するために使われる」は be used to 原形（受動態＋不定詞）であり、3つの形をしっかり区別しましょう。",
    ),
    TL_CHOICE(
        "toplevel_ch05_11", 5, 11, 2,
        "There ------- a castle on the hill.",
        ["used to be", "used to being", "was used to be", "was used to being"], 1,
        "過去の状態「以前は〜があった」は used to be（would 不可）",
        "「かつてその丘には城があった（今はもうない）」という過去の継続的な状態および過去と現在の対比を表すため、<used to + 動詞の原形> の (A) used to be が正解です。状態動詞 be には would は使えず used to のみを用います。(B) used to being は原形でないため不可、(C) was used to be は受動態「使われた」になり誤り、(D) was used to being は「あることに慣れている」で無生物の城に合いません。",
        "かつてその丘には城があった。",
    ),
    TL_CHOICE(
        "toplevel_ch05_12", 5, 12, 2,
        "Professor Saito is a medical doctor, although he used to be a chemical engineer.\n= Professor Saito -------",
        ["now teaches engineering.", "changed his profession.", "consulted two experts.", "is used to engineers."], 2,
        "used to は「過去と現在の対比（以前は〜だったが今は違う）」",
        "used to は「以前は〜だったが今は違う」という過去と現在の対比を含みます。「斉藤教授は以前は化学技師（chemical engineer）だったが、現在は医師（medical doctor）である」と述べているため、言い換えとして「職業（profession）を変えた」を意味する (B) changed his profession. が正解です。(A)「今は工学を教えている」、(C)「2人の専門家に相談した」、(D)「技師に慣れている（be used to）」はいずれも文意に合いません。",
        "斉藤教授はかつて化学技師であったが，今は医師である。",
    ),
    TL_CHOICE(
        None, 5, 13, 2,
        "次の英文の下線部が日本語の意味を表すのに適切であれば「○（修正不要）」を、誤っていれば正しい書き換え表現を選びなさい。\n「子どもの頃はお菓子が好きでした。」\nWhen I was a child, I <u>would</u> like sweets.",
        ["○（修正不要）", "used to", "could", "should"], 2,
        "過去の状態「好きだった」には would ではなく used to を使う",
        "答えは ×（used to に書き換える）です。like（好きである）は状態動詞であり、また「子どもの頃は好きだった（が今は違う）」という過去と現在の対比も含んでいます。would は過去の「不規則な習慣（動作動詞）」にしか使えず、過去の状態や現在との対比には使えないため、状態動詞とともに使える助動詞もどき (B) used to に直すのが正解です。(C) could や (D) should では「以前は〜だった」という過去の状態を表せません。",
        "子どもの頃はお菓子が好きでした。",
        badge="下線部訂正",
    ),
    TL_CHOICE(
        None, 5, 14, 2,
        "次の英文の下線部が日本語の意味を表すのに適切であれば「○（修正不要）」を、誤っていれば正しい書き換え表現を選びなさい。\n(予期せず電話の呼び出し音が鳴ったとき，同室の人に向かって)「私が出ましょう。」\n<u>I'm going to</u> answer it.",
        ["○（修正不要）", "I'll", "I used to", "I need"], 2,
        "その場の即座の意志（will）vs. 前からの予定（be going to）",
        "答えは ×（I'll に書き換える）です。助動詞 will（主観）は発話の瞬間に決めた「その場の即座の意志」を表すのに対し、助動詞もどき be going to（客観）は「以前から決まっていた予定・計画」や兆候を表します。「予期せず電話が鳴って、その場で『私が出ます』と決意する」場面なので、be going to を使うと「前から電話に出る予定だった」という不自然な意味になってしまいます。したがってその場の意志を表す (B) I'll（＝ I will）に書き換えます。(C) I used to は過去の習慣、(D) I need は直後に to が必要かつ意味も不適です。",
        "(予期せず電話の呼び出し音が鳴ったとき，同室の人に向かって)「私が出ましょう。」",
        badge="下線部訂正",
    ),
]

write_tl("toplevel_batch05.json", items)
