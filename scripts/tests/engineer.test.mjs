import assert from "node:assert/strict";
import test from "node:test";
import {createRequire} from "node:module";
const require=createRequire(import.meta.url);
const rig=()=>require("../../altleague/room/engineer.js");

test("eight-second shot resets deterministically with distinct gaze, tablet, tap and release",()=>{
  const {pose}=rig();
  const start=pose(0),look=pose(1.9),tap=pose(3.2),point=pose(5.1),end=pose(8);
  assert(start.pitch>look.pitch+.2 && start.gaze<look.gaze);
  assert(look.tablet<start.tablet-.4);
  assert(tap.tap>.98 && point.point>.98);
  assert(end.tap===0 && end.point===0 && end.focus>.99);
  assert(pose(.84).blink>.9 && start.blink===0);
  assert.deepEqual(pose(-1),start);
  assert.deepEqual(pose(10),end);
  assert.deepEqual(pose(0),start);
});

test("portrait and landscape keep the hand in shot during the headset tap and pit lane gesture",()=>{
  const {pose,model,framing}=rig();
  const hand=model().find(g=>g.name==="hand");
  for(const aspect of [390/844,320/740,1,1.2,1440/900,844/390]){
    for(const time of [3.2,4.8,5.1,5.48]){
      const p=pose(time),m=hand.matrix(p);
      const [sx,sy,tx,ty]=framing(aspect,p);
      for(let i=0;i<hand.vertices.length;i+=10){
        const [x,y,z]=hand.vertices.slice(i,i+3);
        const world=j=>x*m[j]+y*m[j+4]+z*m[j+8]+m[j+12];
        const w=1-world(2)/12;
        assert(Math.abs(tx+sx*world(0)/w)<.99 && Math.abs(ty+sy*world(1)/w)<.99,
          "cropped hand at "+time+" seconds, aspect "+aspect);
      }
    }
  }
});

test("rig export has finite triangles and independent joints for both arms, headset and eyes",()=>{
  const {model,pose}=rig();
  const actor=model();
  for(const bone of ["head","eyes","tablet","upper","forearm","hand","otherArm"]){
    const group=actor.find(g=>g.name===bone);
    assert(group,bone);
    assert(group.vertices.length>0 && group.vertices.every(Number.isFinite));
    assert(group.indices.length%3===0 && group.indices.every(i=>i>=0 && i<group.vertices.length/10));
    for(const t of [0,.84,1.9,3.2,4,5.1,7.5,8]){
      const transform=group.matrix(pose(t));
      assert.equal(transform.length,16);
      assert(transform.every(Number.isFinite));
    }
  }
});
