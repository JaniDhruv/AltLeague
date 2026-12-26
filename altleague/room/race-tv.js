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
    return {gaps};
  }
  return {create};
})();
if(typeof module!=="undefined")module.exports=raceTV;
