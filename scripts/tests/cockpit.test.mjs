import test from "node:test";
import assert from "node:assert/strict";
import gp from "../../altleague/room/grand-prix.js";

function solo(distance=100,speed=42){
  const s=gp.grid("medium","driver");
  s.cars=[s.player];
  Object.assign(s.player,{distance,speed,lane:0});
  return s;
}
function drive(s,input,ticks){
  for(let i=0;i<ticks;i++) gp.step(s,input,1/60);
  return s.player;
}
test("driver must turn in at a bend, with limited grip under braking",()=>{
  const coast=drive(solo(355,35),{},36);
  const turn=drive(solo(355,35),{right:true},36);
  const brake=drive(solo(355,35),{right:true,brake:true},36);
  assert(coast.lane< -1);
  assert(turn.lane>coast.lane+1);
  assert(turn.heading>coast.heading);
  assert(brake.cornerForce<turn.cornerForce);
});
test("steering has inertia, responds to analogue input and scrubs speed at the barrier",()=>{
  const s=solo();
  const p=drive(s,{steer:.5},4);
  assert(p.wheel>0 && p.wheel<.5);
  drive(s,{right:true},100);
  assert(p.impact>0 && p.speed<30);
  assert(Math.abs(p.lane)<=8);
  drive(s,{left:true,gas:true},55);
  assert(p.lane<7);
});
test("deployment consumes stored energy, braking recovers it and no energy means no assist",()=>{
  const s=solo(),p=s.player,start=p.energy;
  drive(s,{gas:true,deploy:true},30);
  assert(p.energy<start && p.deployed);
  assert(p.speed>drive(solo(),{gas:true},30).speed);
  const spent=p.energy;
  drive(s,{brake:true,deploy:true},15);
  assert(!p.deployed && p.energy>spent && p.energy<=1);
  p.energy=0;
  drive(s,{gas:true,deploy:true},1);
  assert(!p.deployed);
});
test("manual paddle shifts change revs and protect against over-revving",()=>{
  const s=solo(100,20),p=s.player;
  p.manual=true;
  drive(s,{gas:true},1);
  const before=p.rpm;
  gp.shift(p,1);
  drive(s,{gas:true},1);
  assert.equal(p.gear,2);
  assert(p.rpm<before);
  p.speed=30;
  gp.shift(p,-1);
  assert.equal(p.gear,2);
  drive(s,{gas:true},90);
  assert(p.speed<33);
});
test("a stationary driver can turn the wheel without moving or rotating the car",()=>{
  const p=drive(solo(0,0),{right:true},30);
  assert(p.wheel>.9);
  assert.deepEqual([p.distance,p.lane,p.heading],[0,0,0]);
});

test("the complete circuit can be driven within the barriers using steering and pedals",()=>{
  const s=gp.grid("medium","driver"),p=s.player;
  for(let i=0;i<60*240 && !s.finished;i++){
    const bend=gp.sample(p.distance+5);
    const target=bend.target*.96;
    const steer=bend.curve*p.speed**2/28-p.lane*.15-p.heading*2;
    gp.step(s,{steer,gas:p.speed<target,brake:p.speed>target+2},1/60);
    assert.equal(p.impact,0);
  }
  assert(s.finished);
  assert.equal(p.times.length,3);
  assert(p.times.every(n=>n>0));
});
