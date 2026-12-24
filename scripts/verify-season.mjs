// Run after python -m altleague.demo. Parse local JSON assignments without executing generated code.
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import lab from '../altleague/web/season.js';

const lines=readFileSync('data/normalized/cases.js','utf8').trim().split(/\r?\n/);
const [cases,calendar]=lines.slice(0,2).map(line=>JSON.parse(line.slice(line.indexOf(' = ')+3,-1)));
assert.equal(calendar.length,30);
assert.equal(cases.length,10);
let count=0;
for(const race of cases) {
  race.outcomes.forEach((expected,i)=>{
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
