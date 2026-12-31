"""build/base.json + build/loadouts.json + 편집 글 → docs/js/data.js"""
import re, collections, json, os, sys, shutil, datetime
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import editorial as E
from progress import ASSIGNED, MANUAL
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
b = json.load(open(f'{ROOT}/build/base.json')); L = json.load(open(f'{ROOT}/build/loadouts.json')); iss = json.load(open(f'{ROOT}/build/issues.json'))
ev = json.load(open(f'{ROOT}/source/event_status.json')) if os.path.exists(f'{ROOT}/source/event_status.json') else {}
Q = {q['id']: q for q in b['quests']}
for i, (t, src, ) in E.GATE.items():
    Q[f'q{i}']['gate'] = [t, src]
# 특수 격투장은 같은 랭크에서 그 몬스터를 포획해야 열린다 (Game8 archives/292426, 311821, Steam 토론 1737715419895816316)
for q in b['quests']:
    if q['cat'] == 'free' and q['en'].startswith('Special Arena:'): q['gate'] = [f"{dict(LR='하위', HR='상위', MR='마스터 랭크')[q['rank']]}에서 {next(m['ko'] for m in b['monsters'] if m['id'] == q['goals'][0]['m'])} 포획", 'ref']
# 특수 장비의 입수와 강화 퀘스트가 열리는 조건 (tools.json). 문장에 나온 자유 퀘스트는 선행 임무로 잇는다
KOQ = {re.sub(r'\s', '', q['ko']): q['id'] for q in b['quests']}
for t in json.load(open(f'{ROOT}/source/tools.json', encoding='utf-8'))['list'].values():
    for k, h in (('q', 'how'), ('uq', 'uhow')):
        q = Q.get(t.get(k)); w = t.get(h)
        if not q or not w or q['cat'] != 'free' or w.startswith('클리어 후'): continue
        q['gate'] = [w.replace('자유 퀘스트 ', ''), 'ref']; p = [KOQ[re.sub(r'\s', '', n)] for n in re.findall('「([^」]+)」', w)]
        if p: q['pre'] = p
Q['q1354']['gate'] = ['「얼음과 불의 틈새에서」를 받은 뒤 세리에나 무기점과 대화', 'ref']
# 자유 퀘스트의 해금 조건 (free_gates.json). 위에서 정한 조건이 있으면 그대로 두고 빈 곳만 채운다
for i, (g, p) in json.load(open(f'{ROOT}/source/free_gates.json', encoding='utf-8'))['q'].items():
    q = Q[f'q{i}']
    if g and not q.get('gate'): q['gate'] = [g, 'ref']
    if p and not q.get('pre'): q['pre'] = [f'q{x}' for x in p]
for i, c in json.load(open(f'{ROOT}/source/carry.json', encoding='utf-8'))['q'].items(): Q[f'q{i}']['carry'] = c  # 운반 납품의 위치와 경로
for i, p in E.SPRE.items(): Q[f'q{i}']['pre'] = [f'q{x}' for x in p]
for q in b['quests']:
    if q['cat'] in ('event', 'challenge'): q['ev'] = ev.get(q['id'], {'st': 'check'})
    if q['cat'] == 'arena': q['ev'] = {'st': 'check'}
sid = {s['en']: s['id'] for s in b['skills']}
# 원자료에 입수처가 없는 소재와 덧입기 전용 소재. 기존 id 뒤에 붙인다
SRC = json.load(open(f'{ROOT}/source/item_sources.json')); byko = {i['ko']: i for i in b['items']}; qid = {q['id'] for q in b['quests'] + json.load(open(f'{ROOT}/source/patch_quests_monsters.json', encoding='utf-8'))['quests']}
for k, v in SRC['fill'].items():  # 원자료에 확률이 있으면 그대로 두고, 확률을 모르는 설명은 뺀다
    old = [s for s in byko[k]['src'] if s[0] != 't']; byko[k]['src'] = old + [s for s in v['src'] if not (old and s[0] == 't' and '확률 미확인' in s[1]) and s not in old]
