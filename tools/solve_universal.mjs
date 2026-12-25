// 범용 세팅: 한 번 만들어 여러 구간에서 쓴다. 쓰는 구간의 대형 몬스터 전체를 상대로 평균과 최저를 함께 채점해 고른다. build/universal.json
import fs from 'fs'; import { Worker, isMainThread, parentPort, workerData } from 'worker_threads'; import './skillcalc.js'; import './engine.js';
const R = new URL('..', import.meta.url).pathname, D = JSON.parse(fs.readFileSync(R + 'build/base.json')), E = MHWEngine(D), { solve, FL, def } = E;
const V = JSON.parse(fs.readFileSync(R + 'build/variants.json')), QR = Object.fromEntries(D.quests.map(q => [q.id, q.rk?.[0] ?? 9999]));
// [번호, 만드는 시점의 구간, 쓰는 구간]. 만드는 구간의 첫 사냥 전에 해금된 장비만 쓴다
export const BANDS = [['U1', 'W02', ['W02', 'W03', 'W04', 'W05']], ['U2', 'W06', ['W06', 'W07', 'W08', 'I01']], ['U3', 'I02', ['I02', 'I03']], ['U4', 'I04', ['I04', 'I05']], ['U5', 'I06', ['I06', 'I07']], ['U6', 'I08', ['I08']], ['U7', 'END', ['I08']]];
// 국내 이용자 글이 권하는 구성(source/community.json의 uni). w가 있으면 그 무기에만 쓴다. fix는 정확한 부위, sets는 [세트 이름, 부위 수]. 나머지 부위는 계산으로 채운다. --comm을 붙이면 국내 추천만 다시 계산한다
const COMM = JSON.parse(fs.readFileSync(R + 'source/community.json')).uni; const PO = ['head', 'chest', 'arms', 'waist', 'legs'];
function splits(sets) { const o = []; for (let k = 0; k < 243; k++) { const v = [0, 1, 2, 3, 4].map(i => Math.floor(k / 3 ** i) % 3); if (sets.every((s, j) => v.filter(x => x === j + 1).length === s[1]) && v.every(x => x <= sets.length)) o.push(v); } return o; }
// 채점: 평균과 가장 불리한 상대를 같은 무게로 본다. 한 상대에게만 강한 구성을 막는다
const robust = f => { const v = f.map(x => Math.min(x, 1.15)); return mean(v) + Math.min(...v); };
// 무기 속성이나 스킬을 따로 맞춰야 하는 강적은 범용 세팅의 상대에서 빼고 source/boss.json의 전용 세팅으로 다룬다
const RAID = ['m140', 'm144', 'm146', 'm48'];
const only = process.argv.includes('--comm') || (!isMainThread && workerData.only);
const mean = a => a.reduce((t, x) => t + x, 0) / a.length;
function run(type) { const out = [], last = {};
  for (const [id, mk, segs] of BANDS) {
    const all = V.filter(r => r.type === type), first = all.filter(r => r.seg === (mk === 'END' ? 'I08' : mk)), fin = mk === 'END';
    const T0 = Math.min(...first.map(r => r.T)), T = fin ? 900 : T0, RK = fin ? 9999 : id === 'U6' ? 1100 : Math.min(...first.filter(r => r.T === T0).map(r => QR[r.q]));
    // 흑룡 준비와 이후 구간은 인도하는 땅부터 만나는 몬스터 전체를 상대로 삼고, 전용 세팅도 같은 시점의 장비로 다시 계산한다
    const late = id === 'U6' || id === 'U7', foes = {}; for (const r of all) if (!RAID.includes(r.m) && (late ? ['I06', 'I07', 'I08'] : segs).includes(r.seg) && (late || r.T >= T0)) (foes[r.m] ??= []).push(r);
    const ms = Object.keys(foes), tgs = ms.map(m => E.targetOf(m)), avgTg = a => ({ cut: mean(a.map(t => t.cut)), el: [0, 1, 2, 3, 4].map(i => mean(a.map(t => t.el[i]))) }), tg = avgTg(tgs), mr = T >= 100, W = i => D.weapons.find(x => x.id === i);
    let cur = {}; const defer = v => (v === 'comm' || v === 'start') && cur.weapon === 'defender'; const pref = { ls: [FL.raw], db: [FL.raw], sa: [FL.power, FL.anysa], cb: [FL.impact, FL.raw] }[type];
    const est = r => E.estimate(W(r.w), r.arm.map(a => D.armor.find(x => x.id === a)), D.charms.find(x => x.id === r.c), r.put.map(d => D.decos.find(x => x.id === d[2])), r.tg, true);
    const own = {}; ms.forEach((m, i) => { if (!late) return void (own[m] = foes[m].map(x => ({ seg: x.seg, T: x.T, b: Math.max(...x.rows.filter(y => !(y.v || []).includes('fast')).map(y => y.p ?? 0)) })));
      const c = [tgs[i], { ...tgs[i], el: [0, 0, 0, 0, 0] }].flatMap(t => [...new Set([...pref, FL.raw, ...(type === 'sa' || type === 'cb' ? [FL.pelem] : [])])].map(wf => { const r = solve({ type, T, R: RK, mode: 'atk', tg: t, wf, reuse: 0, light: true }); return r ? est({ ...r, tg: tgs[i] }) : 0; })); own[m] = [{ seg: 'I08', T, b: Math.max(...c) }]; });
    // 구성 하나를 채점한다. 방어구, 호석, 장식품은 그대로 두고 무기만 그 구간에서 만들 수 있는 것으로 바꾼다
    const judge = (r, v, at = {}) => { const T2 = at.T || T, mk2 = at.make || mk, segs2 = segs.slice(Math.max(0, segs.indexOf(mk2)));
      const w = W(r.w), arm = r.arm.map(a => D.armor.find(x => x.id === a)), c = D.charms.find(x => x.id === r.c), de = r.put.map(d => D.decos.find(x => x.id === d[2])), ad = r.put.filter(d => d[0] !== r.w).map(d => D.decos.find(x => x.id === d[2]));
      const rt = (x, i, w2) => E.estimate(w2, arm, c, w2.id === r.w ? de : ad, tgs[i], x.T >= 100) / x.b, live = x => late || x.T >= T2;
      const path = segs2.map(sg => { if (sg === mk2 || late) return [sg, r.w]; const rs = all.filter(x => x.seg === sg), t = Math.min(...rs.map(x => x.T)), k = Math.min(...rs.map(x => x.R)), here = ms.flatMap((m, i) => own[m].filter(x => x.seg === sg && live(x)).map(x => [x, i])); if (!here.length) return [sg, r.w];
        const can = x => x.type === type && x.ord != null && x.ord < t && (!x.rk || x.rk[0] <= k), wf = defer(v) ? def : x => !def(x), cs = D.weapons.filter(x => can(x) && wf(x)).map(x => [x, E.estimate(x, arm, c, ad, tg, t >= 100)]).sort((p, q) => q[1] - p[1]).slice(0, 14).map(x => x[0]);
        return [sg, [w, ...cs].map(x => [x.id, robust(here.map(([h, i]) => rt(h, i, x))) + (x === w ? .02 : 0)]).sort((p, q) => q[1] - p[1])[0][0]]; });
      const fitOf = pick => ms.map((m, i) => { const h = own[m].filter(live); return h.length ? [m, Math.max(...h.map(x => rt(x, i, W(pick(x)))))] : null; }).filter(Boolean), fit = fitOf(x => late ? r.w : path.find(q => q[0] === x.seg)[1]), one = fitOf(() => r.w).map(f => f[1]), pc = x => Math.round(100 * x);
      const sc = robust(fit.map(f => f[1])), fi = fit.map(f => [f[0], pc(f[1])]);
      return { sc, row: { id: `${type}-${id}-${v}`, w: type, band: id, make: mk2, segs: segs2, T: T2, R: at.R || RK, v, weapon: r.w, armor: r.arm, charm: r.c, decos: r.put, path, fit: fi, avg: Math.round(mean(fi.map(f => f[1]))), min: Math.min(...fi.map(f => f[1])), avg1: pc(mean(one)), min1: pc(Math.min(...one)), src: new Set(arm.map(a => { const x = D.sets.find(z => z.id === a.set); return x.mon || x.id; })).size } }; };
    const put = (v, js) => { const j = js.filter(Boolean).sort((a, b) => b.sc - a.sc)[0]; if (j) { last[v] = [j.row.weapon, ...j.row.armor, j.row.charm]; out.push(j.row); } };
    const make = (v, mode, opt = {}) => { const js = [], go = t => { for (const wf of new Set([...pref, FL.raw])) { const r = solve({ type, T, R: RK, mode, tg: t, wf, prev: last[v], reuse: 0, light: true, ...opt }); if (r) js.push(judge(r, v)); } }; go(tg);
      const lo = [...js[0].row.fit].sort((a, b) => a[1] - b[1]).slice(0, 4).map(f => tgs[ms.indexOf(f[0])]); go(avgTg([...tgs, ...lo, ...lo, ...lo])); go(avgTg(lo)); go({ ...tg, el: [0, 0, 0, 0, 0] }); put(v, js); };
    // 상위부터는 모든 범용 세팅에 체력 증강 Lv3을 갖추도록 값을 높인다
    const hp = T >= 50 ? { 'Health Boost': 6 } : {}; if (!only) { make('basic', 'atk', { boost: hp }); make('easy', 'atk', { boost: hp, distCost: T < 50 ? 7 : 9 }); make('surv', 'surv', { boost: hp }); }
    const cj = [], sj = []; for (const cm of COMM.filter(x => x.band === id && (!x.w || x.w === type))) { cur = cm; const wfs = cm.weapon === 'defender' ? [def] : pref, name = Object.fromEntries(D.sets.map(x => [x.id, x.en.replace(/ [αβγ]\+?$/, '')])); let best = null;
      const arms = cm.fix ? [(a, p) => !cm.fix[p] || a.id === cm.fix[p]] : splits(cm.sets).map(v => (a, p) => { const k = v[PO.indexOf(p)]; return k ? name[a.set] === cm.sets[k - 1][0] : !cm.sets.some(x => x[0] === name[a.set]); });
      for (const arm of arms) for (const wf of wfs) { let r = null; try { r = solve({ type, T: cm.T || T, R: cm.R || RK, mode: 'atk', tg, wf, arm, free: cm.start, reuse: 0, light: true, boost: T >= 50 ? { 'Health Boost': 6 } : {} }); } catch (e) { if (!/empty pool/.test(e.message)) throw e; } if (r) { if (!best || r.v > best[0].v) best = [r, wf]; break; } }
      if (!best) throw new Error('국내 추천 구성을 만들 수 없다: ' + type + id); const j = judge(best[0], cm.start ? 'start' : 'comm', cm); j.row.cm = COMM.indexOf(cm); (cm.start ? sj : cj).push(j); }
    put('comm', cj); put('start', sj); }
  // 화력 우선보다 화력이 높은 구성이 있으면 그 구성을 화력 우선으로 삼는다
  for (const b of out.filter(x => x.v === 'basic')) { const e = out.find(x => x.v === 'easy' && x.band === b.band); if (e && e.avg + e.min >= b.avg + b.min) Object.assign(b, { ...e, id: b.id, v: 'basic' }); }
  return out; }
