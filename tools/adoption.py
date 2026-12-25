"""source/build_samples.json(공개 공략 세팅 표본) → source/adoption.json. 공략 한 곳을 한 표로 세고, 중복과 중복 의심 항목은 뺀다."""
import collections, json, os, re
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); D = json.load(open(f'{R}/build/base.json')); S = json.load(open(f'{R}/source/build_samples.json'))
W = {x['id']: x for x in D['weapons']}; A = {x['id']: x for x in D['armor']}; C = {x['id']: x for x in D['charms']}; Z = {x['id']: x for x in D['sets']}
root = lambda c: root(C[c['prev']]) if c.get('prev') in C else c
def fam(a):  # α, β, γ는 자료마다 표기가 흔들려 한 세트로 센다
    return re.sub(r'[αβγ]$', '', Z[A[a]['set']]['ko'] or Z[A[a]['set']]['en'])
out = {}
for w in ('ls', 'db', 'sa', 'cb'):
    rows = [x for x in S if x['w'] == w and not (x.get('dupOf') or x.get('dup'))]; by = collections.defaultdict(list)
    for x in rows: by[x['src']].append(x)
    def tally(f, top, text):
        t = collections.Counter(); n = 0
        for s, xs in by.items():
            v = {y for x in xs for y in f(x)}; n += bool(v); t.update(v)
        return n, [[None if text else k, c, k if text else ''] for k, c in sorted(t.items(), key=lambda z: (-z[1], z[0])) if c >= 2][:top]
    ok = lambda v, I: v and v.get('id') in I
    g = []
    for t, f, top, text in (('무기', lambda x: [x['weapon']['id']] if ok(x['weapon'], W) else [], 5, 0),
        ('방어구 세트 (1부위 이상)', lambda x: [fam(x[p]['id']) for p in ('head', 'chest', 'arms', 'waist', 'legs') if ok(x[p], A)], 6, 1),
        ('호석', lambda x: [re.sub(r'[ⅠⅡⅢⅣⅤ]$', '', C[x['charm']['id']]['ko'] or C[x['charm']['id']]['en'])] if ok(x['charm'], C) else [], 4, 1)):
        n, r = tally(f, top, text); g.append(dict(t=t, n=n, rows=r))
    out[w] = dict(src=len(by), sets=len(rows), ex=sum(all(x['read'] == '발췌' for x in xs) for xs in by.values()), groups=g, urls=sorted({x['url'] for x in rows if x.get('url')}))
json.dump(out, open(f'{R}/source/adoption.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
for w, o in out.items(): print(w, o['src'], o['sets'], '발췌만', o['ex'], [(x['t'][:3], x['n'], [((W[r[0]]['ko'] if r[0] else r[2]), r[1]) for r in x['rows']]) for x in o['groups']])
