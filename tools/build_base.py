"""source/ + progress.py → build/base.json (해금 순서·입수 경로 계산)"""
import csv, json, os, re, collections, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from progress import *
from terms import COND, PART, LOC_KO
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
R = lambda p: list(csv.DictReader(open(f'{ROOT}/source/{p}.csv', encoding='utf-8')))
I = lambda v: int(v) if v not in ('', None) else 0
norm = lambda s: re.sub(r'\s+', ' ', s).strip()
ko = lambda p: {norm(x['name_en']): x['name_ko'] for x in R(p)}
kI, kM, kA, kC, kD, kS, kSet, kBon, kL = [ko('ko_' + x) for x in ('item','monster','armor','charm','decoration','skill','armorset','armorset_bonus','location')]
kW = {(norm(x['name_en']), x['weapon_type']): x['name_ko'] for x in R('ko_weapon')}
issues = collections.defaultdict(list)
# 원자료에 빠진 한국어명을 공개 한국어 목록에서 보완 (source/ko_extra.json)
XK = json.load(open(f'{ROOT}/source/ko_extra.json', encoding='utf-8'))
for kind, d in (('charm', kC), ('item', kI), ('monster', kM), ('armor', kA), ('deco', kD), ('skill', kS), ('armorset', kSet), ('bonus', kBon)):
    for en, v in XK.get(kind, {}).items(): d[norm(en)] = d.get(norm(en)) or v
# 호석은 같은 계열의 낮은 단계 이름에서 단계 번호만 바꿔 보완
def charm_name(en):
    m = re.match(r'(.+) (V|IV|III|II)$', en)
    for low in ('IV', 'III', 'II', 'I') if m else ():
        z = re.match(r'(.*?)(IV|III|II|I|Ⅳ|Ⅲ|Ⅱ|Ⅰ)$', kC.get(f'{m[1]} {low}') or '')
        if z: return z[1] + ({'V':'Ⅴ','IV':'Ⅳ','III':'Ⅲ','II':'Ⅱ'}[m[2]] if z[2] in 'ⅣⅢⅡⅠ' else m[2])
def name(d, en, kind):
    v = d.get(norm(en) if isinstance(en, str) else en, '')
    if not v: v = charm_name(norm(en)) if kind == 'charm' else XK['weapon'].get(en[0]) if kind == 'weapon' else None
    if not v: issues['ko:' + kind].append(en if isinstance(en, str) else en[0])
    return v or None
