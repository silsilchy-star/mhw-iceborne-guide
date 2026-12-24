// 구간·무기별 세팅 생성기: 해금 순서상 만들 수 있는 장비만으로 기대 공격력+운영 스킬 점수를 최대화한다.
import fs from 'fs'; import { Worker, isMainThread, parentPort, workerData } from 'worker_threads'; import './skillcalc.js';
const R = new URL('..', import.meta.url).pathname, D = JSON.parse(fs.readFileSync(R + 'build/base.json'));
const S = Object.fromEntries(D.skills.map(s => [s.id, s])), B = Object.fromEntries(D.bonuses.map(b => [b.id, b])), db = { S, B };
const sid = Object.fromEntries(D.skills.map(s => [s.en, s.id])), en = id => S[id].en;
const M = Object.fromEntries(D.monsters.map(m => [m.en, m])), Q = Object.fromEntries(D.quests.map(q => [q.id, q]));
const P = ['head', 'chest', 'arms', 'waist', 'legs'], EL = ['fire', 'water', 'thunder', 'ice', 'dragon'], ELN = { fire: 'Fire', water: 'Water', thunder: 'Thunder', ice: 'Ice', dragon: 'Dragon' };
export const STAGES = [ // [구간, 기준 퀘스트, 대상, T]
 ['W01','q103','Great Jagras',12],['W02','q305','Tobi-Kadachi',22],['W03','q306','Anjanath',30],['W04','q502','Rathalos',42],
 ['W05','q607','Pink Rathian',52],['W06','q701','Nergigante',60],['W07','q804',"Xeno'jiiva",70],['W08','q805','Bazelgeuse',82],
 ['I01','q1102','Banbaro',101],['I02','q1201','Viper Tobi-Kadachi',110],['I03','q1301','Barioth',120],['I04','q1404','Velkhana',132],
 ['I05','q1602','Shara Ishvalda',143],['I06','q1605','Ruiner Nergigante',154],['I07','q51606','Raging Brachydios',164],['I08','q51611','Alatreon',170]];
const MVs = { ls: .28, db: .13, sa: .27, cb: .30 };
const SR = [.5, .75, 1, 1.05, 1.2, 1.32, 1.39], SE = [.25, .5, .75, 1, 1.0625, 1.15, 1.25];
export function target(name, form) { const hz = M[name].hz.filter(h => !form || h[0].includes(form)); const h = [...hz].sort((a, b) => b[1] - a[1]).slice(0, 2);
  const cut = h.reduce((t, x) => t + x[1], 0) / h.length, el = EL.map((e, i) => Math.max(...h.map(x => x[4 + i]))); return { cut, el }; }
export function sharpAt(w, h) { const v = [...w.sharp]; let cut = w.sharpMax ? 0 : 50 - 10 * Math.min(5, h); for (let i = 6; i >= 0 && cut > 0; i--) { const c = Math.min(v[i], cut); v[i] -= c; cut -= c; } return v; }
const U = { // 운영 편의·지속력 가중치(레벨별). 근거: 무기별 우선 항목(설계서 03장)
 ls: { 'Focus': [1.5, 3, 4.5], 'Quick Sheath': [.6, 1.4, 2.4], 'Evade Window': [.5, 1, 1.4, 1.6, 1.8], 'Power Prolonger': [.6, 1.2, 1.8] },
 db: { 'Marathon Runner': [2, 4, 6], 'Stamina Surge': [1.8, 3.4, 5], 'Constitution': [.8, 1.6, 2.4, 2.9, 3.3], 'Evade Window': [.5, 1, 1.4, 1.6, 1.8], 'Evade Extender': [.6, 1, 1.4] },
 sa: { 'Evade Extender': [1.6, 3, 4], 'Power Prolonger': [2, 4, 6], 'Focus': [.4, .8, 1.2], 'Evade Window': [.6, 1.2, 1.7, 2, 2.2], 'Flinch Free': [.4, .6, .8] },
 cb: { 'Focus': [2.4, 4.8, 7], 'Guard': [2, 3.6, 5, 5.5, 6], 'Capacity Boost': [7], 'Quick Sheath': [.3, .6, .9], 'Power Prolonger': [.6, 1.2, 1.8] } };
