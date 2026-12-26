// 모든 검색창이 함께 쓰는 한글 검색
// 1) 글자 그대로 찾고 2) 없으면 입력 중인 글자(비저, 비적료)로 찾는다. 자음만 넣으면 초성(ㅂㅈㄹ)으로 찾는다.
window.KO = (function () {
  var C = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'.split(''), V = 'ㅏ,ㅐ,ㅑ,ㅒ,ㅓ,ㅔ,ㅕ,ㅖ,ㅗ,ㅗㅏ,ㅗㅐ,ㅗㅣ,ㅛ,ㅜ,ㅜㅓ,ㅜㅔ,ㅜㅣ,ㅠ,ㅡ,ㅡㅣ,ㅣ'.split(','), T = ',ㄱ,ㄲ,ㄱㅅ,ㄴ,ㄴㅈ,ㄴㅎ,ㄷ,ㄹ,ㄹㄱ,ㄹㅁ,ㄹㅂ,ㄹㅅ,ㄹㅌ,ㄹㅍ,ㄹㅎ,ㅁ,ㅂ,ㅂㅅ,ㅅ,ㅆ,ㅇ,ㅈ,ㅊ,ㅋ,ㅌ,ㅍ,ㅎ'.split(','), memo = {};
  function norm(s) { return String(s || '').normalize('NFKC').toLowerCase().replace(/[\s\-‐−–\u00b7\u30fb「」【】『』"'’()!?.,:☆×]/g, ''); }
  // 글자를 자모로 푼다. at에는 글자가 시작하는 자리를 남겨 글자 중간부터 맞는 것을 막는다
  function split(s) { if (memo[s]) return memo[s]; var j = '', c = '', at = {}; for (var i = 0; i < s.length; i++) { var n = s.charCodeAt(i), k = n - 0xAC00; at[j.length] = 1;
    if (k >= 0 && k < 11172) { var a = C[Math.floor(k / 588)]; c += a; j += a + V[Math.floor(k % 588 / 28)] + T[k % 28]; }
    else if (n >= 0x1100 && n < 0x1113) { c += C[n - 0x1100]; j += C[n - 0x1100]; } else if (n >= 0x1161 && n < 0x1176) { c += '?'; j += V[n - 0x1161]; } else if (n >= 0x11A8 && n < 0x11C3) { c += '?'; j += T[n - 0x11A7]; } else { c += s[i]; j += s[i]; } }
    return memo[s] = { j: j, c: c, at: at }; }
  function cho(q) { return /^[\u1100-\u1112]+$/.test(q); }
  // lv 0 그대로, 1 입력 중인 글자(맨 앞에서 맞으면 2를 돌려준다). h와 q는 norm을 거친 값
  function test(h, q, lv) { if (!q) return true; if (cho(q)) return split(h).c.indexOf(split(q).c) >= 0; if (!lv) return h.indexOf(q) >= 0; if (!/[\u1100-\u11ff\uac00-\ud7a3]$/.test(q)) return false; var x = split(h), n = split(q).j, i = -1; while ((i = x.j.indexOf(n, i + 1)) >= 0) if (x.at[i]) return i ? 1 : 2; return 0; }
  // 목록에서 그대로 맞는 것이 있으면 그것만, 없을 때만 입력 중인 글자로 찾는다
  function sift(a, text, t) { var q = norm(t); if (!q) return a.slice(); var h = a.map(function (x) { return norm(text(x)); }), by = function (lv) { return a.filter(function (x, i) { return test(h[i], q, lv); }); }, r = by(0); return r.length ? r : by(1); }
  return { norm: norm, test: test, cho: cho, sift: sift, first: function (h, q) { return split(h).c.indexOf(split(q).c); } };
})();
