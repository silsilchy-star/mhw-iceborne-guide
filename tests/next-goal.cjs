const fs = require('node:fs'), vm = require('node:vm'), assert = require('node:assert/strict');
const read = f => fs.readFileSync(require('node:path').join(__dirname, '../docs/js', f), 'utf8');
const data = read('data.js'), app = read('app.js');
const D = JSON.parse(data.slice(data.indexOf('{'), data.lastIndexOf('}') + 1));
const ctx = {D, X:Object.fromEntries(D.quests.map(q => [q.id,q]))};
vm.runInNewContext(app.slice(app.indexOf('var assignments ='), app.indexOf('function progressInput')),ctx);
const run = (ids, fields=[], opts={}) => ctx.guideNext({
  done:Object.fromEntries(ids.map(i=>[i,1])), field:Object.fromEntries(fields.map(i=>[i,1])), ...opts
});
const next = (...args) => run(...args).quests.map(q=>q.id).join();
assert.equal(next([]),'q101');
assert.equal(run(['q103']).field.id,'f1');
assert.equal(next(['q103'],['f1']),'q201');
assert.equal(next(['q501']),'q502,q503');
assert.equal(next(['q503']),'q502');
assert.equal(next(['q502','q503']),'q504');
assert.equal(next(['q801','q803']),'q802');
assert.equal(run(['q804']).expansion,true);
assert.equal(next(['q804'],[],{mr:1}),'q1101');
assert.equal(run(['q1602']).field.id,'f5');
assert.equal(next([],[],{mr:49}),'q1603');
assert.equal(next([],[],{mr:70}),'q1605');
assert.equal(next(['q1605']),'');
for (let r=1;r<=999;r++) for(const k of ['hr','mr']) {
  const result=run([],[],{[k]:r});
  assert(result.estimate && result.quests.every(q=>q && q.seg[0]===(k==='mr'?'I':'W')));
}
for(const q of ctx.assignments) assert(!run([q.id]).quests.includes(q));
console.log('OK',ctx.assignments.length,'assignments and 1998 rank inputs');
