import test from "node:test";
import assert from "node:assert/strict";
import gp from "../../altleague/room/grand-prix.js";

function flag(position){
  const s=gp.grid("medium","driver",50);
  s.finished=true;
  s.elapsed=165;
  s.cars.forEach((c,i)=>{
    const rank=i===0?position:i<position?i:i+1;
    c.finish=rank<=position?165-(position-rank)*1.234:null;
    c.distance=gp.length*3+(position-rank)*12;
    c.times=c.finish?[55,55,c.finish-110]:[55,55];
    c.lastLine=c.finish??110;
    c.speed=45;
    c.gear=4;
  });
  return s;
}

test("project the rest of the field through the line without changing the frozen race",()=>{
  const s=flag(3);
  const frozen=structuredClone(s);
  const rows=gp.classify(s);
  assert.deepEqual(s,frozen);
  assert.deepEqual(gp.classify(s),rows);
  assert.equal(rows.length,8);
  assert.deepEqual(rows.map(r=>r.points),[25,18,15,12,10,8,6,4]);
  assert.equal(rows[2].name,"YOU");
  assert.equal(rows[2].finish,165);
  assert.equal(rows[0].finish,s.cars[1].finish);
  assert.equal(rows[1].finish,s.cars[2].finish);
  for(const [i,row] of rows.entries()){
    assert.equal(row.estimated,i>2);
    assert(Number.isFinite(row.finish));
    if(i)assert(row.finish>rows[i-1].finish);
  }
});

test("all eight places award race points and only unfinished cars have estimates",()=>{
  for(let place=1;place<=8;place++){
    const rows=gp.classify(flag(place));
    assert.equal(rows[place-1].name,"YOU");
    assert.equal(rows.filter(r=>r.estimated).length,8-place);
    assert.equal(rows[place-1].points,[25,18,15,12,10,8,6,4][place-1]);
  }
  assert.throws(()=>gp.classify(gp.qualifying()),/race/i);
  assert.throws(()=>gp.classify(gp.grid()),/race/i);
});

test("an overtake after the flag changes the projected order, including a lapped car",()=>{
  const s=flag(1),[,a,b,last]=s.cars;
  a.speed=0;
  b.speed=65;
  last.distance-=gp.length;
  last.times.pop();
  last.lastLine=55;
  const rows=gp.classify(s);
  assert.equal(rows[1].name,b.name);
  assert.equal(rows.at(-1).name,last.name);
  assert(rows.at(-1).finish>200);
});
