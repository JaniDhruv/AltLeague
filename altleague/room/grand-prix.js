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
  function grid(tyre="medium"){
    const cars=["SOL","VALE","JIN","LUX","REY","YOU","FOX","KAI"].map((name,i)=>({
      name,color:["#ff6746","#42e3ef","#b586ff","#ffca44","#f969ac","#bcff38","#35f5a4","#64a7ff"][i],
      tyre:i===5?tyre:i%2?"soft":"medium",distance:-i*7,lane:i%2?2.25:-2.25,
      pace:.945-i*.014,speed:0,lateral:0,contact:0,times:[],lastLine:0,finish:null
    }));
    return {cars,player:cars[5],elapsed:0,finished:false};
  }
  const grip=c=>c.tyre==="soft"?1.055-.041*Math.max(0,c.distance/length):1-.009*Math.max(0,c.distance/length);
  const gap=(a,b)=>wrap(b.distance-a.distance+length/2,length)-length/2;
  const order=s=>[...s.cars].sort((a,b)=>
    a.finish!==null || b.finish!==null ? (a.finish??Infinity)-(b.finish??Infinity):b.distance-a.distance);
  function advance(s,c,input,dt){
    const trackHere=sample(c.distance),traction=grip(c),human=c===s.player;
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
    const lateral=steer*Math.min(7.8,c.speed*.36)-Math.sign(trackHere.curve)*Math.min(11,excess*.75);
    c.lateral+=(lateral-c.lateral)*Math.min(1,dt*7);
    c.lane=clamp(c.lane+c.lateral*dt,-8,8);
    c.contact=Math.max(0,c.contact-dt);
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
      const crossing=s.elapsed-(c.distance-line)/c.speed;
      c.times.push(crossing-c.lastLine);
      c.lastLine=crossing;
      if(c.times.length===laps) c.finish=crossing;
    }
    s.finished=s.player.finish!==null;
  }
  return {grid,step,sample,pose,gap,grip,order,track,length,laps,spacing};
})();
if(typeof module!=="undefined") module.exports=grandPrix;
