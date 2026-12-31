// 이벤트와 파밍을 잇는 자료: 이벤트마다 무엇을 모을 수 있는지 보상과 제작 소재로 계산한다
function makeEventLink(o) {
  var D = o.D, nm = o.nm, X = o.X, E = o.E, li = o.li, GOAL = o.GOAL, V = o.V, SI = o.SI, RK = o.RK, map = null, use = {}, SPH = ['갑옥', '갑옥+', '견갑옥', '첨갑옥', '중갑옥', '왕갑옥', '진갑옥'], AUG = ['대용맥석', '대영맥옥'];
  var ORDER = ['weapon', 'armor', 'charm', 'deco', 'tool', 'augment', 'rank', 'layered', 'cat', 'pend', 'crown'], KO = { layered: '덧입기' };
  function name(g) { return KO[g] || GOAL[g]; }
  function live(q) { return !!(q.ev && (q.ev.st === 'on' || q.ev.st === 'rot')); }
  function kind(k, r) { return r.o.kind === '덧입는 장비' ? 'layered' : r.o.kind === '동반자 장비' ? 'cat' : r.o.kind === '치장품' ? 'pend' : /^set/.test(k) ? 'armor' : r.o.type ? 'weapon' : 'charm'; }
  function build() {
    if (map) return; map = {}; var all = D.quests.filter(live), put = function (q, g, why, to, i) { var m = map[q.id]; if (!m[g]) m[g] = { g: g, why: [], to: to, i: [] }; if (i && m[g].i.indexOf(i) < 0) m[g].i.push(i); if (why && m[g].why.indexOf(why) < 0) m[g].why.push(why); };
    all.forEach(function (q) { map[q.id] = {}; });
    // 이벤트에서만 나오는 소재로 만드는 것
    all.forEach(function (q) { o.makes(q).forEach(function (i) { var U = o.uses(i.id); Object.keys(U).forEach(function (k) { var r = U[k], g = kind(k, r), a = use[g] = use[g] || {}, e = a[i.id] = a[i.id] || { i: i.id, q: [], m: [] }; if (e.q.indexOf(q.id) < 0) e.q.push(q.id); if (!e.m.some(function (z) { return z.k === k; })) e.m.push({ k: k, r: r }); put(q, g, nm(i), g === 'layered' ? r.o.to : '', i.id); }); }); });
    // 보수로 바로 받는 것: 구슬은 확정이거나 30% 이상, 갑옥과 커스텀 강화 소재는 확정만
    all.forEach(function (q) { o.rewards(q.id).forEach(function (r) { var n = nm(r[0]), sure = r[1].some(function (c) { return c[1] === 100; }), p = r[1].reduce(function (a, c) { return a + (c[1] || 0); }, 0); if (o.ORB.indexOf(r[0]) >= 0 && (sure || p >= 30)) put(q, 'deco', n + (sure ? ' 확정' : ' ' + p + '%'), '', r[0]); if (sure && SPH.indexOf(n) >= 0) put(q, 'armor', n + ' 확정', '', r[0]); if (sure && AUG.indexOf(n) >= 0) put(q, 'augment', n + ' 확정', '', r[0]); }); });
    // 다른 곳에서도 나오는 소재로 만드는 덧입기
    (window.MHWLAY ? MHWLAY.list : []).forEach(function (y) { (y.q || []).forEach(function (id) { if (!map[id]) return; var i = o.rewards(id).filter(function (r) { return y.m.some(function (m) { return m[0] === r[0]; }); })[0]; if (i) put(X[id], 'layered', nm(i[0]), '#layered-' + y.id, i[0]); }); });
    // 편집부의 파밍 추천
    D.farm.forEach(function (f) { f.q.concat(f.alt).forEach(function (id) { if (map[id]) put(X[id], f.goal, '파밍 추천: ' + f.get); }); });
    // 금관 확률이 높은 임무
    D.monsters.forEach(function (m) { (m.cr || []).forEach(function (c) { if (map[c[0]] && Math.max(c[1], c[2]) >= 12) put(X[c[0]], 'crown', '금관 ' + Math.max(c[1], c[2]) + '%'); }); });
  }
  function of(q) { build(); var m = map[q.id] || {}; return ORDER.filter(function (g) { return m[g]; }).map(function (g) { return m[g]; }); }
  function has(q, g) { build(); return !!(map[q.id] && map[q.id][g]); }
  function count(g, r) { build(); return Object.keys(map).filter(function (id) { return map[id][g] && (!r || X[id].rank === r); }).length; }
  function goals() { build(); return ORDER.filter(function (g) { return count(g); }); }
  function href(q, x) { return x.g === 'layered' ? x.to : '#farm-' + x.g + '-' + (q.seg in SI ? q.seg : V.seg); }
  // 퀘스트에서 파밍으로
  function other(q) { var a = {}; o.rewards(q.id).forEach(function (r) { (D.evw[r[0]] || []).forEach(function (t) { (a[r[0]] = a[r[0]] || []).push(t); }); }); return Object.keys(a).map(function (i) { return '<li><span class="elo" data-i="' + i + '"><b>다른 무기</b><small>' + a[i].join(', ') + ' (' + E(nm(i)) + ')</small></span></li>'; }).join(''); }
  function chips(q) { var L = live(q) ? of(q) : [], z = live(q) ? other(q) : ''; return L.length || z ? '<div class="elk"><b>모을 수 있는 것</b><ul>' + L.map(function (x) { return '<li><a href="' + href(q, x) + '" title="' + E(x.why.join(', ')) + '" data-i="' + x.i.join(' ') + '">' + E(name(x.g)) + '<small>' + E(x.why[0]) + (x.why.length > 1 ? ' 외 ' + (x.why.length - 1) + '종' : '') + '</small></a></li>'; }).join('') + z + '</ul></div>' : ''; }
  function back(q) { return live(q) ? '<a class="btn" href="#event-' + q.id + '">이벤트 게시판에서 보기</a>' : ''; }
  // 파밍에서 이벤트로
  function strip(g) { build(); var a = g === 'all', n = a ? Object.keys(map).length : count(g); if (!n) return ''; return '<nav class="elb" aria-label="' + (a ? '이벤트 게시판' : E(name(g)) + ' 이벤트') + '"><p><b>' + (a ? '이벤트 게시판' : E(name(g)) + '에 도움이 되는 이벤트') + '</b> ' + n + '건</p><div>' + ['LR', 'HR', 'MR'].map(function (r) { var c = a ? Object.keys(map).filter(function (id) { return X[id].rank === r; }).length : count(g, r); return c ? '<a class="btn" href="#event-' + g + '-' + r + '">' + RK[r] + ' <small>' + c + '건</small></a>' : ''; }).join('') + '</div></nav>'; }
  function made(z) { return z.r.o.to ? '<a class="lk" href="' + z.r.o.to + '">' + E(z.r.o.ko) + '</a>' : z.r.o.kind ? E(z.r.o.ko) : li(z.k); }
  // 이벤트 한정 소재 → 만드는 것 → 받는 퀘스트. limit이 있으면 그 구간까지 수주할 수 있는 것만
  function table(g, limit) {
    build(); var L = Object.keys(use[g] || {}).map(function (i) { return use[g][i]; }).filter(function (e) { return limit == null || e.q.some(function (q) { return X[q].seg in SI && SI[X[q].seg] <= limit; }); });
    if (!L.length) return ''; L.sort(function (a, b) { var top = function (e) { return Math.max.apply(0, e.q.map(function (q) { var n = SI[X[q].seg]; return limit != null && n > limit ? -1 : n; })); }; return limit == null ? X[a.q[0]].ord - X[b.q[0]].ord : top(b) - top(a) || X[a.q[0]].ord - X[b.q[0]].ord; }); // 지금 구간에 가까운 소재부터
    var some = function (a, n, f) { return a.slice(0, n).map(f).join(', ') + (a.length > n ? '<details class="mini"><summary>나머지 ' + (a.length - n) + '종</summary>' + a.slice(n).map(f).join(', ') + '</details>' : ''); };
    return '<section class="card stack elt"><h2>이벤트 한정 소재로 만드는 ' + E(name(g)) + ' <small class="sub">소재 ' + L.length + '종</small></h2>' + (limit == null ? '' : '<p class="s sub">이 구간까지 수주할 수 있는 이벤트만 표시합니다.</p>') + o.fold(L, 8, function (a) { return '<ul class="elr">' + a.map(function (e) { return '<li><div><b>' + li(e.i) + '</b></div><div>' + some(e.m, 3, made) + '</div><div>' + e.q.filter(function (q) { return limit == null || SI[X[q].seg] <= limit; }).map(function (q) { return '<a class="elq" href="#event-' + q + '">' + o.star(X[q]) + ' ' + E(nm(q)) + '</a>'; }).join('') + '</div></li>'; }).join('') + '</ul>'; }, '종') + '</section>';
  }
  return { of: of, has: has, count: count, goals: goals, name: name, chips: chips, back: back, strip: strip, table: table, live: live };
}
