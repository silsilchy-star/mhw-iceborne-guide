#!/usr/bin/env python3
"""원자료의 모든 줄이 사이트 자료(docs/js/data.js)까지 도착했는지 센다.
빌드가 줄을 버리거나 합치면 여기서 드러난다. 일부러 바꾼 값은 source/audit_known.json에 이유와 함께 적는다.
사용: python3 tools/audit_source.py [--all] [다른 data.js]   남은 차이가 있으면 1로 끝난다"""
import csv, json, os, re, sys
from collections import Counter, defaultdict
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = next((a for a in sys.argv[1:] if a.endswith('.js')), f'{ROOT}/docs/js/data.js')
R = lambda n: list(csv.DictReader(open(f'{ROOT}/source/{n}.csv', encoding='utf-8')))
D = json.loads(open(DATA, encoding='utf-8').read().split('=', 1)[1].rstrip().rstrip(';'))
KN = json.load(open(f'{ROOT}/source/audit_known.json', encoding='utf-8')) if os.path.exists(f'{ROOT}/source/audit_known.json') else {}
sys.path.insert(0, f'{ROOT}/tools')
from terms import COND
I = lambda v: int(float(v)) if v not in ('', None) else 0
class By(dict):  # 영문 이름의 빈칸 차이는 무시한다
    def __missing__(s, k):
        j = ' '.join(k.split()); return s[j] if j != k else (_ for _ in ()).throw(KeyError(k))
by = lambda k: By({' '.join(x['en'].split()): x for x in reversed(D[k])})  # 영문 이름이 겹치면 먼저 실린 것(뒤에 붙인 보충 장비가 아닌 쪽)
item, mon, skill, armor, charm, deco, bonus, loc = map(by, ('items', 'monsters', 'skills', 'armor', 'charms', 'decos', 'bonuses', 'locs'))
ID = {x['id']: x for k in ('items', 'monsters', 'quests', 'weapons', 'charms') for x in D[k]}
bad = defaultdict(list); n = Counter()
def T(tab, key, got, want):
    n[tab] += 1
    if got != want and not (key in KN.get(tab, {}) and json.dumps(KN[tab][key][1]) == json.dumps(got)): bad[tab].append((key, got, want))  # 알고 있는 차이도 값이 바뀌면 다시 걸린다
def skills(x): return sorted([skill[x[f'skill{i}_name']]['id'], I(x[f'skill{i}_level'])] for i in (1, 2) if x.get(f'skill{i}_name'))
def mats(x): return sorted([item[x[f'item{i}_name']]['id'], I(x[f'item{i}_qty'])] for i in (1, 2, 3, 4) if x.get(f'item{i}_name'))
slots = lambda x: [I(x[f'slot_{i}']) for i in (1, 2, 3) if I(x[f'slot_{i}'])]
src = {k: set(tuple(map(str, s)) for s in v['src']) for k, v in item.items()}

# 소재: 몬스터, 임무, 구입
for x in R('monster_rewards'):
    c = COND.get(x['condition_en'], x['condition_en'])
    if x['base_name_en'].startswith('Safi'): c = c.replace('특별조사', '긴급 임무')
    m = mon.get(x['base_name_en']); k = ('m', m and m['id'], x['rank'], c, x['stack'], x['percentage'])
    T('monster_rewards', '/'.join((m['ko'] if m else x['base_name_en'], x['rank'], c, item[x['item_en']]['ko'], x['stack'], x['percentage'])), k in src[x['item_en']], True)
qr = Counter((s[1], i['id'], s[2], s[3]) for i in D['items'] for s in i['src'] if s[0] == 'q')
for k in sorted({('q' + x['base_id'], x['item_en'], I(x['stack']), I(x['percentage'])) for x in R('quest_rewards')}, key=str):  # 같은 줄이 묶음마다 되풀이되므로 있는지만 본다
    T('quest_rewards', f'{k[0]}/{item[k[1]]["ko"]}/{k[2]}/{k[3]}', qr[(k[0], item[k[1]]['id'], k[2], k[3])] > 0, True)
