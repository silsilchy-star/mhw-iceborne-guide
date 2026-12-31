// 조합과 재료 추적: 조합법 → 재료마다 가장 빠른 입수처 → 지도 위의 채집 동선
// 타겟 세팅(사냥감에 맞춘 준비물)과 파밍의 조합 목록이 같은 화면을 쓴다
function makeCraft(A) {
  'use strict';
  var D = A.D, X = A.X, E = A.E, N = A.N, nm = A.nm, IC = A.IC, RK = A.RK, KS = ['LR', 'HR', 'MR'], M = window.MHWMAP, MI = M.items, MF = {}, BY = {}, RM = matchMedia('(prefers-reduced-motion:reduce)');
  M.fields.forEach(function (f) { MF[f.id] = f; }); D.mix.forEach(function (r) { (BY[r[0]] = BY[r[0]] || []).push(r); });
  var U = { id: null, alt: 0, n: 1, sel: null, f: null, l: null, R: null }, ctx = { R: 'LR', list: null };
  var made = function (id) { return !!BY[id]; };

  // ── 조합: 기본 재료까지 거슬러 올라가며 필요한 개수를 센다
  function plan(id, alt, n) {
    var need = {}, order = [], steps = [], at = {};
    (function go(y, q, top, path) {
      var rs = BY[y]; if (!rs || path.indexOf(y) >= 0) { if (!need[y]) order.push(y); need[y] = (need[y] || 0) + q; return; }
      var r = top ? rs[alt] || rs[0] : rs[0], t = Math.ceil(q / (r[3] || 1)), p = path.concat(y); go(r[1], t, false, p); if (r[2]) go(r[2], t, false, p);
      if (at[y]) at[y].t += t; else steps.push(at[y] = { r: r, t: t });
    })(id, n, true, []);
    return { need: need, order: order, steps: steps };
  }

  // ── 재료가 나오는 자리. 채집 지점이 없으면 그 재료를 갈무리하는 소형 몬스터의 구역을 쓴다
  function places(id, R) {
    var g = A.spots(id).filter(function (s) { return s.r[R]; }).map(function (s) { return { id: id, f: s.f, i: s.i, zones: s.r[R] }; }); if (g.length) return g;
    var o = A.track.item(id, R).list.filter(function (x) { return x.k === 'small'; })[0]; if (!o) return [];
    return M.fields.filter(function (f) { var h = f.hab[o.m]; return h && h[1].concat(h[0]).length && A.at(f.id, R).some(function (y) { return y.m === o.m; }); }).map(function (f) { var h = f.hab[o.m]; return { id: id, f: f.id, m: o.m, zones: h[1].length ? h[1] : h[0] }; });
  }
  // 한 층에서 이 재료를 표시할 점. 좌표를 모르면 구역 한가운데에 둔다
  function dots(p, L) {
    var o = [], got = {}; if (p.i != null) L.pts.forEach(function (t) { if (p.zones.indexOf(t[3]) < 0 || !(t[4].length ? t[4].indexOf(p.i) >= 0 : MI[p.i][1] === t[0])) return; got[t[3]] = 1; o.push({ id: p.id, x: t[1], y: t[2], z: t[3] }); });
    p.zones.forEach(function (z) { if (L.z[z] && !got[z]) o.push({ id: p.id, x: L.z[z].at[0], y: L.z[z].at[1], z: z, about: true, m: p.m }); }); return o;
  }
  // 재료를 많이 모을 수 있는 필드부터
  function fields(ids, R) {
    var by = {}; ids.forEach(function (id) { places(id, R).forEach(function (p) { (by[p.f] = by[p.f] || []).push(p); }); });
    return M.fields.filter(function (f) { return by[f.id]; }).map(function (f) {
      var ls = f.layers.map(function (L) { var a = []; by[f.id].forEach(function (p) { a = a.concat(dots(p, L)); }); return { L: L, dots: a, n: kinds(a) }; }).filter(function (x) { return x.dots.length; });
      return { f: f, n: kinds(by[f.id]), ps: by[f.id], layers: ls.sort(function (a, b) { return b.n - a.n || b.dots.length - a.dots.length; }) };
    }).sort(function (a, b) { return b.n - a.n || (b.layers[0] ? b.layers[0].n : 0) - (a.layers[0] ? a.layers[0].n : 0); });
  }
  function kinds(a) { var s = {}; a.forEach(function (x) { s[x.id] = 1; }); return Object.keys(s).length; }
  // 캠프에서 가까운 재료부터 하나씩 들르는 길. 캠프마다 재어 가장 짧은 것을 고른다
  function tour(f, y) {
    var d = function (a, b) { return Math.hypot(a[0] - b.x, a[1] - b.y); }, best = null, cs = f.camps.filter(function (c) { return c.layer === y.L.id; });
    (cs.length ? cs : [null]).forEach(function (c) {
      var left = y.dots.slice(), at = c ? c.at : [left[0].x, left[0].y], sum = 0, w = [];
      while (left.length) { left.sort(function (a, b) { return d(at, a) - d(at, b); }); var p = left[0]; sum += d(at, p); at = [p.x, p.y]; w.push(p); left = left.filter(function (q) { return q.id !== p.id; }); }
      if (!best || sum < best.sum) best = { sum: sum, camp: c, way: w };
    }); return best;
  }

  // ── 조각
  var pic = function (id) { return '<span class="cfi">' + (A.MatArt.pic(id) || IC.p('item')) + '</span>'; }, chip = function (k, v, t, on) { return '<button type="button" data-cf="' + k + '" data-v="' + v + '" aria-pressed="' + !!on + '">' + t + '</button>'; };
  var cost = function (id) { var b = X[id].src.filter(function (s) { return s[0] === 'b'; })[0]; return b ? b[1].toLocaleString() + 'z에 구입 가능' : ''; };
  function cell(id, n, c) { return '<button type="button" class="cfx ' + c + '" data-s="' + id + '">' + pic(id) + '<span>' + N(id) + (n ? ' <b>×' + n.toLocaleString() + '</b>' : '') + '</span></button>'; }
  function eq(s, big) { var r = s.r, u = r[3]; return '<div class="cfe' + (big ? ' big' : '') + (r[2] ? '' : ' one') + '">' + cell(r[1], s.t, 'a') + (r[2] ? '<i class="cfo" aria-label="더하기">+</i>' + cell(r[2], s.t, 'b') : '') + '<i class="cfo" aria-label="결과">→</i>' + cell(r[0], u == null ? 0 : s.t * u, 'r') + '</div>'; }
  function recipe(id, P) {
    var rs = BY[id], top = P.steps[P.steps.length - 1], u = top.r[3], buy = P.steps.slice(0, -1).map(function (s) { var c = cost(s.r[0]); return c ? N(s.r[0]) + ' ' + c : ''; }).filter(Boolean);
    return '<section class="cfs cfa"><h3>조합법</h3>' + eq(top, true) + (u == null ? '<p class="s sub">한 번에 만들어지는 개수는 미확인입니다.</p>' : u > 1 ? '<p class="s">한 번 조합하면 <b>' + u + '개</b>가 됩니다.</p>' : '') +
      (rs.length > 1 ? '<p class="cfh">다른 재료로 조합</p><div class="chips" role="group" aria-label="조합법 고르기">' + rs.map(function (r, i) { return chip('alt', i, N(r[1]) + (r[2] ? ' + ' + N(r[2]) : ''), i === U.alt); }).join('') + '</div>' : '') +
      '<p class="cfh">만들 개수</p><div class="chips" role="group" aria-label="만들 개수">' + [1, 5, 10].map(function (n) { return chip('n', n, n + '개', n === U.n); }).join('') + '</div>' +
      (P.steps.length > 1 ? '<details class="cfd" open><summary>기본 재료부터 ' + P.steps.length + '단계</summary><ol>' + P.steps.map(function (s) { return '<li>' + eq(s) + '</li>'; }).join('') + '</ol>' + (buy.length ? '<p class="s sub">' + buy.join(', ') + '</p>' : '') + '</details>' : '') + '</section>';
  }
  function route(id, R) { var r = A.track.item(id, R), o = r.list[0]; if (!o) return null; return { ok: r.ok, t: A.track.title(o), odds: A.track.odds(o) }; }
  function tracks(P, R) {
    return '<section class="cfs cfb"><h3>재료 추적 <small class="sub">' + RK[R] + ' 기준 ' + P.order.length + '종</small></h3><ul class="cft">' + P.order.map(function (id) {
      var o = route(id, R), else_ = KS.filter(function (k) { return k !== R && A.track.item(id, k).ok; }).map(function (k) { return RK[k]; });
      return '<li' + (U.sel === id ? ' class="on"' : '') + '><button type="button" class="cfp" data-cf="sel" data-v="' + id + '" aria-pressed="' + (U.sel === id) + '">' + pic(id) + '<span><b>' + N(id) + ' ×' + P.need[id].toLocaleString() + '</b><small>' + (o ? '<em>' + o.t + '</em>' + (o.odds ? ' / ' + o.odds : '') : else_.length ? else_.join(', ') + '에서 입수' : '입수처 미확인') + '</small></span></button><button type="button" class="btn cfgo" data-cf="track" data-v="' + id + '" aria-label="' + E(nm(id)) + ' 추적 창 열기">추적</button></li>';
    }).join('') + '</ul><p class="s sub">재료를 누르면 지도에 그 재료만 남습니다. <b>「추적」</b>은 선행 임무까지 포함한 전체 경로입니다.</p></section>';
  }
  function shown(P, R) { var ids = U.sel ? [U.sel] : P.order, F = fields(ids, R), x = F.filter(function (y) { return y.f.id === U.f; })[0] || F[0], y = x && (x.layers.filter(function (l) { return l.L.id === U.l; })[0] || x.layers[0]); return { ids: ids, F: F, x: x, y: y }; }
  function atlas(P, R) {
    var S = shown(P, R), h = '<section class="cfs cfm"><h3>재료 지도' + (U.sel ? ' <small class="sub">' + N(U.sel) + '</small> <button type="button" class="btn" data-cf="sel" data-v="' + U.sel + '">모든 재료 표시</button>' : '') + '</h3>';
    if (!S.x) return h + '<p class="cfn">' + S.ids.map(pic).join('') + '<span><b>필드에서 채집하는 재료가 없습니다.</b><br>재료 목록에 적힌 방법으로 구하십시오.</span></p></section>';
    var x = S.x, y = S.y, f = x.f, off = S.ids.filter(function (id) { return !x.ps.some(function (p) { return p.id === id; }); }), all = S.ids.length;
    h += '<div class="cff" role="group" aria-label="필드 고르기">' + S.F.map(function (z, i) { return '<button type="button" data-cf="f" data-v="' + z.f.id + '" aria-pressed="' + (z === x) + '"><img src="art/map/' + z.f.id + '.webp" alt="" draggable="false"><span><b>' + N(z.f.id) + '</b><small>' + (all > 1 ? '재료 ' + z.n + '종' : z.layers.reduce(function (a, l) { return a + l.dots.length; }, 0) + '곳') + (i || S.F.length < 2 ? '' : ' / 추천') + '</small></span></button>'; }).join('') + '</div>';
    if (!y) return h + '<p class="cfn"><span><b>' + N(f.id) + ' ' + x.ps.map(function (p) { return p.zones.join(', '); }).join(', ') + '번 구역</b>에서 나옵니다. 이 구역의 지도 위치는 미확인입니다.</span></p></section>';
    if (x.layers.length > 1) h += '<div class="chips" role="group" aria-label="층 고르기">' + x.layers.map(function (l) { return chip('l', l.L.id, l.L.ko + ' <small>' + l.dots.length + '곳</small>', l === y); }).join('') + '</div>';
    return h + picture(f, y) + (off.length ? '<p class="s">이 필드에 없는 재료: ' + off.map(function (id) { return '<button type="button" class="lk" data-cf="sel" data-v="' + id + '">' + N(id) + '</button>'; }).join(', ') + '</p>' : '') + '</section>';
  }
  function picture(f, y) {
    var L = y.L, a = window.MapArt.layers[f.id + '-' + L.id], b = L.box, p = 46, v = [b[0] - p, b[1] - p, b[2] + 2 * p, b[3] + 2 * p], T = tour(f, y), r = v[2] / v[3], w; if (r < 1.15) { w = v[3] * 1.15; v[0] -= (w - v[2]) / 2; v[2] = w; } else if (r > 1.7) { w = v[2] / 1.7; v[1] -= (w - v[3]) / 2; v[3] = w; }
    var at = function (X0, Y0) { return 'left:' + ((X0 - v[0]) / v[2] * 100).toFixed(2) + '%;top:' + ((Y0 - v[1]) / v[3] * 100).toFixed(2) + '%'; }, c = T.camp, hot = {}, u = v[2] / 620, way = (c ? [c.at] : []).concat(T.way.map(function (q) { return [q.x, q.y]; })); y.dots.forEach(function (q) { hot[q.z] = 1; });
    var text = (c ? E(c.n) + ' → ' : '') + T.way.map(function (q) { return N(q.id) + ' ' + q.z + '번'; }).join(' → '), seen = [], apart = T.way.map(function (q) { var x = q.x; seen.forEach(function (o) { if (Math.abs(o[1] - q.y) < v[3] * .085 && Math.abs(o[0] - x) < v[2] * .085) x = o[0] + v[2] * .085; }); if (x > v[0] + v[2] * .95) x = q.x; seen.push([x, q.y]); return x; }), rest = y.dots.filter(function (q) { return T.way.indexOf(q) < 0; }), place = function (q) { return 'style="' + at(q.x, q.y) + '" title="' + E(nm(q.id)) + ' ' + q.z + '번 구역' + (q.about ? ' (구역 안 위치 미확인)' : '') + '"'; }, face = function (q) { return q.m ? IC.m(X[q.m]) : pic(q.id); };
    return '<figure class="cfg"><div class="cfw" style="aspect-ratio:' + v[2].toFixed(0) + '/' + v[3].toFixed(0) + '" role="img" aria-label="' + E(nm(f.id)) + ' ' + L.ko + ' 재료 지도. ' + text + '"><svg viewBox="' + v.map(function (q) { return q.toFixed(0); }).join(' ') + '" aria-hidden="true"><image href="art/map/' + f.id + '-' + L.id + '.webp" x="' + a[0] + '" y="' + a[1] + '" width="' + a[2] + '" height="' + a[3] + '"/>' +
      Object.keys(hot).filter(function (z) { return L.z[z]; }).map(function (z) { return '<path class="cfz" d="' + L.z[z].d + '" fill-rule="evenodd" stroke-width="' + (1.4 * u).toFixed(1) + '"/>'; }).join('') + (way.length > 1 ? '<path class="cfl" pathLength="100" d="M' + way.join('L') + '" stroke-width="' + (4 * u).toFixed(1) + '"/>' : '') + '</svg>' +
      rest.map(function (q) { return '<i class="cfq' + (q.about ? ' ab' : '') + '" data-v="' + q.id + '" ' + place(q) + '>' + face(q) + '</i>'; }).join('') + (c ? '<i class="cfc ' + (T.way[0].y < c.at[1] ? 'dn' : 'up') + '" style="' + at(c.at[0], c.at[1]) + '">캠프</i>' : '') +
      T.way.map(function (q, i) { return '<i class="cfq on' + (q.about ? ' ab' : '') + '" data-v="' + q.id + '" style="' + at(apart[i], q.y) + ';--k:' + i + '" title="' + E(nm(q.id)) + ' ' + q.z + '번 구역">' + face(q) + '<b>' + (i + 1) + '</b></i>'; }).join('') + '</div><figcaption><b>' + N(f.id) + ' ' + L.ko + '</b><ol class="cfr">' + (c ? '<li>' + E(c.n) + ' 출발</li>' : '') + T.way.map(function (q, i) { return '<li data-v="' + q.id + '"><b>' + (i + 1) + '</b> ' + (q.m ? N(q.m) + '에게서 ' : '') + N(q.id) + ' <small>' + q.z + '번 구역</small></li>'; }).join('') + '</ol><small class="sub">점선은 가까운 순서만 표시하며 실제 길과 다를 수 있습니다.' + (y.dots.some(function (q) { return q.about; }) ? ' 점선 테두리는 구역까지만 확인한 위치입니다.' : '') + '</small></figcaption></figure>' + mapBtn(f, L);
  }
  // 월드맵은 한 번에 한 재료를 강조하므로, 고른 재료(없으면 동선의 첫 재료)로 연다
  function mapBtn(f, L) { var ids = U.sel ? [U.sel] : cur().P.order, s = null; ids.some(function (id) { s = places(id, ctx.R).filter(function (p) { return p.f === f.id; })[0]; return s && (s = [s, id]); }); if (!s) return ''; var p = s[0]; return p.i != null ? '<button type="button" class="btn" data-a="spot" data-f="' + f.id + '" data-i="' + p.i + '" data-r="' + ctx.R + '">월드맵에서 ' + N(s[1]) + ' 보기</button>' : '<button type="button" class="btn" data-a="where" data-m="' + p.m + '" data-f="' + f.id + '">월드맵에서 ' + N(p.m) + ' 보기</button>'; }

  function cur() { var L = ctx.list, id = L ? L.some(function (x) { return x[0] === U.id; }) ? U.id : L[0][0] : made(U.id) ? U.id : 'i2054'; if (U.alt >= BY[id].length) U.alt = 0; var P = plan(id, U.alt, U.n); if (U.sel && P.order.indexOf(U.sel) < 0) U.sel = null; return { id: id, P: P }; }
  function body() { var c = cur(); return '<div class="cfhd">' + pic(c.id) + '<div><p class="cfname" tabindex="-1">' + N(c.id) + '</p><p class="s sub">' + (why(c.id) || '재료 ' + c.P.order.length + '종') + '</p></div></div><div class="cfgrid">' + recipe(c.id, c.P) + tracks(c.P, ctx.R) + atlas(c.P, ctx.R) + '</div>'; }
  function why(id) { var x = ctx.list && ctx.list.filter(function (y) { return y[0] === id; })[0]; return x ? E(x[2]) : ''; }

  // ── 사냥감에 맞는 준비물: [아이템, 묶음, 이유]
  function pack(m, R) {
    var s = m.sta || {}, t = m.traps || [], o = [], put = function (ko, g, w) { var i = D.items.filter(function (x) { return x.ko === ko && made(x.id); })[0]; if (i) o.push([i.id, g, w]); }, sec = function (a) { return a && a[0] ? '첫 번째 ' + a[0] + '초' : '통함'; }, in_ = function (f) { return A.at(f, R).some(function (y) { return y.m === m.id; }); };
    if (t[0]) put('구멍 함정', '함정과 투척', '구멍 함정이 통함, ' + sec(s.t0)); if (t[1]) put('마비덫', '함정과 투척', '마비덫이 통함, ' + sec(s.t1)); if (t[0] || t[1]) put('포획용마취옥', '함정과 투척', '포획할 때 함정과 함께 사용');
    if (s.f && s.f[0]) put('슬링어 섬광탄', '함정과 투척', '섬광이 통함, ' + sec(s.f)); if (/디아블로스/.test(nm(m.id))) put('슬링어 음폭탄', '함정과 투척', '땅속에 숨었을 때 끌어냄');
    put('슬링어 거름탄', '함정과 투척', '난입한 다른 몬스터를 쫓아냄');
    put('그레이트 회복약', '회복', '기본 회복약'); put('비약', '회복', '체력을 최대로 회복'); put('고대의 비약', '회복', '체력과 스태미나를 최대로 회복'); put('생명의 가루', '회복', '주변 동료도 함께 회복');
    if (m.ail && m.ail.poison) put('해독약', '회복', '이 몬스터의 독을 해제'); if (in_('l5')) put('쿨드링크', '회복', nm('l5') + '의 더위 대비'); if (in_('l12')) put('핫드링크', '회복', nm('l12') + '의 추위 대비');
    put('그레이트 귀인약', '강화', '공격력 강화'); put('그레이트 경화약', '강화', '방어력 강화'); put('대형나무통폭탄', '폭탄', '잠든 몬스터를 깨울 때 사용'); put('대형나무통폭탄G', '폭탄', '대형나무통폭탄의 강화판');
    return o;
  }
  function target(m, R) {
    ctx = { R: R, list: pack(m, R), m: m }; var g = [], t = m.traps || []; ctx.list.forEach(function (x) { if (g.indexOf(x[1]) < 0) g.push(x[1]); }); var c = cur().id;
    return (t[0] || t[1] ? '' : '<p class="s"><b>함정이 통하지 않습니다.</b> 함정과 포획용마취옥은 목록에서 뺐습니다.</p>') + '<div class="cfk">' + g.map(function (k) { return '<div role="group" aria-label="' + k + '"><h3>' + k + '</h3><div>' + ctx.list.filter(function (x) { return x[1] === k; }).map(function (x) { return '<button type="button" data-cf="pick" data-v="' + x[0] + '" aria-pressed="' + (x[0] === c) + '">' + pic(x[0]) + '<span><b>' + N(x[0]) + '</b><small>' + E(x[2]) + '</small></span></button>'; }).join('') + '</div></div>'; }).join('') + '</div><div class="cf" id="cf">' + body() + '</div><p><a class="btn" href="' + A.home() + '">조합 목록 ' + D.mix.length + '건 모두 보기</a></p>';
  }
  function farm() {
    var c; if (!U.R) U.R = A.mem.mr ? 'MR' : A.mem.hr > 10 ? 'HR' : 'LR'; ctx = { R: U.R, list: null }; c = cur();
    return '<section class="card stack" id="craft"><h2>재료 추적</h2><div class="chips" role="group" aria-label="난도">' + KS.map(function (r) { return chip('r', r, RK[r], r === U.R); }).join('') + '</div><div class="cf" id="cf">' + body() + '</div><p class="s sub">지도와 아이템 그림 © CAPCOM. 연기옥, 독연기옥, 투척나이프 종류는 직접 그린 그림입니다.</p></section>';
  }

  function draw(k) {
    var e = document.getElementById('cf'); if (!e) return; e.innerHTML = body(); e.dataset.lit = ''; e.classList.remove('go', 'way', 'lit'); if (k) { void e.offsetWidth; e.classList.add(k); }
    var id = cur().id; document.querySelectorAll('.cfk [data-cf=pick]').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.v === id); }); document.querySelectorAll('#craft [data-cf=r]').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.v === ctx.R); });
  }
  function toBoard() { var e = document.querySelector('#cf .cfname'); if (!e) return; e.focus({ preventScroll: true }); scrollTo({ top: document.getElementById('cf').getBoundingClientRect().top + scrollY - document.querySelector('.top').offsetHeight - 12, behavior: RM.matches ? 'auto' : 'smooth' }); }
  function set(id) { U.id = id; U.alt = 0; U.sel = U.f = U.l = null; }
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-cf]'); if (!t) return; var k = t.dataset.cf, v = t.dataset.v, back = '#cf [data-cf="' + k + '"][data-v="' + v + '"]';
    if (k === 'track') { A.track.open(v, ctx.R, t); return; }
    if (k === 'open') { set(v); A.toFarm(); U.go = true; if (document.getElementById('craft')) mount(); return; }
    if (k === 'pick') { set(v); draw('go'); toBoard(); return; }
    if (k === 'r') { U.R = ctx.R = v; U.f = U.l = null; draw('way'); return; }
    if (k === 'alt') { U.alt = +v; U.sel = U.f = U.l = null; draw('go'); } else if (k === 'n') { U.n = +v; draw(); } else if (k === 'sel') { U.sel = U.sel === v ? null : v; U.f = U.l = null; draw('way'); } else if (k === 'f') { U.f = v; U.l = null; draw('way'); } else if (k === 'l') { U.l = v; draw('way'); }
    var b = document.querySelector(back) || document.querySelector('#cf .cfp'); if (b) b.focus({ preventScroll: true });
  });
  // 재료 카드나 동선 이름을 가리키면 지도에서 그 재료의 자리만 밝힌다
  function light(e) { var b = document.getElementById('cf'); if (!b) return; var S = '#cf .cft li,#cf .cfr li[data-v]', on = document.activeElement, t = e.target.closest && e.target.closest(S) || on && on.matches(':focus-visible') && on.closest(S), v = t ? t.dataset.v || t.querySelector('.cfp').dataset.v : ''; if (b.dataset.lit === v) return; b.dataset.lit = v; var any = v && b.querySelector('.cfq[data-v="' + v + '"]'); b.classList.toggle('lit', !!any); b.querySelectorAll('.cfq').forEach(function (q) { q.classList.toggle('hi', !!any && q.dataset.v === v); }); }
  document.addEventListener('pointerover', light); document.addEventListener('focusin', light);
  function mount() { if (!U.go || !document.getElementById('craft')) return; U.go = false; draw('go'); toBoard(); }
  return { target: target, farm: farm, plan: plan, places: places, fields: fields, tour: tour, pack: pack, mount: mount, made: made };
}
