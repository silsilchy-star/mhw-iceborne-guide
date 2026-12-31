#!/usr/bin/env python3
"""사이트 자료가 원자료에서 지금 다시 만든 것과 같은지 본다. source/나 tools/만 고치고 다시 만들지 않았거나 docs/js를 손으로 고치면 여기서 걸린다.
저장소는 건드리지 않고 임시 폴더에 복사해 만든다"""
import json, os, shutil, subprocess, sys, tempfile
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); bad = 0
data = lambda p: json.loads(open(p, encoding='utf-8').read().split('=', 1)[1].rstrip().rstrip(';'))
with tempfile.TemporaryDirectory() as d:
    for n in ('source', 'tools', 'docs/js'): shutil.copytree(f'{ROOT}/{n}', f'{d}/{n}', ignore=shutil.ignore_patterns('__pycache__', 'node_modules'))
    os.mkdir(f'{d}/build')
    for n in ('loadouts', 'variants', 'universal', 'boss'):  # 계산 결과는 크므로 잇기만 한다. base와 issues는 새로 만든다
        if not os.path.exists(f'{ROOT}/build/{n}.json'): print(f'FAIL build/{n}.json이 없음. README의 「다시 만들기」 순서로 먼저 계산'); sys.exit(1)
        os.symlink(f'{ROOT}/build/{n}.json', f'{d}/build/{n}.json')
    for n in ('build_base', 'build_site'):
        o = subprocess.run([sys.executable, f'{d}/tools/{n}.py'], capture_output=True, text=True, cwd=d)
        if o.returncode: print('FAIL', n, o.stderr[-400:]); sys.exit(1)
    a, b = data(f'{ROOT}/docs/js/data.js'), data(f'{d}/docs/js/data.js'); a['meta'].pop('built'); b['meta'].pop('built')
    for k in sorted(set(a) | set(b)):
        if a.get(k) != b.get(k):
            bad += 1; x, y = a.get(k), b.get(k); w = next((f'{p.get("ko") or p.get("id") if isinstance(p, dict) else i}' for i, (p, q) in enumerate(zip(x, y)) if p != q), '건수') if isinstance(x, list) and isinstance(y, list) else ''
            print('FAIL 다시 만들면 달라짐:', k, w)
    for n in sorted(os.listdir(f'{d}/docs/js')):
        if n != 'data.js' and open(f'{d}/docs/js/{n}', 'rb').read() != open(f'{ROOT}/docs/js/{n}', 'rb').read(): bad += 1; print('FAIL 다시 만들면 달라짐:', n)
print(f'다시 만든 자료와 비교, 다른 곳 {bad}'); sys.exit(1 if bad else 0)
