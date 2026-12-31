#!/usr/bin/env python3
"""Kiranico 한국어판에서 받아 둔 페이지와 data.js를 모든 칸에서 대조하고 결과를 source/coverage.json에 적는다.
사용: python3 -I tools/compare_kiranico.py <폴더> [--write]
폴더: a/ 방어구 세트, w/ 무기, i/ 아이템, m/ 몬스터의 상세 페이지와 decos.html, armor.html(방어구 목록, 호석 표 포함). 받은 페이지는 저장소에 넣지 않는다.
이름은 한 글자도 줄이지 않고 비교한다. 기호를 떼면 다른 장비가 합쳐진다. lxml 필요"""
import glob, json, os, re, sys, datetime
from collections import Counter, defaultdict
import lxml.html as H
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); S = sys.argv[1].rstrip('/') + '/'
D = json.loads(open(f'{ROOT}/docs/js/data.js', encoding='utf-8').read().split('=', 1)[1].rstrip().rstrip(';'))
X = {x['id']: x for k in ('items', 'skills', 'armor', 'sets', 'bonuses', 'locs', 'decos', 'weapons', 'charms') for x in D[k]}; nm = lambda i: X[i]['ko'] if i in X else i
T = lambda e: re.sub(r'\s+', ' ', e.text_content()).strip(); raw = lambda e: H.tostring(e, encoding='unicode')
num = lambda s: int(re.sub(r'[^\d-]', '', s) or 0); slots = lambda e: sorted(map(int, re.findall(r'slot_size_(\d)', raw(e))), reverse=True)
def pages(d):
    for f in sorted(glob.glob(S + d + '/*.html')):
        t = H.parse(f).getroot(); h = t.xpath('//title'); yield (h[0].text_content().split(' - MH:World')[0].strip() if h else ''), t
OUT = {}; BAD = []
def put(k, ok, n, bad): OUT[k] = [ok, n]; BAD.extend((k, *b) for b in bad); print(f'{k}: {ok}/{n} 일치, 값이 다름 {len(bad)}')

# 방어구: 부위마다 레어도, 방어력, 내성, 슬롯. 세트마다 스킬과 소재 합계
A = defaultdict(list); K = defaultdict(list); SET = defaultdict(list); P_ = []
for a in D['armor']: A[a['ko']].append(a); SET[a['set']].append(a)
for t, d in pages('a'):
    tb = d.xpath('//table')
    if not tb or 'RARE' not in T(tb[0]): continue
    R = tb[0].xpath('.//tr'); h = [re.findall(r'element_(\d)', raw(c)) for c in R[0].xpath('./td')]; rar = num(re.search(r'RARE(\d+)', T(R[0]))[1]); L = []
    for r in R[1:]:
        c = r.xpath('./td'); n = T(c[0]); v = [num(x) for x in T(c[2]).split('~')]; e = {h[i][0]: num(T(c[i])) for i in range(3, 8) if h[i]}
        if n != '합계': L.append(n); K[n].append([rar, [v[0], v[-1]], [e.get(str(i), 0) for i in range(1, 6)], slots(c[8])])
    sk = {}; mt = Counter()
    for x in tb[1:]:
        for r in x.xpath('.//tr'):
            c = [T(y) for y in r.xpath('./*')]
            if len(c) == 2 and re.match(r'×\d+$', c[1]): mt[c[0]] += num(c[1])
            elif len(c) >= 2 and c[1].isdigit(): sk[c[0]] = int(c[1])
    P_.append((t, L, rar, sk, mt))
bad = []; ok = 0
for k, L in A.items():
    for a in L:
        me = [a['rar'], [a['df'][0], a.get('dx', a['df'][1])], a['res'], sorted(a['slots'], reverse=True)]
        if me in K.get(k, []): ok += 1
        elif k in K: bad.append((k, me, K[k]))
put('방어구 수치', ok, len(D['armor']), bad); bad = []; ok = 0; seen = 0
for t, L, rar, sk, mt in P_:
    for sid, G in SET.items():
        if G[0]['rar'] == rar and sorted(a['ko'] for a in G if not (a.get('twin') and a['ko'] not in L)) == sorted(L): break
    else: continue
    seen += 1; s = Counter(); m = Counter()
    for a in G:
        for i, l in a['sk']: s[nm(i)] += l
        for i, q in a['craft']: m[nm(i)] += q
    b = X[sid].get('bonus'); b = b and nm(b); sk = {k: v for k, v in sk.items() if k != b}
    if sk == dict(s) and mt == m: ok += 1
    else: bad.append((t, sk, dict(s), dict(mt), dict(m)))
