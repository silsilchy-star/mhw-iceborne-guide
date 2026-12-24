"""퀘스트·몬스터·장비가 열리는 HR/MR을 계산한다. 값은 HR n → n, MR n → 1000+n."""
import json, re, collections
from progress import OPT
CLS = {'LR': 1, 'HR': 11, 'MR': 1001}
SMALL_LOC = {'l14': 1024}
enc = lambda r, n: n + (1000 if r == 'MR' else 0)
def apply(b, src, ev):
    """b의 퀘스트에 rk=[값, 근거], 아이템 기반으로 무기·방어구·호석에 rk=[값, 지대레벨조건]을 붙인다."""
    R = json.load(open(src))['quests']
    for q in b['quests']:
        if q['id'] in R: r = R[q['id']]; q['rk'] = [enc(*r[:2]), r[2]]
        else:
            m = re.match(r'(HR|MR) (\d+)', str((ev.get(q['id']) or {}).get('req')))
            if m: q['rk'] = [enc(m[1], int(m[2])), 'd']
    qr = {q['id']: q['rk'][0] for q in b['quests'] if 'rk' in q and q['cat'] != 'arena'}
    mon = {}
    for cats in (('story', 'free', 'special'), ('event', 'challenge')):
        new = collections.defaultdict(lambda: 9999)
        for q in b['quests']:
            if q['cat'] in cats and q['id'] in qr and q.get('rank'):
                for g in q['goals']: new[g['m'], q['rank']] = min(new[g['m'], q['rank']], qr[q['id']])
        for k, v in new.items(): mon.setdefault(k, v)
    # 소재: 가장 먼저 얻을 수 있는 랭크. 역전 개체에서만 나오면 지대 레벨 조건 표시
    it = {}
    for i in b['items']:
        o = []
        for s in i['src']:
            if s[0] == 'm':
                v = max(mon.get((s[1], s[2]), CLS[s[2]]), CLS[s[2]]); gl = s[3].startswith('인도하는 땅')
                o.append((max(v, 1024) if gl else v, int('역전' in s[3])))
            elif s[0] == 'q' and s[1] in qr: o.append((qr[s[1]], 0))
            elif s[0] == 'l': o.append((SMALL_LOC.get(s[1], CLS.get(s[2] or 'LR', 1)), 0))
            elif s[0] == 'b': o.append((1, 0))
            elif s[0] == 't': o.append((1024, 1) if '인도하는 땅' in s[1] else (1002, 0) if '소형' in s[1] else (1024, 0))
        if o: it[i['id']] = min(o)
    nid = {n: i['id'] for i in b['items'] for n in (i['en'], i['ko']) if n}
    for _ in range(3):
        for i in b['items']:
            for s in i['src']:
                if s[0] == 'c':
                    p = [it.get(nid.get(x)) for x in s[1:3] if x]
                    if p and all(p): v = max(p); it[i['id']] = min(it.get(i['id'], v), v)
    def mat(rows):
        v = [it.get(i) for i, _ in rows]
        return None if not v or None in v else (max(x[0] for x in v), max(x[1] for x in v))
    X = {x['id']: x for k in ('weapons', 'charms') for x in b[k]}; memo = {}
    def tree(x, seen=()):
        if x['id'] in memo: return memo[x['id']]
        o = [mat(x['craft'][k]) for k in ('create',) if x['craft'].get(k)]
        if x['craft'].get('upgrade') and x.get('prev') in X and x['id'] not in seen:
            p, u = tree(X[x['prev']], seen + (x['id'],)), mat(x['craft']['upgrade'])
            if p and u: o.append((max(p[0], u[0]), max(p[1], u[1])))
        o = [v for v in o if v]; memo[x['id']] = min(o) if o else None; return memo[x['id']]
    for k in ('weapons', 'charms'):
        for x in b[k]:
            v = tree(x)
            if v and x['ord'] is not None: x['rk'] = list(v)
    for a in b['armor']:
        v = mat(a['craft'] if isinstance(a.get('craft'), list) else [])
        if v and a['ord'] is not None: a['rk'] = list(v)
    return mon
