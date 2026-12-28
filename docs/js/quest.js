// 임무의 보수표와 보급 상자. 보수표는 확정 칸과, 합계가 100%인 확률 칸으로 나뉜다
function makeQuest(o) {
  var D = o.D, X = o.X, E = o.E, RW = null, RM = matchMedia('(prefers-reduced-motion:reduce)');
  // 같은 소재의 칸을 하나로 모은다: [소재, [[개수, 확률]]]
  function rewards(id) {
    if (!RW) { RW = {}; D.items.forEach(function (i) { i.src.forEach(function (s) { if (s[0] !== 'q') return; var m = RW[s[1]] = RW[s[1]] || {}; (m[i.id] = m[i.id] || [i.id, []])[1].push([s[2], s[3]]); }); }); Object.keys(RW).forEach(function (q) { RW[q] = Object.keys(RW[q]).map(function (k) { var r = RW[q][k]; r[1].sort(function (a, b) { return b[1] - a[1]; }); return r; }).sort(function (a, b) { return b[1][0][1] - a[1][0][1] || (X[b[0]].rar || 0) - (X[a[0]].rar || 0); }); }); }
    return RW[id] || [];
  }
  function odds(r) { return r[1].map(function (c, i) { return (i ? '<small>추가</small> ' : '') + (c[0] > 1 ? '×' + c[0] + ' ' : '') + '<b class="' + (c[1] === 100 ? 'sure' : '') + '">' + (c[1] === 100 ? '확정' : c[1] == null ? '확률 미확인' : c[1] + '%') + '</b>'; }).join(' '); }
  function li(r) { return '<li>' + o.li(r[0]) + '<span>' + odds(r) + '</span></li>'; }
  var LID = '<svg viewBox="0 0 64 48" aria-hidden="true"><path class="in" d="M10 20h44v8H10z"/><path class="bx" d="M6 22h52v22H6z"/><path class="ln" d="M6 31h52M18 22v22M46 22v22"/><g class="lid"><path class="bx" d="M4 12h56v11H4z"/><path class="ln" d="M18 12v11M46 12v11"/><path class="lk" d="M28 18h8v9h-8z"/></g></svg>';
  function html(q) {
    var R = rewards(q.id), B = q.bx == null ? null : D.box[q.bx], h = '';
    if (R.length) h += '<h3>퀘스트 보수</h3><ul class="qrw">' + R.map(function (r) { var s = r[1].reduce(function (a, c) { return a + (c[1] === 100 ? 0 : c[1] || 0); }, 0); return li(r).replace('<li>', '<li style="--p:' + (r[1][0][1] === 100 ? 100 : s) + '%"' + (r[1][0][1] === 100 ? ' class="sure"' : '') + '>'); }).join('') + '</ul>' + (B ? '<p class="s sub">확률 칸은 합계가 100%입니다.</p>' : '');
    if (B) h += '<h3>보급물자</h3>' + (B.length ? '<div class="sbox"><button type="button" data-a="sbox" aria-expanded="false">' + LID + '<span><b>보급 상자 열기</b><small>' + B.length + '종</small></span></button><ul hidden>' + B.map(function (s) { return '<li>' + o.li(s[0]) + '<span><b>×' + s[1] + '</b>' + (s[2] > 1 ? ' <small>' + s[2] + '칸</small>' : '') + '</span></li>'; }).join('') + '</ul></div>' : '<p class="s">지급되는 물자가 없습니다.</p>');
    return h;
  }
  function open(t) {
    var u = t.nextElementSibling, on = u.hidden; u.hidden = !on; t.setAttribute('aria-expanded', on); t.querySelector('b').textContent = on ? '보급 상자 닫기' : '보급 상자 열기';
    if (!on || RM.matches || !u.animate) return; var y = t.getBoundingClientRect().bottom - 30, x = t.getBoundingClientRect().left + 40;
    [].forEach.call(u.children, function (e, i) { var r = e.getBoundingClientRect(); e.animate([{ opacity: 0, transform: 'translate(' + (x - r.left - 30) + 'px,' + (y - r.top) + 'px) scale(.3)' }, { opacity: 1, transform: 'translate(0,-8px) scale(1.03)', offset: .75 }, { opacity: 1, transform: 'none' }], { duration: 420, delay: 140 + i * 60, fill: 'backwards', easing: 'cubic-bezier(.2,.8,.3,1)' }); });
  }
  // 몇 번이면 나올까: 한 번에 p%일 때 n번 안에 한 번 이상 나올 확률은 1-(1-p)^n
  var SR = [], si = 0, tn = 10;
  function need(p, c) { return Math.ceil(Math.log(1 - c) / Math.log(1 - p / 100) - 1e-9); }
  function out() {
    var p = SR[si][1], v = (1 - Math.pow(1 - p / 100, tn)) * 100;
    return '<p class="trv" role="status"><b>' + (v > 99.9 && v < 100 ? '99.9' : v.toFixed(1)) + '%</b> <span>' + tn + '번 안에 한 번 이상 나올 확률</span></p><div class="trb" aria-hidden="true"><i style="transform:scaleX(' + (v / 100).toFixed(4) + ')"></i></div><p class="s">절반 확률 <b>' + need(p, .5) + '번</b>, 90% 확률 <b>' + need(p, .9) + '번</b></p>';
  }
  function tries(x) {
    var seen = {}; SR = x.src.filter(function (s) { return (s[0] === 'm' && s[5] < 100 || s[0] === 'q' && s[3] > 0 && s[3] < 100) && !/최고/.test(s[3]); }).map(function (s) { return s[0] === 'm' ? [o.nm(s[1]) + ' ' + o.RK[s[2]] + ' / ' + s[3], s[5]] : ['「' + o.nm(s[1]) + '」 보수', s[3]]; }).sort(function (a, b) { return b[1] - a[1]; }).filter(function (r) { return seen[r[0]] ? 0 : seen[r[0]] = 1; }).slice(0, 20);
    if (!SR.length) return ''; si = 0; tn = 10;
    return '<h3>몇 번이면 나올까</h3><div class="tri"><label>입수처<select data-tri="s">' + SR.map(function (r, i) { return '<option value="' + i + '">' + E(r[0]) + ' ' + r[1] + '%</option>'; }).join('') + '</select></label><label>뽑는 횟수<input type="range" data-tri="n" min="1" max="100" value="10"></label><div class="tro">' + out() + '</div><p class="s sub">보수 한 칸, 갈무리 한 번을 1회로 셉니다.</p></div>';
  }
  document.addEventListener('input', function (e) {
    var k = e.target.dataset && e.target.dataset.tri; if (!k) return; if (k === 's') si = +e.target.value; else tn = +e.target.value;
    var b = e.target.closest('.tri').querySelector('.tro'), i = b.querySelector('i'), f = getComputedStyle(i).transform; b.innerHTML = out(); i = b.querySelector('i'); if (!RM.matches && i.animate) i.animate([{ transform: f }, { transform: i.style.transform }], { duration: 260, easing: 'ease-out' });
  });
  return { tries: tries, rewards: rewards, li: li, html: html, open: open };
}
