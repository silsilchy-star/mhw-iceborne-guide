"""덧입는 장비 자료와 전신 그림을 만든다.

source/layered.json(이름, 소재, 출처)을 docs/js/data.js와 이어 docs/js/layered-data.js를 쓰고,
이미 저장소에 있는 방어구 부위 그림(docs/art/armor*.webp)을 머리부터 다리까지 이어 붙여
docs/art/layered*.webp를 쓴다. 새로 받는 그림은 없다. build_site.py 뒤에 실행한다."""
import json, os, sys, glob
import numpy as np, cv2
sys.path.insert(0, os.path.dirname(__file__)); import ranks
R = os.path.join(os.path.dirname(__file__), '..'); P = lambda *a: os.path.join(R, *a)
def js(p): t = open(P(p), encoding='utf8').read(); return json.loads(t[t.index('{'):t.rindex('}') + 1])
D, G, L = js('docs/js/data.js'), js('docs/js/guide-art.js'), json.load(open(P('source/layered.json'), encoding='utf8'))['list']
PO = ['head', 'chest', 'arms', 'waist', 'legs']; I = {i['id']: i for i in D['items']}; Q = {q['id']: q for q in D['quests']}
SETS = {}
for a in D['armor']: SETS.setdefault(a['set'], {})[a['part']] = a['id']
ranks.apply(dict(D, weapons=[], charms=[], armor=[]), P('source/ranks.json'), {q['id']: q['ev'] for q in D['quests'] if q.get('ev')})
IR = ranks.apply.items

# ── 전신 그림
BG = np.array([37, 37, 37]); K = 1.5; W, H = 100, 215; COL, ROW = 5, 4; sheet = {}
def key(c):
    """불투명한 시트는 바탕색을 지워 투명하게 만든다."""
    if c.shape[2] == 4:
        if (c[:, :, 3] < 200).mean() > .05: return c
        c = c[:, :, :3]
    d = np.abs(c.astype(int) - BG).max(2) < 9
    n, l = cv2.connectedComponents(d.astype(np.uint8), connectivity=4)
    ed = set(l[0]) | set(l[-1]) | set(l[:, 0]) | set(l[:, -1]); cnt = np.bincount(l.ravel()); m = np.zeros(d.shape, np.uint8)
    for k in range(1, n):
        if k in ed or cnt[k] > 25: m[l == k] = 1
    a = cv2.GaussianBlur(cv2.erode((255 * (1 - m)).astype(np.uint8), np.ones((2, 2), np.uint8)), (3, 3), .6)
    return np.dstack([c, a])
