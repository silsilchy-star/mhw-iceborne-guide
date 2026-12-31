// 모든 검사를 나눠서 동시에 돌리고 한 번에 요약한다. 사용: node tests/all.mjs [--quick]
// --quick: 자료 검사와 화면 검사만. 붙이지 않으면 전체 화면 열기, 무작위 조작, 화면 밀림까지 확인한다
import { spawn } from 'node:child_process'; import os from 'node:os';
const quick = process.argv.includes('--quick'), J = [['자료 검사', 'node', ['tests/validate.mjs']], ['원자료 대조', 'python3', ['tools/audit_source.py']], ['대조 도구 자체 검사', 'python3', ['tests/audit-self.py']], ['다시 만든 자료와 비교', 'python3', ['tests/rebuild.py']], ['화면 파일 버전', 'python3', ['tools/versions.py', '--check']], ['테마 색 최신', 'python3', ['tools/build_themes.py', '--check']]];
for (const p of [6, 1]) J.push(['화면 검사 ' + p, 'node', ['tests/browser.cjs'], { PART: p }]); J.push(['qa', 'node', ['tests/qa.cjs']]); // 오래 걸리는 것부터
if (!quick) { for (const w of [390, 1280]) J.push(['화면 밀림 ' + w, 'node', ['tests/shift.cjs', w]]); for (const k of [0, 1, 2]) J.push(['전체 화면 열기 ' + (k + 1) + '/3', 'node', ['tests/crawl.cjs', k, 3]]); J.push(['무작위 조작', 'node', ['tests/monkey.cjs', Date.now() % 1000]]); }
for (const p of [2, 3, 5, 4]) J.push(['화면 검사 ' + p, 'node', ['tests/browser.cjs'], { PART: p }]);
for (const f of ['bot', 'hunt-road', 'next-goal', 'timeline', 'theme', 'readable']) J.push([f, 'node', [`tests/${f}.cjs`]]);
const run = ([n, c, a, e]) => new Promise(k => { const t = Date.now(); let o = ''; const p = spawn(c, a.map(String), { env: { ...process.env, ...e } }); p.stdout.on('data', d => o += d); p.stderr.on('data', d => o += d);
  p.on('close', x => { const L = o.trim().split('\n'); console.log((x ? 'FAIL ' : 'ok   ') + n + ' (' + Math.round((Date.now() - t) / 1000) + '초) ' + L[L.length - 1].slice(0, 120)); if (x) console.log(L.filter(l => !/^ok/.test(l)).slice(0, 25).map(l => '     ' + l.slice(0, 300)).join('\n')); k(x); }); });
const M = Math.max(1, Math.min(4, os.cpus().length)), bad = []; let i = 0; // 브라우저를 한꺼번에 많이 띄우지 않는다
await Promise.all(Array.from({ length: M }, async () => { while (i < J.length) { const j = J[i++]; if (await run(j)) bad.push(j[0]); } }));
console.log(bad.length ? `\n실패 ${bad.length}건: ${bad.join(', ')}` : `\n모두 통과 ${J.length}건`); process.exit(bad.length ? 1 : 0);
