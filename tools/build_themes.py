"""화면 테마를 만든다. 사냥터 일곱 곳과 별밤. css의 색 값을 var(--역할+색, 원래 색)으로 감싸고 테마별 값을 docs/css/themes.css에 쓴다.
색은 OKLCH(사람이 느끼는 명도, 채도, 색상)로 계산한다. 밝은 테마는 명도를 그대로 두고 색상만 돌려 대비를 지킨다.
어두운 테마는 밝은 바탕과 어두운 글자의 명도를 함께 뒤집는다. 경고, 속성, 등급처럼 뜻이 있는 색은 색상을 바꾸지 않는다.
css를 고친 뒤 다시 실행하면 된다(여러 번 실행해도 결과가 같다). --check는 고칠 것이 있으면 실패한다."""
import glob, math, os, re, sys
R = os.path.join(os.path.dirname(__file__), '..', 'docs', 'css')
# h 메뉴와 바탕 색상, a 강조색, h2 어두운 메뉴 위의 강조, h3 막대그래프, n 종이색의 색상, c 채도 배율, m 안내 상자, s 옅은 강조 바탕(없으면 h), g 실루엣(없으면 h)
# a, h2의 기준은 게임의 사냥터 아이콘 색(OKLCH 색상각: 숲 120~140, 황야 80, 육산호 260~280, 골짜기 320, 용결정 20, 극한지 260, 인도하는 땅 80)과 지형의 특징이다
THEMES = {
    'forest': dict(h=145, a=140, h2=112, h3=165, n=118, c=1.1, m=105),    # 이끼, 잎, 나뭇잎 사이 햇빛
    'desert': dict(h=48, a=42, h2=195, h3=240, n=78, c=1.45, m=88, g=62),       # 붉은 흙, 모래, 늪의 물빛
    'coral': dict(h=285, a=5, h2=350, h3=275, n=340, c=1.1, m=210, g=5),       # 남보라 바다, 분홍 산호, 옅은 하늘
    'vale': dict(h=325, a=28, h2=112, h3=60, n=92, c=1.5, m=112, s=100, g=72),         # 자주색 어둠, 마른 피, 산성 늪, 뼈
    'crystal': dict(h=28, a=52, h2=225, h3=225, n=50, c=.8, dark=1),      # 현무암, 용암, 푸른 용결정
    'snow': dict(h=250, a=250, h2=218, h3=240, n=240, c=1.0, m=75),       # 얼음, 눈 그림자, 온천
    'guide': dict(h=205, a=70, h2=88, h3=300, n=100, c=1.0, m=88),        # 바다, 금빛 땅, 다섯 지대
    'night': dict(h=258, a=82, h2=82, h3=70, n=258, c=0.8, dark=1),       # 밤하늘, 모닥불
}
DARK = [k for k, t in THEMES.items() if t.get('dark')]
SKIP = re.compile(r'\.(evb|bd[a-z0-9]*|mf-|mstage|mworld|mz|mp(?![a-z])|mdot|mk(?![a-z])|mland|c-camp|mm|mapped|map-clean|mleg|gp-|yth|yfig|yshot|c\d)\b|\.mf-')
KEEP = re.compile(r'\.e\d|\.ok|\.sure|\.gr\b')
# 색 변수로 바꿀 수 없는 그림: 검은 선 아이콘은 뒤집고, 밝은 종이 게시판은 조금 어둡게
EXTRA = [x % k for k in DARK for x in (':root[data-theme=%s] :is(#sheet .x,.searchin) .tile>img{filter:invert(1)}', ':root[data-theme=%s] .evb{filter:brightness(.86)}')]
HEX = r'#[0-9a-fA-F]{8}\b|#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3,4}\b'

def split(h):
    h = h.lstrip('#').lower()
    if len(h) < 5: h = ''.join(c * 2 for c in h)
    return h[:6], h[6:]
def lch(h):
    r, g, b = (int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)); r, g, b = (x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in (r, g, b))
    l, m, s = (x ** (1 / 3) for x in (.4122214708 * r + .5363325363 * g + .0514459929 * b, .2119034982 * r + .6806995451 * g + .1073969566 * b, .0883024619 * r + .2817188376 * g + .6299787005 * b))
    L, A, B = .2104542553 * l + .793617785 * m - .0040720468 * s, 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, .0259040371 * l + .7827717662 * m - .808675766 * s
    return L, math.hypot(A, B), math.degrees(math.atan2(B, A)) % 360
