// 데이터 자동 검증: 참조·순환·미래 장비·슬롯·상한·이벤트 상태. 스킬 합계는 calc.js와 별도로 다시 계산해 대조한다.
import fs from 'fs'; import { spawnSync } from 'child_process'; import { fileURLToPath } from 'url'; import vm from 'vm'; import '../docs/js/calc.js';
const ctx = { window: {} }; vm.runInNewContext(fs.readFileSync(new URL('../docs/js/data.js', import.meta.url), 'utf8'), ctx); const D = ctx.window.MHW;
let bad = 0, n = 0; const T = (name, errs) => { n++; const e = errs.filter(Boolean); if (e.length) bad++; console.log((e.length ? 'FAIL' : 'ok  ') + ' ' + name + (e.length ? ' :: ' + e.length + ' ' + e.slice(0, 5).join(' | ') : '')); };
const ix = {}; for (const k of ['monsters', 'quests', 'items', 'skills', 'bonuses', 'sets', 'armor', 'charms', 'weapons', 'decos', 'tools', 'locs']) for (const x of D[k]) { if (ix[x.id]) { console.log('dup', x.id); bad++; } ix[x.id] = x; }
const seg = D.stages.map(s => s.id), need = (i, w) => i && !ix[i] ? w + '→' + i : null; const db = { S: ix, B: ix };
T('끊어진 참조', [...D.quests.flatMap(q => [need(q.loc, q.id), ...q.goals.map(g => need(g.m, q.id)), ...(q.pre || []).map(p => need(p, q.id))]), ...D.armor.flatMap(a => [...a.sk.map(s => need(s[0], a.id)), ...a.craft.map(c => need(c[0], a.id)), need(a.bonus, a.id), need(a.set, a.id)]), ...D.weapons.flatMap(w => [need(w.prev, w.id), ...Object.values(w.craft).flat().map(c => need(c[0], w.id))]), ...D.charms.flatMap(c => [need(c.prev, c.id), ...c.sk.map(s => need(s[0], c.id))]), ...D.loadouts.flatMap(l => [l.weapon, ...l.armor, l.charm, l.q, l.mon, ...l.decos.map(d => d[2])].map(i => need(i, l.id))), ...D.farm.flatMap(f => [...f.q, ...f.alt].map(i => need(i, 'farm'))), ...D.items.flatMap(i => i.src.filter(s => 'mlq'.includes(s[0])).map(s => need(s[1], i.id)))]);
const story = D.quests.filter(q => q.cat === 'story'); T('스토리 임무 53건 모두 구간 배정', [story.length !== 53 && story.length, ...story.map(q => !seg.includes(q.seg) && q.en)]);
T('스토리 임무 목표·수량', story.map(q => (!q.goals.length || q.goals.some(g => !(g.n > 0))) && q.en));
T('스토리 한국어 이름', story.map(q => !q.ko && q.en));
const seen = {}; const cyc = (id, st = []) => { if (st.includes(id)) return true; if (seen[id]) return false; const r = (ix[id].pre || []).some(p => cyc(p, [...st, id])); seen[id] = 1; return r; }; T('선행 순환', story.map(q => cyc(q.id) && q.id));
T('선행 순서 역전', story.flatMap(q => (q.pre || []).map(p => ix[p].ord >= q.ord && q.id)));
T('64개 확인 지점(기본안)', ['ls', 'db', 'sa', 'cb'].flatMap(w => seg.map(s => !D.loadouts.some(l => l.w === w && l.seg === s && l.v === 'basic') && w + s)));
T('구간마다 세 가지 이상 세팅', ['ls', 'db', 'sa', 'cb'].flatMap(w => seg.map(s => D.loadouts.filter(l => l.w === w && l.seg === s).length < 3 && w + s)));
const g = l => ({ weapon: ix[l.weapon], armor: l.armor.map(a => ix[a]), charm: ix[l.charm], decos: l.decos.map(d => ix[d[2]]) });
T('부위 순서·무기군', D.loadouts.map(l => { const b = g(l); return (b.weapon.type !== l.w || b.armor.map(a => a.part).join() !== 'head,chest,arms,waist,legs') && l.id; }));
T('첫 클리어 전 세팅에 미래 장비 없음', D.loadouts.flatMap(l => { const b = g(l); return [b.weapon, ...b.armor, b.charm].map(x => x && !(x.ord < l.T) && l.id + ':' + x.en); }));
T('월드 구간에 마스터 랭크 장비 없음', D.loadouts.filter(l => l.seg[0] === 'W').flatMap(l => { const b = g(l); return [b.weapon, ...b.armor].map(x => (x.rank === 'MR' || x.rar >= 9) && l.id); }));
T('장식품 슬롯 크기·중복 사용', D.loadouts.flatMap(l => { const u = {}; return l.decos.map(([gid, i, d]) => { const k = gid + i, r = u[k] || ![l.weapon, ...l.armor].includes(gid) || !(ix[gid].slots[i] >= ix[d].slot); u[k] = 1; return r && l.id; }); }));
T('하위 구간에 장식품 없음', D.loadouts.filter(l => l.T < 50).map(l => l.decos.length && l.id));
T('스킬 합계 독립 재계산', D.loadouts.map(l => { const b = g(l), s = {}, p = {}; const ad = (a) => a && a.sk.forEach(([k, v]) => s[k] = (s[k] || 0) + v); [...b.armor, b.charm, ...b.decos].forEach(ad); [...b.armor, b.weapon].forEach(a => a.bonus && (p[a.bonus] = (p[a.bonus] || 0) + 1)); if (b.weapon.skset) s[b.weapon.skset] = (s[b.weapon.skset] || 0) + 1; for (const k in p) ix[k].eff.forEach(([sk, need]) => { if (p[k] >= need) s[sk] = (s[sk] || 0) + 1; }); const r = SkillCalc.compute(b, db).skills; const inh = r.some(x => ix[x.id].en === 'Inheritance'); const un = Object.keys(s).map(k => ix[k].unlocks).filter(Boolean); return (r.length !== Object.keys(s).length || r.some(x => { const c = ix[x.id].max + (inh || un.includes(x.id) ? ix[x.id].secret : 0); return x.sum !== s[x.id] || x.lv !== Math.min(s[x.id], c) || x.over !== Math.max(0, s[x.id] - c); })) && l.id; }));
const wex = D.skills.find(s => s.en === 'Weakness Exploit').id, arm = (v, i = 'x') => ({ id: i, sk: [[wex, v]], slots: [] }); const lv = (a, d) => SkillCalc.compute({ armor: [arm(a)], decos: d ? [arm(d, 'd')] : [] }, db).skills[0];
T('합성 예시 2+1=3/3, 2/3, 3+1 초과 1', [lv(2, 1).lv !== 3, lv(2).lv !== 2, lv(3, 1).lv !== 3 || lv(3, 1).over !== 1]);
const E = Object.fromEntries(D.armor.map(a => [a.en, a])), L = ['Leather Headgear', 'Leather Mail', 'Leather Gloves', 'Leather Belt', 'Leather Trousers']; const lr = SkillCalc.compute({ armor: L.map(x => E[x]) }, db).skills;
T('하위 레더 5부위 배고픔 내성 Lv1', [!lr.some(s => ix[s.id].ko === '배고픔 내성' && s.lv === 1)]); console.log('     레더 합계:', lr.map(s => ix[s.id].ko + s.lv).join(', '));
const qn = k => D.quests.filter(q => q.ko === k); const a = qn('고고한 백기사')[0], c = qn('얼어붙은 땅의 백기사')[0];
T('백기사 두 퀘스트 분리', [!a || !c || a.id === c.id || (a.pre || []).includes(c.id)]);
const dusk = qn('날이 저물기까지의 짧은 순간')[0]; T('★3 쌍검 이벤트 두 목표', [dusk.star !== 3 || dusk.goals.map(x => ix[x.m].ko).join() !== '푸케푸케,토비카가치' || ix[dusk.loc].ko !== '고대수의 숲']);
const zin = qn('땅을 차고 달을 날다')[0]; T('진오우거 이벤트 M★6 육산호의 대지', [zin.star !== 6 || zin.rank !== 'MR' || ix[zin.loc].ko !== '육산호의 대지']);
T('검수용 시작 무기 4종', [['ls', '철도Ⅰ'], ['db', '트윈대거Ⅰ'], ['sa', '철제시험작검부Ⅰ'], ['cb', '조사단시험작순부Ⅰ']].map(([t, k]) => !D.weapons.some(w => w.type === t && w.ko === k) && k));
T('확인 안 된 이벤트가 배포 중으로 표시되지 않음', D.quests.map(q => q.ev && q.ev.st === 'on' && !q.ev.src && q.id));
T('무기 파생 순환', D.weapons.map(w => { let x = w, k = 0; while (x && k++ < 40) x = ix[x.prev]; return k > 39 && w.en; }));
// ── 상대별 전체 구성
const B = { window: {} }; for (const t of ['ls', 'db', 'sa', 'cb']) vm.runInNewContext(fs.readFileSync(new URL(`../docs/js/builds-${t}.js`, import.meta.url), 'utf8'), B); await import('../docs/js/concepts.js'); await import('../docs/js/engine.js'); const ENG = MHWEngine(D), all = [];
for (const p of D.pairs) for (const t of ['ls', 'db', 'sa', 'cb']) for (const r of B.window.MHWB[t][p.seg + p.m] || []) all.push({ id: [t, p.seg, ix[p.m].en, r[0][0]].join('-'), t, p, vs: r[0], w: ix[r[1]], arm: r[2].map(x => ix[x]), c: ix[r[3]], d: r[4], pw: r[5] });
const EVM = ['Kulve Taroth', 'Ancient Leshen', 'Scarred Yian Garuga', 'Frostfang Barioth']; T('이벤트 핵심 몬스터도 상대 목록에 있음', EVM.map(n => !D.pairs.some(p => ix[p.m].en === n) && n));
const foes = new Set(D.quests.filter(q => ['story', 'free', 'special'].includes(q.cat) && q.seg && q.ord).flatMap(q => q.goals.filter(x => ix[x.m].large && ix[x.m].hz.length).map(x => q.seg + x.m)));
T('구간의 모든 대형 몬스터를 고를 수 있음', [...foes].map(k => !D.pairs.some(p => p.seg + p.m === k) && k)); T('구간마다 이번 목표 하나', seg.map(s => D.pairs.filter(p => p.seg === s && p.main).length !== 1 && s));
const fst = { MR: { "Raging Brachydios": 164, 'Furious Rajang': 165, 'Stygian Zinogre': 161, 'Gold Rathian': 156, 'Silver Rathalos': 156, 'Savage Deviljho': 145 }, HR: { Behemoth: 83, Deviljho: 55 } };
T('늦게 만나는 몬스터를 앞 구간에 두지 않음', D.quests.filter(q => q.ord && q.cat === 'free' && q.goals.some(g => (fst[q.rank] || {})[ix[g.m].en] > q.ord)).map(q => q.id + q.ko)); T('일반 퀘스트가 있으면 특수 격투장을 대표로 쓰지 않음', D.pairs.filter(p => /특수 격투장/.test(ix[p.q].ko) && D.quests.some(q => q.ord === ix[p.q].ord && q.cat === 'free' && !/특수 격투장/.test(q.ko) && q.goals.some(g => g.m === p.m))).map(p => p.seg + ix[p.m].ko));
T('상대마다 네 무기 조합 4개 이상', D.pairs.flatMap(p => ['ls', 'db', 'sa', 'cb'].map(t => (B.window.MHWB[t][p.seg + p.m] || []).length + (p.main ? 3 : 0) < 4 && t + p.seg + ix[p.m].en)));
T('조합 부위·무기군', all.map(b => (b.w?.type !== b.t || b.arm.map(a => a?.part).join() !== 'head,chest,arms,waist,legs') && b.id));
T('조합에 미래 장비 없음', all.flatMap(b => [b.w, ...b.arm, b.c].map(x => x && !(x.ord < b.p.T) && b.id + ':' + x.en)));
T('월드 조합에 마스터 장비 없음', all.filter(b => b.p.seg[0] === 'W').map(b => (b.w.rar >= 9 || b.arm.some(a => a.rank === 'MR')) && b.id));
T('조합 장식품 슬롯', all.flatMap(b => { const u = {}; return b.d.map(([gi, i, d]) => { const k = gi + '.' + i, z = [b.w, ...b.arm][gi]?.slots[i], r = u[k] || !(z >= ix[d].slot) || b.p.T < 50; u[k] = 1; return r && b.id; }); }));
const cnt = b => { const s = SkillCalc.compute({ weapon: b.w, armor: b.arm, charm: b.c, decos: b.d.map(x => ix[x[2]]) }, db).skills; return n => s.find(x => ix[x.id].en === n)?.lv || 0; };
T('이름과 실제 스킬·무기 일치', all.flatMap(b => { const s = cnt(b); return b.vs.map(v => (v === 'ear' && s('Earplugs') < 3 || v === 'part' && s('Partbreaker') < 2 || v === 'guard' && s('Guard') < 2 || v === 'evade' && s('Evade Window') < 2 && s('Evade Extender') < 2 || v === 'bare' && b.d.length || /^mono/.test(v) && new Set(b.arm.map(a => a.set)).size > 1 || /^(el|st)/.test(v) && !b.w.el.some(e => e[0] === v.slice(2)) || v === 'fast' !== b.w.en.startsWith('Defender')) && b.id + ':' + v); }));
T('같은 상대에 중복 조합 없음', (() => { const u = {}; return all.map(b => { const k = [b.t, b.p.seg, b.p.m, b.w.id, b.arm.map(a => a.id), b.c?.id, JSON.stringify(b.d)].join(); const r = u[k]; u[k] = 1; return r && b.id; }); })());
T('장식품 한두 개만 다른 조합을 따로 세지 않음', (() => { const keep = /^(crit|sharp|evade|guard|ear|part|bare|surv)$/, u = {}; return all.map(b => { if (b.vs.some(v => keep.test(v))) return 0; const k = [b.t, b.p.seg, b.p.m, b.w.id, b.arm.map(a => a.id)].join(), l = u[k] = u[k] || [], dec = b.d.map(x => x[2]); const hit = l.some(o => { const c = o.d.slice(); let n = o.c === b.c ? 0 : 1; dec.forEach(x => { const i = c.indexOf(x); if (i < 0) n++; else c.splice(i, 1); }); return n <= 2; }); l.push({ d: dec, c: b.c }); return hit && b.id; }); })());
T('초과로 낭비되는 장식품 없음', all.map(b => { const s = SkillCalc.compute({ weapon: b.w, armor: b.arm, charm: b.c, decos: b.d.map(x => ix[x[2]]) }, db).skills; return b.d.some(d => { const z = ix[d[2]].sk; return z.length === 1 && s.find(x => x.id === z[0][0]).over >= z[0][1]; }) && b.id; }));
T('화력 추정값 재계산 일치', all.filter((b, i) => i % 7 === 0).map(b => Math.abs(ENG.estimate(b.w, b.arm, b.c, b.d.map(x => ix[x[2]]), ENG.targetOf(b.p.m), b.p.T >= 100) - b.pw) > .02 && b.id));
// ── 랭크 순서
const rkq = q => ix[q].rk?.[0]; T('퀘스트마다 랭크 있음', D.quests.filter(q => ['story', 'free', 'special'].includes(q.cat) && !(q.rk && q.rk[0] > 0 && 'abcdk'.includes(q.rk[1]))).map(q => q.id + q.ko));
T('임무 랭크가 선행 임무보다 낮아지지 않음', story.flatMap(q => (q.pre || []).map(p => rkq(p) > rkq(q.id) && p + '→' + q.id)));
T('등급과 랭크 종류 일치', D.quests.map(q => q.rk && (q.rank === 'MR') !== (q.rk[0] > 1000) && q.id + q.ko));
T('구간 첫 랭크가 뒤로 갈수록 낮아지지 않음', (() => { const f = seg.map(s => Math.min(...D.quests.filter(q => q.seg === s && ['story', 'special'].includes(q.cat)).map(q => q.rk[0]))); return f.map((v, i) => i && f[i - 1] > v && seg[i]); })());
{ const F = D.sets.filter(s => s.free), sk = { 'Recovery Up': 3, 'Marathon Runner': 3, 'Health Boost': 3, 'Divine Blessing': 3 };
  T('가디언α, 수비대α: 5부위와 합계', F.map(s => { const a = ['head', 'chest', 'arms', 'waist', 'legs'].map(p => D.armor.filter(x => x.set === s.id && x.part === p)); const o = a.flat(), r = SkillCalc.compute({ armor: o, decos: [] }, db).skills; return (a.some(x => x.length !== 1) || o.reduce((t, x) => t + x.df[0], 0) !== 250 || o.some(x => x.craft.length || !x.free) || !s.get || r.length !== 4 || r.some(x => x.lv !== sk[ix[x.id].en])) && s.en; }).concat(F.map(s => s.ko).join() !== '수비대α,가디언α' ? ['세트'] : []));
  T('소재 없이 받는 방어구는 빠른 진행에만', D.loadouts.filter(l => l.v !== 'fast' && l.armor.some(i => ix[i].free)).map(l => l.id)); }