mons = {x['name_en']: 'm' + x['id'] for x in R('monster_base')}
large = {x['name_en'] for x in R('monster_base') if x['size'] == 'large'}
loc = {}
for i, x in enumerate(R('ko_location')): loc[x['name_en']] = dict(id=f'l{i+1}', en=x['name_en'], ko=x['name_ko'] or XK['location'].get(x['name_en']) or LOC_KO.get(x['name_en']), **({} if x['name_ko'] or x['name_en'] in XK['location'] else {'nk': 1}))
# ── 퀘스트
qm = collections.defaultdict(list)
for x in R('quest_monsters'): qm[x['base_id']].append(x)
kq = {x['id']: x for x in R('ko_quest')}
for x in kq.values(): x['name_ko'] = x['name_ko'] or XK['quest'].get(x['name_en'], '')
Q = {}; mord = {}
LATE = {261: ('W02', 23), 262: ('W02', 23), 263: ('W02', 23), 363: ('W02', 24), 364: ('W02', 24), 452: ('W03', 34), 641: ('W05', 51), 971: ('W08', 82), 50991: ('W08', 85), 1155: ('I02', 112)}
DROP = {'50891','995x'}
RANKS = json.load(open(f'{ROOT}/source/ranks.json', encoding='utf-8'))['quests']
for x in R('quest_base'):
    i = int(x['id']); cat, st, rk = x['category'], XK['quest_star'].get(x['id'], I(x['stars'])), x['rank']
    if cat in ('arena',): seg, o = None, None
    elif i in ASSIGNED and cat == 'assigned': seg, o = ASSIGNED[i][:2]
    elif i in SPECIAL: seg, o = SPECIAL[i]
    else: seg, o = OPT.get((rk, st), (None, None))
    # HR 16 이상 퀘스트는 제노-지바 토벌 뒤에 열린다
    if rk == 'HR' and seg in ('W05', 'W06', 'W07') and (RANKS.get('q' + x['id']) or [0, 0])[1] >= 16: seg, o = 'W08', max(o, 79)
    c = {'assigned':'story','optional':'free','special':'special','event':'event','challenge':'challenge','arena':'arena'}[cat]
    k = kq[x['id']]
    goals = [dict(m=mons[m['monster_en']], n=I(m['quantity'])) for m in qm[x['id']] if m['is_objective'] == 'TRUE' and m['monster_en'] in mons]
    others = [mons[m['monster_en']] for m in qm[x['id']] if m['is_objective'] != 'TRUE' and m['monster_en'] in mons]
    # 자유 퀘스트는 별 등급보다 늦게 처음 만나는 몬스터가 있으면 그 시점으로 미룬다
    if cat == 'optional' and o:
        late = max([MON_ORD.get((m['monster_en'], rk), 0) for m in qm[x['id']] if m['is_objective'] == 'TRUE' and m['monster_en'] not in ('Velkhana', 'Zorah Magdaros')] + [0])
        if late > o: o = late; seg = 'I07' if 160 <= o < 170 else 'W08' if 79 <= o < 100 else seg
    q = dict(id='q' + x['id'], ko=k['name_ko'] or None, en=k['name_en'], cat=c, rank=rk, star=st, type=x['quest_type'], loc=loc[x['location_en']]['id'],
             obj=k['objective_ko'] or XK['objective'].get(x['id']), objEn=k['objective_en'], goals=goals, others=others, seg=seg, ord=o, zenny=I(x['zenny']))
    if k['note']: q['fixed'] = 1
    if not k['name_ko']: issues['ko:quest'].append(k['name_en'])
    if i in LATE: q['seg'], q['ord'] = LATE[i]; o = q['ord']  # 먼저 완료할 임무보다 앞에 놓이지 않게 (free_gates.json)
    if i in ASSIGNED and c == 'story': q['pre'] = ['q%d' % p for p in ASSIGNED[i][2]]
    Q[q['id']] = q
    if c in ('story', 'free') and o:
        for m in qm[x['id']]:
            if m['is_objective'] == 'TRUE':
                key = (m['monster_en'], rk); mord[key] = min(mord.get(key, 999), o)
mord.update(MON_ORD)
for m, (a, b, c) in SMALL.items(): mord[(m,'LR')] = min(mord.get((m,'LR'),999),a); mord[(m,'HR')] = b; mord[(m,'MR')] = c
for m in mons:
    if m not in large and m not in SMALL: mord.setdefault((m,'LR'),10); mord.setdefault((m,'HR'),50); mord.setdefault((m,'MR'),102)
# ── 소재 입수처
src = collections.defaultdict(list); iord = {}
def add(it, o, s):
    src[it].append(s); 
    if o is not None: iord[it] = min(iord.get(it, 999), o)
miss = set()
for x in R('monster_rewards'):
    o = mord.get((x['base_name_en'], x['rank'])); c = x['condition_en']
    if o is None: miss.add((x['base_name_en'], x['rank']))
    if c not in COND: issues['cond'].append(c)
    oo = max(o or 0, 150) if c.startswith('Guiding Lands') else o
    if x['base_name_en'] in ("Kulve Taroth",) and x['rank'] == 'HR': oo = 82
    add(x['item_en'], oo, ['m', mons[x['base_name_en']], x['rank'], COND.get(c, c).replace('특별조사', '긴급 임무') if x['base_name_en'].startswith('Safi') else COND.get(c, c), I(x['stack']), I(x['percentage'])])
lg = collections.defaultdict(lambda: [set(), 0])
for x in R('location_items'):
    g = lg[(x['item'], x['base_name_en'], x['rank'])]; g[0].add(int(x['area'])); g[1] = max(g[1], I(x['percentage']))
