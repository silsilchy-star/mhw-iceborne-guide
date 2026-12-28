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
X = {x['id']: x for k in ('items', 'skills', 'armor', 'sets', 'bonuses') for x in D[k]}; nm = lambda i: X[i]['ko']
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
Mo = {m['ko']: m for m in D['monsters']}; ok = n = 0; bad = []; seen = set()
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
for b in BAD[:60]: print('  ', *b)
if '--write' in sys.argv:
    p = f'{ROOT}/source/coverage.json'; C = json.load(open(p, encoding='utf-8')) if os.path.exists(p) else {'list': {}}
    for k, v in OUT.items(): C['list'][k] = [*v, *(C['list'].get(k, [0, 0, ''])[2:] or [''])]
    C['date'] = str(datetime.date.today()); f = open(p, 'w', encoding='utf-8'); f.write(json.dumps(C, ensure_ascii=False, indent=1) + '\n'); f.close()
