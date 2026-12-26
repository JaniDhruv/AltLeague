"use strict";

// The camera lives in the car's frame. Project the same curved, metre-scale
// centreline used by the tyres, including lateral position and heading error.
function driverView(canvas){
  const c=canvas.getContext("2d"),gp=grandPrix;
  const {layer,fill,shape,line,circle,ramp,car}=circuitArt();
  const sprites=new Map();
  let random=157;
  function rand(){random=random*16807%2147483647;return random/2147483647;}
  const city=layer(2700,680,g=>{
    fill(g,ramp(g,0,0,0,660,["#060c22","#121f4a","#443a70","#a95a78","#ffa268"]),0,0,2700,680);
    for(let i=0;i<800;i++)circle(g,"#ffeefd99",rand()*2700,rand()*430,rand()*1.3);
    circle(g,"#ffda94",1210,524,70);
    for(let j=0;j<2;j++){
      for(let x=0;x<2700;){
        const w=25+rand()*65,h=25+rand()**3*(j?178:270);
        fill(g,j?"#10182d":"#47344e",x,654-h,w,h+26);
        fill(g,"#96cce080",x,654-h,w,2);
        if(h>145){
          fill(g,"#23314b",x+w*.5,632-h,2,30);
          circle(g,"#ff355e",x+w*.5,631-h,3);
        }
        for(let i=5;i<w-5;i+=9)for(let y=661-h;y<652;y+=11)
          if(rand()>.4) fill(g,rand()<.5?"#ffd48bb0":"#73cdfb8a",x+i,y,5,3);
        x+=w+rand()*9;
      }
    }
    fill(g,"#10172a",0,650,2700,30);
  });
  const stands=layer(512,96,g=>{
    fill(g,"#182036",0,0,512,96);
    for(let i=0;i<1400;i++)fill(g,["#9a8bfd","#d9d5cc","#fb8848","#60bdec","#19385b"][i%5],rand()*512,rand()*95,3,4);
    for(let i=0;i<4;i++)fill(g,"#121629",0,i*24,512,4);
  });
  const light=layer(160,160,g=>{
    const halo=g.createRadialGradient(80,80,0,80,80,80);
    halo.addColorStop(0,"#ffffffd0");halo.addColorStop(.15,"#99ddff55");halo.addColorStop(1,"#6eacff00");
    fill(g,halo,0,0,160,160);
  });
  const signs=new Map();
  for(const turn of gp.corners)for(const metres of [150,100,50]){
    const d=(turn+gp.length-metres)%gp.length;
    signs.set(d,{metres,side:Math.sign(gp.sample(turn).curve)});
  }
  const trim=makeCockpit(c);
  return function render(s,preview,prep){
    const p=s.player,ratio=Math.min(1.65,devicePixelRatio,1820/canvas.clientWidth);
    const w=Math.round(canvas.clientWidth*ratio),h=Math.round(canvas.clientHeight*ratio);
    if(!w || !h)return;
    if(canvas.width!==w || canvas.height!==h){canvas.width=w;canvas.height=h;}
    const motion=!reduced() && !preview, shake=motion?(p.off?.007:p.speed*.000012)*Math.sin(p.distance*1.7):0;
    const dip=prep?.dip??0;
    const horizon=h*((w<h?.46:.414)+shake+(motion?p.acceleration*.00048:0)-dip*.18);
    const f=Math.min(w*.79,h*1.03)*(1-(motion?p.speed*.00085:0));
    const centre=w*(preview && w/h>1.12?.69:.5);
    const eye=gp.pose(p.distance,p.lane);
    const next=gp.sample(p.distance+gp.spacing);
    const t=((p.distance%gp.spacing)+gp.spacing)%gp.spacing/gp.spacing;
    const yaw=Math.atan2(eye.dy*(1-t)+next.dy*t,eye.dx*(1-t)+next.dx*t)+p.heading;
    const cos=Math.cos(yaw),sin=Math.sin(yaw);
    function world(d,lane){
      const pt=gp.pose(d,lane),x=pt.x-eye.x,y=pt.y-eye.y;
      return {x:y*cos-x*sin,z:x*cos+y*sin};
    }
    function screen(pt,height=0){
      const k=f/Math.max(.55,pt.z);
      return [centre+k*pt.x,horizon+(1.22-height)*k,k];
    }
    fill(c,"#202533",0,0,w,h);
    const span=horizon*2700/660;
    const offset=centre-span*.42-yaw*span/Math.PI;
    for(let x=offset-Math.ceil(offset/span)*span;x<w;x+=span)c.drawImage(city,x,0,span+1,horizon*680/660);
    fill(c,ramp(c,0,horizon,0,h-horizon,["#59667d","#343951","#1d2435"]),0,horizon,w,h-horizon);
    function road(d){
      const pt=gp.pose(d);
      return {origin:world(d,0),dx:pt.dx*cos+pt.dy*sin,dz:pt.dx*sin-pt.dy*cos};
    }
    function at(section,lane,height=0){
      const pt=section.origin;
      return screen({x:pt.x+section.dx*lane,z:pt.z+section.dz*lane},height);
    }
    const visible=[];
    for(let d=Math.floor(p.distance/2)*2-4;d<=p.distance+245;d+=2){
      const row=road(d);
      if(d>p.distance+14 && row.dx<.1)break;
      // At distance the 2 m strips project to less than a pixel vertically.
      // Group them on fixed world boundaries, retaining landmarks, lights
      // and braking boards at their exact positions on each lap.
      const depth=d-p.distance,section=(d+gp.length)%gp.length;
      const stride=depth<38?2:depth<94 || Math.abs(gp.sample(d).curve)>.01?6:18;
      if(d%stride && section!==2 && section!==4 && section!==18 &&
         !signs.has(section) && depth<243)continue;
      visible.push({d,row});
    }
    const cars=s.cars.filter(r=>r!==p && r.finish===null).map(r=>({r,gap:gp.gap(p,r)}));
    for(let i=visible.length-2;i>=0;i--){
      const {d,row:a}=visible[i],{d:end,row:b}=visible[i+1];
      if(b.origin.z<.3)continue;
      const n=Math.floor(d/2), stripe=(n%2+2)%2;
      const quad=(l,r,color,lo=0,hi=lo)=>{
        const [x,y]=at(a,l,lo),[u,v]=at(b,l,lo),[j,k]=at(a,r,hi),[m,o]=at(b,r,hi);
        if(Math.max(x,u,j,m)<0 || Math.min(x,u,j,m)>w)return;
        const seam=lo===hi?1:0;
        shape(c,color,[x,y+seam,u,v,m,o,j,k+seam]);
      };
      const pool=Math.cos(n*Math.PI/9);
      const shade=Math.round(51+pool*7+stripe*2);
      for(const side of [-1,1]){
        quad(7.1*side,10*side,"#145568");
        quad(6.5*side,7.15*side,stripe?"#fe455a":"#e8eff9");
        quad(6.34*side,6.57*side,"#dfe5ed");
      }
      quad(-6.41,6.41,"rgb("+shade+","+(shade+4)+","+(shade+15)+")");
      if(d-p.distance<94)for(const side of [-1,1]){
        quad(side*1.25,side*1.75,"#10132225");
        quad(side*4.8,side*5,"#181a261c");
        if(n%6===0)quad(5.81*side,5.94*side,"#d3e0eb");
      }
      if(d%gp.length===2)for(let j=0;j<26;j++)quad(j*.5-6.5,j*.5-6,j%2?"#f9fcff":"#151620");
      if((n%2===0 || end-d>2) && !preview){
        const corner=gp.sample(d),lane=Math.max(-2.6,Math.min(2.6,corner.curve*120));
        const delta=p.speed-corner.target*gp.grip(p);
        quad(lane-.13,lane+.13,delta>0?"#ff4840":delta>-6?"#ffe03f":"#acff6baa");
      }
      // Projected walls, stands and light poles share the track's orientation.
      for(const side of [-1,1]){
        const edge=side*10;
        const [x,y,k]=at(a,edge),[x2,y2,k2]=at(b,edge);
        if(Math.max(x,x2)<-4*k || Math.min(x,x2)>w+4*k)continue;
        const wall=(low,high,paint)=>quad(edge,edge,paint,low,high);
        const pit=d<230 && d>-110 && side===1;
        if(pit || (Math.floor(d/110)+side)%3!==0){
          wall(1,5.6,"#161e35");
          if(pit){
            wall(1.7,3.6,n%3?"#264468":"#0d1527");
            wall(3.4,3.54,"#c7e8ff");
            wall(4.3,4.5,"#66839c");
          }else if(Math.abs(x-x2)>1){
            c.save();c.beginPath();c.moveTo(x,y-k);c.lineTo(x2,y2-k2);c.lineTo(x2,y2-k2*5);
            c.lineTo(x,y-k*5);c.closePath();c.clip();
            c.drawImage(stands,(n&7)*60,0,60,96,Math.min(x,x2),y-5*k,Math.abs(x-x2)+1,4.1*k);
            c.restore();
          }
          wall(4.82,5.3,"#0b1021");wall(5.3,5.44,"#acddff");
        }
        wall(0,1.24,Math.floor(d/12)%2?"#122b4c":"#243764");
        wall(.13,.24,"#5da5d3");wall(1.19,1.26,"#ff476a");
        if(n%2===0)line(c,"#19243c",Math.max(1,.065*k),x,y-k,x,y-k*3.5);
        line(c,"#606b81",1,x,y-k*3.35,x2,y2-k2*3.35);
        if(n%9===0){
          const [u,v]=at(a,side*7,8.2);
          line(c,"#11192c",.13*k,x,y-k,x,y-7.6*k);
          line(c,"#151d30",.14*k,x,y-7.6*k,u,v);
          c.drawImage(light,u-4*k,v-4*k,8*k,8*k);
          fill(c,"#f6fcff",u-1.02*k,v-.15*k,2.04*k,.3*k);
        }
        const sign=signs.get((d+gp.length)%gp.length);
        if(sign && side===-sign.side && k<170){
          const [u,v]=at(a,side*8,1.7);
          fill(c,"#eef5ff",u-k,v-k*.6,k*2,k*1.2);
          c.fillStyle="#080e1b";c.font="900 "+k*.81+"px Arial";c.textAlign="center";
          c.fillText(sign.metres,u,v+.32*k);
        }
      }
      if((d+gp.length)%gp.length===18 && d-p.distance>2){
        const [x,y,k]=at(a,0,6);
        fill(c,"#0a0f1e",x-k*10,y-k*1.4,k*20,k*2.4);
        fill(c,"#c1ff43",x-k*10,y+k,k*20,k*.12);
        c.fillStyle="white";c.font="italic 1000 "+k*1.36+"px Arial";c.textAlign="center";
        c.fillText("H A R B O U R   /   0 1",x,y+.25*k);
      }
      for(const {r,gap} of cars){
        const rear=p.distance+gap-2.45;
        if(gap<2.6 || rear<d || rear>=end)continue;
        const pt=world(rear,r.lane);
        if(pt.z<.8)continue;
        const [x,y,k]=screen(pt);
        if(!sprites.has(r.color))sprites.set(r.color,car(r.color));
        c.drawImage(sprites.get(r.color),x-k*1.13,y-1.095*k,2.26*k,k*1.17);
        if(r.braking){
          circle(c,"#ff210c77",x,y-.23*k,k*.26);
          fill(c,"#ff7553",x-.043*k,y-.32*k,k*.086,k*.16);
        }
      }
    }
    c.save();
    c.translate(0,-h*dip*.18);
    trim(s,w,h,centre,motion,cars,prep);
    c.restore();
    if(prep)preparation.helmet(c,w,h,prep);
  };
}