for (it, l, rk), (areas, p) in lg.items():
    o = max(LOC[l], {'': 0, 'LR': 0, 'HR': 50, 'MR': 100}[rk]); add(it, o, ['l', loc[l]['id'], rk, sorted(areas), p])
qg = {}
for x in R('quest_rewards'):
    k = (x['item_en'], x['base_id'], I(x['stack'])); qg[k] = max(qg.get(k, 0), I(x['percentage']))
for (it, q, n), p in qg.items():
    q = Q['q' + q]; add(it, q['ord'] + 1 if q['ord'] and q['cat'] in ('story','free','special') else None, ['q', q['id'], n, p])
for x in R('item_base'):
    if I(x['buy_price']): add(x['name_en'], 10, ['b', I(x['buy_price'])])
# 채집점별 확률: [아이템, 필드, 랭크, 채집점, 평소 확률, 증식 중 확률]. 원자료에 없는 조합은 새로 넣는다
XT = json.load(open(f'{ROOT}/source/extra_tables.json', encoding='utf-8')); EN = {v: k for k, v in kI.items()}; LE = {v['id']: k for k, v in loc.items()}
for n, l, rk, node, p, up in XT['gather']:
    it = EN[n]; t = next((s for s in src[it] if s[0] == 'l' and s[1] == l and s[2] == rk), None); k = LE[l]
    if not t: t = ['l', l, rk, [], max(p, up)]; add(it, max(LOC.get(k, 150), {'LR': 0, 'HR': 50, 'MR': 100}[rk]), t)
    t[5:] = [node, p, up]
combo = R('item_combination_list')
for _ in range(3):
    for x in combo:
        parts = [p for p in (x['first'], x['second']) if p]
        if all(p in iord for p in parts): iord[x['result']] = min(iord.get(x['result'], 999), max(iord[p] for p in parts))
for x in combo: src[x['result']].append(['c', x['first'], x['second'], I(x['quantity'])])
for it, (o, note) in MANUAL.items():
    if not src[it]: add(it, o, ['t', note])
if miss: issues['mon-ord'] = sorted(miss)
# 번호는 source/item_ids.json에 적힌 것을 그대로 쓰고, 새 소재만 뒤 번호를 받는다. 덧입기 전용 소재(i1001부터)는 그 번호를 쓴다
IDS = json.load(open(f'{ROOT}/source/item_ids.json', encoding='utf-8'))
ADDED = {v['en']: f'i{n}' for n, v in enumerate(json.load(open(f'{ROOT}/source/item_sources.json', encoding='utf-8'))['add'], 1001) if v.get('en')}
items = {}; last = 2000
def item(en):
    global last
    if en not in items:
        items[en] = IDS.get(en) or ADDED.get(en)
        if not items[en]: last += 1; items[en] = f'i{last}'
    return items[en]
def craft(x):
    return [[item(x[f'item{i}_name']), I(x[f'item{i}_qty'])] for i in range(1, 5) if x.get(f'item{i}_name')]
def cord(x):
    v = [iord.get(x[f'item{i}_name'], None) for i in range(1, 5) if x.get(f'item{i}_name')]
    return None if (not v or None in v) else max(v)
# ── 스킬
skills = {}
sl = collections.defaultdict(dict)
for x in R('skill_levels'): sl[x['name_en']][int(x['level'])] = x['ko'] or x['en']
for i, x in enumerate(R('skill_base')):
    n = x['name_en']; skills[n] = dict(id=f's{i+1}', en=n, ko=name(kS, n, 'skill'), lv=[sl[n][l] for l in sorted(sl[n])], secret=I(x['secret']), max=len(sl[n]) - I(x['secret']))
    if x['unlocks']: skills[n]['unlocks'] = x['unlocks']
for s in skills.values():
    if 'unlocks' in s: s['unlocks'] = skills[s['unlocks']]['id']
S = lambda n: skills[n]['id']
def sk(x, a='skill'):
    return [[S(x[f'{a}{i}_name']), I(x[f'{a}{i}_level'])] for i in (1, 2) if x.get(f'{a}{i}_name')]
