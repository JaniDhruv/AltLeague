import test from "node:test";
import assert from "node:assert/strict";
import gp from "../../altleague/room/grand-prix.js";

test("local yellow covers concurrent incidents and clears on the simulation clock",()=>{
  const s=gp.grid(),a=s.cars[0],b=s.cars[1];
  assert.deepEqual(gp.cautions(s),[]);
  a.distance=gp.length*.41;a.lane=7;
  b.distance=gp.length*.8;b.impact=.5;
  gp.step(s,{},1/60);
  assert.deepEqual(gp.cautions(s),[2,3]);
  a.lane=0;b.impact=0;
  for(let i=0;i<60;i++)gp.step(s,{},1/60);
  assert.deepEqual(gp.cautions(s),[2,3]);
  for(let i=0;i<95;i++)gp.step(s,{},1/60);
  assert.deepEqual(gp.cautions(s),[]);
});

test("contact on the starting grid is in sector one, finish and restart clear signals",()=>{
  const s=gp.grid(),p=s.player;
  p.contact=.33;
  gp.step(s,{},1/60);
  assert.deepEqual(gp.cautions(s),[1]);
  assert.deepEqual(gp.cautions(gp.grid()),[]);
  p.times=[50,50];s.elapsed=150;
  p.distance=gp.length*3-.1;p.speed=30;
  gp.step(s,{},1/60);
  assert(s.finished);
  assert.deepEqual(gp.cautions(s),[]);
});

test("a rival past the line cannot raise a new flag, a practice excursion can",()=>{
  const s=gp.grid(),r=s.cars[0];
  r.finish=1;r.off=true;
  gp.step(s,{},1/60);
  assert.deepEqual(gp.cautions(s),[]);
  const practice=gp.practice("medium","driver",{difficulty:"medium",assist:"full"});
  practice.player.lane=7;
  gp.step(practice,{},1/60);
  assert.deepEqual(gp.cautions(practice),[1]);
  assert.equal(practice.elapsed,1/60);
});
