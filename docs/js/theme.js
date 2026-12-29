// 화면 테마. 색은 css/themes.css(tools/build_themes.py)에 있고 여기서는 고르고 기억하는 일만 한다.
(function () {
'use strict';
var KEY = 'mhw-iceborne-guide.v1', root = document.documentElement;
var T = [
  ['', '조사단 수첩', '기본', '청록 메뉴와 흰 종이'],
  ['forest', '고대수의 그늘', '유사색', '초록과 연두를 낮은 채도로. 오래 읽을 때'],
  ['snow', '설원의 새벽', '단색', '파랑 한 가지를 밝기로만 구분. 차분하게 볼 때'],
  ['desert', '황야의 노을', '분할 보색', '모래색 바탕에 청록 강조. 따뜻한 화면이 편할 때'],
  ['coral', '육산호의 봄', '3색', '자주, 연두, 파랑을 고르게. 구분이 또렷하게'],
  ['night', '별밤의 캠프', '보색, 어두운 화면', '남색 바탕에 호박색 강조. 어두운 방에서 볼 때']
];
function valid(t) { return T.some(function (x) { return x[0] === t; }) ? t : ''; }
function paint(t) { if (t) root.dataset.theme = t; else delete root.dataset.theme; var m = document.querySelector('meta[name=theme-color]'); if (m) m.content = getComputedStyle(root).getPropertyValue('--night').trim() || '#17292d'; }
// 첫 화면이 그려지기 전에 적용한다. 스타일이 아직 없으면 메뉴 막대 색은 나중에 맞춘다
try { var r = JSON.parse(localStorage.getItem(KEY) || 'null'), t0 = r && r.v === 1 ? valid(r.theme) : ''; if (t0) root.dataset.theme = t0; } catch (e) { /* 저장값을 읽을 수 없으면 기본 테마 */ }

window.MHWTheme = function (A) {
  var btn = document.getElementById('theme'), box = document.createElement('div'), now = function () { return valid(A.mem.theme); };
  box.id = 'themes'; box.hidden = true; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', '화면 테마'); btn.parentNode.appendChild(box);
  function draw() {
    box.innerHTML = '<h2>화면 테마</h2><p>고른 테마는 이 브라우저에 저장됩니다.</p><ul>' + T.map(function (x) {
      return '<li><button type="button" data-th="' + x[0] + '" aria-pressed="' + (x[0] === now()) + '"><span class="thp" data-theme="' + (x[0] || 'base') + '" aria-hidden="true"><i></i><i></i><i></i><i></i></span><span><b>' + x[1] + '</b> <em>' + x[2] + '</em><small>' + x[3] + '</small></span></button></li>'; }).join('') + '</ul>';
  }
  function open(on) { if (on === !box.hidden) return; if (on) { draw(); box.style.left = Math.max(8, Math.min(btn.getBoundingClientRect().left, innerWidth - 398)) + 'px'; } box.hidden = !on; btn.setAttribute('aria-expanded', on); if (on) box.querySelector('[aria-pressed=true]').focus(); }
  function set(t) {
    t = valid(t); if (t === (root.dataset.theme || '')) { A.mem.theme = t; return; }
    A.mem.theme = t; A.save();
    var go = function () { paint(t); box.querySelectorAll('[data-th]').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.th === t); }); };
    if (!document.startViewTransition || matchMedia('(prefers-reduced-motion:reduce)').matches) return go();
    root.classList.add('th-go'); var v = document.startViewTransition(go), end = function () { root.classList.remove('th-go'); }; v.ready.catch(function () {}); v.finished.then(end, end);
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
