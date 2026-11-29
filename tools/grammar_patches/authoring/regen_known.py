import sys,json
sys.path.insert(0,'/Users/reiji/myapps/toeic_practice/tools')
import apply_grammar_patches as a
t,m,raw=a.load_grammar_js()
bad=sorted(q['id'] for q in raw if a.validate_question(q))
open('/Users/reiji/myapps/toeic_practice/tests/known_unrepaired_ids.json','w').write(json.dumps(bad)+'\n')
print('unrepaired',len(bad))
