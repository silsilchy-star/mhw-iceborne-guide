"""MHWorldDatabase(MIT)의 무기 종류와 방어구 부위 벡터 → docs/js/type-icons.js. 사용: python3 tools/type_icons.py <MHWorldDatabase 저장소 경로>"""
import json, os, re, subprocess, sys
REV = '1c7b972f29161e618c2019f260958e02bcdb2cf4'
SRC = {'ls': 'longsword', 'db': 'dual_blades', 'sa': 'switch_axe', 'cb': 'charge_blade', 'head': 'head', 'chest': 'chest', 'arms': 'arm', 'waist': 'waist', 'legs': 'leg', 'charm': 'charm'}
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); out = {}
for k, n in SRC.items():
    x = subprocess.run(['git', '-C', sys.argv[1], 'show', f'HEAD:app/src/main/res/xml/ic_equipment_{n}_base.xml'], capture_output=True, text=True, check=True).stdout
    assert re.search(r'viewportWidth="512"', x), n
    h = ''
    for p in re.findall(r'<path\b(.*?)/>', x, re.S):
        a = dict(re.findall(r'android:(\w+)="([^"]*)"', p)); c = a.get('fillColor', '#000000').upper()
        # 흰 부분(base)은 등급색을 받는다. 나머지는 원래 색 그대로
        f = 'var(--rc,#f3e3a8)' if a.get('name') == 'base' or c in ('#FFFFFF', '#FFFFFFFF') else c.lower()
        h += f'<path fill="{f}"' + (' fill-rule="evenodd"' if a.get('fillType') == 'evenOdd' else '') + f' d="{a["pathData"]}"/>'
    assert h.count('var(--rc') >= 1, n
    out[k] = h
open(f'{R}/docs/js/type-icons.js', 'w', encoding='utf-8').write('// 무기 종류와 부위 아이콘: MHWorldDatabase (MIT, docs/licenses/MHWorldDatabase.txt). --rc에 등급색을 넣는다.\nwindow.TypeIcon=' + json.dumps(out, separators=(',', ':')) + ';\nwindow.typeIcon=function(k,rc){return \'<svg class="tic" viewBox="0 0 512 512" aria-hidden="true" focusable="false"\'+(rc?\' style="--rc:\'+rc+\'"\':\'\')+\'>\'+window.TypeIcon[k]+\'</svg>\'};\n')
print({k: len(v) for k, v in out.items()})
