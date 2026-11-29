import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from mk import *
def X(number, heading, body, trans, note=None, **extra):
    d = expfix(number, heading, body, trans, note); d.update(extra); return d
def ORD(number, heading, jp, frame, tokens, ans, body, note=None, instr="日本語の意味になるように、語句を並べ替えなさい。"):
    q = f"{instr}\n{jp}\n{frame}" if jp else f"{instr}\n{frame}"
    exp = f"▶ {heading}\n{body}" + (f"\n【補足】{note}" if note else '') + f"\n\n正解: {' '.join(ans)}"
    return build(number, {'type':'order','q':q,'tokens':tokens,'ans':ans,'exp':circ(exp)}, heading)
def INP(number, heading, q, ans, body, note=None, prompt=None):
    exp = f"▶ {heading}\n{body}" + (f"\n【補足】{note}" if note else '') + f"\n\n正解: {ans if isinstance(ans,str) else ' / '.join(ans)}"
    d = {'type':'input','q':q,'ans':ans,'exp':circ(exp)}
    if prompt: d['prompt']=prompt
    return build(number, d, heading)