if (isMainThread) { const t0 = Date.now(); const res = await Promise.all(['ls', 'db', 'sa', 'cb'].map(t => new Promise((ok, no) => { const w = new Worker(new URL(import.meta.url), { workerData: { t, only } }); w.on('message', ok); w.on('error', no); })));
  const O = ['basic', 'easy', 'surv', 'comm', 'start'], old = only ? JSON.parse(fs.readFileSync(R + 'build/universal.json')).filter(u => u.v !== 'comm' && u.v !== 'start') : [];
  const all = ['ls', 'db', 'sa', 'cb'].flatMap((t, i) => BANDS.flatMap(b => [...old.filter(u => u.w === t), ...res[i]].filter(u => u.band === b[0]).sort((p, q) => O.indexOf(p.v) - O.indexOf(q.v))));
  fs.writeFileSync(R + 'build/universal.json', JSON.stringify(all)); console.log(res.flat().length, '개', Math.round((Date.now() - t0) / 1000) + 's');
  const N = Object.fromEntries([...D.weapons, ...D.armor, ...D.charms].map(x => [x.id, x.ko || x.en]));
  for (const u of res.flat()) console.log(u.id, 'T' + u.T, 'R' + u.R, `평균${u.avg}% 최저${u.min}% (무기 고정 ${u.avg1}/${u.min1}) 재료처${u.src}`, N[u.weapon], '|', u.armor.map(a => N[a]).join(', '), '|', N[u.charm], '| 무기', u.path.map(p => N[p[1]]).join(' > '));
} else parentPort.postMessage(run(workerData.t));
