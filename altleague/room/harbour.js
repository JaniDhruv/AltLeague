"use strict";
// Paint the island once in world metres. The camera, line, lights and field
// are live layers over this surface. A chord through the bend guides the camera.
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
  const segments=[0,1,2].map(i=>{
    const path=new Path2D();
    for(let d=0;d<gp.length/3;d+=gp.spacing){
      const p=gp.sample(i*gp.length/3+d);
      path.lineTo(p.x,p.y);
    }
    return path;
  });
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
  // Scuffs on the braking line and illuminated grandstand edges.
  for(let d=0;d<gp.length;d+=6){
    g.save();place(g,d,0);
    if(gp.sample(d+5).target<gp.sample(d).target){
      for(const side of [-1,1]){
        rect(g,"#0a0d1850",0,side*1.1,6,.42);
        rect(g,"#0a0d182b",0,side*1.1+.65,6,.2);
      }
    }
    for(const side of [-1,1]){
      rect(g,"#17202c",0,side*13,5.9,.4);
      if(d%24===0)glow(g,0,side*14,12,side<0?"#00aaff55":"#bfff4824");
    }
    if(d<220 || d>gp.length-120){
      for(const y of [16,25]){
        rect(g,"#172237",0,y,5.7,1.65);
        for(let j=0;j<4;j++)rect(g,rand()<.6?"#aeedff":"#ffc97e",.22+j*1.4,y+.3,1,.9);
      }
      rect(g,"#040b19",0,-29,5.9,.72);
      glow(g,0,-30,6,"#ffbd6066");
      rect(g,"#fff6d3",0,-30,1,.4);
    }
    g.restore();
  }
  function car(c,player){
    ctx.save();place(ctx,c.distance,c.lane);
    ctx.rotate(c.heading);
    const paint=c.color;
    if(player){
      glow(ctx,0,0,3.7,c.deployed?"#23dfff88":"#bafa4440");
      ctx.beginPath();ctx.moveTo(-3.8,-.65);ctx.lineTo(-3.24,0);ctx.lineTo(-3.8,.65);
      ctx.strokeStyle=c.deployed?"#41edff":paint;ctx.lineWidth=.26;ctx.stroke();
    }
    ctx.fillStyle="#05071588";ctx.beginPath();ctx.ellipse(-.2,.1,3.2,1.46,0,0,Math.PI*2);ctx.fill();
    rect(ctx,"#151923",-2.2,-.72,3.15,1.44);
    for(const side of [-1,1]){
      for(const x of [-1.72,1.58]){
        ctx.save();
        ctx.translate(x,.96*side);
        if(x>0)ctx.rotate(c.wheel*.23);
        ctx.translate(-x,-.96*side);
        rect(ctx,"#090913",x-.46,.96*side-.24,.92,.48);
        rect(ctx,"#31364a",x-.29,.96*side-.19,.58,.38);
        rect(ctx,c.tyre==="soft"?"#ff4561":"#ffcc43",x-.35,1.14*side-.025,.7,.05);
        ctx.restore();
        for(const offset of [-.27,.27]){
          ctx.beginPath();ctx.moveTo(x,side*.83);ctx.lineTo(x+offset,side*.16);
          ctx.strokeStyle="#090c16";ctx.lineWidth=.11;ctx.stroke();
        }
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
    rect(ctx,"#ffffff80",-2.25,-.94,.05,1.88);
    rect(ctx,"#ffffff99",2.3,-.91,.04,1.82);
    ctx.beginPath();ctx.moveTo(-2,0);ctx.lineTo(-.6,-.4);ctx.lineTo(-.6,.4);ctx.closePath();
    ctx.fillStyle=paint;ctx.fill();
    rect(ctx,"#ffffff88",-1.86,-.05,1.25,.1);
    rect(ctx,"#111520",-.5,-.34,1.1,.68);
    ctx.beginPath();ctx.arc(0,0,.26,0,Math.PI*2);ctx.fillStyle=player?"#fff":"#ffe063";ctx.fill();
    rect(ctx,"#08142a",.09,-.24,.09,.48);
    ctx.beginPath();ctx.arc(0,0,.4,-1.9,1.9);ctx.strokeStyle="#040a12";ctx.lineWidth=.12;ctx.stroke();
    rect(ctx,"#1b1b23",.32,-.055,.34,.11);
    if(c.braking || c.contact){glow(ctx,-2.6,0,1.7,"#ff322b");rect(ctx,"#ffbab0",-2.7,-.29,.13,.58);}
    ctx.restore();
  }
  function mini(s){
    radar.setTransform(.43,0,0,.43,142,25);
    radar.clearRect(-330,-58,795,500);
    radar.lineWidth=16;radar.strokeStyle="#050816bb";radar.stroke(route);
    const colours={best:"#d287ff",pb:"#43f9a2",slow:"#ffd84b",base:"#ffffff",equal:"#ffffff"};
    const splits=s.player.splits,first=splits.length?3*Math.floor((splits.length-1)/3):0;
    segments.forEach((path,i)=>{
      radar.lineWidth=10;
      radar.strokeStyle=colours[splits[first+i]?.mark]??"#9eacc5";
      radar.stroke(path);
      const gate=gp.sample(i*gp.length/3);
      radar.beginPath();radar.arc(gate.x,gate.y,12,0,Math.PI*2);
      radar.fillStyle="#080d1c";radar.fill();radar.strokeStyle="#fff";radar.lineWidth=4;radar.stroke();
    });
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
    const p=s.player,eye=gp.pose(p.distance,p.lane*.62);
    const rear=gp.pose(p.distance-6),ahead=gp.pose(p.distance+13+p.speed*.09);
    const angle=Math.atan2(ahead.y-rear.y,ahead.x-rear.x);
    const scale=Math.min(w/24,h/(grid?56:39+p.speed*.34));
    rect(ctx,"#0d1c27",0,0,w,h);
    ctx.save();
    ctx.translate(w*(grid && w/h>1.12?.70:.5),h*.68);
    ctx.scale(scale,scale*.88);ctx.rotate(-Math.PI/2-angle);
    ctx.translate(-eye.x,-eye.y);
    ctx.drawImage(surface,-380,-140,900,660);
    for(let i=0;i<24;i++){
      const d=Math.ceil((p.distance+4)/3)*3+i*3;
      const q=gp.sample(d);
      ctx.save();place(ctx,d,Math.max(-2.6,Math.min(2.6,q.curve*120)));
      const delta=p.speed-q.target*gp.grip(p);
      ctx.strokeStyle=delta>0?"#ff5248":delta>-5?"#ffd350":"#baff4fbd";
      ctx.lineWidth=.23;
      ctx.beginPath();ctx.moveTo(0,-.58);ctx.lineTo(.59,0);ctx.lineTo(0,.58);ctx.stroke();
      ctx.restore();
    }
    // Draw distance boards and kerb lights at screen resolution.
    for(let d=Math.floor((p.distance-35)/6)*6;d<p.distance+84;d+=6){
      ctx.save();place(ctx,d,0);
      for(const side of [-1,1]){
        rect(ctx,"#ffffffb0",0,side*6.89,6,.065);
        rect(ctx,"#001726",0,side*8.4,5.93,.33);
        rect(ctx,side<0?"#36dfff":"#bcff38",0,side*8.4,4.9,.09);
        if(d%24===0){
          glow(ctx,0,side*10,5,"#83deff5e");
          rect(ctx,"#daffff",-1.4,side*10,2.8,.16);
        }
      }
      ctx.restore();
    }
    for(const turn of gp.corners)for(const m of [150,100,50]){
      const d=turn-m,delta=gp.gap(p,{distance:d});
      if(delta< -32 || delta>80)continue;
      ctx.save();place(ctx,d,-Math.sign(gp.sample(turn).curve)*9.7);
      ctx.rotate(Math.PI/2);
      rect(ctx,"#eff7ff",-1.5,-.78,3,1.56);
      ctx.fillStyle="#0e1424";ctx.font="900 1.1px Arial";ctx.textAlign="center";
      ctx.fillText(m,0,.39);ctx.restore();
    }
    const field=gp.order(s),labels=[];
    for(const [i,c] of field.entries()){
      if(c===p || c.finish!==null || Math.abs(gp.gap(p,c))>90)continue;
      car(c,false);
      const pos=gp.pose(c.distance,c.lane);
      const pt=ctx.getTransform().transformPoint(pos);
      labels.push({pt,c,rank:i+1});
    }
    car(p,true);
    ctx.restore();
    const shade=ctx.createRadialGradient(w*.5,h*.58,h*.25,w*.5,h*.58,Math.hypot(w,h)*.58);
    shade.addColorStop(0,"#01041b00");shade.addColorStop(1,"#020618aa");
    rect(ctx,shade,0,0,w,h);
    // Keep identifiers upright, even in the tighter hairpins.
    const size=Math.max(10*ratio,Math.min(14*ratio,scale*.75));
    for(const {pt,c,rank} of labels){
      ctx.save();ctx.translate(pt.x,pt.y-scale*2.6-size);
      ctx.scale(size,size);
      rect(ctx,"#080d19ec",-2.4,-.78,4.8,1.56);
      rect(ctx,c.color,-2.4,-.78,1.3,1.56);
      ctx.font="900 1px Arial";ctx.textAlign="center";
      ctx.fillStyle="#090c16";ctx.fillText(rank,-1.75,.34);
      ctx.fillStyle="white";ctx.fillText(c.name,.65,.34);
      ctx.restore();
    }
    mini(s);
  }
  draw.mini=mini;
  return draw;
}