for x in R('location_items'):
    s = [s for s in item[x['item']]['src'] if s[0] == 'l' and s[1] == loc[x['base_name_en']]['id'] and s[2] == x['rank']]
    T('location_items', '/'.join((x['base_name_en'], x['area'], x['rank'], item[x['item']]['ko'])), any(int(x['area']) in y[3] for y in s), True)
for x in R('item_base'):
    if x['name_en'] not in item: T('item_base', x['name_en'], '없음', '있음'); continue
    if I(x['buy_price']): T('item_base', item[x['name_en']]['ko'] + ' 구입가', ('b', str(I(x['buy_price']))) in src[x['name_en']], True)
mix = Counter((a, b, c, q) for a, b, c, q, *_ in D['mix'])
for x in R('item_combination_list'):
    f = lambda k: item[x[k]]['id'] if x[k] else None; T('item_combination_list', item[x['result']]['ko'] + ' ' + x['id'], mix[(f('result'), f('first'), f('second'), I(x['quantity']))] > 0, True)
# 스킬
lv = defaultdict(dict)
for x in R('skill_levels'): lv[x['name_en']][I(x['level'])] = x['ko'] or x['en']
for k, v in lv.items(): T('skill_levels', skill[k]['ko'], len(skill[k]['lv']), len(v))
for x in R('armorset_bonus_base'): T('armorset_bonus_base', bonus[x['name_en']]['ko'], sorted(bonus[x['name_en']]['eff']), sorted([skill[x[f'skill{i}_name']]['id'], I(x[f'skill{i}_required'])] for i in (1, 2) if x[f'skill{i}_name']))
# 방어구, 호석, 장식품
RES = ('defense_fire', 'defense_water', 'defense_thunder', 'defense_ice', 'defense_dragon')
for x in R('armor_base'):
    a = armor.get(' '.join(x['name_en'].split()))
    if not a: T('armor_base', x['name_en'], '없음', '있음'); continue
    T('armor_base', a['ko'], [a['rar'], a['slots'], a['df'][0], a['res'], a['part']], [I(x['rarity']), slots(x), I(x['defense_base']), [I(x[c]) for c in RES], x['type']])
for x in R('armor_skills_ext'): T('armor_skills', armor[x['base_name_en']]['ko'], sorted(armor[x['base_name_en']]['sk']), skills(x))
for x in R('armor_craft_ext'): T('armor_craft', armor[x['base_name_en']]['ko'], sorted(armor[x['base_name_en']]['craft']), mats(x))
for x in R('charm_base'): c = charm[x['name_en']]; T('charm_base', c['ko'], [c['rar'], sorted(c['sk']), ID[c['prev']]['en'] if c['prev'] else ''], [I(x['rarity']), skills(x), x['previous_en']])
for x in R('charm_craft'): T('charm_craft', charm[x['base_name_en']]['ko'] + ' ' + x['type'], sorted(next((v for k, v in charm[x['base_name_en']]['craft'].items() if k.lower() == x['type'].lower()), [])), mats(x))
for x in R('decoration_base'): d = deco[x['name_en']]; T('decoration_base', d['ko'], [d['slot'], None if d.get('rq') else d['rar'], sorted(d['sk'])], [I(x['slot']), None if d.get('rq') else I(x['rarity']), skills(x)])
# 무기 (사이트에 있는 종류만)
WT = {'long-sword': 'ls', 'dual-blades': 'db', 'switch-axe': 'sa', 'charge-blade': 'cb'}; W = {(w['en'], w['type']): w for w in D['weapons']}; w0 = {}
for x in R('weapon_base'):
    if x['weapon_type'] not in WT: continue
    w = W.get((x['name_en'], WT[x['weapon_type']]))
    if not w: T('weapon_base', x['name_en'], '없음', '있음'); continue
    T('weapon_base', w['ko'] + ' ' + w['type'], [w['rar'], w['atk'], w['aff'], w['df'], [[a.lower(), b] for a, b in w['el']], w['slots']], [I(x['rarity']), I(x['attack']), I(x['affinity']), I(x['defense']), [[x[f'element{i}'].lower(), I(x[f'element{i}_attack'])] for i in (1, 2) if x[f'element{i}']], slots(x)])
