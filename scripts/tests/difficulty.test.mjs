import test from "node:test";
import assert from "node:assert/strict";
import gp from "../../altleague/room/grand-prix.js";

const levels=["easy","medium","hard"];
const dt=1/60;

test("tiers set distinct qualifying and race pace with the same cars in both views",()=>{
  let previous;
  for(const difficulty of levels){
    const settings={difficulty,assist:"full"};
    const q=gp.qualifying("medium","driver",settings);
    assert.equal(q.difficulty,difficulty);
    assert.deepEqual(gp.qualifying("medium","assisted",settings).targets,q.targets);
    const race=gp.grid("medium","driver",q.targets[2],settings);
    assert.equal(race.difficulty,difficulty);
    assert.equal(race.cars.indexOf(race.player),3);
    assert.deepEqual(race.cars.filter(c=>c!==race.player).map(c=>c.qualifyingTime),q.targets);
    // Start behind a clear field, leave the player stationary.
    const pack=gp.grid("medium","assisted",Infinity,settings);
    for(let i=0;i<45*60;i++)gp.step(pack,{},dt);
    const leader=gp.order(pack)[0].distance;
    if(previous){
      assert(q.targets.every((t,i)=>t<previous.targets[i]));
      assert(leader>previous.leader+20);
    }
    previous={targets:q.targets,leader};
  }
});

test("rivals share the gearbox, grip limits and wall penalties",()=>{
  const s=gp.grid(),c=s.cars[0];
  for(let i=0;i<180;i++)gp.step(s,{},dt);
  assert(c.gear>1 && c.rpm>0);
  Object.assign(c,{distance:100,lane:7.999,heading:.4,speed:50});
  gp.step(s,{},dt);
  assert(c.impact>0 && c.speed<30);
});

test("changing the camera alone never changes a lap, including ERS and shifts",()=>{
  for(const assist of ["full","light","off"]){
    const settings={difficulty:"medium",assist};
    const a=gp.qualifying("soft","assisted",settings);
    const b=gp.qualifying("soft","driver",settings);
    for(let i=0;i<1500;i++){
      const input={gas:true,deploy:i<240,right:i>250 && i<280};
      gp.step(a,input,dt);
      gp.step(b,input,dt);
    }
    assert.deepEqual(a.player,b.player);
  }
});

test("steering help is adjustable and still lets the player pick a passing line",()=>{
  const laps=["full","light","off"].map(assist=>{
    const s=gp.qualifying("medium","driver",{difficulty:"medium",assist});
    let hits=0;
    for(let i=0;i<150*60&&!s.finished;i++){
      const p=s.player,target=gp.sample(p.distance).target*gp.grip(p);
      const before=p.impact;
      gp.step(s,{gas:p.speed<=target,brake:p.speed>target+1},dt);
      if(!before && p.impact)hits++;
    }
    assert(s.finished);
    return {time:s.player.finish,hits};
  });
  assert.equal(laps[0].hits,0);
  assert(laps[0].time<laps[1].time && laps[1].time<laps[2].time);
  const s=gp.qualifying("medium","driver",{difficulty:"easy",assist:"full"});
  for(let i=0;i<150;i++)gp.step(s,{gas:true,right:true},dt);
  assert(s.player.lane>2 && s.player.lane<6);
});
