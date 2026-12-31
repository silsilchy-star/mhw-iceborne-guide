#!/usr/bin/env python3
"""화면 파일의 주소 버전(?v=)을 맞춘다. 파일이 바뀌었는데 버전이 그대로면 방문자의 브라우저가 옛 파일을 계속 쓴다.
사용: python3 tools/versions.py          바뀐 파일의 버전을 올리고 source/asset_versions.json에 적는다 (docs/를 고친 뒤 마지막에)
      python3 tools/versions.py --check  올리지 않고 확인만 한다. 어긋나면 1로 끝난다"""
import hashlib, json, os, re, sys
ROOT = os.environ.get('MHW_ROOT') or os.path.dirname(os.path.dirname(os.path.abspath(__file__))); DOC = f'{ROOT}/docs'; REC = f'{ROOT}/source/asset_versions.json'; check = '--check' in sys.argv
rec = json.load(open(REC, encoding='utf-8')) if os.path.exists(REC) else {}; bad = []
rd = lambda p: open(f'{DOC}/{p}', encoding='utf-8', newline='').read()
sha = lambda ps: hashlib.sha256(b'\0'.join(open(f'{DOC}/{p}', 'rb').read() for p in ps)).hexdigest()[:16]
def up(v): m = re.search(r'\d+$', v); return v[:m.start()] + str(int(m[0]) + 1) if m else v + '2'
def one(host, find, files):  # host 안의 주소 find(버전은 묶음 1)가 가리키는 files
    s = rd(host); L = re.findall(find, s); k = files[0] if len(files) == 1 else files[0].split('-')[0] + '-*.js'
    if len(L) != 1: bad.append(f'{host}: {k} 주소가 {len(L)}번 나옴'); return
    v, h, old = L[0], sha(files), rec.get(k)
    if old and old[1] != h and old[0] == v:
        if check: bad.append(f'{k}: 내용이 바뀌었는데 버전이 그대로 {v}')
        else: n = up(v); m = re.search(find, s); s = s[:m.start(1)] + n + s[m.end(1):]; open(f'{DOC}/{host}', 'w', encoding='utf-8', newline='').write(s); print(f'{k} {v} → {n}'); v = n
    elif check and old != [v, h]: bad.append(f'{k}: 기록이 옛것. python3 tools/versions.py를 실행')
    rec[k] = [v, h]
A = 'js/app.js'  # app.js가 부르는 파일부터 맞춰야 app.js의 버전도 함께 오른다
one(A, r"'js/builds-' \+ w \+ '\.js\?v=([\w.]+)'", [f'js/builds-{w}.js' for w in ('cb', 'db', 'ls', 'sa')])
for f in ('css/bot.css', 'js/bot.js'): one(A, re.escape(f) + r'\?v=([\w.]+)', [f])
html = rd('index.html'); used = re.findall(r'(?:src|href)="((?:js|css|fonts)/[^"?]+\.(?:js|css))(\?v=[\w.]+)?"', html)
bad += [f'index.html: {f}에 버전이 없음' for f, v in used if not v]
for f, v in used:
    if v: one('index.html', r'(?:src|href)="' + re.escape(f) + r'\?v=([\w.]+)"', [f])
known = {f for f, _ in used} | {'css/bot.css', 'js/bot.js'} | {f'js/builds-{w}.js' for w in ('cb', 'db', 'ls', 'sa')}
bad += [f'{d}/{f}: 어디에서도 부르지 않는 파일' for d in ('js', 'css') for f in sorted(os.listdir(f'{DOC}/{d}')) if f.endswith(('.js', '.css')) and f'{d}/{f}' not in known]
if not check: open(REC, 'w', encoding='utf-8').write(json.dumps(rec, ensure_ascii=False, indent=1) + '\n')
print('\n'.join('FAIL ' + b for b in bad) or f'화면 파일 {len(rec)}개의 버전이 내용과 맞음'); sys.exit(1 if bad else 0)