for x in R('weapon_craft'):
    w = W.get((x['base_name_en'], WT.get(x['weapon_type'])))
    if w: T('weapon_craft', w['ko'] + ' ' + w['type'] + ' ' + x['type'], sorted(next((v for k, v in w['craft'].items() if k.lower() == x['type'].lower()), [])), mats(x))
for x in R('weapon_sharpness'):
    w = W.get((x['base_name_en'], WT.get(x['weapon_type'])))
    if w: T('weapon_sharpness', w['ko'] + ' ' + w['type'], w['sharp'], [I(x[c]) for c in ('red', 'orange', 'yellow', 'green', 'blue', 'white', 'purple')])
# 몬스터와 임무
hz = defaultdict(list)
for x in R('monster_hitzones'): hz[x['base_name_en']].append([I(x[c]) for c in ('cut', 'impact', 'shot', 'fire', 'water', 'thunder', 'ice', 'dragon', 'ko')])
for k, v in hz.items(): T('monster_hitzones', mon[k]['ko'], sorted(h[1:] for h in mon[k].get('hz', [])), sorted(v))
wk = Counter(x['name_en'] for x in R('monster_weaknesses'))
for k, v in wk.items(): T('monster_weaknesses', mon[k]['ko'], len(mon[k]['weak']), v)
qm = defaultdict(Counter)
for x in R('quest_monsters'): qm[x['base_id']][(mon[x['monster_en']]['id'], x['is_objective'] == 'TRUE')] += I(x['quantity'])
for x in R('quest_base'):
    q = ID.get('q' + x['id'])
    if not q: T('quest_base', x['name_en'], '없음', '있음'); continue
    T('quest_base', q['ko'] + ' ' + q['id'], [q['rank'], q['star'], q['zenny']], [x['rank'], I(x['stars']), I(x['zenny'])])
    g = {g['m']: g['n'] for g in q['goals']}; T('quest_monsters', q['ko'] + ' ' + q['id'], [g, sorted(set(q['others']))], [{m: c for (m, o), c in qm[x['id']].items() if o}, sorted({m for (m, o) in qm[x['id']] if not o})])
# 나머지 열과 한국어 이름. 값이 틀려도 위 대조가 지나치던 칸이다 (tests/mutate.mjs로 찾음)
XK = json.load(open(f'{ROOT}/source/ko_extra.json', encoding='utf-8')); sq = lambda v: ' '.join(v.split())
from terms import LOC_KO
SRCKO = {v['en']: v['ko'] for v in json.load(open(f'{ROOT}/source/item_sources.json', encoding='utf-8'))['add']}
def names(tab, k, f, xk, key='name_en'):
    ix = by(k)
    for x in R(f):
        o = ix.get(sq(x[key]))
        w = o and (x['name_ko'] or XK.get(xk, {}).get(x[key]) or LOC_KO.get(x[key]) or SRCKO.get(x[key], ''))
        if o: T(tab, o['en'], o['ko'], w)
for a in (('이름 아이템', 'items', 'ko_item', 'item'), ('이름 몬스터', 'monsters', 'ko_monster', 'monster'), ('이름 스킬', 'skills', 'ko_skill', 'skill'), ('이름 방어구', 'armor', 'ko_armor', 'armor'), ('이름 세트', 'sets', 'ko_armorset', 'armorset'), ('이름 세트 보너스', 'bonuses', 'ko_armorset_bonus', 'bonus'), ('이름 호석', 'charms', 'ko_charm', 'charm'), ('이름 장식품', 'decos', 'ko_decoration', 'deco'), ('이름 필드', 'locs', 'ko_location', 'location')): names(*a)
for x in R('ko_weapon'):
    w = W.get((x['name_en'], WT.get(x['weapon_type'])))
    if w: T('이름 무기', w['en'] + ' ' + w['type'], w['ko'], x['name_ko'] or XK['weapon'].get(x['name_en'], ''))
