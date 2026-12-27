# 월드맵 자료 생성: source/maps.json + 소재 이름 + 서식 구역 -> docs/js/maps.js
import csv, json, re
from pathlib import Path
R = Path(__file__).resolve().parent.parent
S = json.loads((R / 'source/maps.json').read_text(encoding='utf8'))
D = json.loads(re.search(r'=\s*(\{.*\})', (R / 'docs/js/data.js').read_text(encoding='utf8'), re.S).group(1))
KO = {r['name_en']: r['name_ko'] for r in csv.DictReader(open(R / 'source/ko_item.csv', encoding='utf8')) if r['name_ko']}
IID = {i['en']: i['id'] for i in D['items'] if i['en']}
LID = {i['ko']: i['id'] for i in D['items'] if i.get('life')}
MID = {m['en']: m['id'] for m in D['monsters']}
LOC = {l['id']: l for l in D['locs']}
G = lambda s: [x.strip() for x in s.split(',')]
CAT = {
    'herb': G('Herb,Antidote Herb,Flowfern,Ivy,Fire Herb,Sleep Herb,Snow Herb,Gloamgrass Bud'),
    'nut': G("Needleberry,Latchberry,Blastnut,Dragonstrike Nut,Slashberry,Bomberry,Flamenut,Blazenut,Smokenut,Nulberry,Adamant Seed,Might Seed,Dragonfell Berry,Hot Pepper"),
    'mush': G("Blue Mushroom,Parashroom,Nitroshroom,Exciteshroom,Toadstool,Mandragora,Chillshroom,Devil's Blight"),
    'bug': G('Bitterbug,Thunderbug,Flashbug,Godbug,Baitbug'), 'honey': ['Honey'], 'web': ['Spider Web'],
    'bone': G('Ancient Bone,Thick Bone,Dragonbone Artifact,Monster Bone S,Quality Bone,Dragonbone Relic,Boulder Bone,Coral Bone,Sturdy Bone,Warped Bone,Brutal Bone,Unknown Skull,Frozen Bone,Wicked Fossil,Legendary Fossil,Forgotten Fossil,Mystical Fossil'),
    'spec': G('Sunbloom,Shinebloom,Goldbloom,Dragonbloom,Exquisite Shroomcap,Gourmet Shroomcap,Spirit Shroomcap,Moonlit Mushroom,Jewel Cactus,Bauble Cactus,Kingly Cactus,Hardfruit,Rockfruit,Wildfruit,Divineapple,Choice Abalone,Precious Abalone,Violet Abalone,Super Abalone,Deep Pearl,Light Pearl,Innocent Pearl,Platinum Pearl,Elysian Fruit,Underground Fruit,Tainted Fruit,Heavenberry,Blue Beryl,Abyssal Beryl,True Beryl,Gaia Amber,Dragonvein Amber,Ancient Amber,Noahstone,Twilight Stone,Young Butterbur,Exquisite Butterbur,Millennium Butterbur,Snowpeak Icebloom,Icebloom,Moonlight Icebloom,Petalcryst,Snow White'),
    'fish': G('Whetfish Fin,Whetfish Fin+,Sushifish Scale,Great Sushifish Scale,Burst Arowana Scale,Great Burst Arowana Scale,Bomb Arowana Scale,Great Bomb Arowana Scale,Gunpowderfish Scale,Great Gunpowderfish Scale'),
    'etc': ['Dung', 'Antidote', 'Hard Armor Sphere'],
}
WHERE = {e: c for c, l in CAT.items() for e in l}
items, index = [], {}
EGG = {'?飛竜の卵': '비룡의 알', '?草食竜の卵': '초식룡의 알'}
def item(e, life=False):
    if (e, life) in index: return index[e, life]
    if life: c, ko, en = ('fish' if e[0] == '~' else 'life'), e.lstrip('~'), ''
    elif e[0] == '*': c, ko, en = 'ammo', e[1:], ''
    elif e[0] == '!': c, ko, en = 'spec', EGG.get(e[1:], e[1:]), ''
    else:
        c, ko, en = WHERE.get(e, 'ore'), KO.get(e, '?' + e), e
    index[e, life] = len(items)
    items.append([ko, c, LID.get(ko, 0) if life else IID.get(en, 0), en])
    return index[e, life]
# 지점 기호 -> 이 지점에서 나올 수 있는 이름(구역 목록에 있는 것만 남긴다)
PT = {'Hg': ['Herb'], 'Hb': ['Antidote Herb'], 'Hf': ['Flowfern'], 'Hi': ['Ivy'], 'Ho': ['Fire Herb'], 'Hc': ['Sleep Herb'], 'Hs': ['Snow Herb'], 'Kn': ['Needleberry'], 'Kb': ['Latchberry'],
      'Kt': ['Blastnut', 'Dragonstrike Nut'], 'Kd': ['Dragonstrike Nut'], 'Ks': ['Slashberry'], 'Kr': ['Bomberry'], 'Sf': ['Flamenut', 'Blazenut', 'Smokenut'], 'Sn': ['Nulberry'], 'Ss': ['Smokenut', 'Flamenut'],
      'Sa': ['Adamant Seed'], 'Sm': ['Might Seed', 'Dragonfell Berry'], 'Sd': ['Dragonfell Berry'], 'Mb': ['Blue Mushroom'], 'Mp': ['Parashroom'], 'Mn': ['Nitroshroom', "Devil's Blight"], 'Me': ['Exciteshroom'],
      'Mt': ['Toadstool'], 'Mm': ['Mandragora'], 'Mc': ['Chillshroom'], 'Md': ["Devil's Blight", 'Nitroshroom'], 'Bt': ['Thunderbug'], 'Bb': ['Bitterbug'], 'Bf': ['Flashbug'], 'Bg': ['Godbug'], 'bt': ['Baitbug'],
      'hn': ['Honey'], 'wb': ['Spider Web'], 'st': ['*돌멩이'], 'fr': ['*부싯돌'], 'ri': ['*짱돌열매'], 'sc': ['*펑펑호두'], 'br': ['*발광이끼'], 'wt': ['*물가이끼'], 'sp': ['*?Sporepuff'], 'pc': ['*?Poisoncup'], 'hd': ['*?Vitalily']}
