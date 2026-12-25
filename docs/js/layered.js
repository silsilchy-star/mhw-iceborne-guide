// 덧입는 장비: 월드부터 아이스본까지 순서대로 늘어놓고 전신, 부위 이름, 소재, 출처를 한 화면에 보여 준다.
window.MHWLayeredPage = function (A) {
'use strict';
var Y = window.MHWLAY, L = Y.list, X = A.X, E = A.E, N = A.N, nm = A.nm, IC = A.IC, V = A.V, mem = A.mem, ID = {}, U = { q: '', f: 'all' }, box = null, tm;
L.forEach(function (o) { ID[o.id] = o; });
var G = [['w-gear', '하위와 상위 방어구 의상'], ['w-ev', '역전왕과 이벤트 의상'], ['w-fest', '아스테라 축제 의상'], ['w-col', '콜라보 의상'], ['w-dlc', '구매 특전'], ['i-story', '스토리와 격투대회 의상'], ['i-gear', '마스터 랭크 방어구 의상'], ['i-ev', '역전왕과 이벤트 의상'], ['i-fest', '세리에나 축제 의상'], ['i-col', '콜라보 의상'], ['i-dlc', '구매와 예약 특전']], GN = {}; G.forEach(function (g) { GN[g[0]] = g[1]; });
var PART = { head: '머리', chest: '몸통', arms: '팔', waist: '허리', legs: '다리' }, PO = ['head', 'chest', 'arms', 'waist', 'legs'];
var game = function (o) { return o.g[0] === 'w' ? '월드' : '아이스본'; }, name = function (o) { return o.ko || o.ja; };
var norm = function (s) { return String(s || '').normalize('NFKC').toLowerCase().replace(/[\s\-「」【】『』()!?.,]/g, ''); };
var GK = { 'α': '알파', 'β': '베타', 'γ': '감마' };
L.forEach(function (o) { var s = o.set && X[o.set]; o.n = norm(name(o) + ' ' + name(o).replace(/[αβγ]/g, function (c) { return ' ' + GK[c]; }) + ' ' + o.ja + ' ' + (o.alias || '') + ' ' + (s ? nm(s) + ' ' + s.en : '') + ' ' + PO.map(function (p) { return o.p[p] ? nm(o.p[p]) : ''; }).join(' ')); });
var got = function () { return mem.lay; }, hits = function () { var q = norm(U.q); return L.filter(function (o) { return (!q || o.n.indexOf(q) >= 0) && (U.f === 'all' || !!got()[o.ja] === (U.f === 'have')); }); };
// ── 그림
function picture(o, small) {
  return '<img class="' + (small ? 'yth' : 'yfig') + '" alt="' + (small ? '' : E(name(o)) + ' 착용 모습') +
    '" loading="' + (small ? 'lazy' : 'eager') + '" decoding="async" referrerpolicy="no-referrer" src="' + E(o.photo) + '">';
}
document.addEventListener('error', function (e) {
  var img = e.target;
  if (!img.matches || !img.matches('.ypage img.yfig,.ypage img.yth')) return;
  if (img.matches('.yth')) { img.hidden = true; return; }
  var msg = document.createElement('span');
  msg.className = 'yerror';
  msg.textContent = img.alt + '을 불러오지 못했습니다. 아래 출처에서 확인하십시오.';
  img.replaceWith(msg);
}, true);
function photoCredit(o) {
  var page = { 'ドーベルβ': 'Dober+Beta+Armor+Set', 'バヌーク': 'Banuk+Layered+Armor', 'アルテミス': 'Artemis_Layered_Armor' }[o.ja];
  return page ? a('https://monsterhunterworld.wiki.fextralife.com/' + page, 'Fextralife') + ' 방어구 외형' : a('https://gamewith.jp/mhw/86301', 'GameWith') + ' 착용 화면';
}
// ── 목록
var row = function (o, cls) { return '<button type="button" class="' + cls + '" data-ly="pick" data-v="' + o.id + '" aria-current="' + (o.id === V.ly) + '">' + picture(o, true) + '<span>' + E(name(o)) + '</span>' + (got()[o.ja] ? '<i class="yok" aria-label="보유">' + IC.p('check') + '</i>' : '') + '</button>'; };
function vlist(h) { var o = '', g = null, m = null; h.forEach(function (x) { if (game(x) !== m) { m = game(x); o += '<h2 id="yg-' + x.g[0] + '">' + (m === '월드' ? 'MONSTER HUNTER: WORLD' : 'ICEBORNE') + '</h2>'; } if (x.g !== g) { g = x.g; o += '<h3>' + GN[g] + ' <small class="sub">' + h.filter(function (y) { return y.g === g; }).length + '</small></h3>'; } o += row(x, 'yrow'); }); return o || '<p class="s sub" style="padding:12px">조건에 맞는 의상이 없습니다.</p>'; }
function rail(h) { var o = '', g = null; h.forEach(function (x) { if (x.g !== g) { g = x.g; o += '<span class="ysep"><b>' + game(x) + '</b>' + GN[g] + '</span>'; } o += row(x, 'ybtn'); }); return o || '<p class="s sub" style="padding:12px">「' + E(U.q) + '」에 해당하는 의상이 없습니다.</p>'; }
// ── 상세
var mats = function (a) { return a.map(function (m) { return '<li><button type="button" class="lk" data-s="' + m[0] + '">' + IC.entry(m[0]) + '<span><u>' + N(m[0]) + '</u><br><small class="sub">' + E(A.best(m[0]).t) + '</small></span></button><b>' + m[1] + '</b></li>'; }).join(''); };
function uses(id) { var u = L.filter(function (o) { return o.m.concat(o.alt || []).some(function (m) { return m[0] === id; }); }); return u.length ? '<details' + (+id.slice(1) > 1000 ? ' open' : '') + '><summary>사용하는 덧입는 장비 ' + u.length + '개</summary><p class="s">' + u.map(function (o) { return E(name(o)); }).join(', ') + '</p></details>' : ''; }
var a = function (u, t) { return '<a href="' + u + '" target="_blank" rel="noopener">' + t + '</a>'; };
var KV = { game: ['https://github.com/Synthlight/MHW-Editor/blob/master/Assets/ArmorData/kor_armorData.json', '게임 문구 자료'], kr: ['https://game.capcom.com/world/kr/schedule.html', '공식 이벤트 일정표'], inven: ['https://www.inven.co.kr/board/mhf/3749/', '인벤 덧입기 정리 글'], set: ['https://mhworld.kiranico.com/ko/armorseries', 'Kiranico 방어구'] };
function parts(o) { if (!Object.keys(o.p).length) return '<p class="s">' + (o.one ? '<b>전신이 하나로 묶인 의상</b>입니다. 다른 의상과 섞을 수 없습니다.' : o.ho ? '<b>머리에만</b> 착용하는 의상입니다.' : '부위별 이름은 미확인입니다.') + '</p>';
  return '<ul class="yparts">' + PO.map(function (p) { if (!o.p[p]) return '<li class="no"><small>' + PART[p] + '</small><span class="sub">의상 없음</span></li>'; return '<li><small>' + PART[p] + '</small><button type="button" data-s="' + o.p[p] + '">' + IC.entry(o.p[p]) + '<b>' + N(o.p[p]) + '</b></button></li>'; }).join('') + '</ul><p class="s sub"><b>누르면</b> 같은 모습인 원래 방어구의 정보가 열립니다.' + '</p>'; }
function how(o) { var h = ''; if (o.note) h += '<p class="keyline s">' + E(o.note) + '</p>';
  if (o.g.slice(2) === 'gear') h += '<ul class="pt s"><li><b>가공점의 덧입는 장비 생산</b>에서 제작</li><li>인도하는 땅 해금 필요</li><li>핵심 소재를 한 번도 얻지 않았다면 목록에 나오지 않음</li></ul>';
  h += '<dl class="mkv ykv"><dt>필요한 랭크</dt><dd>' + (o.rk ? '<b>' + A.rkTx(o.rk) + '</b>부터' + (o.un ? ' <small class="sub">(일부 소재의 랭크는 미확인)</small>' : '') : '미확인') + '</dd>' + (o.m.length ? '<dt>조사 포인트</dt><dd>' + (o.rp != null ? o.rp.toLocaleString() + ' pts' : '미확인') + '</dd>' : '') + '</dl>';
  if (o.m.length) h += '<ul class="ymat">' + mats(o.m) + '</ul>';
  if (o.q.length) h += '<h3>티켓과 코인을 얻는 퀘스트</h3><ul class="ymat">' + o.q.map(function (q) { var s = A.qState(X[q]); return '<li><button type="button" class="lk" data-s="' + q + '">' + IC.entry(q) + '<span><u>' + N(q) + '</u><br><small class="sub">' + A.star(X[q]) + (X[q].rk ? ' / ' + A.rkTx(X[q].rk[0]) : '') + '</small></span></button><span class="badge ' + s[1] + '">' + s[0] + '</span></li>'; }).join('') + '</ul>'; return h; }
function src(o) { var k = KV[o.kv], u = []; if (o.g8) u.push(a(o.g8, 'Game8') + ' <small class="sub">실제 전신 사진과 소재</small>'); if (o.gw) u.push(a('https://gamewith.jp/mhw/article/show/' + o.gw, 'GameWith') + ' <small class="sub">실제 전신 사진과 소재</small>'); if (k) u.push(a(o.kv === 'inven' ? k[0] + (o.g[0] === 'w' ? '3295' : '7502') : k[0], k[1]) + ' <small class="sub">한국어 이름</small>');
  var c = { both: ['b-ok', '소재 일치', '두 자료의 소재와 수량이 같습니다.'], one: ['b-mut', '자료 1곳', 'GameWith에서만 소재를 확인했습니다.'], diff: ['b-warn', '자료마다 다름', o.altsrc + '의 소재는 아래와 같습니다. <b>생산 전에 게임 화면에서 확인</b>하십시오.'], none: ['b-mut', '소재 없음', '소재로 생산하지 않거나 소재를 확인하지 못했습니다.'] }[o.chk];
  return '<p><span class="badge ' + c[0] + '">' + c[1] + '</span> <span class="s">' + c[2] + '</span></p>' + (o.alt ? '<ul class="ymat alt">' + mats(o.alt) + '</ul>' : '') + (u.length ? '<ul class="ysrc">' + u.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul>' : ''); }
function detail() { var o = ID[V.ly], i = L.indexOf(o), have = !!got()[o.ja];
  return '<section class="card ycard" aria-labelledby="yt"><div class="yhead"><div><p class="s sub">' + game(o) + ' / ' + GN[o.g] + ' / ' + (i + 1) + '번째</p><h2 id="yt" tabindex="-1">' + (o.ko ? E(o.ko) : '<span lang="ja">' + E(o.ja) + '</span> <small class="sub">(한국어명 미확인)</small>') + '</h2>' + (o.ko ? '<small class="sub" lang="ja">' + E(o.ja) + '</small>' : '') + '</div><label class="yhave"><input type="checkbox" data-lyk="' + o.id + '"' + (have ? ' checked' : '') + '> 보유</label></div>' +
    '<div class="ybody"><figure class="yshot"><button type="button" data-ly="zoom" aria-label="' + E(name(o)) + ' 착용 모습 확대">' + picture(o, false) + '<span>확대해서 보기</span></button><figcaption>© CAPCOM / ' + photoCredit(o) + '</figcaption></figure>' +
    '<dialog class="yzoom" aria-label="착용 모습 확대"><form method="dialog"><b>' + E(name(o)) + '</b><button type="submit">닫기</button></form>' + picture(o, false) + '</dialog>' +
    '<div class="yinfo"><h3>부위별 이름</h3>' + parts(o) + '</div></div><div class="ycols"><div><h3>입수 방법</h3>' + how(o) + '</div><div><h3>출처</h3>' + src(o) + '</div></div></section>'; }
// ── 화면 뼈대
function html() { if (!ID[V.ly]) V.ly = L[0].id; var seg = [['all', '모두'], ['need', '미보유'], ['have', '보유']];
  return '<div class="wrap ypage stack"><div class="yttl"><h1>덧입는 장비</h1><p class="s" id="ycnt"></p></div><div class="say"><p class="ld"><b>방어구 성능은 그대로, 모습만 바꾸는 의상입니다.</b></p><ul class="pt s"><li><b>착용</b>: 아이템 BOX의 덧입는 장비 설정</li><li><b>제한</b>: 원세트 방어구를 착용하면 설정 불가</li></ul></div>' +
    '<div class="ygrid"><nav class="card yside" aria-label="의상 목록, 월드부터 아이스본 순서"><div class="yjump"><button type="button" data-ly="jump" data-v="w">월드</button><button type="button" data-ly="jump" data-v="i">아이스본</button></div><div class="ylist" id="ylist" tabindex="0"></div></nav>' +
    '<div class="ymain"><div class="card ybar"><div class="yfind"><label for="yq">의상 이름 검색</label><input id="yq" type="search" autocomplete="off" spellcheck="false" placeholder="의상, 부위 이름 (예: 라비나, 데스기어)" value="' + E(U.q) + '"><div class="mseg" role="group" aria-label="보유 여부">' + seg.map(function (s) { return '<button type="button" data-ly="f" data-v="' + s[0] + '" aria-pressed="' + (U.f === s[0]) + '">' + s[1] + '</button>'; }).join('') + '</div></div>' +
    '<div class="yrailw"><button type="button" class="sq" data-ly="step" data-v="-1" aria-label="이전 의상">' + IC.p('left') + '</button><div class="yrail" id="yrail" role="group" aria-label="의상 버튼, 월드부터 아이스본 순서"></div><button type="button" class="sq" data-ly="step" data-v="1" aria-label="다음 의상">' + IC.p('right') + '</button></div></div><div id="ydet" aria-live="polite"></div></div></div>' +
    '<section class="card s ynote"><h2>표시 기준</h2><p><b>월드 115종, 아이스본 154종</b>을 수록했습니다. 배포가 끝난 의상도 포함합니다.</p><details class="mini"><summary>자세히 보기</summary><ul class="pt"><li><b>수록 기준</b>: PC판 게임 문구 267종에 PS4 전용 에일로이와 바누크를 더함</li><li><b>착용 모습</b>: 누르면 확대. 머리 등 특정 부위만 바뀌는 의상은 해당 부위 중심</li><li><b>소재</b>: GameWith와 Game8을 대조. 두 자료가 다르면 모두 표시</li><li><b>이벤트와 축제</b>: 열리는 시기가 정해져 있으므로 게임의 이벤트 퀘스트 목록에서 확인</li><li><b>무기 외형</b>: 스토리를 마친 뒤 가공점의 커스텀 강화에서 변경. 이 목록은 방어구 의상만 수록</li></ul></details></section></div>'; }
function into(c, el, x) { if (!el) return; if (x) c.scrollLeft = el.offsetLeft - (c.clientWidth - el.offsetWidth) / 2; else c.scrollTop = el.offsetTop - (c.clientHeight - el.offsetHeight) / 2; }
function lists(center) { var h = hits(), l = box.querySelector('#ylist'), r = box.querySelector('#yrail'), y = l.scrollTop, x = r.scrollLeft; l.innerHTML = vlist(h); r.innerHTML = rail(h); if (center) { into(l, l.querySelector('[aria-current=true]')); into(r, r.querySelector('[aria-current=true]'), 1); } else { l.scrollTop = y; r.scrollLeft = x; } edge(h); count(h); }
function edge(h) { h = h || hits(); var i = h.indexOf(ID[V.ly]); box.querySelectorAll('[data-ly=step]').forEach(function (b) { b.disabled = !h.length || (i >= 0 && !h[i + +b.dataset.v]); }); box.querySelectorAll('[data-ly=jump]').forEach(function (b) { b.disabled = !h.some(function (o) { return o.g[0] === b.dataset.v; }); }); }
function count(h) { box.querySelector('#ycnt').innerHTML = '보유 <b>' + L.filter(function (o) { return got()[o.ja]; }).length + '</b> / ' + L.length + (h.length < L.length ? ' <span class="sub">(표시 중 ' + h.length + ')</span>' : ''); }
function select(id, from) { V.ly = id; history.replaceState(history.state, '', A.url({ sheet: null })); box.querySelector('#ydet').innerHTML = detail(); var l = box.querySelector('#ylist'), r = box.querySelector('#yrail');
  [l, r].forEach(function (c) { c.querySelectorAll('[data-v]').forEach(function (b) { b.setAttribute('aria-current', b.dataset.v === id); }); }); if (from !== l) into(l, l.querySelector('[aria-current=true]')); if (from !== r) into(r, r.querySelector('[aria-current=true]'), 1); edge();
  if (from === l && innerWidth <= 1000) box.querySelector('.ybar').scrollIntoView({ block: 'start' }); A.title(); }
function mount() { box = document.querySelector('.ypage'); if (!box) return; box.querySelector('#ydet').innerHTML = detail(); lists(true); }
document.addEventListener('click', function (e) { var t = e.target.closest('[data-ly]'); if (!t || V.page !== 'layered' || !box) return; var v = t.dataset.v, h = hits(), i;
  switch (t.dataset.ly) {
    case 'zoom': box.querySelector('.yzoom').showModal(); break;
    case 'pick': select(v, t.closest('#ylist,#yrail')); break;
    case 'step': i = h.indexOf(ID[V.ly]); i = i < 0 ? 0 : i + +v; if (h[i]) select(h[i].id); break;
    case 'f': U.f = v; box.querySelectorAll('[data-ly=f]').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.v === v); }); lists(true); break;
    case 'jump': var l = box.querySelector('#ylist'), g = l.querySelector('#yg-' + v), r = box.querySelector('#yrail'), f = h.filter(function (o) { return o.g[0] === v; })[0]; if (g) l.scrollTop = g.offsetTop; if (f) r.scrollLeft = r.querySelector('[data-v="' + f.id + '"]').previousElementSibling.offsetLeft; break; } });
document.addEventListener('change', function (e) { var k = e.target.dataset && e.target.dataset.lyk; if (!k) return; if (e.target.checked) got()[ID[k].ja] = 1; else delete got()[ID[k].ja]; A.save(); lists(); });
document.addEventListener('input', function (e) { if (e.target.id !== 'yq') return; U.q = e.target.value; clearTimeout(tm); tm = setTimeout(function () { if (!box || !box.isConnected) return; lists(true); var h = hits(); if (norm(U.q) && h.length && h.indexOf(ID[V.ly]) < 0) select(h[0].id); }, 120); });
document.addEventListener('keydown', function (e) { if (e.isComposing || !box || !box.isConnected) return; var b = e.target.closest && e.target.closest('.ybtn,.yrow'); if (!b) return; var d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!d) return; var a = [].slice.call(b.parentNode.querySelectorAll('[data-v]')), n = a[a.indexOf(b) + d]; if (n) { e.preventDefault(); n.focus(); select(n.dataset.v); } });
return { html: html, mount: mount, uses: uses, title: function () { return (ID[V.ly] ? name(ID[V.ly]) + ' ' : '') + '덧입는 장비'; }, list: L };
};
