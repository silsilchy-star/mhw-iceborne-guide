// 생태 도감의 카드와 상세 창에서 같은 로컬 이미지를 사용한다.
(function () {
 'use strict';
 var files={
  "Shepherd Hare": "shepherd-hare",
  "Pilot Hare": "pilot-hare",
  "Forest Gekko": "forest-gekko",
  "Wildspire Gekko": "wildspire-gekko",
  "Gloom Gekko": "gloom-gekko",
  "Moonlight Gekko": "moonlight-gekko",
  "Omenfly": "omenfly",
  "Augurfly": "augurfly",
  "Scalebat": "scalebat",
  "Paratoad": "paratoad",
  "Sleeptoad": "sleeptoad",
  "Nitrotoad": "nitrotoad",
  "Wiggler": "wiggler",
  "Wiggler Queen": "wiggler-queen",
  "Flying Meduso": "flying-meduso",
  "Gold Scalebat": "gold-scalebat",
  "Gold Helmcrab": "gold-helmcrab",
  "Shiny Gold Helmcrab": "shiny-gold-helmcrab",
  "Copper Calappa": "copper-calappa",
  "Gold Calappa": "gold-calappa",
  "Tsuchinoko": "tsuchinoko",
  "Cactuar Cutting": "cactuar-cutting",
  "Flowering Cactuar Cutting": "flowering-cactuar-cutting",
  "Cactuar": "cactuar",
  "Nekker": "nekker",
  "Pearlspring Macaque": "pearlspring-macaque",
  "Goldspring Macaque": "goldspring-macaque",
  "Duffel Penguin": "duffel-penguin",
  "Arrowhead Gekko": "arrowhead-gekko",
  "Wintermoon Nettle": "wintermoon-nettle",
  "Moly": "moly",
  "Mossy Moly": "mossy-moly",
  "Rocky Moly": "rocky-moly",
  "Fluffy Moly": "fluffy-moly",
  "Spiny Moly": "spiny-moly",
  "Rowdy Moly": "rowdy-moly",
  "Frosty Moly": "frosty-moly",
  "Woodland Pteryx": "woodland-pteryx",
  "Forest Pteryx": "forest-pteryx",
  "Revolture": "revolture",
  "Blissbill": "blissbill",
  "Elegant Coralbird": "elegant-coralbird",
  "Dapper Coralbird": "dapper-coralbird",
  "Downy Crake": "downy-crake",
  "Bristly Crake": "bristly-crake",
  "Blue Diva": "blue-diva",
  "Stonebill": "stonebill",
  "Cobalt Flutterfly": "cobalt-flutterfly",
  "Phantom Flutterfly": "phantom-flutterfly",
  "Vaporonid": "vaporonid",
  "Scavantula": "scavantula",
  "Dung Beetle": "dung-beetle",
  "Bomb Beetle": "bomb-beetle",
  "Vigorwasp": "vigorwasp",
  "Giant Vigorwasp": "giant-vigorwasp",
  "Carrier Ant": "carrier-ant",
  "Hercudrome": "hercudrome",
  "Gold Hercudrome": "gold-hercudrome",
  "Prism Hercudrome": "prism-hercudrome",
  "Emperor Hopper": "emperor-hopper",
  "Tyrant Hopper": "tyrant-hopper",
  "Flashfly": "flashfly",
  "Grandfather Mantagrell": "grandfather-mantagrell",
  "Crowned Prawn": "crowned-prawn",
  "Moon Slug": "moon-slug",
  "Rime Beetle": "rime-beetle",
  "Pink Parexus": "pink-parexus",
  "Great Pink Parexus": "great-pink-parexus",
  "Burst Arowana": "burst-arowana",
  "Bomb Arowana": "bomb-arowana",
  "Great Burst Arowana": "great-burst-arowana",
  "Great Bomb Arowana": "great-bomb-arowana",
  "Andangler": "andangler",
  "Hopguppy": "hopguppy",
  "Petricanths": "petricanths",
  "Whetfish": "whetfish",
  "Great Whetfish": "great-whetfish",
  "Gastronome Tuna": "gastronome-tuna",
  "Great Gastronome Tuna": "great-gastronome-tuna",
  "King Marlin": "king-marlin",
  "Great King Marlin": "great-king-marlin",
  "Goldenfish": "goldenfish",
  "Platinumfish": "platinumfish",
  "Great Goldenfish": "great-goldenfish",
  "Great Platinumfish": "great-platinumfish",
  "Goldenfry": "goldenfry",
  "Great Goldenfry": "great-goldenfry",
  "Sushifish": "sushifish",
  "Great Sushifish": "great-sushifish",
  "Gunpowderfish": "gunpowderfish",
  "Great Gunpowderfish": "great-gunpowderfish",
  "Glass Parexus": "glass-parexus",
  "Great Glass Parexus": "great-glass-parexus",
  "Climbing Joyperch": "climbing-joyperch",
  "Iron Helmcrab": "iron-helmcrab",
  "Soldier Helmcrab": "soldier-helmcrab",
  "Emerald Helmcrab": "emerald-helmcrab",
  "Sealord's Crestfish": "sealords-crestfish"
};
 function image(x){
   var key=files[x.en];
   if(!key)return '';
   return '<img class="dxart" decoding="async" src="art/endemic/'+key+'.webp?v=2" alt="'+(x.ko||x.en).replace(/&/g,'&amp;').replace(/"/g,'&quot;')+'">';
 }
 function photo(x){
   return '<button type="button" class="dxzoom" aria-label="생물 이미지 확대" aria-haspopup="dialog">'+image(x)+'<span>확대 ↗</span></button>';
 }
 window.DexArt={has:function(en){return !!files[en]},svg:image,photo:photo};
 if(typeof document==='undefined')return;
 document.addEventListener('click',function(e){
   var target=e.target.closest('.dxzoom');
   if(!target)return;
   var img=target.querySelector('img'),d=document.createElement('dialog');
   d.className='dxviewer';
   d.setAttribute('aria-label',img.alt+' 확대');
   d.innerHTML='<div><strong></strong><button autofocus type="button" class="btn">닫기 ×</button></div>';
   d.querySelector('strong').textContent=img.alt;
   var view=img.cloneNode(true);
   d.appendChild(view);
   if(/\/tsuchinoko\./.test(img.src)){
     var swap=document.createElement('button'),room=false;
     swap.type='button';swap.className='btn';swap.textContent='마이하우스에서 보기';
     swap.style.cssText='display:block;margin:8px auto 0';
     view.style.maxHeight='calc(92dvh - 144px)';
     swap.addEventListener('click',function(ev){
       ev.stopPropagation();room=!room;
       view.src=room?'art/endemic/tsuchinoko-room.webp':img.src;
       view.alt=room?'마이하우스에 배치한 환상뱀 두 마리':'환상뱀 근접 사진';
       swap.textContent=room?'근접 사진 보기':'마이하우스에서 보기';
     });
     d.appendChild(swap);
   }
   d.addEventListener('click',function(ev){if(ev.target===d||ev.target.closest('button'))d.close()});
   d.addEventListener('keydown',function(ev){ev.stopPropagation()});
   d.addEventListener('close',function(){d.remove();if(target.isConnected)target.focus({preventScroll:true})});
   document.body.appendChild(d);d.showModal();
 },true);
})();