for n, v in enumerate(SRC['add'], 1001):
    assert not any(s[0] == 'q' and s[1] not in qid for s in v['src']), v
    old = next((i for i in b['items'] if i['id'] == f'i{n}'), None)
    if old: old['src'] = old['src'] + [s for s in v['src'] if s[0] != 'q' or s[1] not in {z[1] for z in old['src'] if z[0] == 'q'}]; old['ko'] = old['ko'] or v['ko']; old.update({} if old['ko'] else {'en': '', 'ja': v['ja']}); old['rar'] = old['rar'] or v['rar']; continue
    b['items'].append({**{k: v[k] for k in ('en', 'ko', 'rar', 'src')}, 'id': f'i{n}', 'ord': None, **({} if v['ko'] else {'ja': v['ja']})})
# 장비 제작에 쓰이지 않는 아이템의 입수처, 물자보급소 추가 판매품, 마카연금
XI = json.load(open(f'{ROOT}/source/item_extra.json', encoding='utf-8')); byen = {i['en']: i for i in b['items']}
for k, v in XI['src'].items():
    if not byen[k]['src']: byen[k]['src'] = v
for k, v in XI['buy'].items(): byen[k]['src'].append(['b', v])
for k, v in XI['max'].items(): byen[k].setdefault('max', v)
for k, v in XI['add'].items(): byen[k]['src'] += v
for k, v in XI['meld'].items(): byen[k]['src'].append(['a', *v])
for d in b['decos']:
    if d['ko'] in XI['meldDeco']: d['meld'] = XI['meldDeco'][d['ko']]
# 퀘스트 제한 시간과 체력, 확정 보수, 동료 탐험대, 콜라보 방어구의 부위별 소재, 레어도와 매각가 (source/extra_tables.json)
XT = json.load(open(f'{ROOT}/source/extra_tables.json', encoding='utf-8')); byko = {i['ko']: i for i in b['items'] if i['ko']}
for k, v in XT['quest'].items(): Q[k]['x'] = v  # [제한 시간, 인원, 실패까지 힘이 다하는 횟수(모르면 null), 그 밖의 실패 조건, [[몬스터, 1인, 2인, 3~4인 체력]]]
for k, i, n in XT['reward']:
    L_ = byko[k]['src']; o = [s for s in L_ if s[0] == 'q' and s[1] == i and s[2] == n]
    L_[:] = [s for s in L_ if not (s[0] == 'q' and s[1] == i and s[3] == 100 and s[2] != n)]
    if o: o[0][3] = 100
    else: L_.append(['q', i, n, 100])
# 몬스터 소재표 보완 (source/monster_rewards_fix.json): 바꿀 조건을 모두 지운 뒤 원문 표를 넣는다
MF = json.load(open(f'{ROOT}/source/monster_rewards_fix.json', encoding='utf-8'))['tables']; MI = {m['ko']: m['id'] for m in b['monsters']}
drop = {(MI[m], r, c) for m, r, c, _, _ in MF if c}
for i in b['items']: i['src'] = [s for s in i['src'] if not (s[0] == 'm' and (s[1], s[2], s[3]) in drop)]
for m, r, _, c, t in MF:
    assert sum(x[2] for x in t) == 100, (m, c)
    for i, n, p in t: byko[i]['src'].append(['m', MI[m], r, c, n, p])
for i in b['items']:  # 개체마다 표가 다른 소형 몬스터는 가장 높은 확률만 실려 있다
    for s in i['src']:
        if s[0] == 'm' and s[2] == 'MR' and s[3] == '본체 갈무리' and s[1] in (MI['가우시카'], MI['보와보와']): s[3] = '본체 갈무리(개체별 최고)'
for m, r, c, i, n, o, p in json.load(open(f'{ROOT}/source/monster_rewards_fix.json', encoding='utf-8'))['best']:
    if o is not None: byko[i]['src'].remove(['m', MI[m], r, c, n, o])
    byko[i]['src'].append(['m', MI[m], r, c, n, p])
# 소형 몬스터 육질: 기본 자료(build_base.py)는 대형만 싣는다. 원자료에 없는 종은 source/small_hitzones.json
SH = json.load(open(f'{ROOT}/source/small_hitzones.json', encoding='utf-8'))['list']; SZ = {}
for x in __import__('csv').DictReader(open(f'{ROOT}/source/monster_hitzones.csv', encoding='utf-8')):
    SZ.setdefault(x['base_name_en'], []).append([{'Head': '머리', 'Body': '몸통', 'Horn': '뿔', 'Head / Body': '머리, 몸통'}.get(x['hitzone_en'], x['hitzone_en'])] + [int(x[c] or 0) for c in ('cut', 'impact', 'shot', 'fire', 'water', 'thunder', 'ice', 'dragon', 'ko')])
