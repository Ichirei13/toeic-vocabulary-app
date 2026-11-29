from common import *
items = [
ORD(203, "hardly は否定語", "", "The doctor [ 　　　　　 ] was [ 　　　　　 ] for her recovery.（2つの［　］に入る語を、順に1列に並べる）",
  ['hope','said','that','hardly','there','any'], ['said','that','there','hardly','any','hope'],
  "前半は The doctor said that で、that 節内は There is 構文にします。否定語 hardly「ほとんど～ない」に注目して、“hardly any”の語順にします。there was hardly any hope「見込みはほとんどなかった」となります。",
  instr="選択肢を並べ替えなさい。（和訳: 医者は彼女の回復の見込みはほとんどないと言った。）"),
ORD(204, "二重否定", "この報告書を読めば、必ずや世界の貧困に衝撃を受ける。ただし、不要なものが1つある。", "It is [ 　　　　　 ] this report [ 　　　　　 ] by how much poverty exists in the world.（2つの［　］に入る語を、順に1列に並べる）",
  ['being','force','impossible','shocked','without','read','to'], ['impossible','to','read','without','being','shocked'],
  "前半は It is impossible to read とします (仮主語 It)。日本文「読めば必ず衝撃を受ける」は、impossible (「できない」という否定内容) や without があるので、「衝撃を受けることなしに読むことは不可能だ」という「二重否定」にします。不要な語は force です。", "整序で「必ず」を見たら、まずは「二重否定」を考えよう。"),
ORD(205, "remain の使い方", "バイオテクノロジーの有益性と危険性に、現代社会がどう対応していくかについてはまだわからない。", "It [ 　　　　　　　　　　　 ] will cope with the benefits and risks of biotechnology.",
  ['be','how','modern','remains','seen','society','to'], ['remains','to','be','seen','how','modern','society'],
  "remain to be p.p.「まだ～されていない」という熟語を使います。直訳「これから～される (to be p.p.) まま残っている (remain)」➡「まだ～されていない」という not を使わない否定表現です。仮主語 It、真主語 how modern society will ～「現代社会がどう～するか」となっています。"),
]
write('polaris2_batch21.json', items)