def hexa(L, C, H):
    while True:  # 화면이 낼 수 없는 색은 채도만 낮춘다
        a, b = C * math.cos(math.radians(H)), C * math.sin(math.radians(H))
        l, m, s = (x ** 3 for x in (L + .3963377774 * a + .2158037573 * b, L - .1055613458 * a - .0638541728 * b, L - .0894841775 * a - 1.291485548 * b))
        v = (4.0767416621 * l - 3.3077115913 * m + .2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s, -.0041960863 * l - .7034186147 * m + 1.707614701 * s)
        if C <= 0 or all(-.0005 <= x <= 1.0005 for x in v): break
        C = max(0, C - .004)
    return '#' + ''.join('%02x' % round(255 * (12.92 * x if x <= .0031308 else 1.055 * x ** (1 / 2.4) - .055)) for x in (min(1, max(0, x)) for x in v))

def shift(h, role, t):
    """색 하나를 테마 색으로 바꾼다. role: b 바탕, t 글자, e 선, v 변수"""
    keep = role.endswith('k'); role = role[0]; L, C, H = lch(h)
    if keep: pass
    elif C < .035: H, C = t['n'] if L > .6 else t['h'], C * t['c'] + (.004 if L > .6 and L < .999 else 0)
    elif 60 <= H <= 135 and L > .72 and role in 'tev' : H = t['h2']
    elif 135 < H < 238 and C < .13: H = t['h2'] if L > .72 and role in 'tv' else t.get('s', t['h']) if role == 'b' and L > .85 else t['h']
    if L > .995 and role == 'b' and not t.get('dark'): L, C, H = .988, .007, t['n']
    if t.get('dark'):
        if role == 'b' and L >= .55: L, C = .235 + (1 - L) * .55, min(C, .055)
        elif role in 'tv' and L < .66: L = max(.76, .93 - L * .3); C = min(C, .11)
        elif role == 'e': L = .40 + (1 - L) * .25 if L > .6 else max(L, .5); C = min(C, .08)
    return hexa(L, C, H)

def core(t):
    """본문 색. 글자와 바탕의 대비를 먼저 정하고 색을 입힌다"""
    h, a, s, b, n, c = (t[k] for k in ('h', 'a', 'h2', 'h3', 'n', 'c'))
    if t.get('dark'):
        v = dict(bg=(.19, .018, h), paper=(.235, .02, h), soft=(.27, .022, h), ink=(.91, .012, n), sub=(.77, .018, n), line=(.38, .022, h), accent=(.82, .10, a), memo=(.33, .045, a),
                 ac2=(.32, .035, h), night=(.165, .022, h), tile=(.72, .02, h), bar=(.70, .10, b), ok=(.80, .12, 150))
        v.update({'s-accent': (.47, .08, a), 's-ink': (.42, .04, h), 's-ok': (.47, .1, 150), 's-wc': (.45, .06, h), 's-night': (.42, .04, h)})
    else:
        v = dict(bg=(.928, .018 * c, n), paper=(.988, .007 * c, n), soft=(.962, .012 * c, n), ink=(.27, .025, h), sub=(.46, .025, h), line=(.855, .02 * c, n), accent=(.435, .095, a), memo=(.94, .055, t['m']),
                 ac2=(.925, .035 * c, t.get('s', h)), night=(.27, .035 * c, h), tile=(.84, .018 * c, n), bar=(.57, .10, b), ok=(.45, .1, 150))
    v.update(brass=(.80, .075, s), guide=(.90, .10, s), gold=(.87, .06, s), mint=(.90, .07, s))
    return {k: hexa(*x) for k, x in v.items()}

