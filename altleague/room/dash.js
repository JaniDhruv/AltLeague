"use strict";
// Fictional last-straight duel. Distance in metres, speed in metres/second.
// The recorded lap data never enters these arcade mechanics.
const dash = (() => {
  const length=1530;
  const clamp=(v,lo,hi)=>Math.min(hi,Math.max(lo,v));
  function grid(level=0) {
    return {level,x:0,rival:0,speed:72,travel:0,elapsed:0,charge:.23,gap:28+level*4,
      hit:0,off:false,drafting:false,deployed:false,finished:false,passed:false};
  }
  function step(s,input,dt) {
    if(s.finished) return;
    s.elapsed+=dt;
    s.hit=Math.max(0,s.hit-dt);
    s.x=clamp(s.x+(input.steer||0)*1.13*dt,-1,1);
    s.off=Math.abs(s.x)>.85;
    if(s.gap>12 && s.elapsed>3) {
      const target=(.12+s.level*.14)*Math.sin((s.elapsed-3)*.84);
      s.rival+=(target-s.rival)*dt*1.35;
    }
    const offset=Math.abs(s.x-s.rival);
    s.deployed=!!input.boost && s.charge>0 && !s.off && !s.hit;
    s.drafting=s.gap>5 && s.gap<50 && offset<.32 && !s.hit && !s.deployed;
    s.charge=clamp(s.charge+dt*(s.deployed?-.22:s.drafting?.145:0),0,1);
    const cruise=s.off?48:s.hit?55:s.deployed?91:s.drafting?74.5:s.passed?73:71;
    s.speed+=(cruise-s.speed)*dt*1.75;
    const rivalSpeed=72+s.level*.35;
    const old=s.gap;
    s.gap+=(rivalSpeed-s.speed)*dt;
    if(Math.abs(s.gap)<5 && offset<.39) {
      if(old>0) {
        s.hit=.84;
        s.speed=52;
        s.gap=5.1;
        s.deployed=false;
      } else s.gap=-5;
    }
    s.travel+=s.speed*dt;
    s.passed=s.gap<0;
    s.finished=Math.max(s.travel,s.travel+s.gap)>=length;
  }
  const eye=aspect=>Math.max(1.68,2.96/aspect);
  return {grid,step,length,eye};
})();
if(typeof module!=="undefined") module.exports=dash;
