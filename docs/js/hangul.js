// 모든 검색창이 함께 쓰는 한글 검색
// 입력한 글자를 정규식 하나로 바꿔, 글자를 다 치기 전에도 이어질 수 있는 이름을 모두 찾는다.
//   비ㅈ → 비 + ㅈ으로 시작하는 글자,  비저 → 비저, 비적, 비전…,  벨립 → 벨립, 벨리브…,  ㅂㅈㄹ → 초성
window.KO = (function () {
  var C = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ', T = ',ㄱ,ㄲ,ㄱㅅ,ㄴ,ㄴㅈ,ㄴㅎ,ㄷ,ㄹ,ㄹㄱ,ㄹㅁ,ㄹㅂ,ㄹㅅ,ㄹㅌ,ㄹㅍ,ㄹㅎ,ㅁ,ㅂ,ㅂㅅ,ㅅ,ㅆ,ㅇ,ㅈ,ㅊ,ㅋ,ㅌ,ㅍ,ㅎ'.split(',');
  var PAIR = { 'ㄳ': 'ㄱㅅ', 'ㄵ': 'ㄴㅈ', 'ㄶ': 'ㄴㅎ', 'ㄺ': 'ㄹㄱ', 'ㄻ': 'ㄹㅁ', 'ㄼ': 'ㄹㅂ', 'ㄽ': 'ㄹㅅ', 'ㄾ': 'ㄹㅌ', 'ㄿ': 'ㄹㅍ', 'ㅀ': 'ㄹㅎ', 'ㅄ': 'ㅂㅅ' }, WIDE = { 8: 4, 13: 4, 18: 2 }; // 겹자음, 겹모음(ㅗ→ㅘㅙㅚ)
  var ch = String.fromCharCode, last = null;
  function norm(s) { return String(s || '').replace(/[ㄳㄵㄶㄺ-ㅀㅄ]/g, function (c) { return PAIR[c]; }).normalize('NFKC').toLowerCase().replace(/[\s\-‐−–\u00b7\u30fb「」【】『』"'’()!?.,:☆×]/g, ''); }
  function from(i) { var a = 0xAC00 + i * 588; return '[' + ch(a) + '-' + ch(a + 587) + ch(0x1100 + i) + ']'; } // 초성이 i인 모든 글자
  function piece(c, end) {
    var n = c.charCodeAt(0), k = n - 0xAC00; if (n >= 0x1100 && n < 0x1113) return from(n - 0x1100);
    if (!end || k < 0 || k > 11171) return c.replace(/[\\^$.*+?()[\]{}|\/]/g, '\\$&');
    var t = k % 28, open = n - t; if (!t) return '[' + c + '-' + ch(n + 28 * (WIDE[k % 588 / 28] || 1) - 1) + ']';
    var o = [c], j = T[t]; T.forEach(function (x, i) { if (x.length > 1 && x[0] === j) o.push(ch(open + i)); }); // 받침 하나는 겹받침이 되거나
    o.push((j.length > 1 ? ch(open + T.indexOf(j[0])) : ch(open)) + from(C.indexOf(j[j.length - 1]))); return '(?:' + o.join('|') + ')'; // 다음 글자의 첫소리가 된다
  }
  function build(s) { return new RegExp(s.split('').map(function (c, i) { return piece(c, i === s.length - 1); }).join('')); }
  // s 정리한 글자, re 전체 식, words 띄어 쓴 낱말별 식(모두 들어 있으면 찾음), one 한 글자 검색
  function query(t) { if (last && last.t === t) return last; var s = norm(t), w = String(t || '').split(/\s+/).map(norm).filter(Boolean); return last = { t: t, s: s, one: s.length < 2, re: s ? build(s) : null, words: w.length > 1 ? w.map(build) : null }; }
  function test(h, q) { return !q.re || q.re.test(h) || !!q.words && q.words.every(function (r) { return r.test(h); }); }
  function sift(a, text, t) { var q = query(t); return a.filter(function (x) { return test(norm(text(x)), q); }); }
  // 찾은 글자의 원래 자리 [시작, 끝]. 띄어쓰기나 기호는 건너뛰고 맞춘다
  function span(t, re) { var m = [], z = ''; for (var i = 0; i < t.length; i++) { var c = norm(t[i]); z += c; for (var j = 0; j < c.length; j++) m.push(i); } var r = re && re.exec(z); return r ? [m[r.index], m[r.index + r[0].length - 1] + 1] : null; }
  return { norm: norm, query: query, test: test, sift: sift, span: span };
})();
