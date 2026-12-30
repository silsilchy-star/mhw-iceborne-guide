// 게임 이미지가 없으면 기존 수첩 도형을 표시한다.
(function () {
  var s = function (p, o) { o = o || {}; return '<svg viewBox="0 0 48 48" aria-hidden="true" focusable="false" class="ic ' + (o.c || '') + '" fill="none" stroke="currentColor" stroke-width="' + (o.w || 3) + '" stroke-linecap="round" stroke-linejoin="round">' + p + '</svg>'; };
  var f = 'fill="currentColor" stroke="none"';
  var W = {
    ls: '<path d="M6 41C18 37 34 22 42 6c-1 0-3 1-4 2C27 14 13 27 7 37z" ' + f + '/><path d="M14 27l8 8"/><path d="M4 30c5 1 9 5 11 11" stroke-width="2.5"/>',
    db: '<path d="M8 6l4 1 21 24-5 5L7 11zM40 6l-4 1-21 24 5 5 21-25z" ' + f + '/><path d="M12 30l7 8M36 30l-7 8M15 36l-6 6M33 36l6 6"/>',
    sa: '<path d="M10 42L32 14"/><path d="M24 8c8-6 18-2 19 8-5-3-9-3-13 1z" ' + f + '/><path d="M20 22L6 19l3 9 9 4z" ' + f + '/><circle cx="27" cy="20" r="3.5" fill="var(--paper,#fff)"/>',
    cb: '<path d="M24 5l15 6v13c0 9-7 15-15 19C16 39 9 33 9 24V11z"/><path d="M24 12l3 5v13h-6V17z" ' + f + '/><path d="M17 31h14M24 31v5"/>'
  };
  var K = { // 몬스터 분류
    fly: '<path d="M24 20C18 8 8 7 3 11c6 2 7 7 8 13 4-2 7-1 9 2 1 7 1 12 4 17 3-5 3-10 4-17 2-3 5-4 9-2 1-6 2-11 8-13-5-4-15-3-21 9z" ' + f + '/>',
    brute: '<path d="M4 26c3-11 10-15 18-14l4-6 3 6c9 2 14 9 15 20-5-5-9-6-13-5l2 13h-6l-3-11h-7l-4 11H7l2-13z" ' + f + '/><circle cx="14" cy="20" r="2" fill="var(--paper,#fff)" stroke="none"/>',
    fang: '<path d="M4 18c4-6 9-8 14-7l3-6 4 7c9 0 15 5 19 14-5-2-7-1-8 2l2 14h-5l-4-10H18l-5 10H8l3-14c-4 0-6-3-7-10z" ' + f + '/><path d="M8 24l3 5 2-5" stroke="var(--paper,#fff)" stroke-width="2"/>',
    bird: '<path d="M4 16l12-3c2-6 7-8 12-6l-3 4c6 2 8 7 8 12l11 6-13 3-4 11h-4l1-10c-7 0-11-5-10-13z" ' + f + '/><circle cx="20" cy="14" r="2" fill="var(--paper,#fff)" stroke="none"/>',
    fish: '<path d="M3 26c8-11 22-13 32-4l9-7-2 11 2 11-9-6C25 40 11 38 3 26z" ' + f + '/><path d="M18 17l4-9 6 10" ' + f + '/><circle cx="12" cy="24" r="2" fill="var(--paper,#fff)" stroke="none"/>',
    elder: '<path d="M24 4l4 9 12-5-5 12 9 4-9 4 5 12-12-5-4 9-4-9-12 5 5-12-9-4 9-4L8 8l12 5z" ' + f + '/><circle cx="24" cy="24" r="6" fill="var(--paper,#fff)" stroke="none"/><path d="M24 20v8" stroke-width="2.5"/>',
    beast: '<path d="M8 20C6 11 9 6 13 5c0 5 2 7 5 8h12c3-1 5-3 5-8 4 1 7 6 5 15 1 12-6 22-16 23C14 42 7 32 8 20z" ' + f + '/><path d="M16 24l5 2M32 24l-5 2M18 34c4-3 8-3 12 0" stroke="var(--paper,#fff)" stroke-width="2.5"/>',
    small: '<ellipse cx="24" cy="31" rx="9" ry="8" ' + f + '/><circle cx="10" cy="21" r="4.5" ' + f + '/><circle cx="19" cy="12" r="4.5" ' + f + '/><circle cx="30" cy="12" r="4.5" ' + f + '/><circle cx="38" cy="21" r="4.5" ' + f + '/>'
  };
  var cls = {}; var put = function (k, a) { a.split(',').forEach(function (n) { cls[n] = k; }); };
  put('fly', "Rathian,Pink Rathian,Gold Rathian,Rathalos,Azure Rathalos,Silver Rathalos,Diablos,Black Diablos,Paolumu,Nightshade Paolumu,Legiana,Shrieking Legiana,Bazelgeuse,Seething Bazelgeuse,Barioth,Frostfang Barioth,Nargacuga,Tigrex,Brute Tigrex");
  put('brute', 'Barroth,Anjanath,Fulgur Anjanath,Radobaan,Uragaan,Deviljho,Savage Deviljho,Glavenus,Acidic Glavenus,Brachydios,Raging Brachydios,Banbaro');
  put('fang', 'Great Jagras,Tobi-Kadachi,Viper Tobi-Kadachi,Great Girros,Odogaron,Ebony Odogaron,Dodogama,Zinogre,Stygian Zinogre');
  put('bird', 'Kulu-Ya-Ku,Pukei-Pukei,Coral Pukei-Pukei,Tzitzi-Ya-Ku,Yian Garuga,Scarred Yian Garuga'); put('fish', 'Jyuratodus,Lavasioth,Beotodus'); put('beast', 'Rajang,Furious Rajang,Leshen,Ancient Leshen');
  var P = {
    head: '<path d="M10 28C9 14 16 7 24 7s15 7 14 21l-4 11h-6l-1-9h-6l-1 9h-6z"/><path d="M14 23h20"/>', chest: '<path d="M14 7l10 4 10-4 8 9-6 6v19H12V22l-6-6z"/><path d="M24 12v28"/>',
    arms: '<path d="M14 6h16l2 20-4 6v10H16V32l-4-6z"/><path d="M13 24h18M21 32v9"/>', waist: '<path d="M7 13h34v8H7zM12 21l-4 19h12l4-14 4 14h12l-4-19"/>', legs: '<path d="M13 6h12l-1 20 2 8 12 3v5H13l1-14z"/><path d="M14 26h10"/>',
    charm: '<path d="M14 5l10 14L34 5"/><path d="M24 19l10 9-10 15-10-15z"/>', deco: '<path d="M12 8h24l8 11-20 23L4 19z"/><path d="M4 19h40M17 19l7 22 7-22-7-11z" stroke-width="2"/>',
    search: '<circle cx="21" cy="21" r="13"/><path d="M31 31l11 11"/>', x: '<path d="M11 11l26 26M37 11L11 37"/>', check: '<path d="M8 25l11 12L41 11" stroke-width="6"/>', left: '<path d="M30 8L14 24l16 16"/>', right: '<path d="M18 8l16 16-16 16"/>', up: '<path d="M24 41V8M10 21L24 7l14 14"/>', down: '<path d="M9 17l15 15 15-15"/>',
    setup: '<path d="M8 41L34 10M30 8l11-1-1 11M7 33l8 8M18 20L8 8"/>', dex: '<path d="M7 8c6-2 12-1 17 3 5-4 11-5 17-3v31c-6-2-12-1-17 3-5-4-11-5-17-3zM24 11v31"/><path d="M31 21c4-3 6 1 3 5-2 2-4 1-4-1M13 19h6M13 26h6" stroke-width="2.4"/>', layered: '<path d="M17 7l7 5 7-5 11 7-5 9-5-3v21H16V20l-5 3-5-9z"/><path d="M24 12v29M20 41h8"/>', map: '<path d="M5 11l12-5 14 6 12-5v30l-12 5-14-6-12 5zM17 6v30M31 12v30"/>', hunt: '<path d="M9 6h26a4 4 0 014 4v32H13a4 4 0 01-4-4z"/><path d="M16 17l3 3 5-6M28 17h5M16 30l3 3 5-6M28 30h5"/>', farm: '<path d="M24 5l5 12 13 1-10 8 3 13-11-7-11 7 3-13L6 18l13-1z"/>',
    smoke: '<path d="M17 42h14l-2-16H19z"/><path d="M24 21c-6-4 5-7 0-14M33 22c-4-3 3-5 0-10M15 22c-4-3 3-5 0-10"/>',
    item: '<path d="M16 6h16M18 6v9L9 33c-2 5 1 9 6 9h18c5 0 8-4 6-9l-9-18V6"/><path d="M13 29h22"/>', star: '<path d="M24 5l6 12 13 2-10 9 3 14-12-7-12 7 3-14L5 19l13-2z" ' + f + '/>', walk: '<path d="M10 38c6-1 6-8 12-9s7-7 6-11"/><path d="M28 6c6 0 9 4 9 8 0 5-9 13-9 13s-9-8-9-13c0-4 3-8 9-8z"/>', link: '<path d="M20 28l8-8M17 21l-6 6a7 7 0 0010 10l6-6M31 27l6-6a7 7 0 00-10-10l-6 6"/>'
  };
  var art = window.HuntArt;
  // 전용 그림이 없는 무기는 강화 전 무기나 같은 종류의 그림을 쓴다
  if (art && window.MHW) { var byId = {}, rep = {}, add = []; art.sub = {}; window.MHW.weapons.forEach(function (w) { byId[w.id] = w; if (art.ids[w.id] && !rep[w.type]) rep[w.type] = art.ids[w.id]; });
    window.MHW.weapons.forEach(function (w) { if (art.ids[w.id]) return; var p = w; while (p && !art.ids[p.id]) p = byId[p.prev]; add.push([w.id, p ? art.ids[p.id] : rep[w.type], p ? p.id : 1]); }); add.forEach(function (a) { art.ids[a[0]] = a[1]; art.sub[a[0]] = a[2]; }); }
  function tile(id, fallback) {
    var a = (window.GuideArt && window.GuideArt[id]) || (art && art.ids[id]);
    if (!a) return fallback;
    var n = a[1];
    return '<i class="ic tile" aria-hidden="true"><img alt="" draggable="false" src="art/' + a[0] + '.webp" style="left:-' + (n % 8 * 100) + '%;top:-' + (Math.floor(n / 8) * 100) + '%">' + fallback + '</i>';
  }
  document.addEventListener('error', function (e) {
    var el = e.target;
    if (el && el.matches && el.matches('.tile > img')) el.parentNode.classList.add('missing');
  }, true);
  var wpn; function WPN() { if (!wpn) { wpn = {}; window.MHW.weapons.forEach(function (w) { wpn[w.id] = w; }); } return wpn; }
  var fr; function frees() { if (!fr) { fr = {}; window.MHW.armor.concat(window.MHW.sets).forEach(function (a) { if (a.free || !(window.GuideArt && window.GuideArt[a.id])) fr[a.id] = a; }); } return fr; }
  var lf; function LF() { if (!lf) { lf = {}; window.MHW.items.forEach(function (i) { if (i.life) lf[i.id] = i; }); } return lf; }
  function entry(x) {
    if (!x) return '';
    var id = x.id || x, f = frees()[id];
    if (/^t\d/.test(id)) return s(P[/^t(3|12|18)$/.test(id) ? 'smoke' : 'layered']);
    // 그림이 없는 방어구는 부위 등급 아이콘을 쓴다. 세트는 상의
    if (window.DexArt && LF()[id]) return '<i class="ic dxic" aria-hidden="true">' + window.DexArt.svg(LF()[id]) + '</i>';
    return f ? kind(f.part || 'chest', f.rar || 6).replace('tile ty', 'tile ty in') : tile(id, '');
  }
  function symbol(k) {
    var signs = {left:'‹', right:'›', down:'⌄', up:'↑', check:'✓'};
    if (signs[k]) return '<b class="ic guide-sign" aria-hidden="true">' + signs[k] + '</b>';
    return tile(k === "map" ? "walk" : k, s(P[k] || P.item));
  }
  // 무기는 개별 외형 대신 종류 아이콘을 쓰고 레어도로 색을 구분한다
  var RC = ['', '#d9d9d2', '#d9d9d2', '#b9cf6b', '#7dbb62', '#74c7b8', '#6f8fe0', '#b48be0', '#e8954a', '#e07a8f', '#5fc3ea', '#f0b93a', '#f4e08a'];
  function kind(t, rar) { return '<i class="ic tile ty" aria-hidden="true">' + window.typeIcon(t, RC[rar] || '') + '</i>'; }
  window.IC = { entry: function (x) { var o = x && x.type && x.rar && W[x.type] ? x : typeof x === 'string' && /^w\d/.test(x) ? WPN()[x] : null; return o ? kind(o.type, o.rar) : entry(x); }, w: function (t) { return kind(t); }, part: function (t, rar) { return kind(t, rar); }, weapon: function (x) { return kind(x.type, x.rar); }, p: symbol, m: function (m) { var k = !m.large ? 'small' : cls[m.en] || 'elder'; return '<span class="mi k-' + k + '">' + tile(m.id, s(K[k])) + '</span>'; }, cls: function (m) { return !m.large ? 'small' : cls[m.en] || 'elder'; } };
})();

