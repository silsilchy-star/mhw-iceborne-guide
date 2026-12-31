// 검사의 검사: 사이트 자료의 칸마다 값 하나를 그럴듯하게 틀린 값으로 바꾸고, 자료 검사와 원자료 대조 가운데 하나라도 잡아내는지 잰다.
// node tests/mutate.mjs [칸마다 몇 번] [난수 씨앗] [--only=quests.gate,…]   결과의 「놓침」이 검사가 없는 칸이다. 자료는 고치지 않는다
import fs from 'fs'; import os from 'os'; import path from 'path'; import vm from 'vm'; import { spawn } from 'child_process'; import { fileURLToPath } from 'url';
const R = fileURLToPath(new URL('..', import.meta.url)), src = fs.readFileSync(R + 'docs/js/data.js', 'utf8'), ctx = { window: {} }; vm.runInNewContext(src, ctx); const J = JSON.stringify(ctx.window.MHW), D = JSON.parse(J);
const N = +(process.argv[2] || 1) || 1; let seed = +(process.argv[3] || 1) || 1; const only = (process.argv.find(a => a.startsWith('--only=')) || '').slice(7).split(',').filter(Boolean);
const rnd = n => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return Math.floor(seed / 0x7fffffff * n) % n; };
const lists = Object.entries(D).filter(([, v]) => Array.isArray(v) && v[0] && typeof v[0] === 'object').concat([['cat.weapons', D.cat.weapons], ['cat.armor', D.cat.armor]]);
const at = (o, p) => p.split('.').reduce((x, k) => x[k], o);
// 값 하나를 바꾼다. 같은 칸에 있는 다른 항목의 값을 쓰고, 없으면 숫자는 1을 더하고 글은 끝에 한 글자를 붙인다
function leaf(v, pool) {
  if (Array.isArray(v)) { if (!v.length) return pool.find(x => Array.isArray(x) && x.length); const i = rnd(v.length), c = v.slice(); if (rnd(4) === 0) { c.splice(i, 1); return c; } c[i] = leaf(v[i], pool.flatMap(x => Array.isArray(x) && x.length > i ? [x[i]] : [])); return c; }
  if (v && typeof v === 'object') { const k = Object.keys(v); if (!k.length) return undefined; const i = k[rnd(k.length)]; return { ...v, [i]: leaf(v[i], pool.flatMap(x => x && x[i] !== undefined ? [x[i]] : [])) }; }
  if (typeof v === 'number') return v + 1;
  const o = [...new Set(pool.filter(x => typeof x === typeof v && x !== v))]; if (o.length) return o[rnd(o.length)]; return typeof v === 'string' ? v + '가' : v === null ? undefined : !v;
}
const jobs = []; for (const [name, L] of lists) { const f = [...new Set(L.flatMap(x => Object.keys(x)))].filter(k => k !== 'id'); for (const k of f) { if (only.length && !only.includes(name + '.' + k)) continue;
  const has = L.map((x, i) => i).filter(i => L[i][k] !== undefined && L[i][k] !== null && L[i][k] !== '' && !(Array.isArray(L[i][k]) && !L[i][k].length)); for (let n = 0; n < N && has.length; n++) { const i = has[rnd(has.length)], v = leaf(L[i][k], has.map(z => L[z][k])); if (v === undefined || JSON.stringify(v) === JSON.stringify(L[i][k])) continue; jobs.push({ name, k, i, v }); } } }
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mut-')), run = (c, a, env) => new Promise(y => { let o = ''; const p = spawn(c, a, { cwd: R, env: { ...process.env, ...env } }); p.stdout.on('data', d => o += d); p.on('close', s => y([s, o])); });
// 원본이 이미 걸려 있으면 무엇을 넣어도 「잡음」이 되므로 먼저 확인한다
{ const f = `${tmp}/0.js`; fs.writeFileSync(f, 'window.MHW=' + J + ';'); const [a, b] = await Promise.all([run('python3', ['tools/audit_source.py', f]), run('node', ['tests/validate.mjs'], { MHW_DATA: f })]); if (a[0] || b[0]) { console.log('FAIL 원본이 검사를 통과하지 못해 잴 수 없음\n' + (a[1] + b[1]).split('\n').filter(l => /^FAIL/.test(l)).join('\n')); process.exit(1); } }
let next = 0; const miss = {}, tot = {}, t0 = Date.now();
await Promise.all([0, 1, 2, 3].map(async w => { const f = `${tmp}/${w}.js`; while (next < jobs.length) { const j = jobs[next++], X = JSON.parse(J), o = at(X, j.name)[j.i], old = o[j.k]; o[j.k] = j.v; fs.writeFileSync(f, 'window.MHW=' + JSON.stringify(X) + ';');
  const key = j.name + '.' + j.k; tot[key] = (tot[key] || 0) + 1; const a = await run('python3', ['tools/audit_source.py', f]); if (a[0]) continue; const b = await run('node', ['tests/validate.mjs'], { MHW_DATA: f }); if (b[0]) continue;
  (miss[key] ||= []).push(`${o.ko || o.id || j.i}: ${JSON.stringify(old).slice(0, 70)} → ${JSON.stringify(j.v)?.slice(0, 70)}`); } }));
fs.rmSync(tmp, { recursive: true }); const m = Object.values(miss).flat().length; for (const k of Object.keys(miss).sort()) console.log(`놓침 ${k} ${miss[k].length}/${tot[k]} :: ${miss[k][0]}`);
console.log(`${jobs.length - m}/${jobs.length} 잡아냄, 칸 ${Object.keys(tot).length}종 가운데 놓친 칸 ${Object.keys(miss).length}종, ${Math.round((Date.now() - t0) / 1000)}초`);