# 지형 실루엣. 직접 그린 도형이며 가로 1200에서 이어진다. 색 없이 진하기(먼 곳 .35, 중간 .6, 가까운 곳 1)만 담고 css에서 mask로 색을 입힌다
W = 1200
def poly(p):  # 도는 방향을 맞춰야 겹친 곳이 뚫리지 않는다
    p = list(p)
    if sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(p, p[1:] + p[:1])) < 0: p.reverse()
    return 'M' + 'L'.join('%d %d' % (x, y) for x, y in p) + 'z'
def disc(x, y, r, q=None): q = q or r; return 'M%d %da%d %d 0 1 1 %d 0a%d %d 0 1 1 %d 0z' % (x - r, y, r, q, 2 * r, r, q, -2 * r)
def hill(base, amp, n, seed):
    f = lambda x: base - amp * (math.sin(2 * math.pi * n * x / W + seed) + .5 * math.sin(2 * math.pi * (n * 2 + 1) * x / W + seed * 2.3))
    return poly([(0, 260)] + [(x, f(x)) for x in range(0, W + 1, 30)] + [(W, 260)])
def tree(x, s):  # 뿌리가 벌어진 큰 나무와 덩어리진 잎
    g = lambda *p: poly([(x + a * s, 262 - b * s) for a, b in p])
    return g((-34, 0), (-14, 26), (-9, 70), (-34, 104), (-28, 108), (-5, 86), (-3, 130), (5, 130), (6, 92), (30, 114), (35, 109), (10, 74), (13, 28), (36, 0)) + ''.join(disc(x + a * s, 262 - b * s, r * s, r * s * .62) for a, b, r in ((-42, 116, 30), (-14, 136, 36), (20, 140, 36), (46, 120, 30), (2, 118, 34))) + ''.join(poly([(x + a * s - 1.5, 262 - 112 * s), (x + a * s + 1.5, 262 - 112 * s), (x + a * s, 262 - e * s)]) for a, e in ((-52, 66), (-26, 84), (52, 72), (38, 88)))
def mound(x, s):  # 개밋둑
    return poly([(x + a * s, 262 - b * s) for a, b in ((-34, 0), (-27, 40), (-24, 36), (-19, 78), (-14, 72), (-9, 116), (-4, 104), (1, 134), (7, 98), (11, 106), (16, 62), (21, 70), (26, 28), (30, 32), (37, 0))])
def mesa(x, w, h): return poly([(x, 262), (x + w * .1, 262 - h * .45), (x + w * .17, 262 - h * .5), (x + w * .2, 262 - h), (x + w * .74, 262 - h * .97), (x + w * .79, 262 - h * .55), (x + w * .9, 262 - h * .48), (x + w, 262)])
def fan(x, y, l, a, w, d):  # 갈라지는 산호 가지
    X, Y = x + l * math.sin(a), y - l * math.cos(a); p, q = w * math.cos(a), w * math.sin(a)
    s = poly([(x - p, y - q), (x + p, y + q), (X + p * .7, Y + q * .7), (X - p * .7, Y - q * .7)]) + (disc(X, Y, max(2, w)) if d < 2 else '')
    return s + (''.join(fan(X, Y, l * .74, a + k, w * .7, d - 1) for k in (-.52, .05, .55)) if d else '')
def table(x, s):  # 층층이 쌓인 접시 산호
    return poly([(x - 7 * s, 262), (x - 4 * s, 262 - 96 * s), (x + 4 * s, 262 - 96 * s), (x + 9 * s, 262)]) + ''.join(disc(x + a * s, 262 - b * s, r * s, 7 * s) for a, b, r in ((-12, 44, 34), (14, 70, 40), (-4, 98, 50)))
def rib(x, s):  # 거대한 갈비뼈 한 쌍
    out = [(62, 0), (92, 70), (62, 142), (8, 150)]; back = [(48, 128), (68, 66), (46, 0)]
    f = lambda d, p: ' '.join('%d %d' % (x + d * u * s, 262 - v * s) for u, v in p)
    a, b = out + back, (out + back)[::-1]
    return 'M%sC%sL%sC%sz' % (f(-1, a[:1]), f(-1, a[1:4]), f(-1, a[3:4]), f(-1, a[4:7])) + 'M%sC%sL%sC%sz' % (f(1, b[:1]), f(1, b[1:4]), f(1, b[3:4]), f(1, b[4:7]))
