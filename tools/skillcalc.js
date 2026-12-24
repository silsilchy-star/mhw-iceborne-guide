// 스킬 합산 규칙. 사이트(docs/js/calc.js)와 세팅 생성기가 같은 파일을 쓴다.
(function (root) {
  // build: {weapon, armor:[5], charm, decos:[id]}, db: {S:skill map, B:bonus map}
  function compute(b, db) {
    var parts = {}, pieces = {}, order = [];
    function add(id, lv, from) { if (!parts[id]) { parts[id] = []; order.push(id); } parts[id].push([from, lv]); }
    function piece(bid) { if (bid) pieces[bid] = (pieces[bid] || 0) + 1; }
    (b.armor || []).forEach(function (a) { if (!a) return; a.sk.forEach(function (s) { add(s[0], s[1], a.id); }); piece(a.bonus); });
    if (b.charm) b.charm.sk.forEach(function (s) { add(s[0], s[1], b.charm.id); });
    (b.decos || []).forEach(function (d) { if (d) d.sk.forEach(function (s) { add(s[0], s[1], d.id); }); });
    if (b.weapon) { piece(b.weapon.bonus); if (b.weapon.skset) add(b.weapon.skset, 1, b.weapon.id); }
    var sets = [], unlock = {};
    Object.keys(pieces).forEach(function (bid) {
      var bo = db.B[bid]; sets.push({ id: bid, n: pieces[bid], eff: bo.eff.map(function (e) { return { skill: e[0], need: e[1], on: pieces[bid] >= e[1] }; }) });
      bo.eff.forEach(function (e) { if (pieces[bid] >= e[1]) { add(e[0], 1, bid); } });
    });
    order.forEach(function (id) { var s = db.S[id]; if (s.unlocks) unlock[s.unlocks] = 1; if (s.en === 'Inheritance') unlock['*'] = 1; });
    var skills = order.map(function (id) {
      var s = db.S[id], sum = parts[id].reduce(function (t, p) { return t + p[1]; }, 0);
      var cap = s.max + ((unlock[id] || unlock['*']) ? s.secret : 0);
      return { id: id, sum: sum, cap: cap, lv: Math.min(sum, cap), over: Math.max(0, sum - cap), from: parts[id], unlocked: cap > s.max };
    });
    return { skills: skills, sets: sets };
  }
  function slotList(b) { // 슬롯 순서: 무기 → 머리·몸통·팔·허리·다리
    var out = []; [b.weapon].concat(b.armor || []).forEach(function (g) { if (g) g.slots.forEach(function (z, i) { out.push({ g: g.id, i: i, size: z }); }); }); return out;
  }
  root.SkillCalc = { compute: compute, slotList: slotList };
})(typeof window !== 'undefined' ? window : globalThis);
