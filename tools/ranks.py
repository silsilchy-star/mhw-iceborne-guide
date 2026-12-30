"""퀘스트·몬스터·장비가 열리는 HR/MR을 계산한다. 값은 HR n → n, MR n → 1000+n."""
import json, re, collections
from progress import OPT
CLS = {'LR': 1, 'HR': 11, 'MR': 1001}
SMALL_LOC = {'l14': 1024}
# 인도하는 땅의 지대 레벨 상한과 랭크: Lv1~4 MR 24, Lv5 MR 50, Lv6 MR 70, Lv7 MR 100 (https://game8.jp/mhw/290800)
LV = {1: 1024, 2: 1024, 3: 1024, 4: 1024, 5: 1050, 6: 1070, 7: 1100}
# 몬스터가 나오는 가장 낮은 지대 레벨 (일반 개체, 역전 개체). 0은 나오지 않음 (https://game8.jp/mhw/292844)
GL = {'Anjanath': (1, 5), 'Fulgur Anjanath': (2, 5), 'Velkhana': (5, 7), 'Savage Deviljho': (5, 7), 'Yian Garuga': (3, 0), 'Scarred Yian Garuga': (0, 6), 'Blackveil Vaal Hazak': (5, 7), 'Lavasioth': (1, 4), 'Uragaan': (2, 5),
'Odogaron': (2, 5), 'Ebony Odogaron': (3, 6), 'Kirin': (5, 7), 'Kushala Daora': (5, 7), 'Kulu-Ya-Ku': (1, 0), 'Zinogre': (2, 6), 'Stygian Zinogre': (3, 7), 'Tzitzi-Ya-Ku': (1, 0), 'Diablos': (2, 5), 'Black Diablos': (3, 6),
'Tigrex': (2, 6), 'Brute Tigrex': (6, 7), 'Glavenus': (2, 6), 'Acidic Glavenus': (3, 6), 'Teostra': (5, 7), 'Great Girros': (1, 0), 'Great Jagras': (1, 0), 'Dodogama': (1, 0), 'Tobi-Kadachi': (1, 4), 'Viper Tobi-Kadachi': (1, 5),
'Lunastra': (5, 7), 'Nargacuga': (2, 6), 'Ruiner Nergigante': (5, 7), 'Namielle': (5, 7), 'Paolumu': (1, 4), 'Nightshade Paolumu': (1, 5), 'Seething Bazelgeuse': (4, 7), 'Banbaro': (1, 4), 'Pukei-Pukei': (1, 4), 'Coral Pukei-Pukei': (1, 5),
'Brachydios': (2, 6), 'Barioth': (2, 6), 'Barroth': (1, 4), 'Rajang': (3, 7), 'Radobaan': (1, 4), 'Rathian': (1, 5), 'Pink Rathian': (2, 5), 'Gold Rathian': (6, 7), 'Rathalos': (2, 5), 'Azure Rathalos': (3, 6), 'Silver Rathalos': (6, 7),
'Legiana': (2, 5), 'Shrieking Legiana': (3, 6)}
enc = lambda r, n: n + (1000 if r == 'MR' else 0)
def apply(b, src, ev, unlock={}):
    """b의 퀘스트에 rk=[값, 근거], 아이템 기반으로 무기·방어구·호석에 rk=[값, 지대레벨조건]을 붙인다."""
    R = json.load(open(src))['quests']
    for q in b['quests']:
        if q['id'] in R: r = R[q['id']]; q['rk'] = [enc(*r[:2]), r[2]]
        else:
            m = re.match(r'(HR|MR) (\d+)', str((ev.get(q['id']) or {}).get('req')))
            if m: q['rk'] = [enc(m[1], int(m[2])), 'd']
    # 배신 여부를 모르는 이벤트의 수주 랭크(k)는 표시만 하고 소재 입수 시점 계산에는 쓰지 않는다
    qr = {q['id']: q['rk'][0] for q in b['quests'] if 'rk' in q and q['cat'] != 'arena' and not (q['rk'][1] == 'k' and q['cat'] in ('event', 'challenge'))}
    mon = {}
    for cats in (('story', 'free', 'special'), ('event', 'challenge')):
        new = collections.defaultdict(lambda: 9999)
        for q in b['quests']:
            if q['cat'] in cats and q['id'] in qr and q.get('rank'):
                for g in q['goals']: new[g['m'], q['rank']] = min(new[g['m'], q['rank']], qr[q['id']])
        for k, v in new.items(): mon.setdefault(k, v)
    en = {m['id']: m['en'] for m in b['monsters']}; miss = {s[1] for i in b['items'] for s in i['src'] if s[0] == 'm' and s[3].startswith('인도하는 땅') and en[s[1]] not in GL}
    if miss: print('지대 레벨을 모르는 몬스터', sorted(en[m] for m in miss))
    # 소재: 가장 먼저 얻을 수 있는 랭크. 역전 개체에서만 나오면 지대 레벨 조건 표시
    # 채집: 하위 필드와 용결정의 땅은 그 필드의 첫 퀘스트가 열리는 랭크부터
    op = {}
    for q in b['quests']:
        if q['cat'] == 'story' and q['id'] in qr: op[q['loc']] = min(op.get(q['loc'], 9999), qr[q['id']])
    gather = lambda l, r: SMALL_LOC.get(l) or (CLS['MR'] if r == 'MR' else max(CLS.get(r or 'LR', 1), op.get(l, 1)))
    it = {}
    for i in b['items']:
        o = []
        for s in i['src']:
            if s[0] == 'm':
                v = max(mon.get((s[1], s[2]), CLS[s[2]]), CLS[s[2]]); gl = s[3].startswith('인도하는 땅')
                tp = '역전' in s[3]; lvl = GL.get(en[s[1]], (1, 4))[tp] if gl else 0
                if gl and not lvl: continue
                o.append((max(1024 if en[s[1]] in GL else v, LV[lvl]) if gl else v, int(tp)))
            elif s[0] == 'q' and s[1] in qr: o.append((qr[s[1]], 0))
            elif s[0] == 'l': o.append((gather(s[1], s[2]), 0))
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
    # 장비의 발생 조건: 임무 달성, 몬스터 사냥, 소재 입수 가운데 하나를 채우면 생산 목록에 나온다
    first = lambda m: min([v for (i, _), v in mon.items() if i == m] or [1])
    def gate(x, o):
        if not o or x.get('cat') or not unlock.get(x.get('ko'), (0, 0))[1]: return o
        v = [(1024, 0) if k == 'e' else (qr.get(i, 1), 0) if k == 'q' else (first(i), 0) if k == 'm' else it.get(nid.get(i), (1, 0)) for k, i in unlock[x['ko']][1]]
        y = min(v); return max(o[0], y[0]), max(o[1], y[1])
    X = {x['id']: x for k in ('weapons', 'charms') for x in b[k]}; memo = {}
    def tree(x, seen=()):
        if x['id'] in memo: return memo[x['id']]
        o = [mat(x['craft'][k]) for k in ('create',) if x['craft'].get(k)]
        if x['craft'].get('upgrade') and x.get('prev') in X and x['id'] not in seen:
            p, u = tree(X[x['prev']], seen + (x['id'],)), mat(x['craft']['upgrade'])
            if p and u: o.append((max(p[0], u[0]), max(p[1], u[1])))
        o = [v for v in o if v]; memo[x['id']] = gate(x, min(o)) if o else None; return memo[x['id']]
    for k in ('weapons', 'charms'):
        for x in b[k]:
            v = tree(x)
            if v and x['ord'] is not None: x['rk'] = list(v)
    for a in b['armor']:
        v = gate(a, mat(a['craft'] if isinstance(a.get('craft'), list) else []))
        if v and a['ord'] is not None: a['rk'] = list(v)
    apply.items = it
    return mon