def shard(x, s):  # 기울어 솟은 결정 무리
    r = ''
    for a, h, w, k in ((-34, 62, 9, -.38), (-16, 108, 12, -.16), (6, 140, 14, .06), (26, 92, 11, .24), (44, 52, 8, .46)):
        f = lambda u, v: (x + s * (a + u + v * k), 262 - s * v); r += poly([f(-w, 0), f(-w, h * .8), f(-w * .1, h), f(w, h * .72), f(w, 0)])
    return r
def peak(x, w, h): return poly([(x - w, 262), (x - w * .52, 262 - h * .52), (x - w * .42, 262 - h * .48), (x - w * .1, 262 - h * .94), (x, 262 - h), (x + w * .16, 262 - h * .74), (x + w * .26, 262 - h * .77), (x + w * .6, 262 - h * .3), (x + w, 262)])
def pine(x, s): return ''.join(poly([(x - w * s, 262 - b * s), (x, 262 - e * s), (x + w * s, 262 - b * s)]) for w, b, e in ((20, 8, 48), (15, 32, 68), (10, 54, 88))) + poly([(x - 3 * s, 262), (x - 3 * s, 254), (x + 3 * s, 254), (x + 3 * s, 262)])
def tent(x, s): return poly([(x - 44 * s, 262), (x - 4 * s, 262 - 58 * s), (x - 7 * s, 262 - 66 * s), (x, 262 - 60 * s), (x + 7 * s, 262 - 66 * s), (x + 4 * s, 262 - 58 * s), (x + 44 * s, 262), (x + 10 * s, 262), (x, 262 - 34 * s), (x - 10 * s, 262)])
J = ''.join
def scenes():
    dots = lambda n, lo, hi, r: J(disc(20 + int((i * .7548777 % 1) * 1160), lo + int((i * .5698403 % 1) * (hi - lo)), r[i % len(r)]) for i in range(n))
    return {
        'forest': (hill(150, 14, 3, 1) + J(tree(x, .9) for x in (330, 1080)), tree(590, 1.62) + tree(190, 1.05) + tree(880, 1.1), hill(232, 6, 4, 2) + tree(90, .72) + tree(400, .6) + tree(1000, .8)),
        'desert': (mesa(90, 260, 150) + mesa(640, 330, 178) + mesa(960, 180, 110), hill(214, 9, 2, .6) + mound(470, 1.3) + mound(250, .8), hill(238, 6, 3, 2) + mound(560, .9) + mound(1060, 1.15) + mound(1010, .7) + mound(150, .6)),
        'coral': (table(250, 1.5) + table(860, 1.75) + dots(26, 20, 150, (3, 2, 4)), fan(560, 262, 62, 0, 7, 3) + fan(1030, 262, 50, .1, 6, 3) + table(80, 1.05), hill(240, 6, 4, 1) + fan(350, 262, 34, -.1, 5, 3) + fan(730, 262, 40, .1, 5, 3) + table(960, .6) + fan(160, 262, 28, 0, 4, 3)),
        'vale': (J(rib(x, s) for x, s in ((150, 1.05), (310, 1.25), (480, 1.42), (650, 1.42), (820, 1.25), (980, 1.05))), hill(206, 8, 2, 2) + rib(240, .72) + rib(740, .85), hill(236, 7, 3, 0) + rib(1090, .55) + rib(430, .4)),
        'crystal': (poly([(330, 262), (520, 120), (560, 78), (590, 92), (630, 76), (680, 130), (880, 262)]) + peak(1010, 190, 120), shard(180, 1.15) + shard(840, 1.3) + hill(228, 5, 3, 1), hill(242, 5, 4, 2) + shard(420, .75) + shard(1080, .95) + shard(60, .6)),
        'snow': (peak(240, 260, 200) + peak(720, 300, 224) + peak(1030, 168, 140), peak(480, 200, 130) + peak(930, 210, 116) + hill(222, 6, 2, 1), hill(238, 7, 3, .5) + J(pine(x, s) for x, s in ((90, .9), (130, .65), (370, .8), (640, .6), (800, .95), (842, .7), (1110, .85)))),
        'guide': (peak(1090, 100, 170) + tree(120, 1.4) + mesa(262, 200, 130) + table(610, 1.4) + rib(840, 1.15), hill(224, 6, 3, 1) + mound(400, 1.1) + fan(530, 262, 46, 0, 6, 3) + shard(1010, .9), hill(240, 6, 4, 2) + tree(40, .6) + mound(310, .7) + fan(680, 262, 28, 0, 4, 3) + rib(900, .5) + pine(1150, .8)),
        'night': (hill(140, 20, 2, 1) + dots(44, 6, 110, (1, 2, 1, 1, 2)), hill(196, 10, 3, 2) + J(pine(x, s) for x, s in ((210, 1), (250, .8), (900, 1.05), (944, .8))), hill(236, 5, 3, 1) + tent(520, 1.1) + tent(640, .8) + pine(1080, .9) + pine(60, .9)),
    }
