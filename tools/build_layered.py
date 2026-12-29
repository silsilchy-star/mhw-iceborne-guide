"""build_site.py 다음에 실행. 착용 사진은 의상 이름으로 연결한다."""
import json, os, sys
sys.path.insert(0, os.path.dirname(__file__)); import ranks
R = os.path.join(os.path.dirname(__file__), '..'); P = lambda *a: os.path.join(R, *a)
def js(p): t = open(P(p), encoding='utf8').read(); return json.loads(t[t.index('{'):t.rindex('}') + 1])
D, L = js('docs/js/data.js'), json.load(open(P('source/layered.json'), encoding='utf8'))['list']
PO = ['head', 'chest', 'arms', 'waist', 'legs']; I = {i['id']: i for i in D['items']}; Q = {q['id']: q for q in D['quests']}
SETS = {}
for a in D['armor']: SETS.setdefault(a['set'], {})[a['part']] = a['id']
ranks.apply(dict(D, weapons=[], charms=[], armor=[]), P('source/ranks.json'), {q['id']: q['ev'] for q in D['quests'] if q.get('ev')})
IR = ranks.apply.items

with open(P('source/layered-proof.json'), encoding='utf8') as f:
    photos = {row['ja']: row['photo'] for row in json.load(f)}
ADD = {}
for i in D['items']:
    if int(i['id'][1:]) > 1000: ADD[i['ko'] or i['ja']] = i['id']
for e in L:
    for m in e['mats'] + (e.get('alt') or []):
        if not m.get('i'): m['i'] = ADD[m.get('k') or m['ja']]
out = []
for n, e in enumerate(L):
    ps = {p: SETS[e['set']][p] for p in (e.get('parts') or PO) if p in SETS.get(e['set'], {})} if e['set'] else {}
    r = [Q[q]['rk'][0] for q in e['q'] if Q[q].get('rk')]; un = 0
    for m in e['mats']:
        v = IR.get(m.get('i'))
        if v: r.append(v[0])
        elif not e['q']: un = 1
    if e['grp'][2:] == 'gear': r.append(1024)
    o = dict(id='y%d' % (n + 1), ko=e['ko'], ja=e['ja'], kv=e['kv'], g=e['grp'], set=e['set'], p=ps, m=[[m['i'], m['n']] for m in e['mats']], q=e['q'], rk=max(r) if r else None, rp=e['rp'], chk=e['chk'], gw=e['gw'], g8=e['g8'])
    if un: o['un'] = 1
    if e.get('parts') and not ps: o['ho'] = e['parts']
    for k in ('note', 'one', 'altsrc', 'alias'):
        if e.get(k): o[k] = e[k]
    if e.get('alt'): o['alt'] = [[m['i'], m['n']] for m in e['alt']]
    o['photo'] = photos[e['ja']]
    out.append(o)

# 전신 사진을 함께 쓰는 방어구 세트(tools/gear_look.py). 1은 그림 대조, 2는 이름만 같음
Y = {o['ja']: o['id'] for o in out}
look = {k: [Y[v['ja']], 1 if v['by'] == 'art' else 2] for k, v in json.load(open(P('source/gear_look.json'), encoding='utf8')).items()}
json_ = json.dumps(dict(list=out, look=look), ensure_ascii=False, separators=(',', ':'))
open(P('docs/js/layered-data.js'), 'w', encoding='utf8').write('window.MHWLAY=' + json_ + ';\n')
