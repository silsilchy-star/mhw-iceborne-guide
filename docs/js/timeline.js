// A branch starts at a curated family boundary. Only prev links create arrows.
function makeTimeline({D,X,V,IC,E,N,PH,SEAL,sharp,elTxt,srcTx}){
 const groups={
  '수비대':[2082,2246,2650,2733],'광석':[89,262,677,756,289],'뼈':[119,292,710,784],'용골':[157,332,745,821],'흑강':[162,340,751,826],'곤충':[152,317],'공방':[167,169,2161,2163,1206,3134,2328,2731,1232,2804,30004,30008],
  17:[698,796],18:[104,283],19:[2670],20:[731],21:[134,309,720,770],22:[142,322,691,811],23:[129,300,742],24:[112,2688,780],25:[99,272],26:[726],27:[804],29:[148,279,687,776],30:[328,817],31:[115,2272,706,766],32:[305,737,792],33:[335,748],34:[160,338,824],35:[802],37:[127,277,704],38:[1152,1156,1166,1168],39:[315],40:[110,696],43:[97,270,685,764],44:[164,342,753],45:[828],46:[140,718,809],47:[166,344,755,830],49:[1194,1196,1197,1202,1204,1205,1228,1230,1231,1233,1235,1236],52:[1260],
  111:[2297,2752],112:[2133,2291,2701],113:[2140,2310,2788],114:[2705],115:[2672],116:[2098,2264,2681,2755],117:[2102,2260,2667,2750],118:[2107,2301,2707,2772],119:[2120,2269,2676,2777],120:[2147,2306,2711,2782],121:[2143,2662],122:[2129,2285,2717],123:[2136,2289,2697,2768],124:[2314,2792],125:[2118,2281,2694,2764],126:[2125,2262,2684],127:[2135,2784],128:[2153,2724,2785],130:[2095,2257,2660,2744],131:[2151,2318,2722,2796],132:[2092,2254,2665,2741],133:[2090,2295,2658],135:[2123,2271,2678,2779],136:[2111,2690],137:[2114,2274],138:[3116,3128,3160,3166],139:[3119,3131,3163,3169],142:[3118,3130,3162,3168],143:[3121,3133,3165,3171],144:[3238,3200,3210,3212],145:[3223,3225,3230,3231],146:[3240,3244,3254,3256]
 };
 const starts={}, rows=[], byId={};
 for(const [k,ids] of Object.entries(groups)) for(const id of ids) starts['w'+id]=k;
 for(const w of D.weapons){
   const prev=byId[w.prev], key=w.cat==='Kulve'?'48':w.cat==='Safi'?'140':starts[w.id];
   let row=prev && prev.list.at(-1).id===w.prev && (!key||key===prev.key)?prev:null;
   if(!row){
     const m=X['m'+key];
     row={key,m,name:m?m.ko:key||w.ko,type:w.type,list:[]};
     rows.push(row);
   }
   row.list.push(w);byId[w.id]=row;
 }
 // Keep the six reference families together for the initial long sword view.
 const featured=['w104','w134','w142','w129','w99','w148'];
 rows.sort((a,b)=>(featured.indexOf(a.list[0].id)+1||99)-(featured.indexOf(b.list[0].id)+1||99));
 const first={ls:'w145',db:'w322',sa:'w691',cb:'w811'};
 const memory={}, words={}, state={q:'',rar:'',type:''};
 const link=w=>'#tree-'+w.type+'-'+w.id;
 const art=(w,size)=>{const [file,n]=window.HuntArt.ids[w.id];return `<span class="wt-art" style="--sz:${size}px"><img alt="" draggable="false" src="art/${file}.webp" style="left:-${n%8*100}%;top:-${Math.floor(n/8)*100}%"></span>`};
 const matches=(row,w)=> (!state.rar||+state.rar===w.rar)&&KO.test(words[row.name+w.id]||=KO.norm([row.name,row.m?.en,w.ko,w.en,...Object.values(w.craft).flat().map(a=>X[a[0]].ko)].join('/')),KO.query(state.q));
 const familyIcon=r=>r.m?IC.m(r.m):IC.entry(X[Object.values(r.list[0].craft)[0][0][0]]);
 function info(w){
   const row=byId[w.id],sv=sharp(w),colors=['#df5646','#ee933d','#f7d84d','#8ac65c','#60bafa','#fff','#c497ff'];
   const stat=(a,b)=>`<dt>${a}</dt><dd>${b}</dd>`;
   const stats=stat('공격력',w.atk)+stat('회심률',w.aff+'%')+stat('속성',elTxt(w))+stat('슬롯',w.slots.map(x=>'Lv.'+x).join(', ')||'없음')+(w.phial?stat('병',PH[w.phial]+(w.phialPow?' '+w.phialPow:'')):'')+(w.cost?stat('비용',w.cost.toLocaleString()+'z'):'')+(w.df?stat('방어력','+'+w.df):'')+(w.seal?stat('용봉력',SEAL[w.seal]):'')+(w.skset?stat('고유 스킬',N(w.skset)):'')+(w.bonus?stat('시리즈 스킬',N(w.bonus)):'');
   const material=([id,n])=>{
     const item=X[id],rank=w.rar>=9?'MR':w.rar>=5?'HR':'LR';
     const score=s=>(s[3]==='흔적 채집'?-200:0)+(s[1]===row.m?.id?200:0)+(s[2]===rank?100:0)+(s[0]==='l'?130:s[0]==='m'?60:0)+(s[0]==='m'?s[5]||0:0);
     const source=item.src.filter(s=>s[0]!=='q'||X[s[1]].ev?.st!=='end').sort((a,b)=>score(b)-score(a))[0];
     return `<button class="wt-mat" data-s="${id}">${MatArt.has(id)?MatArt.icon(id):IC.entry(item)}<span><b>${N(item)}</b>${MatArt.badge(id)}<small>${source?E(srcTx(source)):'입수처 미확인'}</small></span><strong>× ${n} ›</strong></button>`;
   };
   function recipe(w,k,label){
     const list=w.craft[k];if(!list?.length)return '';
     return `<h3>${label}<small>${list.length}종</small></h3>${list.map(material).join('')}`;
   }
   const special=w.cat? `<h3>입수 방법</h3><button class="wt-mat" data-s="${row.m.id}">${IC.m(row.m)}<span><b>${row.name}</b><small>${w.cat==='Safi'?'집회구역 긴급 임무 보수로 각성 무기를 받습니다.':w.prev?'마스터 랭크 맘-타로트 소재로 감정 무기를 강화합니다.':'특별 조사 보수로 받은 무기를 감정합니다.'}</small></span></button>`:'';
   let root=!w.craft.create&&w.craft.upgrade?X[w.prev]:null;while(root&&!root.craft.create)root=X[root.prev];
   const next=D.weapons.filter(x=>x.prev===w.id);
   return `<div class="wt-hero"><button data-s="${w.id}" aria-label="${N(w)} 상세">${art(w,112)}</button><div><small>${D.W[w.type].ko}　/　RARE ${w.rar}${w.craft.create?'　/　생산 가능':w.craft.upgrade?'　/　강화 전용':''}</small><h2>${N(w)}</h2><button data-s="${w.id}">무기 상세 보기 ↗</button></div></div>
   <dl>${stats}</dl><div class="wt-sharp">예리도 <span role="img" aria-label="기본 예리도 ${sv.map((v,i)=>v?'빨강 주황 노랑 초록 파랑 하양 보라'.split(' ')[i]+v:'').join(' ')}">${sv.map((v,i)=>'<i style="width:'+v/4+'%;background:'+colors[i]+'"></i>').join('')}</span></div>
   ${w.prev?`<div class="wt-path">선행 무기<a href="${link(X[w.prev])}">‹ ${N(w.prev)}</a></div>`:''}
   ${w.cond?`<h3>발생 조건<small>${w.cond.length>1?'하나만 충족':''}</small></h3>${w.cond.map(c=>`<button class="wt-mat" data-s="${c[1]}">${IC.entry(X[c[1]])||(c[0]==='m'?IC.m(X[c[1]]):'')}<span><b>${N(X[c[1]])}</b><small>${{q:'임무 달성',m:'사냥',i:'입수',e:'스토리 완료 (추정)'}[c[0]]}</small></span><strong>›</strong></button>`).join('')}`:''}
   ${recipe(w,'create','생산 소재')}${recipe(w,'upgrade','강화 소재')}${root?`<div class="wt-path">바로 생산 불가, 시작 무기<a href="${link(root)}">‹ ${N(root)}</a></div>${recipe(root,'create','시작 무기의 생산 소재')}`:''}${special}
   ${!w.cat?'<p>소재를 누르면 다른 입수처와 획득 방법을 볼 수 있습니다.</p>':''}
   ${next.length?`<h3>다음 강화</h3>${next.map(v=>`<a class="wt-next" href="${link(v)}">${N(v)} ›</a>`).join('')}`:''}`;
 }
 function html(){
   const type=V.w,w=X[V.treeId]||X[memory[type]||first[type]];
   memory[type]=w.id;
   if(state.type!==type||!matches(byId[w.id],w))Object.assign(state,{type,q:'',rar:''});
   return `<section class="wt"><header><h1>무기 연표</h1><div>${Object.keys(D.W).map(k=>`<a href="#tree-${k}" ${k===type?'aria-current="true"':''}>${D.W[k].ko}</a>`).join('')}</div>
   <input type="search" aria-label="무기, 몬스터, 소재 검색" placeholder="무기, 몬스터, 소재 검색" value="${E(state.q)}"><select aria-label="희귀도"><option value="">전체 등급</option>${Array.from({length:12},(_,i)=>`<option value="${i+1}" ${+state.rar===i+1?'selected':''}>RARE ${i+1}</option>`).join('')}</select></header>
   <div class="wt-grid"><article aria-live="polite">${info(w)}</article>
   <section class="wt-board"><div class="wt-bar"><b>핵심 몬스터</b><span>강화 순서　→</span><output></output><button aria-label="이전 단계 보기">‹</button><button aria-label="다음 단계 보기">›</button></div>
   <select class="wt-pick" aria-label="계열 선택"></select><div class="wt-scroll" tabindex="0" aria-label="무기 강화 계열"></div>
   <div class="wt-note">◆ 선택한 무기　 R 희귀도　 <span><em>생산</em> 바로 생산 가능</span> <button>선택 위치로</button></div></section></div></section>`;
 }
 function mount(){
   const root=document.querySelector('.wt'),get=s=>root.querySelector(s),input=get('input'),rar=get('select'),pick=get('.wt-pick'),board=get('.wt-scroll'),w=X[memory[V.w]],mobile=matchMedia('(max-width:760px)');
   let family=byId[w.id],available=[];
   function draw(){
     const list=mobile.matches?[family].filter(Boolean):available;
     board.innerHTML=list.map(r=>`<div class="wt-row ${r===byId[w.id]?'wt-on':''}"><div class="wt-label">${familyIcon(r)}<span>${E(r.name)}</span></div>${r.list.map((v,i)=>`${i?'<i>›</i>':''}<a href="${link(v)}" ${v===w?'aria-current="true"':''} class="${matches(r,v)?'hit':'context'}"><small>R${v.rar}${v.craft.create?' <em>생산</em>':''}</small>${art(v,60)}<b>${N(v)}</b></a>`).join('')}</div>`).join('')||'<p>검색 결과가 없습니다. 이름이나 등급을 바꾸십시오.</p>';
     const active=board.querySelector('[aria-current].hit')||board.querySelector('.hit');
     for(const row of board.querySelectorAll('.wt-row')){
       const hit=row.querySelector('[aria-current].hit')||row.querySelector('.hit');
       if(hit.offsetLeft+hit.offsetWidth>row.clientWidth)row.scrollLeft=hit.offsetLeft-row.clientWidth+hit.offsetWidth+8;
     }
     if(active)board.scrollTop=Math.max(0,active.parentElement.offsetTop-2*108);
     if(mobile.matches&&family){
       const seq=family.list.filter(v=>matches(family,v)),pos=seq.indexOf(w);
       root.querySelectorAll('.wt-bar button').forEach((b,i)=>b.disabled=pos>=0&&!seq[pos+(i?1:-1)]);
     }else root.querySelectorAll('.wt-bar button').forEach(b=>b.disabled=!active);
   }
   function filter(){
     state.q=input.value;state.rar=rar.value;
     available=rows.filter(r=>r.type===V.w&&r.list.some(v=>matches(r,v)));
     if(!available.includes(family))family=available[0];
     pick.innerHTML=available.map((r,i)=>`<option value="${i}" ${family===r?'selected':''}>${E(r.name)} / ${N(r.list[0])}</option>`).join('');
     get('output').textContent=available.reduce((n,r)=>n+r.list.filter(v=>matches(r,v)).length,0)+'개';
     draw();
   }
   pick.onchange=()=>{family=available[+pick.value];draw();board.querySelector('.hit')?.click()};
   input.oninput=rar.onchange=filter;
   input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)board.querySelector('.hit')?.click()};
   get('.wt-note button').onclick=()=>{input.value=rar.value='';family=byId[w.id];filter()};
   root.querySelectorAll('.wt-bar button').forEach((b,i)=>b.onclick=()=>{
     if(mobile.matches){
       const hits=[...board.querySelectorAll('.hit')],pos=hits.findIndex(a=>a.hasAttribute('aria-current'));
       hits[pos<0?0:pos+(i?1:-1)]?.click();
     }else board.querySelectorAll('.wt-row').forEach(row=>row.scrollBy({left:(i?1:-1)*(row.querySelector('a').offsetWidth+21),behavior:'smooth'}));
   });
   board.onkeydown=e=>{
     if(!['ArrowLeft','ArrowRight'].includes(e.key)||!e.target.closest('a'))return;
     const a=e.target.closest('a'),nodes=[...a.parentNode.querySelectorAll('a')];
     const next=nodes[nodes.indexOf(a)+(e.key==='ArrowRight'?1:-1)];
     if(next){e.preventDefault();next.focus();next.parentNode.scrollLeft=next.offsetLeft-get('.wt-label').offsetWidth;}
   };
   filter();
   if(state.resize)window.removeEventListener("resize",state.resize);state.resize=resize;window.addEventListener("resize",resize);
   let lastWidth=root.clientWidth;function resize(){if(!root.isConnected)window.removeEventListener('resize',resize);else if(root.clientWidth!==lastWidth){lastWidth=root.clientWidth;draw()}}
 }
 return {html,mount,rows,info};
}
