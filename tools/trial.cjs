const fs=require('fs'),assert=require('node:assert/strict');
process.chdir(__dirname+'/../docs'); global.window=global;
for(const file of ['data','calc','engine','trial','builds-ls','builds-db','builds-sa','builds-cb'])require(process.cwd()+'/js/'+file+'.js');
const d=MHW,engine=MHWEngine(d),trial=HuntTrial(d,engine);
const groups={}, records=[],ix=Object.fromEntries(['weapons','monsters','armor','charms','decos'].flatMap(k=>d[k].map(x=>[x.id,x])));
function check(kind,l,m){
 const r=trial.evaluate(l,m),[full,bare]=r.hits;
 assert([...full,...bare,...r.res,r.defense].every(Number.isFinite)&&full[1]>0,l.id);
 assert.equal(r.hits.length,2);
 if(!l.decos.length)assert.deepEqual(full,bare);
 const pct=x=>Math.round(100*x/full[1]);
 const key=kind+' / '+d.W[l.w].ko, g=groups[key]??={n:0,limited:0,deco:0,weak:0,reverse:0};
 g.n++;g.limited+=+(r.limited>0);g.deco+=+(bare[1]/full[1]<.9);g.weak+=+(full[0]/full[1]<.9);g.reverse+=+(full[0]>full[2]+.001);
 if(full[0]>full[2]+.001)console.log(l.id,m,full,ix[l.weapon].ko);
 const names=ids=>ids.map(id=>ix[id]?.ko||ix[id]?.en||'-').join(' / ');
 records.push([kind,l.id,d.W[l.w].ko,m?names([m]):r.count+'종 평균',names([l.weapon]),names(l.armor),names([l.charm]),names(l.decos.map(x=>x[2])),...full.map(pct),...bare.map(pct),r.defense,...r.res,...r.survival,r.comfort.map(x=>x.join(' Lv')).join(' / '),r.party,r.limited]);
}
for(const x of d.loadouts)check('기본',x,x.mon);
for(const x of d.uni)check('범용',x,null);
for(const x of d.boss.rows)check('전용',x,x.m);
for(const p of d.pairs)for(const w of Object.keys(MHWB)){
 const rows=MHWB[w][p.seg+p.m];assert(rows?.length);
 rows.forEach(([vs,weapon,armor,charm,decos],i)=>check('몬스터별',{w,id:[w,p.seg,p.m,i+1,vs[0]].join('-'),weapon,armor,charm,decos,T:p.T},p.m));
}
console.log(records.length,groups);

