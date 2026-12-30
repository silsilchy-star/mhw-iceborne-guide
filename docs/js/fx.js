// 화면 동작: 눈금자, 여정 선, 부위 순위, 거르기, 카드 뒤집기, 숫자와 선택 표시. 모양은 css/fx.css
// 내용은 언제나 처음부터 화면에 있고, 「동작 줄이기」에서는 움직임 없이 바뀐다.
function makeFx(o) {
  var IC = o.IC, N = o.N, E = o.E, ui = o.ui, RM = matchMedia('(prefers-reduced-motion:reduce)');
  function q(s, r) { return (r || document).querySelector(s); }
  function qa(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function anim(e, k, ms, ease) { return e && e.animate && !RM.matches ? e.animate(k, { duration: ms, easing: ease || 'cubic-bezier(.2,.8,.3,1)' }) : null; }

  // ── 약한 부위 순위 [이름, 육질 열, 잘 통하는 기준]
  var KIND = [['절단', 1, 45], ['타격', 2, 45], ['불', 4, 20], ['물', 5, 20], ['번개', 6, 20], ['얼음', 7, 20], ['용', 8, 20]];
  function order(m, k) { return m.hz.map(function (z, i) { return [z[KIND[k][1]], i]; }).sort(function (a, b) { return b[0] - a[0] || a[1] - b[1]; }); }
  function parts(m) {
    if (!m.hz.length) return '';
    var pos = {}; order(m, 0).forEach(function (x, i) { pos[x[1]] = i; });
    return '<div class="prk" data-m="' + m.id + '"><h3>약한 부위 순위</h3><div class="chips" role="group" aria-label="공격 종류">' + KIND.map(function (k, i) { return '<button type="button" data-a="part" data-k="' + i + '" aria-pressed="' + !i + '">' + k[0] + '</button>'; }).join('') + '</div>' +
      '<ul style="--n:' + m.hz.length + '">' + m.hz.map(function (z, i) { return '<li' + (z[1] >= 45 ? ' class="hi"' : '') + ' style="--y:' + pos[i] + ';order:' + pos[i] + '"><span>' + E(z[0]) + '</span><u aria-hidden="true"><i style="width:' + Math.min(100, z[1]) + '%"></i></u><b>' + z[1] + '</b></li>'; }).join('') + '</ul>' +
      '<p class="s sub"><b>주황색</b>: 잘 통하는 부위 (절단과 타격 45 이상, 속성 20 이상)</p></div>';
  }
  function part(b) {
    var box = b.closest('.prk'), m = o.X[box.dataset.m], k = +b.dataset.k, li = qa('li', box);
    qa('button', box).forEach(function (x) { x.setAttribute('aria-pressed', x === b); });
    order(m, k).forEach(function (x, i) { var e = li[x[1]]; e.style.setProperty('--y', i); e.style.order = i; e.classList.toggle('hi', x[0] >= KIND[k][2]); q('i', e).style.width = Math.min(100, x[0]) + '%'; q('b', e).textContent = x[0]; });
  }

  // ── 부위 내구도: 순서를 바꾸면 막대가 자리를 옮기고, 꼬리 절단 값은 같은 눈금에 따로 보인다
  function tough(m) {
    if (!m.tough) return ''; var L = m.tough.map(function (p) { return [p[0], p[1], 0]; }); if (m.cut) L.push(['꼬리 절단', m.cut, 1]);
    var top = Math.max.apply(null, L.map(function (x) { return x[1]; })), all = m.cut ? o.cuts() : [], less = all.filter(function (v) { return v < m.cut; }).length, same = all.filter(function (v) { return v === m.cut; }).length;
    return '<div class="prk tgh"><h3>부위 내구도</h3><p class="s"><b>숫자가 작을수록 빨리 부서집니다.</b>' + (m.cut ? ' 꼬리는 <b>절단 공격으로만 쌓이는 값 ' + m.cut.toLocaleString() + '</b>을 따로 채워야 잘립니다. (자를 수 있는 ' + all.length + '종 중 ' + (less + 1) + '번째로 작음' + (same > 1 ? ', 같은 값 ' + same + '종' : '') + ')' : ' 원문에 꼬리 절단 값이 없습니다.') + '</p>' +
      '<div class="chips" role="group" aria-label="부위 순서"><button type="button" data-a="tough" data-k="0" aria-pressed="true">부위 순서</button><button type="button" data-a="tough" data-k="1" aria-pressed="false">작은 순서</button></div>' +
      '<ul style="--n:' + L.length + '">' + L.map(function (x, i) { return '<li data-v="' + x[1] + '"' + (x[2] ? ' class="hi"' : '') + ' style="--y:' + i + ';order:' + i + '"><span>' + E(x[0]) + '</span><u aria-hidden="true"><i style="width:' + (x[1] / top * 100).toFixed(1) + '%"></i></u><b>' + x[1].toLocaleString() + '</b></li>'; }).join('') + '</ul>' +
      '<p class="s sub">배율을 곱하기 전의 기본값입니다. 임무별 부위 배율은 퀘스트 상세에 있으며, 최종 계산식은 미확인입니다.</p></div>';
  }
  function toughSort(b) {
    var box = b.closest('.tgh'), li = qa('li', box), k = +b.dataset.k; qa('button', box).forEach(function (x) { x.setAttribute('aria-pressed', x === b); });
    li.map(function (e, i) { return [k ? +e.dataset.v : i, i]; }).sort(function (a, c) { return a[0] - c[0] || a[1] - c[1]; }).forEach(function (x, y) { var e = li[x[1]]; e.style.setProperty('--y', y); e.style.order = y; if (e.animate && !RM.matches) q('i', e).animate([{ transform: 'scaleX(.3)' }, { transform: 'none' }], { duration: 360, delay: y * 28, fill: 'backwards', easing: 'cubic-bezier(.2,.8,.3,1)' }); });
  }

  // ── 육질 표: 상태를 고르면 그 상태의 줄만 남고, 아이스본 값은 기본 값과의 차이를 함께 보인다
  var PLACE = ['위', '아래', '구분 미확인']; // 상태가 아니라 위치를 적은 괄호
  function states(z) { var p = /\(([^)]*)\)$/.exec(z[0]); p = p ? p[1].split(', ').filter(function (x) { return PLACE.indexOf(x) < 0; }) : []; return p.length ? p : ['기본']; }
  function zrow(z, base) {
    var cell = function (i) { var d = base ? z[i] - base[i] : 0; return '<td' + (z[i] >= (i < 3 ? 45 : 20) ? ' class="hi"' : '') + '>' + z[i] + (d ? '<small class="' + (d < 0 ? 'dn' : 'up') + '">' + (d < 0 ? '−' : '+') + Math.abs(d) + '</small>' : '') + '</td>'; };
    return '<tr' + (base === undefined ? ' data-z="' + E(states(z).join('|')) + '"' : ' data-z="ib" hidden') + '><td>' + E(z[0]) + (base === undefined ? '' : ' <small class="ibt">아이스본</small>') + '</td>' + [1, 2, 4, 5, 6, 7, 8].map(cell).join('') + '</tr>';
  }
  // 좌우로 나뉜 기본 줄이나 이름이 조금 다른 줄도 같은 부위로 찾는다
  function like(m, n) { return [n, '왼쪽 ' + n, '왼쪽 뒷' + n, '앞' + n].map(function (k) { return m.hz.filter(function (y) { return y[0] === k; })[0]; }).filter(Boolean)[0] || null; }
  function zones(m) {
    var ks = []; m.hz.forEach(function (z) { states(z).forEach(function (k) { if (ks.indexOf(k) < 0) ks.push(k); }); });
    var b = (ks.length > 1 ? ks.map(function (k) { return [k, k]; }) : []).concat(m.hx ? [['ib', '아이스본 값']] : []);
    return '<div class="zn"><h3>육질</h3>' + (b.length ? '<div class="chips" role="group" aria-label="육질 상태">' + [['', '전체']].concat(b).map(function (k, i) { return '<button type="button" data-a="zone" data-v="' + E(k[0]) + '" aria-pressed="' + !i + '">' + E(k[1]) + '</button>'; }).join('') + '</div>' : '') +
      '<div class="tw" tabindex="0" role="region" aria-label="육질 표"><table><thead><tr><th>부위</th>' + ['절단', '타격', '불', '물', '번개', '얼음', '용'].map(function (k, i) { return '<th aria-sort="none"><button type="button" class="zs" data-a="zsort" data-k="' + (i + 1) + '" title="' + k + ' 높은 순으로 정렬">' + k + '</button></th>'; }).join('') + '</tr></thead><tbody>' + m.hz.map(function (z) { return zrow(z); }).join('') +
      (m.hx || []).map(function (z) { return zrow(z, like(m, z[0])); }).join('') + '</tbody></table></div>' +
      (m.hx ? '<p class="s sub znote" hidden><b>작은 숫자</b>: 기본 값과의 차이<br>자료에 아이스본 표시가 붙은 값입니다. 적용되는 상황은 「미확인」</p>' : '') + '</div>';
  }
  // 열 이름을 누르면 그 값이 높은 부위부터 줄이 자리를 옮긴다. 한 번 더 누르면 원래 순서로 돌아간다
  function zoneSort(b) {
    var th = b.parentNode, tb = q('tbody', b.closest('table')), on = th.getAttribute('aria-sort') !== 'descending', k = +b.dataset.k, L = qa('tr', tb);
    var was = L.map(function (e) { return e.getBoundingClientRect().top; }); L.forEach(function (e, i) { if (!e.dataset.i) e.dataset.i = i + 1; });
    var at = function (e) { return parseInt(e.cells[k].textContent, 10); };
    qa('th[aria-sort]', b.closest('tr')).forEach(function (e) { e.setAttribute('aria-sort', e === th && on ? 'descending' : 'none'); });
    L.slice().sort(function (x, y) { return (on ? at(y) - at(x) : 0) || x.dataset.i - y.dataset.i; }).forEach(function (e) { tb.appendChild(e); });
    qa('td.zk', tb).forEach(function (e) { e.classList.remove('zk'); }); if (on) L.forEach(function (e) { e.cells[k].classList.add('zk'); });
    L.forEach(function (e, i) { var t = e.getBoundingClientRect().top; if (!e.hidden && t !== was[i]) anim(e, [{ transform: 'translateY(' + (was[i] - t) + 'px)' }, { transform: 'none' }], 340); });
  }
  function zone(b) {
    var box = b.closest('.zn'), v = b.dataset.v, L = qa('tbody tr', box), was = L.map(function (e) { return e.hidden ? null : e.getBoundingClientRect().top; });
    qa('.chips button', box).forEach(function (x) { x.setAttribute('aria-pressed', x === b); });
    L.forEach(function (e) { var k = e.dataset.z; e.hidden = v ? k.split('|').indexOf(v) < 0 : k === 'ib'; }); var n = q('.znote', box); if (n) n.hidden = v !== 'ib';
    var k = 0; L.forEach(function (e, i) { if (e.hidden) return; var t = e.getBoundingClientRect().top; if (was[i] == null) anim(e, [{ transform: 'translateX(-14px)', opacity: 0 }, { transform: 'none', opacity: 1 }], 200 + 24 * Math.min(k++, 8)); else if (was[i] !== t) anim(e, [{ transform: 'translateY(' + (was[i] - t) + 'px)' }, { transform: 'none' }], 300); });
  }

  // 약점의 상태 이름을 누르면 육질 표로 내려가 그 상태의 줄만 남기고, 가장 잘 통하는 속성 칸을 밝힌다
  function wst(b) {
    var root = b.closest('#sheet') || document, box = q('.zn', root), t = box && qa('.chips [data-a=zone]', box).filter(function (x) { return x.dataset.v === b.dataset.v; })[0]; if (!t) return;
    zone(t); box.scrollIntoView({ block: 'start', behavior: RM.matches ? 'auto' : 'smooth' }); t.focus({ preventScroll: true });
    var R = qa('tbody tr', box).filter(function (e) { return !e.hidden; }), top = Math.max.apply(null, R.map(function (e) { return Math.max.apply(null, [3, 4, 5, 6, 7].map(function (k) { return parseInt(e.cells[k].textContent, 10); })); }));
    if (top > 0) R.forEach(function (e) { [3, 4, 5, 6, 7].forEach(function (k) { if (parseInt(e.cells[k].textContent, 10) === top) anim(e.cells[k], [{ transform: 'scale(1)' }, { transform: 'scale(1.35)' }, { transform: 'scale(1)' }], 620); }); });
  }

  // ── 퀘스트 체력: 인원을 바꾸면 막대와 숫자가 함께 늘고 준다
  var PPL = ['1인', '2인', '3~4인'];
  // 배율: [이름, 1명, 2명, 3~4명일 때 쓰는 칸]
  var MUL = [['공격력', 4, 6, 6], ['부위', 5, 7, 8], ['기절', 9, 10, 10], ['기력 감소', 11, 12, 12], ['올라타기', 13, 13, 13]];
  function mulOf(r, k) { return MUL.map(function (m) { return r[m[k + 1]]; }); }
  function hpHtml(x, link) {
    var L = x.x[4], n = x.x[1] > 2 ? 3 : x.x[1], top = Math.max.apply(null, L.map(function (r) { return Math.max(r[1], r[2], r[3]); })), k = Math.min(ui.ppl || 0, n - 1), flat = L.every(function (r) { return r[1] === r[2] && r[2] === r[3] && mulOf(r, 0).join() === mulOf(r, 1).join() && mulOf(r, 1).join() === mulOf(r, 2).join(); });
    var goal = x.goals.map(function (g) { return g.m; }); L = L.slice().sort(function (a, b) { return (goal.indexOf(b[0]) >= 0) - (goal.indexOf(a[0]) >= 0); });
    return '<div class="hpx"><h3>몬스터 체력</h3>' + (n > 1 && !flat ? '<div class="chips" role="group" aria-label="참가 인원">' + PPL.slice(0, n).map(function (t, i) { return '<button type="button" data-a="ppl" data-v="' + i + '" aria-pressed="' + (i === k) + '">' + t + '</button>'; }).join('') + '</div>' : '') + '<ul>' + L.map(function (r) {
      return '<li data-h="' + r.slice(1, 4).join() + '" data-m="' + [0, 1, 2].map(function (i) { return mulOf(r, i).join(); }).join('|') + '"' + (goal.indexOf(r[0]) < 0 ? ' class="etc"' : '') + '><span>' + link(r[0]) + (goal.indexOf(r[0]) < 0 ? ' <small class="sub">난입</small>' : '') + (n > 1 && !flat ? '<span class="vh"> (' + PPL.slice(0, n).map(function (t, i) { return t + ' ' + r[i + 1].toLocaleString(); }).join(', ') + ')</span>' : '') + '</span><b>' + r[k + 1].toLocaleString() + '</b><i aria-hidden="true"><u style="transform:scaleX(' + (r[k + 1] / top).toFixed(4) + ')"></u></i><small class="mul">' + mulOf(r, k).map(function (v, i) { return '<span>' + MUL[i][0] + ' <em>×' + v + '</em></span>'; }).join(' ') + '</small></li>'; }).join('') + '</ul><p class="s sub">×는 이 임무의 배율입니다. 최종 계산식은 미확인입니다.</p></div>';
  }
  function ppl(b) {
    var box = b.closest('.hpx'), k = +b.dataset.v, L = qa('li', box), top = 0, t0 = 0, D0; ui.ppl = k;
    qa('.chips button', box).forEach(function (x) { x.setAttribute('aria-pressed', x === b); });
    var R = L.map(function (e) { var h = e.dataset.h.split(',').map(Number); top = Math.max(top, h[0], h[1], h[2]); return { n: q('b', e), u: q('u', e), from: +q('b', e).textContent.replace(/,/g, ''), to: h[k] }; });
    R.forEach(function (r) { var a = r.u.style.transform, z = 'scaleX(' + (r.to / top).toFixed(4) + ')'; r.u.style.transform = z; D0 = anim(r.u, [{ transform: a }, { transform: z }], 420); if (!D0) r.n.textContent = r.to.toLocaleString(); });
    // 배율: 바뀐 값만 잠깐 짚어 준다
    L.forEach(function (e) { var m = e.dataset.m.split('|')[k].split(','); qa('.mul em', e).forEach(function (t, i) { var v = '×' + m[i], up = +m[i] > +t.textContent.slice(1); if (t.textContent === v) return; t.textContent = v; anim(t, [{ background: up ? '#f6cfa0' : '#bfe5cf', transform: 'translateY(' + (up ? 5 : -5) + 'px)' }, { background: up ? '#f6cfa0' : '#bfe5cf', transform: 'none', offset: .3 }, { background: 'transparent', transform: 'none' }], 1000); }); });
    var id = box.hpId = (box.hpId || 0) + 1;
    if (D0) requestAnimationFrame(function step(t) { if (box.hpId !== id) return; t0 = t0 || t; var p = Math.min(1, (t - t0) / 420), e = 1 - Math.pow(1 - p, 3); R.forEach(function (r) { r.n.textContent = Math.round(r.from + (r.to - r.from) * e).toLocaleString(); }); if (p < 1) requestAnimationFrame(step); });
  }

  // ── 공격 대비: 몬스터의 공격을 누르면 막는 스킬과 필요한 레벨, 지금 세팅의 레벨을 보여 준다
  var SZ = { small: '(소)', large: '(대)', extreme: '(특대)', '?': '(크기 미확인)' }, GD = { roar: ['포효', 's9', { small: 3, large: 5 }], wind: ['풍압', 's10', { small: 3, large: 5, extreme: ['s121', 1] }], tremor: ['진동', 's11', { small: 1, large: 3 }], defense_down: ['방어력 DOWN', 's8', 3], fireblight: ['불속성 피해', 's25', 3], waterblight: ['물속성 피해', 's25', 3], thunderblight: ['번개속성 피해', 's25', 3], iceblight: ['얼음속성 피해', 's25', 3], dragonblight: ['용속성 피해', 's25', 3], blastblight: ['폭파 피해', 's6', 3], regional: ['지형 효과'], poison: ['독', 's1', 3], sleep: ['수면', 's3', 3], paralysis: ['마비', 's2', 3], bleed: ['열상', 's7', 3], stun: ['기절', 's4', 3], mud: ['진흙', 's5', 1], effluvia: ['독기', 's101', 3] };
  function guardOf(m, k) { var g = GD[k], v = m.ail[k], n = g[2], s = g[1]; if (n && typeof n === 'object') { n = n[v]; if (n && n.length) { s = n[0]; n = n[1]; } } return { name: g[0] + (SZ[v] || ''), s: s, n: n || 0, tx: v }; }
  function guardBody(m, k, have) {
    var g = guardOf(m, k); if (!g.n) return '<p class="s"><b>' + g.name + '</b>: ' + (g.tx === '?' ? '자료마다 크기가 달라 필요한 레벨은 미확인입니다.' : '막는 스킬은 미확인입니다.') + '</p>';
    var now = have ? Math.min(have[g.s] || 0, 9) : null, p = ''; for (var i = 1; i <= g.n; i++) p += '<i style="--i:' + i + '"' + (now >= i && have ? ' class="on"' : '') + '></i>';
    return '<p>' + o.li(g.s) + ' <b>Lv' + g.n + '</b>' + (have ? ' <span class="gdp" aria-hidden="true">' + p + '</span>' : '') + '</p><p class="s">' + E(o.X[g.s].lv[g.n - 1]) + '</p>' + (have ? '<p class="s"><b class="' + (now >= g.n ? 'pos' : 'neg') + '">' + (now >= g.n ? '대비 완료' : '대비 부족') + '</b> / 지금 보는 세팅 Lv' + now + '</p>' : '');
  }
  function guard(m) {
    var A = Object.keys(m.ail || {}); if (!A.length) return ''; var have = o.have();
    return '<div class="gd" data-m="' + m.id + '"><h3>공격 대비</h3><div class="chips" role="group" aria-label="몬스터의 공격">' + A.map(function (k, i) { var g = guardOf(m, k), ok = have && g.n && (have[g.s] || 0) >= g.n; return '<button type="button" data-a="guard" data-k="' + k + '" aria-pressed="' + !i + '">' + g.name + (ok ? ' <span aria-label="대비 완료">✓</span>' : '') + '</button>'; }).join('') + '</div><div class="gdb" aria-live="polite">' + guardBody(m, A[0], have) + '</div>' + (m.rock ? '<p class="s"><b>그 밖</b>: ' + E(m.rock) + '</p>' : '') + '</div>';
  }
  function guardPick(b) {
    var box = b.closest('.gd'), body = q('.gdb', box); qa('.chips button', box).forEach(function (x) { x.setAttribute('aria-pressed', x === b); });
    body.innerHTML = guardBody(o.X[box.dataset.m], b.dataset.k, o.have()); anim(body, [{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], 220);
    qa('.gdp i', body).forEach(function (e, i) { if (e.animate && !RM.matches) e.animate([{ transform: 'scaleY(.2)', opacity: .3 }, { transform: 'none', opacity: 1 }], { duration: 260, delay: i * 60, fill: 'backwards', easing: 'cubic-bezier(.2,.8,.3,1)' }); });
  }

  // ── 금관 판정: 잰 크기를 넣거나 막대를 움직이면 표시가 따라가며 최소 금관, 은관, 최대 금관을 가린다
  function crownR(m) { var a = m.size[0] * .92, b = m.size[2] * 1.06; return [a, b, function (v) { return Math.max(0, Math.min(100, (v - a) / (b - a) * 100)); }]; }
  function crownV(m, v) { var s = m.size; return v <= s[0] ? ['최소 금관', 1] : v >= s[2] ? ['최대 금관', 1] : v >= s[1] ? ['은관', 1] : ['금관 아님', 0]; }
  function crownTx(m, v) { var r = crownV(m, v), s = m.size, f = function (n) { return (Math.ceil(n * 10) / 10).toLocaleString() + 'cm'; }; return '<b class="' + (r[1] ? 'pos' : '') + '">' + r[0] + '</b>' + (r[0] === '금관 아님' || r[0] === '은관' ? ' <small class="sub">최소까지 ' + f(v - s[0]) + ', 최대까지 ' + f(s[2] - v) + '</small>' : ''); }
  function crown(m) {
    var s = m.size, R = crownR(m), mid = Math.round((s[0] + s[1]) / 2), z = function (a, b, c, t) { return '<i class="' + c + '" style="left:' + R[2](a).toFixed(2) + '%;width:' + (R[2](b) - R[2](a)).toFixed(2) + '%"></i>'; };
    return '<div class="crw" data-m="' + m.id + '"><dl><div><dt>최소 금관</dt><dd>' + s[0].toLocaleString() + 'cm 이하</dd></div><div><dt>은관</dt><dd>' + s[1].toLocaleString() + 'cm 이상</dd></div><div><dt>최대 금관</dt><dd>' + s[2].toLocaleString() + 'cm 이상</dd></div></dl>' +
      '<div class="crb"><div class="crz" aria-hidden="true">' + z(R[0], s[0], 'g') + z(s[1], s[2], 's') + z(s[2], R[1], 'g') + '<u style="left:' + R[2](mid).toFixed(2) + '%"></u></div><input type="range" class="crr" min="' + Math.floor(R[0]) + '" max="' + Math.ceil(R[1]) + '" step="1" value="' + mid + '" aria-label="몬스터 크기 막대"></div>' +
      '<label>잰 크기 (cm)<input type="number" class="crn" inputmode="decimal" min="1" step="0.01" value="' + mid + '"></label><output class="cro" aria-live="polite">' + crownTx(m, mid) + '</output></div>';
  }
  function crownIn(r) { qa('.bnt>li', r).slice(0, 12).forEach(function (e, i) { if (e.animate && !RM.matches) e.animate([{ opacity: .2, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 240, delay: i * 25, fill: 'backwards' }); }); }
  document.addEventListener('input', function (e) { var b = e.target.closest && e.target.closest('.crw'); if (!b) return; var m = o.X[b.dataset.m], v = parseFloat(e.target.value), out = q('.cro', b); if (!(v > 0)) { out.textContent = '크기를 입력하십시오.'; return; } var w = q(e.target.className === 'crr' ? '.crn' : '.crr', b), was = crownV(m, +(b.dataset.v || 0) || (m.size[0] + m.size[1]) / 2)[0]; w.value = v; b.dataset.v = v; q('.crz u', b).style.left = crownR(m)[2](v).toFixed(2) + '%'; out.innerHTML = crownTx(m, v); if (crownV(m, v)[0] !== was) anim(q('b', out), [{ transform: 'scale(1.35)' }, { transform: 'none' }], 260); });

  // ── 무기 파생 단계: 단계를 누르면 선이 차오르고 공격력과 비용이 그 단계 값으로 바뀐다
  function sum(c, k) { var i = k, t = 0; while (i > 0 && !(c[i].craft.create && c[i].craft.create.length)) i--; for (var j = i; j <= k; j++) { if (c[j].cost == null) return null; t += c[j].cost; } return t; }
  function stepBody(c, k) {
    var w = c[k], t = sum(c, k), z = function (n) { return n == null ? '미확인' : '<b data-n="' + n + '">' + n.toLocaleString() + '</b>z'; };
    return '<p class="rtn">' + (k + 1) + '단계 ' + o.li(w.id) + ' <small class="sub">레어 ' + w.rar + '</small></p><dl><div><dt>공격력</dt><dd><b data-n="' + w.atk + '">' + w.atk.toLocaleString() + '</b></dd></div><div><dt>이 단계 비용</dt><dd>' + z(w.cost) + '</dd></div><div><dt>합계 비용</dt><dd>' + z(t) + '</dd></div></dl><p class="s">속성: ' + o.elTxt(w) + '</p>' + (w.cond ? '<p class="s"><b>발생 조건:</b> ' + w.cond.map(function (y) { return (o.condOk(y) ? '✓ ' : '') + E(o.condTx(y)); }).join(' 또는 ') + '</p>' : '');
  }
  function route(c, w) {
    var k = c.indexOf(w), n = c.length; if (n < 2) return w.cost ? '<p class="s"><b>비용:</b> ' + w.cost.toLocaleString() + 'z</p>' : '';
    return '<div class="rt" data-w="' + w.id + '" style="--n:' + n + '"><div class="rts" role="group" aria-label="강화 단계"><i aria-hidden="true"><u style="transform:scaleX(' + (k / (n - 1)).toFixed(4) + ')"></u></i>' + c.map(function (y, i) { return '<button type="button" data-a="step" data-i="' + i + '" aria-pressed="' + (i === k) + '" class="' + (i <= k ? 'on' : '') + '" aria-label="' + (i + 1) + '단계 ' + E(N(y).replace(/<[^>]+>/g, '')) + '"><span>' + (i + 1) + '</span></button>'; }).join('') + '</div><div class="rtb" aria-live="polite">' + stepBody(c, k) + '</div></div>';
  }
  function step(b) {
    var box = b.closest('.rt'), c = [], w = o.X[box.dataset.w], k = +b.dataset.i, body = q('.rtb', box), u = q('.rts u', box), a = u.style.transform, was = qa('[data-n]', body).map(function (e) { return +e.dataset.n; });
    while (w) { c.unshift(w); w = o.X[w.prev]; } var old = +q('.rts [aria-pressed=true]', box).dataset.i; if (old === k) return;
    qa('.rts button', box).forEach(function (x, i) { x.setAttribute('aria-pressed', i === k); x.classList.toggle('on', i <= k); });
    u.style.transform = 'scaleX(' + (k / (c.length - 1)).toFixed(4) + ')'; anim(u, [{ transform: a }, { transform: u.style.transform }], 320);
    body.innerHTML = stepBody(c, k); anim(body, [{ transform: 'translateX(' + (k > old ? 16 : -16) + 'px)', opacity: .2 }, { transform: 'none', opacity: 1 }], 260);
    var L = qa('[data-n]', body); if (L.length === was.length) tween(L, was);
  }
  function tween(L, was) {
    if (RM.matches) return; var t0 = 0;
    requestAnimationFrame(function run(t) { t0 = t0 || t; var p = Math.min(1, (t - t0) / 380), e = 1 - Math.pow(1 - p, 3); L.forEach(function (x, i) { x.textContent = Math.round(was[i] + (+x.dataset.n - was[i]) * e).toLocaleString(); }); if (p < 1 && L[0].isConnected) requestAnimationFrame(run); });
  }

  // ── 식사 짜기: 식재료를 담으면 접시 칸이 차고 열린 스킬에 불이 들어온다
  var DISH = 6, FAM = Object.keys(o.meal.foods), PRE = [['생명 보험', { '여행 준비': 6 }], ['근성', { '인내': 6 }], ['보수 늘리기', { '운수': 6 }], ['소재 늘리기', { '눈썰미': 6 }], ['폭탄 강화', { '폭죽 장인': 6 }], ['비우기', {}]];
  function mealN() { return FAM.reduce(function (n, f) { return n + (ui.meal[f] || 0); }, 0); }
  function mealSk(f) { return o.meal.skills.filter(function (s) { return s[1] === f; }).sort(function (a, b) { return a[2] - b[2]; }); }
  function meal() {
    var n = mealN();
    return '<div class="meal"><div class="chips" role="group" aria-label="예시 식사">' + PRE.map(function (p, i) { return '<button type="button" data-a="meal" data-p="' + i + '">' + p[0] + '</button>'; }).join('') + '</div><div class="dish"><div class="dishes" aria-hidden="true">' + dish() + '</div><p role="status">' + mealTx() + '</p></div><ul class="fams">' + FAM.map(function (f, i) {
      var k = ui.meal[f] || 0; return '<li data-f="' + f + '" class="c' + i + '"><div class="fh"><b>' + f + '</b><button type="button" data-a="meal" data-d="-1" aria-label="' + f + ' 빼기"' + (k ? '' : ' disabled') + '>−</button><output>' + k + '</output><button type="button" data-a="meal" data-d="1" aria-label="' + f + ' 담기"' + (n < DISH ? '' : ' disabled') + '>+</button></div><u aria-hidden="true"><i style="transform:scaleX(' + k / DISH + ')"></i></u><ul>' + mealSk(f).map(function (s) { return '<li data-n="' + s[2] + '"' + (k >= s[2] ? ' class="on"' : '') + '><em>' + s[2] + '개</em><span><b>' + s[0] + '</b> ' + E(s[3]) + '</span></li>'; }).join('') + '</ul></li>'; }).join('') + '</ul></div>';
  }
  function dish() { var a = []; FAM.forEach(function (f, i) { for (var k = 0; k < (ui.meal[f] || 0); k++) a.push('<i class="c' + i + '">' + f.slice(0, 1) + '</i>'); }); while (a.length < DISH) a.push('<i></i>'); return a.join(''); }
  function mealTx() { var n = mealN(), on = []; FAM.forEach(function (f) { mealSk(f).forEach(function (s) { if ((ui.meal[f] || 0) >= s[2]) on.push(s[0]); }); }); return '<b>' + n + '/' + DISH + '개</b> ' + (on.length ? '열린 스킬: ' + on.join(', ') : '열린 스킬이 없습니다.'); }
  function eat(b) {
    var box = b.closest('.meal'), was = {}, old = mealN(); FAM.forEach(function (f) { was[f] = ui.meal[f] || 0; });
    if (b.dataset.p) ui.meal = Object.assign({}, PRE[+b.dataset.p][1]); else { var f = b.closest('[data-f]').dataset.f, k = was[f] + +b.dataset.d; if (k < 0 || old + +b.dataset.d > DISH) return; ui.meal[f] = k; }
    var n = mealN(), prev = qa('.dishes i', box).map(function (e) { return e.className; }); q('.dishes', box).innerHTML = dish(); q('[role=status]', box).innerHTML = mealTx();
    qa('.dishes i', box).forEach(function (e, i) { if (e.className !== prev[i]) anim(e, e.className ? [{ transform: 'translateY(-26px) scale(.6)', opacity: 0 }, { transform: 'translateY(3px) scale(1.08)', opacity: 1, offset: .7 }, { transform: 'none' }] : [{ transform: 'scale(1.3)' }, { transform: 'none' }], 340); });
    qa('.fams>li', box).forEach(function (li) {
      var f = li.dataset.f, k = ui.meal[f] || 0, bar = q('u i', li), B = qa('.fh button', li); q('output', li).textContent = k; bar.style.transform = 'scaleX(' + k / DISH + ')'; if (k !== was[f]) anim(bar, [{ transform: 'scaleX(' + was[f] / DISH + ')' }, { transform: bar.style.transform }], 300);
      B[0].disabled = !k; B[1].disabled = n >= DISH; if (document.activeElement === document.body && li.contains(b)) (B[0].disabled ? B[1] : B[0]).focus();
      qa('ul li', li).forEach(function (s) { var on = k >= +s.dataset.n, had = s.classList.contains('on'); s.classList.toggle('on', on); if (on && !had) anim(s, [{ transform: 'translateX(-8px)' }, { transform: 'none' }], 300); });
    });
  }

  // ── 연금 솥: 재료를 누르면 솥으로 떨어지고 연금치만큼 차오른다
  function potSum() { var t = 0; Object.keys(ui.pot.m).forEach(function (k) { t += ui.pot.m[k][0] * ui.pot.m[k][1]; }); return t; }
  function potTx(t) { var x = o.meld.out[ui.pot.o]; return '연금치 <b data-n="' + t + '">' + t.toLocaleString() + '</b> / ' + x[2].toLocaleString() + (t >= x[2] ? ' <strong>연금치 충족</strong>' : ', ' + (x[2] - t).toLocaleString() + ' 부족'); }
  function potIn() { var K = Object.keys(ui.pot.m); return K.length ? K.map(function (k) { return '<button type="button" data-a="pot" data-i="' + E(k) + '" data-d="-1" aria-label="' + E(o.anyN(k)) + ' 1개 빼기">' + E(o.anyN(k)) + ' ×' + ui.pot.m[k][1] + ' <span aria-hidden="true">−</span></button>'; }).join('') + '<button type="button" data-a="pot" data-d="0">모두 비우기</button>' : '<span class="s sub">아래에서 재료를 누르십시오.</span>'; }
  function pot() { var t = potSum(), x = o.meld.out[ui.pot.o]; return '<div class="pot' + (t >= x[2] ? ' full' : '') + '"><div class="kettle" aria-hidden="true"><i style="transform:scaleY(' + Math.min(1, t / x[2]).toFixed(3) + ')"></i></div><div><p class="ld"><b>' + E(o.anyN(x[0])) + '</b> <small class="sub">조사 포인트 ' + x[1].toLocaleString() + '</small></p><p role="status">' + potTx(t) + '</p><div class="chips potin">' + potIn() + '</div></div></div>'; }
  function brew(b) {
    var box = q('.pot'), x = o.meld.out[ui.pot.o], m = ui.pot.m, k = b.dataset.i, was = potSum(), d = b.dataset.d, liq = q('.kettle i', box), a = liq.style.transform;
    if (d === '0') ui.pot.m = {}; else if (d) { if (!--m[k][1]) delete m[k]; } else { m[k] = m[k] || [+b.dataset.v, 0]; m[k][1]++; }
    var t = potSum(), r = !d && !RM.matches && b.getBoundingClientRect(); liq.style.transform = 'scaleY(' + Math.min(1, t / x[2]).toFixed(3) + ')'; anim(liq, [{ transform: a }, { transform: liq.style.transform }], 420);
    box.classList.toggle('full', t >= x[2]); q('[role=status]', box).innerHTML = potTx(t); var L = qa('[role=status] [data-n]', box); tween(L, [was]); q('.potin', box).innerHTML = potIn();
    if (d) (qa('.potin button', box).filter(function (y) { return y.dataset.i === k; })[0] || q('.potin button', box) || q('#po')).focus();
    if (r) { var c = q('.kettle', box).getBoundingClientRect(), g = document.createElement('span'); g.className = 'drop'; g.setAttribute('aria-hidden', 'true'); g.style.cssText = 'left:' + (r.left + r.width / 2 - 9) + 'px;top:' + (r.top + r.height / 2 - 9) + 'px'; document.body.append(g); var f = anim(g, [{ transform: 'none', opacity: 1 }, { transform: 'translate(' + (c.left + c.width / 2 - r.left - r.width / 2) + 'px,' + (c.top + 8 - r.top - r.height / 2) + 'px) scale(.6)', opacity: .9 }], 420, 'cubic-bezier(.5,-.2,.8,.6)'); f.onfinish = f.oncancel = function () { g.remove(); }; }
  }

  // ── 몬스터 넘기기: 단추를 누르거나 카드를 좌우로 밀면 거르고 남은 몬스터 사이를 돈다
  var stepD = 0;
  function foeStep(d) { var L = qa('.foe-row button').filter(function (e) { return !e.hidden; }), i = L.findIndex(function (e) { return e.getAttribute('aria-pressed') === 'true'; }); if (!L.length || (L.length < 2 && i === 0)) return null; stepD = d; picked = null; return L[i < 0 ? (d > 0 ? 0 : L.length - 1) : (i + d + L.length) % L.length].dataset.m; }
  function foeIn() { var d = stepD, f = q('.foesum'); stepD = 0; if (!d || !f) return; var b = q('[data-a=foestep][data-d="' + d + '"]', f); if (b) b.focus({ preventScroll: true }); var on = q('.foe-row [aria-pressed=true]'), row = q('.foe-row'); if (on && row.scrollWidth > row.clientWidth) row.scrollLeft = on.offsetLeft - (row.clientWidth - on.offsetWidth) / 2; anim(f, [{ transform: 'translateX(' + d * 60 + 'px)', opacity: .2 }, { transform: 'none', opacity: 1 }], 280); }
  (function () {
    var f = null, x = 0, y = 0, dx = 0, on = false;
    function end(e) { if (!f) return; var g = f, go = on && e.type === 'pointerup' && Math.abs(dx) > 60, b = go && q('[data-a=foestep][data-d="' + (dx < 0 ? 1 : -1) + '"]', g), was = g.style.transform; f = null; g.style.transform = ''; if (b) b.click(); else if (on) anim(g, [{ transform: was }, { transform: 'none' }], 200); if (on) { var stop = function (z) { z.stopPropagation(); z.preventDefault(); }; if (!b) { addEventListener('click', stop, { capture: true, once: true }); setTimeout(function () { removeEventListener('click', stop, true); }, 50); } } on = false; }
    document.addEventListener('pointerdown', function (e) { var c = e.pointerType !== 'mouse' && e.isPrimary && e.target.closest('.foesum'); if (!c || !q('.fstep', c) || e.target.closest('.chips')) return; f = c; x = e.clientX; y = e.clientY; dx = 0; on = false; });
    document.addEventListener('pointermove', function (e) { if (!f || !e.isPrimary) return; dx = e.clientX - x; if (!on) { if (Math.abs(e.clientY - y) > 14 && Math.abs(e.clientY - y) > Math.abs(dx)) { f = null; return; } if (Math.abs(dx) < 12) return; on = true; } if (!RM.matches) f.style.transform = 'translateX(' + dx * .6 + 'px)'; });
    document.addEventListener('pointerup', end); document.addEventListener('pointercancel', end);
  })();

  // ── 약점 속성으로 상대 거르기: 남는 칸이 제자리를 찾아 미끄러진다
  function filter(el) {
    var L = qa('.foes .foe-row button'), was = L.map(function (e) { return e.hidden ? null : e.getBoundingClientRect(); }), n = 0;
    ui.fel = el; L.forEach(function (e) { e.hidden = !!el && e.dataset.el.split(' ').indexOf(el) < 0; if (!e.hidden) n++; });
    L.forEach(function (e, i) { if (e.hidden) return; var r = e.getBoundingClientRect(), w = was[i]; if (w) { if (w.left !== r.left || w.top !== r.top) anim(e, [{ transform: 'translate(' + (w.left - r.left) + 'px,' + (w.top - r.top) + 'px)' }, { transform: 'none' }], 320); } else anim(e, [{ transform: 'scale(.7)', opacity: 0 }, { transform: 'none', opacity: 1 }], 240); });
    qa('[data-a=fel]').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.v === el); }); q('.felno').textContent = n + '종'; q('.felnone').hidden = n > 0;
  }

  // ── 순서 바꾸기: 카드가 이전 자리에서 새 자리로 미끄러진다
  function slide(sel, key, change) {
    var was = {}; qa(sel).forEach(function (e) { was[e.dataset[key]] = e.getBoundingClientRect(); }); change();
    qa(sel).forEach(function (e) { var w = was[e.dataset[key]], r = e.getBoundingClientRect(); if (!w || (w.left === r.left && w.top === r.top) || (r.top > innerHeight && w.top > innerHeight)) return; anim(e, [{ transform: 'translate(' + (w.left - r.left) + 'px,' + (w.top - r.top) + 'px)' }, { transform: 'none' }], 380); });
  }

  // ── 핵심 장비 카드 뒤집기
  function turn(card, on) {
    var set = function () { card.classList.toggle('flip', on); q('.ufl', card).setAttribute('aria-expanded', on); q('.ufl', card).textContent = on ? '장비 보기' : '소재 보기'; };
    if (card.classList.contains('flip') === on) return; ui.flip[card.dataset.f] = on;
    var a = anim(card, [{ transform: 'none' }, { transform: 'perspective(700px) rotateY(88deg)' }], 110, 'ease-in');
    if (!a) return set();
    a.onfinish = function () { set(); anim(card, [{ transform: 'perspective(700px) rotateY(-88deg)' }, { transform: 'none' }], 170, 'ease-out'); };
  }
  function flip(b) { var c = b.closest('.ug'); turn(c, !ui.flip[c.dataset.f]); all(); }
  function flipAll(b) { var on = b.getAttribute('aria-pressed') !== 'true'; qa('.ug[data-f]').forEach(function (c) { turn(c, on); }); all(); }
  function all() { var b = q('[data-a=flipall]'); if (!b) return; var on = qa('.ug[data-f]').every(function (c) { return ui.flip[c.dataset.f]; }); b.setAttribute('aria-pressed', on); }

  // ── 로드맵 눈금자
  var ruler = null;
  function rulerHtml(key, rows, at, phases) { // rows: {v, name, foe:[몬스터], n, ph}
    ruler = { key: key, rows: rows }; var n = rows.length, i = Math.max(0, rows.findIndex(function (r) { return r.v === at; }));
    return '<section class="card ruler" aria-label="랭크 눈금자"><div class="rsegs" aria-hidden="true">' + phases.map(function (p, k) { var c = rows.filter(function (r) { return r.ph === k; }).length; return c ? '<span data-ph="' + k + '" style="flex:' + c + '">' + p + '</span>' : ''; }).join('') + '</div><div class="rtick" aria-hidden="true" style="--n:' + Math.max(1, n - 1) + '"></div><input type="range" id="ruler" min="0" max="' + (n - 1) + '" value="' + i + '" aria-label="랭크 선택"><div class="rout"></div></section>';
  }
  function rulerDraw() {
    var e = q('#ruler'); if (!e || !ruler) return; var r = ruler.rows[+e.value]; e.setAttribute('aria-valuetext', r.name); ui.rv[ruler.key] = r.v;
    qa('.rsegs span').forEach(function (s) { s.classList.toggle('on', +s.dataset.ph === r.ph); });
    q('.rout').innerHTML = '<div><b class="rval">' + r.name + '</b><span class="s sub">' + (r.n ? '임무 ' + r.n + '건' : '새 임무 없음') + '</span></div><div class="rfoe">' + (r.foe.length ? r.foe.slice(0, 4).map(function (m) { return '<button type="button" data-s="' + m.id + '">' + IC.m(m) + '<span>' + N(m) + '</span></button>'; }).join('') + (r.foe.length > 4 ? '<span class="s sub">외 ' + (r.foe.length - 4) + '종</span>' : '') : '<span class="s sub">새로 만나는 몬스터 없음</span>') + '</div><button type="button" class="btn pri" data-a="rgo" data-v="' + r.v + '">이 랭크로 이동</button>';
  }

  // ── 로드맵 여정 선: 읽은 만큼 이어진다. 스크롤은 가로채지 않는다
  var tick = 0;
  function journey() {
    tick = 0; var j = q('.jour'); if (!j) return; var r = j.getBoundingClientRect(), y = innerHeight * .6 - r.top;
    j.style.setProperty('--go', Math.max(0, Math.min(r.height, y)) + 'px'); qa('.rkc', j).forEach(function (c) { c.classList.toggle('pass', c.offsetTop + 20 <= y); });
  }
  addEventListener('scroll', function () { if (!tick && q('.jour')) tick = requestAnimationFrame(journey); }, { passive: true }); addEventListener('resize', journey);

  // ── 진행도 고리
  var seen = {};
  function ring(id, label, done, total, cls, href) {
    var c = 2 * Math.PI * 26, off = c * (1 - done / total), from = seen[id] == null ? c : seen[id]; seen[id] = off;
    var h = '<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="26"/><circle cx="32" cy="32" r="26" style="--from:' + from.toFixed(1) + ';stroke-dasharray:' + c.toFixed(1) + ';stroke-dashoffset:' + off.toFixed(1) + (done ? '' : ';stroke:none') + '"/></svg><b>' + done + '/' + total + '</b><span>' + label + '</span>';
    return href ? '<a class="ring ' + cls + '" href="' + href + '">' + h + '</a>' : '<div class="ring ' + cls + '">' + h + '</div>';
  }

  // ── 다시 그리기 전후를 비교해 선택 표시, 숫자, 스킬 칸, 고른 몬스터를 잇는다
  var GROUP = '#nav,#main .uvars,#main .tabs,#main .useg', ON = '[aria-pressed=true],[aria-selected=true],[aria-current]', old = null;
  function groups() { var c = {}; return qa(GROUP).map(function (g) { var k = g.id || g.className + g.getAttribute('aria-label'); c[k] = (c[k] || 0) + 1; return [k + c[k], g, q(ON, g)]; }).filter(function (x) { return x[2]; }); }
  function box(e, g) { var a = e.getBoundingClientRect(), b = g.getBoundingClientRect(); return { l: a.left - b.left - g.clientLeft + g.scrollLeft, t: a.top - b.top - g.clientTop, w: a.width, h: a.height }; }
  function before() {
    old = { g: {}, n: {}, s: {}, foe: null }; if (RM.matches) return;
    groups().forEach(function (x) { old.g[x[0]] = box(x[2], x[1]); }); qa('[data-roll]').forEach(function (e) { old.n[e.dataset.roll] = e.dataset.val; }); var sk = qa('.usk li[data-k]'); if (sk.length) { old.any = 1; sk.forEach(function (e) { old.s[e.dataset.k] = +e.dataset.v; }); }
    if (picked && picked.isConnected) old.foe = picked.getBoundingClientRect(); picked = null;
  }
  // 좌우로 넘기는 단추 줄: 보던 위치를 이어 가며 고른 단추를 가운데로 옮기고, 더 있는 쪽을 흐리게 보인다
  var tabX = {};
  function tabs() {
    qa('.grow .tabs').forEach(function (g) {
      var k = g.getAttribute('aria-label'), e = q(ON, g), edge = function () { tabX[k] = g.scrollLeft; g.classList.toggle('ml', g.scrollLeft > 2); g.classList.toggle('mr', g.scrollLeft + g.clientWidth < g.scrollWidth - 2); };
      g.scrollLeft = tabX[k] || 0; if (e) g.scrollTo({ left: e.offsetLeft - (g.clientWidth - e.offsetWidth) / 2, behavior: RM.matches ? 'auto' : 'smooth' }); g.addEventListener('scroll', edge, { passive: true }); edge();
    });
  }
  function after() {
    tabs(); foeIn(); if (q('#ruler')) rulerDraw(); journey(); if (RM.matches || !old) return;
    groups().forEach(function (x) { var a = old.g[x[0]], g = x[1], e = x[2]; if (!a || !e.offsetWidth) return; var b = box(e, g); if (Math.abs(a.t - b.t) > 2 || Math.abs(a.l - b.l) < 2) return;
      var s = getComputedStyle(e), i = document.createElement('i'); i.className = 'fxbar'; i.setAttribute('aria-hidden', 'true'); i.style.cssText = 'top:' + b.t + 'px;height:' + b.h + 'px;left:' + b.l + 'px;width:' + b.w + 'px;background:' + s.backgroundColor + ';border-radius:' + s.borderRadius + ';border-bottom:' + s.borderBottom; g.appendChild(i); g.classList.add('sliding');
      var l = Math.min(a.l, b.l), w = Math.max(a.l + a.w, b.l + b.w) - l; anim(i, [{ left: a.l + 'px', width: a.w + 'px' }, { left: l + 'px', width: w + 'px', offset: .45 }, { left: b.l + 'px', width: b.w + 'px' }], 300, 'ease-in-out');
      setTimeout(function () { g.classList.remove('sliding'); setTimeout(function () { i.remove(); }, 160); }, 300); });
    qa('[data-roll]').forEach(function (e) { var a = old.n[e.dataset.roll], b = e.dataset.val; if (a == null || a === b) return; roll(e, a, b); });
    if (old.any) qa('.usk li[data-k]').forEach(function (e) { var a = old.s[e.dataset.k] || 0, b = +e.dataset.v; if (a !== b) qa('.upips i', e).forEach(function (p, i) { if (i >= a && i < b) p.classList.add('gain'); else if (i >= b && i < a) p.classList.add('lose'); }); });
    var f = q('.foesum'); if (f && old.foe) { var r = f.getBoundingClientRect(), z = old.foe; f.style.transformOrigin = '0 0'; anim(f, [{ transform: 'translate(' + (z.left - r.left) + 'px,' + (z.top - r.top) + 'px) scale(' + z.width / r.width + ',' + z.height / r.height + ')', opacity: .3 }, { transform: 'none', opacity: 1 }], 300); }
    old = null;
  }
  function roll(e, a, b) {
    var html = e.innerHTML, pad = a.padStart(b.length, '0').slice(-b.length), tail = e.textContent.slice(b.length);
    e.innerHTML = '<span class="vh">' + e.textContent + '</span><span aria-hidden="true">' + b.split('').map(function (d) { return '<span class="dg"><i style="--d:' + d + '">0<br>1<br>2<br>3<br>4<br>5<br>6<br>7<br>8<br>9</i></span>'; }).join('') + tail + '</span>';
    qa('.dg i', e).forEach(function (i, k) { anim(i, [{ transform: 'translateY(' + -pad[k] * 10 + '%)' }, { transform: 'translateY(' + -b[k] * 10 + '%)' }], 380); }); setTimeout(function () { if (e.isConnected) e.innerHTML = html; }, 400);
  }
  var picked = null;

  // ── 누른 그림에서 상세 창이 펼쳐지고, 닫으면 그 자리로 돌아간다
  function pic(e) { var p = e && e.querySelector && (e.querySelector('.mi,.tile') || (e.closest && e.closest('.um,.trail-mon,.nstep') || e).querySelector('.mi,.tile')), r = p && p.getBoundingClientRect(); return r && r.width && r.bottom > 0 && r.top < innerHeight ? r : null; }
  function to(r, s) { return 'translate(' + (r.left - s.left) + 'px,' + (r.top - s.top) + 'px) scale(' + r.width / s.width + ',' + r.height / s.height + ')'; }
  function grow(sec, from) { var r = !RM.matches && pic(from); if (!r) return false; sec.style.transformOrigin = '0 0'; anim(sec, [{ transform: to(r, sec.getBoundingClientRect()), opacity: .35 }, { transform: 'none', opacity: 1 }], 280); return true; }
  function shrink(s, back) { var r = !RM.matches && pic(back); if (!r || !s.width) return; var g = document.createElement('div'); g.className = 'fxghost'; g.style.cssText = 'left:' + s.left + 'px;top:' + s.top + 'px;width:' + s.width + 'px;height:' + s.height + 'px'; document.body.appendChild(g); anim(g, [{ transform: 'none', opacity: .7 }, { transform: to(r, s), opacity: .15 }], 200, 'ease-in').onfinish = function () { g.remove(); }; }

  // ── 스킬 출처: 스킬에 커서나 초점을 두면 그 스킬을 주는 부위와 장식품이 켜진다
  var lit = null;
  function origin(li) {
    if (li === lit) return; lit = li; qa('.from').forEach(function (e) { e.classList.remove('from'); e.removeAttribute('data-from'); }); if (!li) return;
    var id = li.dataset.k, mark = function (e, x, n) { var v = (x && x.sk || []).reduce(function (t, s) { return t + (s[0] === id ? s[1] : 0); }, 0) * n; if (v) { e.classList.add('from'); e.dataset.from = '+' + v; } };
    qa('.ug[data-f]').forEach(function (e) { mark(e, o.X[e.dataset.f], 1); });
    qa('.udeco li').forEach(function (e) { var b = q('[data-s]', e), n = q('b', e); if (b) mark(e, o.X[b.dataset.s], parseInt((n || {}).textContent, 10) || 1); });
  }
  ['pointerover', 'focusin'].forEach(function (t) { document.addEventListener(t, function (e) { if (e.pointerType === 'touch' || !e.target.closest) return; origin(e.target.closest('.usk li[data-k]')); }); });

  document.addEventListener('input', function (e) { if (e.target.id === 'ruler') rulerDraw(); });
  ui.pot = { o: Math.max(0, o.meld.out.findIndex(function (x) { return /^d/.test(x[0]) && o.X[x[0]]; })), m: {} }; ui.meal = {}; ui.flip = {}; ui.rv = {}; ui.fel = '';
  // 세트 스킬을 누르면 그 스킬이 붙은 부위만 밝게 남긴다. 다시 누르면 풀린다
  function ssum(b) {
    var on = b.getAttribute('aria-pressed') !== 'true', id = b.dataset.v, root = b.closest('.ssum').parentNode, n = [];
    root.querySelectorAll('[data-a=ssum]').forEach(function (x) { x.setAttribute('aria-pressed', String(on && x === b)); });
    root.querySelectorAll('.spc').forEach(function (l) {
      var s = l.dataset.sk.split(' ').filter(function (x) { return x.split(':')[0] === id; })[0];
      l.classList.toggle('dim', on && !s); l.classList.toggle('lit', !!(on && s));
      if (on && s) n.push(l.querySelector('small').textContent.split(' / ')[0] + ' +' + s.split(':')[1]);
    });
    root.querySelector('.ssay').textContent = on ? (n.length ? n.join(', ') : '부위에 붙은 스킬이 아니라 시리즈 스킬로 발동합니다.') : '';
  }
  return { ssum: ssum, wst: wst, slide: slide, parts: parts, zones: zones, zone: zone, zoneSort: zoneSort, hpHtml: hpHtml, ppl: ppl, route: route, step: step, meal: meal, eat: eat, pot: pot, brew: brew, foeStep: foeStep, tough: tough, toughSort: toughSort, crown: crown, crownIn: crownIn, guard: guard, guardPick: guardPick, part: part, filter: filter, flip: flip, flipAll: flipAll, rulerHtml: rulerHtml, ring: ring, before: before, after: after, grow: grow, shrink: shrink, pick: function (e) { picked = e; } };
}
