import test from "node:test";
import assert from "node:assert/strict";
import ceremony from "../../altleague/room/ceremony.js";

function result(place){
  const rows=Array.from({length:8},(_,i)=>({
    player:i+1===place,name:"Car "+(i+1),color:"#bcff38",points:[25,18,15,12,10,8,6,4][i],
    estimated:i+1>place,finish:162+i
  }));
  const saved=ceremony.snapshot(rows,6,"soft");
  rows[0].name="mutated";
  assert.equal(saved.rows[0].name,"Car 1");
  assert(Object.isFrozen(saved.rows[0]));
  return saved;
}
test("each finish keeps its actual classification, grid, points and ceremony",()=>{
  for(let p=1;p<=8;p++){
    const s=result(p);
    assert.equal(s.position,p);
    assert.equal(s.grid,6);
    assert.equal(s.rows[p-1].points,[25,18,15,12,10,8,6,4][p-1]);
    assert.equal(s.kind,p===1?"victory":p<=3?"podium":"garage");
    assert.deepEqual(s.steps.map(row=>row.name),p<=3?["Car 2","Car 1","Car 3"]:[]);
    if(p===1)assert(s.steps[0].estimated && s.steps[2].estimated);
    const pose=ceremony.pose(s,3);
    assert.equal(!!pose.trophy,p===1);
    assert.equal(pose.confetti>0,p<=3);
    assert.equal(pose.cheer,p<=3);
    if(p>3)assert.notEqual(pose.nod,ceremony.pose(s,0).nod);
  }
});
test("the winner lifts the cup above the helmet, with both hands attached",()=>{
  const s=result(1);
  const first=ceremony.pose(s,0),high=ceremony.pose(s,3);
  assert(high.trophy.y-first.trophy.y>.55);
  assert(high.trophy.y>1.8);
  assert(high.trophy.y-high.trophy.base>1.88,"trophy clears the top of the helmet");
  assert(high.confetti>ceremony.pose(result(2),3).confetti);
  const length=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
  for(let t=0;t<ceremony.duration;t+=.05){
    const p=ceremony.pose(s,t);
    for(const side of [-1,1]){
      const {hand,elbow,shoulder}=ceremony.arm(side,p.trophy);
      assert.deepEqual(hand,[side*.205,p.trophy.y,p.trophy.z]);
      assert(Math.abs(length(hand,elbow)-.34)<1e-6);
      assert(Math.abs(length(shoulder,elbow)-.35)<1e-6);
    }
  }
});

test("the full crew fits at both edges of a portrait shot",()=>{
  for(const aspect of [320/844,320/640,390/844,1,1.6]){
    const p=ceremony.pose(result(1),3);
    const {d}=ceremony.camera(p,aspect);
    assert((d-.8)*aspect/2.55>2.63);
    assert(p.floorDepth/2>=d,"the quay reaches past the camera in portrait");
  }
});

test("the mechanic and driver hold the same tablet throughout the quiet finish",()=>{
  for(const t of [0,1.4,3.5,5.8]){
    const {grips}=ceremony.tablet(ceremony.pose(result(4),t));
    const [a,b]=grips;
    assert(Math.abs(Math.hypot(...a.map((v,i)=>v-b[i]))-.49)<.0001);
  }
});
test("replay is deterministic, and reduced motion holds a still without confetti",()=>{
  for(const p of [1,2,3,4,8]){
    const s=result(p),before=structuredClone(s);
    const a=ceremony.pose(s,2.4);
    ceremony.pose(s,9);
    assert.deepEqual(ceremony.pose(s,2.4),a);
    const still=ceremony.pose(s,0,true);
    assert.equal(still.confetti,0);
    assert.deepEqual(still,ceremony.pose(s,4,true));
    assert.deepEqual(s,before);
  }
});
