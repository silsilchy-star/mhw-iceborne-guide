const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const c={window:{},document:{addEventListener(){}}};
for (const f of ['data','art','maps','hunt-road']) vm.runInNewContext(fs.readFileSync(__dirname+'/../docs/js/'+f+'.js','utf8'),c);
const D=c.window.MHW,X=Object.fromEntries([...D.monsters,...D.quests,...D.locs,...D.items].map(o=>[o.id,o]));
const V={},mem={done:{}},N=k=>(typeof k==='string'?X[k]:k).ko;
const road=c.makeHuntRoad({D,X,V,mem,N,E:String,IC:{m:N,entry:N,p:String},rkTx:String,star:q=>q.star,goalTx:q=>q.obj||q.objEn,qState:()=>['상태','ok'],CAT:{story:'임무',special:'특별',event:'이벤트',free:'자유'},RK:{LR:'하위',HR:'상위',MR:'마스터'},ST:D.stages,SI:Object.fromEntries(D.stages.map((s,i)=>[s.id,i]))});
const a=road.steps;
assert.equal(a.at(-1).m.ko,'밀라보레아스');
assert.equal(new Set(a.map(t=>t.key)).size,a.length);
assert.equal(new Set(a.map(t=>t.m.id)).size,D.monsters.filter(m=>m.large).length);
for(const [i,t] of a.entries()){
  assert(c.window.HuntArt.ids[t.m.id]); V.seg=t.q.seg;V.huntKey=t.key;
  const html=road.html();
  assert(!/undefined|NaN|null/.test(html),t.key);
  assert(html.includes('<h3 aria-level="2">'+t.m.ko+'</h3>'));
  assert.equal((html.match(/aria-current="step"/g)||[]).length,2);
  for(const j of [i-1,i+1]) if(a[j])assert(html.includes('#hunt-'+a[j].q.seg+'-'+a[j].key+'" data-road'));
}
for(const [i,t] of a.entries())if(i){const p=a[i-1].q,q=t.q,s=D.stages.map(x=>x.id);assert(s.indexOf(p.seg)<s.indexOf(q.seg)||p.seg===q.seg&&(p.rk[0]<=q.rk[0]),t.key);}
assert.deepEqual(mem.done,{});
console.log(a.length,'roadmap entries tested');