for x in R('ko_quest'):
    q = ID.get('q' + x['id'])
    if q: T('이름 임무', q['id'], [q['ko'], q['en'], q['obj'], q['objEn']], [x['name_ko'] or XK['quest'].get(x['name_en'], ''), x['name_en'], x['objective_ko'] or XK['objective'].get(x['id']), x['objective_en']])
CATQ = dict(assigned='story', optional='free')
for x in R('quest_base'):
    q = ID.get('q' + x['id'])
    if q: T('quest_base 나머지', q['ko'] + ' ' + q['id'], [q['cat'], q['type'], q['loc']], [CATQ.get(x['category'], x['category']), x['quest_type'], loc[x['location_en']]['id']])
for x in R('armor_base'):
    a = armor.get(sq(x['name_en']))
    if a: T('armor_base 나머지', a['ko'], a['df'][1:], [I(x['defense_max'])])
sets, sid = by('sets'), {s['en']: s['id'] for s in D['skills']}; own = defaultdict(set)
for x in R('armorset_base'):
    s = sets.get(sq(x['name_en']))
    if not s: T('armorset_base', x['name_en'], '없음', '있음'); continue
    b = bonus[x['bonus']]['id'] if x['bonus'] else None; T('armorset_base', s['ko'], [s['rank'], s['mon'], s['bonus']], [x['rank'], mon[x['monster']]['id'] if x['monster'] in mon else None, b])
    for k in ('head', 'chest', 'arms', 'waist', 'legs'):
        a = armor.get(sq(x[k])) if x[k] else None
        if a: T('armorset_base 부위', s['ko'] + '/' + a['ko'], [a['set'], a['rank'], a['bonus'], a['part']], [s['id'], s['rank'], b, k])
for x in R('weapon_base'):
    w = W.get((x['name_en'], WT.get(x['weapon_type'])))
    if w: T('weapon_base 나머지', w['ko'] + ' ' + w['type'], [ID[w['prev']]['en'] if w['prev'] else '', w.get('cat', ''), w['hidden'], w.get('seal', ''), w.get('phial', ''), w.get('phialPow', 0)], [x['previous_en'], x['category'], x['element_hidden'] == 'TRUE', x['elderseal'], x['phial'], I(x['phial_power'])])
for x in R('skill_base'): s = skill[x['name_en']]; T('skill_base', s['ko'], [s['secret'], s.get('unlocks', '')], [I(x['secret']), sid.get(x['unlocks'], '')])
for k, v in lv.items(): T('skill_levels 설명', skill[k]['ko'], [skill[k]['lv'], skill[k]['max']], [[v[i] for i in sorted(v)], len(v) - skill[k]['secret']])  # 최대 레벨은 「극의」로 늘어나는 몫을 뺀 값
XT = json.load(open(f'{ROOT}/source/extra_tables.json', encoding='utf-8')); XI = json.load(open(f'{ROOT}/source/item_extra.json', encoding='utf-8'))
ICAT = {'account': '정산 아이템', 'trade': '환금 아이템', 'supply': '지급품', 'appraisal': '감정 아이템'}
for x in R('item_base'):
    i = item.get(sq(x['name_en']))
    v = XT['values'].get(i['ko'], [0, 0]) if i else 0  # 원자료의 빈칸을 채운 값
    if i: T('item_base 나머지', i['ko'], [i['rar'], i.get('sell', 0), i.get('max', 0), i.get('pts', 0), i.get('cat')], [v[0] or I(x['rarity']), v[1] or I(x['sell_price']), I(x['carry_limit']) or XI['max'].get(x['name_en'], 0), I(x['points']), ICAT.get(x['subcategory']) or {'item': '아이템', 'ammo': '탄, 병', 'hidden': '탄, 병'}.get(x['category'])])
