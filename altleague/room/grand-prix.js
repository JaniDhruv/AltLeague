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
  function pose(d,lane=0){
    const p=sample(d),q=sample(d+spacing),t=wrap(d,spacing)/spacing;
    return {x:p.x+(q.x-p.x)*t-p.dy*lane,y:p.y+(q.y-p.y)*t+p.dx*lane,dx:p.dx,dy:p.dy};
  }
  function car(name,color,tyre,pace){
    return {name,color,tyre,pace,distance:0,lane:0,speed:0,lateral:0,contact:0,
      times:[],lastLine:0,finish:null};
  }
  function playerCar(tyre,mode){
    const player=car("YOU","#bcff38",tyre,1);
    if(mode==="driver") Object.assign(player,{heading:0,wheel:0,gear:1,manual:false,rpm:4000,
      shiftTime:0,energy:.68,deployed:false,impact:0,cornerForce:0,acceleration:0});
    return player;
  }
  function solo(player,mode){
    return {player,cars:[player],mode,elapsed:0,finished:false,laps:1};
  }
  // Simulate one traffic-free standing start per rival. Rank at HUD precision.
  const hundredths=t=>Math.round(t*100)/100;
  let rivals;
  function benchmarks(){
    return rivals??=[
      car("SOL","#ff6746","medium",.945), car("VALE","#42e3ef","soft",.931),
      car("JIN","#b586ff","medium",.917), car("LUX","#ffca44","soft",.903),
      car("REY","#f969ac","medium",.889), car("FOX","#35f5a4","medium",.861),
      car("KAI","#64a7ff","soft",.847)
    ].map(entry=>{
      const trial=solo({...entry,times:[]},"computer");
      while(!trial.finished && trial.elapsed<180) step(trial,{},1/60);
      if(!trial.finished) throw new Error("Rival failed to qualify");
      return {...entry,qualifyingTime:hundredths(trial.player.finish)};
    }).sort((a,b)=>a.qualifyingTime-b.qualifyingTime);
  }
  function qualifying(tyre="medium",mode="assisted"){
    const targets=benchmarks().map(c=>c.qualifyingTime);
    return {...solo(playerCar(tyre,mode),mode),targets};
  }
  function grid(tyre="medium",mode="assisted",lapTime=Infinity){
    const player=playerCar(tyre,mode);
    player.qualifyingTime=hundredths(lapTime);
    const cars=benchmarks().map(c=>({...c,times:[]}));
    cars.push(player);
    cars.sort((a,b)=>a.qualifyingTime-b.qualifyingTime);
    cars.forEach((c,i)=>{c.distance=-7*i;c.lane=i%2?2.25:-2.25;});
    return {cars,player,elapsed:0,finished:false,mode,laps};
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
  // Driver mode integrates heading relative to the road tangent. Tyres share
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
  function advance(s,c,input,dt){
    const trackHere=sample(c.distance),traction=grip(c),human=c===s.player && s.mode!=="computer";
    const speedLimit=trackHere.limit*traction;
    let steer=Number(!!input.right)-Number(!!input.left),gas=input.gas,brake=input.brake;
    let ahead=null,nearest=46;
    for(const other of s.cars){
      if(c===other || other.finish!==null) continue;
      const delta=gap(c,other);
      if(delta>0 && delta<nearest && Math.abs(other.lane-c.lane)<2.2){
        nearest=delta;ahead=other;
      }
    }
    c.drafting=!!ahead && nearest>5 && c.speed>26;
    if(!human){
      let target=trackHere.target*traction*c.pace;
      const bend=sample(c.distance+12).curve;
      let lane=clamp(bend*175,-3.6,3.6)+.35*Math.sin(c.distance*.017+c.pace*40);
      if(ahead && nearest<20){
        lane=ahead.lane>0?ahead.lane-3.3:ahead.lane+3.3;
        if(nearest<9) target=Math.min(target,ahead.speed);
      }
      steer=clamp((lane-c.lane)*.85,-1,1);
      gas=c.speed<target;brake=c.speed>target+1;
    }
    const excess=Math.max(0,c.speed-speedLimit);
    c.sliding=excess>3;
    c.braking=!!brake;
    c.off=Math.abs(c.lane)>6;
    c.contact=Math.max(0,c.contact-dt);
    if(human && s.mode==="driver") return pilot(c,input,dt,trackHere.curve,traction);
    const lateral=steer*Math.min(7.8,c.speed*.36)-Math.sign(trackHere.curve)*Math.min(11,excess*.75);
    c.lateral+=(lateral-c.lateral)*Math.min(1,dt*7);
    c.lane=clamp(c.lane+c.lateral*dt,-8,8);
    const drive=gas && !c.contact ? 14*traction*(human?1:c.pace):0;
    const acceleration=brake ? -26*traction:drive-1.15-.0018*c.speed*c.speed+(c.drafting?2.5:0);
    const loss=(c.off?Math.max(0,c.speed-14)*1.4:0)+Math.min(35,excess*2.5);
    c.speed=clamp(c.speed+(acceleration-loss)*dt,0,88);
    c.distance+=c.speed*dt;
  }
  function step(s,input,dt){
    if(s.finished || dt<=0) return;
    for(const c of s.cars) if(c.finish===null) advance(s,c,input,dt);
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
    }
    s.elapsed+=dt;
    for(const c of s.cars){
      const line=(c.times.length+1)*length;
      if(c.finish!==null || c.distance<line) continue;
      const crossing=s.elapsed-Math.min(dt,(c.distance-line)/Math.max(.001,c.speed));
      c.times.push(crossing-c.lastLine);
      c.lastLine=crossing;
      if(c.times.length===s.laps) c.finish=crossing;
    }
    s.finished=s.player.finish!==null;
  }
  return {grid,qualifying,step,shift,sample,pose,gap,grip,order,track,length,laps,spacing};
})();
if(typeof module!=="undefined") module.exports=grandPrix;