T('장비마다 랭크 있음', [...D.weapons, ...D.armor, ...D.charms].map(x => x.ord != null && !(x.rk && x.rk[0] > 0) && x.en));
{ T('특별 임무 강적마다 선행 임무 안내', ['m138','m139','m140','m142','m143','m144','m146'].filter(m => !D.boss.gate[m]));
  T('선행 임무 순서: 라잔 → 진오우거 아종 → 무페토 정찰 → 알바트리온, 흑룡', [['q51601','q51602'],['q51603','q51601'],['q51604','q51603'],['q51605','q51604'],['q51611','q51604'],['q67803','q67802']].filter(([a, b]) => !(ix[a].pre || []).includes(b)).map(x => x.join())); T('흑룡 준비 세팅은 MR 100 기준', D.uni.filter(u => u.band === 'U6' && u.R !== 1100).map(u => u.id));
  T('인도하는 땅 고레벨 호석 랭크', ['Challenger Charm V', 'Attack Charm V'].filter(n => { const c = D.charms.find(x => x.en === n); return c && c.rk[0] < 1070; })); }
T('조합에 랭크가 모자란 장비 없음', all.flatMap(b => [b.w, ...b.arm, b.c].map(x => x && x.rk[0] > b.p.R && b.id + ':' + x.en)));
T('추천에 랭크가 모자란 장비 없음', D.loadouts.filter(l => l.v !== 'final').flatMap(l => [l.weapon, ...l.armor, l.charm].map(i => i && ix[i].rk[0] > (l.id.split('-')[1] === 'I08' ? 1100 : rkq(l.q)) && l.id + ':' + ix[i].en)));
T('나나 장비는 HR 16, 금화룡 장비는 MR 70부터', [D.armor.find(a => a.en === 'Empress Mail β').rk[0] !== 16, !D.sets.filter(s => ix[s.mon]?.en === 'Gold Rathian').some(s => D.armor.some(a => a.set === s.id && a.rk?.[0] >= 1070))]);
T('커뮤니티 자료 형식·주소', D.community.src.map(s => (!/^[ABCD]$/.test(s.g) || !/^https:/.test(s.u) || !s.why || !s.d) && s.t)); T('커뮤니티 자료 참조', [...D.community.steps.flatMap(s => [s.q && !ix[s.q] && s.t, ...s.u.map(u => !D.community.src.some(x => x.u === u) && s.t + u)]), ...D.community.sets.flatMap(s => s.ids.map(i => !ix[i] && i))]);
{ const fs = await import('fs'), app = fs.readFileSync(new URL('../docs/js/app.js', import.meta.url), 'utf8').split('\n').filter(l => !l.trim().startsWith('//')), con = fs.readFileSync(new URL('../docs/js/concepts.js', import.meta.url), 'utf8').split('\n').filter(l => !l.trim().startsWith('//')), htm = fs.readFileSync(new URL('../docs/index.html', import.meta.url), 'utf8').split('\n');
  const own = []; (function walk(x, k) { if (typeof x === 'string') own.push(x); else if (x && typeof x === 'object') Object.keys(x).forEach(y => walk(x[y], y)); })([D.stages, D.W, D.tips, D.farm, D.field, D.loadouts.map(l => l.label), D.community.steps.map(s => s.t), D.community.src.map(s => s.why), D.quests.map(q => q.gate)]);
  T('가운뎃점 없음', [...app, ...con, ...htm, JSON.stringify(D)].filter(l => /[·・]/.test(l)).map(l => l.slice(0, 80))); T('수첩 안내 문체 통일(합니다/하십시오)', [...app, ...con, ...htm, ...own].flatMap(l => l.match(/.{0,12}(?:[가-힣]+(?<!니)다(?=[.!])|하자|쓰자|보자|세요|어요|한다|된다|있다|없다)(?=[.'"<!?\s]|$)/g) || [])); }
// ── 범용 세팅
{ const U = D.uni.map(u => ({ ...u, w0: ix[u.weapon], arm: u.armor.map(a => ix[a]), c: ix[u.charm] })), key = (x, y) => x.w + x.band === y.w + y.band;
  T('범용 세팅: 네 무기 × 7구간 × 3종 이상', ['ls', 'db', 'sa', 'cb'].flatMap(w => ['U1', 'U2', 'U3', 'U4', 'U5', 'U6', 'U7'].map(b => ['basic', 'easy', 'surv'].some(v => !U.some(u => u.w === w && u.band === b && u.v === v)) && w + b)));
  T('범용 세팅: 부위와 무기군', U.map(u => (u.w0?.type !== u.w || u.arm.map(a => a?.part).join() !== 'head,chest,arms,waist,legs') && u.id));
  T('범용 세팅: 그 시점에 만들 수 있는 장비', U.flatMap(u => [u.w0, ...u.arm, u.c].map(x => x && (x.ord > u.T || x.rk[0] > u.R) && u.id + ':' + x.en)));
  T('범용 세팅: 장식품 슬롯', U.flatMap(u => { const z = {}; return u.decos.map(([g, i, d]) => { const k = g + '.' + i, r = z[k] || ![u.weapon, ...u.armor].includes(g) || !(ix[g].slots[i] >= ix[d].slot); z[k] = 1; return r && u.id + k; }); }));
  T('범용 세팅: 화력 비율 요약 일치', U.map(u => { const f = u.fit.map(x => x[1]); return (!f.length || Math.min(...f) !== u.min || Math.abs(f.reduce((a, b) => a + b, 0) / f.length - u.avg) > 1) && u.id; }));
  T('범용 세팅: 화력 우선이 같은 구간에서 가장 낮지 않음', U.filter(u => u.v === 'basic').map(u => U.some(x => key(x, u) && x.v === 'easy' && x.avg + x.min > u.avg + u.min) && u.id));
  T('범용 세팅: 모든 구간에서 몬스터 10종 이상과 비교', U.map(u => u.fit.length < 10 && u.id + u.fit.length));
  T('범용 세팅: 상위부터 체력 증강 Lv3', U.filter(u => u.band !== 'U1').map(u => (SkillCalc.compute({ weapon: u.w0, armor: u.arm, charm: u.c, decos: u.decos.map(x => ix[x[2]]) }, db).skills.find(x => ix[x.id].en === 'Health Boost')?.lv || 0) < 3 && u.id));
  T('범용 세팅: 국내 추천 근거 주소', D.community.uni.map(c => (!c.src.length || c.src.some(s => !/^https:/.test(s[1]))) && c.band));
  T('범용 세팅: 국내 추천이 자료의 부위와 같음', U.filter(u => u.v === 'comm').map(u => { const c = D.community.uni[u.cm]; return (!c || c.band !== u.band || (c.w && c.w !== u.w) || Object.values(c.fix).some(i => !u.armor.includes(i))) && u.id; }));
  T('범용 세팅: 가디언α 진행은 하위, 상위에 네 무기 모두', (z => z.length !== 8 || z.some(u => !['U1', 'U2'].includes(u.band) || !u.w0.en.startsWith('Defender') || u.arm.some(a => !a.en.startsWith('Guardian')) || !D.community.uni[u.cm]?.start) ? [z.length] : [])(U.filter(u => u.v === 'start')));
  T('범용 세팅: 네 무기 7구간에 국내 추천', U.filter(u => u.v === 'comm').length !== 28 ? [U.filter(u => u.v === 'comm').length] : []);
  T('채택률: 분모와 표 수', Object.entries(D.adopt).flatMap(([w, a]) => [Object.keys(D.adopt).length !== 4 && w, ...a.groups.flatMap(g => [g.n > a.src && w + g.t, ...g.rows.map(r => (r[1] > g.n || r[1] < 2 || (r[0] && ix[r[0]]?.type !== w)) && w + g.t + r[0])])])); }
// ── 강적별 전용 세팅
{ const B = D.boss, en = i => ix[i].en, need = { U2: ['Kulve Taroth', 'Behemoth', "Xeno'jiiva"], U4: ['Velkhana', 'Shara Ishvalda'], U5: ["Safi'jiiva", 'Kulve Taroth', 'Raging Brachydios', 'Furious Rajang', 'Scarred Yian Garuga', 'Rajang'], U6: ["Safi'jiiva", 'Alatreon', 'Kulve Taroth', 'Fatalis'], U7: ["Safi'jiiva", 'Alatreon', 'Kulve Taroth', 'Fatalis'] };
  const Z = B.rows.map(r => { const w = ix[r.weapon], a = r.armor.map(x => ix[x]), c = ix[r.charm], s = SkillCalc.compute({ weapon: w, armor: a, charm: c, decos: r.decos.map(d => ix[d[2]]) }, db).skills; return { ...r, w0: w, a0: a, c0: c, lv: id => s.find(x => x.id === id)?.lv || 0 }; });
  T('강적: 구간마다 빠진 핵심 몬스터 없음', Object.keys(need).flatMap(b => need[b].map(n => !B.bands[b].some(m => en(m) === n) && b + n))); T('강적: 7구간 모두 목록 있음', ['U1', 'U2', 'U3', 'U4', 'U5', 'U6', 'U7'].map(b => !(B.bands[b]?.length >= 4) && b));
  T('강적: 네 무기 모두 세팅 있음', Object.keys(B.bands).flatMap(b => B.bands[b].flatMap(m => ['ls', 'db', 'sa', 'cb'].map(w => !Z.some(r => r.w === w && r.band === b && r.m === m) && w + b + en(m)))));
  T('강적: 이벤트 장비 없는 세팅이 항상 있음', Object.keys(B.bands).flatMap(b => B.bands[b].flatMap(m => ['ls', 'db', 'sa', 'cb'].map(w => !Z.some(r => r.w === w && r.band === b && r.m === m && !r.ev?.length) && w + b + en(m)))));
  T('강적: 알바트리온은 얼음속성 무기만', [...Z.filter(r => en(r.m) === 'Alatreon').map(r => (r.w0.hidden || r.w0.el[0][0] !== 'ice') && r.id), ...all.filter(b => ix[b.p.m].en === 'Alatreon').map(b => (b.w.hidden || b.w.el[0][0] !== 'ice') && b.id), ...D.loadouts.filter(l => ix[l.mon].en === 'Alatreon').map(l => ix[l.weapon].el[0][0] !== 'ice' && l.id)]);
  T('강적: 계산 구성은 요구 스킬 충족', Z.filter(r => r.v === 'calc' && B.info[r.m]).flatMap(r => B.info[r.m].need.map(([k, n]) => r.lv(k) < n && r.id + ix[k].ko))); T('강적: 처음 보이는 세팅은 요구 스킬 충족', Z.filter(r => /-1$/.test(r.id) || !Z.some(x => x.w === r.w && x.band === r.band && x.m === r.m && Z.indexOf(x) < Z.indexOf(r))).filter(r => B.info[r.m] && Z.find(x => x.w === r.w && x.band === r.band && x.m === r.m) === r).flatMap(r => B.info[r.m].need.map(([k, n]) => r.lv(k) < n && r.id + ix[k].ko)));
  T('강적: 부위와 무기군', Z.map(r => (r.w0?.type !== r.w || r.a0.map(a => a?.part).join() !== 'head,chest,arms,waist,legs') && r.id));
  T('강적: 그 시점에 만들 수 있는 장비', Z.flatMap(r => [r.w0, ...r.a0, r.c0].map(x => x && (x.ord == null ? !(r.ev || []).includes(x.id) : x.ord >= r.T || x.rk[0] > r.R) && r.id + x.ko)));
  T('강적: 장식품 슬롯', Z.flatMap(r => { const u = {}; return r.decos.map(([g, i, d]) => { const k = g + '.' + i, z = u[k] || ![r.weapon, ...r.armor].includes(g) || !(ix[g].slots[i] >= ix[d].slot); u[k] = 1; return z && r.id + k; }); }));
  T('강적: 이용자 공략에 출처 있음', Z.map(r => r.v === 'src' && (!r.src?.length || r.src.some(s => !/^https:/.test(s[1]))) && r.id)); T('강적: 범용 세팅의 비교 대상에서 제외', D.uni.map(u => u.fit.some(f => ["Safi'jiiva", 'Alatreon', 'Kulve Taroth', 'Fatalis'].includes(en(f[0]))) && u.id)); }
console.log('상대', D.pairs.length, '· 조합', all.length, '· 상대당 무기별 평균', (all.length / D.pairs.length / 4).toFixed(1));
// 보수와 수주 조건 회귀 검사
T('역전 진오우거 이벤트 MR 24', [ix.q66835.rk?.[0] !== 1024 || ix.q66835.ev?.req !== 'MR 24 이상']);
T('맘-타로트, 무페토-지바 보수 구별', ['q50901','q66833','q51605'].map(id => !D.farm.some(f => f.q.includes(id) && !f.alt.length) && id));
T('추천 장식품 퀘스트와 랭크', ['q61606','q61607','q66835','q67815'].map((id,i) => (!D.farm.some(f => f.goal === 'deco' && [...f.q,...f.alt].includes(id)) || rkq(id) !== [50,50,1024,1100][i]) && id));
T('회피 복장 강화는 MR 12부터', [!D.farm.some(f => f.q.includes('q1323') && f.seg[0] === 'I04') || rkq('q1323') !== 1012]);
// 설명문: 첫 줄은 핵심 한 문장, 다음 줄부터는 마침표 없는 짧은 목록
{ const all = [...D.stages.map(s => s.why), ...D.farm.map(f => f.why), ...Object.values(D.boss.info).map(i => i.key)], items = [...all.flatMap(t => t.split('\n').slice(1)), ...D.stages.flatMap(s => [...s.tip.split('\n'), ...s.note]), ...Object.values(D.tips).flatMap(w => Object.values(w).flatMap(t => t.split('\n'))), ...Object.values(D.boss.info).flatMap(i => i.how || [])];
  T('설명문 첫 줄은 핵심 문장', all.map(t => t.split('\n')[0]).filter(s => !/(니다|십시오)\.( \(.+\))?$/.test(s) || s.length > 75)); T('설명문 목록은 마침표 없는 짧은 항목', items.filter(s => /[.]$/.test(s) || s.length > 125 || (s.match(/\*\*/g) || []).length % 2)); }
{ const c = { window: {} }; vm.runInNewContext(fs.readFileSync(new URL('../docs/js/maps.js', import.meta.url), 'utf8'), c); const M = c.window.MHWMAP, F = Object.fromEntries(M.fields.map(f => [f.id, f])), mon = Object.fromEntries(D.monsters.map(m => [m.id, m])), it = Object.fromEntries(D.items.map(i => [i.id, i])), CATS = ['camp', 'plant', 'herb', 'nut', 'mush', 'bug', 'honey', 'web', 'ammo', 'ore', 'bone', 'spec', 'life', 'fish', 'etc'];
  vm.runInNewContext(fs.readFileSync(new URL('../docs/js/map-art.js', import.meta.url), 'utf8'), c);
  const art = c.window.MapArt, exists = id => fs.existsSync(new URL('../docs/art/map/' + id + '.webp', import.meta.url));
  T('월드맵 필드 아이콘과 표식 파일', [...M.fields.map(f => !exists(f.id) && f.id), !exists('markers')]);
  T('월드맵 층별 이미지와 좌표', M.fields.flatMap(f => f.layers.map(l => {
    const k = f.id + '-' + l.id, b = art.layers[k];
    return (!exists(k) || !b || !b.every(Number.isFinite) || b[2] <= 0 || b[3] <= 0) && k;
  })));
  // 환경 생물: 이름과 구역이 모두 있고, 지도 필드의 구역은 지도 자료와 같아야 한다
  const LF = D.items.filter(i => i.life);
  T('환경 생물 98종의 이름, 종류, 구역', LF.length === 98 ? LF.map(i => (!/[가-힣]/.test(i.ko) || !i.life[0] || !Object.keys(i.life[3]).length || (i.life[1] && !i.life[2])) && i.ko) : ['수 ' + LF.length]);
  T('환경 생물 구역이 지도와 일치', LF.flatMap(i => M.fields.filter(f => Object.keys(f.gather).length).map(f => { const a = (i.life[3][f.id] || []).join(), b = Object.keys(f.gather).map(Number).filter(z => (f.gather[z].life || []).some(n => M.items[n][2] === i.id)).sort((x, y) => x - y).join(); return a !== b && `${i.ko} ${f.id} ${a} / ${b}`; })));
  T('채집물 아이콘 할당', M.items.map(([name]) => (!Number.isInteger(art.icons[name]) || art.icons[name] < 0 || art.icons[name] >= 120) && name));

  T('월드맵: 필드 7곳과 층', ['l1:3', 'l2:3', 'l3:3', 'l4:3', 'l5:2', 'l12:2', 'l14:3'].filter(x => F[x.split(':')[0]]?.layers.length !== +x.split(':')[1]));
  T('월드맵: 지점이 지도 안에 있고 구역과 소재가 있음', M.fields.flatMap(f => f.layers.flatMap(l => l.pts.filter(p => !CATS.includes(p[0]) || !l.z[p[3]] || p[1] < l.box[0] - 90 || p[1] > l.box[0] + l.box[2] + 90 || p[2] < l.box[1] - 90 || p[2] > l.box[1] + l.box[3] + 90 || p[4].some(i => !M.items[i])).map(p => [f.id, l.id, ...p]))));
  T('월드맵: 고유 소재 지점은 구역 목록과 일치(불일치 1% 이하)', (() => { let n = 0, b = 0; for (const f of M.fields) for (const l of f.layers) for (const p of l.pts) if (p[4].length === 1) { n++; const g = f.gather[p[3]] || {}; if (!Object.values(g).flat().includes(p[4][0])) b++; } return b / n > .01 ? [b, n] : []; })());
  T('월드맵: 모든 필드에 채집 지점이 있고 식물 지점은 구역 후보가 있음', M.fields.flatMap(f => [...f.layers.filter(l => l.pts.length < 5).map(l => [f.id, l.id, l.pts.length]), ...f.layers.flatMap(l => l.pts.filter(p => p[0] === 'plant' && (!p[4].length || p[4].some(i => !Object.values(f.gather[p[3]] || {}).flat().includes(i)))).map(p => [f.id, l.id, ...p]))]));
  T('월드맵: 소재 연결과 이름', M.items.filter(i => !i[0] || !CATS.includes(i[1]) || i[2] && (it[i[2]]?.ko || it[i[2]]?.en) !== i[0]));
  T('월드맵: 캠프와 서식 구역이 지도에 있음', M.fields.flatMap(f => [...f.camps.filter(c => !f.layers.find(l => l.id === c.layer) || !f.layers.some(l => l.z[c.z])).map(c => [f.id, c.n]), ...Object.entries(f.hab).filter(([m, h]) => !mon[m] || h.flat().some(z => !f.layers.some(l => l.z[z]))).map(x => [f.id, x[0], x[1]])]));
  T('월드맵: 인도하는 땅 지대 6곳 Lv 1부터 7', Object.entries(M.guiding).filter(([k, v]) => Object.keys(v).length !== 7 || Object.values(v).some(a => !Object.keys(a).length || Object.keys(a).some(m => !mon[m]))).map(x => x[0]).concat(Object.keys(M.guiding).length === 6 ? [] : ['지대 수']));
  T('월드맵: 하위와 상위에 없는 랭크 자료', ['l12', 'l14'].filter(l => D.quests.some(q => q.loc === l && q.rank !== 'MR')).concat(Object.values(F.l5.gather).some(g => g.LR) ? ['l5'] : []));
  T('월드맵 문구에 가운뎃점 없음', [/[\u00b7\u30fb]/.test(fs.readFileSync(new URL('../docs/js/map.js', import.meta.url), 'utf8'))]); }
{ const c = { window: {} }; vm.runInNewContext(fs.readFileSync(new URL('../docs/js/layered-data.js', import.meta.url), 'utf8'), c); const Y = c.window.MHWLAY, L = Y.list, src = JSON.parse(fs.readFileSync(new URL('../source/layered.json', import.meta.url), 'utf8')).list, cnt = g => L.filter(o => o.g === g).length;
  T('덧입기: 월드 115종과 아이스본 154종 누락 없음', [L.length !== 269 && L.length, L.filter(o => o.g[0] === 'w').length !== 115, new Set(L.map(o => o.ja)).size !== 269, src.length !== L.length, src.filter(o => o.kv === 'game').length !== 267]);
  T('덧입기: 월드에서 아이스본 순서로 묶음', [L.map(o => o.g).filter((g, i, a) => g !== a[i - 1]).join() !== 'w-gear,w-ev,w-fest,w-col,w-dlc,i-story,i-gear,i-ev,i-fest,i-col,i-dlc']);
  T('덧입기: 한국어 이름과 부위 이름', L.flatMap(o => [!o.ko && o.ja, ...Object.entries(o.p).map(([p, a]) => (ix[a]?.part !== p || !ix[a].ko) && o.ko + p)]));
  T('덧입기: 방어구 의상은 부위와 소재, 랭크, 조사 포인트가 있음', L.filter(o => o.g.slice(2) === 'gear').map(o => (!Object.keys(o.p).length || !o.m.length || !o.rk || !(o.rp > 0)) && o.ko));
  T('덧입기: 소재와 퀘스트 연결', L.flatMap(o => [...o.m, ...(o.alt || [])].filter(m => !(m[1] > 0) || !ix[m[0]]?.src?.length).concat(o.q.filter(q => !ix[q]))));
  const add = JSON.parse(fs.readFileSync(new URL('../source/item_sources.json', import.meta.url), 'utf8')), byKo = Object.fromEntries(D.items.map(i => [i.ko || i.ja, i])), use = new Set(L.flatMap(o => [...o.m, ...(o.alt || [])].map(m => m[0])));
  T('소재: 입수처가 빈 소재 없음', D.items.flatMap(i => [!i.src.length && i.ko, i.src.some(s => s[0] === 'q' ? !ix[s[1]] || !(s[3] > 0 || s[3] === null) : 'et'.includes(s[0]) && (!s[1] || /지대별 상세 미확인|[\u00b7\u30fb]/.test(s[1]))) && i.ko]));
  T('소재: 보충한 입수처는 근거가 있고 자료와 같음', [...Object.entries(add.fill), ...add.add.map(a => [a.ko || a.ja, a])].map(([k, a]) => (!a.ev.length || a.src.some(s => !(/확률 미확인/.test(s[1]) && byKo[k]?.src.some(z => z[0] === 'm')) && !byKo[k]?.src.some(z => z[0] === s[0] && z[1] === s[1] && (s[0] !== 'q' || s[3] == null || z[3] === s[3])))) && k));
  T('소재: 덧입기 전용 소재는 덧입기에 쓰임', D.items.filter(i => +i.id.slice(1) > 1000 && +i.id.slice(1) < 2000 && !use.has(i.id)).map(i => i.ko));
  T('소재: 축제 티켓은 축제 기간과 마카연금을 함께 안내', add.add.concat(Object.entries(add.fill).map(([ko, a]) => ({ ko, ...a }))).filter(a => a.src.some(s => /축제【/.test(s[1]))).map((a, i, l) => (l.length !== 15 || !a.src.some(s => /^마카연금/.test(s[1]))) && a.ko));
  T('덧입기: 출처와 불일치 표시', L.map(o => ((!o.gw && !o.g8 && o.kv !== 'game') || (o.chk === 'diff') !== !!o.alt || !!o.alt !== !!o.altsrc) && o.ko));
  const proof = JSON.parse(fs.readFileSync(new URL('../source/layered-proof.json', import.meta.url), 'utf8'));
  const ids = proof.flatMap(o => o.ids);
  T('덧입기: 게임 문구 1207개와 PS4 전용 의상 2종', [proof.length !== L.length, ids.length !== 1207, new Set(ids).size !== ids.length, proof.filter(o => !o.ids.length).map(o => o.ko).join() !== '에일로이,바누크', ...proof.map((o,i) => (o.ja !== L[i]?.ja || o.ko !== L[i]?.ko || o.ja !== src[i]?.ja) && o.ja)]);
  T('덧입기: 착용 이미지 269종', [new Set(proof.map(o => o.photo)).size !== L.length, ...proof.map((o,i) => (!o.photo.startsWith('https://') || o.photo !== L[i].photo) && o.ko)]);
  T('덧입기 문구에 가운뎃점 없음', [/[\u00b7\u30fb]/.test(fs.readFileSync(new URL('../docs/js/layered.js', import.meta.url), 'utf8')), ...L.map(o => /[\u00b7]/.test((o.ko || '') + (o.note || '')) && o.ko)]); }
T('세팅 검증 결과 페이지와 CSV가 지금 세팅과 일치', [spawnSync(process.execPath, [fileURLToPath(new URL('../tools/trial.cjs', import.meta.url))], { stdio: 'ignore' }).status !== 0 && 'node tools/trial.cjs --write 필요']);
T('구형 Safari가 읽지 못하는 정규식 없음', fs.readdirSync(new URL('../docs/js/', import.meta.url)).filter(f => f.endsWith('.js') && /\(\?<[=!]/.test(fs.readFileSync(new URL('../docs/js/' + f, import.meta.url), 'utf8'))));
T('몬스터 이름의 줄표 표기 통일', ['tools/editorial.py', 'source/community.json', 'source/boss.json'].filter(f => /[가-힣]−[가-힣]|무페토 지바|맘 타로트|제노 지바/.test(fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8'))));
// ── 원자료 대조에서 고친 항목이 되돌아가지 않게 한다
{ const rd = f => fs.readFileSync(new URL(f, import.meta.url), 'utf8'), ids = JSON.parse(rd('../source/item_ids.json')), byEn = Object.fromEntries(D.items.map(i => [i.en, i.id])), so = s => s.map(String).sort(), ko = (k, n) => D[k].find(x => x.ko === n);
  T('소재 번호가 바뀌지 않음(저장한 목표와 링크)', Object.entries(ids).map(([en, id]) => byEn[en] !== id && en + byEn[en]));
  T('HR 16부터 받는 퀘스트가 앞 구간에 없음', D.quests.filter(q => q.rank === 'HR' && q.rk?.[0] >= 16 && ['W05', 'W06', 'W07'].includes(q.seg)).map(q => q.id + q.ko));
  T('예리도 눈금 합계', D.weapons.map(w => w.sharp && (s => s % 50 || s < 250 || s > 400)(w.sharp.reduce((a, b) => a + b, 0)) && w.ko + w.sharp));
  T('한국어 이름이 없는 장비, 스킬, 소재 없음', ['skills', 'bonuses', 'charms', 'decos', 'weapons', 'armor', 'sets', 'items'].flatMap(k => D[k].filter(x => !x.ko && !x.ja).map(x => k + ' ' + x.en)));
  T('스킬 설명은 한국어', D.skills.flatMap(s => s.lv.map(v => v && !/[가-힣]/.test(v) && s.en)));
  T('같은 이름의 호석 없음', (() => { const u = {}; return D.charms.map(c => { const r = u[c.ko]; u[c.ko] = 1; return r && c.ko; }); })());
  T('고친 값 유지: 방풍의 호석Ⅴ 소재, 안쟈나프 약점', [!JSON.stringify(ko('charms', '방풍의 호석Ⅴ').craft).includes('",3]'), ko('monsters', '안쟈나프').weak[0].el.join() !== '0,3,2,2,1']);
  T('대형 몬스터 상태 이상, 함정 값', D.monsters.filter(m => m.large).map(m => (!m.sta || [0, 1, 2].some(i => !!m.sta['t' + i] !== m.traps[i])) && m.ko));
  { const hb = JSON.parse(rd('../source/habitat.json')).list, big = D.monsters.filter(m => m.large), none = big.filter(m => !m.hab.length && !D.quests.some(q => q.cat !== 'arena' && q.loc && q.goals.some(g => g.m === m.id)));
    T('출현 필드: 대형 몬스터 모두 사냥터가 있음', none.map(m => m.ko).concat(Object.keys(hb).filter(n => !big.some(m => m.en === n)), Object.values(hb).length < 63 ? ['자료 수'] : []));
    T('휴식처: 미확인과 값이 섞이지 않음', big.flatMap(m => m.hab.filter(h => !h[2] !== !h[1].length).map(h => m.ko + h)).concat(big.flatMap(m => m.hab).filter(h => h[2] >= 2).length < 100 ? ['대조한 값 수'] : [])); }
  T('고친 값 유지: 다이버스노, 아르테미스 부위 이름', [D.armor.find(a => a.en === "Diver's Mask α").dx !== 84, ...['헤드', '메일', '가드', '코일', '그리브'].map(p => !ko('armor', 'EX아르테미스' + p + 'α') && p)]);
  T('마스터 소형 몬스터 갈무리와 추가 소재에 확률이 있음', [['랑고스타의 예리날개', 65], ['가우시카의 뿔', 70], ['가스토돈의 중갑각', 65], ['난휘룡의 중금미각', 97], ['금색 용신옥', 5], ['빙룡의 중갑각', 28], ['나찰의 금강뿔', 30]].map(([k, p]) => !ko('items', k).src.some(s => s[0] === 'm' && s[2] === 'MR' && s[5] === p) && k));
  T('같은 입수처가 두 번 실리지 않음', D.items.flatMap(i => { const u = new Set(); return i.src.filter(s => s[0] === 'm').map(s => { const k = s.join(); if (u.has(k)) return i.ko + k; u.add(k); }); }));
  T('확률이 0인 입수처 없음', D.items.flatMap(i => i.src.filter(s => s[0] === 'm' && !(s[5] > 0)).map(s => i.ko + s.join())));
  T('분노 정보: 레셴, 고대 레셴, 조라-마그다라오스를 뺀 대형 몬스터', D.monsters.filter(m => m.large).map(m => m.rage ? m.rage.some(r => r.length !== 5 || !(r[4] > 0)) && m.ko : !/^(레셴|고대 레셴|조라-마그다라오스)$/.test(m.ko) && m.ko));
  T('아이스본 육질 값: 27종, 열 개수', [D.monsters.filter(m => m.hx).length !== 27, ...D.monsters.flatMap(m => (m.hx || []).filter(z => z.length !== 10 || !z[0]).map(() => m.ko))]);
  T('납품 의뢰 67건: 재료가 모두 이어지고 덧입기 재료 고친 값 유지', [D.deliv.length !== 67, ...D.deliv.map(d => (!d[2].length || d[2].some(m => !ix[m[0]] || !(m[1] > 0))) && d[0]), ...JSON.parse(rd('../source/layered.json')).list?.filter?.(y => (y.ko === '새벽무사【적】' && y.rp !== 3000) || (y.ko === '새벽무사【예】' && y.rp !== 4000) || (y.ko === '브리게이드' && !y.mats.some(m => m.i === 'i339' && m.n === 5))).map(y => y.ko) || []]);
  { const f = read => Object.entries(read).map(([q, w]) => { const r = D.quests.find(x => x.id === q).x[4].filter(r => r[0] === w[0]).map(r => r[1] + ':' + r[4]).sort().join(); return r !== w[1] && q + ' ' + r; }); T('같은 몬스터가 여러 마리인 임무의 배율을 마리마다 구분', f({ q67105: ['m17', '1012:1.04,484:0.94,682:0.7'], q50910: ['m51', '11700:3.8,900:0.5'], q67103: ['m30', '3990:3.6,5160:4.7'] })); }
  T('퀘스트 제한 시간, 실패 조건, 인원별 체력', [D.quests.filter(q => q.x).length !== 516 && '건수', ...D.quests.filter(q => q.x).map(q => (!(q.x[0] >= 15 && q.x[0] <= 60) || ![1, 2, 4].includes(q.x[1]) || q.x[4].some(r => r.length !== 14 || !r.slice(4).every(v => v > 0) || r[7] < r[5] || r[8] < r[7] || r[10] < r[9] || r[12] < r[11] || !ix[r[0]] || !(r[1] > 0 && r[2] >= r[1] && r[3] >= r[2]))) && q.ko)]);
  { const g = {}; D.items.forEach(i => i.src.forEach(s => { if (s[0] === 'q') (g[s[1]] = g[s[1]] || []).push(s); })); const F = JSON.parse(fs.readFileSync(new URL('../source/quest_rewards_full.json', import.meta.url), 'utf8')).quests;
    T('임무 보수: 확률 칸 합계가 100%', Object.entries(F).flatMap(([k, v]) => { const L = g[k] || [], z = L.reduce((a, s) => a + s[3], 0); return [L.length !== v.r.length && k + '칸', z % 100 && k + ' ' + z, L.length && !L.some(s => s[3] === 100) && k + '확정']; }));
    T('임무 보급물자와 랭크 포인트', D.quests.flatMap(q => F[q.id] ? [!(q.hrp >= 0) && q.id, !D.box[q.bx] && q.id, D.box[q.bx]?.some(s => !ix[s[0]] || !(s[1] > 0 && s[2] > 0)) && q.id] : [q.bx != null && q.id])); }
  { const g = {}; D.items.forEach(i => i.src.forEach(s => { if (s[0] === 'm') { const k = s.slice(1, 4).join('/'); g[k] = (g[k] || 0) + s[5]; } }));
    T('몬스터 소재표: 조건별 확률 합계가 100%', Object.entries(g).filter(([k, v]) => v !== 100 && !/최고\)$/.test(k) && !(v === 200 && /외투 파괴$/.test(k))).map(([k, v]) => k + ' ' + v));
    T('눈 파괴와 양쪽 뿔 파괴를 뿔 파괴와 구분', [['흑룡의 사안', '눈 파괴'], ['멸진룡의 보옥', '양쪽 뿔 파괴'], ['환조룡옥', '갈무리/포획']].map(([k, c]) => !ko('items', k).src.some(s => s[3] === c) && k)); }
  T('격투대회와 챌린지의 확정 보수는 100%', [['디노코인', 'q3073'], ['쿠루루코인', 'q3001'], ['격투왕코인', 'q63001'], ['영웅왕코인', 'q63073']].map(([k, q]) => !ko('items', k).src.some(s => s[0] === 'q' && s[1] === q && s[3] === 100) && k));
  T('마스터 랭크 광석과 뼈: 채집점과 확률', ['엘트라이트광석', '완강한 중골', '멜랑주광석', '그라시스메탈', '얼어붙은 빙골'].map(k => !ko('items', k).src.some(s => s[0] === 'l' && s[2] === 'MR' && s[5] && s[6] > 0) && k));
  T('동료 탐험대 보수: 필드, 난이도, 확률', D.items.flatMap(i => i.src.filter(s => s[0] === 'p' && !(ix[s[1]] && s[3] <= s[4] && s[5] > 0 && s[6] > 0 && s[6] <= 100)).map(s => i.ko + s)).concat(D.items.filter(i => i.src.some(s => s[0] === 'p')).length < 300 && '아이템 수'));
  T('콜라보 방어구 35부위의 제작 소재', D.armor.filter(a => /^(Ryu|Sakura|게롤트|시리) |^EX(레온|클레어)/.test(a.ko)).map(a => a.craft.length !== 4 && a.ko));
  T('아이템 레어도와 매각가 빈칸 없음', D.items.filter(i => i.src.some(s => 'mql'.includes(s[0])) && i.rar == null && !/^(에일로이 티켓|노라 부족 의용병의 증표)$/.test(i.ko)).map(i => i.ko));
  T('육산호의 대지에서만 나는 소재로 만드는 장비는 HR 6부터', ['공격의 호석Ⅰ', '흑강의태도Ⅰ', '하이메탈헬름'].map((n, i) => { const x = [...D.charms, ...D.weapons, ...D.armor].find(y => y.ko === n); return x.rk[0] < (i === 2 ? 5 : 6) && n + x.rk; }));
  T('무기 비용과 발생 조건: 가공점에서 만드는 무기 전부', [D.weapons.filter(w => w.cond).length < 640 && '조건 수', ...D.weapons.map(w => (((w.craft.create || w.craft.upgrade) && w.cat !== 'Kulve' && !(w.cost > 0)) || (w.cond || []).some(c => !ix[c[1]])) && w.ko)]);
  T('무기는 발생 조건의 임무보다 먼저 해금되지 않음', D.weapons.filter(w => w.ord != null && w.cond).map(w => w.cond.some(c => c[0] === 'q' && (ix[c[1]].ord > w.ord || ix[c[1]].rk[0] > w.rk[0])) && w.ko));
  T('고친 값 유지: 흑강의태도Ⅰ, 비룡도【창】의 발생 조건', [['흑강의태도Ⅰ', '이상한 나라의 여왕', 12], ['비룡도【창】', '결말의 땅', 15]].map(([n, q, r]) => { const w = ko('weapons', n); return !(w.cond.some(c => ix[c[1]].ko === q) && w.rk[0] >= r) && n; }));
  T('식사 스킬 56종: 계통마다 2개, 4개, 6개 하나씩', [D.meal.skills.length !== 56, ...Object.keys(D.meal.foods).map(f => (D.meal.skills.filter(x => x[1] === f).map(x => x[2]).sort().join() !== '2,4,6' || Object.values(D.meal.foods[f]).some(a => a.length !== 6)) && f)]);
  T('현상금 184건: 횟수, 포인트, 보수', [D.bounty.length !== 184, ...D.bounty.map(b => (!(b[3] > 0 && b[4] > 0) || !b[5].length || b[5].some(r => !(r[1] > 0) || (/^i\d/.test(r[0]) && !ix[r[0]])) || (b[6] && !ix[b[6]].life)) && b[1])]);
  T('조합 개수가 비어 있지 않음', D.mix.map(m => !(m[3] > 0) && m.join()));
  T('마카연금: 결과물 236종이 아이템과 장식품에 적힌 값과 같음', [D.meld.out.length !== 236, D.meld.mat.length !== 357, ...D.meld.out.map(o => { const x = ix[o[0]], a = x && (x.meld || (x.src || []).filter(s => s[0] === 'a').map(s => s.slice(1))[0]); return !(a ? a[0] === o[1] && a[1] === o[2] : o[0] === '눈사람') && o.join(); }), ...D.meld.mat.map(m => (!ix[m[0]] || m[1].some(v => !(v[0] > 0) || !D.meld.lists[v[1]])) && m[0])]);
  T('동반자 장비와 치장품', [D.cat.weapons.length !== 138, D.cat.armor.length !== 276, D.pend.length !== 183, ...D.cat.weapons.map(w => !(w[1] > 0 && w[2] > 0) && w[0]), ...D.cat.armor.map(a => (!(a[2] > 0) || a[3].length !== 5 || a[3].some(v => !Number.isInteger(v))) && a[0]), ...D.pend.flatMap(p => p[1].map(m => (!ix[m[0]] || !(m[1] > 0)) && p[0]))]);
  T('특수 장비 20종: 입수와 강화 조건', D.tools.flatMap(t => [!t.q && !t.how && t.ko + ' 입수', !ix[t.uq] && t.ko + ' 강화', t.q && !ix[t.q] && t.ko + ' 퀘스트', !(t.dur && t.re && t.fx.length) && t.ko + ' 수치', !t.slots.length !== (t.type === 'booster') && t.ko + ' 슬롯', [t.give, t.ugive].some(g => g && g.mats.some(c => !ix[c[0]])) && t.ko + ' 납품'].filter(Boolean)).concat(D.tools.length !== 20 && '수 ' + D.tools.length));
  { const rt = D.decos.filter(d => d.rate); T('장식품 감정 확률: 구슬별 합계', [0, 1, 2, 3, 4, 5, 6].map(i => { const t = rt.reduce((n, d) => n + d.rate[i], 0); return Math.abs(t - 100) > 1 && '구슬 ' + i + ' ' + t.toFixed(2); }).concat(D.decos.filter(d => d.slot === 4 && d.rate && d.rate.slice(0, 4).some(Number)).map(d => d.ko), rt.length < 396 && '확률 수 ' + rt.length)); }
  T('용봉력 값과 장식품 이름 숫자', D.weapons.map(w => w.seal && !['low', 'average', 'high'].includes(w.seal) && w.ko).concat(D.decos.map(d => /[０-９]/.test(d.ko) && d.ko), D.weapons.filter(w => w.seal).length !== 135 && '용봉력 무기 수'));
  T('나나-테스카토리 마스터 장비는 MR 50부터', D.weapons.concat(D.armor).filter(x => /^혼염의 .*-(염비|멸진)$|^EX엠프리스/.test(x.ko)).map(x => !(x.rk && x.rk[0] >= 1050) && x.ko + ' ' + x.rk));
  T('고친 값 유지: 봉인된 구슬 24%, 보수금', [!ko('items', '봉인된 구슬').src.some(s => s[1] === 'q67819' && s[3] === 24), D.quests.find(q => q.id === 'q67832').zenny !== 28800]);
  T('커스텀 강화 후 방어력은 강화 최대보다 높음', D.armor.map(a => a.dx && a.dx <= a.df[1] && a.ko).concat(D.armor.filter(a => a.dx).length < 1670 && '값 부족'));
  T('따로 넣은 장비는 받는 방법이나 짝이 있음', D.sets.filter(s => s.x).map(s => !s.get && !s.twin && !D.armor.some(a => a.set === s.id && a.craft.length) && s.ko));
  T('여성, 남성 전용 짝은 성능이 같음', D.armor.filter(a => a.twin).map(a => { const b = ix[a.twin]; return (!b || JSON.stringify([a.part, a.rar, a.slots, so(a.sk), a.df, a.res]) !== JSON.stringify([b.part, b.rar, b.slots, so(b.sk), b.df, b.res])) && a.ko; }));
  const files = fs.readdirSync(new URL('../docs/js/', import.meta.url)).filter(f => /^(hunt-road|timeline|map|layered|trial|icons|fx|hangul)\.js$/.test(f));
  T('모든 화면 문구에 가운뎃점 없음', files.flatMap(f => rd('../docs/js/' + f).split('\n').filter(l => !l.trim().startsWith('//') && !/replace\(\/\[/.test(l) && /[\u00b7\u30fb]/.test(l)).map(l => f + l.slice(0, 60))));
  T('움직임은 「동작 줄이기」를 지킴', [!/^\/\*[^]*?\*\/\s*@media\(prefers-reduced-motion:no-preference\)\{[^]*\}\s*$/.test(rd('../docs/css/motion.css'))]);
  { const c = rd('../docs/css/fx.css'), i = c.indexOf('@media(prefers-reduced-motion:no-preference)'); T('새 화면 동작도 「동작 줄이기」를 지킴', [i < 0 || /transition|animation|@keyframes/.test(c.slice(0, i))]); } }
{ const rd = f => fs.readFileSync(new URL(f, import.meta.url), 'utf8'), head = rd('../source/item_base.csv').split(/\r?\n/).slice(1).filter(Boolean).map(l => (/^\d+,(?:"((?:[^"]|"")*)"|([^,]*))/.exec(l) || []).slice(1).find(v => v !== undefined)), en = new Set(D.items.map(i => i.en)), ix = Object.fromEntries(D.items.map(i => [i.id, i])), xi = JSON.parse(rd('../source/item_extra.json'));
  T('고친 값 유지: 무페토-지바 파괴 후 앞발과 뒷발의 속성 육질', [['앞다리', 20], ['앞발', 10], ['뒷다리', 20], ['뒷발', 15]].map(([p, v]) => { const z = D.monsters.find(m => m.ko === '무페토-지바').hz.find(z => z[0] === p + ' (파괴 후)'); return !(z && z.slice(4, 9).every(x => x === v)) && p; }));
  T('원문 대조율: 일치가 전체를 넘지 않고, 남은 차이에는 이유가 있음', D.cover.list.map(x => (!(x[1] > 0 && x[1] <= x[2]) || (x[1] < x[2] && !x[3])) && x[0]));
  T('육질이 없는 몬스터 없음', D.monsters.map(m => (!m.hz || !m.hz.length || m.hz.some(z => z.length !== 10 || z.slice(1).some(v => !Number.isInteger(v)))) && m.ko));
  const noKo = ['Watcher Lens', 'Nora Brave Trophy']; // PS4 한정 콜라보 소재. 한국어 이름을 확인하지 못함
  T('아이템 명부에 빠진 아이템 없음', head.filter(x => x && !en.has(x) && !noKo.includes(x)));
  T('조합 목록: 101건이 모두 이어지고 입수처에도 실림', [D.mix.length !== 101, ...D.mix.map(m => (!ix[m[0]] || !ix[m[1]] || (m[2] && !ix[m[2]]) || !(m[3] === null || m[3] > 0) || !ix[m[0]].src.some(s => s[0] === 'c')) && m.join())]);
  T('마카연금 재료 수치가 자료와 같음', [...Object.entries(xi.meld).map(([k, v]) => !D.items.find(i => i.en === k)?.src.some(s => s[0] === 'a' && s[1] === v[0] && s[2] === v[1]) && k), ...Object.entries(xi.meldDeco).map(([k, v]) => D.decos.find(d => d.ko === k)?.meld?.join() !== v.join() && k)]); }
{ const rd = f => fs.readFileSync(new URL(f, import.meta.url), 'utf8'), w = {}; for (const f of ['layered-data', 'guide-art', 'forge', 'art']) new Function('window', rd('../docs/js/' + f + '.js'))(w);
  const Y = w.MHWLAY, by = Object.fromEntries(Y.list.map(o => [o.id, o])), src = JSON.parse(rd('../source/guide-art.json')), look = JSON.parse(rd('../source/gear_look.json')), direct = new Set(Y.list.map(o => o.set).filter(Boolean)), low = {};
  T('전신 사진 연결: 세트 358종, 근거와 같음', [direct.size + Object.keys(Y.look).length !== 358 && direct.size + Object.keys(Y.look).length, ...Object.entries(look).map(([s, v]) => (!Y.look[s] || direct.has(s) || by[Y.look[s][0]]?.ja !== v.ja || (v.by === 'art' ? !(v.diff < 1.5) || Y.look[s][1] !== 1 : Y.look[s][1] !== 2)) && v.ko)]);
  Object.entries(src).forEach(([k, v]) => (low[v.toLowerCase()] ||= new Set()).add(v)); T('그림 원본 이름이 대소문자만 다른 것끼리 덮어쓰지 않음', Object.values(low).filter(s => s.size > 1).map(s => [...s].join()));
  T('그림이 바뀌었던 방어구 3종', [JSON.stringify(w.GuideArt.a194) !== JSON.stringify(w.GuideArt.a189) && '본헬름β', JSON.stringify(w.GuideArt.a318) !== JSON.stringify(w.GuideArt.a86) && '쟈나프암α', w.GuideArt.a592 && '크샤나페이르β']);
  const has = f => fs.existsSync(new URL('../docs/art/' + f + '.webp', import.meta.url)); T('상세 창 그림 파일이 모두 있음', [...new Set([...Object.values(w.Forge).map(v => 'forge' + v[0]), ...Object.values(w.HuntArt.ids).map(v => v[0]), ...Object.values(w.GuideArt).map(v => v[0])])].map(f => !has(f) && f)); }
console.log(`\n${n - bad}/${n} 통과 · 세팅 ${D.loadouts.length}개`); process.exit(bad ? 1 : 0);