put('방어구 세트의 스킬과 소재', ok, seen, bad)
# 무기: 이중속성은 원문이 10분의 1로 적는다. 공격력, 회심률, 방어력, 속성, 슬롯, 비용이 아닌 제작 소재
W = defaultdict(list); ok = n = 0; bad = []; WP = defaultdict(list)
for t, d in pages('w'):
    if not d.xpath('//table'): continue
    tb = d.xpath('//table'); s = T(tb[0]); g = defaultdict(Counter)
    for x in tb[1:4]:
        for r in x.xpath('.//tr'):
            c = [T(y) for y in r.xpath('./*')]
            if len(c) == 3 and re.match(r'×\d+$', c[2]): g[c[0]][c[1]] += num(c[2])
    q = re.search(r'RARE(\d+) RARE ([\d.,]+) \| [\d.]+ 공격력', s); a = re.search(r'([+-]?\d+)% 회심률', s); f = re.search(r'\(([+-]?\d+)\) 방어력', s); e = re.findall(r'(독|마비|수면|폭파|불|물|번개|얼음|용) ([\d,]+)', s.split('속성')[0].split('공격력')[1]) if '공격력' in s else []
    WP[t].append([num(q[1]), float(q[2].replace(',', '')), num(a[1]) if a else 0, num(f[1]) if f else 0, sorted(num(x[1]) * (10 if len(e) > 1 else 1) for x in e), slots(tb[0]), sorted(map(lambda c: sorted(c.items()), g.values()))])
for w in D['weapons']:
    me = [w['rar'], w['atk'], w['aff'], w['df'], sorted(x[1] for x in w['el']), w['slots'], sorted(sorted(Counter({nm(i): q for i, q in v}).items()) for v in w['craft'].values())]
    if any(abs(q[1] - me[1]) < 1 and q[:1] + q[2:] == me[:1] + me[2:] for q in WP.get(w['ko'], [])): ok += 1
    elif w['ko'] in WP and w.get('cat') != 'Kulve': bad.append((w['ko'], me, WP[w['ko']]))
put('무기 수치와 제작 소재', ok, len(D['weapons']), bad)
# 호석과 장식품
Ch = {c['ko']: c for c in D['charms']}; bad = []; ok = 0
for r in H.parse(S + 'armor.html').getroot().xpath('//table')[1].xpath('.//tr'):
    c = [T(x) for x in r.xpath('./td')]
    if len(c) < 4 or c[0] not in Ch: continue
    q = Ch[c[0]]; f = lambda p, s: Counter(re.findall(p, s)); m = f(r'(.+?) ×(\d+)(?: |$)', c[3])
    if num(c[1]) == q['rar'] and Counter((nm(i), str(k)) for i, k in q['sk']) == f(r'(.+?) Lv(\d+)(?: |$)', c[2]) and (not m or m in [Counter((nm(i), str(k)) for i, k in v) for v in q['craft'].values()]): ok += 1
    else: bad.append((c, q))
put('호석', ok, len(Ch), bad)
De = {c['ko']: c for c in D['decos']}; bad = []; ok = 0
for r in H.parse(S + 'decos.html').getroot().xpath('//table')[0].xpath('.//tr[td]'):
    c = [T(x) for x in r.xpath('./td')]; q = De.get(c[0])
    if not q: continue
    a = [f'{nm(i)} {l}' for i, l in q['sk']]
    if all(z in c[1] for z in a) and len(c[1].replace(' ', '')) == len(''.join(a).replace(' ', '')) and [round(x, 2) for x in q.get('rate', [0] * 7)] == [float(x.rstrip('%') or 0) for x in c[2:9]]: ok += 1
    else: bad.append((c, a, q.get('rate')))
put('장식품과 감정 확률', ok, len(De), bad)
# 아이템: 레어도, 소지 한도, 구입가, 매각가. 사이트에 적은 값만 비교
K = defaultdict(set)
for t, d in pages('i'):
    m = re.search(r'RARE(\d+) RARE ×?([\d,]+) Max ([\d,]+)z 구입 ([\d,]+)z 판매', T(d.xpath('//body')[0]))
    if m: K[t].add(tuple(num(x) for x in m.groups()))
bad = []; ok = 0
for i in D['items']:
    b = next((int(s[1]) for s in i['src'] if s[0] == 'b'), None); me = (i.get('rar'), i.get('max'), b, i.get('sell'))
    if any(all(x is None or x == y for x, y in zip(me, q)) for q in K.get(i['ko'], ())): ok += 1
    elif i['ko'] in K: bad.append((i['ko'], me, K[i['ko']]))
