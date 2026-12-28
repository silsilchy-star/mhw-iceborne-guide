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
# 서로 다른 것이 같은 한국어 이름을 쓰면 이름으로 잇는 도구가 둘을 합칠 수 있다. 기호까지 그대로 비교한다
for k in ('items', 'monsters', 'skills', 'decos', 'charms', 'armor'):
    for a, c in Counter(x['ko'] for x in D[k]).items(): T('같은 이름 ' + k, a, c, 1)

if __name__ == '__main__':
    lim = 10 ** 6 if '--all' in sys.argv else 12
    for t in n: print(f'{"FAIL" if bad[t] else "ok  "} {t}: {n[t]}줄' + (f', 알고 있는 차이 {len(KN[t])}' if t in KN else '') + (f', 남은 차이 {len(bad[t])}' if bad[t] else ''))
    for t, L in bad.items():
        for k, g, w in L[:lim]: print('  ', t, '|', k, '| 사이트', g, '| 원자료', w)
    z = sum(map(len, bad.values())); m = sum(v for k, v in n.items() if k.startswith('같은 이름')); print(f'원자료 {sum(n.values()) - m}줄과 이름 {m}개 대조, 남은 차이 {z}'); sys.exit(1 if z else 0)
