// 사냥 진행의 탐색 위치는 완료 기록과 별도로 URL에만 보관한다.
function makeHuntRoad({D,X,E,N,IC,mem,V,rkTx,star,goalTx,qState,CAT,RK,ST,SI}) {
  const extras = 'q472 q482 q693 q791 q792 q752 q763 q50902 q67610 q1562 q66835 q66825 q1634 q1635 q1636 q67818 q51605'.split(' ');
  const order = q => q.id==='q51605' ? 163.5 : q.ord || 900 + q.rk[0];
  const steps = [];
  D.quests.filter(q=>q.cat==='story'||q.cat==='special'||extras.includes(q.id))
    .sort((a,b)=>SI[a.seg]-SI[b.seg] || order(a)-order(b) || a.rk[0]-b.rk[0])
    .forEach(q=>{
      const targets = q.id==='q50905' ? ['m50'] : q.goals.map(g=>g.m);
      targets.filter(id=>X[id].large).forEach(id=>steps.push({q,m:X[id],key:q.id+'-'+id}));
    });
  const reward = {};
  for(const item of D.items) for(const [kind,id,count,chance] of item.src||[]){
    if(kind==='q') (reward[id] ||= []).push({item,count,chance});
  }
  const address = t=>'#hunt-'+t.q.seg+'-'+t.key;
  const number = i=>String(i+1).padStart(2,'0');
  const info = t=>RK[t.q.rank]+' / '+star(t.q)+' '+CAT[t.q.cat];
  let focusId='', returnToRoad=false, mountedKey='';
  function html(){
    const current=steps.find(t=>t.key===V.huntKey && t.q.seg===V.seg) ||
      steps.find(t=>t.q.seg===V.seg && t.q.cat==='story' && !mem.done[t.q.id]) ||
      steps.find(t=>t.q.seg===V.seg) || steps[0];
    const {q,m}=current, i=steps.indexOf(current);
    const arrow=(dir,id,name)=>{
      const to=steps[i+dir], tag=to?'a':'button', hint=to?name+' / '+to.m.ko:name+' 없음';
      return '<'+tag+' id="'+id+'" '+(to?'href="'+address(to)+'" data-road':'disabled')+' aria-label="'+E(hint)+'" title="'+E(hint)+'">'+IC.p(dir<0?'left':'right')+'</'+tag+'>';
    };
    let rows='', last='';
    steps.forEach((t,k)=>{
      if(t.q.seg!==last){
        last=t.q.seg;
        rows+='<h4>'+(last[0]==='W'?'월드':'아이스본')+' / '+E(ST[SI[last]].t)+'</h4>';
      }
      rows+='<a data-road href="'+address(t)+'" '+(k===i?'aria-current="step"':'')+'><small>'+number(k)+'</small>'+IC.m(t.m)+'<span><b>'+N(t.m)+'</b><small>'+info(t)+'</small></span>'+(mem.done[t.q.id]?'<span class="trail-ok" aria-label="완료">✓</span>':'')+'</a>';
    });
    const field=D.field.find(f=>(q.pre||[]).includes(f.after));
    const conditions=[rkTx(q.rk[0])+' 이상',...(q.pre||[]).filter(id=>!q.gate||!q.gate[0].includes(X[id].ko)).map(id=>'「'+N(id)+'」 완료'),field&&E(field.t),q.gate&&E(q.gate[0]),q.ev&&'게임 내 이벤트 일정 확인'].filter(Boolean);
    const map=window.MHWMAP.fields.find(f=>f.id===q.loc);
    const items=(reward[q.id]||[]).slice().sort((a,b)=>b.chance-a.chance);
    const loot=items.map(r=>'<button data-s="'+r.item.id+'">'+IC.entry(r.item)+'<span>'+N(r.item)+' ×'+r.count+'</span><b>'+r.chance+'%</b></button>').join('');
    const status=qState(q);


    return `<section class="trail" aria-label="몬스터 로드맵">
    <div class="trail-heading"><h2>몬스터 로드맵</h2><span>대형 몬스터 ${new Set(steps.map(t=>t.m.id)).size}종</span></div>
    <p class="s sub">이름을 누르면 전체 목록을 검색할 수 있습니다. 자유 퀘스트와 이벤트는 선택 사항입니다.</p>
    <div class="trail-grid"><aside><div class="trail-index">${rows}</div></aside>
    <div class="trail-focus"><div class="trail-nav">
    ${arrow(-1,'trail-prev','이전 몬스터')}
    <button id="trail-select" aria-expanded="false" aria-controls="trail-options"><small>${number(i)} / ${steps.length}</small><b>${N(m)}</b><span aria-hidden="true">▾</span></button>
    ${arrow(1,'trail-next','다음 몬스터')}
    <div id="trail-options" hidden><input type="search" aria-label="몬스터 또는 퀘스트 찾기" placeholder="몬스터 또는 퀘스트 찾기" autocomplete="off">
    <div class="trail-index">${steps.map((t,k)=>'<a data-road href="'+address(t)+'" '+(k===i?'aria-current="step"':'')+'><small>'+number(k)+'</small>'+IC.m(t.m)+'<span><b>'+N(t.m)+'</b><small>'+info(t)+' / '+N(t.q)+'</small></span></a>').join('')}</div><p hidden>일치하는 사냥이 없습니다.</p></div>
    </div>
    <article class="trail-detail"><div class="trail-mon"><button data-s="${m.id}" aria-label="${N(m)} 상세 정보">${IC.m(m)}</button>
    <div><small>${info(current)}</small><h3>${N(m)}</h3><span class="badge ${status[1]}">${status[0]}</span></div></div>
    <dl><dt>퀘스트</dt><dd><button class="lk" data-s="${q.id}">${N(q)}</button></dd>
    <dt>목표</dt><dd>${E(goalTx(q))}</dd>
    <dt>수주 조건</dt><dd>${[...new Set(conditions)].join('<br>')}</dd>
    <dt>사냥터</dt><dd>${map?'<a href="#map-'+q.loc+'-'+map.layers[0].id+'-'+q.rank+'">'+N(q.loc)+' ↗</a>':N(q.loc)}</dd>
    <dt>보수금</dt><dd>${q.zenny!=null?q.zenny.toLocaleString('ko-KR')+' z':'미확인'}</dd></dl>
    <div class="row"><button class="btn pri" data-s="${q.id}">퀘스트 상세</button><button class="btn" data-s="${m.id}">몬스터 정보</button>
    <label><input type="checkbox" data-c="${q.id}" id="trail-done" ${mem.done[q.id]?'checked':''}> 퀘스트 완료</label></div>
    ${items.length?'<details><summary>퀘스트 보수 '+items.length+'종 보기</summary><div class="trail-loot">'+loot+'</div></details>':'<p class="sub s">확인된 퀘스트 보수 소재가 없습니다.</p>'}
    </article></div></div></section>`;
  }
  function mount(){
    const root=document.querySelector('.trail'), trigger=root.querySelector('#trail-select'), panel=root.querySelector('#trail-options'), input=panel.querySelector('input');
    const center=el=>{const a=el.querySelector('[aria-current]');if(a)el.scrollTop=a.offsetTop-(el.clientHeight-a.offsetHeight)/2;};
    center(root.querySelector('aside .trail-index'));
    function close(){panel.hidden=true;trigger.setAttribute('aria-expanded','false');}
    root.querySelector('#trail-done').onchange=()=>{
      if (!V.huntKey) {
        const selected=root.querySelector('aside [aria-current]');
        V.huntKey=selected.hash.split('-').slice(2).join('-');
        mountedKey=V.huntKey;
        history.replaceState(history.state,'',selected.hash);
      }
    };
    root.onclick=e=>{
      const link=e.target.closest('[data-road]');
      if(link&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey){
        close();focusId=link.id||trigger.id;returnToRoad=true;
        if(link.hash===location.hash){trigger.focus({preventScroll:true});focusId='';returnToRoad=false;}
      }
    };
    trigger.onclick=()=>{
      if(!panel.hidden){close();return;}
      panel.hidden=false;trigger.setAttribute('aria-expanded','true');input.value='';input.oninput();center(panel.querySelector('.trail-index'));input.focus({preventScroll:true});
      if(panel.getBoundingClientRect().bottom>innerHeight-64)trigger.closest('.trail-nav').scrollIntoView({block:'start'});
    };
    input.oninput=()=>{
      let n=0;
      panel.querySelectorAll('a').forEach(a=>{a.hidden=!a.textContent.replace(/\s/g,'').includes(input.value.replace(/\s/g,''));if(!a.hidden)n++;});
      panel.querySelector('p').hidden=n>0;
    };
    panel.onfocusout=e=>{if(e.relatedTarget && !panel.contains(e.relatedTarget) && e.relatedTarget!==trigger)close();};
    panel.onkeydown=e=>{
      if(e.key==='Escape'){e.stopPropagation();close();trigger.focus();return;}
      const list=[input,...panel.querySelectorAll('a:not([hidden])')],at=list.indexOf(e.target);
      if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();list[Math.max(0,Math.min(list.length-1,at+(e.key==='ArrowDown'?1:-1)))].focus();}
      if(e.key==='Enter' && !e.isComposing && e.target===input && list[1]){e.preventDefault();list[1].click();}
    };
    if(returnToRoad||V.huntKey && V.huntKey!==mountedKey){
      root.scrollIntoView({block:'start'});
      if(focusId){let el=document.getElementById(focusId);(el&&!el.disabled?el:trigger).focus({preventScroll:true});}
      returnToRoad=false;focusId='';
    }
    mountedKey=V.huntKey;
  }
  document.addEventListener('click',e=>{
    const btn=document.querySelector('#trail-select[aria-expanded=true]');
    if(btn&&!e.target.closest('.trail-nav'))btn.click();
  });
  return {html,mount,steps};
}