tool = {t['en']: t for t in D['tools']}
for x in R('tool_base'):
    t = tool.get(x['name_en'].rstrip('+')); T('tool_base', x['name_en'], t and [t['type'], t['dur'], t.get('durUp', 0), t['re'], t['slots']], [x['tool_type'], I(x['duration']), I(x['duration_upgraded']), I(x['recharge']), slots(x)])
# 손으로 채운 자료 (source/*.json). 이름을 번호로 바꾸는 일을 빌드와 따로 해서 비교한다
J = lambda n: json.load(open(f'{ROOT}/source/{n}.json', encoding='utf-8')); NM = {}
for k in ('items', 'decos'):
    for x in D[k]:
        if x['ko']: NM[x['ko']] = x['id']  # 이름이 같으면 장식품이 앞선다
IN = {i['ko']: i['id'] for i in D['items'] if i['ko']}; NM.update({k: v for k, v in IN.items() if k not in NM}); ref = lambda v: NM.get(v, v); PS4 = J('patch_quests_monsters')
CT = J('canteen'); T('현상금', '건수', len(D['bounty']), len(CT['bounties']))
for x, y in zip(D['bounty'], CT['bounties']): T('현상금', f'{y[0]} {y[1]} {y[2]}', x[:6], [*y[:5], [[ref(i), c] for i, c in y[5]]])
DL = J('deliveries')['list']; T('납품 의뢰', '건수', len(D['deliv']), len(DL))
for x, y in zip(D['deliv'], DL): T('납품 의뢰', y[0], x, [y[0], y[1], [[IN[i], c] for i, c in y[2]], y[3]])
EX = J('extras'); T('치장품', '건수', len(D['pend']), len(EX['pendants']))
for x, y in zip(D['pend'], EX['pendants']): T('치장품', y[0], x, [y[0], [[ref(i), c] for i, c in y[1]], y[2]])
CC = J('cat_craft'); CL = defaultdict(list)  # 이름이 같은 것이 한 쌍 있다(EX제노고양이드레스α)
for r in CC['list'] + CC['add']: CL[r[0], r[1].replace(' ', '')].append(r)
for part, k in ((None, 'weapons'), (1, 'armor')):
    orig = {x[0]: x for x in EX['cat'][k]}
    for x in D['cat'][k]:
        L = CL[0 if part is None else x[1] + 1, x[0].replace(' ', '')]; c = next((r for r in L if [n for _, n in r[2]] == [n for _, n in x[-3]] and [ref(i) for i, _ in r[2]] == [i for i, _ in x[-3]]), L[0]); add = c in CC['add']; T('동반자 장비', x[0], [x[-3], x[-2], x[-1]], c and [[[ref(i), n] for i, n in c[2]], [[a, ref(i) if a == 'i' else i] for a, i in c[3]], c[4] if len(c) > 4 and isinstance(c[4], str) else ''])
        o = None if add else orig.get(x[0]) if part is None else next((y for y in EX['cat'][k] if y[:2] == x[:2]), None)
        if o: T('동반자 장비 수치', x[0], x[:len(o)], o)
        elif len(c) > 4 and isinstance(c[4], list): T('동반자 장비 수치', x[0], x[1:-3] if part is None else x[2:-3], c[4])
QF = J('quest_rewards_full')['quests']; XQ = XT['quest']; QM = J('quest_mul')['mul']; FG = J('free_gates')['q']; CR = J('crowns'); MP = J('monster_parts'); ME = J('monster_extra')
CY = J('carry')['q']
for q in D['quests']: T('운반 경로', q['ko'], q.get('carry'), CY.get(q['id'][1:]))
SF = {}
for k, *v in XT['safari']: SF.setdefault(k, []).append(['p', *v])
for i in D['items']: T('동료 탐험대 보수', i['ko'], [s for s in i['src'] if s[0] == 'p'], SF.get(i['ko'], []))
for k, v in QF.items(): T('임무 랭크 포인트', k, [ID[k]['hrp'], D['box'][ID[k]['bx']]], [v['p'], [[IN[i], n, c] for i, n, c in v['s']]])
for k, v in XQ.items():
    hp = [[*r, *(QM.get(k, {}).get(f'{r[0]}@{r[1]}') or QM.get(k, {}).get(r[0], []))] for r in v[4] or []] if v[4] is not None else None; T('임무 제한과 체력', k, ID[k]['x'], [*v[:4], hp])
