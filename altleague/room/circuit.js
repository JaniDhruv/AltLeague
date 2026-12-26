"use strict";

// Arcade scenery. All sprites and textures are drawn locally.
function circuitArt() {
  const layer=(w,h,draw)=>{
    const surface=document.createElement("canvas");
    surface.width=w; surface.height=h;
    draw(surface.getContext("2d"));
    return surface;
  };
  function fill(g,color,x,y,w,h) {
    g.fillStyle=color;g.fillRect(x,y,w,h);
  }
  function shape(g,color,points) {
    g.fillStyle=color;g.beginPath();g.moveTo(points[0],points[1]);
    for(let i=2;i<points.length;i+=2) g.lineTo(points[i],points[i+1]);
    g.closePath();g.fill();
  }
  function line(g,color,width,a,b,x,y) {
    g.beginPath();g.moveTo(a,b);g.lineTo(x,y);g.strokeStyle=color;g.lineWidth=width;g.stroke();
  }
  function circle(g,color,x,y,r) {
    g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fillStyle=color;g.fill();
  }
  function ramp(g,x,y,w,h,colors) {
    const grad=g.createLinearGradient(x,y,x+w,y+h);
    colors.forEach((v,i)=>grad.addColorStop(i/(colors.length-1),v));
    return grad;
  }
  function car(tint) {
    return layer(640,330,g=>{
      const carbon=ramp(g,0,90,0,200,["#565264","#161924","#373446","#050712"]);
      const gloss=ramp(g,0,20,0,240,["#ffead0",tint,tint,"#282235"]);
      const rubber=ramp(g,0,100,0,204,["#ffd88d","#716472","#333543","#0c0d17","#171821","#02030a"]);
      g.save();g.translate(320,299);g.scale(1,.085);circle(g,"#070814cc",0,0,318);g.restore();
      for(const side of [1,-1]){
        g.save(); if(side===-1){g.translate(640,0);g.scale(-1,1);}
        fill(g,carbon,91,76,75,112);
        fill(g,tint,99,70,57,6);
        shape(g,carbon,[63,222,146,144,278,74,330,70,330,288,124,287]);
        shape(g,gloss,[103,186,236,89,275,92,197,192,160,266]);
        line(g,"#090b12",10,156,180,304,259);
        line(g,"#080912",9,140,264,283,210);
        line(g,"#5b5661",2,152,264,283,210);
        shape(g,tint,[191,91,179,56,144,52,142,39,184,38,207,91]);
        fill(g,"#161523",152,42,28,8);
        g.beginPath();g.roundRect(27,91,143,211,23);g.fillStyle=rubber;g.fill();
        for(let n=36;n<170;n+=5) line(g,"#ffffff09",1,n,110,n,280);
        for(const x of [35,161]) fill(g,"#edb35d66",x,107,2,178);
        fill(g,"#050712",23,160,10,78);
        fill(g,"#66545c",23,158,3,77);
        g.restore();
      }
      circle(g,"#13121c",320,71,53);
      circle(g,gloss,320,68,46);
      shape(g,carbon,[217,181,276,39,302,24,341,24,364,41,429,181]);
      shape(g,gloss,[257,177,293,27,349,27,389,177]);
      g.beginPath();g.roundRect(287,9,68,46,21);g.fillStyle=tint;g.fill();
      g.beginPath();g.roundRect(294,15,54,32,16);g.fillStyle="#0a0b12";g.fill();
      fill(g,"#191623",317,0,7,11);
      shape(g,"#050710",[139,277,187,241,262,235,283,163,357,163,380,235,453,241,501,277,483,296,160,296]);
      for(let x=185;x<=455;x+=27) shape(g,carbon,[x,291,x+6,247,x+12,288]);
      fill(g,"#121120",302,201,36,83);
      circle(g,"#050610",320,216,20);circle(g,"#72636a",320,216,15);circle(g,"#171211",320,216,12);
      for(let y=248;y<280;y+=7) fill(g,"#ff4536",310,y,20,4);
      for(const x of [110,512]){
        fill(g,"#151525",x,59,18,143);fill(g,tint,x+1,65,5,125);
      }
      shape(g,carbon,[116,80,524,80,495,173,145,173]);
      shape(g,"#070916",[111,54,529,54,517,122,123,122]);
      fill(g,tint,112,53,416,6);
      fill(g,"#fbead7",112,53,416,1.6);
      shape(g,tint,[123,129,517,129,510,143,130,143]);
      fill(g,"#11111c",167,151,306,18);
      g.textAlign="center";g.fillStyle="white";g.font="italic 1000 46px Arial";g.fillText("ALTLEAGUE",320,109,340);
    });
  }
  return {layer,fill,shape,line,circle,ramp,car};
}
function makeCircuit(canvas) {
  const c=canvas.getContext("2d",{alpha:false});
  const {layer,fill,shape,line,circle,ramp,car}=circuitArt();
  const cars=["#ff8200","#49ead5","#42bd79","#ae91ff"].map(car);
  const crowd=layer(650,112,g=>{
    fill(g,"#362e43",0,0,650,112);
    for(let i=0;i<3400;i++) {
      const x=Math.random()*650,y=Math.random()*112;
      fill(g,["#f7b769","#ff6841","#387785","#dad2c2","#675960","#111529"][i%6],x,y,3,6);
    }
  });
  const wheel=layer(440,440,g=>{
    g.translate(220,220);
    for(const r of [179,193]) {
      g.beginPath();g.arc(0,0,r,0,Math.PI*2);g.strokeStyle="#382f4b";g.lineWidth=5;g.stroke();
    }
    for(let i=0;i<30;i++) {
      g.rotate(Math.PI/15);
      line(g,"#605169",2,0,0,0,193);
      line(g,"#322c49",2,0,179,40,189);
      circle(g,"#251d42",0,198,12);
      circle(g,"#ffc991",0,198,6);
    }
    circle(g,"#282141",0,0,21);
  });
  let W,H,F,horizon,sky;
  function backdrop() {
    sky=layer(W,H,g=>{
      fill(g,ramp(g,0,0,0,horizon,["#342d68","#a35c88","#ff9064","#ffe09e"]),0,0,W,H);
      const sx=W*.54, sy=horizon*.62;
      const glow=g.createRadialGradient(sx,sy,1,sx,sy,H*.39);
      glow.addColorStop(0,"#fff5ae");glow.addColorStop(.37,"#ffac4b88");glow.addColorStop(1,"#ff693000");
      fill(g,glow,0,0,W,H);
      circle(g,"#fff4c0",sx,sy,H*.09);
      for(let i=0;i<48;i++){
        const x=Math.random()*W,y=Math.random()*horizon*.85;
        shape(g,"#ffcd9844",[x,y,x+Math.random()*H*.4,y-2,x+H*.15,y+2]);
      }
      for(let j=0;j<3;j++) {
        for(let x=0;x<W;x+=2) {
          const t=x/H;
          const height=horizon-H*(.035+(.085-j*.027)*(1+Math.sin(t*12+j*3)*.57+Math.cos(t*32+j)*.26))+Math.random()*4;
          fill(g,["#ca7066","#854658","#423349"][j],x,height,2,horizon-height+2);
        }
      }
    });
  }
  function resize() {
    const k=Math.min(devicePixelRatio,1.65,1750/canvas.clientWidth);
    W=canvas.width=Math.max(1,Math.round(canvas.clientWidth*k));
    H=canvas.height=Math.max(1,Math.round(canvas.clientHeight*k));
    horizon=.407*H; F=Math.min(H*.94,W*.84);
    backdrop();
  }
  function draw(s,index,preview) {
    const t=s.travel, x=s.x*4.65;
    const cx=preview&&W/H>1.5?W*.704:W*.5;
    const eye=preview?1.68:dash.eye(W/H);
    const bend=Math.sin(t*.005)*.00155;
    const centre=z=>cx+F*(bend*Math.min(z,180)-x*.65/z);
    const ground=z=>horizon+F*eye/z;
    c.drawImage(sky,0,0);
    const wx=W*(preview?.80:.69)+Math.sin(t*.002)*H*.065, wy=horizon*.59, size=Math.min(H*.30,W*.45);
    for(const dir of [-1,1]) line(c,"#211d33",4,wx,wy,wx+dir*size*.26,horizon);
    c.save();c.translate(wx,wy);c.rotate(t*.0002);c.drawImage(wheel,-size/2,-size/2,size,size);c.restore();
    fill(c,ramp(c,0,horizon,0,H-horizon,["#746475","#403846","#191925"]),0,horizon,W,H-horizon);
    function strip(z1,z2,l,r,color) {
      const a=centre(z1),b=centre(z2);
      shape(c,color,[a+F*l/z1,ground(z1)+1,a+F*r/z1,ground(z1)+1,
        b+F*r/z2,ground(z2),b+F*l/z2,ground(z2)]);
    }
    for(let i=90;i>=0;i--) {
      const z=i*3+3-t%3, front=Math.max(1.1,z);
      if(z+3<1.2) continue;
      const segment=Math.floor(t/3)+i;
      if(segment%2) strip(front,z+3,-6,6,"#ffffff06");
      for(const dir of [-1,1]){
        const band=(l,r,color)=>strip(front,z+3,l*dir,r*dir,color);
        band(6,30,"#355149");band(5.9,6.7,segment%2?"#f7503b":"#fff3cb");
        band(5.7,5.9,"#f8efd8");band(5.1,5.3,"#211f2c");
        band(1.38,1.56,"#100d1c28");band(1.68,1.78,"#100d1c1c");
        if(segment%5===0) band(3.9,4.03,"#fff5db90");
      }
    }
    // Fence bays and stands are projected in distance order.
    for(let i=36;i>=0;i--){
      const z=Math.max(2,i*7+7-t%7),n=i+Math.floor(t/7);
      const p=F/z, q=F/(z+7), y=ground(z), v=ground(z+7);
      for(const side of [-1,1]) {
        const a=centre(z)+side*8*p, b=centre(z+7)+side*8*q;
        if(Math.max(a,b)<-W*.35||Math.min(a,b)>W*1.35) continue;
        const wall=(lo,hi,color)=>shape(c,color,[a,y-lo*p,b,v-lo*q,b,v-hi*q,a,y-hi*p]);
        if(side===-1 || n%32<15){
          wall(1,5.7,"#302939");
          c.save();c.beginPath();c.moveTo(a,y-p);c.lineTo(b,v-q);c.lineTo(b,v-5*q);c.lineTo(a,y-5*p);c.closePath();c.clip();
          c.globalAlpha=.75;
          c.drawImage(crowd,0,0,Math.min(650,55+1600/z),112,Math.min(a,b),y-5*p,Math.abs(a-b)+1,4.2*p);c.restore();
          wall(3.05,3.28,"#292033");wall(1.4,1.62,"#241b34");
          wall(5,5.4,"#181725");wall(5.4,5.55,"#ffc171");
          if(n%3===0) {
            line(c,"#222131",.06*p,a,y-4*p,a,y-7.6*p);
            shape(c,n%2?"#ff822e":"#f5e4bd",[a,y-7.6*p,a+1.6*p,y-7.3*p,a+1.8*p,y-6.45*p,a,y-6.7*p]);
          }
        }
        wall(0,1.15,n%8<4?"#263352":"#d9d8de");wall(1.15,1.3,"#fc6c47");
        if(n%8<4) wall(.34,.5,"#fbf1da");
        line(c,"#302c40",Math.max(1,p*.064),a,y-p,a,y-3.8*p);
        for(const h of [2.1,3.6]) line(c,"#342f41",1,a,y-p*h,b,v-q*h);
        if(n%5===0) {
          const l=a-side*p*2;
          line(c,"#272336",.13*p,a,y-p,a,y-8*p);
          line(c,"#272336",.13*p,a,y-8*p,l,y-8.35*p);
          fill(c,"#fff6ca",l-.86*p,y-8.44*p,1.72*p,.24*p);
        }
      }
    }
    const remaining=dash.length-t;
    if(!preview && remaining>1 && remaining<220) {
      const k=F/remaining, x0=centre(remaining), y=ground(remaining);
      fill(c,"#131523",x0-8*k,y-7*k,16*k,k*2);
      for(const dir of [-1,1]) fill(c,"#272635",x0+dir*7*k,y-5*k,k*.28,k*5);
      c.font="italic 900 "+k*1.45+"px Arial";c.fillStyle="#ceff55";c.textAlign="center";
      c.fillText("FINISH",x0,y-5.5*k);
      for(let i=0;i<24;i++) strip(remaining,remaining+.7,i*.5-6,i*.5-5.5,i%2?"white":"black");
    }
    function drawCar(z,offset,color) {
      const width=F*2.45/z, base=ground(z);
      const mid=centre(z)+offset*F/z;
      c.drawImage(cars[color],mid-width/2,base-width*.483,width,width*.516);
      if(s.deployed && color===index) {
        for(let i=0;i<18;i++){
          const dx=(Math.random()-.5)*width*.65;
          line(c,"#ffa947",1.5,mid+dx,base,mid+dx*1.18,base+Math.random()*width*.22);
        }
      }
    }
    const cam=F*eye/(H*.47);
    if(s.gap>0) drawCar(cam+s.gap,s.rival*4.65,3);
    drawCar(cam+.012*Math.sin(t),x,index);
  }
  return {resize,draw};
}