const UC = { 'Health Boost': [2.4, 4.8, 8], 'Stun Resistance': [.4, .8, 1.6], 'Divine Blessing': [1, 2, 3, 3.6, 4.4], 'Recovery Up': [.3, .6, .9], 'Earplugs': [.2, .6, 1.2, 2, 4], 'Windproof': [.1, .3, .6, .8, 1.2], 'Partbreaker': [.7, 1.4, 2.1], 'Handicraft': [.6, 1.2, 1.8, 2.4, 3], 'Guts': [1.4], 'Super Recovery': [1], 'Hasten Recovery': [1.6], 'Blight Resistance': [.3, .5, .9], 'Speed Eating': [.3, .6, .9], 'Speed Sharpening': [.4, .7, 1], 'Protective Polish': [4.5], 'Transcendance': [14], 'Tool Specialist': [.4, .7, 1, 1.2, 1.4], 'Hunger Resistance': [.4, .5, .6], 'Recovery Speed': [.2, .4, .6], 'Botanist': [.1, .2, .2, .2] };
const SURV = { 'Health Boost': 1, 'Divine Blessing': 2.4, 'Stun Resistance': 1.4, 'Recovery Up': 3, 'Earplugs': 1.2, 'Guts': 1.5, 'Super Recovery': 3, 'Hasten Recovery': 2.5, 'Blight Resistance': 2, 'Evade Window': 1.6, 'Guard': 1, 'Speed Eating': 2.5, 'Windproof': 1.5, 'Recovery Speed': 2, 'Defense Boost': 1 };
UC['Defense Boost'] = [.3, .6, .9, 1.2, 1.6, 2, 2.4];
const pre = {}; // skill id -> util arrays per weapon/mode
function utils(t, mode) { const k = t + mode; if (pre[k]) return pre[k]; const o = {}; for (const [n, v] of [...Object.entries(UC), ...Object.entries(U[t])]) { if (!sid[n]) throw n; o[sid[n]] = v.map(x => x * (mode === 'surv' ? (SURV[n] ? 1 + SURV[n] : 1) : 1)); } return pre[k] = o; }
const g = (L, n) => L[sid[n]] || 0, at = (a, l) => l ? a[Math.min(l, a.length) - 1] : 0;
function dmg(w, L, tg, mr) {
  const t = w.type; let raw = w.raw, aff = w.aff;
  raw += at([3, 6, 9, 12, 15, 18, 21], g(L, 'Attack Boost')); if (g(L, 'Attack Boost') >= 4) aff += 5;
  raw += .5 * at([5, 10, 20], g(L, 'Peak Performance')) + .6 * at([4, 8, 12, 16, 20, 24, 28], g(L, 'Agitator')) + .35 * at([12, 15, 18], g(L, 'Coalescence'));
  aff += at([5, 10, 15, 20, 25, 30, 40], g(L, 'Critical Eye')) + .6 * at([5, 5, 7, 7, 10, 15, 20], g(L, 'Agitator')) + (t === 'db' ? .15 : .55) * at([10, 20, 30, 40, 40], g(L, 'Maximum Might'));
  if (tg.cut >= 45) aff += .75 * (at([10, 15, 30], g(L, 'Weakness Exploit')) + .55 * at([5, 15, 20], g(L, 'Weakness Exploit')));
  if (g(L, 'Dragonvein Awakening')) aff += .9 * (g(L, 'True Dragonvein Awakening') ? 40 : 20);
  aff += .3 * 30 * g(L, 'Affinity Sliding') * .3; aff += .3 * at([10,20,30,40,50], g(L,'Latent Power')) * .6;
  if (t === 'cb') raw *= 1 + .3 * at([.05, .1, .15], g(L, 'Offensive Guard'));
  const el0 = w.el.find(e => EL.includes(e[0])); if (!el0 && !w.el.length && g(L, 'Non-elemental Boost')) raw *= 1.05;
  if (g(L, 'Frostcraft')) raw *= 1.03;
  aff = Math.max(-100, Math.min(100, aff)); const cm = aff >= 0 ? 1 + aff / 100 * (.25 + at([.05, .1, .15], g(L, 'Critical Boost'))) : 1 + aff / 400;
  const sh = sharpAt(w, g(L, 'Handicraft')); let c = 6; while (c > 0 && sh[c] < 20) c--; const len = sh[c] / 10;
  let keep = len / (len + 1.6); const sav = g(L, "Master's Touch") ? 1 + Math.max(0, aff) / 100 * 3 : 1; const m2 = sav * (g(L, 'True Razor Sharp/Spare Shot') || g(L, 'Transcendance') ? 3 : g(L, 'Razor Sharp/Spare Shot') ? 2 : 1) * (g(L, 'Protective Polish') ? 1.6 : 1); keep = len * m2 / (len * m2 + 1.6);
  const srr = keep * SR[c] + (1 - keep) * SR[Math.max(0, c - 1)], sre = keep * SE[c] + (1 - keep) * SE[Math.max(0, c - 1)];
  let dR = raw * MVs[t] * tg.cut / 100 * srr * (w.phial === 'power' ? 1.12 : 1), dE = 0;
  if (el0) { const i = EL.indexOf(el0[0]); let e = el0[1]; if (w.hidden) { let f = g(L, 'Free Elem/Ammo Up'); if (g(L, 'True Element Acceleration')) f = 3; else if (g(L, 'Element Acceleration')) f = Math.max(f, 2); e *= [0, .33, .67, 1][f]; }
    if (e > 0) { const l = g(L, ELN[el0[0]] + ' Attack'); e = e * [1, 1, 1, 1, 1.05, 1.1, 1.2][l] + [0, 30, 60, 100, 100, 100, 100][l]; e += g(L, 'True Element Acceleration') ? 100 : g(L, 'Element Acceleration') ? 40 : 0; e += g(L, 'True Dragonvein Awakening') ? 135 : g(L, 'Dragonvein Awakening') ? 70 : 0; e += .35 * at([30, 60, 90], g(L, 'Coalescence'));
      const mult = w.phial === 'power element' ? (t === 'cb' ? 3 : 1.35) : 1; const ce = g(L, 'True Critical Element') ? .55 : g(L, 'Critical Element') ? .35 : 0;
      dE = e / 10 * tg.el[i] / 100 * sre * mult * (1 + Math.max(0, aff) / 100 * ce); } }
  let d = dR * cm + dE;
  if (t === 'cb' && w.phial === 'impact') d += w.raw * .045 * (1 + at([.1, .2, .3, .4, .5], g(L, 'Artillery')));
  const stt = w.el.find(e => !EL.includes(e[0])); if (stt && !w.hidden) d *= 1 + (stt[0] === 'blast' ? .03 : .02);
  return { d, aff }; }
