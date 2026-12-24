import test from 'node:test';
import assert from 'node:assert/strict';
import season from '../../altleague/web/season.js';

const option = {season:2025,snapshot:'fixture',engine:'v1',rules:'4',schema:1,
  driver:'a',session:'race',raceId:'1',outcomes:[{},{}]};
const options = [option,{...option,driver:'b'},{...option,raceId:'2',rules:'5'}];
const edit = (index,position=1)=>({race:options[index],position});

test('season files round-trip across editions and are independent of edit order',()=>{
  const both=[edit(2,2),edit(0)];
  const json=season.encode(both);
  assert.equal(json,season.encode([...both].reverse()));
  assert.deepEqual(season.decode(json,options),[edit(0),edit(2,2)]);
  assert.equal(both[0].position,2);
  assert.equal(JSON.parse(json).edits[1].rules,'5');
});

test('reject duplicate and conflicting sessions, stale and malformed imports atomically',()=>{
  for(const second of [edit(0),edit(0,2),edit(1)]) {
    assert.throws(()=>season.encode([edit(0),second]),/session/);
    const file=JSON.parse(season.encode([edit(0)]));
    file.edits.push(JSON.parse(season.encode([second])).edits[0]);
    assert.throws(()=>season.decode(JSON.stringify(file),options),/session/);
  }
  const valid=season.encode([edit(0),edit(2)]);
  for(const invalid of [valid.replace('"v1"','"v0"'),valid.replace('"a"','"x"'),
    valid.replace('"position":1','"position":0'),valid.replace('true','false'),
    '{}','[]','null','{',valid+' '.repeat(40000)]) {
    assert.throws(()=>season.decode(invalid,options));
  }
});
