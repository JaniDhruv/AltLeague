import test from "node:test";
import assert from "node:assert/strict";
import interview from "../../altleague/room/interview.js";
import ceremony from "../../altleague/room/ceremony.js";
import rig from "../../altleague/room/engineer.js";

function finish(grid,position){
  return ceremony.snapshot(Array.from({length:8},(_,i)=>({name:"Car "+i,player:i+1===position})),grid,"medium");
}

test("the presenter talks, listens and holds still for reduced motion",()=>{
  const q=interview.ask(finish(7,2));
  const frames=Array.from({length:110},(_,i)=>interview.pose(q,i/25,false));
  assert(frames.some(p=>p.open>.5));
  assert.equal(frames.at(-1).open,0);
  assert(frames.at(-1).offer>.9);
  assert.equal(interview.pose(q.answers[0],4,false).offer,0);
  assert.deepEqual(interview.pose(q,1,true),interview.pose(q,6,true));
  const parts=rig.model("presenter");
  for(const name of ["operator","microphone","eyes","head"])assert(parts.some(p=>p.name===name),name);
  const operator=parts.find(p=>p.name==="operator");
  assert(Math.min(...operator.vertices.filter((_,i)=>i%10===1))<-9,"operator's jacket must extend below the crop");
  for(const part of parts){
    assert(part.vertices.length && part.vertices.every(Number.isFinite));
    for(const frame of frames)assert(part.matrix(frame).every(Number.isFinite));
  }
});

test("questions reflect the grid and result without inventing a cause",()=>{
  for(const [grid,position,pattern] of [
    [7,2,/gained|moved up/i],[1,1,/pole/i],[2,5,/lost|slipped|dropped/i],
    [8,1,/win|won/i],[5,5,/started/i],[1,2,/lost|slipped|dropped/i]
  ])assert.match(interview.ask(finish(grid,position)).text,pattern);
});

test("the operator and lens stay in frame at portrait and desktop widths",()=>{
  for(const aspect of [320/568,390/844,1,1.2,1.6,844/390]){
    const {camera:[sx,,x],operatorX,operatorScale}=interview.frame(aspect,1);
    const project=local=>x+(operatorX+local*operatorScale)*sx/1.2;
    assert(project(-1.3)>-1 && project(1)<x-sx,"clear camera at "+aspect);
  }
});

test("a presenter listening to the answer brings the microphone back smoothly",()=>{
  const [reply]=interview.ask(finish(1,1)).answers;
  assert.equal(interview.pose(reply,0,false,1).offer,1);
  assert(interview.pose(reply,.18,false,1).offer<1);
  assert.equal(interview.pose(reply,.6,false,1).offer,0);
  assert.equal(interview.pose(reply,0,false,0).offer,0);
});

test("every finish offers two or three independent replies with matching audio",()=>{
  const cuts=new Map();
  for(let grid=1;grid<=8;grid++)for(let position=1;position<=8;position++){
    const result=finish(grid,position),before=JSON.stringify(result);
    const q=interview.ask(result);
    assert(q.answers.length>=2 && q.answers.length<=3);
    assert.equal(new Set(q.answers.map(a=>a.label)).size,q.answers.length);
    assert.equal(new Set(q.answers.map(a=>a.text)).size,q.answers.length);
    for(const cue of [q,...q.answers]){
      assert(cue.text && cue.start>=0 && cue.duration>1);
      if(cuts.has(cue.start))assert.equal(cuts.get(cue.start).text,cue.text);
      cuts.set(cue.start,cue);
    }
    assert.equal(JSON.stringify(result),before);
  }
  assert.equal(cuts.size,15);
  let end=0;
  for(const cue of [...cuts.values()].sort((a,b)=>a.start-b.start)){
    assert(cue.start>=end);
    end=cue.start+cue.duration;
  }
});