function levels(b) { const L = {}; for (const s of SkillCalc.compute(b, db).skills) L[s.id] = s.lv; return L; }
// 빠른 합산기(compute와 동일 규칙)
function fast(w, arm, charm) { const sum = {}, pc = {}; const ad = (i, l) => sum[i] = (sum[i] || 0) + l; for (const a of arm) { for (const s of a.sk) ad(s[0], s[1]); if (a.bonus) pc[a.bonus] = (pc[a.bonus] || 0) + 1; } if (charm) for (const s of charm.sk) ad(s[0], s[1]); if (w.bonus) pc[w.bonus] = (pc[w.bonus] || 0) + 1; if (w.skset) ad(w.skset, 1); for (const k in pc) for (const e of B[k].eff) if (pc[k] >= e[1]) ad(e[0], 1); return sum; }
const hasCap = Object.keys(S).filter(k => S[k].unlocks);
function capL(sum) { const L = {}; let un = {}; const all = sum[sid['Inheritance']]; for (const k of hasCap) if (sum[k]) un[S[k].unlocks] = 1; for (const k in sum) { const s = S[k]; L[k] = Math.min(sum[k], s.max + (all || un[k] ? s.secret : 0)); } return L; }
function score(w, sum, ctx, df, distinct) { const L = capL(sum); const { d } = dmg(w, L, ctx.tg, ctx.mr); let u = 0; for (const k in ctx.ut) if (L[k]) u += at(ctx.ut[k], L[k]); return (ctx.mode === 'surv' ? 60 : 100) * Math.log(d) + u + df * (ctx.mode === 'surv' ? .06 : .03) * (ctx.lr ? 2.6 : 1) - distinct; }
function decoPool(T, mode) { const lim = d => { const r = d.rar; if (T < 50) return 0; if (d.slot === 4) { if (T < 140) return 0; return r <= 10 ? 2 : r === 11 ? (T >= 150 ? 1 : 0) : (T >= 164 ? 1 : 0); } if (r <= 6) return 7; if (r === 7) return T < 100 ? 2 : 3; if (r === 8) return T < 80 ? 0 : T < 140 ? 1 : 3; return T >= 150 ? 1 : 0; };
  return D.decos.map(d => [d, lim(d)]).filter(x => x[1]); }
