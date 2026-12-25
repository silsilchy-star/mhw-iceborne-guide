// One representative strike, not a timer. Keep the original solver's defaults outside trials.
(function(root){
root.HuntTrial=function(D,engine){
 const ix=Object.fromEntries(['monsters','weapons','armor','charms','decos','skills','bonuses'].flatMap(k=>D[k].map(x=>[x.id,x])));
 const utility={ls:['Quick Sheath','Evade Window','Power Prolonger'],db:['Marathon Runner','Stamina Surge','Constitution'],sa:['Power Prolonger','Evade Extender','Evade Window'],cb:['Guard','Capacity Boost','Focus']};
 const cache=new Map();
 function zones(id){
  if(cache.has(id))return cache.get(id);
  const m=ix[id], h=m.hz.filter(x=>x[1]>0&&(m.en!=='Alatreon'||x[0].includes('불 활성')));
  const group=weak=>h.filter(x=>(x[1]>=45)===weak).map(x=>({cut:x[1],el:x.slice(4,9),weakRate:1,woundRate:0}));
  const v=[group(true),group(false)];cache.set(id,v);return v;
 }
 const mean=a=>a.reduce((s,v)=>s+v,0)/a.length;
 function evaluate(l,mid,have){
  const w=ix[l.weapon], a=l.armor.map(k=>ix[k]), c=ix[l.charm], jewels=l.decos.map(v=>ix[v[2]]);
  const levels=ds=>Object.fromEntries(root.SkillCalc.compute({weapon:w,armor:a,charm:c,decos:ds},{S:ix,B:ix}).skills.map(s=>[s.id,s.lv]));
  const target=mid?[mid]:l.fit.map(x=>x[0]);
  const sets=[levels(jewels),levels([]),...(have?[levels(have)]:[])];
  let limited=0;
  const byTarget=target.map(id=>{
   const [weak,other]=zones(id);
   if(!weak.length&&!other.length)throw Error('Missing hitzone '+id);
   if(!weak.length||!other.length)limited++;
   return sets.map(L=>{
    const hit=group=>mean(group.map(t=>engine.dmg(w,L,t,l.T>=100).d));
    const hi=weak.length?hit(weak):hit(other),lo=other.length?hit(other):hi;
    return [.3,.6,.9].map(p=>lo*(1-p)+hi*p);
   });
  });
  const hits=sets.map((_,j)=>[0,1,2].map(i=>mean(byTarget.map(z=>z[j][i]))));
  const lv=k=>sets[0][engine.sid[k]]||0;
  const comfort=utility[w.type].map(k=>[ix[engine.sid[k]].ko,lv(k)]);
  const defense=a.reduce((n,v)=>n+v.df[0],0);
  const res=[0,1,2,3,4].map(i=>a.reduce((n,v)=>n+v.res[i],0));
  const survival=[lv('Health Boost'),lv('Divine Blessing'),lv('Stun Resistance')];
  return {hits,limited,count:target.length,defense,res,survival,comfort,party:lv('Flinch Free'),jewels:jewels.length,trans:!!lv('Transcendance')};
 }
 function panel(l,mid,have){
  const r=evaluate(l,mid,have),full=r.hits[0],base=full[1];
  const pct=v=>Math.round(100*v/base);
  const row=(title,values)=>'<tr><th scope="row">'+title+'</th>'+values.map(v=>'<td>'+pct(v)+'</td>').join('')+'</tr>';
  const label=mid?ix[mid].ko:'구간 내 '+r.count+'종 평균';
  const loss=100-pct(r.hits[1][1]);
  return '<details class="card trial"><summary>사냥 조건별 화력 비교 <small>계산값</small></summary>'+
   '<p><b>'+label+'</b> / '+(r.jewels?'장식품 없이 사냥하면 '+(loss===0?'화력 지수가 거의 같습니다.':'화력 지수가 약 '+Math.abs(loss)+'% '+(loss>0?'낮아집니다.':'높아집니다.')):'장식품이 없어도 구성할 수 있습니다.')+'</p>'+
   '<table><caption><b>100</b> = 추천 장식품을 모두 갖추고 약점을 60% 맞혔을 때</caption><thead><tr><th>약점 명중률</th><th>30%</th><th>60%</th><th>90%</th></tr></thead><tbody>'+row('추천 구성',full)+(r.jewels?row('장식품 없음',r.hits[1]):'')+(have&&r.jewels?row('내 장식품',r.hits[2]):'')+'</tbody></table>'+
   (r.limited?'<p class="s sub">'+r.limited+'종은 육질 구분이 한 종류뿐이라 명중률과 관계없이 같은 값을 적용합니다.</p>':'')+
   '<p><b>방어구 기본 방어력 '+r.defense+'</b> / 내성 '+['불','물','번개','얼음','용'].map((n,i)=>n+' '+r.res[i]).join(' / ')+'</p>'+
   '<p>추천 구성의 생존 스킬 / '+(r.trans?'흑룡의 전설 세트 효과를 확인하십시오. ':'')+['체력 증강','정령의 가호','기절 내성'].map((n,i)=>n+' Lv'+r.survival[i]).join(', ')+'</p>'+
   '<p>무기 운용 / '+r.comfort.map(x=>x[0]+' Lv'+x[1]).join(', ')+'<br>멀티 플레이 / 움찔 감소 Lv'+r.party+' (Lv0은 미발동)</p>'+
   '<details><summary>계산 기준과 한계</summary><p><b>대표 공격 한 번의 기댓값</b>을 같은 세팅 안에서만 비교합니다.</p><ul class="pt"><li><b>약점</b>: 절단 육질 45 이상. 부위별 물리와 속성 육질을 함께 사용</li><li><b>가정</b>: 상처가 없는 상태. 알바트리온은 불 활성 상태만 반영</li><li><b>무기</b>: 범용 세팅은 처음 장비한 무기 유지</li><li><b>측정하지 않은 항목</b>: 공격 기회, 병 적중 수, 동료의 공격, 실제 사냥 시간</li><li><b>방어력과 내성</b>: 스킬과 강화 적용 전의 합계</li></ul><a class="lk" href="trial-report.html">전체 세팅 검사 결과와 근거 보기</a></details></details>';
 }
 return {evaluate,panel};
};
})(globalThis);
