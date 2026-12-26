import test from "node:test";
import assert from "node:assert/strict";
import gp from "../../altleague/room/grand-prix.js";
import tv from "../../altleague/room/race-tv.js";

test("tower estimates elapsed gaps from the front of the race, including a change of leader",()=>{
  const s=gp.grid(),live=tv.create(s),[a,b,c]=s.cars;
  const gaps=()=>live.gaps(gp.order(s));
  assert.equal(gaps()[1],null);
  s.elapsed=2;a.distance=40;b.distance=20;
  assert.equal(gaps()[1],1);
  s.elapsed=4;b.distance=80;a.distance=70;c.distance=10;
  assert.deepEqual(gaps().slice(0,3),[0,.5,3.5]);
  s.elapsed=5;b.finish=4;a.finish=4.75;
  assert.equal(gaps()[1],.75);
  assert.deepEqual(gp.grid().cars[0].times,[]);
});
