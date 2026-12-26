"use strict";
// Paint the island once in world metres. The camera, line, lights and field
// are live layers over this surface. Heading is always a tangent to the course.
function harbourView(canvas,map) {
  const gp=grandPrix,ctx=canvas.getContext("2d"),radar=map.getContext("2d");
  const surface=document.createElement("canvas"),g=surface.getContext("2d");
  const density=4;
  surface.width=900*density;surface.height=660*density;
  g.scale(density,density);g.translate(380,140);
  let seed=313;
  const rand=()=>((seed=seed*16807%2147483647)/2147483647);
  function rect(c,color,x,y,w,h){c.fillStyle=color;c.fillRect(x,y,w,h);}
  function glow(c,x,y,r,color){
    const gradient=c.createRadialGradient(x,y,0,x,y,r);
    gradient.addColorStop(0,color);gradient.addColorStop(1,"#ffffff00");
    rect(c,gradient,x-r,y-r,2*r,2*r);
  }
  function place(c,d,lane){
    const p=gp.pose(d,lane);
    c.translate(p.x,p.y);c.rotate(Math.atan2(p.dy,p.dx));
  }
  function ribbon(width,color,dash=[]){
    g.lineWidth=width;g.strokeStyle=color;g.setLineDash(dash);
    g.stroke(route);g.setLineDash([]);
  }
  const route=new Path2D();
  for(const p of gp.track) route.lineTo(p.x,p.y);
  route.closePath();
  rect(g,"#07344a",-380,-140,900,660);
  for(let i=0;i<28000;i++) rect(g,"#4dd1fc21",rand()*900-380,rand()*660-140,rand()*4,.24);
  g.fillStyle="#172f30";g.fill(route);
  g.lineJoin="round";
  ribbon(64,"#537478");ribbon(63,"#101c29");ribbon(61,"#24363a");
  // Moored boats along the outer quay and stacks of coastal warehouses.
  for(let x=-185;x<295;x+=26){
    g.save();g.translate(x,-35);g.rotate(-.25);
    rect(g,"#917767",-3,-33,2,36);rect(g,"#ffdf83",-3,-33,2,.9);
    for(const y of [-9,-25]){
      rect(g,"#0b2539",2,y-3,6,15);rect(g,"#c8dce1",1,y-4,6,13);
      rect(g,"#2f526b",2,y-2,4,8);rect(g,"#f1f3ea",2,y,4,4);
    }
    g.restore();
  }
  for(let i=0;i<900;i++){
    const x=rand()*620-228,y=rand()*360;
    if(!g.isPointInPath(route,(x+380)*density,(y+140)*density)) continue;
    const r=1+rand()*3;
    g.beginPath();g.arc(x,y,r,0,Math.PI*2);
    g.fillStyle=rand()>.5?"#284838":"#15292d";g.fill();
  }
  for(let d=0;d<gp.length;d+=18){
    g.save();place(g,d,21);
    rect(g,"#0d171f",-9,-9,18,17);
    if(d<220 || d>gp.length-120){
      rect(g,"#566273",-9,-7,18,14);rect(g,"#252e3e",-8,-5,16,10);
      for(let j=-6;j<7;j+=4) rect(g,"#88929e",j,-2,2,5);
      rect(g,"#9cdfff",-8,-7,16,.6);
    }else{
      for(let i=0;i<100;i++) rect(g,["#977998","#3e6977","#ce6742","#728399"][i%4],rand()*18-9,rand()*14-7,.7,.6);
      rect(g,"#e5edff",-9,-8,18,.3);
    }
    g.restore();
  }
  // Off-track apron, armco, floodlit asphalt, rumble strips and tyre marks.
  ribbon(28,"#080e18");ribbon(26,"#b3bed1");ribbon(25.4,"#0a101a");
  ribbon(24,"#20636a");ribbon(22,"#184a59");ribbon(18,"#132a38");
  ribbon(15.8,"#ede8e1");ribbon(15.8,"#ed3546",[3,3]);
  ribbon(14,"#ffffff");ribbon(13.5,"#363946");
  ribbon(11,"#40434d");ribbon(7.6,"#3b3d46");
  ribbon(3.8,"#303440");ribbon(3,"#383d49");
  for(let d=0;d<gp.length;d+=2) {
    g.save();place(g,d,0);
    for(let i=0;i<24;i++) rect(g,rand()<.5?"#ffffff0a":"#00000015",rand()*2,rand()*13-6.5,rand()*1.5,.13);
    if(d%10===0) for(const side of [-1,1]) rect(g,"#ffffff96",-1,side*6,2,.12);
    if(d%36===0){
      for(const side of [-1,1]){
        glow(g,0,side*12,22,"#c1e2ff61");
        rect(g,"#a0f4ff",-2,side*12,4,.48);
        rect(g,"white",-1.8,side*12,3.6,.24);
        rect(g,"#0b1427",3,side*11-.5,8,1);
        rect(g,side===1?"#bcff37":"#45d1ff",3,side*11-.5,6,.24);
      }
    }
    g.restore();
  }
  for(let i=0;i<8;i++){
    g.save();place(g,-i*7,i%2?2.25:-2.25);
    g.strokeStyle="#f7f9ff";g.lineWidth=.15;
    g.strokeRect(-2.9,-1.45,5.8,2.9);g.restore();
  }
  for(let i=0;i<24;i++) for(let j=0;j<2;j++) rect(g,(i+j)%2?"#fff":"#050912",3+j*.55,-6.6+i*.55,.55,.55);
  for(const side of [-1,1]){
    g.save();place(g,47,side*9);
    g.fillStyle="#ffffffaa";g.textAlign="center";g.font="italic 900 1.9px Arial";
    g.fillText("A L T L E A G U E",0,.65);g.restore();
  }
  function car(c,player){
    ctx.save();place(ctx,c.distance,c.lane);
    ctx.rotate(Math.atan2(c.lateral,Math.max(18,c.speed))*.65);
    const paint=c.color;
    ctx.fillStyle="#05071588";ctx.beginPath();ctx.ellipse(-.2,.1,3.2,1.46,0,0,Math.PI*2);ctx.fill();
    rect(ctx,"#151923",-2.2,-.72,3.15,1.44);
    for(const side of [-1,1]){
      for(const x of [-1.72,1.58]){
        rect(ctx,"#090913",x-.46,.96*side-.24,.92,.48);
        rect(ctx,"#6c7181",x-.12,.96*side-.24,.12,.48);
        rect(ctx,"#121521",x-.14,side*.55-.29,.23,.58);
      }
      rect(ctx,paint,-1.35,.59*side-.19,1.76,.38);
      rect(ctx,"#151926",-.23,.59*side-.14,.52,.28);
      rect(ctx,"#ffffff",-.91,.58*side-.05,.45,.1);
    }
    rect(ctx,paint,-1.62,-.4,2.25,.8);
    rect(ctx,paint,.34,-.19,2.22,.38);
    rect(ctx,"#e9f8ff",1,-.05,1.44,.1);
    rect(ctx,"#0e1324",2.14,-1.02,.56,2.04);
    rect(ctx,paint,2.44,-1.02,.15,2.04);
    rect(ctx,"#141623",-2.62,-1,.55,2);
    rect(ctx,paint,-2.55,-.97,.22,1.94);
    rect(ctx,"#111520",-.5,-.34,1.1,.68);
    ctx.beginPath();ctx.arc(0,0,.26,0,Math.PI*2);ctx.fillStyle=player?"#fff":"#ffe063";ctx.fill();
    rect(ctx,"#08142a",.09,-.24,.09,.48);
    if(c.braking || c.contact){glow(ctx,-2.6,0,1.7,"#ff322b");rect(ctx,"#ffbab0",-2.7,-.29,.13,.58);}
    ctx.restore();
  }
  function mini(s){
    radar.setTransform(.43,0,0,.43,142,25);
    radar.clearRect(-330,-58,795,500);
    radar.lineWidth=16;radar.strokeStyle="#050816bb";radar.stroke(route);
    radar.lineWidth=7;radar.strokeStyle="#d6deec";radar.stroke(route);
    for(const c of [...s.cars.filter(c=>c!==s.player),s.player]){
      const p=gp.sample(c.distance);
      radar.beginPath();radar.arc(p.x,p.y,c===s.player?17:11,0,Math.PI*2);
      radar.strokeStyle="#050810";radar.lineWidth=5;radar.stroke();radar.fillStyle=c.color;radar.fill();
    }
  }
  function draw(s,grid){
    const ratio=Math.min(1.6,devicePixelRatio,1650/canvas.clientWidth);
    const w=Math.round(canvas.clientWidth*ratio),h=Math.round(canvas.clientHeight*ratio);
    if(canvas.width!==w || canvas.height!==h){canvas.width=w;canvas.height=h;}
    const p=s.player,eye=gp.pose(p.distance,p.lane*.65),dir=gp.sample(p.distance+5);
    const scale=Math.min(w/29,h/(grid?64:51+p.speed*.22));
    rect(ctx,"#0d1c27",0,0,w,h);
    ctx.save();
    ctx.translate(w*(grid && w/h>1.12?.70:.5),h*.69);
    ctx.scale(scale,scale*.78);ctx.rotate(-Math.PI/2-Math.atan2(dir.dy,dir.dx));
    ctx.translate(-eye.x,-eye.y);
    ctx.drawImage(surface,-380,-140,900,660);
    for(let i=0;i<20;i++){
      const d=Math.ceil((p.distance+5)/4)*4+i*4;
      const q=gp.sample(d);
      ctx.save();place(ctx,d,Math.max(-2.6,Math.min(2.6,q.curve*120)));
      const delta=p.speed-q.target*gp.grip(p);
      rect(ctx,delta>0?"#ff473d":delta>-5?"#ffd350":"#baff4fa0",0,-.12,1.9,.24);
      ctx.restore();
    }
    for(const c of s.cars) if(c.finish===null || c===p){
      car(c,c===p);
      if(c===p) continue;
      ctx.save();place(ctx,c.distance-3.5,c.lane);ctx.rotate(Math.PI/2);
      rect(ctx,"#070912bb",-1.5,-.54,3,1.08);
      ctx.font="bold .87px Arial";ctx.textAlign="center";ctx.fillStyle="white";ctx.fillText(c.name,0,.31);
      ctx.restore();
    }
    ctx.restore();
    mini(s);
  }
  draw.mini=mini;
  return draw;
}
