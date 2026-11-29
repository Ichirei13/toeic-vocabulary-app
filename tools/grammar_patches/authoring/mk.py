"""ポラリス2のパッチ作成用ヘルパー（番号→ID、章の自動解決、問題オブジェクトの組み立て）。"""
import json, re
from pathlib import Path
VAULT = json.load(open('/Users/reiji/projects/English_study/polaris2_grammar.json'))
PATCH_DIR = Path('/Users/reiji/myapps/toeic_practice/tools/grammar_patches')
NUM2ID = {x['number']: 2001 + i for i, x in enumerate(VAULT)}
CH = {x['number']: (x['chapter'], x['chapter_title']) for x in VAULT}
MARK = 'ⒶⒷⒸⒹⒺⒻ'

_NEW = {}  # 今回の実行で割り当てた 新規の 番号 → ID

def _disk_new():
    out = {}
    for f in sorted(PATCH_DIR.glob('polaris2_*.json')):
        for q in json.load(open(f, encoding='utf-8')):
            if q['id'] > 2334:
                out[q['rule']['number']] = q['id']
    return out

def new_id(number):
    disk = _disk_new()
    if number in disk: return disk[number]      # 既に割り当て済みの番号は同じ ID を使い続ける
    if number in _NEW: return _NEW[number]
    _NEW[number] = max([2334, *disk.values(), *_NEW.values()]) + 1
    return _NEW[number]

def chapter_of(number):
    prev = max(n for n in CH if n <= number) if any(n <= number for n in CH) else min(CH)
    return CH[prev]

def circ(s):
    """本文中の丸数字①〜⑥を Ⓐ〜Ⓕ に置き換える。"""
    return re.sub('[①-⑥]', lambda m: MARK[ord(m.group()) - ord('①')], s)

def build(number, body, th_title, cat_title=None):
    """body: 形式ごとのフィールド辞書。既存の番号なら id だけ付けて返し、新規なら全フィールドを埋める。"""
    if number in NUM2ID:
        i = NUM2ID[number]; rule = dict(cur()[i]['rule']); rule['title'] = th_title
        return {'id': i, 'th_title': th_title, 'rule': rule, **body}
    ch, cht = chapter_of(number)
    return {'id': new_id(number), 'b': 'polaris2', 'ch': ch, 'ch_title': cht, 'th_title': th_title,
            'v': [], **body, 'rule': {'number': number, 'title': th_title, 'category': cht}}

def err_segs(number, segs, a, fix, exp, th_title):
    """segs: 文字列のリスト。['We ', ('had better',), ' cut ', ('it',), ...] の形で、タプルが下線部（選択肢）。"""
    c, q, k = [], '', 0
    for s in segs:
        if isinstance(s, tuple):
            q += f'{MARK[k]}<u>{s[0]}</u>'; c.append(s[0]); k += 1
        else:
            q += s
    return build(number, {'q': q, 'c': c, 'a': a, 'fix': fix, 'exp': circ(exp)}, th_title)

def write(name, items):
    p = PATCH_DIR / name
    p.write_text(json.dumps(items, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    print('wrote', p.name, len(items))

def cur():
    import re as _re
    s = open('/Users/reiji/myapps/toeic_practice/data/grammar.js', encoding='utf-8').read()
    raw = json.loads(_re.search(r"const RAW_GRAMMAR = (\[.*?\]);\s*\n\s*const KIN_PHASES", s, _re.S).group(1))
    return {q['id']: q for q in raw}

def show(numbers):
    c = cur()
    for n in numbers:
        i = NUM2ID.get(n)
        if i is None: print(n, '-- 未収録'); continue
        q = c[i]
        print(n, i, q.get('type','choice'), '|', q['q'][:90].replace('\n',' / '), '|', q.get('c'), q.get('a'), '|', q['th_title'])

def expfix(number, heading, body, trans, note=None, cat=None):
    """既存の選択式（4択など）の解説だけを読み直して直す。見出しは th_title / rule.title にも反映。"""
    i = NUM2ID[number]; c = cur()[i]
    exp = circ(f"▶ {heading}\n{body}")
    if note: exp += circ(f"\n【補足】{note}")
    exp += f"\n\n和訳: {trans}"
    rule = dict(c['rule']); rule['title'] = heading
    return {'id': i, 'exp': exp, 'th_title': heading, 'rule': rule}

def choice_new(number, q, c, a, heading, body, trans, note=None):
    exp = circ(f"▶ {heading}\n{body}")
    if note: exp += circ(f"\n【補足】{note}")
    exp += f"\n\n和訳: {trans}"
    return build(number, {'q': q, 'c': c, 'a': a, 'exp': exp}, heading)