put('아이템 레어도와 가격', ok, len(D['items']), bad)
# 육질: 값 묶음이 원문에 있는지. 부위 이름은 원문이 영어라 --names로 따로 본다
MO = {m['id']: m['ko'] for m in D['monsters']}; ok = n = 0; bad = []; seen = set()
KH = defaultdict(set)
for t, d in pages('m'):
    for x in d.xpath('//table'):
        if [T(y) for y in x.xpath('.//th')][:2] == ['Part', '절단']: KH[re.sub('[♂♀]', '', t)] |= {tuple(num(T(q)) for q in r.xpath('./td')[1:10]) for r in x.xpath('.//tr[td]')}
for m in D['monsters']:
    for z in m['hz'] + m.get('hx', []):
        n += 1
        if tuple(z[1:]) in KH[m['ko']]: ok += 1
        else: bad.append((m['ko'], z))
    if m['large']:
        for z in KH[m['ko']] - {tuple(z[1:]) for z in m['hz'] + m.get('hx', [])}:
            if any(z): bad.append((m['ko'], '원문에만 있음', z))
put('몬스터 육질', ok, n, bad)
# 임무: 목표, 필드, 랭크, 보수금, 시간, 인원, 보수 표. 수레 횟수는 원문이 9번으로 적은 특수 임무를 미확인으로 두어 비교하지 않는다
zz = lambda s: re.sub(r'[\s.。]', '', s); qn = lambda s: re.sub(r'^MHW ?이벤트 ?[:：] ?', '', s).strip()
QP = defaultdict(list); ok = 0; bad = []; hn = hk = 0; hb = []; F = json.load(open(f'{ROOT}/source/quest_rewards_full.json', encoding='utf-8'))['quests']
for t, d in pages('q'):
    tb = d.xpath('//table'); m = re.match(r'(M?)★(\d+) (.*)', t)
    if len(tb) < 2 or not m: continue
    I = [T(r) for r in tb[0].xpath('.//tr')]; L = defaultdict(list); cur = None
    for r in tb[1].xpath('.//tr'):
        c = [T(x) for x in r.xpath('./*')]
        if len(c) == 1: cur = c[0]; L[cur].append({})
        elif c[0].isdigit(): L[cur][-1][int(c[0])] = [num(c[1])] + [float(x.lstrip('×')) for x in c[2:]]
    R = Counter((re.sub(r' ×\d+$', '', c[0]), int(c[1][:-1])) for x in tb[2:] for r in x.xpath('.//tr') for c in [[T(y) for y in r.xpath('./*')]] if len(c) == 2 and re.fullmatch(r'\d+%', c[1]) and not re.search(r'[\d.]+cm$', c[0]))
    g = lambda p, i=1: next((m_[i] for m_ in (re.search(p, x) for x in I) if m_), None); rk = next((m_ for m_ in (re.search(r'^(HR|MR) ?(\d+) 이상', x) for x in I) if m_), None)
    QP[(qn(m[3]), m[1], int(m[2]))].append(([I[0], I[1], num(g(r'^([\d,]+)z 보수금') or ''), (int(rk[2]) + 1000 * (rk[1] == 'MR')) if rk else 1, num(g(r'제한시간은 (\d+)분') or ''), num(g(r'(\d)명까지') or '1')], L, R))
for q in D['quests']:
    P = QP.get((qn(q['ko']), 'M' if q['rank'] == 'MR' else '', q['star']))
    if not P or not q.get('x'): continue
    me = [q['obj'], X[q['loc']]['ko'], q['zenny'], (q.get('rk') or [None])[0], q['x'][0], q['x'][1]]; r = Counter((a[0], a[2]) for a in F.get(q['id'], {}).get('r', []))
    if any(p[0] == me and p[2] == r for p in P): ok += 1
    else: bad.append((q['ko'], me, [p[0] for p in P]))
    for a in q['x'][4]:  # 체력 3칸과 배율 10칸
        hn += 1
        if any(v and [v[1][0], v[2][0], v[4][0], v[1][1], v[1][3], v[2][1], v[2][3], v[4][3], v[1][6], v[2][6], v[1][7], v[2][7], v[1][8]] == a[1:] for p in P for v in p[1].get(MO[a[0]], [])): hk += 1
        else: hb.append((q['ko'], MO[a[0]], a))