const header='분류,ID,무기군,대상,무기,방어구,호석,장식품,추천30,추천60,추천90,미장착30,미장착60,미장착90,기본방어력,불,물,번개,얼음,용,체력증강,정령의가호,기절내성,운용스킬,움찔감소,육질구분제한수';
const csv='\ufeff'+header+'\r\n'+records.map(row=>row.map(cell=>'"'+String(cell).replaceAll('"','""')+'"').join(',')).join('\r\n');
const sum=k=>Object.values(groups).reduce((n,x)=>n+x[k],0);
const tr=Object.entries(groups).map(([k,g])=>'<tr><th>'+k+'</th><td>'+g.n+'</td><td>'+g.deco+'</td><td>'+g.weak+'</td></tr>').join('');
console.log('totals',sum('deco'),sum('weak'),sum('limited'));
const html=`<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>장비 검증 결과 | 빛기의 사냥 수첩</title>
<style>
*{box-sizing:border-box}body{background:#f5f6f1;color:#202f2a;font:16px/1.7 system-ui,sans-serif;margin:auto;max-width:850px;padding:22px 4%;word-break:keep-all}a{color:#145840;font-weight:700}header{margin-top:20px;background:#173930;color:#fff;padding:24px;border-top:4px solid #ccad69}h1,h2,p{margin:0 0 12px}h1{font-size:clamp(22px,5vw,32px)}h2{font-size:21px;margin-top:30px}header b{color:#f1d699;font-size:14px}button{background:#f4dca0;color:#102f27;padding:12px 16px;font:inherit;font-weight:700;border:0;cursor:pointer}table{background:white;border-collapse:collapse;width:100%;font-size:clamp(12px,3vw,16px);font-variant-numeric:tabular-nums}td,th{padding:9px 4px;text-align:right;border-bottom:1px solid #d6ded7}th:first-child{text-align:left;width:40%}thead,tfoot{background:#204938;color:white}tbody tr:nth-child(4n+1){border-top:2px solid #6d8b79}ul{margin:0 0 14px;padding-left:20px}li{margin:4px 0}details{background:#fff;border:1px solid #d6ded7;margin:0 0 10px;padding:0 14px}summary{cursor:pointer;font-weight:700;padding:11px 0}small{display:block;margin:10px 0;color:#4b6159}
</style>
<a href="./">← 빛기의 사냥 수첩</a>
<header><b>장비 검증 기록 / 수치 시뮬레이션</b><h1>약점을 놓치면 화력이 얼마나 줄어들까?</h1>
<p><b>세팅 ${records.length.toLocaleString('ko-KR')}개 항목을 계산으로 비교했습니다.</b><br>약점 명중률 3단계와 장식품 유무를 조합했습니다. 실전 플레이 기록은 아닙니다.</p>
<button id="download">전체 결과 CSV 내려받기</button></header>
<h2>조건에 따라 화력이 10% 넘게 감소한 항목</h2>
<p><b>추천 장식품을 모두 장착하고 약점을 60% 맞힐 때가 기준</b>입니다.</p>
<ul><li><b>장식품 미장착</b>: 장식품을 모두 뺀 경우</li><li><b>약점 30%</b>: 약점 명중률만 30%로 낮춘 경우</li></ul>
<table><thead><tr><th>분류 / 무기</th><th>항목 수</th><th>장식품<br>미장착</th><th>약점<br>30%</th></tr></thead><tbody>${tr}</tbody>
<tfoot><tr><th>합계</th><td>${records.length}</td><td>${sum('deco')}</td><td>${sum('weak')}</td></tr></tfoot></table>
<small>같은 장비 구성이 여러 분류에 들어갈 수 있고, 두 조건에 모두 해당하는 항목도 있습니다. 반올림 전 수치로 집계했습니다.</small>
<h2>사냥 전에 확인할 점</h2>
<p><b>장식품이 부족하면 몬스터별 세팅에 보유 수량을 입력하십시오.</b></p>
<ul><li><b>비교 위치</b>: 「사냥 조건별 화력 비교」를 펼쳐서 확인</li><li><b>생존 스킬</b>: 화력이 그대로여도 체력 증강이나 기절 내성이 빠졌는지 확인</li><li><b>속성 무기</b>: 부위별 속성 육질도 확인. 베히모스의 파괴 전 뿔은 절단 육질 20, 용속성 육질 85이고 머리의 용속성 육질은 5</li></ul>
<h2>검사 방법과 한계</h2>
<p><b>같은 세팅 안에서만 비교할 수 있습니다.</b> 추천 구성의 60% 열은 항상 100이며, 다른 세팅과의 순위 비교에는 사용할 수 없습니다.</p>
<details><summary>계산 기준</summary><ul>
<li><b>약점 구분</b>: 절단 육질 45 이상과 미만. 절단 육질이 0인 행은 제외</li>
<li><b>평균</b>: 각 그룹에서 부위와 상태별 공격 기댓값을 같은 비중으로 계산</li>
<li><b>범용 세팅</b>: 처음 장비한 무기로 대상별 결과를 평균</li>
<li><b>알바트리온</b>: 불 활성 상태만 반영</li>
<li><b>육질 구분이 한 종류뿐인 몬스터</b>: 명중률과 관계없이 같은 값 적용 (${sum('limited').toLocaleString('ko-KR')}개 항목)</li>
<li><b>대표 물리 모션 계수</b>: 태도 0.28, 쌍검 0.13, 슬래시액스 0.27, 차지액스 0.30으로 가정</li>
<li><b>보정</b>: 예리도, 조건부 스킬, 병 보정치는 수첩의 다른 화면과 같은 값 사용</li>
<li><b>방어력과 내성</b>: 강화 전 방어구 합계</li>
<li><b>CSV</b>: 「추천」과 「미장착」 뒤의 숫자는 약점 명중률</li></ul></details>
<details><summary>측정하지 않은 항목</summary><ul>
<li>상처의 추가 효과</li><li>실제 연계 공격과 회피 시간</li><li>솔로와 멀티의 클리어 시간</li><li>소재 수집 시간과 장비 교체 시점. 실측 자료가 없어 종합 점수도 매기지 않음</li></ul></details>
<p><a href="https://mhworld.kiranico.com/en/skilltrees/bdpnb/weakness-exploit">약점 특효</a> / <a href="https://mhworld.kiranico.com/en/monsters/yA8Ub/begimo">베히모스 육질</a> / <a href="https://github.com/silsilchy-star/mhw-iceborne-guide/blob/main/docs/js/trial.js">계산 코드</a></p>
<script>
document.querySelector('button').onclick=async function(){
this.disabled=true;
try{const res=await fetch('trials.csv.gz');if(!res.ok)throw Error();const bytes=await res.arrayBuffer();const zip=new Uint8Array(bytes)[0]===31;
const blob=zip?await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).blob():new Blob([bytes]);
const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='MHW-trials.csv';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000)}
catch(e){location.href='trials.csv.gz'}finally{this.disabled=false}
}
</script></html>`;
const packed=require('node:zlib').gzipSync(csv,{level:9});
assert.equal(require('node:zlib').gunzipSync(packed).toString(),csv);
if(process.argv.includes('--write')){
 fs.writeFileSync('trials.csv.gz',packed);fs.writeFileSync('trial-report.html',html);
}else{
 assert.equal(require('node:zlib').gunzipSync(fs.readFileSync('trials.csv.gz')).toString(),csv);
 assert.equal(fs.readFileSync('trial-report.html','utf8').replaceAll('\r\n','\n'),html);
}