function fill(w, arm, charm, ctx, df, dist) { const sum = fast(w, arm, charm); const slots = []; [w, ...arm].forEach(g0 => g0.slots.forEach((z, i) => slots.push([z, g0.id, i]))); slots.sort((a, b) => b[0] - a[0]); let cur = score(w, sum, ctx, df, dist); const used = {}, put = [];
  for (const [z, gid, i] of slots) { let best = null, bs = .05; const gain = {}; // 스킬별 한계 이득을 구해 장식품 값을 합산(최종 점수는 정확 계산)
    const gn = (k, l) => { const kk = k + l; if (gain[kk] !== undefined) return gain[kk]; if (!ctx.useful.has(k)) return gain[kk] = 0; const c = S[k], o = sum[k] || 0; if (o >= c.max + c.secret) return gain[kk] = 0; sum[k] = o + l; const v = score(w, sum, ctx, df, dist) - cur; if (o) sum[k] = o; else delete sum[k]; return gain[kk] = v; };
    for (const [d, l] of ctx.decos) { if (d.slot > z || (used[d.id] || 0) >= l) continue; let v = -(d.rar >= 8 && d.slot < 4 ? .4 : 0) - (z - d.slot) * .02; for (const s of d.sk) v += gn(s[0], s[1]); if (v > bs) { bs = v; best = d; } }
    if (best) { for (const s of best.sk) sum[s[0]] = (sum[s[0]] || 0) + s[1]; used[best.id] = (used[best.id] || 0) + 1; cur = score(w, sum, ctx, df, dist); put.push([gid, i, best.id]); } }
  return { v: cur, put }; }
