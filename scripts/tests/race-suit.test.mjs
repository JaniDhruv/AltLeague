import assert from "node:assert/strict";
import test from "node:test";
import suits from "../../altleague/room/race-suit.js";
import ceremony from "../../altleague/room/ceremony.js";

const dist=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]));
const point=(m,y)=>[0,1,2].map(i=>m[i+4]*y+m[12+i]);
test("a sleeve follows the bend without separating at the elbow or cuff",()=>{
  for(const side of [-1,1])for(let i=0;i<60;i++){
    const p=ceremony.pose({kind:"victory"},i/10);
    for(const grip of [p.trophy,{x:.06,y:1.33,z:.41},{x:.37,y:1.68,z:.284}]){
      const pose=ceremony.arm(side,grip);
      const [upper,lower]=suits.frames(pose);
      assert(dist(point(upper,0),pose.shoulder)<1e-6);
      assert(dist(point(upper,.35),pose.elbow)<1e-6);
      assert(dist(point(lower,.35),pose.elbow)<1e-6);
      assert(dist(point(lower,.69),pose.hand)<1e-6);
      assert.deepEqual(upper.slice(0,3),lower.slice(0,3));
    }
  }
});

test("trousers and sleeves are continuous surfaces across the knees and elbows",()=>{
  const meshes=suits.patterns();
  for(const [name,joint] of [["leg",.52],["sleeve",.35]]){
    const mesh=meshes[name];
    assert(mesh.length>0 && mesh.length%27===0 && mesh.every(Number.isFinite));
    const crossings=[];
    for(let j=0;j<mesh.length;j+=27){
      const ys=[mesh[j+1],mesh[j+10],mesh[j+19]];
      if(Math.min(...ys)<joint && Math.max(...ys)>=joint)crossings.push(j);
    }
    assert(crossings.length>=24,name+" has an uncovered joint");
  }
});

test("racewear overlaps at the hips, collar and ankles, with a fitted waist",()=>{
  const {body,leg,boot,helmet}=suits.patterns();
  const range=(mesh,i)=>mesh.filter((_,k)=>k%9===i);
  assert(Math.min(...range(body,1))<Math.max(...range(leg,1))-.06);
  assert(Math.min(...range(leg,1))<Math.max(...range(boot,1))-.025);
  assert(Math.max(...range(body,1))>=1.53);
  const halfWidth=h=>Math.max(...range(body,0).filter((_,i)=>Math.abs(body[9*i+1]-h)<.03));
  assert(halfWidth(1.37)>halfWidth(1.055)*1.14);
  assert(Math.max(...range(helmet,0))<.156);
});