def ratio(a, b):
    y = lambda h: sum(k * ((v / 12.92) if v <= .04045 else ((v + .055) / 1.055) ** 2.4) for k, v in zip((.2126, .7152, .0722), (int(h[i:i + 2], 16) / 255 for i in (1, 3, 5))))
    a, b = sorted((y(a), y(b))); return (b + .05) / (a + .05)
ZONE = {'guide': (140, 60, 350, 95, 245), 'crystal': (235, 45, 45, 235, 235)}  # 가로 다섯 칸의 색. 인도하는 땅: 숲, 황야, 육산호, 골짜기, 극한 지대. 용결정의 땅: 결정, 화산, 화산, 결정, 결정
GROUND = {  # 바닥 질감. 글자를 방해하지 않게 아주 옅게 깐다
    'forest': 'linear-gradient(112deg,transparent 12%,#e9f2a033 18%,transparent 25%,transparent 46%,#e9f2a02b 53%,transparent 62%)',
    'desert': 'repeating-radial-gradient(ellipse 120% 60% at 30% -20%,transparent 0 22px,#8a4a1a0a 24px 26px)',
    'coral': 'radial-gradient(circle,#ffffff66 2px,transparent 3px) 0 0/62px 74px,radial-gradient(circle,#ffffff4d 1px,transparent 2px) 30px 40px/46px 58px',
    'vale': 'linear-gradient(transparent 55%,#a8a03a1f),repeating-linear-gradient(176deg,transparent 0 60px,#7a5a2a08 90px,transparent 120px)',
    'crystal': 'radial-gradient(ellipse 70% 38% at 48% 108%,#e8622a30,transparent)',
    'snow': 'radial-gradient(circle,#ffffff99 1.500px,transparent 2.500px) 0 0/54px 66px,radial-gradient(circle,#ffffff80 1px,transparent 2px) 24px 30px/38px 46px',
    'guide': 'linear-gradient(100deg,#6fa35a12,#c98a3a12 28%,#d98aa512 50%,#a59a5a12 72%,#6fa5d012)',
    'night': 'radial-gradient(ellipse 90% 50% at 50% 0,#3a4a7a26,transparent)',
}
def terrain():
    out = []
    for k, ls in scenes().items():
        t = THEMES[k]; v = core(t); L, C, H = lch(v['bg'][1:]); d = 1 if t.get('dark') else -1; nL, nC, nH = lch(v['night'][1:])
        far = lambda h: hexa(L + d * .066, C + .016, h); hs = ZONE.get(k) or (t.get('g', t['h']),)
        for c in map(far, hs):
            for w in ('ink', 'sub', 'accent'): assert ratio(c, v[w]) >= 4.5, (k, w, c, round(ratio(c, v[w]), 2))
        flat = lambda cs: cs[0] if len(cs) == 1 else 'linear-gradient(90deg,%s) 0 0/1200px 100%%' % ','.join('%s %d%% %d%%' % (c, i * 20 + 2, i * 20 + 18) for i, c in enumerate(cs))
        svg = "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1200 260'>" + J("<path opacity='%s' d='%s'/>" % (o, p) for o, p in zip(('.35', '.6', '1'), ls)) + '</svg>'
        out.append('[data-theme=%s]{--scene:url("data:image/svg+xml,%s");--scene-c:%s;--scene-n:%s}' % (k, svg.replace('<', '%3C').replace('>', '%3E'), flat([far(h) for h in hs]), hexa(nL + .075, nC + .012, t['h2'])))
        out.append(':root[data-theme=%s] body{background:%s fixed,var(--bg)}' % (k, GROUND[k].replace('),radial', ') fixed,radial').replace('),repeating', ') fixed,repeating').replace('),linear', ') fixed,linear')))
    return out