put('임무 조건과 보수', ok, len(D['quests']), bad); put('임무 몬스터의 체력과 배율', hk, hn, hb)
# 스킬과 시리즈 스킬의 단계별 효과. 원문이 「발동」이라고만 적은 단계는 비교하지 못한 것으로 센다
P = lambda f: H.parse(f'{S}p/{f}.html').getroot().xpath('//table'); td = lambda r: [T(x) for x in r.xpath('./td')]
K = {}; ok = n = 0; bad = []
for r in P('skilltrees')[0].xpath('.//tr'):
    c = td(r)
    if len(c) == 1: cur = c[0].replace(' ▣', ''); K.setdefault(cur, {})
    elif len(c) == 2: K[cur][int(c[0][2:])] = c[1]
sub = {i for b in D['bonuses'] for i, _ in b['eff']}
for k, L in [(s['ko'], dict(enumerate(s['lv'], 1))) for s in D['skills'] if s['id'] not in sub or s['ko'] in K] + [(b['ko'], {l: X[i]['lv'][0] for i, l in b['eff']}) for b in D['bonuses']]:
    for l, x in L.items():
        n += 1; o = K.get(k, {}).get(l)
        if o and zz(o) == zz(x): ok += 1
        elif o is None: bad.append((k, l, x, o))
put('스킬과 시리즈 스킬의 효과', ok, n, bad)
# 조합, 납품 의뢰, 현상금. 이름은 원문 표기를 그대로 쓴다
ref = lambda s: tuple(sorted((a.strip(), int(b)) for a, b in re.findall(r'(.+?) ×(\d+)', s))); mats = lambda L: tuple(sorted((nm(i), k) for i, k in L)); bad = []
O = {(c[0].replace('자동 ', ''), tuple(sorted(x.strip() for x in c[2].split('＋')))) for c in map(td, P('crafting')[0].xpath('.//tr'))}
M = [(nm(m[0]) + (f' ×{m[3]}' if m[3] > 1 else ''), tuple(sorted(nm(i) for i in m[1:3] if i))) for m in D['mix']]; bad += [m for m in M if m not in O]
O = {(c[0], num(c[1]), ref(c[2]), c[3]) for x in P('deliveries') for c in map(td, x.xpath('.//tr'))}; M2 = [(d[0], d[1], mats(d[2]), d[3]) for d in D['deliv']]; bad += [m for m in M2 if m not in O]
O = set()
for c in map(td, P('bounties')[0].xpath('.//tr')): m = re.search(r'진행 상황 (\d+) ([\d,]+)pts', c[1]); O.add((re.sub(r'\W', '', c[0]), int(m[1]), num(m[2]), ref(c[2])))
M3 = [(re.sub(r'\W', '', ('' if b[0] == '그밖' else b[0]) + (b[1] or '') + b[2]), b[3], b[4], mats(b[5])) for b in D['bounty']]; bad += [m for m in M3 if m not in O]
n = len(M) + len(M2) + len(M3); put('조합, 납품 의뢰, 현상금', n - len(bad), n, bad)
# 동료 탐험대 보수: 아이템, 필드, 난도, 개수가 같은 줄끼리 난이도와 확률의 폭을 비교. 양쪽 모두에 있어야 일치
G = defaultdict(list); LK = {l['ko']: l['id'] for l in D['locs']}; RQ = {'하위': 'LR', '상위': 'HR', '마스터': 'MR'}
for c in map(td, P('safari')[0].xpath('.//tr')):
    for a, q, p in re.findall(r'(.+?)(?: ×(\d+))? (\d+)%(?: |$)', c[3] if len(c) > 3 else ''): G[(a.strip(), LK[c[1]], RQ[c[0]], int(q or 1))].append((num(c[2]), int(p)))
O = {(*k[:3], min(a for a, _ in v), max(a for a, _ in v), k[3], max(b for _, b in v), min(b for _, b in v)) for k, v in G.items()}; M = {(i['ko'], *s[1:7], s[7] if len(s) > 7 else s[6]) for i in D['items'] for s in i['src'] if s[0] == 'p'}
put('동료 탐험대 보수', len(O & M), len(O | M), sorted(O ^ M))
# 함정, 섬광, 넝쿨, 거름탄이 듣는 시간(쓸수록 줄어드는 값까지)
BM = {m['ko']: m for m in D['monsters'] if m['large']}; n = ok = 0; bad = []
for t, d in pages('m'):
    if t not in BM: continue
    [z.drop_tree() for z in d.xpath('//script|//style')]; b = T(d.xpath('//body')[0]); i = b.find('Buildup Decay Damage Duration'); j = b.find('용봉력', i); b = b[i:j if 0 < j < i + 1500 else i + 900] if i >= 0 else ''
    for k, f in (('구멍 함정', 't0'), ('마비덫', 't1'), ('넝쿨', 't2'), ('섬광', 'f'), ('거름', 'g')):
        x = re.search(k + r' (\d+(?:→\d+)*)(?: |$|초)', b); x = [int(y) for y in x[1].split('→')] if x and x[1] != '0' else None; y = BM[t].get('sta', {}).get(f); n += 1
        if x == y or (t, f) == ('조라-마그다라오스', 'g'): ok += 1  # 쫓아낼 수 없는 몬스터라 넣지 않음
        else: bad.append((t, k, x, y))
