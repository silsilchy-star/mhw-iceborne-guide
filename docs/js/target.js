// 타겟 세팅: 몬스터를 찾고 난도를 고르면 다섯 가지를 한 화면에서 답한다
// 1 무기별 유리한 세팅  2 얻는 아이템  3 약점 부위  4 등장 장소  5 조합과 재료 추적 (craft.js)
function makeTarget(A) {
  'use strict';
  var D = A.D, X = A.X, E = A.E, N = A.N, nm = A.nm, IC = A.IC, V = A.V, RK = A.RK, KS = ['LR', 'HR', 'MR'], WK = ['ls', 'db', 'sa', 'cb'], RM = matchMedia('(prefers-reduced-motion:reduce)');
  var U = { q: '', all: false, how: '', focus: '' }, AT = {}, BIG = D.monsters.filter(function (m) { return m.large; }), fail = {};
  // 난도는 퀘스트의 랭크를 따른다. 그 랭크의 퀘스트로 만든 묶음이 없으면 구간의 랭크로 찾는다
  D.quests.forEach(function (q) { if (q.cat !== 'arena') q.goals.forEach(function (g) { if (X[g.m].large) (AT[g.m] = AT[g.m] || {})[q.rank] = 1; }); });
  function segRank(s) { return s[0] === 'I' ? 'MR' : +s[2] <= 4 ? 'LR' : 'HR'; }
  function pairs(m, R) { var a = D.pairs.filter(function (p) { return p.m === m; }), b = a.filter(function (p) { return X[p.q].rank === R; }); return (b.length ? b : a.filter(function (p) { return segRank(p.seg) === R; })).sort(function (x, y) { return x.R - y.R || x.T - y.T; }); }
  function rankOf(p) { return X[p.q].rank; }
  var ord = function (m) { var o = m.ords || {}; return o.LR || o.HR || o.MR || 999; };
  BIG.sort(function (a, b) { return ord(a) - ord(b); });
  function pick(m, R) { return pairs(m, R).filter(function (p) { return p.seg === V.ts; })[0] || pairs(m, R).filter(function (p) { return A.met(p.R) === true; }).pop() || pairs(m, R)[0]; }

  // ── 고르기
  function found() { return KO.sift(BIG, function (m) { return [nm(m), m.en].concat(A.alias(m.id)).join('/'); }, U.q); }
  function tiles() {
    var L = U.q ? found() : BIG; if (!L.length) return '<p>「' + E(U.q) + '」에 해당하는 대형 몬스터가 없습니다. 이름의 일부로 다시 검색하십시오.</p>';
    return '<p class="s sub">' + (U.q ? '검색 결과 <b>' + L.length + '종</b>' : '대형 몬스터 <b>' + L.length + '종</b> / 처음 만나는 순서') + '</p><div class="tgl">' + L.map(function (m) { return '<button type="button" data-tg="m" data-v="' + m.id + '" aria-pressed="' + (V.tm === m.id) + '">' + IC.m(m) + '<b>' + N(m) + '</b><small>' + KS.filter(function (r) { return AT[m.id][r]; }).map(function (r) { return RK[r]; }).join(', ') + '</small></button>'; }).join('') + '</div>';
  }
  function shown() { return !V.tm || U.all || !!U.q; }
  function picker() {
    var m = V.tm && X[V.tm];
    return '<section class="card tgp" aria-label="타겟 선택"><div class="tgs"><h2 id="tg1"><i aria-hidden="true">1</i>몬스터 검색</h2><div class="tgq"><input id="tgq" type="search" autocomplete="off" aria-labelledby="tg1" placeholder="예: 리오레우스, 벨리" value="' + E(U.q) + '">' + (m ? '<button type="button" class="btn" data-tg="all" aria-expanded="' + shown() + '" aria-controls="tgr">' + (shown() ? '목록 접기' : '전체 목록') + '</button>' : '') + '</div></div>' +
      '<div class="tgs"><h2 id="tg2"><i aria-hidden="true">2</i>난도 선택</h2><div class="tgk" role="group" aria-labelledby="tg2">' + KS.map(function (r) { var ok = m && AT[m.id][r], p = ok && pairs(m.id, r)[0]; return '<button type="button" data-tg="r" data-v="' + r + '" aria-pressed="' + (!!m && V.tr === r) + '"' + (ok ? '' : ' disabled') + '><b>' + RK[r] + '</b><small>' + (!m ? '몬스터를 먼저 선택' : ok ? A.rkTx(p.R) + '부터' : '등장하지 않음') + '</small></button>'; }).join('') + '</div></div><div id="tgr"' + (shown() ? '' : ' hidden') + '>' + tiles() + '</div></section>';
  }

  // ── 1 무기별 세팅
  function sorted(w, p) {
    var L = A.pairLoads(w, p).filter(function (l) { return A.isRec(l) && !l.late && !/^(final|black)$/.test(l.v); }); if (!L.length) return null;
    var bs = L.filter(function (l) { return l.v === 'basic' || l.vs && l.vs.indexOf('basic') >= 0; })[0] || L[0], g = A.phg(bs), fast = function (l) { return (l.vs || [l.v]).indexOf('fast') >= 0; }, same = L.filter(function (l) { return A.phg(l) === g && !fast(l); }).sort(function (a, b) { return A.power(b, p) - A.power(a, p); });
    // 가장 잘 통하는 속성의 무기가 추천에 없으면, 그 속성에서 화력이 가장 높은 조합을 함께 견준다
    var T = A.topEl(X[p.m]), has = function (l) { return !X[l.weapon].hidden && X[l.weapon].el.some(function (e) { return T.indexOf(e[0]) >= 0; }); }, none = false;
    if (T.length && !L.some(has)) { var z = A.pairLoads(w, p).filter(function (l) { return !l.late && !/^(final|black)$/.test(l.v) && A.phg(l) === g && has(l); }).sort(function (a, b) { return A.power(b, p) - A.power(a, p); })[0]; if (z) { same.push(z); same.sort(function (a, b) { return A.power(b, p) - A.power(a, p); }); } else none = true; }
    return { none: none && T, top: same[0], rest: same.slice(1).concat(L.filter(function (l) { return A.phg(l) !== g || fast(l); })), g: g };
  }
  function why(w, m) {
    var e = w.el.filter(function () { return !w.hidden; })[0], s = e && A.starOf(m, e[0]);
    if (!e) return '<b>물리 위주</b>: 속성에 기대지 않고 약점 부위를 공격';
    return s === '✕' ? '<b>물리 위주</b>: ' + A.EL[e[0]] + '속성은 통하지 않음' : '<b>' + A.EL[e[0]] + (/^(poison|sleep|paralysis|blast)$/.test(e[0]) ? '' : '속성') + ' ' + s + '</b>' + (s.length > 2 ? ': 가장 잘 통하는 등급' : s.length > 1 ? ': 잘 통함' : ': 조금 통함');
  }
  function link(w, p, l) { return '#setup-' + w + '-' + p.seg + '-' + l.v + (p.main ? '' : '-' + p.m); }
  function weaponCard(w, p) {
    var h = '<li class="tgw" id="tgw-' + w + '"><h3>' + IC.w(w) + E(D.W[w].ko) + '</h3>', ready = A.need(w), S = (ready || p.main) && sorted(w, p);
    if (!S) return h + (fail[w] ? '<p>장비 구성을 불러오지 못했습니다. <button type="button" class="btn" data-tg="retry" data-v="' + w + '">다시 불러오기</button></p>' : '<p class="tgwait">장비 구성을 불러오는 중입니다.</p>') + '</li>';
    var l = S.top, x = X[l.weapon], m = X[p.m], mx = A.power(l, p), pt = function (id) { return '<button type="button" class="lk" data-s="' + id + '" data-ctx="' + l.id + '">' + IC.entry(X[id]) + '<span>' + N(id) + '</span></button>'; };
    return h + '<p class="tgy">' + why(x, m) + (S.none ? '<br><small class="sub">가장 잘 통하는 ' + S.none.map(function (k) { return A.EL[k]; }).join(', ') + '속성 무기는 이 시기의 조합에 없음</small>' : '') + '</p><button type="button" class="tgx" data-s="' + x.id + '" data-ctx="' + l.id + '">' + IC.weapon(x) + '<span><b>' + N(x) + '</b><small>공격력 ' + x.atk + ', 회심 ' + x.aff + '%, ' + A.elTxt(x) + (x.phial ? ', ' + A.PH[x.phial] : '') + '</small></span></button>' +
      '<p class="tgk2"><small class="sub">핵심 스킬</small><br><b>' + A.skTx(l, 5) + '</b></p><ul class="tga">' + l.armor.concat(l.charm || []).map(function (id) { return '<li>' + pt(id) + '</li>'; }).join('') + '</ul>' +
      '<h4>용도별 비교</h4><ul class="tgv">' + [l].concat(S.rest).map(function (y, i) { var ok = A.phg(y) === S.g, v = Math.round(A.power(y, p) / mx * 100); return '<li><a class="tgva" href="' + link(w, p, y) + '"><span>' + E(y.label) + (A.isRec(y) ? '' : ' 무기') + (i ? '' : ' <em>가장 유리</em>') + '<small>' + N(y.weapon) + '</small></span>' + (ok ? '<u aria-hidden="true"><i style="width:' + Math.min(100, v) + '%"></i></u><b>' + v + '</b>' : '<small class="tgno">병이 달라 비교 제외</small>') + '</a></li>'; }).join('') + '</ul><p><a class="btn" href="' + link(w, p, l) + '">' + E(D.W[w].ko) + ' 장식품과 제작 소재</a></p></li>';
  }
  function cur() { return U.w || V.w || 'ls'; }
  function setups(p, P) {
    return '<section class="card tgc" id="tg-set"><h2><i aria-hidden="true">1</i>유리한 세팅</h2>' + (P.length > 1 ? '<div class="chips" role="group" aria-label="사냥하는 시기">' + P.map(function (y, i) { return '<button type="button" data-tg="s" data-v="' + y.seg + '" aria-pressed="' + (y === p) + '">' + (i ? '' : '첫 사냥 ') + A.rkTx(y.R) + '</button>'; }).join('') + '</div>' : '') +
      '<p class="s"><b>' + A.rkTx(p.R) + '까지 해금되는 장비</b>로 계산했습니다. <span class="sub">숫자는 같은 무기 안에서 가장 높은 화력을 100으로 본 추정값입니다. 다른 무기끼리는 비교하지 않습니다.</span></p>' + (p.seg[0] === 'W' ? '<p class="s sub"><b>「빠른 진행」</b>은 수비대 무기를 쓰는 별도 세팅이라 순위에서 뺐습니다. 100을 넘으면 화력이 더 높다는 뜻입니다.</p>' : '') + '<div class="chips tgwk" role="group" aria-label="무기">' + WK.map(function (w) { return '<button type="button" data-tg="w" data-v="' + w + '" aria-pressed="' + (w === cur()) + '">' + E(D.W[w].ko) + '</button>'; }).join('') + '</div><ul class="tgws" data-w="' + cur() + '">' + WK.map(function (w) { return weaponCard(w, p); }).join('') + '</ul></section>';
  }

  // ── 2 얻는 아이템
  var HOW = [['갈무리', /갈무리/], ['부위 파괴', /파괴|채굴/], ['보수', /보수/], ['인도하는 땅', /^인도하는 땅/], ['그 밖', /./]];
  function kind(h) { return HOW.filter(function (k) { return k[1].test(h); })[0][0]; }
  function drops(m, R) { return D.items.map(function (i) { return [i, i.src.filter(function (s) { return s[0] === 'm' && s[1] === m && s[2] === R; }).sort(function (a, b) { return b[5] - a[5]; })]; }).filter(function (x) { return x[1].length; }).sort(function (a, b) { return b[0].rar - a[0].rar || a[1][0][5] - b[1][0][5]; }); }
  function dropList(m, R) {
    var a = drops(m, R).map(function (x) { return [x[0], U.how ? x[1].filter(function (s) { return kind(s[3]) === U.how; }) : x[1]]; }).filter(function (x) { return x[1].length; }); if (U.how) a.sort(function (x, y) { return y[1][0][5] - x[1][0][5]; });
    var row = function (x) { var s = x[1]; return '<li><button type="button" data-s="' + x[0].id + '">' + (A.MatArt.has(x[0].id) ? A.MatArt.icon(x[0].id) : IC.entry(x[0])) + '<span><b>' + N(x[0]) + '</b><small class="sub">레어 ' + x[0].rar + '</small></span><span class="tgow">' + s.slice(0, 3).map(function (y) { return '<span>' + E(y[3]) + (y[4] > 1 ? ' ×' + y[4] : '') + ' <b>' + (y[5] === 100 ? '확정' : y[5] + '%') + '</b></span>'; }).join('') + (s.length > 3 ? '<small class="sub">외 ' + (s.length - 3) + '가지</small>' : '') + '</span></button></li>'; }, box = function (l) { return '<ul class="tgd">' + l.map(row).join('') + '</ul>'; };
    return box(a.length > 12 ? a.slice(0, 10) : a) + (a.length > 12 ? '<details><summary>나머지 아이템 ' + (a.length - 10) + '종</summary>' + box(a.slice(10)) + '</details>' : '');
  }
  function items(m, R) {
    var a = drops(m, R), ks = HOW.map(function (k) { return k[0]; }).filter(function (k) { return a.some(function (x) { return x[1].some(function (s) { return kind(s[3]) === k; }); }); }); if (ks.indexOf(U.how) < 0) U.how = '';
    return '<section class="card tgc" id="tg-item"><h2><i aria-hidden="true">2</i>얻는 아이템 <small class="sub">' + RK[R] + ' ' + a.length + '종</small></h2><div class="chips" role="group" aria-label="얻는 방법">' + [''].concat(ks).map(function (k) { return '<button type="button" data-tg="h" data-v="' + k + '" aria-pressed="' + (U.how === k) + '">' + (k || '전체') + '</button>'; }).join('') + '</div><p class="s sub">레어도가 높은 순서입니다. 얻는 방법을 고르면 확률이 높은 순서로 바뀝니다.</p><div id="tgd">' + dropList(m, R) + '</div></section>';
  }

  // ── 3 약점 부위
  function lead(m) { var z = m.hz.slice().sort(function (a, b) { return b[1] - a[1]; }), a = z.filter(function (x) { return x[1] >= 45; }).slice(0, 3); return [a.length ? a : z.slice(0, 1), a.length]; }
  function weak(m) {
    var L = lead(m), e = A.topEl(m), best = e.map(function (k) { var c = 4 + ['fire', 'water', 'thunder', 'ice', 'dragon'].indexOf(k), z = m.hz.slice().sort(function (a, b) { return b[c] - a[c]; })[0]; return z[c] ? A.EL[k] + '속성은 ' + z[0] + ' ' + z[c] : ''; }).filter(Boolean);
    return '<section class="card tgc" id="tg-weak"><h2><i aria-hidden="true">3</i>약점 부위</h2><p class="tgo">' + (L[1] ? '<b>' + L[0].map(function (z) { return E(z[0]) + ' ' + z[1]; }).join(', ') + '</b> <span class="sub">절단 공격이 잘 통하는 부위</span>' : '<b>절단이 잘 통하는 부위(45 이상)가 없습니다.</b> <span class="sub">가장 높은 부위: ' + E(L[0][0][0]) + ' ' + L[0][0][1] + '</span>') + '</p><p class="s"><b>약점 속성</b><br>' + A.weakHtml(m) + (best.length ? '<br><span class="sub">' + E(best.join(', ')) + '</span>' : '') + '</p><div class="tg2"><div>' + A.FX.parts(m) + '</div><div>' + A.FX.tough(m) + '</div></div><details><summary>육질 표</summary>' + A.FX.zones(m) + '</details></section>';
  }

  // ── 4 등장 장소
  function places(m, R) { return (m.hab || []).filter(function (h) { return A.at(h[0], R).some(function (y) { return y.m === m.id; }); }); }
  function guiding(m, R) { return R !== 'MR' ? [] : A.regions().map(function (r) { var l = [1, 2, 3, 4, 5, 6, 7].filter(function (n) { return (window.MHWMAP.guiding[r[0]][n] || {})[m.id]; }); return l.length ? [r, l] : null; }).filter(Boolean); }
  function quests(m, R) { var c = { story: 0, special: 1, free: 2, event: 3, challenge: 4 }, off = function (q) { return q.ev && q.ev.st === 'end' ? 1 : 0; }; return D.quests.filter(function (q) { return q.cat !== 'arena' && q.rank === R && q.goals.some(function (g) { return g.m === m.id; }); }).sort(function (a, b) { return off(a) - off(b) || c[a.cat] - c[b.cat] || (a.rk ? a.rk[0] : 9999) - (b.rk ? b.rk[0] : 9999); }); }
  function where(m, R) {
    var P = places(m, R), G = guiding(m, R), Q = quests(m, R), row = function (q) { var s = A.qState(q); return '<li><span>' + A.li(q.id, A.star(q) + ' ' + N(q)) + '<br><small class="sub">' + (q.loc ? N(q.loc) + ' / ' : '') + (q.rk ? A.rkTx(q.rk[0]) + ' 이상' : '수주 랭크 미확인') + '</small></span><span class="badge ' + s[1] + '">' + s[0] + '</span></li>'; };
    return '<section class="card tgc" id="tg-where"><h2><i aria-hidden="true">4</i>등장 장소</h2>' + A.gate(m.id) + (P.length ? '<p class="s">지도의 숫자는 <b>휴식처</b> 구역입니다. 약해지면 이곳에서 잠듭니다.</p><div class="tgm">' + P.map(function (h) { return '<div>' + (A.lair(m.id, h[0]) || '<p><b>' + N(h[0]) + '</b></p>') + '<button type="button" class="btn" data-a="where" data-m="' + m.id + '" data-f="' + h[0] + '">' + N(h[0]) + ' 월드맵에서 보기</button></div>'; }).join('') + '</div>' : '<p class="tgo"><b>탐색으로는 만날 수 없습니다.</b> <span class="sub">아래 퀘스트' + (G.length ? '나 인도하는 땅' : '') + '에서 등장합니다.</span></p>') +
      (G.length ? '<h3>인도하는 땅</h3><div class="row">' + G.map(function (g) { var l = g[1]; return '<button type="button" class="btn" data-a="where" data-m="' + m.id + '" data-f="l14" data-r="' + g[0][0] + '" data-l="' + l[0] + '">' + E(g[0][1]) + ' <small class="sub">Lv ' + (l[l.length - 1] - l[0] === l.length - 1 ? l[0] + (l.length > 1 ? '~' + l[l.length - 1] : '') : l.join(', ')) + '</small></button>'; }).join('') + '</div>' : '') +
      '<h3>' + RK[R] + ' 퀘스트 <small class="sub">' + Q.length + '건</small></h3><ul class="mat tgqs">' + Q.slice(0, 5).map(row).join('') + '</ul>' + (Q.length > 5 ? '<details><summary>나머지 퀘스트 ' + (Q.length - 5) + '건</summary><ul class="mat tgqs">' + Q.slice(5).map(row).join('') + '</ul></details>' : '') + '</section>';
  }

  // ── 5 준비물 조합과 재료 추적
  function craft(m, R) { return '<section class="card tgc" id="tg-craft"><h2><i aria-hidden="true">5</i>조합과 재료 추적</h2><p class="s"><b>이 몬스터에게 통하는 준비물</b>입니다. 고르면 조합법, 재료 입수처, 채집 지도가 나옵니다.</p>' + A.craft().target(m, R) + '</section>'; }

  // ── 고른 대상
  function hero(m, R, p) {
    var L = lead(m)[0], P = places(m, R), G = guiding(m, R), Q = quests(m, R), e = A.topEl(m).map(function (k) { return A.EL[k]; }).join(', ');
    var J = [['set', '유리한 세팅', e ? e + '속성 약점' : '물리 위주'], ['item', '얻는 아이템', drops(m.id, R).length + '종'], ['weak', '약점 부위', E(L[0][0])], ['where', '등장 장소', P.length ? N(P[0][0]) + (P.length > 1 ? ' 외 ' + (P.length - 1) + '곳' : '') : G.length ? '인도하는 땅' : Q[0] && Q[0].loc ? N(Q[0].loc) : '퀘스트'], ['craft', '조합과 재료 추적', '준비물 ' + A.craft().pack(m, R).length + '종']];
    return '<section class="tgt" aria-label="선택한 타겟"><div class="tgi">' + IC.m(m) + '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M8 30V8h22M70 8h22v22M92 70v22H70M30 92H8V70"/></svg></div><div class="tgn"><p>' + RK[R] + ' 랭크 / ' + A.rkTx(pairs(m.id, R)[0].R) + '부터</p><h1 tabindex="-1">' + N(m) + '</h1><button type="button" class="btn" data-s="' + m.id + '">몬스터 상세 정보</button></div><ol class="tgj">' + J.map(function (j, i) { return '<li><button type="button" data-tg="j" data-v="' + j[0] + '"><i aria-hidden="true">' + (i + 1) + '</i><span>' + j[1] + '<b>' + j[2] + '</b></span></button></li>'; }).join('') + '</ol></section>';
  }
  function html() {
    var m = V.tm && X[V.tm], R = V.tr, p = m && R && pick(m.id, R), h = '<div class="wrap stack tgpage">' + (p ? '<p class="ttl">타겟 세팅</p>' : '<h1 class="ttl">타겟 세팅</h1>') + picker();
    if (!m) return h + '<p class="keyline"><b>몬스터를 고르면</b> 유리한 세팅, 얻는 아이템, 약점 부위, 등장 장소, 준비물 조합을 보여 줍니다.</p></div>';
    if (!p) return h + '<p class="keyline tgask">' + IC.m(m) + '<span><b>' + N(m) + '</b>의 난도를 선택하십시오.<br>난도에 따라 세팅과 얻는 아이템이 달라집니다.</span></p></div>';
    return h + hero(m, R, p) + setups(p, pairs(m.id, R)) + items(m.id, R) + weak(m) + where(m, R) + craft(m, R) + '</div>';
  }

  // ── 주소와 조작
  function parse(a) { var m = X[a[1]]; V.tm = m && m.large && /^m\d+$/.test(a[1]) ? a[1] : null; V.tr = V.tm && KS.indexOf(a[2]) >= 0 && AT[V.tm][a[2]] ? a[2] : null; var one = V.tm && KS.filter(function (r) { return AT[V.tm][r]; }); if (one && one.length === 1) V.tr = one[0]; V.ts = V.tr && pairs(V.tm, V.tr).some(function (p) { return p.seg === a[3]; }) ? a[3] : null; }
  function url(s) { return s.tm ? '-' + s.tm + (s.tr ? '-' + s.tr + (s.ts ? '-' + s.ts : '') : '') : ''; }
  function list() { var r = document.getElementById('tgr'), b = document.querySelector('.tgq [data-tg=all]'); if (!r) return; r.innerHTML = tiles(); r.hidden = !shown(); if (b) { b.setAttribute('aria-expanded', shown()); b.textContent = shown() ? '목록 접기' : '전체 목록'; } }
  function move(e) { if (e) scrollTo({ top: e.getBoundingClientRect().top + scrollY - document.querySelector('.top').offsetHeight - 12, behavior: RM.matches ? 'auto' : 'smooth' }); }
  function choose(id) { var last = V.tr || U.last, R = AT[id][last] ? last : null; U.q = ''; U.all = false; U.focus = R || KS.filter(function (r) { return AT[id][r]; }).length < 2 ? 'hero' : 'rank'; var same = V.tm === id; A.go({ page: 'target', tm: id, tr: R, ts: null, sheet: null }); if (same) { list(); var q = document.getElementById('tgq'); q.value = ''; mount(); } }
  function mount() {
    var f = U.focus; U.focus = ''; if (!f) return; var t = document.querySelector(f === 'rank' ? '.tgk button:not(:disabled)' : '.tgt h1'); if (!t) return;
    t.focus({ preventScroll: true }); move(f === 'rank' ? document.querySelector('.tgp') : document.querySelector('.tgt')); if (f === 'hero') document.querySelector('.tgpage').classList.add('lock');
  }
  function loaded(w, ok) { fail[w] = !ok; var e = document.getElementById('tgw-' + w), m = V.tm && X[V.tm]; if (V.page !== 'target' || !e || !m || !V.tr) return; if (!ok) { var t = document.createElement('ul'); t.innerHTML = '<li><p>장비 구성을 불러오지 못했습니다. <button type="button" class="btn" data-tg="retry" data-v="' + w + '">다시 불러오기</button></p></li>'; if (e.querySelector('.tgwait')) e.querySelector('.tgwait').replaceWith(t.firstChild.firstChild); return; } e.outerHTML = weaponCard(w, pick(m.id, V.tr)); }
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-tg]'); if (!t) return; var v = t.dataset.v;
    switch (t.dataset.tg) {
      case 'm': choose(v); break; case 'all': U.all = !shown(); if (!U.all) { U.q = ''; document.getElementById('tgq').value = ''; } list(); break;
      case 'r': if (v === V.tr) { move(document.querySelector('.tgt')); break; } U.last = v; U.focus = 'hero'; A.go({ page: 'target', tr: v, ts: null, sheet: null }); break;
      case 's': A.go({ page: 'target', ts: v, sheet: null }); break;
      case 'w': U.w = v; t.parentNode.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', b === t); }); document.querySelector('.tgws').dataset.w = v; break;
      case 'h': U.how = v; t.parentNode.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', b === t); }); document.getElementById('tgd').innerHTML = dropList(V.tm, V.tr); break;
      case 'j': var s = document.getElementById('tg-' + v), h = s.querySelector('h2'); h.tabIndex = -1; h.focus({ preventScroll: true }); move(s); break;
      case 'retry': fail[v] = false; t.parentNode.outerHTML = '<p class="tgwait">장비 구성을 불러오는 중입니다.</p>'; A.need(v); break;
    }
  });
  document.addEventListener('input', function (e) { if (e.target.id === 'tgq') { U.q = e.target.value.trim(); list(); } });
  document.addEventListener('keydown', function (e) { if (e.target.id !== 'tgq' || e.key !== 'Enter' || e.isComposing || e.keyCode === 229 || !U.q) return; var a = found()[0]; if (a) { e.preventDefault(); choose(a.id); } });
  return { html: html, parse: parse, url: url, mount: mount, loaded: loaded, rankOf: rankOf, pairs: pairs, drops: drops, places: places, title: function () { return (V.tm ? nm(V.tm) + (V.tr ? ' ' + RK[V.tr] : '') + ' ' : '') + '타겟 세팅'; } };
}