// 원본 게임 아이콘과 별도로 제작한 분류 그림. 획득 방법은 입수처 자료로만 판단한다.
window.MatArt = (function () {
  var offers = new Map(), types = new Map();
  var rules = [
    [/ticket/i,8], [/crystal|stone$|ore$/i,2], [/gem$|ruby|skymerald|heart$|reactor|dragonsphire/i,1],
    [/bone|marrow|medulla/i,3], [/spike|fang|claw|horn|talon|jaw|thorn|crook/i,4],
    [/scale|plate|scute/i,5], [/pelt|hide|mane|fur|mantle|hood/i,6], [/shell|pallium|carapace/i,7],
    [/bomb|barrel|pod$|fireworks/i,9], [/powder|sac$|pouch/i,10], [/berry|herb/i,11],
    [/potion|antidote|juice|drink|drug|armorskin|catalyst|phial|coating|blood/i,0]
  ];
  window.MHW.items.forEach(function (x) {
    var routes=x.src.filter(function(s){return s[0]==='a'||s[0]==='b'});
    if(routes.length) offers.set(x.id,routes);
    var rule=rules.find(function(r){return r[0].test(x.en)});
    if(rule) types.set(x.id,rule[1]);
  });
  function art(n) {
    return '<i class="mat-art" aria-hidden="true" style="background-position:'+ (n%4*100/3)+'% '+(Math.floor(n/4)*100/3)+'%"></i>';
  }
  function icon(id) {
    if(/^d\d/.test(id))return art(14);
    return types.has(id)?art(types.get(id)):IC.entry(id)||art(15);
  }
  function cost(s) {
    var shop=s[0]==='b';
    return '<span class="mat-price '+(shop?'shop':'meld')+'">'+art(shop?12:13)+'<span>'+(shop?'구입 '+s[1].toLocaleString()+'z':'마카연금 / 조사&nbsp;'+s[1].toLocaleString()+'pt / 연금치&nbsp;'+s[2].toLocaleString())+'</span></span>';
  }
  function badge(id) {
    return (offers.get(id)||[]).map(cost).join('');
  }
  return {icon:icon,badge:badge,cost:cost,has:function(id){return offers.has(id)}};
})();