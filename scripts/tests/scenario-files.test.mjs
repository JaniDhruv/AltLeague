import test from 'node:test';
import assert from 'node:assert/strict';
import codec from '../../altleague/web/scenario-files.js';

const race = {schema:1, season:2025, session:'race', raceId:'1140', driver:'lando-norris',
  snapshot:'fixture', rules:'2025-issue-5', engine:'explicit-2025-v1', outcomes:[{}, {}, {}, {points:435}]};

test('exports enforce the same bounds as imports, including both endpoints',()=>{
  for(const position of [1,4]){
    assert.equal(codec.decode(codec.encode(race,position),[race]).position,position);
  }
  for(const position of [0,-1,5,1.5,NaN,Infinity,false,"4",null,undefined]){
    assert.throws(()=>codec.encode(race,position),/position/);
  }
});

test('round trip includes the assumption and versions but no result data', () => {
  const text = codec.encode(race, 4);
  const value = JSON.parse(text);
  assert.equal(value.acknowledged, true);
  assert.equal(value.snapshot, race.snapshot);
  assert.equal(value.rules, race.rules);
  assert.equal(value.engine, race.engine);
  assert.equal(value.schema, 1);
  assert.ok(!text.includes('435'));
  assert.deepEqual(codec.decode(text,[race]), {race, position:4});
});

test('reject stale, forged, malformed or unsupported scenarios', () => {
  const valid = JSON.parse(codec.encode(race, 4));
  for (const change of [{schema:2},{season:'2025'},{snapshot:'bad'},{engine:'bad'},{rules:'old'},
    {driver:'someone'},{session:'sprint'},{raceId:1140},{acknowledged:false},{position:true},
    {position:0},{position:5},{position:1.5},{points:99},{position:undefined}]) {
    assert.throws(()=>codec.decode(JSON.stringify({...valid,...change}),[race]));
  }
  for (const text of ['{','[]','null',' '.repeat(5000)+JSON.stringify(valid)]) {
    assert.throws(()=>codec.decode(text,[race]));
  }
});
