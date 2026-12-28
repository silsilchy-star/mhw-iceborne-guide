#!/usr/bin/env python3
"""대조 도구가 정말 잡아내는지 확인한다. 표마다 값 하나를 일부러 틀리게 한 복사본을 만들어 tools/audit_source.py에 넣고, 그 표에서 걸리는지 본다"""
import json, os, re, subprocess, sys, tempfile
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); from concurrent.futures import ThreadPoolExecutor
h, b = open(f'{ROOT}/docs/js/data.js', encoding='utf-8').read().split('=', 1); b = b.rstrip().rstrip(';'); D = json.loads(b)
f = lambda D, k, n: next(x for x in D[k] if x['ko'] == n)
def cut(kind):
    def go(D): i = next(i for i in D['items'][100:] if any(s[0] == kind for s in i['src'])); i['src'] = [s for s in i['src'] if s[0] != kind]
    return go
def setv(k, n, *path):
    def go(D):
        x = f(D, k, n)
        for p in path[:-1]: x = x[p]
        x[path[-1]] = x[path[-1]] + 1 if isinstance(x[path[-1]], int) else [] if isinstance(x[path[-1]], list) else None
    return go
def mix(D): D['mix'].pop(50)
C = {'monster_rewards': cut('m'), 'quest_rewards': cut('q'), 'location_items': cut('l'), 'item_base': cut('b'), 'item_combination_list': mix, 'skill_levels': setv('skills', '공격', 'lv'), 'armorset_bonus_base': lambda D: D['bonuses'][5].update(eff=[]),
     'armor_base': setv('armor', '가론암', 'res', 0), 'armor_skills': setv('armor', '가론암', 'sk'), 'armor_craft': setv('armor', '가론암', 'craft', 0, 1), 'charm_base': setv('charms', '조금먹기의 호석', 'sk', 0, 1), 'charm_craft': setv('charms', '조금먹기의 호석', 'craft', 'create', 0, 1),
     'decoration_base': setv('decos', '잠복주Ⅲ【4】', 'slot'), 'weapon_base': setv('weapons', '트윈플레임', 'el', 0, 1), 'weapon_craft': setv('weapons', '다크시미터Ⅱ', 'craft', 'upgrade', 0, 1), 'weapon_sharpness': setv('weapons', '다크시미터Ⅱ', 'sharp', 2),
     'monster_hitzones': setv('monsters', '켈비', 'hz'), 'monster_weaknesses': setv('monsters', '리오레우스', 'weak'), 'quest_base': lambda D: D['quests'][60].update(zenny=1), 'quest_monsters': lambda D: D['quests'][60].update(goals=[])}
def run(kv):
    t, go = kv; X = json.loads(b); go(X)
    with tempfile.TemporaryDirectory() as d:
        p = d + '/data.js'; open(p, 'w', encoding='utf-8').write(h + '=' + json.dumps(X, ensure_ascii=False)); o = subprocess.run([sys.executable, f'{ROOT}/tools/audit_source.py', p], capture_output=True, text=True)
    return t, o.returncode == 1 and bool(re.search(rf'^FAIL {t}:', o.stdout, re.M)), (o.stderr or o.stdout)[-200:]
bad = 0
for t, ok, x in ThreadPoolExecutor(3).map(run, C.items()):
    print(('ok   ' if ok else 'FAIL ') + '틀린 값을 잡아냄: ' + t + ('' if ok else ' :: ' + x)); bad += not ok
print(f'{len(C) - bad}/{len(C)} 통과'); sys.exit(1 if bad else 0)
