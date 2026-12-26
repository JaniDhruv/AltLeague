"use strict";
// Cockpit instruments and moving parts are drawn in a common driver-eye frame.
function makeCockpit(c){
  const {fill,ramp,line,circle,shape}=circuitArt();
  const box=(x,y,w,h,r,paint)=>{
    c.fillStyle=paint;c.beginPath();c.roundRect(x,y,w,h,r);c.fill();
  };
  const label=(text,x,y,size,paint="white")=>{
    c.textAlign="center";c.fillStyle=paint;c.font="italic 900 "+size+"px Arial";
    c.fillText(text,x,y);
  };
  function mirror(side,p,field){
    c.save();c.translate(side*455,408);
    box(-92,-36,184,76,18,"#090e17");
    box(-90,-35,180,66,16,"#bafb42");
    box(-85,-31,170,61,14,"#101624");
    c.beginPath();c.roundRect(-80,-26,160,51,10);c.clip();
    fill(c,ramp(c,0,-26,0,52,["#ad677e","#ffc4a5","#29364a","#0d1e36"]),-80,-26,160,52);
    // Mirror image of the road behind, with the same signed lateral offsets
    // as the cars on track. Each wing mirror looks down its own side.
    const rear=grandPrix.sample(p.distance-24);
    const bend=55*(p.heading+rear.curve*10);
    const centre=-side*25+bend;
    shape(c,"#535969",[centre-22,-7,centre+22,-7,135-p.lane*17,30,-135-p.lane*17,30]);
    for(const edge of [-1,1]){
      line(c,"#ffddcb",2,centre+edge*20,-7,edge*112-p.lane*17,30);
      for(let i=0;i<6;i++)circle(c,"#c1f7ff",centre+edge*(23+i*10),-9-i*2,1+i*.2);
    }
    const behind=field.filter(q=>q.gap< -1.2 && q.gap> -72).sort((a,b)=>a.gap-b.gap);
    for(const {r,gap} of behind){
      const k=112/(-gap+2);
      const x=centre+(r.lane-p.lane)*k-side*k*.48,y=-7+k*1.1;
      for(const d of [-1,1]) fill(c,"#0a0e1a",x+d*.85*k-.23*k,y-.76*k,.46*k,.76*k);
      fill(c,r.color,x-.66*k,y-.82*k,1.32*k,.65*k);
      fill(c,"#081222",x-k,y-.2*k,2*k,.22*k);
      fill(c,"#f7fbff",x-.18*k,y-.9*k,.36*k,.2*k);
    }
    c.restore();
  }
  const gloves=driverHands.artist(c);
  let previous,press=0,shiftSide=1;
  function rim(s,wheelY,enlarge,prep,motion){
    const p=s.player;
    c.save();c.translate(0,wheelY);c.scale(enlarge,enlarge);
    c.save();c.rotate(p.wheel*.64);
    // Flattened yoke, shift LEDs and the steering wheel LCD.
    box(-196,-92,392,209,35,"#070911");
    box(-180,-89,360,197,31,ramp(c,0,-90,0,199,["#576170","#141b24","#0a101d"]));
    box(-137,-86,274,162,18,"#070a11");
    box(-105,-64,210,112,6,"#28334a");
    box(-101,-60,202,104,4,"#071824");
    for(let i=0;i<15;i++){
      const on=p.rpm>5700+i*420;
      const color=i<5?"#54f582":i<10?"#ff334b":"#60c6ff";
      circle(c,(on?color:"#293245"),i*14-98,-75,4.8);
      if(on)circle(c,color+"40",i*14-98,-75,8.6);
    }
    label(p.gear,0,15,68);
    label(Math.round(p.speed*3.6),-63,-9,27);
    label("KM/H",-63,11,11,"#90c9da");
    label(s.practice?"FP":s.targets?"Q":"L"+Math.min(s.laps,p.times.length+1),65,-12,22,"#85e1ff");
    label(p.manual?"MAN":"AUTO",64,10,12);
    fill(c,"#213748",-90,25,180,7);
    fill(c,p.deployed?"#42eeff":"#bafe43",-90,25,180*p.energy,7);
    for(const side of [-1,1]){
      c.save();c.scale(side,1);
      for(let j=0;j<3;j++){
        circle(c,"#020506",133,-52+j*34,14);
        circle(c,["#e9554b","#59befc","#ffca39"][j],133,-52+j*34,10);
      }
      circle(c,"#06080e",80,79,26);circle(c,"#516077",80,79,21);
      for(let i=0;i<12;i++){
        const a=i*Math.PI/6;
        line(c,"#acbcce",1.5,80+14*Math.cos(a),79+14*Math.sin(a),80+19*Math.cos(a),79+19*Math.sin(a));
      }
      line(c,"#ffce48",4,80,79,73,61);
      box(161,-81,58,179,24,ramp(c,161,0,58,0,["#090e18","#384655","#111823","#050914"]));
      for(let j=0;j<10;j++)line(c,"#a2b6cd44",1,172,-60+j*15,207,-62+j*15);
      c.restore();
    }
    c.restore();
    if(!previous || previous.car!==p)press=0;
    else if(p.gear!==previous.gear)shiftSide=Math.sign(p.gear-previous.gear);
    const dt=s.elapsed-(previous?.time??0);
    press+=(Number(p.deployed)-press)*(motion?Math.min(1,Math.max(0,dt)*16):1);
    previous={car:p,time:s.elapsed,gear:p.gear};
    const pose={wheel:p.wheel,acceleration:p.acceleration,shiftTime:p.shiftTime,shiftSide,deployed:press};
    for(const side of [-1,1]){
      const reach=prep?.[side<0?"left":"right"]??0;
      gloves.hand(driverHands.grip(pose,side,motion?s.elapsed:0,reach));
    }
    c.restore();
  }
  return function draw(s,w,h,cx,motion,field,prep){
    const p=s.player,unit=Math.min(w/1210,h/680);
    const portrait=w/h<1;
    const y=portrait?h*.46:h*.414;
    const enlarge=portrait?Math.min(1.72,h/w*1.13):1;
    const wheelY=605+120*(enlarge-1);
    if(portrait)fill(c,"#080b11",0,y+unit*206,w,h);
    c.save();
    c.translate(cx,y);
    c.scale(unit,unit);c.translate(0,-290);
    if(motion)c.translate(-p.cornerForce*.23,Math.sin(p.distance*2)*(p.off?4:.6));
    const carbon=ramp(c,0,397,0,229,["#525d70","#121621","#04050b","#212d3c"]);
    const body=ramp(c,0,380,0,245,["#f5ffa7","#95e21e","#326226","#0a1520"]);
    const tyre=ramp(c,0,390,0,152,["#4d5263","#282d39","#0d121b","#040609"]);
    for(const side of [-1,1]){
      c.save();c.scale(side,1);
      // Front suspension and exposed wheels.
      for(const a of [426,480]){
        line(c,"#080b13",14,120,a+62,356,a);
        line(c,"#697484",2,120,a+55,356,a-6);
      }
      c.save();c.translate(332,482);c.rotate(p.wheel*side*.094);c.translate(-332,-482);
      box(269,384,139,188,27,tyre);
      for(let i=0;i<17;i++)fill(c,"#eaefff0c",280+i*7.2,389,1,162);
      for(let i=0;i<3;i++)fill(c,"#ffffff09",275,391+(i*54+p.distance*39)%160,126,2);
      box(278,381,121,8,4,"#bec5ca66");
      line(c,"#bd923e",2,275,412,275,532);
      c.restore();
      shape(c,carbon,[137,537,400,440,480,438,218,560]);
      shape(c,body,[157,531,410,433,452,434,208,553]);
      shape(c,carbon,[0,554,185,495,607,464,1220,485,1220,1650,-6,1650]);
      shape(c,body,[173,504,520,466,720,483,434,490,235,532]);
      shape(c,"#080e18",[50,590,298,507,616,494,797,691,41,956]);
      for(let i=0;i<5;i++)line(c,"#434a5a",2,339+i*12,520,407+i*15,552);
      c.restore();
      mirror(side,p,field);
    }
    // Tapered nose and halo uprights leave the road ahead readable.
    shape(c,body,[-205,550,-65,386,-35,375,35,375,65,386,205,550]);
    shape(c,carbon,[-153,535,-26,380,26,380,153,535]);
    for(const side of [-1,1]){
      c.save();c.scale(side,1);
      c.lineCap="round";
      c.beginPath();c.moveTo(345,569);c.bezierCurveTo(668,370,602,109,0,119);
      c.strokeStyle="#080c15";c.lineWidth=43;c.stroke();
      c.strokeStyle="#333d50";c.lineWidth=26;c.stroke();
      c.strokeStyle="#141c29";c.lineWidth=20;c.stroke();
      c.beginPath();c.moveTo(386,537);c.bezierCurveTo(668,343,594,94,0,104);
      c.lineWidth=3;c.strokeStyle="#c5f94c";c.stroke();
      c.restore();
    }
    // A translucent centre support approximates binocular visibility.
    c.save();c.globalAlpha=.28;
    shape(c,"#030711",[-37,119,-8,202,-11,358,-38,407,38,407,11,358,8,202,37,119]);
    c.restore();
    label("A L T L E A G U E",0,126,18);
    box(-310,519,620,710,108,"#080b10");
    rim(s,wheelY,enlarge,prep,motion);
    for(const {r,gap} of field) if(Math.abs(gap)<4.8 && Math.abs(r.lane-p.lane)<5){
      const x=r.lane>p.lane?1:-1;
      shape(c,"#ff9a31",[492*x,310,532*x,340,492*x,370]);
    }
    c.restore();
    if(portrait)fill(c,ramp(c,0,h*.69,0,h*.3,["#070b1300","#070b13"]),0,h*.69,w,h*.31);
  };
}