bon = {}
for i, x in enumerate(R('armorset_bonus_base')):
    bon[x['name_en']] = dict(id=f'b{i+1}', en=x['name_en'], ko=name(kBon, x['name_en'], 'bonus'), eff=[[S(x[f'skill{j}_name']), I(x[f'skill{j}_required'])] for j in (1, 2) if x[f'skill{j}_name']])
# ── 방어구
ask = {norm(x['base_name_en']): x for x in R('armor_skills_ext')}; acr = {norm(x['base_name_en']): x for x in R('armor_craft_ext')}
sets = []; p2s = {}
for i, x in enumerate(R('armorset_base')):
    s = dict(id=f'set{i+1}', en=x['name_en'], ko=name(kSet, x['name_en'], 'armorset'), rank=x['rank'], mon=mons.get(x['monster']), bonus=bon[x['bonus']]['id'] if x['bonus'] else None); sets.append(s)
    for p in ('head','chest','arms','waist','legs'):
        if x[p]: p2s[norm(x[p])] = s
armor = []
for x in R('armor_base'):
    n = norm(x['name_en']); c = acr.get(n, {}); s = p2s.get(n)
    a = dict(id='a' + x['id'], en=n, ko=name(kA, n, 'armor'), part=x['type'], rar=I(x['rarity']), set=s['id'] if s else None, rank=s['rank'] if s else None, bonus=s['bonus'] if s else None,
             slots=[v for v in (I(x['slot_1']), I(x['slot_2']), I(x['slot_3'])) if v], sk=sk(ask.get(n, {})), df=[I(x['defense_base']), I(x['defense_max'])],
             res=[I(x['defense_' + e]) for e in ('fire','water','thunder','ice','dragon')], craft=craft(c), ord=cord(c))
    if x['gender'] != 'both': a['gender'] = x['gender']
    armor.append(a)
for a in armor:  # 역전왕 맘-타로트 이벤트에서만 만드는 γ는 다른 γ 방어구처럼 시점을 정하지 않는다
    if a['ko'].startswith('맘가이라') and a['ko'].endswith('γ'): a['ord'] = None
# 소재 없이 받는 방어구(source/armor_start.json). free가 붙은 부위는 계산기가 「빠른 진행」에만 쓴다
nid = max(int(a['id'][1:]) for a in armor)
for x in json.load(open(f'{ROOT}/source/armor_start.json'))['sets']:
    s = dict(id=f'set{len(sets) + 1}', en=x['en'], ko=x['ko'], rank=x['rank'], mon=None, bonus=None, free=1, get=x['get']); sets.append(s)
    for p, (en, ko, sl_, sk_) in x['parts'].items():
        nid += 1; armor.append(dict(id=f'a{nid}', en=en, ko=ko, part=p, rar=x['rar'], set=s['id'], rank=x['rank'], bonus=None, slots=sl_, sk=[[S(k), v] for k, v in sk_.items()], df=x['df'][:2], res=x['res'], craft=[], ord=10, rk=[1, 0], free=1))
# ── 호석
ccr = collections.defaultdict(list)
for x in R('charm_craft'): ccr[x['base_name_en']].append(x)
charm = []; co = {}
cid = {x['name_en']: 'c' + x['id'] for x in R('charm_base')}
for x in R('charm_base'):
    cr = ccr.get(x['name_en'], []); rec = {t['type'].lower(): craft(t) for t in cr}
    os_ = [cord(t) for t in cr if t['type'] == 'Create']; up = [cord(t) for t in cr if t['type'] == 'Upgrade']
    o = min([v for v in os_ if v is not None], default=None)
    if o is None and up and up[0] is not None and co.get(x['previous_en']) is not None: o = max(up[0], co[x['previous_en']])
    co[x['name_en']] = o
    charm.append(dict(id=cid[x['name_en']], en=x['name_en'], ko=name(kC, x['name_en'], 'charm'), prev=cid.get(x['previous_en']), rar=I(x['rarity']), sk=sk(x), craft=rec, ord=o))
