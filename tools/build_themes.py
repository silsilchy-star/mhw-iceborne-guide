"""화면 테마 5종을 만든다. css의 색 값을 var(--역할+색, 원래 색)으로 감싸고 테마별 값을 docs/css/themes.css에 쓴다.
색은 OKLCH(사람이 느끼는 명도, 채도, 색상)로 계산한다. 밝은 테마는 명도를 그대로 두고 색상만 돌려 대비를 지킨다.
어두운 테마는 밝은 바탕과 어두운 글자의 명도를 함께 뒤집는다. 경고, 속성, 등급처럼 뜻이 있는 색은 색상을 바꾸지 않는다.
css를 고친 뒤 다시 실행하면 된다(여러 번 실행해도 결과가 같다). --check는 고칠 것이 있으면 실패한다."""
import glob, math, os, re, sys
R = os.path.join(os.path.dirname(__file__), '..', 'docs', 'css')
# h 바탕과 강조의 색상, a 강조색, h2 어두운 메뉴 위의 강조, h3 막대그래프, n 종이색의 색상, c 채도 배율
THEMES = {
    'forest': dict(h=145, a=145, h2=112, h3=165, n=125, c=1.0),   # 유사색
    'snow': dict(h=250, a=252, h2=235, h3=245, n=245, c=1.0),     # 단색
    'desert': dict(h=45, a=42, h2=195, h3=240, n=75, c=1.15),     # 분할 보색
    'coral': dict(h=340, a=345, h2=100, h3=220, n=350, c=0.95),   # 3색
    'night': dict(h=258, a=82, h2=82, h3=70, n=258, c=0.8, dark=1),  # 보색, 어두운 바탕
}
SKIP = re.compile(r'\.(evb|bd[a-z0-9]*|mf-|mstage|mworld|mz|mp(?![a-z])|mdot|mk(?![a-z])|mland|c-camp|mm|mapped|map-clean|mleg|gp-|yth|yfig|yshot|c\d)\b|\.mf-')
KEEP = re.compile(r'\.e\d|\.ok|\.sure|\.gr\b')
# 색 변수로 바꿀 수 없는 그림: 검은 선 아이콘은 뒤집고, 밝은 종이 게시판은 조금 어둡게
EXTRA = [':root[data-theme=night] :is(#sheet .x,.searchin) .tile>img{filter:invert(1)}', ':root[data-theme=night] .evb{filter:brightness(.86)}']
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
    elif 135 < H < 238 and C < .13: H = t['h2'] if L > .72 and role in 'tv' else t['h']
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
        v = dict(bg=(.928, .018 * c, n), paper=(.988, .007 * c, n), soft=(.962, .012 * c, n), ink=(.27, .025, h), sub=(.46, .025, h), line=(.855, .02 * c, n), accent=(.435, .095, a), memo=(.94, .055, s if t['h2'] < 130 else 85),
                 ac2=(.925, .035 * c, h), night=(.27, .035 * c, h), tile=(.84, .018 * c, n), bar=(.57, .10, b), ok=(.45, .1, 150))
    v.update(brass=(.80, .075, s), guide=(.90, .10, s), gold=(.87, .06, s), mint=(.90, .07, s))
    return {k: hexa(*x) for k, x in v.items()}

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
    order = ['site', 'guild', 'hunt-road', 'timeline', 'motion', 'board', 'fx', 'bot']
    for f in order:
        p = os.path.join(R, f + '.css'); src = open(p, encoding='utf8').read(); raw = unwrap(src); out[p] = (src, wrap(raw, used))
        for m in re.finditer(r':root\{([^{}]*)\}', raw):
            for d in m[1].split(';'):
                if ':' in d and d.strip().startswith('--') and 'gradient' not in d: k, v = d.split(':', 1); roots[k.strip()] = v.strip()
    base = ';'.join('%s:%s' % x for x in roots.items())
    L = ['/* tools/build_themes.py가 만든다. 직접 고치지 않는다. */', '[data-theme=base],[data-theme=night] .evb{%s}' % base]
    for k, t in THEMES.items():
        L.append('[data-theme=%s]{%s}' % (k, ';'.join('--%s:%s' % x for x in core(t).items())))
        L.append(':root[data-theme=%s]{%s%s}' % (k, 'color-scheme:only dark;' if t.get('dark') else '', ';'.join('--%s_%s:%s' % (r, h, v) for r, h in sorted(used) for v in [shift(h, r, t)] if v != '#' + h)))
    L += EXTRA
    out[os.path.join(R, 'themes.css')] = (open(os.path.join(R, 'themes.css'), encoding='utf8').read() if os.path.exists(os.path.join(R, 'themes.css')) else '', '\n'.join(L) + '\n')
    bad = [os.path.basename(p) for p, (a, b) in out.items() if a != b]
    if '--check' in sys.argv: print('바뀌어야 할 파일', bad); sys.exit(bool(bad))
    for p, (a, b) in out.items():
        if a != b: open(p, 'w', encoding='utf8').write(b)
    print('색', len(used), '바뀐 파일', bad)
if __name__ == '__main__': main()
