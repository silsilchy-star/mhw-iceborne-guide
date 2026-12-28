// 수렵 순위: CAPCOM이 2020년에 발표한 주간 순위를 선으로 잇는다. 몬스터를 누르면 그 몬스터의 흐름만 남는다
function makePopular(o) {
  var R = o.D.pop, X = o.X, E = o.E, nm = o.nm, IC = o.IC, RM = matchMedia('(prefers-reduced-motion:reduce)'), k = 'top', pick = '', H = 104;
  function lines() {
    var W = R[k], n = W.length, s = '', at = {}; W.forEach(function (w, i) { w.m.forEach(function (m, r) { (at[m] = at[m] || []).push([(i + .5) / n * 100, r * H + H / 2]); }); });
    Object.keys(at).forEach(function (m) { if (at[m].length < 2) return; s += '<path data-m="' + m + '"' + (pick ? pick === m ? ' class="on"' : ' class="off"' : '') + ' pathLength="1" vector-effect="non-scaling-stroke" d="' + at[m].map(function (p, i) { if (!i) return 'M' + p[0].toFixed(2) + ' ' + p[1]; var q = at[m][i - 1], c = ((q[0] + p[0]) / 2).toFixed(2); return 'C' + c + ' ' + q[1] + ' ' + c + ' ' + p[1] + ' ' + p[0].toFixed(2) + ' ' + p[1]; }).join('') + '"/>'; });
    return '<svg viewBox="0 0 100 ' + H * 5 + '" preserveAspectRatio="none" aria-hidden="true">' + s + '</svg>';
  }
  function hist(id) { var a = []; ['top', 'low'].forEach(function (t) { R[t].forEach(function (w) { var i = w.m.indexOf(id); if (i >= 0) a.push([t, w.d, i + 1]); }); }); return a; }
  function said(id) { var a = hist(id), T = { top: '많은 순위', low: '적은 순위' }; return ['top', 'low'].map(function (t) { var b = a.filter(function (x) { return x[0] === t; }); return b.length || R.all[t] === id ? '<b>' + T[t] + '</b> ' + (R.all[t] === id ? ['전체 기간 1위'] : []).concat(b.map(function (x) { return x[1] + ' ' + x[2] + '위'; })).join(', ') : ''; }).filter(Boolean).join(' / '); }
  function body() {
    var W = R[k];
    return '<div class="pop" style="--c:' + W.length + '"><div class="poph">' + W.map(function (w) { return '<b>' + w.d + (w.ps4 ? '<small>PS4판</small>' : '') + '</b>'; }).join('') + '</div><div class="popb">' + lines() + W.map(function (w) { return '<ol aria-label="' + w.d + ' 수렵 수가 ' + (k === 'top' ? '많은' : '적은') + ' 몬스터">' + w.m.map(function (m, i) { return '<li><button type="button" data-a="pop" data-m="' + m + '" aria-pressed="' + (pick === m) + '"' + (pick && pick !== m ? ' class="off"' : '') + '><i>' + (i + 1) + '</i>' + IC.m(X[m]) + '<span>' + E(nm(m)) + '</span></button></li>'; }).join('') + '</ol>'; }).join('') + '</div></div>' +
      '<p class="popt" role="status">' + (pick ? o.li(pick) + ' ' + said(pick) : '몬스터를 누르면 순위 변화를 따라갑니다.') + '</p>';
  }
  function html() {
    var big = function (t, h) { return '<button type="button" class="popa" data-s="' + R.all[t] + '">' + IC.m(X[R.all[t]]) + '<span><small>' + h + '</small><b>' + E(nm(R.all[t])) + '</b></span></button>'; };
    return '<section class="card stack" id="pop"><h2>수렵 순위</h2><p><b>CAPCOM이 2020년에 발표한 순위입니다.</b> 지금의 인기가 아닙니다.</p><div class="popas">' + big('top', '전체 기간 최다 수렵') + big('low', '전체 기간 최소 수렵') + '</div><div class="chips" role="group" aria-label="순위 종류"><button type="button" data-a="popk" data-v="top" aria-pressed="' + (k === 'top') + '">많이 수렵한 몬스터</button><button type="button" data-a="popk" data-v="low" aria-pressed="' + (k === 'low') + '">적게 수렵한 몬스터</button></div><div id="popr">' + body() + '</div>' +
      '<ul class="ul s"><li><b>인도하는 땅</b>에서 수렵한 수는 빠져 있습니다.</li><li>한 주 동안의 집계라 <b>그 주의 이벤트에 영향</b>을 받았을 수 있습니다.</li><li>수렵 수 자체와 <b>이벤트 퀘스트 수주 수</b>는 발표된 자료를 찾지 못했습니다. (미확인)</li><li>발표문 원문은 열지 못해 검색 결과로 확인했습니다.</li></ul><p class="s sub">출처: ' + Object.keys(R.src).map(function (s) { return '<a href="' + R.src[s][1] + '" rel="noopener">' + E(R.src[s][0]) + '</a>'; }).join(', ') + '</p></section>';
  }
  function draw(m) {
    var b = document.getElementById('popr'); if (!b) return; b.innerHTML = body(); if (RM.matches || !b.animate) return;
    if (!m) b.querySelectorAll('.popb li').forEach(function (e, i) { e.animate([{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { duration: 260, delay: i % 5 * 40 + Math.floor(i / 5) * 70, fill: 'backwards', easing: 'cubic-bezier(.2,.8,.3,1)' }); });
    b.querySelectorAll(m ? '.popb>svg path.on' : '.popb>svg path').forEach(function (e) { e.animate([{ strokeDasharray: '1 1', strokeDashoffset: 1 }, { strokeDasharray: '1 1', strokeDashoffset: 0 }], { duration: m ? 480 : 620, delay: m ? 0 : 160, fill: 'backwards', easing: 'ease-out' }); });
  }
  function kind(t) { k = t.dataset.v; pick = ''; t.parentNode.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', b === t); }); draw(); }
  function tap(t) { var m = t.dataset.m, L = [].slice.call(document.querySelectorAll('#popr [data-a=pop]')), i = L.indexOf(t); pick = pick === m ? '' : m; draw(pick || ' '); var n = document.querySelectorAll('#popr [data-a=pop]')[i]; if (n) n.focus({ preventScroll: true }); }
  return { html: html, kind: kind, tap: tap, sec: function (m) { var t = said(m.id); return t ? '<p class="s"><b>공식 수렵 순위 (2020년)</b>: ' + t + '</p>' : ''; } };
}