# ── 무기
wcr = collections.defaultdict(list)
for x in R('weapon_craft'): wcr[(x['base_name_en'], x['weapon_type'])].append(x)
sh = collections.defaultdict(dict)
for x in R('weapon_sharpness'): sh[(x['base_name_en'], x['weapon_type'])] = dict(v=[I(x[c]) for c in ('red','orange','yellow','green','blue','white','purple')], mx=x['maxed'] == 'TRUE')
TY = {'long-sword':'ls','dual-blades':'db','switch-axe':'sa','charge-blade':'cb'}; ML = {'ls':3.3,'db':1.4,'sa':3.5,'cb':3.6}
wid = {(x['name_en'], x['weapon_type']): 'w' + x['id'] for x in R('weapon_base')}
weap = []; wo = {}
rows = R('weapon_base'); bykey = {(x['name_en'], x['weapon_type']): x for x in rows}
# 생산 목록에 나오는 조건: 임무 달성, 몬스터 사냥, 소재 입수 가운데 하나를 채우면 된다 (source/weapon_unlock.json)
UL = json.load(open(f'{ROOT}/source/weapon_unlock.json', encoding='utf-8')); koi = {}
for n in iord: koi.setdefault(kI.get(n) or n, n)
mfirst = {}
for q in Q.values():
    if q['ord'] and q['cat'] in ('story', 'free', 'special'):
        for g in q['goals']: mfirst[g['m']] = min(mfirst.get(g['m'], 999), q['ord'])
# 방어구와 호석의 발생 조건, 무기 표에 없는 스토리 완료 조건 e (source/gear_unlock.json)
GU = json.load(open(f'{ROOT}/source/gear_unlock.json', encoding='utf-8'))
for n in GU['weaponEnd']: UL[n][1].append(['e', 'q1602'])
UL.update({n: [None, c] for t in ('armor', 'charm') for n, c in GU[t].items()})
def gate(ko, o):
    if o is None or ko not in UL or not UL[ko][1]: return o
    return max(o, min((Q[v]['ord'] if k in 'qe' else mfirst.get(v, 0) if k == 'm' else iord.get(koi.get(v)) or 0) or 0 for k, v in UL[ko][1]))
def word(k, seen=()):
    if k in wo: return wo[k]
    if k in seen: return None
    cr = wcr.get(k, []); c = [cord(t) for t in cr if t['type'] == 'Create']; u = [cord(t) for t in cr if t['type'] == 'Upgrade']
    o = min([v for v in c if v is not None], default=None)
    pv = (bykey[k]['previous_en'], k[1])
    if u and u[0] is not None and pv in bykey:
        p = word(pv, seen + (k,))
        if p is not None: o = min(o if o is not None else 999, max(p, u[0]))
    o = gate(name(kW, (norm(k[0]), k[1]), 'weapon'), o); wo[k] = o; return o
for x in rows:
    k = (x['name_en'], x['weapon_type']); t = TY[k[1]]
    el = [[x[f'element{i}'].lower(), I(x[f'element{i}_attack'])] for i in (1, 2) if x[f'element{i}']]
    w = dict(id=wid[k], en=k[0], ko=name(kW, (norm(k[0]), k[1]), 'weapon'), type=t, prev=wid.get((x['previous_en'], k[1])), rar=I(x['rarity']), atk=I(x['attack']), raw=round(I(x['attack']) / ML[t]),
             aff=I(x['affinity']), df=I(x['defense']), el=el or XK['weapon_el'].get(name(kW, (norm(k[0]), k[1]), 'weapon') or '', []) if t == 'db' else el, hidden=x['element_hidden'] == 'TRUE', slots=[v for v in (I(x['slot_1']), I(x['slot_2']), I(x['slot_3'])) if v],
             sharp=sh[k].get('v'), sharpMax=sh[k].get('mx', False), craft={z['type'].lower(): craft(z) for z in wcr.get(k, [])}, ord=word(k))
    # 원자료는 두 무기의 첫 번째 병을 모두 power로 적은 곳이 있다. 차지액스의 첫 번째 병은 유탄병이다
    if x['phial']: w['phial'] = 'impact' if t == 'cb' and x['phial'] == 'power' else x['phial']
    if x['phial_power']: w['phialPow'] = I(x['phial_power'])
    if x['elderseal']: w['seal'] = x['elderseal']
    if x['skill']:
        if x['skill'] in bon: w['bonus'] = bon[x['skill']]['id']
        elif x['skill'] in skills: w['skset'] = S(x['skill'])
    if x['category']: w['cat'] = x['category']
    weap.append(w)
