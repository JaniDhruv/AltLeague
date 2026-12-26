import test from "node:test";
import assert from "node:assert/strict";
import gp from "../../altleague/room/grand-prix.js";
import tv from "../../altleague/room/race-tv.js";

test("race records follow actual crossing order, ignore ties and exclude forecasts",()=>{
  const s=gp.grid(),live=tv.create(s),[a,b]=s.cars;
  const read=()=>live.update(gp.order(s));
  assert.equal(read(),null);
  s.elapsed=56;
  a.times.push(55);b.times.push(54);
  assert.deepEqual(read(),{type:"fastest",name:b.name,ms:54000,lap:1});
  s.elapsed=64;
  assert.equal(read(),null);
  b.times.push(54.0002);s.elapsed=108.01;
  assert.equal(read(),null);
  a.times.push(53.7);s.elapsed=108.71;
  assert.deepEqual(read(),{type:"fastest",name:a.name,ms:53700,lap:2});
  s.finished=true;s.player.times=[60,57,52];
  assert.equal(read(),null);
  assert.equal(live.fastest().ms,52000);
  assert.equal(tv.create(gp.grid()).fastest(),null);
});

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