for k, (g, pre) in FG.items():  # 특수 장비 조건이 먼저 정해진 임무는 그쪽이 앞선다
    q = ID['q' + k]
    if g: T('자유 퀘스트 조건', q['id'] + ' ' + q['ko'], bool(q.get('gate')) and (q['gate'][0] == g or q['id'] in {t.get(z) for t in J('tools')['list'].values() for z in ('q', 'uq')} or q['en'].startswith('Special Arena')), True)
    if pre: T('자유 퀘스트 선행', q['id'] + ' ' + q['ko'], q.get('pre'), [f'q{z}' for z in pre])
for m in D['monsters']:
    i = m['id']
    for k, w in (('size', CR['size'].get(i)), ('cr', CR['quests'].get(i, []) if i in CR['size'] else None), ('tough', MP['part'].get(i)), ('cut', MP['sever'].get(i)), ('gl', MP['gl'].get(i)), ('rock', PS4['rock'].get(i)), ('rage', ME['rage'].get(m['en']))): T('몬스터 ' + k, m['ko'], m.get(k), w)
aq = defaultdict(dict)
for x in R('monster_ailments'): aq[x['base_name_en']] = {k: v for k, v in x.items() if k != 'base_name_en' and v}
for m in D['monsters']:
    if m['large']: T('monster_ailments', m['ko'], m.get('ail', {}), PS4['ail'].get(m['id']) or {k: v for k, v in aq[m['en']].items() if k not in PS4['ailCut'].get(m['id'], [])})
TL = {k.rstrip('+'): v for k, v in J('tools')['list'].items()}; TK = {x['name_en'].rstrip('+'): x['name_ko'].rstrip('+') for x in R('ko_tool')}
for t in D['tools']:
    v = TL[t['en']]; give = lambda g: g and {**g, 'mats': [[item[i]['id'], c] for i, c in g['mats']]}
    T('특수 도구', t['ko'], [t['ko'], *(t.get(k) for k in ('fx', 'q', 'uq')), t.get('how', ''), t.get('uhow', ''), t.get('give'), t.get('ugive')], [TK[t['en']], *(v.get(k) or None for k in ('fx', 'q', 'uq')), v.get('how', ''), v.get('uhow', ''), give(v.get('give')), give(v.get('ugive'))])
UL, GU = J('weapon_unlock'), J('gear_unlock'); cond = lambda c: [[k, IN[i] if k == 'i' else i] for k, i in c]
for w in D['weapons']:
    if w['ko'] in UL and w.get('cat') != 'Kulve': c, u = UL[w['ko']]; T('무기 비용과 조건', w['ko'], [w['cost'], w.get('cond', [])], [c, cond(u) + [['e', 'q1602']] * (w['ko'] in GU['weaponEnd'])])
for t, k in (('armor', 'armor'), ('charm', 'charms')):
    for x in D[k]: T('방어구와 호석 조건', x['ko'], x.get('cond', []), cond(GU[t].get(x['ko'], [])))
LF = {x['ko']: x for x in J('endemic')['list']}
for i in D['items']:
    if i.get('life'): e = LF[i['ko']]; T('환경 생물', i['ko'], [i['life'][0], i['life'][1], i['life'][2]], [e['kind'], e['rare'], e['tip']])
    if i.get('life'): T('환경 생물 조건', i['ko'], [i['life'][3], {k: v for k, v in i['dx'].items() if k not in ('r', 'ib')}, i['dx']['ib']], [e['hab'], e.get('cond') or {}, e['ib']])