# ── 장식품
deco = [dict(id='d' + x['id'], en=x['name_en'], ko=name(kD, x['name_en'], 'deco'), slot=I(x['slot']), rar=I(x['rarity']), sk=sk(x)) for x in R('decoration_base')]
RATE = json.load(open(f'{ROOT}/source/deco_rates.json', encoding='utf-8'))['list']
for d in deco:
    if any(RATE.get(d['en'], [])): d['rate'] = RATE[d['en']]
# ── 몬스터
wk = collections.defaultdict(list)
for x in R('monster_weaknesses'): wk[x['name_en']].append(dict(form=x['form'], alt=x['alt_description'], el=[I(x[e]) if x[e] else None for e in ('fire','water','thunder','ice','dragon')], st=[I(x[e]) if x[e] else None for e in ('poison','sleep','paralysis','blast','stun')]))
hz = collections.defaultdict(list)
def part(p):
    m = re.match(r'^(.*?)(?: \((.*)\))?$', p); a, b = m.group(1), m.group(2)
    if a not in PART: issues['part'].append(a)
    if b and b not in PART: issues['part'].append(b)
    return PART.get(a, a) + (f' ({PART.get(b, b)})' if b else '')
for x in R('monster_hitzones'): hz[x['base_name_en']].append([part(x['hitzone_en'])] + [I(x[c]) for c in ('cut','impact','shot','fire','water','thunder','ice','dragon','ko')])
ail = {x['base_name_en']: [c for c in x if c not in ('base_name_en',) and x[c]] for x in R('monster_ailments')}
ailv = {x['base_name_en']: x for x in R('monster_ailments')}
# 출현 필드와 휴식처. [필드, 구역, 출처 수(1은 한 곳뿐, 0은 미확인)]
HAB = json.load(open(f'{ROOT}/source/habitat.json', encoding='utf-8'))['list']
hab = {n: [[loc[l]['id'], v['rest'], v['src']] for l, v in f.items()] for n, f in HAB.items()}
EXT = json.load(open(f'{ROOT}/source/monster_extra.json', encoding='utf-8'))
STA = json.load(open(f'{ROOT}/source/monster_status.json', encoding='utf-8'))['list']
M = []
for x in R('monster_base'):
    n = x['name_en']; mm = dict(id=mons[n], en=n, ko=name(kM, n, 'monster'), large=n in large, ords={r: mord.get((n, r)) for r in ('LR','HR','MR') if mord.get((n, r)) and any(s[0]=='m' and s[1]==mons[n] and s[2]==r for v in src.values() for s in v)} if n in large else {})
    if n in large: mm.update(weak=wk.get(n, []), hz=hz.get(n, []), ail={k: ailv[n][k] for k in ail.get(n, [])}, hab=hab.get(n, []), traps=[bool(x['pitfall_trap']), bool(x['shock_trap']), bool(x['vine_trap'])])
    if n in STA: mm['sta'] = STA[n]
    if n in EXT['hx']: mm['hx'] = [[part(z[0]), *z[1:]] for z in EXT['hx'][n]]
    if n in EXT['rage']: mm['rage'] = EXT['rage'][n]
    M.append(mm)
# ── 원자료에 빠진 장비 (source/extra_gear.json). 기존 id가 밀리지 않도록 가장 뒤에 붙인다
XG = json.load(open(f'{ROOT}/source/extra_gear.json', encoding='utf-8')); aid = max(int(a['id'][1:]) for a in armor); ben = {b_['en']: b_ for b_ in bon.values()}
base = {x['name_en']: x for x in R('item_base')}
for n in list(src):  # 몬스터 소재는 제작에 안 쓰여도 수록
    if any(s[0] == 'm' for s in src[n]): item(n)
for n in list(src):  # 퀘스트 보수도 제작에 안 쓰여도 수록
    if any(s[0] == 'q' for s in src[n]): item(n)