const cache = { };
function solve(job) { const { type, T, mode, tg, wf, prev, banned = [], distCost } = job; const reuse = job.reuse ?? (job.T < 50 ? .8 : 2); const ctx = { tg, mode, mr: T >= 100, lr: T < 50, ut: utils(type, mode), decos: [] };
  const useful = new Set([...Object.keys(ctx.ut), ...['Attack Boost', 'Critical Eye', 'Weakness Exploit', 'Critical Boost', 'Peak Performance', 'Agitator', 'Maximum Might', 'Handicraft', 'Free Elem/Ammo Up', 'Coalescence', 'Latent Power', 'Fire Attack', 'Water Attack', 'Ice Attack', 'Thunder Attack', 'Dragon Attack', ...(type === 'cb' ? ['Artillery', 'Offensive Guard'] : [])].map(n => sid[n])]);
  ctx.useful = useful; ctx.decos = decoPool(T, mode).filter(([d]) => d.sk.some(s => useful.has(s[0])));
  let W = D.weapons.filter(w => w.type === type && w.ord != null && w.ord < T && wf(w)); if (!W.length) return null; const base = {};
  W = W.map(w => [w, dmg(w, base, tg, ctx.mr).d]).sort((a, b) => b[1] - a[1]).slice(0, 8).map(x => x[0]);
  const rk = T >= 100 ? (T >= 103 ? ['MR'] : ['MR', 'HR']) : T >= 51 ? ['HR'] : T >= 50 ? ['HR', 'LR'] : ['LR']; const hard = new Set(D.sets.filter(s => [M['Behemoth'].id, M['Leshen'].id, M['Ancient Leshen'].id].includes(s.mon)).map(s => s.id)); const okA = a => !hard.has(a.set) && a.ord != null && a.ord < T && !a.gender && a.rank && (rk.includes(a.rank) || (T >= 50 && T < 53 && a.rank === 'LR')) && !banned.includes(a.id);
  const setMon = Object.fromEntries(D.sets.map(s => [s.id, s.mon || s.id])); const mm0 = W[0];
  const pool = P.map(p => { const c = D.armor.filter(a => a.part === p && okA(a)); const val = a => { const sum = {}; a.sk.forEach(s => sum[s[0]] = s[1]); return score(mm0, sum, ctx, a.df[T >= 100 ? 1 : 1], 0) + a.slots.reduce((t, z) => t + (T >= 50 ? z * 1.1 : 0), 0) + (a.bonus ? 1.2 : 0); }; const srt = c.map(a => [a, val(a)]).sort((a, b) => b[1] - a[1]).map(x => x[0]); return srt.slice(0, 46); });
  if (pool.some(p => !p.length)) throw new Error('empty pool ' + T);
  const ch = D.charms.filter(c => c.ord != null && c.ord < T); const cm = {}; ch.filter(c => c.sk.some(s => useful.has(s[0]))).forEach(c => { const k = c.sk.map(s => s[0]).join(); if (!cm[k] || cm[k].sk[0][1] < c.sk[0][1]) cm[k] = c; }); const charms = [null, ...Object.values(cm)];
  const prevSet = new Set(prev || []); const dc = distCost ?? (T < 50 ? 2.6 : T < 100 ? 1.4 : 1.1);
  const ev = (w, arm, c) => { const ds = new Set(arm.map(a => setMon[a.set])); let dist = (ds.size - 1) * dc; for (const a of arm) if (prevSet.has(a.id)) dist -= reuse; if (c && prevSet.has(c.id)) dist -= reuse; if (prevSet.has(w.id)) dist -= reuse; return fill(w, arm, c, ctx, arm.reduce((t, a) => t + a.df[1], 0), dist); };
  const distOf = (w, arm, c) => { const ds = new Set(arm.map(a => setMon[a.set])); let dist = (ds.size - 1) * dc; for (const a of arm) if (prevSet.has(a.id)) dist -= reuse; if (c && prevSet.has(c.id)) dist -= reuse; if (prevSet.has(w.id)) dist -= reuse; return dist; };
  const slotV = [0, T >= 50 ? 1.3 : 0, T >= 50 ? 2 : 0, T >= 50 ? 2.4 : 0, T >= 140 ? 4 : T >= 50 ? 2.6 : 0]; const sv = g0 => g0.slots.reduce((t, z) => t + slotV[z], 0);
  const quick = (w, arm, c) => score(w, fast(w, arm, c), ctx, arm.reduce((t, a) => t + a.df[1], 0), distOf(w, arm, c)) + arm.reduce((t, a) => t + sv(a), sv(w));
  const top = (xs, f, n) => xs.length <= n ? xs : xs.map(x => [x, f(x)]).sort((a, b) => b[1] - a[1]).slice(0, n).map(x => x[0]);
  let best = null; let rnd = 12345; const rand = n => (rnd = (rnd * 1103515245 + 12345) & 0x7fffffff) % n;
  const starts = [pool.map(p => p[0])]; if (prev) { const pp = pool.map((p, i) => p.find(a => prevSet.has(a.id)) || p[0]); starts.push(pp); }
  const bs = {}; pool.forEach((p, i) => p.forEach(a => { if (a.bonus) (bs[a.bonus] ??= {})[i] ??= a; })); Object.values(bs).filter(o => Object.keys(o).length >= 2).slice(0, 7).forEach(o => starts.push(pool.map((p, i) => o[i] || p[0])));
  for (let i = 0; i < 2; i++) starts.push(pool.map(p => p[rand(Math.min(12, p.length))]));
  for (const st of starts) { let w = W[0], arm = [...st], c = charms[1] || null, cur = ev(w, arm, c), imp = true, it = 0; while (imp && it++ < 5) { imp = false; for (const x of top(W, x => quick(x, arm, c), 4)) { const r = ev(x, arm, c); if (r.v > cur.v + .01) { cur = r; w = x; imp = true; } } for (let i = 0; i < 5; i++) { const o = arm[i]; let ba = o; for (const a of top(pool[i], x => { arm[i] = x; return quick(w, arm, c); }, 6)) { arm[i] = a; const r = ev(w, arm, c); if (r.v > cur.v + .01) { cur = r; ba = a; imp = true; } } arm[i] = ba; } for (const x of top(charms, x => quick(w, arm, x), 6)) { const r = ev(w, arm, x); if (r.v > cur.v + .01) { cur = r; c = x; imp = true; } } }
    if (!best || cur.v > best.v) best = { v: cur.v, w: w.id, arm: arm.map(a => a.id), c: c && c.id, put: cur.put }; }
  return best; }
