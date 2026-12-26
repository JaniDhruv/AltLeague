"use strict";
// Harbour Circuit. Fictional dimensions in metres. Distances stay unwrapped
// for classification, while track sampling and proximity wrap at the line.
const grandPrix=(()=>{
  const laps=3, spacing=2;
  const clamp=(x,min,max)=>Math.max(min,Math.min(max,x));
  const wrap=(x,n)=>(x%n+n)%n;
  function makeTrack(){
    const nodes=[[0,0],[240,0],[340,18],[389,99],[362,175],[284,184],
      [207,129],[137,158],[138,226],[227,296],[216,356],[106,382],
      [-166,360],[-260,303],[-225,226],[-107,213],[-77,153],[-159,109],
      [-229,89],[-241,29],[-170,0]];
    // Sample a closed Catmull-Rom curve, then resample at equal arc length.
    const line=[];
    let total=0;
    nodes.forEach((b,i)=>{
      const [a,c,d]=[-1,1,2].map(n=>nodes[wrap(i+n,nodes.length)]);
      for(let j=0;j<160;j++){
        const t=j/160;
        const [x,y]=b.map((v,k)=>v+.5*t*(c[k]-a[k]+t*(2*a[k]-5*v+4*c[k]-d[k]+
          t*(-a[k]+3*v-3*c[k]+d[k]))));
        const last=line.at(-1);
        if(last) total+=Math.hypot(x-last.x,y-last.y);
        line.push({x,y,total});
      }
    });
    total+=Math.hypot(line.at(-1).x,line.at(-1).y);
    line.push({x:0,y:0,total});
    const count=Math.round(total/spacing);
    let k=1;
    const path=Array.from({length:count},(_,i)=>{
      const dist=i*total/count;
      while(line[k].total<dist) k++;
      const a=line[k-1],b=line[k],t=(dist-a.total)/(b.total-a.total);
      return {x:a.x+t*(b.x-a.x),y:a.y+t*(b.y-a.y)};
    });
    const at=i=>path[wrap(i,count)];
    path.forEach((p,i)=>{
      const a=at(i-1),b=at(i+1),angle=Math.atan2(b.y-a.y,b.x-a.x);
      p.dx=Math.cos(angle);p.dy=Math.sin(angle);
    });
    path.forEach((p,i)=>{
      const a=at(i-3),b=at(i+3);
      p.curve=(a.dx*b.dy-a.dy*b.dx)/(6*spacing);
      p.limit=clamp(Math.sqrt(24/Math.abs(p.curve)),21,84);
      p.target=p.limit;
    });
    // Work backwards from each apex with a conservative braking deceleration.
    for(let i=2*count-1;i>=0;i--) at(i).target=Math.min(at(i).target,Math.sqrt(at(i+1).target**2+36*spacing));
    return path;
  }
  const track=makeTrack(),length=track.length*spacing;
  const sample=d=>track[wrap(Math.floor(d/spacing),track.length)];
  const corners=track.flatMap((p,i)=>Math.abs(p.curve)>.009 &&
    Math.abs(sample((i-1)*spacing).curve)<=.009?[i*spacing]:[]);
  function pose(d,lane=0){
    const p=sample(d),q=sample(d+spacing),t=wrap(d,spacing)/spacing;
    return {x:p.x+(q.x-p.x)*t-p.dy*lane,y:p.y+(q.y-p.y)*t+p.dx*lane,dx:p.dx,dy:p.dy};
  }
  function car(name,color,tyre,pace){
    return {name,color,tyre,pace,distance:0,lane:0,speed:0,lateral:0,contact:0,
      times:[],splits:[],personal:[],lastLine:0,finish:null,heading:0,wheel:0,gear:1,manual:false,rpm:4000,
      shiftTime:0,energy:.68,deployed:false,impact:0,cornerForce:0,acceleration:0};
  }
  const tiers={
    easy:{pace:.83,defend:0,error:.13},
    medium:{pace:1,defend:1.4,error:.07},
    hard:{pace:1.065,defend:2.5,error:.025}
  };
  function solo(player,mode,difficulty){
    return {player,cars:[player],mode,difficulty,elapsed:0,finished:false,laps:1,sectorTargets:[]};
  }
  // Simulate one traffic-free standing start per rival. Rank at HUD precision.
  const hundredths=t=>Math.round(t*100)/100;
  const rivals={};
  function benchmarks(difficulty){
    return rivals[difficulty]??=[
      car("SOL","#ff6746","medium",.945), car("VALE","#42e3ef","soft",.931),
      car("JIN","#b586ff","medium",.917), car("LUX","#ffca44","soft",.903),
      car("REY","#f969ac","medium",.889), car("FOX","#35f5a4","medium",.861),
      car("KAI","#64a7ff","soft",.847)
    ].map(entry=>{
      const trial=solo(structuredClone(entry),"computer",difficulty);
      while(!trial.finished && trial.elapsed<180) step(trial,{},1/60);
      if(!trial.finished) throw new Error("Rival failed to qualify");
      return {...entry,qualifyingTime:hundredths(trial.player.finish),qualifyingSectors:trial.player.personal};
    }).sort((a,b)=>a.qualifyingTime-b.qualifyingTime);
  }
  function qualifying(tyre="medium",mode="assisted",{difficulty="medium",assist=mode==="driver"?"off":"full"}={}){
    const field=benchmarks(difficulty),targets=field.map(c=>c.qualifyingTime);
    const sectorTargets=[0,1,2].map(i=>Math.min(...field.map(c=>c.qualifyingSectors[i])));
    return {...solo(car("YOU","#bcff38",tyre,1),mode,difficulty),targets,assist,sectorTargets};
  }
  function practice(tyre,mode,settings,personal=[]){
    const s=solo(car("YOU","#bcff38",tyre,1),mode,settings.difficulty);
    s.player.personal=personal.slice();
    return {...s,practice:true,targets:[],assist:settings.assist};
  }
  // A null lap explicitly skips qualifying. A restart reuses the original draw.
  function grid(tyre="medium",mode="assisted",lapTime=Infinity,
    {difficulty="medium",assist=mode==="driver"?"off":"full",drawnSlot,random=Math.random}={}){
    const player=car("YOU","#bcff38",tyre,1);
    const cars=structuredClone(benchmarks(difficulty));
    player.qualifyingTime=lapTime===null?null:hundredths(lapTime);
    if(lapTime===null){
      drawnSlot??=1+Math.floor(random()*(cars.length+1));
      cars.splice(drawnSlot-1,0,player);
    }else{
      cars.push(player);
      cars.sort((a,b)=>a.qualifyingTime-b.qualifyingTime);
    }
    cars.forEach((c,i)=>{c.distance=-7*i;c.lane=i%2?2.25:-2.25;});
    return {cars,player,elapsed:0,finished:false,mode,laps,difficulty,assist,sectorTargets:[],drawnSlot:lapTime===null?drawnSlot:null};
  }
  const grip=c=>c.tyre==="soft"?1.055-.041*Math.max(0,c.distance/length):1-.009*Math.max(0,c.distance/length);
  const gap=(a,b)=>wrap(b.distance-a.distance+length/2,length)-length/2;
  const order=s=>[...s.cars].sort((a,b)=>
    a.finish!==null || b.finish!==null ? (a.finish??Infinity)-(b.finish??Infinity):b.distance-a.distance);
  const redline=[0,22,31,40,49,58,67,77,90];
  function shift(c,direction){
    const next=c.gear+direction;
    if(c.shiftTime>0 || next<1 || next>8 || (direction<0 && c.speed>redline[next])) return;
    c.gear=next;
    c.shiftTime=.085;
  }
  // All cars integrate heading relative to the road tangent. Tyres share
  // their available grip between cornering and longitudinal acceleration.
  function pilot(c,input,dt,curve,traction){
    const steer=input.steer??(Number(!!input.right)-Number(!!input.left));
    const brake=clamp(Number(input.brake||0),0,1);
    const gas=brake?0:clamp(Number(input.gas||0),0,1);
    const v=c.speed;
    c.wheel+=(clamp(steer,-1,1)-c.wheel)*Math.min(1,dt*9);
    c.impact=Math.max(0,c.impact-dt);
    c.shiftTime=Math.max(0,c.shiftTime-dt);
    if(!c.manual){
      if(v>redline[c.gear]*.978) shift(c,1);
      else if(v<redline[c.gear-1]*.88) shift(c,-1);
    }
    const ratio=v/redline[c.gear];
    c.rpm=Math.round(clamp(12500*ratio,3800+gas*1150,12500));
    c.deployed=!!input.deploy && c.energy>0 && gas>.5 && v>16 && !c.off &&
      ratio<1 && !c.shiftTime && !c.contact;
    c.energy=clamp(c.energy+dt*(brake*Math.min(1,v/34)*.098-(c.deployed?.14:0)),0,1);
    const gripLimit=(19+Math.min(16,v*v*.0048))*traction*(c.off?.6:1);
    const drive=ratio>=1 || c.shiftTime || c.contact?0:gas*(14.5+(c.deployed?5:0))*
      clamp(.55+ratio,.55,1);
    const force=clamp(drive-brake*29,-gripLimit*.91,gripLimit*.91);
    const available=Math.sqrt(gripLimit**2-force**2);
    const demand=c.wheel*Math.min(v*v*.066,gripLimit*1.13);
    c.cornerForce=clamp(demand,-available,available);
    c.sliding=Math.abs(demand)>available+1 || Math.abs(curve)*v*v>gripLimit*1.12;
    // Stability damping softens digital inputs. The wheel still has to supply
    // the yaw rate for the turn. Outside lines cover more ground per lap.
    const progress=v*Math.cos(c.heading)/Math.max(.65,1-c.lane*curve);
    c.heading=clamp(c.heading+dt*(c.cornerForce/Math.max(v,1)-curve*progress-
      c.heading*Math.min(2.25,v*.13)),-.56,.56);
    c.lateral=v*Math.sin(c.heading);
    c.lane+=dt*c.lateral;
    c.acceleration=force-.00182*v*v-(gas?.7:2.4)+(c.drafting?2.6:0)
      -(c.off?Math.max(0,v-15)*.95:0)-(c.sliding?2:0);
    c.speed=clamp(v+dt*c.acceleration,0,92);
    c.distance+=dt*progress;
    if(Math.abs(c.lane)>8){
      c.lane=Math.sign(c.lane)*8;
      if(!c.impact)c.speed*=.57;
      c.impact=.65;
      c.heading=-Math.sign(c.lane)*.1;
    }
  }
  // Steering help and AI only request wheel angle. Neither can bypass tyre grip.
  function aim(c,lane){
    const curve=sample(c.distance+5).curve;
    return clamp(curve*c.speed**2/28+(lane-c.lane)*.15-c.heading*2,-1,1);
  }
  function assisted(c,input,level){
    if(level==="off")return input;
    const wheel=input.steer??(Number(!!input.right)-Number(!!input.left));
    const steer=level==="full"?aim(c,wheel*4.3):.74*aim(c,0)+wheel*.8;
    return {...input,steer};
  }
  function opponent(s,c,ahead,nearest,threat){
    const tier=tiers[s.difficulty];
    const bend=sample(c.distance+12).curve;
    let lane=clamp(bend*85,-2.3,2.3);
    // Occasional early lifts are repeatable for a given car and track position.
    const lift=Math.max(0,Math.sin(c.distance*.006+c.pace*200)-.8)*5;
    let target=sample(c.distance).target*grip(c)*c.pace*tier.pace*(1-tier.error*lift);
    if(ahead && nearest<25){
      lane=ahead.lane>0?ahead.lane-3.6:ahead.lane+3.6;
      if(nearest<9)target=Math.min(target,ahead.speed);
    }else if(threat && Math.abs(bend)<.002){
      lane=Math.sign(sample(c.distance+65).curve)*tier.defend;
    }
    return {steer:aim(c,lane),gas:c.speed<target,brake:c.speed>target+1,
      deploy:s.difficulty==="hard" && Math.abs(bend)<.002 && c.speed>35};
  }
  function advance(s,c,input,dt){
    const trackHere=sample(c.distance),traction=grip(c),human=c===s.player && s.mode!=="computer";
    let ahead=null,nearest=46,threat=false;
    for(const other of s.cars){
      if(c===other || other.finish!==null) continue;
      const delta=gap(c,other);
      if(delta< -6 && delta> -24)threat=true;
      if(delta>0 && delta<nearest && Math.abs(other.lane-c.lane)<2.2){
        nearest=delta;ahead=other;
      }
    }
    c.drafting=!!ahead && nearest>5 && c.speed>26;
    const controls=human?assisted(c,input,s.assist):opponent(s,c,ahead,nearest,threat);
    c.braking=!!controls.brake;
    c.off=Math.abs(c.lane)>6;
    c.contact=Math.max(0,c.contact-dt);
    // Observation only. The existing slowdown applies to the trailing car.
    if(c.rearContact)c.rearContact=Math.max(0,c.rearContact-dt);
    pilot(c,controls,dt,trackHere.curve,traction);
  }
  function step(s,input,dt){
    if(s.finished || dt<=0) return;
    advanceField(s,input,dt);
    s.finished=s.player.finish!==null;
    // Local cautions are informational. Only live simulation ticks can
    // extend them, so pausing and projecting the finish cannot age a flag.
    for(const c of s.cars){
      if(c.finish!==null || !(c.off || c.impact || c.contact || c.rearContact))continue;
      const sector=Math.floor(Math.max(0,c.distance)%length*3/length);
      s.yellowUntil??=[0,0,0];
      s.yellowUntil[sector]=s.elapsed+1.5;
    }
  }
  function cautions(s){
    if(s.finished || !s.yellowUntil)return [];
    return [1,2,3].filter(n=>s.yellowUntil[n-1]>s.elapsed);
  }
  function sectorMark(ms,personal,field){
    if(ms===personal || ms===field)return "equal";
    if(ms<field && (personal===undefined || ms<personal))return "best";
    if(personal===undefined)return "base";
    return ms<personal?"pb":"slow";
  }
  function recordSplit(s,{car,index,at}){
    const ms=Math.round((at-(car.splits.at(-1)?.at??0))*1000);
    const prior=car.personal[index],field=s.sectorTargets[index];
    const mark=sectorMark(ms,prior,field);
    car.splits.push({ms,at,mark,delta:prior===undefined?null:ms-prior});
    car.personal[index]=Math.min(prior??Infinity,ms);
    if(car!==s.player)s.sectorTargets[index]=Math.min(field??Infinity,ms);
  }
  function advanceField(s,input,dt){
    for(const c of s.cars) if(c.finish===null){
      c.previousDistance=c.distance;
      advance(s,c,input,dt);
    }
    // A trailing car cannot drive through another car in the same lane.
    for(let i=0;i<s.cars.length;i++) for(let j=0;j<i;j++){
      const a=s.cars[i],b=s.cars[j];
      if(a.finish!==null || b.finish!==null) continue;
      const delta=gap(a,b);
      if(Math.abs(delta)>=5 || Math.abs(a.lane-b.lane)>=2.05) continue;
      const [behind,front]=delta>0?[a,b]:[b,a];
      behind.distance-=5.05-Math.abs(delta);
      behind.speed=Math.min(behind.speed,front.speed*.91);
      behind.contact=.33;
      if(front===s.player)front.rearContact=.33;
    }
    s.elapsed+=dt;
    const crossings=[];
    for(const c of s.cars){
      if(c.finish!==null)continue;
      const line=(c.times.length+1)*length;
      // Use unwrapped distance, so a negative starting slot stays in S1.
      // Forecasts run on a finished snapshot and cannot set benchmarks.
      if(!s.finished){
        for(let i=c.splits.length%3;i<2;i++){
          const boundary=line-length+(i+1)*length/3;
          if(c.distance<boundary)break;
          const span=c.distance-c.previousDistance;
          const fraction=span>0?clamp((c.distance-boundary)/span,0,1):0;
          crossings.push({car:c,index:i,at:s.elapsed-dt*fraction});
        }
      }
      if(c.distance<line)continue;
      const crossing=s.elapsed-Math.min(dt,(c.distance-line)/Math.max(.001,c.speed));
      if(!s.finished)crossings.push({car:c,index:2,at:crossing});
      c.times.push(crossing-c.lastLine);
      c.lastLine=crossing;
      if(c.times.length===s.laps) c.finish=crossing;
    }
    // A pair of cars can cross in the same tick in either order.
    if(crossings.length>1)crossings.sort((a,b)=>a.at-b.at);
    for(const split of crossings)recordSplit(s,split);
  }
  const points=[25,18,15,12,10,8,6,4];
  function classify(s){
    if(!s.finished || s.targets) throw new Error("Finish the race first");
    const forecast=structuredClone(s);
    // Keep actual crossings. Remaining cars may still pass one another.
    const projected=forecast.cars.filter(c=>c.finish===null);
    for(let i=0;i<60*240 && projected.some(c=>c.finish===null);i++)
      advanceField(forecast,{},1/60);
    // Bound work even if a rival gets stuck. Use its qualifying pace from here.
    for(const c of projected) if(c.finish===null)
      c.finish=forecast.elapsed+(s.laps-c.distance/length)*c.qualifyingTime;
    return order(forecast).map((c,i)=>({
      name:c.name,color:c.color,player:c===forecast.player,finish:c.finish,
      estimated:projected.includes(c),points:points[i]
    }));
  }
  return {grid,qualifying,practice,sectorMark,cautions,step,shift,sample,pose,gap,grip,order,classify,track,corners,length,laps,spacing};
})();
if(typeof module!=="undefined") module.exports=grandPrix;
