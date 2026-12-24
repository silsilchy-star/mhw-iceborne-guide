"""build/base.json + build/loadouts.json + 편집 글 → docs/js/data.js"""
import json, os, sys, shutil, datetime
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import editorial as E
from progress import ASSIGNED, MANUAL
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
b = json.load(open(f'{ROOT}/build/base.json')); L = json.load(open(f'{ROOT}/build/loadouts.json')); iss = json.load(open(f'{ROOT}/build/issues.json'))
ev = json.load(open(f'{ROOT}/source/event_status.json')) if os.path.exists(f'{ROOT}/source/event_status.json') else {}
Q = {q['id']: q for q in b['quests']}
for i, (t, src, ) in E.GATE.items():
    Q[f'q{i}']['gate'] = [t, src]
for q in b['quests']:
    if q['cat'] in ('event', 'challenge'): q['ev'] = ev.get(q['id'], {'st': 'check'})
    if q['cat'] == 'arena': q['ev'] = {'st': 'check'}
sid = {s['en']: s['id'] for s in b['skills']}
stages = [dict(id=k, t=v[0], sub=v[1], game=v[2], why=v[3], tip=v[4], note=E.STAGE_NOTE.get(k, [])) for k, v in E.STAGE.items()]
W = {k: {**v, 'focus': [sid[f] for f in v['focus']]} for k, v in E.W.items()}
tips = {t: {s: E.tip(t, s) for s in E.STAGE} for t in E.W}
farm = [dict(goal=a, seg=s, w=w, q=q, get=g, why=y, stop=st, alt=al) for a, s, w, q, g, y, st, al in E.FARM]
field = [dict(seg=a, id=i, after=q, t=t, d=d) for a, i, q, t, d in E.FIELD]
lo = [dict(id='-'.join((l['type'], l['stage'], l['v'])), w=l['type'], seg=l['stage'], v=l['v'], label=l['label'] if not (l['fallback'] and l['v'] == 'alt') else '대체 무기', q=l['quest'], T=l['T'], mon=l['target'], weapon=l['w'], armor=l['arm'], charm=l['charm'], decos=l['decos']) for l in L]
ver = ev.get('_checked')
out = dict(meta=dict(built=str(datetime.date.today()), eventChecked=ver, issues={k: v for k, v in iss.items() if k.startswith('ko:')}), stages=stages, W=W, tips=tips, farm=farm, field=field, loadouts=lo, **b)
os.makedirs(f'{ROOT}/docs/js', exist_ok=True)
open(f'{ROOT}/docs/js/data.js', 'w', encoding='utf-8').write('window.MHW=' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n')
shutil.copy(f'{ROOT}/tools/skillcalc.js', f'{ROOT}/docs/js/calc.js')
print('data.js', os.path.getsize(f'{ROOT}/docs/js/data.js') // 1024, 'KB', len(lo), 'loadouts')