def unwrap(css):
    css = re.sub(r'var\(--[btev]k?_[0-9a-f]{6},(' + HEX + r')\)', r'\1', css)
    return re.sub(r'var\(--s-(\w+),var\(--\1\)\)', r'var(--\1)', css)
def wrap(css, used):
    def rule(m):
        sel, body = m[1], m[2]
        if SKIP.search(sel.split('}')[-1].split('*/')[-1]) : return m[0]
        lit = re.search(r'(?<![-\w])color:(#fff\w*|white)', body); solid = lit or re.search(r'aria-(pressed|selected|current|checked)=true|\.pri', sel); keep = 'k' if KEEP.search(sel) else ''
        root = ':root' in sel
        def decl(d):
            if ':' not in d: return d
            p, v = d.split(':', 1); q = p.strip()
            if root and q != '--panel' or 'shadow' in q or 'filter' in q or 'url(' in v: return d
            role = 'b' if q.startswith('background') or q in ('--panel', '--dark') else 'e' if q == '--edge' else 'v' if q.startswith('--') else 't' if q in ('color', 'fill', 'stroke', 'accent-color') or q.startswith('text-dec') else 'e'
            def one(x):
                h, al = split(x[0]); L = lch(h)[0]
                if al and int(al, 16) < 0x70: return x[0]
                used.add((role + keep, h)); return 'var(--%s_%s,%s)' % (role + keep, h, x[0])
            v = re.sub(HEX, one, v)
            if role == 'b' and solid: v = re.sub(r'var\(--(accent|ink|ok|wc|night)\)', r'var(--s-\1,var(--\1))', v)
            return p + ':' + v
        return sel + '{' + ';'.join(decl(d) for d in body.split(';')) + '}'
    return re.sub(r'([^{}]+)\{([^{}]*)\}', rule, css)

def main():
    used, out, roots = set(), {}, {}
    order = ['site', 'guild', 'hunt-road', 'timeline', 'motion', 'board', 'fx', 'dex', 'jewel', 'bot']
    for f in order:
        p = os.path.join(R, f + '.css'); src = open(p, encoding='utf8').read(); raw = unwrap(src); out[p] = (src, wrap(raw, used))
        for m in re.finditer(r':root\{([^{}]*)\}', raw):
            for d in m[1].split(';'):
                if ':' in d and d.strip().startswith('--') and 'gradient' not in d: k, v = d.split(':', 1); roots[k.strip()] = v.strip()
    base = ';'.join('%s:%s' % x for x in roots.items())
    L = ['/* tools/build_themes.py가 만든다. 직접 고치지 않는다. */', '[data-theme=base],%s{%s}' % (','.join('[data-theme=%s] .evb' % k for k in DARK), base)]
    for k, t in THEMES.items():
        L.append('[data-theme=%s]{%s}' % (k, ';'.join('--%s:%s' % x for x in core(t).items())))
        L.append(':root[data-theme=%s]{%s%s}' % (k, 'color-scheme:only dark;' if t.get('dark') else '', ';'.join('--%s_%s:%s' % (r, h, v) for r, h in sorted(used) for v in [shift(h, r, t)] if v != '#' + h)))
    L += EXTRA + terrain()
    out[os.path.join(R, 'themes.css')] = (open(os.path.join(R, 'themes.css'), encoding='utf8').read() if os.path.exists(os.path.join(R, 'themes.css')) else '', '\n'.join(L) + '\n')
    bad = [os.path.basename(p) for p, (a, b) in out.items() if a != b]
    if '--check' in sys.argv: print('바뀌어야 할 파일', bad); sys.exit(bool(bad))
    for p, (a, b) in out.items():
        if a != b: open(p, 'w', encoding='utf8').write(b)
    print('색', len(used), '바뀐 파일', bad)
if __name__ == '__main__': main()