MS = J('monster_status')['list']
for m in D['monsters']: T('몬스터 상태 이상', m['ko'], m.get('sta'), MS.get(m['en'])); T('몬스터 hx', m['ko'], [z[1:] for z in m.get('hx', [])], [z[1:] for z in ME['hx'].get(m['en'], [])])
wv = defaultdict(list); N = lambda v: I(v) if v else None
for x in R('monster_weaknesses'): wv[x['name_en']].append(dict(form=x['form'], alt=x['alt_description'], el=[N(x[c]) for c in ('fire', 'water', 'thunder', 'ice', 'dragon')], st=[N(x[c]) for c in ('poison', 'sleep', 'paralysis', 'blast', 'stun')]))
for m in D['monsters']:
    if m['large']: T('monster_weaknesses 값', m['ko'], m['weak'], wv[m['en']])
ES = J('event_status'); PQ = {q['id'] for q in PS4['quests']}
for q in D['quests']:
    if q['cat'] in ('event', 'challenge') and q['id'] not in PQ: T('이벤트 상태', q['ko'], {k: v for k, v in q['ev'].items() if k != 'ps4'}, {k: v for k, v in ES.get(q['id'], {'st': 'check'}).items() if k != 'ps4'}); T('이벤트 PS4 표시', q['ko'], q['ev'].get('ps4'), 1 if q['id'] in PS4['ps4'] or ES.get(q['id'], {}).get('ps4') else None)
ML = {'ls': 3.3, 'db': 1.4, 'sa': 3.5, 'cb': 3.6}
for w in D['weapons']: T('무기 기초 공격력', w['ko'], w['raw'], round(w['atk'] / ML[w['type']]))
mx = {(x['base_name_en'], WT.get(x['weapon_type'])): x['maxed'] == 'TRUE' for x in R('weapon_sharpness')}
for x in R('weapon_base'):
    w = W.get((x['name_en'], WT.get(x['weapon_type'])))
    if w: T('무기 스킬과 예리도 한계', w['ko'], [w.get('bonus'), w.get('skset'), w['sharpMax']], [bonus[x['skill']]['id'] if x['skill'] in bonus else None, sid.get(x['skill']) if x['skill'] not in bonus else None, mx.get((x['name_en'], w['type']), False)])
XG = J('extra_gear')
IA = {v['en']: f'i{n}' for n, v in enumerate(J('item_sources')['add'], 1001)}; iany = lambda n: IA[n] if n in IA and n not in item else item[n]['id'] if ' '.join(n.split()) in item else n  # 한국어 이름이 없는 소재는 영문 이름도 비워 둔다
for x in XG['weapons']:  # 원자료에 없어 따로 넣은 장비
    w = W[x['en'], x['type']]; T('추가 무기', w['ko'], [w['ko'], ID[w['prev']]['en'] if w['prev'] else '', *(w[k] for k in ('rar', 'atk', 'aff', 'df', 'el', 'slots', 'sharp', 'sharpMax')), w.get('seal'), w.get('phial'), w['craft']], [x['ko'], x['prev'] or '', *(x[k] for k in ('rar', 'atk', 'aff', 'df', 'el', 'slots', 'sharp', 'maxed')), x.get('seal'), x.get('phial'), {k: [[iany(i), c] for i, c in v] for k, v in x['craft'].items()}])
SI = {z['id']: z for z in D['sets']}; tw = {z['en']: z['twin'] for z in XG['sets'] if z.get('twin')}; tw.update({v: k for k, v in list(tw.items())})
start = {z['en']: z for z in J('armor_start')['sets']}; xs = {z['en']: z for z in XG['sets']}
for z in D['sets']:
    x = xs.get(z['en'], start.get(z['en'], {})); T('추가 세트', z['ko'], [z['ko'], z['rank'], z.get('get'), z.get('whole'), z.get('ps4'), z.get('x'), z.get('free'), SI[z['twin']]['en'] if z.get('twin') else None, z.get('mats')], [x.get('ko', z['ko']), x.get('rank', z['rank']), x.get('get'), x.get('whole'), x.get('ps4'), 1 if z['en'] in xs else None, 1 if z['en'] in start else None, tw.get(z['en']), x.get('mats') and [[iany(i), c] for i, c in x['mats']]])