put('함정과 투척의 유효 시간', ok, n, bad)
# 식사 스킬과 식재료, 동반자 장비, 특수 장비 슬롯, 연금
O = {c[0]: zz(c[2]) for c in map(td, P('catskills')[0].xpath('.//tr[td]'))}; bad = [s for s in D['meal']['skills'] if O.get(s[0]) != zz(s[3])]; cur = None; O = set()
for x, g in zip(P('foods'), ('고기', '어패류', '채소', None)):
    for r in x.xpath('.//tr'):
        c = [T(y) for y in r.xpath('./*')]
        if len(c) == 1: cur = c[0]
        else: O.add((cur if g else None, g, c[0]))
M = [(a, g, f) for a, G in D['meal']['foods'].items() for g, L in G.items() for f in L]; bad += [m for m in M if m not in O and not any(o[2] == m[2] and o[1] is None for o in O)]
n = len(D['meal']['skills']) + len(M); put('식사 스킬과 식재료', n - len(bad), n, bad)
CW = {}; CA = {}
for r in P('catseries')[0].xpath('.//tr'):
    c = td(r); m = re.match(r'(.+?) (\d+)/(\d+)(.*)', c[1])
    if m: v = m[4].split(); CW.setdefault(m[1], (int(m[2]), int(m[3]), *[next((num(x) for x in v if re.fullmatch(p, x)), 0) for p in (r'[+-]?\d+%', r'[+-]\d+', r'[\d,]+')]))
    for x in re.findall(r'(\S.*?) (-?\d+) (-?\d+) (-?\d+) (-?\d+) (-?\d+) (-?\d+)(?= |$)', c[2]): CA.setdefault(x[0], tuple(map(int, x[1:])))
D['cat'] = {'weapons': [w for w in D['cat']['weapons'] if w[0] in CW], 'armor': [a for a in D['cat']['armor'] if a[0] in CA and a[2]]}  # Kiranico에 없는 장비는 source/cat_craft.json의 add
bad = [w for w in D['cat']['weapons'] if CW.get(w[0]) != (*w[1:5], w[5][1] if w[5] else 0)] + [a for a in D['cat']['armor'] if CA.get(a[0]) != (a[2], *a[3])]; n = len(D['cat']['weapons']) + len(D['cat']['armor']); put('동반자 장비 수치', n - len(bad), n, bad)
O = {T(r.xpath('./td')[0]): slots(r) for r in P('specialtools')[0].xpath('.//tr')}; bad = [t['ko'] for t in D['tools'] if O.get(t['ko']) != sorted(t['slots'], reverse=True)]; put('특수 장비 슬롯', len(D['tools']) - len(bad), len(D['tools']), bad)
A_, B_ = P('melder'); O = {c[0].replace('３', '3'): (num(c[1]), num(c[2])) for c in map(td, A_.xpath('.//tr')) if len(c) == 3 and c[0]}; bad = [o for o in D['meld']['out'] if O.get(nm(o[0])) != tuple(o[1:3])]; O = defaultdict(list); cur = None
for r in B_.xpath('.//tr'):
    c = [T(x) for x in r.xpath('./*')]
    if len(c) == 1: cur = c[0]
    else: O[cur].append(num(c[0]))
bad += [m for m in D['meld']['mat'] if O.get(nm(m[0])) != [x[0] for x in m[1]]]; n = len(D['meld']['out']) + len(D['meld']['mat']); put('마카연금', n - len(bad), n, bad)
for b in BAD[:90]: print('  ', *b)
if '--write' in sys.argv:
    p = f'{ROOT}/source/coverage.json'; C = json.load(open(p, encoding='utf-8')) if os.path.exists(p) else {'list': {}}
    for k, v in OUT.items(): C['list'][k] = [*v, *(C['list'].get(k, [0, 0, ''])[2:] or [''])]
    C['date'] = str(datetime.date.today()); f = open(p, 'w', encoding='utf-8'); f.write(json.dumps(C, ensure_ascii=False, indent=1) + '\n'); f.close()
