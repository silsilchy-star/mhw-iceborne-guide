// 장비 상세 창의 사진: 방어구는 전신 착용 사진과 부위 그림, 무기는 제작 화면 그림. 근거: tools/gear_look.py
window.MHWGearPhoto = function (A) {
'use strict';
var D = A.D, X = A.X, E = A.E, IC = A.IC, Y = window.MHWLAY, G = window.GuideArt, W = window.HuntArt, F = window.Forge;
var PART = { head: '머리', chest: '몸통', arms: '팔', waist: '허리', legs: '다리' }, PO = ['head', 'chest', 'arms', 'waist', 'legs'];
var ly = {}, piece = {}, set = {};
Y.list.forEach(function (o) { ly[o.id] = o; if (o.set && !set[o.set]) set[o.set] = [o, 1]; PO.forEach(function (p) { if (o.p[p] && !piece[o.p[p]]) piece[o.p[p]] = [o, 1]; }); });
Object.keys(Y.look).forEach(function (s) { set[s] = [ly[Y.look[s][0]], Y.look[s][1]]; });
// 머리만 바뀌는 의상처럼 그 부위가 없는 사진은 쓰지 않는다
function covers(o, p) { var k = PO.filter(function (q) { return o.p[q]; }); return k.length ? !!o.p[p] : !o.ho || o.ho.indexOf(p) >= 0; }
function full(x) { if (!x.part) return set[x.id] || null; var s = set[x.set]; return piece[x.id] || (s && covers(s[0], x.part) ? s : null); }
function cell(a, cols) { return '<img alt="" draggable="false" src="art/' + a[0] + '.webp" style="left:-' + a[1] % cols * 100 + '%;top:-' + Math.floor(a[1] / cols) * 100 + '%">'; }
function part(id) { var a = G[id]; return a && /^armor/.test(a[0]) ? '<i class="gp-cell">' + cell(a, 8) + '</i>' : ''; }
function shot(body, name, cap) { return '<button type="button" class="gp-shot" data-gp aria-expanded="false" aria-label="' + E(name) + ' 확대">' + body + '<span>' + cap + '</span></button>'; }
function photo(o, name, one) { return shot('<img class="gp-full" alt="' + E(name) + ' 착용 모습" decoding="async" referrerpolicy="no-referrer" src="' + E(o.photo) + '">', name + ' 착용 모습', one || '전신 착용 모습'); }
function wrap(shots, cap) { return '<figure class="gpic">' + shots + '<figcaption>' + cap + '</figcaption></figure>'; }
function armor(x) {
  var f = full(x), nm = A.nm(x), h = '', ps = x.part ? null : D.armor.filter(function (a) { return a.set === x.id; }), t = x.part ? part(x.id) : '';
  if (f) h += photo(f[0], nm);
  if (t) h += shot(t, nm, PART[x.part] + ' 부위');
  if (ps && ps.some(function (a) { return part(a.id); })) h += '<div class="gp-set">' + ps.map(function (a) { return '<button type="button" data-s="' + a.id + '" aria-label="' + E(A.nm(a)) + '">' + (part(a.id) || IC.entry(a.id)) + '<span>' + PART[a.part] + '</span></button>'; }).join('') + '</div>';
  if (!h) return '<figure class="gpic none">' + IC.entry(x.id) + '<figcaption><b>사진 미확인</b><br>대신 부위 아이콘을 표시합니다.</figcaption></figure>';
  return wrap(h, (f ? (f[1] === 1 ? '<b>같은 모습</b>: ' : '<b>이름이 같은 의상의 모습</b>: ') + '<a href="#layered-' + f[0].id + '">덧입는 장비 「' + E(f[0].ko || f[0].ja) + '」</a><br>' : '<b>전신 사진 미확인</b><br>') + '© CAPCOM' + (f ? ' / ' + A.credit(f[0]) : '') + (t || (ps && ps.some(function (a) { return part(a.id); })) ? ' / 부위 그림 Kiranico' : ''));
}
function weapon(x) {
  var g = F[x.id], a = G[x.id] || W.ids[x.id], from = W.sub && !G[x.id] && W.sub[x.id], nm = A.nm(x);
  if (from === 1) a = null; // 같은 종류의 대표 그림은 이 무기의 모습이 아니다
  if (!g && !a) return '<figure class="gpic none">' + IC.entry(x.id) + '<figcaption><b>사진 미확인</b><br>대신 무기 종류 아이콘을 표시합니다.</figcaption></figure>';
  return wrap(g ? shot('<i class="gp-forge">' + cell(['forge' + g[0], g[1]], 3) + '</i>', nm, '제작 화면') : shot('<i class="gp-cell">' + cell(a, 8) + '</i>', nm, '무기 모습'), (from ? '<b>강화 전 「' + E(A.nm(from)) + '」의 그림</b><br>' : '') + '© CAPCOM / Kiranico');
}
document.addEventListener('click', function (e) { var b = e.target.closest('[data-gp]'); if (b) b.setAttribute('aria-expanded', b.getAttribute('aria-expanded') !== 'true'); });
document.addEventListener('load', function (e) { if (e.target.matches && e.target.matches('.gp-full')) e.target.classList.add('in'); }, true);
document.addEventListener('error', function (e) { var i = e.target; if (!i.matches || !i.matches('.gp-full')) return; var p = document.createElement('p'), b = i.closest('.gp-shot'); p.className = 'gp-fail'; p.textContent = '착용 사진을 불러오지 못했습니다. 아래 출처에서 확인하십시오.'; b.replaceWith(p); }, true);
return { html: function (x) { return x.type ? weapon(x) : armor(x); }, full: full, part: part };
};