xord = lambda rows: (lambda v: None if not v or None in v else max(v))([iord.get(n) for n, _ in rows])
for x in XG['sets']:
    s = dict(id=f'set{len(sets) + 1}', en=x['en'], ko=x['ko'], rank=x['rank'], mon=None, bonus=ben[x['bonus']]['id'] if x['bonus'] else None, x=1); sets.append(s)
    for k in ('get', 'whole', 'ps4'):
        if x.get(k): s[k] = x[k]
    if x.get('mats'): s['mats'] = [[item(n), q] for n, q in x['mats']]
    tw = next((z for z in sets if z['en'] == x.get('twin')), None)
    if tw: s['twin'] = tw['id']; tw['twin'] = s['id']
    for p, v in x['parts'].items():
        aid += 1; o = next((a for a in armor if tw and a['set'] == tw['id'] and a['part'] == p), None)
        # 성별만 다른 방어구는 성능이 같으므로 계산에서는 한 번만 쓴다 (ord 없음)
        a = dict(id=f'a{aid}', en=v['en'], ko=v['ko'], part=p, rar=x['rar'], set=s['id'], rank=x['rank'], bonus=s['bonus'], slots=v['slots'], sk=[[S(n), l] for n, l in v['sk']], df=v['df'], res=v['res'],
                 craft=o['craft'] if o else [[item(n), q] for n, q in v.get('craft', [])], ord=None)
        if x.get('gender'): a['gender'] = x['gender']
        if o: a['twin'] = o['id']; o['twin'] = a['id']; assert (sorted(o['sk']), o['slots'], o['res'], o['df'][0]) == (sorted(a['sk']), a['slots'], a['res'], a['df'][0]), (o, a)
        armor.append(a)
WI = {(w['en'], w['type']): w for w in weap}
for n, x in enumerate(XG['weapons'], 30001):
    pv = WI.get((x['prev'], x['type'])); c = {k: [[item(i), q] for i, q in v] for k, v in x['craft'].items()}; o = xord(x['craft'].get('create') or x['craft']['upgrade'])
    if pv and o is not None: o = None if pv['ord'] is None else max(o, pv['ord'])
    w = dict(id=f'w{n}', en=x['en'], ko=x['ko'], type=x['type'], prev=pv['id'] if pv else None, rar=x['rar'], atk=x['atk'], raw=round(x['atk'] / ML[x['type']]), aff=x['aff'], df=x['df'], el=x['el'], hidden=False, slots=x['slots'], sharp=x['sharp'], sharpMax=x['maxed'], craft=c, ord=o)
    for k in ('phial', 'seal'):
        if x.get(k): w[k] = x[k]
    w['ord'] = gate(x['ko'], o); WI[x['en'], x['type']] = w; weap.append(w)
# ── 특수 장비 (복장, 연통). 입수와 강화 조건은 source/tools.json
TL = json.load(open(f'{ROOT}/source/tools.json', encoding='utf-8'))['list']; kTL = {x['name_en']: x['name_ko'] for x in R('ko_tool')}; tools = []
for x in R('tool_base'):
    n = x['name_en']; t = dict(id='t' + x['id'], en=n.rstrip('+'), ko=kTL[n].rstrip('+'), type=x['tool_type'], dur=I(x['duration']), re=I(x['recharge']), slots=[v for v in (I(x['slot_1']), I(x['slot_2']), I(x['slot_3'])) if v])
    if x['duration_upgraded']: t['durUp'] = I(x['duration_upgraded'])
    for k, v in TL[n].items():
        if v: t[k] = dict(pts=v['pts'], mats=[[item(i), q] for i, q in v['mats']]) if k in ('give', 'ugive') else v
    tools.append(t)
# 장비 제작에 쓰이지 않는 아이템도 모두 싣는다 (회복약, 탄, 병, 특산품 등)
for n in base:
    if kI.get(n): item(n)