AM = {**{sq(x['name_en']): I(x['defense_augment_max']) for x in R('armor_base')}, **{sq(k): v for k, v in J('armor_max')['max'].items()}}; AG = {sq(x['name_en']): x['gender'] for x in R('armor_base')}
for x in XG['sets']:
    for y in x['parts'].values(): AG[y['ko']] = x.get('gender', 'both')  # 남녀 짝은 영문 이름이 같아 한국어 이름으로 찾는다
for a in D['armor']:
    v = AM.get(sq(a['en']), 0); T('방어구 강화 한계와 성별', a['ko'], [a.get('dx', 0), a.get('gender', 'both'), a.get('free')], [v if v > a['df'][1] else 0, AG.get(a['ko']) or AG.get(sq(a['en']), 'both'), 1 if a['set'] and SI[a['set']].get('free') else None])
for z in D['sets']:
    if z['en'] in xs: T('추가 세트', z['ko'] + ' 보너스', z['bonus'], bonus[xs[z['en']]['bonus']]['id'] if xs[z['en']]['bonus'] else None)
    for a in D['armor']:
        if a['set'] == z['id']: T('방어구의 세트 보너스', a['ko'], [a['bonus'], a['rank']], [z['bonus'], z['rank']])
lif = {i['ko']: i['id'] for i in D['items'] if i.get('life')}
for x in D['bounty']: k = re.sub(' 포획$', '', x[1]); T('현상금 환경 생물', x[1], x[6], lif.get(k) or lif.get(k.replace('금관 ', '')))
import editorial as ED  # 손으로 쓴 안내 글
for x, y in zip(D['farm'], ED.FARM): T('파밍 글', y[4], [x[k] for k in ('goal', 'seg', 'w', 'q', 'get', 'why', 'stop', 'alt')], list(y))
for x, y in zip(D['field'], ED.FIELD): T('필드 글', y[3], [x[k] for k in ('seg', 'id', 'after', 't', 'd')], list(y))
for x in D['stages']: T('구간 글', x['id'], [*(x[k] for k in ('t', 'sub', 'game', 'why', 'tip')), x['note']], [*ED.STAGE[x['id']], ED.STAGE_NOTE.get(x['id'], [])])
for k, v in json.load(open(f'{ROOT}/source/event_gear.json', encoding='utf-8'))['items'].items(): T('이벤트 소재의 다른 무기', k, D['evw'].get(k), v)
T('안내 글 건수', '전체', [len(D['farm']), len(D['field']), len(D['stages'])], [len(ED.FARM), len(ED.FIELD), len(ED.STAGE)])
nk = {x['name_en'] for x in R('ko_location') if not x['name_ko'] and x['name_en'] not in XK['location']}
for x in D['locs']: T('이름 필드', x['en'] + ' 번역 표시', x.get('nk'), 1 if x['en'] in nk else None)
# 서로 다른 것이 같은 한국어 이름을 쓰면 이름으로 잇는 도구가 둘을 합칠 수 있다. 기호까지 그대로 비교한다
for k in ('items', 'monsters', 'skills', 'decos', 'charms', 'armor'):
    for a, c in Counter(x['ko'] for x in D[k]).items(): T('같은 이름 ' + k, a, c, 1)

if __name__ == '__main__':
    lim = 10 ** 6 if '--all' in sys.argv else 12
    for t in n: print(f'{"FAIL" if bad[t] else "ok  "} {t}: {n[t]}줄' + (f', 알고 있는 차이 {len(KN[t])}' if t in KN else '') + (f', 남은 차이 {len(bad[t])}' if bad[t] else ''))
    for t, L in bad.items():
        for k, g, w in L[:lim]: print('  ', t, '|', k, '| 사이트', g, '| 원자료', w)
    z = sum(map(len, bad.values())); m = sum(v for k, v in n.items() if k.startswith('같은 이름')); print(f'원자료 {sum(n.values()) - m}줄과 이름 {m}개 대조, 남은 차이 {z}'); sys.exit(1 if z else 0)