def part(aid, g):
    s, i = G[aid]
    if not s.startswith('armor'): return None  # 그림이 없는 부위
    if s not in sheet: sheet[s] = cv2.imread(P('docs/art/%s.webp' % s), -1)
    c = key(sheet[s][i // 8 * 96:i // 8 * 96 + 96, i % 8 * 96 + g * 48:i % 8 * 96 + g * 48 + 48]); a = c[:, :, 3] > 40
    y, x = np.where(a.any(1))[0], np.where(a.any(0))[0]
    return c[y[0]:y[-1] + 1, x[0]:x[-1] + 1] if len(y) else None
def body(cv):
    """부위 사이 틈과 비어 있는 부위에 보이는 마네킹."""
    S = 4; m = np.zeros((int(H * K) * S, int(W * K) * S), np.uint8); k = K * S; p = lambda *a: tuple(int(v * k) for v in a)
    cv2.ellipse(m, p(50, 38), p(9.5, 13), 0, 0, 360, 255, -1); cv2.rectangle(m, p(45.5, 46), p(54.5, 60), 255, -1)
    cv2.fillPoly(m, [np.array([p(*q) for q in [(50, 54), (69, 61), (71, 72), (63, 92), (65, 112), (64, 160), (60, 206), (54, 206), (51, 122), (49, 122), (46, 206), (40, 206), (36, 160), (35, 112), (37, 92), (29, 72), (31, 61)]])], 255)
    for s in (-1, 1): cv2.line(m, p(50 + s * 20, 66), p(50 + s * 25, 118), 255, int(8.5 * k))
    a = cv2.resize(m, (cv.shape[1], cv.shape[0]), interpolation=cv2.INTER_AREA).astype(np.float32) / 255
    cv[:, :, :3] = np.array([92, 98, 96]); cv[:, :, 3] = a
def figure(parts, g):
    w, h = int(W * K), int(H * K); cv = np.zeros((h, w, 4), np.float32); body(cv)
    def put(p, s, cx, top=None, bot=None, flip=False, reach=None):
        if p not in parts: return None
        c = part(parts[p], g)
        if c is None: return None
        if reach: s = min(s * 1.25, max(s, (reach - top) / c.shape[0]))  # 아래 부위와 닿을 만큼 늘린다
        if flip: c = c[:, ::-1]
        nw, nh = max(1, round(c.shape[1] * s * K)), max(1, round(c.shape[0] * s * K)); c = cv2.resize(c, (nw, nh), interpolation=cv2.INTER_CUBIC if s * K > 1 else cv2.INTER_AREA).astype(np.float32)
        y = round(top * K) if top is not None else round(bot * K) - nh; x = round(cx * K - nw / 2)
        y0, y1, x0, x1 = max(0, -y), min(nh, h - y), max(0, -x), min(nw, w - x)
        s_ = c[y0:y1, x0:x1]; a = np.clip(s_[:, :, 3:4] / 255, 0, 1); t = cv[y + y0:y + y1, x + x0:x + x1]; ta = t[:, :, 3:4]; oa = a + ta * (1 - a)
        t[:, :, :3] = np.where(oa > 0, (s_[:, :, :3] * a + t[:, :, :3] * ta * (1 - a)) / np.maximum(oa, 1e-4), 0); t[:, :, 3:4] = oa
        return y / K, (y + nh) / K
    put('legs', 1.17, 50, bot=212); put('arms', .65, 24, top=66); put('arms', .65, 76, top=66, flip=True)
    put('waist', .9, 50, top=98); put('chest', 1.04, 50, top=44, reach=107); put('head', .65, 50, bot=57)
    return np.dstack([np.clip(cv[:, :, :3], 0, 255), np.clip(cv[:, :, 3], 0, 1) * 255]).astype(np.uint8)

for f in glob.glob(P('docs/art/layered*.webp')): os.remove(f)
out, figs = [], []
for n, e in enumerate(L):
    ps = {p: SETS[e['set']][p] for p in (e.get('parts') or PO) if p in SETS.get(e['set'], {})} if e['set'] else {}
    r = [Q[q]['rk'][0] for q in e['q'] if Q[q].get('rk')]; un = 0
    for m in e['mats']:
        v = IR.get(m.get('i'))
        if v: r.append(v[0])
        elif not e['q']: un = 1
    if e['grp'][2:] == 'gear': r.append(1024)
    o = dict(id='y%d' % (n + 1), ko=e['ko'], ja=e['ja'], kv=e['kv'], g=e['grp'], set=e['set'], p=ps, m=[[m.get('i') or ('' if 'ja' in m else None), m['n']] + ([m.get('ja') or m['k']] if not m.get('i') else []) for m in e['mats']], q=e['q'], rk=max(r) if r else None, rp=e['rp'], chk=e['chk'], gw=e['gw'], g8=e['g8'])
    if un: o['un'] = 1
    if e.get('parts') and not ps: o['ho'] = e['parts']
    for k in ('note', 'one', 'altsrc', 'alias'):
        if e.get(k): o[k] = e[k]
    if e.get('alt'): o['alt'] = [[m.get('i') or ('' if 'ja' in m else None), m['n']] + ([m.get('ja') or m['k']] if not m.get('i') else []) for m in e['alt']]
    no = [p for p in ps if not G[ps[p]][0].startswith('armor')]
    if no: o['no'] = no
    if len(no) < len(ps): o['f'] = len(figs); figs.append([figure(ps, 0), figure(ps, 1)])
    out.append(o)
w, h = int(W * K), int(H * K); N = COL * ROW; tw, th = 48, 52; TC = 16
th_ = np.zeros((-(-len(figs) // TC) * th, TC * tw, 4), np.uint8)
for s in range(0, len(figs), N):
    im = np.zeros((ROW * h, COL * w * 2, 4), np.uint8)
    for j, (a, b) in enumerate(figs[s:s + N]): y, x = j // COL * h, j % COL * w * 2; im[y:y + h, x:x + w] = a; im[y:y + h, x + w:x + 2 * w] = b
    cv2.imwrite(P('docs/art/layered%d.webp' % (s // N)), im, [cv2.IMWRITE_WEBP_QUALITY, 82])
for j, (a, b) in enumerate(figs):
    t = cv2.resize(np.hstack([a, b]), (tw, round(h * tw / (2 * w))), interpolation=cv2.INTER_AREA); y, x = j // TC * th, j % TC * tw; th_[y:y + min(th, t.shape[0]), x:x + tw] = t[:th]
cv2.imwrite(P('docs/art/layered-t.webp'), th_, [cv2.IMWRITE_WEBP_QUALITY, 80])
json_ = json.dumps(dict(list=out, w=w, h=h, col=COL, row=ROW, tc=TC, n=len(figs)), ensure_ascii=False, separators=(',', ':'))
open(P('docs/js/layered-data.js'), 'w', encoding='utf8').write('window.MHWLAY=' + json_ + ';\n')
print(len(out), '종, 전신 그림', len(figs), '종,', sum(os.path.getsize(f) for f in glob.glob(P('docs/art/layered*.webp'))) // 1024, 'KB')