for m in b['monsters']:
    if not m['large']: m['hz'] = SH.get(m['ko']) or SZ[m['en']]; assert all(z[0].split(' (')[0] in ('머리', '몸통', '뿔', '머리, 몸통') for z in m['hz']), m['ko']
# 육질 보완 (source/hitzone_fix.json)
for n, F in json.load(open(f'{ROOT}/source/hitzone_fix.json', encoding='utf-8'))['fix'].items():
    m = next(m for m in b['monsters'] if m['ko'] == n); assert set(F) <= {z[0] for z in m['hz']}, n
    m['hz'] = [y for z in m['hz'] for y in F.get(z[0], [z])]
# 임무별 전체 보수표와 랭크 포인트, 보급물자 (source/quest_rewards_full.json). 앞에서 만든 보수는 이 표로 바꾼다
QF = json.load(open(f'{ROOT}/source/quest_rewards_full.json', encoding='utf-8'))['quests']; BOX = []
for i in b['items']: i['src'] = [s for s in i['src'] if not (s[0] == 'q' and s[1] in QF)]
for k, v in QF.items():
    for i, n, p in v['r']: byko[i]['src'].append(['q', k, n, p])
    s = [[byko[i]['id'], n, c] for i, n, c in v['s']]
    if s not in BOX: BOX.append(s)
    Q[k]['bx'] = BOX.index(s); Q[k]['hrp'] = v['p']
for k, *v in XT['safari']: byko[k]['src'].append(['p', *v])
for k, (r, s) in XT['values'].items(): byko[k]['rar'] = r; byko[k].update({'sell': s} if s else {})
arm = {a['ko']: a for a in b['armor']}
GU = json.load(open(f'{ROOT}/source/gear_unlock.json', encoding='utf-8'))
for t, l in (('armor', b['armor']), ('charm', b['charms'])):
    for x in l:
        if x['ko'] in GU[t]: x['cond'] = [[k, byko[i]['id'] if k == 'i' else i] for k, i in GU[t][x['ko']]]
# 무기의 생산/강화 비용과 발생 조건 (source/weapon_unlock.json). 감정 무기의 상위와 마스터는 이름이 같아 넣지 않는다
UL = json.load(open(f'{ROOT}/source/weapon_unlock.json', encoding='utf-8'))
for w in b['weapons']:
    if w['ko'] in UL and w.get('cat') != 'Kulve':
        c, u = UL[w['ko']]; w['cost'] = c; u = u + [['e', 'q1602']] * (w['ko'] in GU['weaponEnd'])
        if u: w['cond'] = [[k, byko[i]['id'] if k == 'i' else i] for k, i in u]
for k, v in XT['craft'].items(): arm[k]['craft'] = [[byko[n]['id'], c] for n, c in v]
stages = [dict(id=k, t=v[0], sub=v[1], game=v[2], why=v[3], tip=v[4], note=E.STAGE_NOTE.get(k, [])) for k, v in E.STAGE.items()]
W = {k: {**v, 'focus': [sid[f] for f in v['focus']]} for k, v in E.W.items()}
tips = {t: {s: E.tip(t, s) for s in E.STAGE} for t in E.W}
farm = [dict(goal=a, seg=s, w=w, q=q, get=g, why=y, stop=st, alt=al) for a, s, w, q, g, y, st, al in E.FARM]
field = [dict(seg=a, id=i, after=q, t=t, d=d) for a, i, q, t, d in E.FIELD]
VR = json.load(open(f'{ROOT}/build/variants.json'))
pairs = [{k: r[k] for k in ('seg', 'm', 'q', 'T', 'R', 'main')} for r in VR if r['type'] == 'ls']
lo = [dict(id='-'.join((l['type'], l['stage'], l['v'])), w=l['type'], seg=l['stage'], v=l['v'], label=l['label'] if not (l['fallback'] and l['v'] == 'alt') else '대체 무기', q=l['quest'], T=l['T'], mon=l['target'], weapon=l['w'], armor=l['arm'], charm=l['charm'], decos=l['decos']) for l in L]
ver = ev.get('_checked')
PX = json.load(open(f'{ROOT}/source/patch_quests_monsters.json', encoding='utf-8'))  # 추천 계산에 쓰지 않도록 여기서 덧붙인다
for m in b['monsters']:
    if m['id'] in PX['ail']: assert not m['ail'], m['id']; m['ail'] = PX['ail'][m['id']]
    for k in PX['ailCut'].get(m['id'], []): del m['ail'][k]  # 원자료의 잘못