LIFE = {'fl': ['섬광 날개벌레'], 'vg': ['회복 꿀벌레', '대회복 꿀벌레'], 'pt': ['마비가스 두꺼비']}
# 종류만 확인한 지점: 소재는 구역 목록에서 후보를 보여 준다
KIND = {'pl': 'plant', 'bx': 'bug', 'lx': 'life', 'fx': 'fish'}
PLANT = ('herb', 'nut', 'mush', 'honey', 'web')
ALLOF = {'or': 'ore', 'bo': 'bone', 'sq': 'spec', 'eg': 'spec'}
def zones(t, last):
    t, o = t.replace('～', '~').replace('〜', '~'), []
    for p in t.split(','):
        if '~' in p:
            a, b = p.split('~'); a, b = int(a), int(b) if b else None
            o += [a] if b is None else list(range(min(a, b), max(a, b) + 1))
        elif p.strip(): o.append(int(p))
    return sorted(set(o))
HAB = {}
for r in csv.DictReader(open(R / 'source/monster_habitats.csv', encoding='utf8')):
    l = next(k for k, v in LOC.items() if v['en'] == r['map_en'])
    mv = '2~11,12' if r['move_area'] == '2～,11,12' else r['move_area']  # 원자료 표기 누락: 고대수의 숲 행과 같은 범위로 읽는다
    if r['base_name_en'] in MID: HAB.setdefault(l, {})[MID[r['base_name_en']]] = [zones(r['start_area'], 0), zones(mv, 0), zones(r['rest_area'], 0)]
for en, f in json.load(open(R / 'source/habitat.json', encoding='utf8'))['list'].items():  # 원자료에 없는 몬스터(아이스본 등)는 휴식처만 채우고, 있는 몬스터는 휴식처를 대조한 값으로 맞춘다
    for k, v in f.items():
        l = next(i for i, x in LOC.items() if x['en'] == k)
        h = HAB.setdefault(l, {}); a = h.get(MID[en])
        if a: a[2] = v['rest']
        elif v['rest']: h[MID[en]] = [[], [], v['rest']]
NAME = {'lower': '하층', 'middle': '중층', 'upper': '상층'}
out = {'fields': [], 'items': items}
for l, F in S['fields'].items():
    g = {}
    for z, a in F.get('gather', {}).items():
        g[z] = {k: sorted(item(e, k == 'life') for e in v) for k, v in a.items() if (l, k) != ('l5', 'LR')}  # 용결정의 땅은 상위부터
    f = {'id': l, 'layers': [], 'camps': F['camps'], 'gather': g, 'hab': HAB.get(l, {})}
    for L in F['layers']:
        ps = []
        for c, x, y, z in L.get('pts', []):
            a = g.get(str(z), {}); have = {i for k in ('LR', 'HR', 'MR') for i in a.get(k, [])}
            if c in KIND:
                cat = KIND[c]; ids = [i for i in sorted(have) if items[i][1] in (PLANT if c == 'pl' else (cat,))] if c in ('pl', 'bx') else []
            elif c in ALLOF:
                cat = ALLOF[c]; ids = [] if c in ('or', 'bo') else [i for i in sorted(have) if items[i][1] == 'spec' and (('알' in items[i][0]) == (c == 'eg'))]
            elif c in LIFE:
                cat = 'life'; have = set(a.get('life', [])); ids = [i for i in (item(e, True) for e in LIFE[c]) if i in have] or [item(LIFE[c][0], True)]
            else:
                ids = [i for i in (item(e) for e in PT[c]) if i in have][:1] or [item(PT[c][0])]; cat = items[ids[0]][1]
            ps.append([cat, x, y, z, ids])
        f['layers'].append({'id': L['id'], 'ko': NAME[L['id']], 'box': L['box'], 'base': L['base'], 'z': L['zones'], 'pts': ps})
    out['fields'].append(f)
out['guiding'] = {r: {n: {MID[e]: v for e, v in a.items()} for n, a in lv.items()} for r, lv in S['guiding'].items()}
out['src'] = S.get('src', {})
bad = [i for i in items if i[0].startswith('?') and i[3]]
assert not bad, bad
(R / 'docs/js/maps.js').write_text('window.MHWMAP=' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n', encoding='utf8')
print('구역', sum(len(L['z']) for f in out['fields'] for L in f['layers']), '지점', sum(len(L['pts']) for f in out['fields'] for L in f['layers']), '이름', len(items))
