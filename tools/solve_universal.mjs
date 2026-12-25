// 범용 세팅: 한 번 만들어 여러 구간에서 쓴다. 쓰는 구간의 대형 몬스터 전체 평균 육질을 상대로 계산한다. build/universal.json
import fs from 'fs'; import { Worker, isMainThread, parentPort, workerData } from 'worker_threads'; import './skillcalc.js'; import './engine.js';
const R = new URL('..', import.meta.url).pathname, D = JSON.parse(fs.readFileSync(R + 'build/base.json')), E = MHWEngine(D), { solve, FL, def } = E;
const V = JSON.parse(fs.readFileSync(R + 'build/variants.json')), QR = Object.fromEntries(D.quests.map(q => [q.id, q.rk?.[0] ?? 9999]));
// [번호, 만드는 시점의 구간, 쓰는 구간]. 만드는 구간의 첫 사냥 전에 해금된 장비만 쓴다
export const BANDS = [['U1', 'W02', ['W02', 'W03', 'W04', 'W05']], ['U2', 'W06', ['W06', 'W07', 'W08', 'I01']], ['U3', 'I02', ['I02', 'I03']], ['U4', 'I04', ['I04', 'I05']], ['U5', 'I06', ['I06', 'I07']], ['U6', 'I08', ['I08']], ['U7', 'END', ['I08']]];
// 국내 이용자 글이 권하는 구성(source/community.json의 uni). fix는 정확한 부위, sets는 [세트 이름, 부위 수]. 나머지 부위는 계산으로 채운다
const COMM = JSON.parse(fs.readFileSync(R + 'source/community.json')).uni; const PO = ['head', 'chest', 'arms', 'waist', 'legs'];
function splits(sets) { const o = []; for (let k = 0; k < 243; k++) { const v = [0, 1, 2, 3, 4].map(i => Math.floor(k / 3 ** i) % 3); if (sets.every((s, j) => v.filter(x => x === j + 1).length === s[1]) && v.every(x => x <= sets.length)) o.push(v); } return o; }
const mean = a => a.reduce((t, x) => t + x, 0) / a.length;
function run(type) { const out = [], last = {};
  for (const [id, mk, segs] of BANDS) {
    const all = V.filter(r => r.type === type), first = all.filter(r => r.seg === (mk === 'END' ? 'I08' : mk)), fin = mk === 'END';
    const T0 = Math.min(...first.map(r => r.T)), T = fin ? 900 : T0, RK = fin ? 9999 : Math.min(...first.filter(r => r.T === T0).map(r => QR[r.q]));
    const foes = {}; for (const r of all) if (segs.includes(r.seg) && r.T >= T0) (foes[r.m] ??= []).push(r);
    const ms = Object.keys(foes), tgs = ms.map(m => E.targetOf(m)), tg = { cut: mean(tgs.map(t => t.cut)), el: [0, 1, 2, 3, 4].map(i => mean(tgs.map(t => t.el[i]))) }, mr = T >= 100;
    const defer = v => v === 'comm' && (COMM.find(x => x.band === id) || {}).weapon === 'defender'; const pref = { ls: [FL.raw], db: [FL.raw], sa: [FL.power, FL.anysa], cb: [FL.impact, FL.raw] }[type];
    const make = (v, mode, wfs, opt = {}) => { const at = opt.at || {}, T2 = at.T || T, mk2 = at.make || mk, segs2 = segs.slice(Math.max(0, segs.indexOf(mk2))); let r = opt.solved || null; if (!r) for (const wf of wfs) { r = solve({ type, T, R: RK, mode, tg, wf, prev: last[v], reuse: 0, ...opt }); if (r) break; } if (!r) return;
      const w = D.weapons.find(x => x.id === r.w), arm = r.arm.map(a => D.armor.find(x => x.id === a)), c = D.charms.find(x => x.id === r.c), de = r.put.map(d => D.decos.find(x => x.id === d[2]));
      // 방어구, 호석, 장식품은 그대로 두고 무기만 그 구간에서 만들 수 있는 것으로 바꾼다
      const ad = r.put.filter(d => d[0] !== r.w).map(d => D.decos.find(x => x.id === d[2]));
      const path = segs2.map(sg => { if (sg === mk2 || fin) return [sg, r.w]; const rs = all.filter(x => x.seg === sg), t = Math.min(...rs.map(x => x.T)), k = Math.min(...rs.map(x => x.R));
        const wf = (defer(v) ? [def] : pref).find(p => D.weapons.some(x => x.type === type && x.ord != null && x.ord < t && p(x)));
        const c2 = D.weapons.filter(x => x.type === type && x.ord != null && x.ord < t && (!x.rk || x.rk[0] <= k) && wf(x)).map(x => [x, E.estimate(x, arm, c, ad, tg, t >= 100)]).sort((p, q) => q[1] - p[1])[0][0];
        return [sg, E.estimate(c2, arm, c, ad, tg, t >= 100) > E.estimate(w, arm, c, ad, tg, t >= 100) ? c2.id : r.w]; });
      const fit = ms.map((m, i) => { const fs2 = foes[m].filter(x => x.T >= (fin ? T0 : T2)); if (!fs2.length) return null; const p = Math.max(...fs2.map(x => { const id2 = path.find(q => q[0] === x.seg)[1], w2 = D.weapons.find(z => z.id === id2); const b2 = Math.max(...x.rows.filter(y => !(y.v || []).includes('fast')).map(y => y.p ?? 0)); return E.estimate(w2, arm, c, id2 === r.w ? de : ad, tgs[i], x.T >= 100) / b2; })); return [m, Math.round(100 * p)]; }).filter(Boolean);
      last[v] = [r.w, ...r.arm, r.c]; out.push({ id: `${type}-${id}-${v}`, w: type, band: id, make: mk2, segs: segs2, T: T2, R: at.R || RK, v, weapon: r.w, armor: r.arm, charm: r.c, decos: r.put, path, fit, avg: Math.round(mean(fit.map(f => f[1]))), min: Math.min(...fit.map(f => f[1])), src: new Set(arm.map(a => { const s = D.sets.find(z => z.id === a.set); return s.mon || s.id; })).size }); };
    make('basic', 'atk', pref); make('easy', 'atk', pref, { distCost: T < 50 ? 7 : 9 }); make('surv', 'surv', pref);
    const cm = COMM.find(x => x.band === id); if (cm) { const wfs = cm.weapon === 'defender' ? [def] : pref, name = Object.fromEntries(D.sets.map(x => [x.id, x.en.replace(/ [αβγ]\+?$/, '')])); let best = null;
      const arms = cm.fix ? [(a, p) => a.id === cm.fix[p]] : splits(cm.sets).map(v => (a, p) => { const k = v[PO.indexOf(p)]; return k ? name[a.set] === cm.sets[k - 1][0] : !cm.sets.some(x => x[0] === name[a.set]); });
      for (const arm of arms) for (const wf of wfs) { let r = null; try { r = solve({ type, T: cm.T || T, R: cm.R || RK, mode: 'atk', tg, wf, arm, reuse: 0, light: true }); } catch (e) { if (!/empty pool/.test(e.message)) throw e; } if (r) { if (!best || r.v > best[0].v) best = [r, wf]; break; } }
      if (!best) throw new Error('국내 추천 구성을 만들 수 없다: ' + type + id); make('comm', 'atk', [best[1]], { solved: best[0], at: cm }); } }
  // 화력 우선보다 화력이 높은 구성이 있으면 그 구성을 화력 우선으로 삼는다
  for (const b of out.filter(x => x.v === 'basic')) { const e = out.find(x => x.v === 'easy' && x.band === b.band); if (e && e.avg >= b.avg) Object.assign(b, { ...e, id: b.id, v: 'basic' }); }
  return out; }
if (isMainThread) { const t0 = Date.now(); const res = await Promise.all(['ls', 'db', 'sa', 'cb'].map(t => new Promise((ok, no) => { const w = new Worker(new URL(import.meta.url), { workerData: t }); w.on('message', ok); w.on('error', no); })));
  fs.writeFileSync(R + 'build/universal.json', JSON.stringify(res.flat())); console.log(res.flat().length, '개', Math.round((Date.now() - t0) / 1000) + 's');
  const N = Object.fromEntries([...D.weapons, ...D.armor, ...D.charms].map(x => [x.id, x.ko || x.en]));
  for (const u of res.flat()) console.log(u.id, 'T' + u.T, 'R' + u.R, `평균${u.avg}% 최저${u.min}% 재료처${u.src}`, N[u.weapon], '|', u.armor.map(a => N[a]).join(', '), '|', N[u.charm], '| 무기', u.path.map(p => N[p[1]]).join(' > '));
} else parentPort.postMessage(run(workerData));
