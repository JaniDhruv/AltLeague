// Run after python -m altleague.demo. Parse local JSON assignments without executing generated code.
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import lab from '../altleague/web/season.js';
import codec from '../altleague/web/scenario-files.js';

const lines=readFileSync('data/normalized/cases.js','utf8').trim().split(/\r?\n/);
const [cases,calendar]=lines.slice(0,2).map(line=>JSON.parse(line.slice(line.indexOf(' = ')+3,-1)));
assert.equal(calendar.length,30);
assert.equal(cases.length,10);
const read = name => JSON.parse(readFileSync('docs/data-audit/2025-'+name+'.json','utf8'));
const official = read('official-oracles');
const baseline = lab.compare(calendar,[]);
for(const [key,table] of [['drivers','driverStandings'],['teams','constructorStandings']]){
  assert.deepEqual(baseline[key].map(r=>[r.id,r.afterPoints]),official[table]);
  assert.ok(baseline[key].every(r=>!r.afterTied && !r.delta));
}
const field = key => calendar.find(s=>s.key===key).rows;
const car = (key,num) => field(key).find(r=>r.car===num);
assert.equal(car('1140/race',4).position,18);
assert.equal(car('1140/race',4).eligible,true);
assert.equal(car('1126/race',6).position,'DNS');
assert.equal(car('1134/race',18).position,'WITHDRAWN');
assert.equal(car('1131/race',7).id,'jack-doohan');
assert.equal(car('1132/race',43).id,'franco-colapinto');
const acceptance = read('acceptance');
for(const [number, points] of Object.entries(acceptance.sprint.pointsByCar)){
  assert.equal(car('1127/sprint',Number(number)).points,points);
}
for(const transfer of acceptance.transfers){
  const totals={};
  for(const session of calendar){
    const row=car(session.key,transfer.car);
    totals[row.team]=(totals[row.team]??0)+row.points;
  }
  assert.deepEqual(totals,transfer.pointsByConstructor);
}
const dsqs=calendar.flatMap(s=>s.rows).filter(r=>r.position==='DSQ');
assert.equal(dsqs.length,6);
assert.ok(dsqs.every(r=>!r.eligible && r.points===0));
let count=0;
for(const race of cases) {
  const session=lab.key(race);
  const original=field(session);
  assert.ok(original.find(r=>r.id===race.driver).eligible);
  assert.equal(race.outcomes.length,original.filter(r=>Number.isInteger(r.position)||r.id===race.driver).length);
  race.outcomes.forEach((expected,i)=>{
    const file=codec.encode(race,i+1);
    assert.equal(codec.decode(file,cases).position,i+1);
    assert.deepEqual(expected.race.map(r=>r.id).sort(),original.map(r=>r.id).sort());
    for(const old of original.filter(r=>r.id!==race.driver && !Number.isInteger(r.position))){
      const current=expected.race.find(r=>r.id===old.id);
      assert.equal(current.after,old.position);
      assert.equal(current.afterPoints,0);
    }
    const got=lab.compare(calendar,[{race,position:i+1}]);
    for(const key of ['drivers','teams']) {
      assert.equal(got[key].length,expected[key].length);
      for(const row of expected[key]) {
        const match=got[key].find(r=>r.id===row.id);
        for(const field of Object.keys(row)) {
          assert.equal(match[field],row[field],race.raceId+' '+row.id+' '+field);
        }
      }
    }
    count++;
  });
}
assert.equal(count,182);
console.log(count,'single edits agree with all Python standings and ranks');
