import test from "node:test";
import assert from "node:assert/strict";
import gp from "../../altleague/room/grand-prix.js";

const dt=1/60;
const run=(s,input,seconds)=>{
  for(let i=0;i<seconds*60;i++) gp.step(s,input,dt);
};

test("closed circuit with a real grid and advance braking zones",()=>{
  const s=gp.grid("medium");
  assert.equal(s.cars.length,8);
  assert.equal(gp.order(s).indexOf(s.player),5);
  assert.deepEqual(gp.sample(0),gp.sample(gp.length));
  assert(gp.length>1400);
  assert(gp.track.some(p=>p.target<38));
  assert(gp.track.some(p=>p.target>64));
  assert(gp.track.some(p=>p.target<p.limit-12));
  run(s,{},1);
  assert.equal(s.player.speed,0);
  assert(s.cars[0].distance>0);
});

test("manual braking, steering, draft and loss of grip have consequences",()=>{
  const s=gp.grid("soft"),car=s.player;
  run(s,{gas:true},1);
  const speed=car.speed;
  assert(speed>10);
  run(s,{brake:true,right:true},.3);
  assert(car.speed<speed);
  assert(car.lane>0);
  car.speed=55;
  car.distance=100;
  const ahead=s.cars[0];
  ahead.distance=118;
  ahead.lane=car.lane;
  gp.step(s,{gas:true},dt);
  assert(car.drafting);
  car.lane=7.5;
  gp.step(s,{gas:true},dt);
  assert(car.off && car.speed<55);
  car.lane=0;
  car.distance=gp.track.findIndex(p=>p.limit<35)*gp.spacing;
  car.speed=68;
  gp.step(s,{gas:true},dt);
  assert(car.sliding && car.speed<68);
});

test("soft tyres have a grip advantage early and wear faster",()=>{
  const a=gp.grid("soft").player,b=gp.grid("medium").player;
  assert(gp.grip(a)>gp.grip(b));
  a.distance=b.distance=gp.length*2.95;
  assert(gp.grip(a)<gp.grip(b));
});

test("contact costs speed and a clear lane permits a pass",()=>{
  for(const clear of [false,true]) {
    const s=gp.grid(),p=s.player,r=s.cars[0];
    p.distance=100;r.distance=105.5;
    p.speed=44;r.speed=20;p.lane=0;r.lane=clear?4:0;
    run(s,{gas:true},.35);
    assert.equal(p.distance>r.distance,clear);
    if(!clear) assert(p.contact>0 && p.speed<30);
  }
});

test("braking for the apex beats holding the throttle and the field can be beaten",()=>{
  function finish(flat){
    const s=gp.grid(),p=s.player;
    for(let i=0;i<60*300 && !s.finished;i++){
      const target=gp.sample(p.distance).target*gp.grip(p);
      gp.step(s,{gas:flat||p.speed<=target,brake:!flat&&p.speed>target+1},dt);
    }
    assert(s.finished);
    return {time:p.finish,rank:gp.order(s).indexOf(p)+1};
  }
  const clean=finish(false),flat=finish(true);
  assert(clean.time<flat.time);
  assert.equal(clean.rank,1);
  assert(flat.rank>clean.rank);
});
test("laps, classification and finish are stable even if a rival is lapped",()=>{
  const s=gp.grid(),p=s.player;
  s.cars[0].distance=-gp.length;
  for(let i=0;i<60*300 && !s.finished;i++) {
    const target=gp.sample(p.distance).target*gp.grip(p);
    gp.step(s,{gas:p.speed<=target,brake:p.speed>target+1},dt);
  }
  assert(s.finished);
  assert.equal(p.times.length,3);
  assert(p.times.every(t=>t>0));
  assert(Math.abs(p.times.reduce((a,b)=>a+b)-p.finish)<.001);
  assert(gp.order(s).indexOf(p)<7);
  const end=structuredClone(s);
  gp.step(s,{gas:true},dt);
  assert.deepEqual(s,end);
});
