// 이벤트 퀘스트 게시판: 배포 중인 이벤트를 월드(하위, 상위)와 아이스본(마스터)으로 나눠 한 장씩 넘겨 본다
function makeBoard(o) {
  var D = o.D, X = o.X, E = o.E, N = o.N, nm = o.nm, IC = o.IC, V = o.V, mem = o.mem, PER = 8, LINK = o.LINK, RM = matchMedia('(prefers-reduced-motion:reduce)');
  var TAB = [['LR', '하위', '월드'], ['HR', '상위', '월드'], ['MR', '마스터', '아이스본']], KINDS = [['', '전체'], ['one', '한 마리'], ['many', '여러 마리'], ['item', '납품, 유인']];
  var ALL = D.quests.filter(function (q) { return q.ev && (q.ev.st === 'on' || q.ev.st === 'rot'); }), S = null;
  // 직접 그린 목표 문양
  var MARK = { 사냥: 'M5 4l13 13M3 6l3-3M16 19l3-3M19 4L6 17M18 3l3 3M5 16l3 3', 토벌: 'M12 3a8 7 0 0 0-8 7c0 3 1.500 4.500 3 5.500V19h10v-3.500c1.500-1 3-2.500 3-5.500a8 7 0 0 0-8-7zM8.500 10.500h1.500M14 10.500h1.500M10.500 19v-2.500M13.500 19v-2.500', 포획: 'M3 7c6 3 12 3 18 0M3 7l3 12h12l3-12M8 8.500l2 10.500M16 8.500L14 19M4.500 13c5 2 10 2 15 0', 납품: 'M4 8l8-4 8 4v9l-8 4-8-4zM4 8l8 4 8-4M12 12v9', 유인: 'M3 12h13M11 6l6 6-6 6M20 5v14' };
  function mark(v) { return '<svg class="bdm" viewBox="0 0 24 24" aria-hidden="true"><path d="' + MARK[v] + '"/></svg>'; }
  function verb(q) { return q.type === 'deliver' ? '납품' : /유인/.test(q.obj || '') ? '유인' : /포획/.test(q.obj || '') ? '포획' : /토벌/.test(q.obj || '') ? '토벌' : '사냥'; }
  function start() { var r = mem.mr ? 'MR' : mem.hr >= 11 ? 'HR' : mem.hr ? 'LR' : V.seg && V.seg[0] === 'I' ? 'MR' : V.seg >= 'W05' ? 'HR' : 'LR'; S = { r: r, star: 0, kind: '', ok: false, pt: false, q: '', pg: 0, g: '' }; }
  var rewards = o.QX.rewards, rwLi = o.QX.li;
  function many(q) { return q.goals.reduce(function (a, g) { return a + g.n; }, 0) > 1; }
  function pool() { return ALL.filter(function (q) { return q.rank === S.r; }).sort(function (a, b) { return a.star - b.star || (a.rk ? a.rk[0] : 9999) - (b.rk ? b.rk[0] : 9999) || nm(a).localeCompare(nm(b), 'ko'); }); }
  function rows() {
    var L = pool(); if (S.star) L = L.filter(function (q) { return q.star === S.star; });
    if (S.g) L = L.filter(function (q) { return LINK.has(q, S.g); });
    if (S.kind) L = L.filter(function (q) { var it = q.type === 'deliver' || q.type === 'assignment'; return S.kind === 'item' ? it : !it && (S.kind === 'many') === many(q); });
    if (S.ok) L = L.filter(function (q) { return can(q) === true; });
    if (S.pt) L = L.slice().sort(function (a, b) { return (b.hrp || 0) - (a.hrp || 0); });
    if (S.q) L = o.sift(L, function (q) { return [nm(q), o.goalTx(q)].concat(q.goals.map(function (g) { return nm(g.m); }), rewards(q.id).map(function (r) { return nm(r[0]); })).join('/'); }, S.q);
    return L;
  }
  function can(q) { if ((q.pre || []).some(function (p) { return !mem.done[p]; })) return false; return q.rk ? o.met(q.rk[0]) : null; }
  function req(q) {
    var c = q.rk ? o.met(q.rk[0]) : null, t = q.rk ? o.rkTx(q.rk[0]) + ' 이상' : q.ev.req || '미확인';
    return '<b class="bdr">' + E(t) + '</b>' + (c === true ? '<span class="bdok">달성</span>' : c === false ? '<span class="bdno">랭크 부족</span>' : '') +
      (q.pre || []).map(function (p) { return '<small>선행: ' + o.li(p) + (mem.done[p] ? ' 완료' : '') + '</small>'; }).join('') + (q.gate ? '<small>' + E(q.gate[0]) + '</small>' : '') +
      (q.ev.st === 'rot' ? '<span class="bdw">2주 교대 개최</span>' : '') + (q.ev.ps4 ? '<span class="bdw">PS4 전용</span>' : '');
  }
  function item(q) { var t = (q.obj || '').replace(/ \d+개 납품$/, '').replace('후루츠', '후르츠'); /* 목표 글의 표기가 아이템 이름과 다르다 */ return D.items.filter(function (i) { return i.ko === t; })[0]; }
  function goal(q) {
    var v = verb(q), h = '', it = v === '납품' && item(q), n = v === '납품' && /(\d+)개/.exec(q.obj);
    if (v === '납품') h = '<li class="bdt"><span class="bdp">' + (it && IC.entry(it.id) || mark('납품')) + '</span>' + (n ? '<i>×' + n[1] + '</i>' : '') + '</li>';
    else h = q.goals.map(function (g) { return '<li class="bdt"><button type="button" class="bdp" data-s="' + g.m + '" aria-label="' + E(nm(g.m)) + ' ' + g.n + '마리, 상세 보기">' + IC.m(X[g.m]) + '</button>' + (g.n > 1 ? '<i>×' + g.n + '</i>' : '') + '</li>'; }).join('');
    var et = (q.others || []).filter(function (m) { return !q.goals.some(function (g) { return g.m === m; }); });
    return '<div class="bdg"><span class="bdv v-' + ({ 사냥: 'h', 토벌: 's', 포획: 'c', 납품: 'd', 유인: 'g' })[v] + '">' + mark(v) + v + '</span><ul>' + h + '</ul></div><p class="bdo">' + E(o.goalTx(q)) + (q.goals.length && /모든 타겟/.test(o.goalTx(q)) ? ' <small>' + q.goals.map(function (g) { return E(nm(g.m)) + (g.n > 1 ? ' ' + g.n + '마리' : ''); }).join(', ') + '</small>' : '') + '</p>' + (et.length ? '<small>난입: ' + et.map(function (m) { return E(nm(m)); }).join(', ') + '</small>' : '');
  }
  function limits(q) { return q.x ? '<span class="bdl"><span>' + q.x[0] + '분</span><span>' + (q.x[1] > 1 ? '최대 ' + q.x[1] + '명' : '1명') + '</span>' + (q.x[2] ? '<span>수레 ' + q.x[2] + '회 실패</span>' : '') + (q.hrp ? '<span>포인트 ' + q.hrp.toLocaleString() + '</span>' : '') + '</span>' : ''; }
  function row(q) {
    var R = rewards(q.id), dn = !!mem.done[q.id];
    return '<li class="bdq' + (dn ? ' done' : '') + '" id="b-' + q.id + '"><div class="c1"><span class="bds">' + o.star(q) + '</span><h3><button type="button" class="bdn" data-s="' + q.id + '">' + E(nm(q)) + '</button></h3><small>' + E(nm(q.loc)) + (q.cat === 'event' ? '' : ' / ' + o.CAT[q.cat]) + '</small>' + limits(q) +
      '<button type="button" class="bdc" data-a="done" data-q="' + q.id + '" aria-pressed="' + dn + '" aria-label="' + E(nm(q)) + ' 완료">' + (dn ? '완료' : '완료 표시') + '</button></div>' +
      '<div class="c2"><h4>수주 조건</h4>' + req(q) + '</div><div class="c3"><h4>클리어 조건</h4>' + goal(q) + '</div><div class="c4"><h4>보상</h4>' + (R.length ? '<ul class="bdw4">' + R.slice(0, 3).map(rwLi).join('') + '</ul>' + (R.length > 3 ? '<details><summary>나머지 ' + (R.length - 3) + '종</summary><ul class="bdw4">' + R.slice(3).map(rwLi).join('') + '</ul></details>' : '') : '<small>보상 미확인</small>') + LINK.chips(q) + (q.zenny ? '<small>보수금 ' + q.zenny.toLocaleString() + 'z</small>' : '') + '</div></li>';
  }
  function list() {
    var L = rows(), n = Math.max(1, Math.ceil(L.length / PER)); S.pg = Math.min(S.pg, n - 1); var stars = {}; pool().forEach(function (q) { if (!S.g || LINK.has(q, S.g)) stars[q.star] = (stars[q.star] || 0) + 1; });
    var pager = function (w) { return n > 1 ? '<div class="bdpg" role="group" aria-label="게시판 넘기기 ' + w + '"><button type="button" data-a="bd" data-k="pg" data-v="-1"' + (S.pg ? '' : ' disabled') + ' aria-label="앞 장">◀</button><b>' + (S.pg + 1) + ' / ' + n + '</b><button type="button" data-a="bd" data-k="pg" data-v="1"' + (S.pg < n - 1 ? '' : ' disabled') + ' aria-label="다음 장">▶</button></div>' : ''; };
    return '<div class="bdf"><div class="bdst bdgo" role="group" aria-label="모을 것"><span>모을 것</span>' + [''].concat(LINK.goals()).map(function (g) { var c = g && pool().filter(function (q) { return LINK.has(q, g); }).length; return g && !c && S.g !== g ? '' : '<button type="button" data-a="bd" data-k="g" data-v="' + g + '" aria-pressed="' + (S.g === g) + '">' + (g ? E(LINK.name(g)) + ' <small>' + c + '</small>' : '전체') + '</button>'; }).join('') + '</div><div class="bdst" role="group" aria-label="별 수">' + [0].concat(Object.keys(stars).map(Number)).map(function (s) { return '<button type="button" data-a="bd" data-k="star" data-v="' + s + '" aria-pressed="' + (S.star === s) + '">' + (s ? (S.r === 'MR' ? 'M★' : '★') + s + ' <small>' + stars[s] + '</small>' : '전체') + '</button>'; }).join('') + '</div>' +
      '<div class="bdst" role="group" aria-label="목표 종류">' + KINDS.map(function (k) { return '<button type="button" data-a="bd" data-k="kind" data-v="' + k[0] + '" aria-pressed="' + (S.kind === k[0]) + '">' + k[1] + '</button>'; }).join('') + '<button type="button" data-a="bd" data-k="ok" data-v="1" aria-pressed="' + S.ok + '">내가 수주 가능한 것만</button><button type="button" data-a="bd" data-k="pt" data-v="1" aria-pressed="' + S.pt + '">랭크 포인트 많은 순</button></div></div>' +
      (S.ok && mem.hr == null && mem.mr == null ? '<p class="bdmsg">HR과 MR을 입력하면 가려 드립니다. <button type="button" class="btn" data-s="x-rank">내 진행도 입력</button></p>' : '') +
      '<div class="bdtop"><p role="status"><b>' + L.length + '건</b>' + (L.length ? ' 중 ' + (S.pg * PER + 1) + '~' + Math.min(L.length, S.pg * PER + PER) : '') + '</p>' + (S.g && S.g !== 'layered' ? '<a class="bdto" href="#farm-' + S.g + '-' + V.seg + '">파밍의 「' + E(LINK.name(S.g)) + '」 보기</a>' : S.g ? '<a class="bdto" href="#layered">덧입기 보기</a>' : '') + pager('위') + '</div>' +
      '<div class="bdh" aria-hidden="true"><span>퀘스트 명</span><span>수주 조건</span><span>클리어 조건</span><span>보상</span></div>' + (L.length ? '<ul class="bdq0">' + L.slice(S.pg * PER, S.pg * PER + PER).map(row).join('') + '</ul>' : '<p class="bdmsg">조건에 맞는 이벤트 퀘스트가 없습니다.</p>') + '<div class="bdtop end">' + pager('아래') + '</div>';
  }
  function tabs() { return ['월드', '아이스본'].map(function (g) { return '<div class="bdtg"><span>' + g + '</span><div>' + TAB.filter(function (t) { return t[2] === g; }).map(function (t) { var n = ALL.filter(function (q) { return q.rank === t[0]; }).length; return '<button type="button" data-a="bd" data-k="r" data-v="' + t[0] + '" aria-pressed="' + (S.r === t[0]) + '"><b>' + t[1] + '</b> <small>' + n + '건</small></button>'; }).join('') + '</div></div>'; }).join(''); }
  function html() {
    if (!S) start(); var end = D.quests.filter(function (q) { return q.ev && q.ev.st === 'end'; });
    return '<section class="evb" id="board"><header><h2>이벤트 퀘스트</h2><p>CAPCOM 일정표 <b>' + D.meta.eventChecked + '</b> 확인</p></header><div class="bdts">' + tabs() + '</div><label for="evq" class="bdsr"><span>게시판 검색</span><input id="evq" type="search" autocomplete="off" placeholder="퀘스트, 몬스터, 보상 소재" value="' + E(S.q) + '"></label><div id="bdl">' + list() + '</div></section>' +
      '<div class="card stack bdinfo"><p><b>거의 모든 이벤트 퀘스트가 상시 배포 중입니다.</b></p><ul class="ul"><li><b>2주 교대</b>: ' + ALL.filter(function (q) { return q.ev.st === 'rot'; }).map(function (q) { return o.li(q.id); }).join(', ') + '. 지금 열려 있는지는 게임 내 알림판에서 확인하십시오.</li><li><b>배포 종료 ' + end.length + '건</b>: ' + end.map(function (q) { return o.li(q.id); }).join(', ') + '</li><li>수주하려면 온라인 접속이 필요합니다.</li></ul></div>';
  }
  function draw(dir) {
    var b = document.getElementById('bdl'); if (!b) return; b.innerHTML = list(); if (RM.matches || !b.animate) return;
    b.querySelectorAll('.bdq').forEach(function (e, i) { e.animate([{ opacity: 0, transform: dir ? 'perspective(900px) translateX(' + dir * 46 + 'px) rotateY(' + dir * 9 + 'deg)' : 'perspective(900px) rotateX(-14deg) translateY(-12px)' }, { opacity: 1, transform: 'none' }], { duration: 300, delay: i * 32, fill: 'backwards', easing: 'cubic-bezier(.2,.8,.3,1)' }); });
  }
  function act(t) {
    var k = t.dataset.k, v = t.dataset.v, low = !!t.closest('.end');
    if (k === 'pg') { S.pg += +v; draw(+v); var top = document.getElementById('bdl'); if (low || top.getBoundingClientRect().top < 0) top.scrollIntoView({ block: 'start' }); var s = '#bdl [data-k=pg][data-v="' + v + '"]', n = document.querySelector(s + ':not(:disabled)') || document.querySelector('#bdl [data-k=pg]:not(:disabled)'); if (n) n.focus({ preventScroll: true }); return; }
    S.pg = 0; if (k === 'r') { if (S.r !== v) { S.r = v; S.star = 0; if (S.g && !pool().some(function (q) { return LINK.has(q, S.g); })) S.g = ''; } document.querySelectorAll('.bdts button').forEach(function (b) { b.setAttribute('aria-pressed', b === t); }); draw(0); tell(); return; }
    if (k === 'star') S.star = +v; else if (k === 'g') { S.g = v; S.star = 0; } else if (k === 'kind') S.kind = v; else if (k === 'pt') S.pt = !S.pt; else S.ok = !S.ok;
    draw(0); if (k === 'g') tell(); var f = document.querySelector('#bdl [data-k="' + k + '"][data-v="' + v + '"]'); if (f) f.focus({ preventScroll: true });
  }
  // 주소와 고른 조건을 맞춘다: 뒤로 가기와 링크 공유가 같은 목록을 연다
  function tell() { V.eg = S.g || null; V.er = S.r; V.eq = null; o.synced(); }
  function sync(fresh) {
    if (!S) start(); var clear = function () { S.star = 0; S.kind = ''; S.ok = false; S.pt = false; S.q = ''; S.pg = 0; };
    if (V.eq) { clear(); S.g = ''; S.r = X[V.eq].rank; S.pg = Math.floor(pool().indexOf(X[V.eq]) / PER); return; }
    if (S.g !== (V.eg || '') || (V.er && S.r !== V.er) || (fresh && V.eg)) { clear(); S.g = V.eg || ''; if (V.er) S.r = V.er; }
    if (S.g && !pool().some(function (q) { return LINK.has(q, S.g); })) { var t = TAB.filter(function (t) { return LINK.count(S.g, t[0]); })[0]; if (t) S.r = t[0]; }
  }
  // 파밍에서 넘어온 퀘스트를 화면 가운데에 놓고 잠깐 강조한다
  function show(id) { var e = document.getElementById('b-' + id); if (!e) return; e.scrollIntoView({ block: e.offsetHeight > innerHeight * .6 ? 'start' : 'center' }); e.classList.add('hit'); var b = e.querySelector('.bdn'); if (b) b.focus({ preventScroll: true }); }
  function find(v) { S.q = v; S.pg = 0; document.getElementById('bdl').innerHTML = list(); }
  // 「모을 수 있는 것」에 손이나 초점이 가면 근거가 되는 보상 칸을 밝힌다. 접힌 칸이면 펼침 단추를 밝힌다
  function light(e) {
    document.querySelectorAll('.bdw4 .lit,.c4 summary.lit').forEach(function (x) { x.classList.remove('lit'); });
    var f = '.bdq .elk [data-i]', a = e.type !== 'focusout' && (e.target.closest && e.target.closest(f) || document.activeElement.closest(f)); if (!a) return;
    a.dataset.i.split(' ').forEach(function (i) { var b = i && a.closest('.c4').querySelector('.bdw4 [data-s="' + i + '"]'); if (!b) return; var d = b.closest('details'); (d && !d.open ? d.querySelector('summary') : b.closest('li')).classList.add('lit'); });
  }
  ['mouseover', 'focusin', 'focusout'].forEach(function (t) { document.addEventListener(t, light); });
  // 휴대폰: 목록을 좌우로 밀면 장이 넘어간다
  var x0 = 0, y0 = 0;
  document.addEventListener('touchstart', function (e) { var b = e.target.closest && e.target.closest('.bdq0'); x0 = b && e.touches.length === 1 ? e.touches[0].clientX : 0; y0 = x0 ? e.touches[0].clientY : 0; }, { passive: true });
  document.addEventListener('touchend', function (e) { if (!x0) return; var dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = 0; if (Math.abs(dx) < 70 || Math.abs(dy) > Math.abs(dx) * .6) return; var b = document.querySelector('#bdl [data-k=pg][data-v="' + (dx < 0 ? 1 : -1) + '"]:not(:disabled)'); if (b) act(b); }, { passive: true });
  return { html: html, act: act, sync: sync, show: show, find: find, all: ALL, rewards: rewards, verb: verb };
}
