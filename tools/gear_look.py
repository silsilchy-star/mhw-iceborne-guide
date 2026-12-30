"""덧입는 장비의 전신 사진을 같은 모습의 방어구 세트에 연결한다. 결과: source/gear_look.json
부위 그림을 칸마다 비교해 모든 부위의 평균 차이가 1.5 미만일 때만 같은 모습으로 본다(다른 모습은 4 이상).
부위 그림이 없는 세트는 NAME에 적은 같은 이름의 의상만 쓴다. 이 도구 다음에 build_layered.py를 실행한다."""
import json, os
import numpy as np
from PIL import Image
R = os.path.join(os.path.dirname(__file__), '..'); P = lambda *a: os.path.join(R, *a)
def js(p): t = open(P(p), encoding='utf8').read(); return json.loads(t[t.index('{'):t.rindex('}') + 1])
D, L, G = js('docs/js/data.js'), js('docs/js/layered-data.js')['list'], js('docs/js/guide-art.js')
# 세트 영어 이름: 의상 일본어 이름
NAME = {'Ryu': 'リュウ', 'Ryu α': 'リュウ', 'Sakura α': 'さくら', 'Geralt α': 'ゲラルト', 'Ciri α': 'シリ', 'Buff Body α+': 'マッスルα', 'Leon α+': 'レオン', 'Claire α+': 'クレア',
        'Aloy α': 'アーロイ', 'Aloy γ': 'アーロイ', 'Banuk α+': 'バヌーク', 'Origin': 'オリジン', 'Guardian α': 'ガーディアン', 'Acrobat Earrings α+': '身軽さの耳飾り', 'Showman Earrings α+': '陽動の耳飾り'}
LIMIT, sheets = 1.5, {}
def cell(i):
    g = G.get(i)
    if not g or not g[0].startswith('armor'): return None
    if g[0] not in sheets: sheets[g[0]] = Image.open(P('docs/art', g[0] + '.webp')).convert('RGB')
    x, y = g[1] % 8 * 96, g[1] // 8 * 96
    return np.asarray(sheets[g[0]].crop((x, y, x + 96, y + 96)), dtype=float)
def main():
    parts = {}
    for a in D['armor']: parts.setdefault(a['set'], {})[a['part']] = cell(a['id'])
    looks = [(o, {p: cell(i) for p, i in o['p'].items()}) for o in L if o['p']]
    linked, ja, out = {o['set'] for o in L if o['set']}, {o['ja'] for o in L}, {}
    for s in D['sets']:
        if s['id'] in linked: continue
        if s['en'] in NAME:
            assert NAME[s['en']] in ja, s['en']
            out[s['id']] = dict(ko=s['ko'], ja=NAME[s['en']], by='name'); continue
        best = None
        for o, q in looks:
            d = [float(np.abs(parts[s['id']][p] - q[p]).mean()) for p in q if q[p] is not None and parts.get(s['id'], {}).get(p) is not None]
            if d and max(d) < LIMIT and (not best or sum(d) / len(d) < best[0]): best = (sum(d) / len(d), max(d), len(d), o['ja'])
        if best: out[s['id']] = dict(ko=s['ko'], ja=best[3], by='art', parts=best[2], diff=round(best[1], 2))
    return out, [s['ko'] for s in D['sets'] if s['id'] not in linked and s['id'] not in out]
if __name__ == '__main__':
    out, rest = main()
    json.dump(out, open(P('source/gear_look.json'), 'w', encoding='utf8'), ensure_ascii=False, indent=1); print(len(out), '세트 연결, 남음', len(rest), rest)
