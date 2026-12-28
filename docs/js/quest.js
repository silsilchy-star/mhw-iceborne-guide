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
  return { rewards: rewards, li: li, html: html, open: open };
}
