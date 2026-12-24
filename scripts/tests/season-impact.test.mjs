import test from 'node:test';
import assert from 'node:assert/strict';
import season from '../../altleague/web/season.js';

const row=(id,team,position,points)=>({id,team,position,points});
const sessions=[
  {key:"1/sprint",session:"sprint",rows:[row("a","red",1,8),row("b","blue",2,7)]},
  {key:"1/race",session:"race",rows:[row("a","red","NC",0),row("b","blue",1,25)]},
  {key:"2/race",session:"race",rows:[row("a","blue",1,25),row("b","red","NC",0)]}
];
function edit(raceId,first,second) {
  const race=[{id:first,after:1,afterPoints:25},{id:second,after:2,afterPoints:18}];
  return {race:{raceId,session:"race",outcomes:[{race}]},position:1};
}
const edits=[edit("1","a","b"),edit("2","b","a")];

test("combine independent events with transfers, running totals and per-session points",()=>{
  const result=season.compare(sessions,edits);
  assert.deepEqual(result,season.compare(sessions,[...edits].reverse()));
  assert.deepEqual(result.drivers.map(r=>[r.id,r.beforePoints,r.afterPoints]),[["a",33,51],["b",32,50]]);
  assert.deepEqual(result.teams.map(r=>[r.id,r.beforePoints,r.afterPoints,r.beforeRank,r.afterRank]),
    [["red",8,58,2,1],["blue",57,43,1,2]]);
  assert.deepEqual(result.drivers[0].timeline.map(r=>[r.key,r.delta,r.actual,r.scenario]),
    [["1/sprint",0,8,8],["1/race",25,8,33],["2/race",-7,33,51]]);
  assert.equal(season.compare(sessions,[edits[0]]).drivers[0].afterPoints,58);
  assert.ok(season.compare(sessions,[]).teams.every(r=>r.delta===0));
});

test("GP countback includes positions outside points and ignores sprint order",()=>{
  const results=season.compare([
    {key:"1/sprint",session:"sprint",rows:[row("b","red",9,0),row("a","blue",10,0)]},
    {key:"1/race",session:"race",rows:[row("b","red",13,0),row("a","blue",11,0)]}
  ],[]);
  assert.equal(results.drivers[0].id,"a");
  assert.equal(results.drivers[1].afterRank,2);
  const tied=season.compare(sessions.slice(0,1).map(s=>({...s,rows:s.rows.map(r=>({...r,points:0}))})),[]);
  assert.ok(tied.drivers.every(r=>r.afterTied && r.afterRank===1));
});
