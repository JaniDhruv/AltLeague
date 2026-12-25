import assert from "node:assert/strict";
import test from "node:test";
import {createRequire} from "node:module";
const dash = createRequire(import.meta.url)("../../altleague/room/dash.js");

function advance(s, input, steps = 1) {
  for (let i=0;i<steps;i++) dash.step(s,input,1/60);
}

test("an unassisted run loses, and the flag freezes the state",()=>{
  const s=dash.grid();
  advance(s,{},2000);
  assert(s.finished);
  assert(!s.passed);
  const saved={...s};
  advance(s,{steer:1,boost:true},60);
  assert.deepEqual(s,saved);
});

test("draft, pull out and deploy to pass. Energy and steering are bounded",()=>{
  const s=dash.grid();
  advance(s,{},240);
  assert(s.drafting);
  assert(s.charge>0.5);
  advance(s,{steer:1},29);
  advance(s,{boost:true},1000);
  assert(s.passed);
  assert(s.charge>=0 && s.charge<=1);
  advance(s,{},600);
  assert(s.finished && s.passed);
  const wide=dash.grid();
  advance(wide,{steer:-1},300);
  assert(wide.x>=-1 && wide.off);
});

test("contact slows the chase and leaves the opponent ahead",()=>{
  const s=dash.grid();
  s.gap=5.1;
  const speed=s.speed;
  advance(s,{boost:true},10);
  assert(s.gap>=5 && s.speed<speed && s.hit>0 && !s.passed);
});

test("both rear wheels fit at full lock on narrow displays",()=>{
  const aspect=390/844;
  const eye=dash.eye(aspect);
  const halfWidth=.47*2.45/(2*eye);
  const offset=.47*4.65*.35/eye;
  assert(halfWidth+offset<aspect/2);
});

test("a clean pass holds on track after releasing boost, but running wide gives the place back",()=>{
  const s=dash.grid();
  advance(s,{},200);
  advance(s,{steer:1},27);
  for(let i=0;i<240 && !s.passed;i++) dash.step(s,{boost:true},1/60);
  assert(s.passed);
  const wide={...s};
  advance(wide,{steer:1},1600);
  assert(!wide.passed);
  advance(s,{},1600);
  assert(s.finished && s.passed);
});
