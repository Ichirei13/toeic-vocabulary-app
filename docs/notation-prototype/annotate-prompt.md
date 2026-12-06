# 英文法記号の注釈づけ（Haiku への指示）

英文に、文の要素（S / V / O / C）と節の括弧（名詞節・形容詞節・副詞節）を、XML 風のタグで付ける。

## 入出力

- 入力: `[{"id": 数字, "sentence": "英文"}, ...]` の JSON 配列（ファイル）
- 出力: `[{"id": 数字, "tagged": "タグ付きの英文"}, ...]` の JSON 配列（ファイル）。入力と同じ件数・同じ順。
- **タグをすべて外すと、入力の英文と 1 文字も違わず一致すること**（空白・句読点・大文字小文字・アポストロフィを含む。英文は直さない）。

## タグ

| タグ | 意味 |
|---|---|
| `<S>` `<V>` `<O>` `<C>` | 主語・動詞・目的語・補語 |
| `<noun>` `<adj>` `<adv>` | 名詞節・形容詞節（関係詞節）・副詞節 |

- 要素タグ（S/V/O/C）の中に、別の要素タグを直接入れない。要素の中に入れてよいのは、節タグだけ。
- 節タグの中には、要素タグも節タグも入れてよい。
- 空白と句読点（`,` `.` `?`）は、できるだけタグの外に置く。`and` `but` `so` `nor` など、文と文をつなぐ語も、タグの外に置く。

## 付け方

1. **節（`<noun>` `<adj>` `<adv>`）は、動詞を含む部分だけに付ける。** 接続詞・関係詞・疑問詞は、節の中に含める。
   - 名詞節: that / whether / if（〜かどうか）/ what / how / when / where / why などで始まり、S・O・C や同格になるもの。`I wish I had a car.` の `I had a car` のように、that が省かれたものも付ける。
   - 形容詞節: 関係代名詞・関係副詞の節。
   - 副詞節: when / if / unless / because / as long as / the moment / after / although など。`Had you asked ...,` のような倒置の条件節、`unless accompanied by adults` のような省略された節も付ける。動詞を含まない句（前置詞句・分詞構文・不定詞）には付けない。
2. **S・V・O・C は、節の中の文にも付ける。** 主節だけ、ではない。
3. **V（動詞部分）**: 助動詞・be・have・否定の not と本動詞をひとまとめにする（`will show` `has been called` `used to be` `should not keep` `doesn't have` `was not`）。句動詞の前置詞・副詞も V に含める（`looked for` `went out` `calm down`）。to 不定詞を V に含めるかどうかは、下の 7 に従う。短縮形は `<S>Ken</S><V>'s been sitting</V>` のように、間に空白を入れずに続ける。倒置で動詞が分かれるときは、V を 2 つに分ける（`<V>Had</V> <S>you</S> <V>asked</V>`）。
4. **O**: SVO の目的語。授与動詞（give / tell / show など）は O を 2 つ並べる。疑問詞・関係詞が目的語なら、その語に `<O>`（`<O>what</O>`）。
5. **C**: be・become・seem・prove などの補語。SVOC の C。受動態の補語（`is called an orphan` の `an orphan`）。形容詞に付く to 不定詞は、形容詞と一緒に C に入れる（`sure to protest` `very surprised to see ...`）。
6. **関係詞・疑問詞の役割**: 関係代名詞・疑問代名詞（who / which / that / what）は、節の中で S・O・C のどれかとして付ける。関係副詞（when / where / how / why）、前置詞＋関係代名詞（`to whom` `with which`）には要素タグを付けない。`whose parents` `each of which` `the rules of which` のように所有格や of が付くものは、まとめて 1 つの S（または O）にする。`how spacious` は C、`how much`（owe の目的語）は O。
7. **to 不定詞**:
   - 名詞的用法（want to / try to / plan to / promise to / need to など、動詞の目的語になるもの）は `<O>` に入れる（`<V>tried</V> <O>to calm down ...</O>`）。
   - V + O + to 不定詞（allow / ask / tell / permit など）の to 不定詞は `<C>`（`<V>permitted</V> <C>to use ...</C>`、受動態でも同じ）。
   - 副詞的用法（目的・結果・原因。`only to miss the train` `to see ...` が `was amazed` の後）には何も付けない。
   - 名詞を修飾する不定詞（`something to write with`）は、その名詞の要素の中に含める。
   - 例外: 疑問詞・関係詞が to 不定詞の目的語のとき（`what he was planning to do`）と、to だけが残った省略（`nor did he claim to`）は、to 以降まで V に含める。
7b. **追加の線引き（試験で解釈が割れた箇所）**:
   - 動詞のあとの「前置詞＋名詞」は要素にしない（`broke into the house` の `into the house`、`boasted about the news` の `about the news` は無印。`about the news that ...` の同格節は、`<noun>` だけ付ける）。ただし look for / look after / calm down / put off のように熟語として決まった句動詞は、前置詞・副詞まで V に含める。
   - be 動詞のあとの過去分詞・形容詞（`been interested in soccer` の `interested in soccer`）は、受動態ではなく形容詞とみなして C にする（`is called an orphan` のように、動作の受け身は V にまとめる）。
   - 動詞の前後に挟まった副詞（never / often / always / only）は V に含めず、タグの外に出す（`<S>He</S> never <V>invented</V>`）。`not` は V に含める。
   - 非制限用法（カンマ付き）の関係詞節は、先行詞を含む要素の中に入れる（`<C>the perfect accountant, <adj>which ...</adj></C>`）。
   - 副詞的用法の不定詞（`to see how ...`）の中の節には、節のタグだけ付ける。`<O>` などの要素で包まない。
