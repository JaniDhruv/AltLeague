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
  assert.equal(gp.order(s).indexOf(s.player),7); // No qualifying time.
  assert.deepEqual(gp.sample(0),gp.sample(gp.length));
  assert(gp.length>1400);
  assert(gp.track.some(p=>p.target<38));
  assert(gp.track.some(p=>p.target>64));
  assert(gp.track.some(p=>p.target<p.limit-12));
  run(s,{},1);
  assert.equal(s.player.speed,0);
  assert(s.cars[0].distance>0);
});

test("skipping qualifying draws every grid slot without inventing a lap",()=>{
  const setup={difficulty:"hard",assist:"light"};
  const rivals=gp.grid("soft","driver",Infinity,setup).cars.slice(0,-1).map(c=>c.name);
  for(let i=0;i<=7;i++){
    for(const draw of [i/8,(i+1)/8-Number.EPSILON]){
      let calls=0;
      const s=gp.grid("soft","driver",null,{...setup,random:()=>{calls++;return draw;}});
      assert.equal(calls,1,"one draw per skipped qualifying");
      assert.equal(s.cars.indexOf(s.player),i);
      assert.equal(s.player.qualifyingTime,null);
      assert.equal(s.drawnSlot,i+1);
      assert.equal(s.player.tyre,"soft");
      assert.equal(s.difficulty,"hard");
      assert.equal(s.assist,"light");
      assert.equal(s.mode,"driver");
      assert.deepEqual(s.cars.filter(c=>c!==s.player).map(c=>c.name),rivals);
      s.cars.forEach((car,j)=>{
        assert.equal(car.distance,-7*j);
        assert.equal(car.lane,j%2?2.25:-2.25);
      });
      const restart=gp.grid("soft","driver",null,{...setup,drawnSlot:s.drawnSlot,random:()=>assert.fail("redraw")});
      assert.deepEqual(restart,s);
    }
  }
});

test("one solo qualifying lap earns a fresh race grid in either view",()=>{
  for(const mode of ["driver","assisted"]){
    const q=gp.qualifying("soft",mode),p=q.player;
    assert.deepEqual(q.cars,[p]);
    assert.equal(p.distance,0);
    assert.equal(q.targets.length,7);
    for(let i=0;i<60*150 && !q.finished;i++){
      const bend=gp.sample(p.distance+5),target=bend.target*.96;
      const steer=bend.curve*p.speed**2/28-p.lane*.15-p.heading*2;
      gp.step(q,{steer,gas:p.speed<target,brake:p.speed>target+2},dt);
    }
    assert(q.finished);
    assert.deepEqual(p.times,[p.finish]);
    const race=gp.grid("soft",mode,p.finish);
    assert.equal(race.player.tyre,"soft");
    assert.equal(race.player.speed,0);
    assert.equal(race.elapsed,0);
    assert.deepEqual(race.player.times,[]);
    if(mode==="driver")assert.equal(race.player.energy,.68);
    assert.equal(race.cars.indexOf(race.player),q.targets.filter(t=>t<=race.player.qualifyingTime).length);
  }
});

test("the timed lap can earn every slot and keeps rival identities and stagger intact",()=>{
  const {targets}=gp.qualifying();
  assert(targets.every((t,i)=>Number.isFinite(t) && t>0 && (!i || t>targets[i-1])));
  const rivals=s=>s.cars.filter(c=>c!==s.player).map(c=>[c.name,c.tyre,c.pace,c.color]);
  const original=rivals(gp.grid());
  for(let slot=0;slot<8;slot++){
    const lap=slot===0?targets[0]-1:targets[slot-1]; // Existing time wins a tie.
    const s=gp.grid("medium","driver",lap);
    assert.equal(gp.order(s).indexOf(s.player),slot);
    assert.deepEqual(rivals(s),original);
    assert.equal(s.player.gear,1);
    assert.equal(s.player.name,"YOU");
    s.cars.forEach((c,i)=>{
      assert.equal(c.distance,-7*i);
      assert.equal(c.lane,i%2?2.25:-2.25);
    });
  }
});

test("qualifying rewards controlled braking over holding the throttle",()=>{
  function slot(flat){
    const q=gp.qualifying(),p=q.player;
    for(let i=0;i<60*150 && !q.finished;i++){
      const target=gp.sample(p.distance).target*gp.grip(p);
      gp.step(q,{gas:flat||p.speed<=target,brake:!flat&&p.speed>target+1},dt);
    }
    assert(q.finished);
    const race=gp.grid("medium","assisted",p.finish);
    return race.cars.indexOf(race.player)+1;
  }
  assert.equal(slot(false),1);
  assert.equal(slot(true),8);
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
  function finish(flat,pass){
    // Keep the original midfield overtaking challenge, now earned by time.
    const s=gp.grid("medium","assisted",gp.qualifying().targets[4]),p=s.player;
    assert.equal(s.cars.indexOf(p),5);
    for(let i=0;i<60*300 && !s.finished;i++){
      const target=gp.sample(p.distance).target*gp.grip(p);
      const traffic=s.cars.some(c=>c!==p && gp.gap(p,c)>-6 && gp.gap(p,c)<30);
      gp.step(s,{gas:flat||p.speed<=target,brake:!flat&&p.speed>target+1,right:pass&&traffic},dt);
    }
    assert(s.finished);
    return {time:p.finish,rank:gp.order(s).indexOf(p)+1};
  }
  const clean=finish(false,true),flat=finish(true,true),blocked=finish(false,false);
  assert(clean.time<flat.time);
  assert.equal(clean.rank,1);
  assert(blocked.rank>clean.rank,"a clean pass should beat staying behind traffic");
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