MP = json.load(open(f'{ROOT}/source/monster_parts.json', encoding='utf-8'))
for m in b['monsters']:
    for k, o in (('part', 'tough'), ('sever', 'cut'), ('gl', 'gl')):
        if m['id'] in MP[k]: m[o] = MP[k][m['id']]
    if m['id'] in PX['rock']: m['rock'] = PX['rock'][m['id']]
QM = json.load(open(f'{ROOT}/source/quest_mul.json', encoding='utf-8'))['mul']
for q in b['quests']:  # 체력 줄 끝에 배율 10칸을 붙인다(순서는 quest_mul.json의 _note)
    for r in (q.get('x') or [0] * 5)[4] or []:
        d = QM.get(q['id'], {}); r += d.get(f'{r[0]}@{r[1]}') or d.get(r[0], [])
CR = json.load(open(f'{ROOT}/source/crowns.json', encoding='utf-8'))
for m in b['monsters']:
    if m['id'] in CR['size']: m['size'] = CR['size'][m['id']]; m['cr'] = CR['quests'].get(m['id'], [])
for i in PX['ps4']: Q[i]['ev']['ps4'] = 1
for q in PX['quests']: b['quests'].append(dict(cat='event', rank='MR', star=6, type='hunt', others=[], seg='I06', ord=155, zenny=None, rk=[1024, 'd'], ev=dict(st='on', req='MR 24 이상', src=PX['_source'][0], ps4=1), **q))
com = json.load(open(f'{ROOT}/source/community.json'))
uni = json.load(open(f'{ROOT}/build/universal.json')); ad = f'{ROOT}/source/adoption.json'; adopt = json.load(open(ad)) if os.path.exists(ad) else {}
bs = json.load(open(f'{ROOT}/source/boss.json')); br = json.load(open(f'{ROOT}/build/boss.json')); boss = dict(info={m: {**i, 'need': [[sid[n], z] for n, z in i['need']], 'rec': [sid[n] for n in i.get('rec', [])]} for m, i in bs['info'].items()}, gate=bs['gate'], bands=bs['bands'], rows=br)
HR = json.load(open(f'{ROOT}/source/hunt_rank.json', encoding='utf-8'))
assert all(m in {x['id'] for x in b['monsters']} for t in ('top', 'low') for w in HR[t] for m in w['m'])
out = dict(evw=json.load(open(f'{ROOT}/source/event_gear.json', encoding='utf-8'))['items'], box=BOX, pop={k: v for k, v in HR.items() if k[0] != '_'}, community=com, uni=uni, boss=boss, adopt=adopt, meta=dict(built=str(datetime.date.today()), eventChecked=ver, issues={k: v for k, v in iss.items() if k.startswith('ko:')}), stages=stages, W=W, tips=tips, farm=farm, field=field, pairs=pairs, loadouts=lo, **b)
os.makedirs(f'{ROOT}/docs/js', exist_ok=True)
iko = {i['ko']: i['id'] for i in out['items'] if i['ko']}  # 납품 의뢰: [이름, 조사 포인트, [[재료, 개수]], 얻는 것]
out['dexsrc'] = json.load(open(f'{ROOT}/source/endemic.json', encoding='utf-8'))['cond_src']
cj = json.load(open(f'{ROOT}/source/canteen.json', encoding='utf-8')); lko = {i['ko']: i['id'] for i in out['items'] if i.get('life')}
out['meal'] = {'skills': cj['skills'], 'foods': cj['foods']}
def crit(t):  # 현상금 제목에 나온 환경 생물
    k = re.sub(r' 포획$', '', t); return lko.get(k) or lko.get(k.replace('금관 ', ''))
