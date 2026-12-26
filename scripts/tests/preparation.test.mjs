import test from "node:test";
import assert from "node:assert/strict";
import hands from "../../altleague/room/driver-hands.js";
import prep from "../../altleague/room/preparation.js";

const idle={wheel:0,acceleration:0,shiftTime:0,gear:1};
test("wrists turn around the steering column while the elbows stay below the seat",()=>{
  for(const side of [-1,1]){
    const rest=hands.grip(idle,side,0),lock=hands.grip({...idle,wheel:1},side,0);
    assert.deepEqual(rest.elbow,lock.elbow);
    assert.ok((lock.y-rest.y)*side>95);
    assert.ok(Math.abs(Math.hypot(lock.x,lock.y)-Math.hypot(rest.x,rest.y))<.001);
    assert.ok(lock.elbow[1]>lock.y+120);
  }
});
test("grasp articulates all four fingers with constant lengths and an opposing thumb",()=>{
  const open=hands.grip(idle,1,0,1),closed=hands.grip(idle,1,0,0);
  assert.equal(open.fingers.length,4);
  const lengths=chain=>chain.slice(1).map((v,i)=>Math.hypot(...v.map((x,j)=>x-chain[i][j])).toFixed(3));
  for(const [i,f] of open.fingers.entries()){
    const g=closed.fingers[i];
    assert.equal(f.length,4);
    assert.deepEqual(lengths(f),lengths(g));
    assert.ok(g[3][2]<f[3][2]-20);
    assert.ok(g[3][0]<g[1][0]);
  }
  assert.ok(closed.thumb.at(-1)[0]<0);
  assert.notDeepEqual(closed.thumb,open.thumb);
});
test("both gloves turn in behind the rim with the knuckles on the outside",()=>{
  for(const side of [-1,1])for(const wheel of [-1,0,1])for(const shiftSide of [-1,1]){
    const h=hands.grip({...idle,wheel,shiftSide,shiftTime:.05,acceleration:-16},side,1.4);
    // Local x points outboard. The handle ends at x=31 in the wheel frame.
    for(const [base,first,second,tip] of h.fingers){
      assert.ok(base[0]>=24 && base[0]<=36);
      assert.ok(first[0]<=base[0]+4 && first[2]<-23,"first bend turns away from the camera");
      assert.ok(second[0]<first[0] && tip[0]<second[0] && tip[0]<0);
      assert.ok(tip[2]<-25 && second[2]<-25);
    }
    assert.ok(h.thumb[2][0]<-30);
  }
});
test("ERS, paddle pull and braking affect the relevant hand joints",()=>{
  const right=hands.grip(idle,1,0);
  const deploy={...idle,deployed:true};
  assert.ok(hands.grip(deploy,1,0).thumb.at(-1)[0]<right.thumb.at(-1)[0]-10);
  assert.deepEqual(hands.grip(deploy,-1,0).thumb,hands.grip(idle,-1,0).thumb);
  assert.notDeepEqual(hands.grip({...idle,shiftTime:.06},1,0).fingers[0],right.fingers[0]);
  const downshift={...idle,shiftTime:.06,shiftSide:-1};
  assert.deepEqual(hands.grip(downshift,1,0).fingers,right.fingers);
  assert.notDeepEqual(hands.grip(downshift,-1,0).fingers[0],right.fingers[0]);
  assert.notDeepEqual(hands.grip({...idle,acceleration:-17},1,0).fingers[2],right.fingers[2]);
});
test("lower the nose before withdrawing the jack, pull the strap, then seal and grip",()=>{
  assert.equal(prep.pose(0).lift,.114);
  assert.equal(prep.pose(.6).jack,1);
  assert.equal(prep.pose(.9).lift,0);
  assert.ok(prep.pose(1.45).jack<0);
  assert.ok(prep.pose(2.25).pull>prep.pose(1.7).pull);
  const pressed=prep.pose(2.6);
  assert.equal(pressed.fastened,1);
  assert.equal(pressed.pinch,1);
  assert.ok(pressed.tabLength<prep.pose(2.25).tabLength*.45);
  assert.equal(pressed.tabLength,prep.pose(2.95).tabLength);
  assert.equal(prep.pose(2.95).pinch,0);
  assert.equal(prep.pose(2.25).seal,0);
  assert.ok(prep.pose(3.4).seal>0);
  const end=prep.pose(prep.duration);
  assert.equal(end.seal,1);
  assert.equal(end.left,0);
  assert.equal(end.right,0);
  assert.equal(end.dip,0);
});
