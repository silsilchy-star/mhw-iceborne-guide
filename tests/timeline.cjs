const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const c={window:{},document:{addEventListener(){}}};
for(const f of ['hangul','data','art','icons','timeline'])vm.runInNewContext(fs.readFileSync(__dirname+'/../docs/js/'+f+'.js','utf8'),c);
c.KO=c.window.KO;c.IC=c.window.IC;c.MatArt=c.window.MatArt;
const D=c.window.MHW,X=Object.fromEntries([...D.skills,...D.bonuses,...D.monsters,...D.quests,...D.items,...D.weapons].map(x=>[x.id,x]));
const N=x=>(typeof x==='string'?X[x]:x).ko;
const V={},T=c.makeTimeline({D,X,V,IC:{entry:N,m:N},E:String,N,sharp:w=>w.sharp||[],elTxt:()=>'',srcTx:String,SEAL:{low:'소',average:'중',high:'대'},PH:new Proxy({},{get:()=>''})});
const seen=new Set();
for(const r of T.rows){
 assert(r.key,r.list[0].id);
 for(const [i,w] of r.list.entries()){
  assert(!seen.has(w.id));seen.add(w.id);
  if(i)assert.equal(w.prev,r.list[i-1].id);
  if(w.prev)assert.equal(w.type,X[w.prev].type);
  const [atlas]=c.window.HuntArt.ids[w.id];
  assert(fs.existsSync(__dirname+'/../docs/art/'+atlas+'.webp'));
  const view=T.info(w);
  assert(!view.includes('undefined'),w.id);
  assert(view.includes(N(w)));
  for(const [id] of Object.values(w.craft).flat())assert(view.includes('data-s="'+id+'"'));
 }
}
assert.equal(seen.size,D.weapons.length);
console.log('Tested',seen.size,'weapons in',T.rows.length,'rows');