out['bounty'] = [[k, t, d, n, p, [[iko.get(i, i), c] for i, c in r], crit(t)] for k, t, d, n, p, r in cj['bounties']]
xj = json.load(open(f'{ROOT}/source/extras.json', encoding='utf-8')); gid = {**{d['ko']: d['id'] for d in out['decos'] if d.get('ko')}, **iko}; gi = lambda n: gid.get(n, n)
out['meld'] = {'out': [[gi(n), p, v] for n, p, v in xj['meld']['out']], 'mat': [[gi(n), v] for n, v in xj['meld']['mat']], 'lists': xj['meld']['lists']}
CC = json.load(open(f'{ROOT}/source/cat_craft.json', encoding='utf-8')); zz = lambda s: s.replace(' ', ''); CL = {(p, zz(n)): r for p, n, *r in CC['list']}
def catx(p, n, r): return [[[gi(i), c] for i, c in r[0]], [[k, gi(i) if k == 'i' else i] for k, i in r[1]], r[2] if len(r) > 2 else '']  # [소재, 발생 조건, 비고]
out['cat'] = {'weapons': [[*w, *catx(0, w[0], CL[0, zz(w[0])])] for w in xj['cat']['weapons'] if w[0] != 'Unavailable'] + [[n, *(v or [None, None, 0, 0, None]), *catx(p, n, (m, c))] for p, n, m, c, v in CC['add'] if p == 0],
              'armor': [[*a, *catx(a[1] + 1, a[0], CL[a[1] + 1, zz(a[0])])] for a in xj['cat']['armor']] + [[n, p - 1, *(v or [None, None]), *catx(p, n, (m, c))] for p, n, m, c, v in CC['add'] if p]}
out['pend'] = [[n, [[gi(i), c] for i, c in m], w] for n, m, w in xj['pendants']]
out['deliv'] = [[n, p, [[iko[k], c] for k, c in m], g] for n, p, m, g in json.load(open(f'{ROOT}/source/deliveries.json', encoding='utf-8'))['list']]
cv = json.load(open(f'{ROOT}/source/coverage.json', encoding='utf-8')); out['cover'] = {'date': cv['date'], 'list': [[k, *v] for k, v in cv['list'].items()], 'game': cv['game'], 'gameDate': cv['gameDate']}
open(f'{ROOT}/docs/js/data.js', 'w', encoding='utf-8').write('window.MHW=' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n')
shutil.copy(f'{ROOT}/tools/skillcalc.js', f'{ROOT}/docs/js/calc.js')
for n in ('engine', 'concepts'): shutil.copy(f'{ROOT}/tools/{n}.js', f'{ROOT}/docs/js/{n}.js')
# 무기·방어구가 같고 장식품·호석이 두 곳 이하만 다른 조합은 이름만 합친다. 이름에 맞는 스킬이 있어야 하는 조합은 그대로 둔다
KEEP = {'crit', 'sharp', 'evade', 'guard', 'ear', 'part', 'bare', 'surv'}; merged = 0
def merge(rows):
    global merged; out = []
    for x in rows:
        hit = None
        for y in out:
            if y['w'] == x['w'] and y['a'] == x['a'] and not KEEP & set(x['v'] + y['v']):
                n = sum((collections.Counter(d[2] for d in x['d']) - collections.Counter(d[2] for d in y['d'])).values()) + (x['c'] != y['c'])
                if n <= 2: hit = y; break
        if hit: hit['v'] = hit['v'] + [v for v in x['v'] if v not in hit['v']]; merged += 1
        else: out.append(dict(x))
    return out
for r in VR: r['rows'] = merge(r['rows'])
print('합친 조합', merged)
for t in ('ls', 'db', 'sa', 'cb'):
    o = {r['seg'] + r['m']: [[x['v'], x['w'], x['a'], x['c'], x['d'], x['p']] for x in r['rows']] for r in VR if r['type'] == t}
    open(f'{ROOT}/docs/js/builds-{t}.js', 'w', encoding='utf-8').write(f'(window.MHWB=window.MHWB||{{}}).{t}=' + json.dumps(o, separators=(',', ':')) + ';\n')
    print('builds', t, sum(map(len, o.values())), '개', os.path.getsize(f'{ROOT}/docs/js/builds-{t}.js') // 1024, 'KB')
print('data.js', os.path.getsize(f'{ROOT}/docs/js/data.js') // 1024, 'KB', len(lo), 'loadouts')
