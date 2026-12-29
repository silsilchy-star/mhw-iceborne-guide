// 화면 테마. 색은 css/themes.css(tools/build_themes.py)에 있고 여기서는 고르고 기억하는 일만 한다.
(function () {
'use strict';
var KEY = 'mhw-iceborne-guide.v1', root = document.documentElement;
var T = [
  ['', '조사단 수첩', '기본', '청록 메뉴와 흰 종이'],
  ['forest', '고대수의 숲', '이끼와 햇빛', '거목의 초록에 잎 사이로 드는 연둣빛'],
  ['desert', '개밋둑의 황야', '붉은 흙과 늪', '모래색 바탕, 흙빛 강조, 물빛 메뉴 글자'],
  ['coral', '육산호의 대지', '산호와 하늘', '남보라 메뉴에 분홍 산호 강조'],
  ['vale', '독기의 골짜기', '뼈와 산성 늪', '뼈색 종이, 마른 핏빛 강조, 황록 메뉴 글자'],
  ['crystal', '용결정의 땅', '어두운 화면', '검은 바위에 용암 주황과 결정 파랑'],
  ['snow', '바다 건너 극한지', '얼음과 온천', '얼음 파랑에 안내 상자만 온천의 노랑'],
  ['guide', '인도하는 땅', '다섯 지대', '바다색 메뉴와 금빛 강조, 지대마다 다른 풍경 색'],
  ['night', '별밤의 캠프', '어두운 화면', '남색 밤하늘에 모닥불의 호박색']
];
// 테마를 고를 때 한 번만 지나가는 지형 입자: [개수, 색, 모양, 방향]
var FALL = { forest: [14, '#7fa650', 'leaf', 1], desert: [22, '#d9a866', 'sand', 0], coral: [18, '#f4a9b8', 'egg', -1], vale: [10, '#b5a84a', 'fog', -1], crystal: [20, '#ff9a4d', 'ember', -1], snow: [24, '#ffffff', 'snow', 1], guide: [15, '', 'leaf', 1], night: [16, '#ffd98a', 'ember', -1] };
var FIVE = ['#7fa650', '#d9a866', '#f4a9b8', '#b5a84a', '#a9d4f0'];
function drift(t) {
  var f = FALL[t], o = document.getElementById('thfall'), h = ''; if (o) o.remove(); if (!f) return;
  for (var i = 0; i < f[0]; i++) h += '<i style="left:' + (i * 61.8 + 7) % 100 + '%;--dl:' + (i * 37 % 60) * 10 + 'ms;--y:' + i * 41 % 90 + 'vh;--z:' + (.6 + i * 29 % 10 / 10) + ';background:' + (f[1] || FIVE[i % 5]) + '"></i>';
  o = document.createElement('div'); o.id = 'thfall'; o.className = 'f-' + f[2] + (f[3] < 0 ? ' up' : f[3] ? '' : ' side'); o.setAttribute('aria-hidden', 'true'); o.innerHTML = h; document.body.appendChild(o);
  setTimeout(function () { o.remove(); }, 2600);
}
function valid(t) { return T.some(function (x) { return x[0] === t; }) ? t : ''; }
function paint(t) { if (t) root.dataset.theme = t; else delete root.dataset.theme; var m = document.querySelector('meta[name=theme-color]'); if (m) m.content = getComputedStyle(root).getPropertyValue('--night').trim() || '#17292d'; }
// 첫 화면이 그려지기 전에 적용한다. 스타일이 아직 없으면 메뉴 막대 색은 나중에 맞춘다
try { var r = JSON.parse(localStorage.getItem(KEY) || 'null'), t0 = r && r.v === 1 ? valid(r.theme) : ''; if (t0) root.dataset.theme = t0; } catch (e) { /* 저장값을 읽을 수 없으면 기본 테마 */ }

window.MHWTheme = function (A) {
  var btn = document.getElementById('theme'), box = document.createElement('div'), now = function () { return valid(A.mem.theme); };
  box.id = 'themes'; box.hidden = true; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', '화면 테마'); btn.parentNode.appendChild(box);
  function draw() {
    box.innerHTML = '<h2>화면 테마</h2><p>고른 테마는 이 브라우저에 저장됩니다.</p><ul>' + T.map(function (x) {
      return '<li><button type="button" data-th="' + x[0] + '" aria-pressed="' + (x[0] === now()) + '"><span class="thp" data-theme="' + (x[0] || 'base') + '" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span><span><b>' + x[1] + '</b> <em>' + x[2] + '</em><small>' + x[3] + '</small></span></button></li>'; }).join('') + '</ul>';
  }
  function open(on) { if (on === !box.hidden) return; if (on) { draw(); box.hidden = false; box.style.left = Math.max(8, Math.min(btn.getBoundingClientRect().left, document.documentElement.clientWidth - box.offsetWidth - 8)) + 'px'; } box.hidden = !on; btn.setAttribute('aria-expanded', on); if (on) box.querySelector('[aria-pressed=true]').focus(); }
  function set(t) {
    t = valid(t); if (t === (root.dataset.theme || '')) { A.mem.theme = t; return; }
    A.mem.theme = t; A.save();
    var go = function () { paint(t); box.querySelectorAll('[data-th]').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.th === t); }); };
    if (!document.startViewTransition || matchMedia('(prefers-reduced-motion:reduce)').matches) return go();
    root.classList.add('th-go'); var v = document.startViewTransition(go), end = function () { root.classList.remove('th-go'); }; v.ready.catch(function () {}); v.finished.then(end, end); drift(t);
  }
  btn.addEventListener('click', function () { open(box.hidden); });
  box.addEventListener('click', function (e) { var b = e.target.closest('[data-th]'); if (b) set(b.dataset.th); });
  document.addEventListener('click', function (e) { if (!box.hidden && !e.target.closest('#theme,#themes')) open(false); });
  document.addEventListener('keydown', function (e) {
    if (box.hidden) return;
    if (e.key === 'Escape') { e.stopPropagation(); open(false); btn.focus(); return; }
    var d = { ArrowDown: 1, ArrowUp: -1 }[e.key], a = [].slice.call(box.querySelectorAll('[data-th]')), i = a.indexOf(document.activeElement); if (d && i >= 0) { e.preventDefault(); a[(i + d + a.length) % a.length].focus(); }
  }, true);
  box.addEventListener('focusout', function (e) { if (e.relatedTarget && !e.relatedTarget.closest('#theme,#themes')) open(false); });
  paint(now());
  return { sync: function () { paint(now()); open(false); }, list: T };
};
})();