CAT = {'ammo': '탄, 병', 'hidden': '탄, 병', 'item': '아이템', 'account': '정산 아이템', 'supply': '지급품', 'trade': '환금 아이템', 'appraisal': '감정 아이템'}
IT = []
for n, i in list(items.items()):
    ss = []
    for s in src[n]:
        if s[0] == 'c': s = ['c', kI.get(s[1]) or s[1], kI.get(s[2]) or s[2] if s[2] else '', s[3]]
        ss.append(s)
    b_ = base.get(n, {}); c_ = CAT.get(b_.get('subcategory')) or CAT.get(b_.get('category'))
    IT.append(dict(id=i, en=n, ko=name(kI, n, 'item'), rar=I(b_.get('rarity', '')), ord=iord.get(n), src=ss, **({'cat': c_} if c_ else {}), **{k: I(b_[v]) for k, v in (('max', 'carry_limit'), ('sell', 'sell_price'), ('pts', 'points')) if b_.get(v)}))
# 환경 생물: 포획용 그물이나 낚시로 잡는 생물. life = [종류, 희귀 여부, 잡는 요령, 필드별 구역]
# dx = {r 레어도, ib 아이스본 생물, t 시간대, w 날씨, d 자료마다 다른 항목, q 다른 조건, h 잡는 요령, x 자료 차이, s 근거, b 목록에 적는 짧은 조건, p 필드와 구역별 자리}. t와 w는 []이면 가리지 않고, 없거나 null이면 미확인
for e in json.load(open(f'{ROOT}/source/endemic.json', encoding='utf-8'))['list']:
    IT.append(dict(id=item(e['en']), en=e['en'], ko=e['ko'], rar=None, ord=None, src=[['t', '낚시로 잡기' if e['kind'] == '물고기' else '포획용 그물로 잡기']], cat='환경 생물', life=[e['kind'], e['rare'], e['tip'], e['hab']], dx={'r': e['rar'], 'ib': e['ib'], **e.get('cond', {})}))
mix = [[item(x['result']), item(x['first']), item(x['second']) if x['second'] else None, 3 if x['result'] == 'Screamer Pod' else I(x['quantity']), 0 if int(x['id']) < 29 or int(x['id']) in (99, 100, 101) else 1 if int(x['id']) < 50 or 50 < int(x['id']) < 55 else 2] for x in combo]
out = dict(mix=mix, monsters=M, quests=list(Q.values()), items=IT, skills=list(skills.values()), bonuses=list(bon.values()), sets=sets, armor=armor, charms=charm, weapons=weap, decos=deco, tools=tools, locs=list(loc.values()))
# 커스텀 강화까지 마친 최대 방어력
AX = {x['name_en']: I(x['defense_augment_max']) for x in R('armor_base') if x['defense_augment_max']}; AX.update(json.load(open(f'{ROOT}/source/armor_max.json', encoding='utf-8'))['max'])
for a in out['armor']:
    v = AX.get(a['en'])
    if v and v > a['df'][1]: a['dx'] = v
import ranks
for x in armor + charm: x['ord'] = gate(x['ko'], x['ord'])
ranks.apply(out, f'{ROOT}/source/ranks.json', json.load(open(f'{ROOT}/source/event_status.json')), UL)
# 행사 퀘스트의 랭크는 위에서 정해지므로 HR 16 이상을 여기서 한 번 더 뒤로 보낸다
for q in out['quests']:
    if q['rank'] == 'HR' and q['seg'] in ('W05', 'W06', 'W07') and q.get('rk') and q['rk'][0] >= 16: q['seg'], q['ord'] = 'W08', max(q['ord'], 79)
os.makedirs(f'{ROOT}/build', exist_ok=True)
json.dump(out, open(f'{ROOT}/build/base.json', 'w'), ensure_ascii=False, separators=(',', ':'))
json.dump({k: sorted(set(map(str, v))) for k, v in issues.items()}, open(f'{ROOT}/build/issues.json', 'w'), ensure_ascii=False, indent=1)
print({k: len(v) for k, v in out.items()}, {k: (len(set(map(str, v)))) for k, v in issues.items()})
for k in ('cond','part','mon-ord'): print(k, sorted(set(map(str, issues.get(k, [])))))
print('no-ord armor', [a['en'] for a in armor if a['craft'] and a['ord'] is None and a['rank']][:80])
print('no-ord weapon', [a['en'] for a in weap if a['craft'] and a['ord'] is None][:60])
