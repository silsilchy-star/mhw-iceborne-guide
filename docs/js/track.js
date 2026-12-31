// 추적: 몬스터를 고르면 만나는 조건과 가는 길, 소재를 고르면 가장 빨리 얻는 길을 안내한다
// 「가장 빠르다」는 남은 임무 수와 예상 사냥 횟수를 더한 값이 가장 작다는 뜻이다 (추정)
function makeTrack(A) {
  'use strict';
  var D = A.D, X = A.X, E = A.E, N = A.N, nm = A.nm, IC = A.IC, mem = A.mem, KO = window.KO, RK = A.RK, rkTx = A.rkTx, GATE = D.boss.gate, KS = ['LR', 'HR', 'MR'], RM = matchMedia('(prefers-reduced-motion:reduce)'), SM = matchMedia('(max-width:760px)');
  var STORY = D.quests.filter(function (q) { return q.cat === 'story'; }).sort(function (a, b) { return a.ord - b.ord || a.rk[0] - b.rk[0] || (a.id < b.id ? -1 : 1); }), MAIN = STORY.filter(function (q) { return q.ord <= 70 || q.ord >= 100 && q.ord <= 143; });
  var CAPS = [[29, 'q805'], [49, 'q806'], [1049, 'q1603'], [1069, 'q1604'], [1099, 'q1605']], BASE = { LR: 0, HR: 50, MR: 100 }, MF = {}; window.MHWMAP.fields.forEach(function (f) { MF[f.id] = f; });
  var reg = { story: 1, free: 1, special: 1 }, big = function (m) { return X[m] && X[m].large; };

  // ── 가는 길: 어떤 임무를 마쳐야 하고, 무엇이 남았는가
  function passed(q) {
    if (mem.done[q.id]) return true; if (q.cat !== 'story') return false;
    var last = STORY.filter(function (s) { return mem.done[s.id]; }).pop(), v = q.rk[0];
    if (last && q.ord < last.ord && !(q.ord > 70 && q.ord < 100 && last.ord >= 100)) return true;
    // 랭크만 알 때: 다음 순서의 임무를 받을 수 있는 랭크가 되어야 마친 것으로 본다 (다음 목표와 같은 기준)
    var r = v > 1000 ? mem.mr ? 1000 + mem.mr : 0 : v < 16 && mem.mr > 0 ? 999 : mem.hr || 0, up = MAIN.filter(function (s) { return s.ord > q.ord && s.rk[0] > v && s.rk[0] > 1000 === v > 1000; }).map(function (s) { return s.rk[0]; });
    return q.id === 'q1606' ? r > 1049 : q.id === 'q1602' ? r >= 1024 : up.length && MAIN.indexOf(q) >= 0 ? r >= Math.min.apply(0, up) : r > v;
  }
  function need(ord, rk, pre, ms, self) {
    var got = {}, add = function (id) { if (got[id] || id === self || !X[id]) return; got[id] = 1; (X[id].pre || []).forEach(add); };
    (pre || []).forEach(add); MAIN.forEach(function (s) { if (s.rk[0] <= (rk || 9999) && (ord ? s.ord < ord : s.rk[0] < rk)) add(s.id); });
    (ms || []).forEach(function (m) { var g = GATE[m] && GATE[m][1], i = g ? g.indexOf(self) : -1; if (g) (i < 0 ? g : g.slice(0, i)).forEach(add); });
    CAPS.forEach(function (c) { if (rk > c[0] && rk > 1000 === c[0] > 1000) add(c[1]); }); delete got[self];
    var all = Object.keys(got).map(function (k) { return X[k]; }).sort(function (a, b) { return (a.rk[0] > 1000) - (b.rk[0] > 1000) || a.ord - b.ord || a.rk[0] - b.rk[0]; }), seen = {}, line = []; all.forEach(function put(q) { if (seen[q.id]) return; seen[q.id] = 1; (q.pre || []).forEach(function (p) { if (got[p]) put(X[p]); }); line.push(q); }); all = line; var left = all.filter(function (q) { return !passed(q); }), my = rk > 1000 ? 1000 + (mem.mr || 0) : mem.hr || 0;
    var up = rk && (rk > 1024 || rk > 16 && rk < 1000) && my < rk ? rk - Math.max(my, rk > 1000 ? 1024 : 16) : 0;
    return { all: all, left: left, up: up, rk: rk, cost: left.length + up * .5 };
  }
  // 특별 임무로 처음 만나는 몬스터의 자유 퀘스트는 그 특별 임무를 먼저 마친다
  function intro(q) { if (q.cat !== 'free') return q.pre; var p = (q.pre || []).slice(); q.goals.forEach(function (g) { var a = D.quests.filter(function (x) { return x.rank === q.rank && (x.cat === 'story' || x.cat === 'special') && x.goals.some(function (y) { return y.m === g.m; }); }).sort(function (x, y) { return x.ord - y.ord; })[0]; if (a && a.cat === 'special' && a.ord <= q.ord) p.push(a.id); }); return p; }
  var needQ = function (q) { return need(q.ord, q.rk && q.rk[0], intro(q), q.cat === 'story' ? [] : q.goals.map(function (g) { return g.m; }), q.id); };
  var needM = function (m, R) { return need((X[m].ords || {})[R] || BASE[R], 0, 0, [m]); };
  // 인도하는 땅: 「인도의 노래」 이후. 지대 조건에 MR이 적혀 있으면 랭크 해제 임무까지 센다
  var needL = function (m) { var g = GATE[m], t = g && /MR (\d+)/.exec(g[0]); return need(144, t ? 1000 + +t[1] : 0, 0, g ? [m] : []); };
  // 특수 격투장은 그 몬스터를 먼저 포획해야 열리므로 첫 만남이 될 수 없다
  function den(q) { return q.loc === 'l11' && q.cat === 'free'; }
  // 격퇴와 방어 임무: 아직 토벌할 수 없는 시기라 갈무리 소재가 나오지 않는다
  function rep(q, m) { var o = (X[m].ords || {})[q.rank]; return !!X[m].large && reg[q.cat] && o != null && q.ord < o; }
  function effort(q) { return (den(q) ? 4 : 0) + toil(q); }
  function toil(q) { return Math.max(.4, q.goals.reduce(function (a, g) { return a + (big(g.m) ? g.n || 1 : .15 * (g.n || 1)); }, 0)); }
  var hp = function (q) { return q.x && q.x[4][0] ? q.x[4][0][1] : 1e9; };

  // ── 몬스터
  function monster(id, R) {
    var qs = D.quests.filter(function (q) { return q.rank === R && q.goals.some(function (g) { return g.m === id; }); }), open = qs.filter(function (q) { return reg[q.cat]; }), way = open.filter(function (q) { return !den(q) && !rep(q, id); }), foe = open.filter(function (q) { return rep(q, id); }).sort(function (a, b) { return a.ord - b.ord; }), ev = qs.filter(function (q) { return !reg[q.cat]; });
    var kind = { story: 0, special: 1, free: 2 }, first = way.slice().sort(function (a, b) { return a.ord - b.ord || kind[a.cat] - kind[b.cat] || a.rk[0] - b.rk[0]; })[0], land = R === 'MR' ? lands(id) : [];
    var g = land.length && GATE[id] && /MR (\d+)/.exec(GATE[id][0]); if (g && first && first.rk[0] > 1000 + +g[1]) { first = null; way = []; } // 인도하는 땅에서 먼저 나온다
    var best = (way.length ? way : land.length ? [] : open).map(function (q) { var n = needQ(q); return { q: q, n: n, c: n.cost + effort(q) }; }).sort(function (a, b) { return a.c - b.c || hp(a.q) - hp(b.q); })[0];
    return { id: id, R: R, open: open.filter(function (q) { return foe.indexOf(q) < 0; }), foe: foe, ev: ev, first: first, land: land, best: best, ok: !!(first || ev.length || land.length || !big(id) && D.items.some(function (i) { return i.src.some(function (s) { return s[0] === 'm' && s[1] === id && s[2] === R; }); })) };
  }
  // 인도하는 땅에서 나오는 지대와 가장 낮은 지대 Lv
  function lands(id) { var G = window.MHWMAP.guiding; return A.regions.map(function (r) { var l = [1, 2, 3, 4, 5, 6, 7].filter(function (n) { return (G[r[0]][n] || {})[id]; }); return l.length ? [r[1], l[0], r[0]] : 0; }).filter(Boolean).sort(function (a, b) { return a[1] - b[1]; }); }

  // ── 소재
  var MINOR = /유실물|동반자|약탈|흔적|복장|감정 보수|특별조사/, INV = /^조사 보수/;
  function body(rows) { // 한 마리를 잡고 부위를 모두 노렸을 때 하나 이상 나올 확률
    var by = {}; rows.forEach(function (s) { if (!MINOR.test(s[3]) && !INV.test(s[3]) && !/퀘스트 보수|인도하는 땅/.test(s[3])) by[s[3]] = Math.min(100, (by[s[3]] || 0) + s[5]); });
    var miss = 1; Object.keys(by).forEach(function (k) { miss *= Math.pow(1 - by[k] / 100, k === '갈무리/포획' || k === '갈무리' ? 3 : 1); }); return { miss: miss, by: by };
  }
  var MT = {}; function meets(m, R) { var k = m + R; return k in MT ? MT[k] : MT[k] = !!lands(m).length && R === 'MR' || D.quests.some(function (q) { return reg[q.cat] && q.rank === R && q.goals.some(function (g) { return g.m === m; }); }); }
  var LAND = { '낮음': 0, '중간': 6, '높음': 14, '역전': 10 }, cache = {}, depth = 0;
  function item(id, R) {
    var it = X[id], C = [], byM = {}, byQ = {}, key = id + R; if (cache[key]) return cache[key];
    it.src.forEach(function (s) { if (s[0] === 'm' && s[2] === R && !/출현 임무 미확인/.test(s[3])) (byM[s[1]] = byM[s[1]] || []).push(s); if (s[0] === 'q' && X[s[1]].rank === R) (byQ[s[1]] = byQ[s[1]] || []).push(s); });
    var put = function (o) { if (o.m && !o.q && big(o.m) && !meets(o.m, R)) { o.ev = true; o.e += 60; } o.c = o.n ? o.n.cost + o.e : o.e; C.push(o); };
    D.quests.forEach(function (q) {
      if (q.rank !== R || !byQ[q.id] && !q.goals.some(function (g) { return byM[g.m] && !rep(q, g.m); })) return; var miss = 1, how = {};
      q.goals.forEach(function (g) { var r = byM[g.m]; if (!r || rep(q, g.m)) return; var b = body(r); miss *= Math.pow(b.miss, big(g.m) ? 1 : Math.min(8, g.n || 1)); for (var k in b.by) how[k] = Math.max(how[k] || 0, b.by[k]); });
      var rw = byQ[q.id], p = 0; if (rw) p = Math.min(100, rw.reduce(function (a, s) { return a + (s[3] || 0); }, 0)); else if (!A.QX.rewards(q.id).length) q.goals.forEach(function (g) { (byM[g.m] || []).forEach(function (s) { if (s[3] === '퀘스트 보수') p = Math.max(p, s[5]); }); });
      if (p) how['퀘스트 보수'] = p; miss *= 1 - p / 100; if (miss > .9999) { if (!rw) return; how['퀘스트 보수'] = null; }
      var w = 1 - miss; put({ k: 'q', q: q, m: (q.goals.filter(function (g) { return byM[g.m]; })[0] || q.goals[0] || {}).m, p: miss > .9999 ? null : w, how: how, n: needQ(q), ev: !reg[q.cat], e: toil(q) / Math.max(w, .005) + (den(q) ? 4 : 0) + (reg[q.cat] ? 0 : 60) });
    });
    Object.keys(byM).forEach(function (m) {
      var r = byM[m], b = body(r), inv = r.filter(function (s) { return INV.test(s[3]); }).sort(function (x, y) { return ease(x) - ease(y); })[0], gl = {}, mi = r.filter(function (s) { return MINOR.test(s[3]); }).sort(function (x, y) { return y[5] - x[5]; })[0], n;
      if (inv) put({ k: 'inv', m: m, p: inv[5] / 100, t: inv[3], n: needM(m, R), e: 1.5 + ease(inv) });
      r.forEach(function (s) { var t = /^인도하는 땅\((..)/.exec(s[3]); if (t) gl[t[1]] = Math.min(100, (gl[t[1]] || 0) + s[5]); });
      Object.keys(gl).forEach(function (t) { put({ k: 'land', m: m, t: t, p: gl[t] / 100, n: needL(m), e: LAND[t] + 100 / gl[t] }); });
      if (!big(m) && b.miss < .9999) { n = needM(m, R); put({ k: 'small', m: m, p: 1 - Math.pow(b.miss, 3), how: b.by, n: n, e: .35 / (1 - Math.pow(b.miss, 3)) }); }
      if (mi) put({ k: 'minor', m: m, p: mi[5] / 100, t: mi[3], n: needM(m, R), e: 3 + 200 / mi[5] });
    });
    var OL = { l2: 20, l3: 32, l4: 33, l5: 53, l12: 100, l14: 144 };
    it.src.forEach(function (s) {
      var w = rankOf(s, it), any = w ? 0 : 1; if (w && w !== R) return;
      if (s[0] === 'l' && (s[2] === R || !s[2])) { var p = Math.max(s[6] || 0, s[4] || 0, s[7] || 0) / 100; put({ k: 'l', s: s, p: p || null, n: need(Math.max(BASE[R], OL[s[1]] || 0), 0), e: .3 / (1 - Math.pow(1 - (p || .1), 5)) }); }
      else if (s[0] === 'p' && s[2] === R) put({ k: 'p', s: s, p: s[6] / 100, n: need(BASE[R], 0), e: 4 + 200 / s[6] });
      else if (s[0] === 'b') put({ k: 'b', s: s, any: any, e: .05 });
      else if (s[0] === 'c') { var mt = [s[1], s[2]].filter(Boolean).map(function (t) { return D.items.filter(function (i) { return nm(i) === t; })[0]; }), c = .1; if (depth < 3) { depth++; mt.forEach(function (i) { var r = i && item(i.id, R).list[0]; c += r ? r.c : 8; }); depth--; } else c += 8; put({ k: 'c', s: s, mt: mt, any: any, e: c }); }
      else if (s[0] === 'a') put({ k: 'a', s: s, any: any, n: need(R === 'LR' ? 50 : BASE[R], 0), e: 25 });
      else if ((s[0] === 'e' || s[0] === 't') && !(it.life && /잡기$/.test(s[1]))) put({ k: 't', s: s, any: any, n: /인도하는 땅/.test(s[1]) ? need(144, 0) : any ? null : need(100, 0), e: /미확인/.test(s[1]) ? 900 : /축제|티켓|배포|PS4|이벤트/.test(s[1]) ? 70 : 12 });
    });
    if (it.life) put({ k: 'life', any: 1, e: .4 });
    var seen = {}; C.sort(function (a, b) { return a.c - b.c || (a.q && b.q ? hp(a.q) - hp(b.q) : 0); });
    C = C.filter(function (o) { var k = o.k === 'q' ? 'q' + o.ev + (o.q.goals.map(function (g) { return g.m; }).sort().join() || o.q.id) : o.k === 'l' ? 'l' + o.s[1] : o.k === 'land' ? 'g' + o.m : o.k + (o.m || '') + (o.s && o.k !== 'p' ? o.s[1] : ''); return seen[k] ? 0 : seen[k] = 1; });
    var out = { id: id, R: R, list: C, ok: C.some(function (o) { return !o.any; }) || C.length > 0 && C[0].any && !KS.some(function (k) { return it.src.some(function (s) { return rankOf(s, it) === k; }); }) };
    if (!depth) cache[key] = out; return out;
  }
  // 진행도가 바뀌면 계산을 다시 한다
  var stamp = ''; function fresh() { var k = JSON.stringify([mem.hr, mem.mr, mem.done]); if (k !== stamp) { stamp = k; cache = {}; } }
  function ease(s) { return (/보라/.test(s[3]) ? 3 : /금/.test(s[3]) ? 2 : 1.3) * 100 / s[5]; }
  // 입수처의 랭크. 랭크가 적혀 있지 않아도 아이스본에서만 되는 것은 마스터로 본다
  function rankOf(s, it) { return s[0] === 'q' ? X[s[1]].rank : (s[0] === 'm' || s[0] === 'l' || s[0] === 'p') && s[2] ? s[2] : it.rar > 8 && !it.life || s[1] === 'l12' || s[1] === 'l14' || (s[0] === 'e' || s[0] === 't') && /인도하는 땅|마스터 랭크|무페토|세리에나|돌아올 수 없는/.test(s[1]) ? 'MR' : s[0] === 't' && /^역전|맘-타로트/.test(s[1]) ? 'HR' : ''; }
  var has = function (id, R) { return X[id].src ? item(id, R).ok : monster(id, R).ok; };

  // ── 지도: 가까운 캠프에서 목적지까지
  function map(f, zs, what) {
    var m = MF[f]; if (!m || !zs.length) return ''; var d2 = function (a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1]); }, o = [];
    m.layers.forEach(function (l) { zs.forEach(function (z) { if (!l.z[z]) return; var same = m.camps.filter(function (c) { return c.layer === l.id; }), cs = (same.length ? same : m.camps.slice()).sort(function (a, b) { return d2(a.at, l.z[z].at) - d2(b.at, l.z[z].at); }); o.push([cs[0] ? d2(cs[0].at, l.z[z].at) + (same.length ? 0 : 1e4) : 1e6, l, z, cs[0]]); }); });
    if (!o.length) return ''; o.sort(function (a, b) { return a[0] - b[0]; }); var L = o[0][1], z = o[0][2], c = o[0][3], b = L.box, pad = 40, vb = [b[0] - pad, b[1] - pad, b[2] + 2 * pad, b[3] + 2 * pad], u = Math.max(vb[2] / 380, vb[3] / 260), a = window.MapArt.layers[f + '-' + L.id], t = L.z[z].at, here = zs.filter(function (y) { return L.z[y]; });
    if (vb[2] / vb[3] < 1.45) { var w = vb[3] * 1.45; vb[0] -= (w - vb[2]) / 2; vb[2] = w; }
    var x = c && [(c.at[0] + t[0]) / 2 + (t[1] - c.at[1]) * .16, (c.at[1] + t[1]) / 2 - (t[0] - c.at[0]) * .16];
    return '<figure class="tkmap"><svg viewBox="' + vb.map(function (v) { return v.toFixed(0); }).join(' ') + '" role="img" aria-label="' + E(nm(f)) + ' ' + L.ko + ' 지도. ' + (c ? E(c.n) + '에서 ' : '') + z + '번 구역까지"><image href="art/map/' + f + '-' + L.id + '.webp" x="' + a[0] + '" y="' + a[1] + '" width="' + a[2] + '" height="' + a[3] + '"/>' +
      here.map(function (y) { return '<path class="tkz' + (y === z ? ' on' : '') + '" d="' + L.z[y].d + '" fill-rule="evenodd" stroke-width="' + (1.5 * u).toFixed(1) + '"/>'; }).join('') +
      (c ? '<path class="tkfly" pathLength="100" d="M' + c.at + 'Q' + x.map(Math.round) + ' ' + t + '" stroke-width="' + (4 * u).toFixed(1) + '"/><path class="tkcp" d="M' + c.at[0] + ' ' + (c.at[1] - 10 * u).toFixed(1) + 'l' + (10 * u).toFixed(1) + ' ' + (17 * u).toFixed(1) + 'h' + (-20 * u).toFixed(1) + 'z" stroke-width="' + (2 * u).toFixed(1) + '"/>' : '') +
      here.map(function (y) { var q = L.z[y].at; return '<g class="tkpin' + (y === z ? ' on' : '') + '" transform="translate(' + q[0] + ' ' + q[1] + ') scale(' + u.toFixed(2) + ')"><circle r="14"/><text y="6" text-anchor="middle">' + y + '</text></g>'; }).join('') + '</svg><figcaption><b>' + E(nm(f)) + ' ' + L.ko + ' ' + z + '번 구역</b> ' + what + (c ? '<br><small>' + E(c.n) + (c.z === z ? '와 같은 구역' : (c.layer === L.id ? '' : '(' + m.layers.filter(function (l) { return l.id === c.layer; })[0].ko + ')') + '에서 출발') + (c.d ? ' (' + E(c.d) + ')' : '') + '. 점선은 방향만 표시합니다.</small>' : '') + '</figcaption></figure>';
  }
  function lair(id, f) { var h = MF[f] && MF[f].hab[id], z = h && (h[2].length ? h[2] : h[1]); return z && z.length ? map(f, z, h[2].length ? '휴식처' : '출현 구역') : ''; }

  // ── 화면
  var btn = function (id, t, c) { return '<button type="button" class="' + (c || 'lk') + '" data-s="' + id + '">' + (t || N(id)) + '</button>'; }, pct = function (p) { var v = p * 100; return p == null ? '확률 미확인' : v > 99.4 ? '확정' : v >= 10 ? Math.round(v) + '%' : v.toFixed(1).replace('.0', '') + '%'; }, times = function (p) { var n = 1 / p; return p > .994 ? '1회' : '평균 ' + (n < 3 ? n.toFixed(1).replace('.0', '') : Math.round(n)) + '회'; };
  var qLine = function (q) { return A.star(q) + ' ' + A.CAT[q.cat] + ' 「' + E(nm(q)) + '」'; }, step = function (t, b, c) { return '<li' + (c ? ' class="' + c + '"' : '') + '><div><b class="tkst">' + t + '</b>' + (b || '') + '</div></li>'; };
  function needHtml(n) {
    if (!n) return ''; var h = '', l = n.left, one = function (q) { return '<li>' + btn(q.id) + ' <small>' + rkTx(q.rk[0]) + '</small></li>'; };
    if (l.length) { var nx = l[0], k = l.length - 1; h += step('임무 ' + l.length + '건 완료', '<p>다음 임무: ' + btn(nx.id, '「' + E(nm(nx)) + '」') + ' <small>' + rkTx(nx.rk[0]) + '</small></p><div class="tkgauge" role="img" aria-label="경로의 임무 ' + n.all.length + '건 중 ' + (n.all.length - l.length) + '건 완료"><i style="--p:' + (n.all.length - l.length) / n.all.length + '"></i></div><button type="button" class="btn tkdone" data-a="done" data-q="' + nx.id + '" aria-label="' + E(nm(nx)) + ' 완료로 기록">이 임무 완료</button>' + (k ? '<details class="mini"><summary>남은 임무 ' + l.length + '건 순서대로 보기</summary><ol class="tkq">' + l.map(one).join('') + '</ol></details>' : '')); }
    if (n.up) h += step(rkTx(n.rk) + '까지 랭크 올리기', '<p>자유 퀘스트와 조사를 완료하면 랭크가 오릅니다.</p>');
    return h;
  }
  function questStep(q, tail) { var g = q.goals.filter(function (x) { return big(x.m); })[0]; return step('퀘스트 수주', '<div class="tkcard">' + (g ? IC.m(X[g.m]) : IC.entry(q.id)) + '<div>' + btn(q.id, '「' + E(nm(q)) + '」') + '<small>' + [A.star(q) + ' ' + A.CAT[q.cat], q.rk && rkTx(q.rk[0]) + '부터', q.loc && nm(q.loc), q.x && q.x[0] + '분'].filter(Boolean).map(E).join(' / ') + '</small><small>' + E(A.goalTx(q)) + '</small>' + (q.gate ? '<small>조건: ' + E(q.gate[0]) + '</small>' : '') + '</div></div>' + (tail || '')); }
  function howHtml(how) { var k = Object.keys(how).sort(function (a, b) { return how[b] - how[a]; }); return '<ul class="tkhow">' + k.map(function (x) { return '<li><span>' + E(x) + '</span><i style="--p:' + (how[x] || 0) + '%"></i><b>' + (how[x] == null ? '미확인' : how[x] === 100 ? '확정' : how[x] + '%') + '</b></li>'; }).join('') + '</ul>'; }
  function landStep(id, t) { var l = lands(id), g = GATE[id]; return step('인도하는 땅 탐색', '<p>' + (l.length ? l.map(function (r) { return '<b>' + r[0] + ' Lv' + r[1] + '</b>'; }).join(', ') + '부터 출현' : '출현 지대 미확인') + '</p>' + (t ? '<p>' + t + '</p>' : '') + (g && !/^(키린|라잔|빙설|진오우거|무페토|알바)/.test(g[0]) ? '<p>조건: <b>' + E(g[0]) + '</b></p>' : '') + (l.length ? '<button type="button" class="btn" data-a="where" data-m="' + id + '" data-f="l14" data-r="' + l[0][2] + '" data-l="' + l[0][1] + '">월드맵에서 지대 보기</button>' : '')); }
  function jump(R, ok) { var k = KS.filter(function (r) { return r !== R && ok(r); }); return k.length ? '<div class="row">' + k.map(function (r) { return '<button type="button" class="btn pri" data-tk="rk" data-v="' + r + '">' + RK[r] + ' 경로 보기</button>'; }).join('') + '</div>' : ''; }
  function other(id, R, ok) { return '<div class="tkno"><p><b>' + RK[R] + '에서는 ' + (X[id].src ? '얻을 수 없습니다.' : '만날 수 없습니다.') + '</b></p>' + (jump(R, ok) || '<p>입수 방법은 미확인입니다.</p>') + '</div>'; }
  var head = function (id, sub) { return '<div class="tkhd">' + IC.entry(id) + '<div><h3 tabindex="-1">' + N(id) + '</h3><p>' + sub + '</p></div></div>'; }, known = function () { return mem.hr || mem.mr || STORY.some(function (q) { return mem.done[q.id]; }); };
  var tune = function () { return '<p class="tktune">' + (known() ? '내 진행도(' + (['HR ' + mem.hr, 'MR ' + mem.mr].filter(function (t) { return !/null|undefined| 0$/.test(t); }).join(', ') || '완료 임무 기준') + ')에 맞춘 경로입니다.' : '<b>처음부터 시작하는 경로</b>입니다. 진행도를 입력하면 남은 임무만 안내합니다.') + ' <button type="button" class="lk" data-s="x-rank">' + (known() ? '진행도 변경' : '내 진행도 입력') + '</button></p>'; };
  function monHtml(id, R) {
    var r = monster(id, R), f = r.first, g = GATE[id], h = head(id, RK[R] + ' / ' + (big(id) ? '대형 몬스터' : '소형 몬스터')); if (!r.ok) return h + other(id, R, function (k) { return monster(id, k).ok; });
    if (f) {
      var pre = (f.pre || []).map(function (p) { return btn(p); }).join(', ');
      h += '<section class="tkun"><h4>해금 조건</h4><p class="tklead"><b>' + rkTx(f.rk[0]) + ' ' + A.CAT[f.cat] + ' ' + btn(f.id, '「' + E(nm(f)) + '」') + '</b>부터 사냥할 수 있습니다.</p><ul class="pt">' + (r.foe.length ? '<li>그 전의 ' + r.foe.map(function (q) { return btn(q.id, '「' + E(nm(q)) + '」'); }).join(', ') + '에서는 <b>격퇴만</b> 가능</li>' : '') + (pre ? '<li>선행 임무: ' + pre + '</li>' : '') + (f.gate ? '<li>추가 조건: ' + E(f.gate[0]) + '</li>' : '') + (R === 'MR' && g && !f.gate ? '<li>인도하는 땅: ' + E(g[0]) + '</li>' : '') + (r.land.length ? '<li>인도하는 땅: ' + r.land.map(function (l) { return l[0] + ' Lv' + l[1]; }).join(', ') + '부터 출현</li>' : '') + '</ul></section>';
    } else if (r.land.length) h += '<section class="tkun"><h4>해금 조건</h4><p class="tklead"><b>인도하는 땅에서' + (r.open.length ? ' 먼저</b>' : '만</b> 상시로') + ' 만날 수 있습니다.</p><ul class="pt"><li>' + (g ? E(g[0]) : r.land.map(function (l) { return l[0] + ' Lv' + l[1]; }).join(', ') + '부터 출현') + '</li>' + (r.open.length ? '<li>포획하면 특수 격투장 퀘스트가 열림</li>' : '') + (r.ev.length ? '<li>이벤트 퀘스트 ' + r.ev.length + '건에도 등장</li>' : '') + '</ul></section>';
    else if (r.ev.length) h += '<section class="tkun"><h4>해금 조건</h4><p class="tklead"><b>이벤트 퀘스트에서만</b> 만날 수 있습니다.</p><ul class="pt"><li>배포 중인지 게임 내 알림판에서 확인하십시오.</li></ul></section>';
    else h += '<section class="tkun"><h4>해금 조건</h4><p class="tklead"><b>' + RK[R] + ' 탐색과 퀘스트</b> 도중에 출현합니다.</p></section>';
    var s = '', q; if (r.best) { q = r.best.q; s = needHtml(r.best.n) + questStep(q) + fin(id, q.loc); }
    else if (r.land.length) s = needHtml(needL(id)) + landStep(id) + step('발견과 사냥', '', 'end');
    else if (r.ev.length) { q = r.ev.slice().sort(function (a, b) { return (a.ev && a.ev.st !== 'on') - (b.ev && b.ev.st !== 'on') || (a.rk || [0])[0] - (b.rk || [0])[0]; })[0]; s = needHtml(needQ(q)) + questStep(q, evNote(q)) + fin(id, q.loc); }
    else s = needHtml(needM(id, R)) + step('탐색에서 찾기', '<p>소형 몬스터는 퀘스트 없이 탐색에서도 만납니다.</p>', 'end');
    return h + '<section><h4>최적 경로</h4><ol class="tkway">' + s + '</ol>' + tune() + '</section>' + (r.open.length > (r.best ? 1 : 0) ? '<details class="mini"><summary>' + RK[R] + '에서 만나는 다른 퀘스트 ' + (r.open.length - (r.best ? 1 : 0)) + '건</summary><ul class="tkq">' + r.open.filter(function (x) { return x !== q; }).sort(function (a, b) { return a.rk[0] - b.rk[0]; }).map(function (x) { return '<li>' + btn(x.id) + ' <small>' + rkTx(x.rk[0]) + ' ' + A.CAT[x.cat] + '</small></li>'; }).join('') + '</ul></details>' : '') + '<p class="row">' + btn(id, '몬스터 정보와 약점', 'btn') + '</p>';
  }
  var evNote = function (q) { return '<p><b>' + E(A.qState(q)[0]) + '</b>. 이벤트 퀘스트는 배포 기간에만 수주할 수 있습니다.</p>'; };
  function fin(id, f) { return step('현지에서 추적', lair(id, f) || '<p>' + (f ? E(nm(f)) : '필드') + (MF[f] ? '에서 흔적을 모으면 인도벌레가 위치를 안내합니다.' : '에서 사냥합니다.') + '</p>', 'end'); }
  function wayOf(o, id, R) {
    var evo = o.ev && !o.q ? step('이벤트 확인', '<p>' + btn(o.m) + ' 이벤트 퀘스트가 배포 중인지 게임 내 알림판에서 확인하십시오.</p>') : '', s = o.s, sp = o.k === 'l' && A.spots(id).filter(function (p) { return p.f === s[1] && p.r[R]; })[0];
    if (o.k === 'q') return needHtml(o.n) + questStep(o.q, o.ev ? evNote(o.q) : '') + step('노릴 부위와 보수', howHtml(o.how), MF[o.q.loc] && o.m ? '' : 'end') + (o.m ? fin(o.m, o.q.loc) : '');
    if (o.k === 'inv') return needHtml(o.n) + evo + step('조사 퀘스트 입수', '<p>' + btn(o.m) + ' 흔적을 모아 ' + RK[R] + ' 조사를 받고 조사 자료관에서 등록하십시오.</p><p><b>' + (/보라/.test(o.t) ? '보라' : /금/.test(o.t) ? '금' : '은') + ' 상자</b>가 많은 조사를 고르십시오.</p>') + step('사냥 완료', '<p>상자 한 칸마다 <b>' + pct(o.p) + '</b></p>' + (((X[o.m].hab || [])[0] || [])[0] ? lair(o.m, X[o.m].hab[0][0]) : ''), 'end');
    if (o.k === 'land') return needHtml(o.n) + landStep(o.m, o.t === '역전' ? '<b>역전 개체</b>를 사냥하십시오.' : '지대 Lv <b>' + o.t + '</b> 구간의 확률입니다.') + step('사냥 후 갈무리', '<p>' + btn(o.m) + ' 갈무리 한 번에 <b>' + pct(o.p) + '</b></p>', 'end');
    if (o.k === 'small') return needHtml(o.n) + step('탐색에서 사냥', '<p>' + btn(o.m) + ' 3마리를 잡고 갈무리하십시오.</p>' + howHtml(o.how), 'end');
    if (o.k === 'minor') return needHtml(o.n) + evo + step(E(nm(o.m)) + ' 추적', '<p>' + E(o.t) + '로 얻습니다. 한 번에 <b>' + pct(o.p) + '</b></p>', 'end');
    if (o.k === 'l') return needHtml(o.n) + step(E(nm(s[1])) + ' 탐색', '<p>출발: ' + (s[2] ? RK[s[2]] : '모든 랭크') + ' 탐색</p>') + step('채집', '<p>' + E(A.srcTx(s)) + '</p>' + map(s[1], s[3].length ? s[3] : sp ? sp.r[s[2] || R] || sp.r[R] : [], '채집 구역') + (sp ? '<button type="button" class="btn" data-a="spot" data-f="' + s[1] + '" data-i="' + sp.i + '" data-r="' + R + '">월드맵에서 채집 지점 보기</button>' : ''), 'end');
    if (o.k === 'p') return needHtml(o.n) + step('동료 탐험대 파견', '<p>' + E(A.srcTx(s)) + '</p>', 'end');
    if (o.k === 'b') return step('거점으로 이동', '<p>아스테라 또는 세리에나의 물자보급소</p>') + step('구입', '<p><b>1개 ' + s[1].toLocaleString() + 'z</b> <small>상품은 진행에 따라 늘어납니다.</small></p>', 'end');
    if (o.k === 'c') return step('재료 준비', '<ul class="tkq">' + o.mt.map(function (i, k) { return '<li>' + (i ? btn(i.id) + ' <button type="button" class="tkgo" data-tk="pick" data-v="' + i.id + '">추적</button>' : E(s[1 + k])) + '</li>'; }).join('') + '</ul>') + step('조합', '<p>아이템 메뉴에서 조합하면 <b>' + (s[3] || 1) + '개</b>가 됩니다.</p>', 'end');
    if (o.k === 'a') return needHtml(o.n) + step('마카연금', '<p>' + E(A.srcTx(s).replace('마카연금 / ', '')) + '</p>', 'end');
    if (o.k === 'life') { var f = D.locs.filter(function (l) { return X[id].life[3][l.id]; })[0]; return step(f ? N(f) + ' 탐색' : '필드 탐색', f ? map(f.id, X[id].life[3][f.id], '서식 구역') : '') + step('포획', '<p>' + btn(id, '출현 조건과 포획 요령 보기') + '</p>', 'end'); }
    return needHtml(o.n) + step('입수', '<p>' + E(s[1]) + '</p>', 'end');
  }
  function title(o) { return o.k === 'q' ? (o.m ? N(o.m) + (o.q.goals.length > 1 ? ' 외' : '') : '') + ' ' + (o.ev ? '이벤트 ' : '') + '퀘스트' : o.k === 'inv' ? N(o.m) + ' 조사' : o.k === 'land' ? '인도하는 땅 ' + N(o.m) : o.k === 'small' ? N(o.m) + ' 탐색 사냥' : o.k === 'minor' ? N(o.m) + ' ' + E(o.t) : o.k === 'l' ? N(o.s[1]) + ' 채집' : o.k === 'p' ? N(o.s[1]) + ' 동료 탐험대' : o.k === 'b' ? '물자보급소 구입' : o.k === 'c' ? '조합' : o.k === 'a' ? '마카연금' : o.k === 'life' ? '필드에서 포획' : E(o.s[1]); }
  function odds(o) { return o.k === 'q' ? o.p == null ? '확률 미확인' : '한 번 사냥에 ' + (o.p > .994 ? '확정' : '약 ' + pct(o.p) + ', ' + times(o.p)) : o.k === 'inv' ? '상자 한 칸 ' + pct(o.p) : o.k === 'land' ? '갈무리 한 번 ' + pct(o.p) : o.k === 'l' ? '채집 한 번 ' + (o.p ? (o.p > .994 ? '' : '최대 ') + pct(o.p) : '확률 미확인') : o.k === 'small' ? '3마리 기준 약 ' + pct(o.p) : o.k === 'minor' || o.k === 'p' ? '한 번에 ' + pct(o.p) : o.k === 'b' ? '1개 ' + o.s[1].toLocaleString() + 'z' : ''; }
  function itemHtml(id, R) {
    var r = item(id, R), L = r.list, h = head(id, E(X[id].cat || '소재') + (X[id].rar ? ' / 레어 ' + X[id].rar : '')); if (!L.length) return h + other(id, R, function (k) { return item(id, k).ok; });
    U.alt = Math.min(U.alt, L.length - 1); var o = L[U.alt], od = odds(o), left = o.n ? o.n.left.length : 0;
    var fast = !U.alt && r.ok && !o.any ? KS.filter(function (k) { var x = k !== R && item(id, k); return x && x.ok && !x.list[0].any && x.list[0].c < o.c * .6 - .5; }).sort(function (a, b) { return item(id, a).list[0].c - item(id, b).list[0].c; })[0] : null;
    return h + (fast ? '<div class="tkno"><p><b>' + RK[fast] + ' 경로가 더 빠릅니다.</b> ' + title(item(id, fast).list[0]) + '</p>' + jump(R, function (k) { return k === fast; }) + '</div>' : '') + (r.ok ? '' : '<div class="tkno"><p><b>' + RK[R] + ' 퀘스트와 탐색에서는 나오지 않습니다.</b> 아래는 진행에 따라 열리는 다른 방법입니다.</p>' + jump(R, function (k) { return item(id, k).ok; }) + '</div>') + '<section class="tkun"><h4>' + (U.alt ? '다른 경로 ' + U.alt : '최단 경로') + '</h4><p class="tklead"><b>' + title(o) + '</b></p><p class="tkodds">' + [od, left ? '남은 임무 ' + left + '건' : '', o.any ? '랭크 무관' : ''].filter(Boolean).map(function (t) { return '<span>' + t + '</span>'; }).join('') + '</p></section><section><h4>가는 길</h4><ol class="tkway">' + wayOf(o, id, R) + '</ol>' + (o.n ? tune() : '') + '</section>' +
      (L.length > 1 ? '<section><h4>경로 비교 <small>빠른 순서</small></h4><div class="tkalt">' + L.slice(0, U.all ? 60 : 5).map(function (a, i) { return '<button type="button" data-tk="alt" data-v="' + i + '" aria-pressed="' + (i === U.alt) + '"><i>' + (i + 1) + '</i><span><b>' + title(a) + '</b><small>' + [odds(a), a.n && a.n.left.length ? '남은 임무 ' + a.n.left.length + '건' : '', a.n && a.n.up ? rkTx(a.n.rk) + ' 필요' : ''].filter(Boolean).join(' / ') + '</small></span></button>'; }).join('') + '</div>' + (L.length > 5 && !U.all ? '<button type="button" class="btn" data-tk="all">나머지 ' + (Math.min(60, L.length) - 5) + '개 경로 보기</button>' : '') + '</section>' : '') +
      '<details class="mini"><summary>순서를 정한 기준</summary><ul class="pt"><li><b>남은 임무 수와 예상 사냥 횟수의 합</b>이 작은 순서 (추정)</li><li>본체 갈무리 3회, 부위 파괴와 꼬리 절단은 모두 성공으로 계산</li><li>퀘스트 보수는 한 칸만 계산하므로 실제 확률은 더 높을 수 있음</li><li>이벤트 퀘스트는 배포 기간이 있어 뒤로 배치</li></ul></details><p class="row">' + btn(id, '모든 입수처 보기', 'btn') + '</p>';
  }

  // ── 검색
  var from = null, U = { R: null, id: null, q: '', alt: 0, all: false, more: 0 }, el, inp, out, tab, on = false, IDX = null, CLAW = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 14c4 0 7.500 4 7.500 8.200 0 3.300-2.700 5.300-7.500 5.300s-7.500-2-7.500-5.300C8.500 18 12 14 16 14Z"/><path d="M16 12.500c-1.900 0-2.800-2-2.600-4.500C13.600 5.500 15 3 16 2c1 1 2.400 3.500 2.600 6 .2 2.500-.7 4.500-2.600 4.500ZM8.700 16.500c-1.700.9-3.400-.5-4.400-2.700C3.300 11.500 3.400 8.700 3.800 7.300c1.400.5 3.800 2.100 4.900 4.400 1 2.200 1.600 4-0 4.800ZM23.300 16.500c1.700.9 3.400-.5 4.400-2.700 1-2.300.9-5.100.5-6.500-1.400.5-3.800 2.100-4.900 4.400-1 2.200-1.600 4 0 4.800Z"/></svg>';
  function idx() { if (IDX) return IDX; var add = function (x, t, w) { var s = [nm(x)].concat(A.alias(x.id)).map(KO.norm); return { id: x.id, n: s, en: KO.norm(x.en), t: t, w: w }; }; return IDX = D.monsters.filter(function (m) { return m.large || D.items.some(function (i) { return i.src.some(function (s) { return s[0] === 'm' && s[1] === m.id; }); }) || D.quests.some(function (q) { return q.goals.some(function (g) { return g.m === m.id; }); }); }).map(function (m) { return add(m, '몬스터', m.large ? 0 : 6); }).concat(D.items.filter(function (i) { return i.src.length || i.life; }).map(function (i) { return add(i, i.cat || '소재', 8); })); }
  function find(t) { var q = KO.query(t), r = []; if (!q.s) return r; idx().forEach(function (x) { var s = -1; x.n.forEach(function (n, i) { var m = q.re.exec(n), v = n === q.s ? 0 : m ? m.index ? 20 : 10 : KO.test(n, q) ? 30 : -1; if (v >= 0) { v += i ? 3 : 0; s = s < 0 ? v : Math.min(s, v); } }); if (s < 0 && q.s.length > 2 && x.en.indexOf(q.s) >= 0) s = 40; if (s >= 0) r.push([s + x.w, x.n[0].length, x]); }); return r.sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; }).map(function (a) { return a[2]; }); }
  function mark(t) { var q = KO.query(U.q), r = q.re && KO.span(t, q.re); return r ? E(t.slice(0, r[0])) + '<mark>' + E(t.slice(r[0], r[1])) + '</mark>' + E(t.slice(r[1])) : E(t); }
  function row(x) { var a = has(x.id, U.R), k = a ? '' : KS.filter(function (r) { return has(x.id, r); }).map(function (r) { return RK[r]; }).join(', '); return '<li><button type="button" data-tk="pick" data-v="' + x.id + '"' + (a ? '' : ' class="off"') + '>' + IC.entry(x.id) + '<span><b>' + mark(nm(x.id)) + '</b><small>' + E(x.t) + (a ? '' : ' / ' + (k ? k + '에서 가능' : '입수처 미확인')) + '</small></span></button></li>'; }
  // 탕화 암석처럼 소재함에 들어가지 않는 납품 물건은 퀘스트로 안내한다
  function carried(t) { var q = KO.query(t), a = D.quests.filter(function (x) { return x.type === 'deliver' && KO.test(KO.norm(x.obj), q); }); return a.length ? '<p class="tkcnt" role="status">「' + E(t.trim()) + '」 <b>납품 퀘스트 ' + a.length + '건</b></p><ul class="tkl">' + a.map(function (x) { return '<li><button type="button" data-s="' + x.id + '">' + IC.entry(x) + '<span><b>' + E(x.obj) + '</b><small>' + A.star(x) + ' ' + A.CAT[x.cat] + ' / ' + E(nm(x)) + '</small></span></button></li>'; }).join('') + '</ul>' : ''; }
  function listHtml() {
    var a = find(U.q), n = 12 + U.more; if (KO.query(U.q).s) return a.length ? '<p class="tkcnt" role="status">「' + E(U.q.trim()) + '」 ' + a.length + '건</p><ul class="tkl">' + a.slice(0, n).map(row).join('') + '</ul>' + (a.length > n ? '<button type="button" class="btn" data-tk="more">나머지 ' + (a.length - n) + '건 더 보기</button>' : '') : carried(U.q) || '<p class="tkcnt" role="status"><b>일치하는 이름이 없습니다.</b> 이름의 일부만 입력하십시오.</p>';
    var g = A.next(mem).quests.filter(function (q) { return q.rank === U.R; }).reduce(function (s, q) { return s.concat(q.goals.map(function (x) { return x.m; }).filter(big)); }, []).slice(0, 3), F = D.monsters.filter(function (m) { return m.large && monster(m.id, U.R).first; }).sort(function (x, y) { return x.ords[U.R] - y.ords[U.R]; }), hot = { LR: ['화룡의 역린'], HR: ['화룡의 홍옥', '고룡의 피'], MR: ['화룡의 하늘비늘', '고룡의 대보옥'] }[U.R], it = hot.map(function (t) { return D.items.filter(function (i) { return i.ko === t; })[0]; }).filter(Boolean);
    var by = function (id) { return idx().filter(function (x) { return x.id === id; })[0]; };
    return (g.length ? '<h4>다음 목표</h4><ul class="tkl">' + g.map(by).map(row).join('') + '</ul>' : '') + (it.length ? '<h4>소재 예시</h4><ul class="tkl">' + it.map(function (i) { return row(by(i.id)); }).join('') + '</ul>' : '') + '<h4>' + RK[U.R] + ' 대형 몬스터 <small>만나는 순서</small></h4><div class="tkgrid">' + F.map(function (m) { return '<button type="button" data-tk="pick" data-v="' + m.id + '">' + IC.m(m) + '<span>' + E(nm(m)) + '</span></button>'; }).join('') + '</div>';
  }
  function draw(anim) {
    fresh(); el.querySelectorAll('[data-tk=rk][data-r]').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.r === U.R); }); el.dataset.r = U.R;
    out.innerHTML = U.id ? '<button type="button" class="tkback" data-tk="back">검색으로 돌아가기</button><div class="tkres' + (U.did ? ' go' : '') + '">' + (U.did && mem.done[U.did] ? '<p class="tkdid" role="status"><span><b>「' + E(nm(X[U.did])) + '」</b> 완료로 기록했습니다.</span><button type="button" class="lk" data-a="done" data-q="' + U.did + '">되돌리기</button></p>' : '') + (X[U.id].src ? itemHtml(U.id, U.R) : monHtml(U.id, U.R)) + '</div>' : listHtml(); if (anim) { out.scrollTop = 0; fly(); }
  }
  // 고른 대상으로 인도벌레가 모여드는 움직임
  function fly() { if (RM.matches || !out.animate || !U.id) return; var t = out.querySelector('.tkhd>:first-child'), a = inp.getBoundingClientRect(); if (!t) return; var b = t.getBoundingClientRect(), p = el.getBoundingClientRect(); for (var i = 0; i < 9; i++) { var d = document.createElement('i'); d.className = 'tkbug'; el.appendChild(d); var x0 = a.left - p.left + a.width * Math.random(), y0 = a.top - p.top + a.height / 2, x1 = b.left - p.left + b.width / 2, y1 = b.top - p.top + b.height / 2, k = (Math.random() - .5) * 120; d.animate([{ transform: 'translate(' + x0 + 'px,' + y0 + 'px) scale(.4)', opacity: 0 }, { transform: 'translate(' + ((x0 + x1) / 2 + k) + 'px,' + ((y0 + y1) / 2 - 20) + 'px) scale(1.2)', opacity: 1, offset: .55 }, { transform: 'translate(' + x1 + 'px,' + y1 + 'px) scale(.5)', opacity: 0 }], { duration: 620 + i * 45, delay: i * 25, easing: 'ease-in-out', fill: 'both' }).onfinish = d.remove.bind(d); } }
  function pickRank() { return mem.mr ? 'MR' : mem.hr > 10 ? 'HR' : 'LR'; }
  function pick(id) { U.id = id; U.alt = 0; U.all = false; if (!has(id, U.R)) { var k = KS.filter(function (r) { return has(id, r); }); if (k.length) U.R = k[0]; } draw(true); var h = out.querySelector('h3'); if (h) h.focus({ preventScroll: true }); }
  function lock(v) { document.documentElement.classList.toggle('tklock', v); A.inert(v); }
  function open(id, R, by) { from = by || null; if (R) U.R = R; if (!on) { U.R = U.R || pickRank(); el.hidden = false; tab.setAttribute('aria-expanded', 'true'); on = true; void el.offsetWidth; el.classList.add('on'); if (SM.matches) lock(true); } if (id) pick(id); else { draw(); inp.focus({ preventScroll: true }); } }
  function close(quiet) { if (!on) return; on = false; el.classList.remove('on'); lock(false); tab.setAttribute('aria-expanded', 'false'); var hide = function () { if (!on) el.hidden = true; }; if (RM.matches || quiet) hide(); else setTimeout(hide, 220); if (!quiet) (from && from.isConnected ? from : tab).focus({ preventScroll: true }); from = null; }
  function mount() {
    tab = document.createElement('button'); tab.type = 'button'; tab.id = 'tkb'; tab.setAttribute('aria-expanded', 'false'); tab.setAttribute('aria-controls', 'trk'); tab.setAttribute('aria-describedby', 'tktip'); tab.innerHTML = CLAW + '<span>추적</span><span id="tktip" role="tooltip"><b>몬스터와 소재 추적</b>몬스터: 해금 조건과 최적 경로<br>소재: 가장 빨리 얻는 경로</span>';
    el = document.createElement('aside'); el.id = 'trk'; el.hidden = true; el.setAttribute('role', 'dialog'); el.setAttribute('aria-labelledby', 'tkt');
    el.innerHTML = '<header>' + CLAW + '<h2 id="tkt">추적</h2><button type="button" data-tk="x">닫기</button></header><div class="tkq0"><div class="tkrk" role="group" aria-label="랭크">' + KS.map(function (r) { return '<button type="button" data-tk="rk" data-r="' + r + '" data-v="' + r + '" aria-pressed="false">' + RK[r] + '</button>'; }).join('') + '</div><label for="tkin">몬스터 또는 소재 이름</label><input id="tkin" type="search" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search" placeholder="예: 리오레우스, 화룡의 홍옥"></div><div class="tkout"></div>';
    document.body.appendChild(tab); document.body.appendChild(el); inp = el.querySelector('#tkin'); out = el.querySelector('.tkout');
    tab.addEventListener('click', function () { on ? close() : open(); });
    inp.addEventListener('input', function () { U.q = inp.value; U.id = U.did = null; U.more = 0; draw(); out.scrollTop = 0; });
    inp.addEventListener('keydown', function (e) { if (e.isComposing || e.keyCode === 229) return; if (e.key === 'Enter') { var a = find(U.q)[0]; if (a) { e.preventDefault(); pick(a.id); } } else if (e.key === 'ArrowDown') { var b = out.querySelector('button'); if (b) { e.preventDefault(); b.focus(); } } });
    el.addEventListener('keydown', function (e) { if (e.key !== 'Escape' || e.isComposing) return; e.preventDefault(); e.stopPropagation(); if (e.target === inp && inp.value) { inp.value = U.q = ''; draw(); } else close(); });
    el.addEventListener('click', function (e) {
      var dn = e.target.closest('[data-a=done]'); if (dn) { U.did = mem.done[dn.dataset.q] ? null : dn.dataset.q; setTimeout(function () { var b = out.querySelector('.tkdone') || out.querySelector('.tkdid button') || out.querySelector('h3'); if (on && b) b.focus({ preventScroll: true }); }); return; } U.did = null; if (e.target.closest('[data-a]')) { if (innerWidth < 1100) close(true); return; } var t = e.target.closest('[data-tk]'); if (!t) return; var v = t.dataset.v;
      switch (t.dataset.tk) { case 'x': close(); break; case 'rk': U.R = v; U.alt = 0; U.all = false; draw(true); if (!t.dataset.r) el.querySelector('[data-r=' + v + ']').focus(); break; case 'pick': pick(v); break; case 'back': U.id = null; draw(true); inp.focus({ preventScroll: true }); break; case 'more': U.more += 40; draw(); break; case 'all': U.all = true; draw(); break; case 'alt': U.alt = +v; draw(true); var b = out.querySelector('.tkun'); out.scrollTo({ top: b.offsetTop - 12, behavior: RM.matches ? 'auto' : 'smooth' }); var n = out.querySelector('[data-tk=alt][data-v="' + v + '"]'); if (n) n.focus({ preventScroll: true }); break; }
    });
    var x0 = null, y0, dx, way; // 휴대폰: 오른쪽으로 밀면 창이 손가락을 따라오고, 충분히 밀면 닫힌다
    el.addEventListener('touchstart', function (e) { x0 = SM.matches && e.touches.length === 1 && !e.target.closest('input') ? e.touches[0].clientX : null; y0 = e.touches[0].clientY; dx = 0; way = 0; }, { passive: true });
    el.addEventListener('touchmove', function (e) { if (x0 == null) return; var a = e.touches[0].clientX - x0, b = e.touches[0].clientY - y0; if (!way && Math.max(Math.abs(a), Math.abs(b)) > 10) way = a > Math.abs(b) * 1.5 ? 1 : 2; if (way === 2) { x0 = null; return; } if (way !== 1) return; dx = Math.max(0, a); el.style.transition = 'none'; el.style.transform = 'translateX(' + dx + 'px)'; }, { passive: true });
    ['touchend', 'touchcancel'].forEach(function (t) { el.addEventListener(t, function () { if (x0 == null && !dx) return; x0 = null; el.style.transition = ''; el.style.transform = ''; if (t === 'touchend' && dx > 90) close(); dx = 0; }); });
    SM.addEventListener && SM.addEventListener('change', function () { if (on) lock(SM.matches); });
  }
  return { passed: passed, lair: lair, mount: mount, open: open, close: close, refresh: function () { if (on) draw(); }, relock: function () { if (on && SM.matches) lock(true); }, monster: monster, item: function (id, R) { fresh(); return item(id, R); }, title: title, odds: odds, html: function (id, R) { fresh(); U.alt = 0; return X[id].src ? itemHtml(id, R) : monHtml(id, R); }, find: find };
}
