import test from "node:test";
import assert from "node:assert/strict";
import gp from "../../altleague/room/grand-prix.js";

test("sector colours compare completed references at millisecond precision",()=>{
  assert.equal(gp.sectorMark(16000),"base");
  assert.equal(gp.sectorMark(16000,undefined,16000),"equal");
  assert.equal(gp.sectorMark(16000,16000,17000),"equal");
  assert.equal(gp.sectorMark(16000,16001,15999),"pb");
  assert.equal(gp.sectorMark(16000,16001),"pb");
  assert.equal(gp.sectorMark(16000,undefined,16001),"best");
  assert.equal(gp.sectorMark(16000,15999,17000),"slow");
  assert.equal(gp.sectorMark(16000,undefined,15999),"base");
});

test("practice interpolates a skipped boundary and keeps only explicit personal benchmarks",()=>{
  const prior=[20000,21000,19000];
  const s=gp.practice("medium","driver",{},prior),p=s.player;
  p.distance=gp.length/3-1;
  p.speed=40;
  s.elapsed=18;
  gp.step(s,{},.1);
  assert.deepEqual(p.splits.map(({ms,delta,mark})=>[ms,delta,mark]),[[18025,-1975,"pb"]]);
  gp.step(s,{},.1);
  assert.equal(p.splits.length,1);
  assert.deepEqual(prior,[20000,21000,19000]);
  assert.deepEqual(s.sectorTargets,[]);
  assert.throws(()=>gp.classify(s));
});

test("qualifying uses rival splits, fresh grid starts empty and sector sums reconcile for all laps",()=>{
  const q=gp.qualifying();
  assert.equal(q.sectorTargets.length,3);
  assert(q.sectorTargets.every(t=>t>5000 && t<40000));
  assert(q.sectorTargets.reduce((a,b)=>a+b)/1000<=q.targets[0]+.01);
  q.sectorTargets[0]=0;
  assert(gp.qualifying().sectorTargets[0]>0);
  const race=gp.grid("medium","assisted",null,{drawnSlot:8}),p=race.player;
  assert.deepEqual(race.sectorTargets,[]);
  assert.equal(p.distance,-49);
  for(let i=0;i<60*300 && !race.finished;i++){
    const target=gp.sample(p.distance).target;
    gp.step(race,{gas:p.speed<target,brake:p.speed>target+1},1/60);
  }
  assert.equal(p.splits.length,9);
  for(const c of race.cars)for(const [i,t] of c.times.entries()){
    const splits=c.splits.slice(i*3,i*3+3);
    assert.equal(splits.length,3);
    assert(Math.abs(splits.reduce((sum,a)=>sum+a.ms,0)-t*1000)<=1.5);
    assert.equal(splits.at(-1).at,c.times.slice(0,i+1).reduce((a,b)=>a+b));
  }
  assert.equal(p.splits[3].delta,p.splits[3].ms-p.splits[0].ms);
  const before=structuredClone(race);
  gp.classify(race);
  assert.deepEqual(race,before);
});

test("within one tick comparisons follow the crossing order and freeze at the line",()=>{
  const s=gp.grid(),p=s.player,r=s.cars[0];
  for(const c of [p,r]){
    c.speed=40;
    c.lane=0;
    c.distance=gp.length/3-(c===p?1:3);
  }
  r.lane=4;
  s.elapsed=20;
  gp.step(s,{},.1);
  assert.equal(p.splits[0].mark,"base");
  assert(s.sectorTargets[0]>p.splits[0].ms);
  s.sectorTargets[0]=1;
  assert.equal(p.splits[0].mark,"base");
});