8. **何も付けないもの**: 副詞（often / never / actually / today）、副詞的な前置詞句（`in Chiba` `on the phone`）、分詞構文・文頭の分詞句（`Taken daily,` `Not knowing how to write a paper,`）、`There`（there 構文。本当の主語を S にする）、挿入句（`who I thought was ...` の `I thought`）、`so`・`and` などのつなぎの語。
9. **名詞を修飾する語句（前置詞句・分詞・不定詞・節）は、その名詞を含む要素の中に入れる。** `<S>The old man <adj>...</adj></S>` `<O>the name of the man <adj>...</adj></O>` `<S>Sunken ships lying on the sea floor</S>`。
10. **等位接続**: 文や節を `and` `but` `nor` などでつなぐときは、それぞれに S・V・…を付ける。主語が共通なら、S は 1 回だけ。

## 追加のルール（2026-12-06。解説との突き合わせで見つかった型）

11. **形式主語 It**: `It is ... to ~ / that ~` の `It` は仮の主語なので**タグを付けない**。真の主語（to 不定詞・that 節・動名詞）を `<S>` にする。
    - `It is rude to send ...` → `It` は無印、`<V>is</V> <C>rude</C>`、`<S>to send ...</S>`（S は to 句の位置に付ける。語順のとおり）。
    - `It is certain that he will come` → `It <V>is</V> <C>certain</C> <S><noun>that <S>he</S> <V>will come</V></noun></S>`。
    - 形式目的語（`find it hard to ~` `make it possible to ~`）の `it` は `<O>it</O>`、後ろの形容詞は `<C>`、真目的語の to 句は無印。
    - 強調構文（`It was Tom that broke it` `It is X that ...`）は仮主語ではないので、It を `<S>`、X を `<C>`、that 以下は `<adj>`（動詞を含むので節として付ける）。
    - `It takes ... to ~` `It costs ... to ~` も同じ（It は無印、to 句が `<S>`）。時間・天候・距離だけを言う It（`It rained.` `It is two miles to the station.`）は、そのまま `<S>It</S>`。
12. **with の付帯状況（with OC）**: `with + 名詞 + 補語（分詞・形容詞・前置詞句・副詞）` では、`with` は無印、名詞を `<O>`、補語を `<C>` にする（`with <O>your mouth</O> <C>full</C>` `with <O>its lights</O> <C>flashing</C>`）。ふつうの `with ＋ 名詞`（道具・同伴）は何も付けない。
13. **分詞構文**: 文頭・文中・文末の分詞構文（`..., surprising everyone in the auditorium.` `Having finished the work,`）は、中の語句も含めて**何も付けない**。直前の要素に取り込まない（`<S>The lights</S> <V>went out</V> suddenly, surprising everyone ...`）。
14. **-ever の節**: whichever / whatever / whoever / whenever / wherever / however が S・O・C になる名詞節は `<noun>`。「どんな〜でも」という譲歩（`whatever you say, ...` `however hard he tried`）は `<adv>`。迷ったら、節が文の要素として必要か（なくても文が成り立つなら `<adv>`）で決める。
15. **to を含めて V にする助動詞的な表現**: `seem / appear / happen / tend / prove ＋ to ~`、`have to` `ought to` `be going to` `be about to` は、to と原形をまとめて V にする（`<V>happened to meet</V>` `<V>seems to be</V>`）。補語・目的語はその後に付ける（`<S>He</S> <V>seems to be</V> <C>happy</C>`）。
16. **表せない内側の構造は付けない**: 要素の中に別の要素は入れない。`want to make him understand` のように、to 不定詞の中の O・C や、`having my hair cut` の中の O・C は、外側の要素（この例は `<O>`）だけを付けて、内側には付けない。

## 例（これらは試験の問題ではない）

```
The report that she submitted yesterday was praised by the manager.
<S>The report <adj><O>that</O> <S>she</S> <V>submitted</V> yesterday</adj></S> <V>was praised</V> by the manager.

She said that he would come if it stopped raining.
<S>She</S> <V>said</V> <O><noun>that <S>he</S> <V>would come</V> <adv>if <S>it</S> <V>stopped</V> <O>raining</O></adv></noun></O>.

The news made everyone who heard it very happy.
<S>The news</S> <V>made</V> <O>everyone <adj><S>who</S> <V>heard</V> <O>it</O></adj></O> <C>very happy</C>.

Rarely do students ask questions in class.
Rarely <V>do</V> <S>students</S> <V>ask</V> <O>questions</O> in class.

Having finished the work, she went home.
Having finished the work, <S>she</S> <V>went</V> home.

Whether he will join us is still unclear.
<S><noun>Whether <S>he</S> <V>will join</V> <O>us</O></noun></S> <V>is</V> still <C>unclear</C>.

This is the house where I was born.
<S>This</S> <V>is</V> <C>the house <adj>where <S>I</S> <V>was born</V></adj></C>.

I wish I had a car.
<S>I</S> <V>wish</V> <O><noun><S>I</S> <V>had</V> <O>a car</O></noun></O>.

They gave her a gift and asked her to stay.
<S>They</S> <V>gave</V> <O>her</O> <O>a gift</O> and <V>asked</V> <O>her</O> <C>to stay</C>.
```

## 自分で確かめる

出力を書いたら、次のコマンドで検査し、エラーが出た文だけ直して、もう一度検査する（2 回まで）。

```
node /Users/reiji/myapps/toeic_practice/docs/notation-prototype/validate-output.cjs <入力ファイル> <出力ファイル>
```

検査は、タグを外した文の一致、タグの入れ子、節の中の V、最上位の S と V を確かめる。構造が正しいかどうかは検査できないので、ルールに従って自分で判断すること。
