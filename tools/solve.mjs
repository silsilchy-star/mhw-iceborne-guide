// 구간·무기별 세팅 생성기: 해금 순서상 만들 수 있는 장비만으로 기대 공격력+운영 스킬 점수를 최대화한다.
import fs from 'fs'; import { Worker, isMainThread, parentPort, workerData } from 'worker_threads'; import './skillcalc.js'; import './engine.js';
const R = new URL('..', import.meta.url).pathname, D = JSON.parse(fs.readFileSync(R + 'build/base.json'));
const E0 = MHWEngine(D), { solve, target, FL, def, M, EL } = E0; const QR = Object.fromEntries(D.quests.map(q => [q.id, q.rk?.[0] ?? 9999]));
const FB = { 'Health Boost': 8, 'Evade Window': 6 };
export const STAGES = [ // [구간, 기준 퀘스트, 대상, T]
 ['W01','q103','Great Jagras',12],['W02','q305','Tobi-Kadachi',22],['W03','q306','Anjanath',30],['W04','q502','Rathalos',42],
 ['W05','q607','Pink Rathian',52],['W06','q701','Nergigante',60],['W07','q804',"Xeno'jiiva",70],['W08','q805','Bazelgeuse',82],
 ['I01','q1102','Banbaro',101],['I02','q1201','Viper Tobi-Kadachi',110],['I03','q1301','Barioth',120],['I04','q1404','Velkhana',132],
 ['I05','q1602','Shara Ishvalda',143],['I06','q1605','Ruiner Nergigante',154],['I07','q51606','Raging Brachydios',164],['I08','q51611','Alatreon',170]];
function chain(type, only) { const out = []; const last = {};
  const elemOK = (w, tg) => { const e = w.el.find(x => EL.includes(x[0])); return e && !w.hidden && tg.el[EL.indexOf(e[0])] >= 10; };
  // 상대에게 통하는 속성인지: 가장 잘 통하는 속성 대비 비율 k 이상
  const elemAt = k => (w, tg) => { const e = w.el.find(x => EL.includes(x[0])); return elemOK(w, tg) && tg.el[EL.indexOf(e[0])] >= k * Math.max(...tg.el); };
  const noEl = w => !w.el.some(e => EL.includes(e[0])) || w.hidden;
  const run = (st, v, label, T, tname, mode, wfs, extra = {}) => { const tg = extra.tg || target(tname, extra.form); let r = null, used = 0; for (const wf of wfs) { r = solve({ type, T, R: extra.R ?? (st[0] === 'I08' ? 1100 : QR[extra.quest || st[1]]), mode, tg, wf: w => wf(w, tg), prev: last[v] || last.basic, ...extra.opt }); if (r) break; used++; } if (!r) return null; last[v] = [r.w, ...r.arm, r.c]; if (process.env.V) console.log(type, st[0], v, r.v.toFixed(1), Math.round(performance.now()/1000)); out.push({ stage: st[0], quest: extra.quest || st[1], T, target: M[tname].id, type, v, label, fallback: used, w: r.w, arm: r.arm, charm: r.c, decos: r.put, score: +r.v.toFixed(1) }); return r; };
  for (const st of STAGES) { const [sg, , tn, T] = st; const form = tn === 'Alatreon' ? '불 활성' : null; const E = { form }; if (sg === 'I08') { E.opt = { boost: { 'Health Boost': 8, 'Ice Attack': 6 } }; // 강적이 요구하는 스킬: source/boss.json과 같다
     const t0 = target(tn, form); E.tg = { ...t0, el: t0.el.map(x => x * 2.5) }; } // 알바트리온은 속성 누적 피해가 공략 조건
    const need = sg === 'I08'; const iw = f => (w, tg) => f(w, tg) && w.el[0][0] === 'ice'; // 불 활성으로 시작하는 알바트리온에는 얼음속성만 쓴다
    const B0 = { ls: [need ? iw(elemOK) : FL.raw], db: need ? [iw(elemOK)] : [elemAt(.9), elemAt(.6), elemOK, FL.raw], sa: need ? [iw(elemOK)] : [FL.power, FL.anysa], cb: need ? [iw(elemOK)] : [FL.impact, FL.raw] }[type];
    const b = run(st, 'basic', '기본', T, tn, 'atk', B0.map(f => (w, t) => !def(w) && f(w, t)), E); if (!b) continue;
    run(st, 'surv', '생존', T, tn, 'surv', B0.map(f => (w, t) => !def(w) && f(w, t)), E);
    const nb = w => w.id !== b.w && !def(w); const bw = D.weapons.find(w => w.id === b.w); const be = (bw.el[0] || [])[0];
    const A0 = { ls: [(w, t) => nb(w) && elemAt(.6)(w, t) && (w.el[0][0] !== be || bw.hidden), (w, t) => nb(w) && (w.el[0] || [])[0] !== be, nb], db: [(w, t) => nb(w) && (w.el[0] || [])[0] !== be && (elemAt(.5)(w, t) || noEl(w)), nb], sa: [(w, t) => nb(w) && FL.pelem(w) && elemAt(.6)(w, t), (w, t) => nb(w) && FL.pelem(w) && elemOK(w, t), nb], cb: [(w, t) => nb(w) && FL.pelem(w) && elemAt(.6)(w, t), (w, t) => nb(w) && FL.pelem(w) && elemOK(w, t), nb] }[type];
    const A1 = need ? [(w, t) => nb(w) && iw(elemOK)(w, t) && (type !== 'sa' && type !== 'cb' || FL.pelem(w)), (w, t) => nb(w) && iw(elemOK)(w, t)] : A0;
    run(st, 'alt', { ls: '속성', db: '대체 무기', sa: '강속성병', cb: '강속성병' }[type], T, tn, 'atk', A1, { ...E, ...(type === 'db' ? { opt: { ...E.opt, distCost: 2.5 } } : {}) });
    if (T <= 101) run(st, 'fast', '빠른 진행', T, tn, 'surv', [def], { opt: { distCost: 3, free: 1 } });
    if (sg === 'I08') { run(st, 'black', '밀라보레아스 대비', 180, 'Fatalis', 'atk', type === 'cb' ? [FL.impact] : type === 'sa' ? [FL.power] : [FL.raw], { quest: 'q67803', opt: { boost: FB } });
      run(st, 'final', '클리어 후 완성', 900, 'Fatalis', 'atk', type === 'cb' ? [FL.impact] : type === 'sa' ? [FL.power] : [FL.raw], { quest: 'q67803', R: 9999, opt: { reuse: 0, boost: FB } }); } }
  return out; }
export { solve, FL, D, chain, M };
if (process.env.LIB) {} else if (isMainThread) { const base = JSON.parse(fs.readFileSync(R + 'build/base.json')); const t0 = Date.now(); const res = await Promise.all(['ls', 'db', 'sa', 'cb'].map(t => new Promise((ok, no) => { const w = new Worker(new URL(import.meta.url), { workerData: t }); w.on('message', ok); w.on('error', no); }))); fs.writeFileSync(R + 'build/loadouts.json', JSON.stringify(res.flat())); console.log('loadouts', res.flat().length, (Date.now() - t0) / 1000 + 's'); }
else parentPort.postMessage(chain(workerData));
