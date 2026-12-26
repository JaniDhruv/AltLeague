import test from "node:test";
import assert from "node:assert/strict";
import radio from "../../altleague/room/radio.js";
import gp from "../../altleague/room/grand-prix.js";

function make(enabled=true){
  const next=radio.create();
  return (t,phase,position=4,lap=1,on=enabled)=>next({phase,position,lap,enabled:on},t);
}

test("Rio calls the earned slot once, then waits for lights out",()=>{
  for(let i=1;i<=8;i++){
    const step=make();
    assert.equal(step(0,"grid"),null);
    assert.equal(step(1,"solo"),null);
    assert.equal(step(2,"qualified",i).id,"grid"+i);
    assert.equal(step(7,"qualified",i),null);
    assert.equal(step(8,"lights",i),null);
    assert.equal(step(11,"drive",i).id,"start");
    assert.equal(step(16,"drive",i),null);
  }
});

test("a repass cancels pending or spoken praise, with quiet time between calls",()=>{
  const step=make();
  assert.equal(step(0,"drive").id,"start");
  step(4,"drive");
  assert.equal(step(5,"drive",3),null);
  assert.equal(step(5.35,"drive"),null);
  assert.equal(step(8,"drive"),null);
  step(9,"drive",3);
  assert.equal(step(10.5,"drive",3).id,"gain");
  assert.equal(step(10.6,"drive"),null);
  assert.equal(step(11,"drive"),null);
  assert.equal(step(12.2,"drive").id,"loss");
  assert.equal(step(13,"pause"),null);
  assert.equal(step(14,"drive"),null);
  assert.equal(step(20,"drive"),null);
});

test("pending calls yield to the last lap and finish, which match the classification",()=>{
  for(const [position,id] of [[1,"win"],[2,"podium"],[3,"podium"],[4,"finish"],[8,"finish"]]){
    const step=make();
    step(0,"drive");
    step(5,"drive",3,2);
    assert.equal(step(5.5,"drive",3,3).id,"last");
    assert.equal(step(10,"drive",3,3),null);
    assert.equal(step(55,"flag",position,3).id,id);
    assert.equal(step(55.1,"closed"),null);
    assert.equal(step(56,"grid"),null);
    assert.equal(step(57,"qualified",2).id,"grid2");
  }
});

test("disable, pause and restart discard old events and never replay a race start",()=>{
  const step=make();
  step(0,"drive");
  assert.equal(step(.4,"drive",4,1,false),null);
  assert.equal(step(2,"drive"),null);
  step(6,"drive",2);
  step(6.5,"pause",2);
  assert.equal(step(9,"drive",2),null);
  assert.equal(step(16,"drive",2),null);
  step(20,"pause",2);
  assert.equal(step(21,"qualified",4),null,"a race restart is not a new qualifying lap");
  step(22,"lights",4);
  assert.equal(step(25,"drive",4).id,"start");
});

test("final lap stays queued when a repass invalidates an active position report",()=>{
  const step=make();
  step(0,"drive");
  step(12,"drive",3,2);
  assert.equal(step(13.25,"drive",3,2).id,"gain");
  assert.equal(step(13.5,"drive",4,3),null);
  assert.equal(step(14.8,"drive",4,3).id,"last");
  assert.equal(step(15,"flag",4,3).id,"finish");
  assert.equal(step(20,"flag",4,3),null);
});

test("stale position calls do not survive a long frame gap",()=>{
  const step=make();
  step(0,"drive");
  step(1,"drive",2);
  assert.equal(step(9,"drive",2),null);
});

test("identical race inputs give identical times, order and points with radio on and off",()=>{
  function drive(enabled){
    const s=gp.grid("medium","driver",59,{difficulty:"easy",assist:"full"});
    const step=make(enabled);
    for(let i=0;i<60*400 && !s.finished;i++){
      const p=s.player,target=gp.sample(p.distance).target*gp.grip(p);
      gp.step(s,{gas:p.speed<target,brake:p.speed>target+1},1/60);
      step(s.elapsed,"drive",gp.order(s).indexOf(p)+1,p.times.length+1);
    }
    assert(s.finished);
    return [s.player.times,gp.classify(s)];
  }
  assert.deepEqual(drive(true),drive(false));
});
