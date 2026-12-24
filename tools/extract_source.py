"""MHWorldData(MIT) 원본 CSV에서 이 수첩에 필요한 열(영·한)만 추려 source/에 저장한다.
사용: python3 -I tools/extract_source.py <MHWorldData/source_data 경로>"""
import csv, sys, os
S = sys.argv[1]; O = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'source')
WT = {'long-sword', 'dual-blades', 'switch-axe', 'charge-blade'}
def rd(p): return list(csv.DictReader(open(os.path.join(S, p), encoding='utf-8-sig')))
def wr(n, rows, cols):
    with open(os.path.join(O, n + '.csv'), 'w', encoding='utf-8', newline='') as f:
        w = csv.DictWriter(f, cols, extrasaction='ignore'); w.writeheader(); w.writerows(rows)
def cp(p, flt=None, drop=()):
    r = [x for x in rd(p) if flt is None or flt(x)]
    wr(os.path.basename(p)[:-4], r, [c for c in r[0] if c and c not in drop])
for p in ['skills/skill_base.csv','monsters/monster_base.csv','monsters/monster_rewards.csv','monsters/monster_ailments.csv',
          'monsters/monster_hitzones.csv','monsters/monster_weaknesses.csv','monsters/monster_habitats.csv',
          'decorations/decoration_base.csv','decorations/decoration_droprates.csv','items/item_base.csv','items/item_combination_list.csv',
          'armors/armor_base.csv','armors/armor_skills_ext.csv','armors/armor_craft_ext.csv','armors/armorset_bonus_base.csv','armors/armorset_base.csv',
          'quests/quest_base.csv','quests/quest_rewards.csv','quests/quest_monsters.csv','charms/charm_base.csv','charms/charm_craft.csv',
          'locations/location_items.csv','tools/tool_base.csv']: cp(p)
for p in ['weapons/weapon_base.csv','weapons/weapon_craft.csv','weapons/weapon_sharpness.csv']: cp(p, lambda x: x['weapon_type'] in WT)
import re
H = re.compile('[가-힣]')
def ko(v): return v if v and H.search(v) else ''
def tr(p, key='name_en', extra=()):
    rows = []
    for x in rd(p):
        if 'weapon_type' in x and x['weapon_type'] not in WT: continue
        y = {k: x[k] for k in ({key, 'name_en'} | set(extra)) if k in x}; y['name_ko'] = ko(x.get('name_ko', '')); rows.append(y)
    wr('ko_' + os.path.basename(p)[:-4].replace('_base_translations', '').replace('location_base','location'), rows, [key] + [c for c in rows[0] if c != key])
tr('skills/skill_base_translations.csv'); tr('monsters/monster_base_translations.csv'); tr('weapons/weapon_base_translations.csv', extra=('weapon_type',))
tr('decorations/decoration_base_translations.csv'); tr('items/item_base_translations.csv'); tr('armors/armorset_base_translations.csv')
tr('armors/armorset_bonus_base_translations.csv'); tr('armors/armor_base_translations.csv'); tr('charms/charm_base_translations.csv')
tr('tools/tool_base_translations.csv'); tr('locations/location_base.csv')
rows = []
for x in rd('quests/quest_base_translations.csv'):
    n, o, st = ko(x['name_ko']), ko(x['objective_ko']), ''
    if x['id'] == '1102':  # 원본 CSV에서 열이 한 칸 밀린 행: 이름=objective_ko, 목표=description_ko
        n, o, st = x['objective_ko'], x['description_ko'], 'shifted'
    rows.append({'id': x['id'], 'name_en': x['name_en'], 'objective_en': x['objective_en'], 'name_ko': n, 'objective_ko': o, 'note': st})
wr('ko_quest', rows, ['id','name_en','objective_en','name_ko','objective_ko','note'])
rows = [{'name_en': x['base_name_en'], 'level': x['level'], 'ko': ko(x['description_ko']), 'en': x['description_en']} for x in rd('skills/skill_levels.csv')]
wr('skill_levels', rows, ['name_en','level','ko','en'])
