import test from 'node:test';
import assert from 'node:assert/strict';
import season from '../../altleague/web/season.js';

const option = (raceId,driver,limit=18)=>({raceId,session:'race',driver,outcomes:Array(limit).fill({})});
const options = [option('1140','lando-norris'),option('1127','fernando-alonso'),
  option('1133','fernando-alonso'),option('1135','alexander-albon'),option('1135','liam-lawson')];

test("presets use only supported entries and omit incomplete templates",()=>{
  const templates=season.presets(options);
  assert.ok(templates.length>=2);
  for(const {edits} of templates){
    assert.equal(season.group(edits).size,edits.length);
    assert.ok(edits.every(e=>options.includes(e.race)));
  }
  assert.deepEqual(season.presets([]),[]);
  assert.deepEqual(season.presets([option('1140','lando-norris',2)]),[]);
});

test("preview changes are isolated until explicitly applied",()=>{
  const original=season.presets(options);
  const preview=season.presets(options);
  preview[0].edits[0].position=1;
  assert.notEqual(original[0].edits[0].position,1);
  assert.deepEqual(season.presets(options),original);
});

test("Haas template uses one car per weekend, even where teammates differ",()=>{
  const haas=[option('1131','oliver-bearman'),option('1132','esteban-ocon')];
  const [preset]=season.presets(haas);
  assert.deepEqual(preset.edits.map(e=>e.race),haas);
  assert.deepEqual(preset.edits.map(e=>e.position),[10,10]);
});
