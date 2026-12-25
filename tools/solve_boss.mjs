// 강적별 세팅: 구간마다 핵심 몬스터를 정하고, 그 몬스터가 요구하는 무기 속성과 스킬을 갖춘 구성을 만든다. build/boss.json
import fs from 'fs'; import { Worker, isMainThread, parentPort, workerData } from 'worker_threads'; import './skillcalc.js'; import './engine.js';
const R = new URL('..', import.meta.url).pathname, rd = f => JSON.parse(fs.readFileSync(R + f)), D = rd('build/base.json'), E = MHWEngine(D), { solve, FL, def, EL } = E;
const B = rd('source/boss.json'), V = rd('build/variants.json'), L = rd('build/loadouts.json'), X = {}; for (const k of ['weapons', 'armor', 'charms', 'decos']) for (const x of D[k]) X[x.id] = x;
const SEG = { U1: 'W02 W03 W04 W05', U2: 'W06 W07 W08 I01', U3: 'I02 I03', U4: 'I04 I05', U5: 'I06 I07', U6: 'I08 I07', U7: 'I08 I07' };
const pick = (k, f, n) => { const x = D[k].find(f); if (!x) throw new Error('이름을 찾지 못함: ' + n); return x; }, bare = d => (d.ko || '').replace(/【.*/, '');
const lv = (w, arm, c, de) => { const s = E.skillsOf(w, arm, c, de); return n => s[E.sid[n]] || 0; };
export function pairOfBand(b, m) { const s = SEG[b].split(' '); return V.filter(r => r.type === 'ls' && r.m === m && s.includes(r.seg)).sort((x, y) => x.T - y.T)[0]; }
function when(b, m, p) { return b === 'U7' ? [900, 9999] : b === 'U6' ? [m === 'm144' ? 170 : 180, 1100] : [p.T, p.R]; } // 흑룡 준비의 무기와 방어구는 알바트리온 이후까지 포함
function run(type) { const out = [];
  for (const b in B.bands) for (const m of B.bands[b]) { const p = pairOfBand(b, m); if (!p) throw new Error('상대가 계산 목록에 없다: ' + b + m); const [T, RK] = when(b, m, p), I = B.info[m], t0 = E.targetOf(m), tg = m === 'm48' && T < 150 ? { ...t0, el: [0, 0, 0, 0, 0] } : t0, id = `${type}-${b}-${m}`;
    const row = (v, w, a, c, d, o = {}) => out.push({ id: id + '-' + (out.filter(x => x.id.startsWith(id + '-')).length + 1), band: b, m, seg: p.seg, q: p.q, T, R: v === 'src' ? Math.max(RK, ...[w, ...a, c].map(i => X[i].rk?.[0] || 0)) : RK, w: type, v, weapon: w, armor: a, charm: c, decos: d, ...o });
    for (const s of B.sets.filter(s => s.w === type && s.m === m && s.bands.includes(b))) { const w = pick('weapons', x => x.type === type && x.ko === s.weapon, s.weapon), a = s.armor.map(n => pick('armor', x => x.ko === n, n)), c = pick('charms', x => x.ko === s.charm, s.charm), g = [w, ...a], de = [];
      s.decos.forEach((l, i) => l.forEach((n, j) => { if (!n) return; const d = pick('decos', x => bare(x) === n, n); if (!(g[i].slots[j] >= d.slot)) throw new Error('슬롯이 맞지 않음: ' + id + ' ' + (g[i].ko) + ' ' + j + ' ' + n); de.push([g[i].id, j, d.id]); }));
      row('src', w.id, a.map(x => x.id), c.id, de, { name: s.name, t: s.t, src: s.src, tool: s.tool, ev: [w, ...a, c].filter(x => x.ord == null).map(x => x.id) }); }
    if (!I) { const r = V.find(r => r.m === m && r.seg === p.seg && r.type === type), l = r.main && L.find(l => l.stage === p.seg && l.type === type && l.v === 'basic'), z = l ? null : r.rows.find(x => x.v.includes('basic')), g = l ? 0 : [z.w, ...z.a];
      l ? row('calc', l.w, l.arm, l.charm, l.decos) : row('calc', z.w, z.a, z.c, z.d.map(d => [g[d[0]], d[1], d[2]])); continue; }
    const ice = w => !def(w) && !w.hidden && w.el.some(e => I.el?.includes(e[0])), blast = w => !def(w) && !w.hidden && w.el.some(e => e[0] === 'blast');
    const wfs = I.el ? [ice] : m === 'm48' && T >= 150 ? [blast] : { ls: [FL.raw], db: [FL.raw], sa: [FL.power, FL.raw], cb: [FL.impact, FL.raw] }[type]; let best = null;
    for (const wf of wfs) for (let k = 1; k <= 32; k *= 2) { const boost = {}; for (const [n, z] of I.need) boost[n] = 5 * k; for (const n of I.rec || []) boost[n] = 1.2; const r = solve({ type, T, R: RK, mode: 'atk', tg, wf, light: true, reuse: 0, boost }); if (!r) break;
      const w = X[r.w], a = r.arm.map(x => X[x]), c = X[r.c], de = r.put.map(d => X[d[2]]), s = lv(w, a, c, de), miss = I.need.reduce((t, [n, z]) => t + Math.max(0, z - s(n)), 0), pw = E.estimate(w, a, c, de, tg, T >= 100);
      if (!best || miss < best.miss || miss === best.miss && pw > best.pw) best = { ...r, miss, pw }; if (!miss) break; }
    if (best.miss) console.log('요구 스킬이 모자람', id, best.miss); row('calc', best.w, best.arm, best.c, best.put); }
  // 요구 스킬이 빠진 이용자 공략보다 요구를 모두 갖춘 구성을 먼저 보여 준다
  const lack = r => { const I = B.info[r.m]; if (!I) return 0; const s = lv(X[r.weapon], r.armor.map(x => X[x]), X[r.charm], r.decos.map(d => X[d[2]])); return I.need.some(([n, z]) => s(n) < z) ? 1 : 0; };
  const o = out.map((r, i) => [r, i]).sort((x, y) => x[0].band === y[0].band && x[0].m === y[0].m ? lack(x[0]) - lack(y[0]) || x[1] - y[1] : x[1] - y[1]).map(x => x[0]);
  return o; }
if (isMainThread) { const t0 = Date.now(), res = await Promise.all(['ls', 'db', 'sa', 'cb'].map(t => new Promise((ok, no) => { const w = new Worker(new URL(import.meta.url), { workerData: t }); w.on('message', ok); w.on('error', no); }))); fs.writeFileSync(R + 'build/boss.json', JSON.stringify(res.flat())); console.log('강적 세팅', res.flat().length, Math.round((Date.now() - t0) / 1000) + 's');
  for (const r of res.flat()) { const w = X[r.weapon], a = r.armor.map(x => X[x]), s = lv(w, a, X[r.charm], r.decos.map(d => X[d[2]])), I = B.info[r.m]; if (I) console.log(r.id, r.v, r.name || '', w.ko, w.el.join(), '|', a.map(x => x.ko).join(' '), '|', X[r.charm]?.ko, '|', [...I.need.map(n => n[0]), ...(I.rec || [])].map(n => n + s(n)).join(' ')); }
} else parentPort.postMessage(run(workerData));
