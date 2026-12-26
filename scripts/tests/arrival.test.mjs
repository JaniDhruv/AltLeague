import assert from "node:assert/strict";
import test from "node:test";
import {createRequire} from "node:module";
const require=createRequire(import.meta.url);
const garage=()=>require("../../altleague/room/arrival.js");

test("the car stops before the jack engages, then pivots around the rear axle",()=>{
  const {pose,duration}=garage();
  assert(pose(0).x>7);
  assert(pose(1).x>pose(2).x);
  assert.equal(pose(3.5).x,0);
  assert.equal(pose(3.5).lift,0);
  assert(pose(duration).lift>.075);
  for(let i=0;i<=duration*60;i++){
    const p=pose(i/60);
    if(p.lift>0)assert(p.x===0 && p.jack===1);
    assert(Math.abs(p.x+.36*p.spin)<1e-6);
    assert(Math.abs(p.lift-3.72*Math.sin(-p.pitch))<1e-6);
  }
  assert.deepEqual(pose(-1),pose(0));
  assert.deepEqual(pose(100),pose(duration));
});

test("mechanic rolls a front wheel across the lens without sliding",()=>{
  const {pose,duration}=garage();
  const start=pose(0);
  assert(start.wheel>3 && pose(duration).wheel< -4);
  assert(pose(5.7).wheel< -6,"clear the front jack before the final close-up");
  for(const t of [1,2.9,3.7,4.5,5.2,duration]){
    const p=pose(t);
    assert(Math.abs(p.wheel-start.wheel+.36*p.roll)<1e-6);
  }
});

test("the tablet shows the actual five setup choices and selected sidewall",()=>{
  const {tablet}=garage();
  const setup={tyre:"soft",difficulty:"hard",assist:"off",manual:true,view:"assisted"};
  assert.deepEqual(tablet(setup),{colour:"#ff495d",compound:"SOFT",level:"HARD",
    steering:"OFF",gearbox:"MANUAL",camera:"OVERHEAD"});
  assert.deepEqual(tablet({...setup,tyre:"medium",manual:false,view:"driver",assist:"full",difficulty:"easy"}),
    {colour:"#ffce39",compound:"MEDIUM",level:"EASY",steering:"FULL",gearbox:"AUTO",camera:"COCKPIT"});
});
