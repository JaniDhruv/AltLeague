import test from "node:test";
import assert from "node:assert/strict";
import gp from "../../altleague/room/grand-prix.js";
import tv from "../../altleague/room/race-tv.js";

test("Driver of the Day weighs places, best lap and spread with actual laps only",()=>{
  const s=gp.grid(),[a,b,c,d]=s.cars;
  a.times=[53,51,52];b.times=[55,50,54];c.times=[51.4,51.2,51.3];d.times=[45];
  const rows=[a,c,b,d].map((car,i)=>({name:car.name,estimated:i===1}));
  const before=structuredClone(s);
  const pick=tv.award(s,rows);
  assert.equal(pick.name,c.name);
  assert.equal(pick.grid,3);
  assert.equal(pick.place,2);
  assert.equal(pick.estimated,true);
  assert.equal(pick.best,51200);
  assert.equal(pick.spread,200);
  assert.deepEqual(s,before);
  assert.equal(tv.award(s,[rows[3]]),null);
});

test("award ties use finishing order, and either player or rival can win",()=>{
  const s=gp.grid("soft","driver",null,{drawnSlot:1}),[a,b]=s.cars;
  a.times=[51,51,51];b.times=a.times.slice();
  assert.equal(tv.award(s,[a,b]).name,"YOU");
  assert.equal(tv.award(s,[b,a]).name,b.name);
});

test("final lap follows a simultaneous record and counts down actual sectors once",()=>{
  const s=gp.grid(),p=s.player,live=tv.create(s);
  const time=t=>{s.elapsed=t;return live.update(gp.order(s));};
  p.times.push(56);time(56);
  p.times.push(54);p.splits.length=6;
  assert.equal(time(110).type,"fastest");
  assert.deepEqual(time(113),{type:"final",left:3});
  assert.equal(time(117),null);
  p.splits.length++;
  assert.deepEqual(time(127),{type:"final",left:2});
  p.splits.length++;
  assert.deepEqual(time(144),{type:"final",left:1});
  s.finished=true;
  assert.equal(time(145),null);
});

test("a settled gain displays net positions and disappears after a repass",()=>{
  const s=gp.grid("soft","driver",null,{drawnSlot:5}),live=tv.create(s);
  const move=(t,slot)=>{
    s.elapsed=t;s.player.distance=-7*(slot-1)+1;
    return live.update(gp.order(s));
  };
  assert.equal(move(1,5),null);
  assert.equal(move(2,4),null);
  assert.equal(move(2.2,5),null);
  assert.equal(move(3,5),null);
  assert.equal(move(4,3),null);
  assert.deepEqual(move(4.51,3),{type:"pass",from:5,to:3});
  assert.equal(move(4.7,4),null);
  assert.equal(move(6,4),null);
  assert.equal(move(7,3),null);
  assert.deepEqual(move(7.6,3),{type:"pass",from:4,to:3});
  assert.equal(move(10,3),null);
});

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