const def = w => w.en.startsWith('Defender');
const FL = { raw: w => !def(w), power: w => !def(w) && w.phial === 'power', pelem: w => !def(w) && w.phial === 'power element' && !w.hidden, impact: w => !def(w) && w.phial === 'impact', anysa: w => !def(w) };
function chain(type, only) { const out = []; const last = {};
  const elemOK = (w, tg) => { const e = w.el.find(x => EL.includes(x[0])); return e && !w.hidden && tg.el[EL.indexOf(e[0])] >= 10; };
  // 상대에게 통하는 속성인지: 가장 잘 통하는 속성 대비 비율 k 이상
  const elemAt = k => (w, tg) => { const e = w.el.find(x => EL.includes(x[0])); return elemOK(w, tg) && tg.el[EL.indexOf(e[0])] >= k * Math.max(...tg.el); };
  const noEl = w => !w.el.some(e => EL.includes(e[0])) || w.hidden;
  const run = (st, v, label, T, tname, mode, wfs, extra = {}) => { const tg = extra.tg || target(tname, extra.form); let r = null, used = 0; for (const wf of wfs) { r = solve({ type, T, mode, tg, wf: w => wf(w, tg), prev: last[v] || last.basic, ...extra.opt }); if (r) break; used++; } if (!r) return null; last[v] = [r.w, ...r.arm, r.c]; if (process.env.V) console.log(type, st[0], v, r.v.toFixed(1), Math.round(performance.now()/1000)); out.push({ stage: st[0], quest: extra.quest || st[1], T, target: M[tname].id, type, v, label, fallback: used, w: r.w, arm: r.arm, charm: r.c, decos: r.put, score: +r.v.toFixed(1) }); return r; };
  for (const st of STAGES) { const [sg, , tn, T] = st; const form = tn === 'Alatreon' ? '불 활성' : null; const E = { form }; if (sg === 'I08') { const t0 = target(tn, form); E.tg = { ...t0, el: t0.el.map(x => x * 2.5) }; } // 알바트리온은 속성 누적 피해가 공략 조건
    const need = sg === 'I08'; const iw = f => (w, tg) => f(w, tg) && ['ice','water'].includes(w.el[0][0]); // 알바트리온: 속성 피해가 핵심
    const B0 = { ls: [need ? iw(elemOK) : FL.raw], db: need ? [iw(elemOK)] : [elemAt(.9), elemAt(.6), elemOK, FL.raw], sa: need ? [(w, tg) => FL.power(w) && iw(elemOK)(w, tg), elemOK] : [FL.power, FL.anysa], cb: need ? [iw(elemOK)] : [FL.impact, FL.raw] }[type];
    const b = run(st, 'basic', '기본', T, tn, 'atk', B0.map(f => (w, t) => !def(w) && f(w, t)), E); if (!b) continue;
    run(st, 'surv', '생존', T, tn, 'surv', B0.map(f => (w, t) => !def(w) && f(w, t)), E);
    const nb = w => w.id !== b.w && !def(w); const bw = D.weapons.find(w => w.id === b.w); const be = (bw.el[0] || [])[0];
    const A0 = { ls: [(w, t) => nb(w) && elemAt(.6)(w, t) && (w.el[0][0] !== be || bw.hidden), (w, t) => nb(w) && (w.el[0] || [])[0] !== be, nb], db: [(w, t) => nb(w) && (w.el[0] || [])[0] !== be && (elemAt(.5)(w, t) || noEl(w)), nb], sa: [(w, t) => nb(w) && FL.pelem(w) && elemAt(.6)(w, t), (w, t) => nb(w) && FL.pelem(w) && elemOK(w, t), nb], cb: [(w, t) => nb(w) && FL.pelem(w) && elemAt(.6)(w, t), (w, t) => nb(w) && FL.pelem(w) && elemOK(w, t), nb] }[type];
    const A1 = need ? [(w, t) => nb(w) && iw(elemOK)(w, t) && (type !== 'sa' && type !== 'cb' || FL.pelem(w)), ...A0] : A0;
    run(st, 'alt', { ls: '속성', db: '대체 무기', sa: '강속성병', cb: '강속성병' }[type], T, tn, 'atk', A1, { ...E, ...(type === 'db' ? { opt: { distCost: 2.5 } } : {}) });
    if (T <= 101) run(st, 'fast', '빠른 진행', T, tn, 'surv', [def], { opt: { distCost: 3 } });
    if (sg === 'I08') { run(st, 'black', '밀라보레아스 대비', 180, 'Fatalis', 'atk', type === 'cb' ? [FL.impact] : type === 'sa' ? [FL.power] : [FL.raw], { quest: 'q67803' });
      run(st, 'final', '클리어 후 완성', 900, 'Fatalis', 'atk', type === 'cb' ? [FL.impact] : type === 'sa' ? [FL.power] : [FL.raw], { quest: 'q67803', opt: { reuse: 0 } }); } }
  return out; }
export { solve, FL, D, chain, M };
if (process.env.LIB) {} else if (isMainThread) { const base = JSON.parse(fs.readFileSync(R + 'build/base.json')); const t0 = Date.now(); const res = await Promise.all(['ls', 'db', 'sa', 'cb'].map(t => new Promise((ok, no) => { const w = new Worker(new URL(import.meta.url), { workerData: t }); w.on('message', ok); w.on('error', no); }))); fs.writeFileSync(R + 'build/loadouts.json', JSON.stringify(res.flat())); console.log('loadouts', res.flat().length, (Date.now() - t0) / 1000 + 's'); }
else parentPort.postMessage(chain(workerData));
