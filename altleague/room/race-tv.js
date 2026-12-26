"use strict";
// One observer per race. It never advances the cars or the race clock.
const raceTV=(()=>{
  function create(s){
    const trail=[{distance:0,time:0}];
    function gaps(field){
      const leader=field[0],now=s.elapsed;
      const end=trail.at(-1);
      // Distances are unwrapped. Bound retained samples by track length.
      if(leader.distance>=end.distance+2 || (leader.finish!==null && leader.distance>end.distance))
        trail.push({distance:leader.distance,time:leader.finish??now});
      return field.map(c=>{
        if(c===leader)return 0;
        if(c.finish!==null)return c.finish-leader.finish;
        if(c.distance<0 || !now || !leader.distance)return null;
        let low=0,high=trail.length;
        while(high-low>1){
          const mid=(low+high)>>1;
          if(trail[mid].distance<=c.distance)low=mid;
          else high=mid;
        }
        const a=trail[low],b=trail[high]??{distance:leader.distance,time:now};
        const t=(c.distance-a.distance)/(b.distance-a.distance || 1);
        return Math.max(0,now-(a.time+t*(b.time-a.time)));
      });
    }
    const seen=new Map();
    let fastest=null,active=null,until=0;
    let lastCountdown=4;
    let settled=s.cars.indexOf(s.player)+1,candidate=settled,since=0,pendingPass=null;
    function passing(position){
      if(candidate!==position){
        candidate=position;
        since=s.elapsed;
        if(active?.type==="pass")active=null;
        pendingPass=null;
      }
      // Don't announce a pass while the two cars trade places mid-corner.
      if(settled!==position && s.elapsed-since>=.45){
        if(position<settled)pendingPass={type:"pass",from:settled,to:position};
        settled=position;
      }
      if(!active && pendingPass){
        active=pendingPass;
        pendingPass=null;
        until=s.elapsed+1.8;
      }
    }
    function update(field){
      // Crossings within a rendered frame may belong to several drivers.
      const laps=[];
      for(const c of field){
        const count=seen.get(c)??0;
        if(c.times.length===count)continue;
        let at=0;
        c.times.forEach((t,i)=>{
          at+=t;
          if(i>=count && t>0)laps.push({name:c.name,ms:Math.round(t*1000),lap:i+1,at});
        });
        seen.set(c,c.times.length);
      }
      if(s.elapsed>=until)active=null;
      for(const {name,ms,lap} of laps.sort((a,b)=>a.at-b.at)){
        if(fastest && ms>=fastest.ms)continue;
        active=fastest={type:"fastest",name,ms,lap};
        until=s.elapsed+2.6;
      }
      if(!s.finished && s.player.times.length===s.laps-1){
        const left=Math.min(3,s.laps*3-s.player.splits.length);
        if(left>0 && left<lastCountdown && active?.type!=="fastest"){
          lastCountdown=left;
          active={type:"final",left};
          until=s.elapsed+(left===3?2.6:1.6);
        }
      }
      passing(field.indexOf(s.player)+1);
      return s.finished?null:active;
    }
    return {gaps,update,fastest:()=>fastest};
  }
  function award(s,rows){
    // The classification supplies positions. Only recorded laps supply pace
    // and spread, including for a driver whose finishing time was projected.
    const eligible=[];
    rows.forEach((row,i)=>{
      const grid=s.cars.findIndex(c=>c.name===row.name)+1;
      const car=s.cars[grid-1];
      if(!car || car.times.length<2)return;
      const laps=car.times.map(t=>Math.round(t*1000));
      const best=Math.min(...laps),spread=Math.max(...laps)-best;
      eligible.push({name:row.name,color:car.color,grid,place:i+1,gain:grid-i-1,
        estimated:row.estimated,best,spread});
    });
    // Equal weight per category, one credit per rival beaten outright.
    for(const a of eligible){
      a.score=eligible.reduce((n,b)=>n+Number(a.gain>b.gain)+Number(a.best<b.best)+
        Number(a.spread<b.spread),0);
    }
    return eligible.sort((a,b)=>b.score-a.score || a.place-b.place)[0]??null;
  }
  return {create,award};
})();
if(typeof module!=="undefined")module.exports=raceTV;
