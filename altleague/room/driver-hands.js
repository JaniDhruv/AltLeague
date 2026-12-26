"use strict";
// Driver-eye coordinates. Each finger bends through three joints, away from
// the viewer (-z) and back around the far side of the grip.
const driverHands=(()=>{
  function grip(p,side,time,reach=0){
    const a=p.wheel*.64,load=Math.min(1,Math.max(0,-p.acceleration/18));
    const squeeze=.88+.026*Math.sin(time*3+side)+.09*load;
    const fingers=[78,85,78,64].map((length,i)=>{
      const paddle=i===0 && p.shiftTime>0 && side===(p.shiftSide??1);
      const curl=(1-reach)*(squeeze+(paddle?.32:0));
      const spread=(i-1.5)*(.05+.29*reach);
      const chain=[[8+[0,4,6,9][i],-51+22*i-3*curl-(paddle?5:0),1]];
      for(const [fraction,angle] of [[.45,.55],[.31,1.98],[.24,3.1]]){
        const [x,y,z]=chain.at(-1),l=length*fraction;
        chain.push([x+l*Math.cos(spread)*Math.cos(curl*angle),
          y+l*Math.sin(spread),z-l*Math.cos(spread)*Math.sin(curl*angle)]);
      }
      return chain;
    });
    const press=side>0?Number(p.deployed||0):0;
    const thumb=[[-4,14],[-30-10*press-9*reach,-3-4*load],[-39-17*press-21*reach,-34-16*press+22*reach]];
    const flex=.018*Math.sin(3*time+side)+.088*load-.095*p.wheel*side;
    return {side,x:side*(188*Math.cos(a)+reach*87),y:side*188*Math.sin(a)+reach*217,
      angle:a+side*.29*reach,elbow:[side*376,389],fingers,thumb,flex};
  }

  const artists=new WeakMap();
  function artist(c){
    if(artists.has(c))return artists.get(c);
    const ink="#070e1a",lime="#c4ff3c";
    const tile=document.createElement("canvas");
    tile.width=tile.height=6;
    const thread=tile.getContext("2d");
    for(let i=0;i<6;i++){
      thread.fillStyle="#fff9f425";thread.fillRect(i,i%3*2,1,1);
      thread.fillStyle="#040a2340";thread.fillRect(i,i%3*2+1,1,1);
    }
    const weave=c.createPattern(tile,"repeat");
    function fade(x,y,u,v,...colors){
      const g=c.createLinearGradient(x,y,u,v);
      colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
      return g;
    }
    function path(d,color,stroke,width=1){
      const p=new Path2D(d);
      if(color){
        c.fillStyle=color;c.fill(p);
        if(stroke===ink){c.fillStyle=weave;c.fill(p);}
      }
      if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke(p);}
    }
    function seam(d){
      path(d,null,ink,2.5);
      c.setLineDash([1.7,2.7]);path(d,null,"#bbd3dd",.85);c.setLineDash([]);
    }
    // A tapered, padded section aligned with a projected bone.
    function bone([x,y],[u,v],r,q,light){
      const l=Math.hypot(u-x,v-y);
      c.save();c.translate(x,y);c.rotate(Math.atan2(v-y,u-x));
      const paint=light?fade(0,-r,0,r,"#8395a1","#eeeede","#d3d6cc","#8996a1","#3f4b60"):
        fade(0,-r,0,r,"#253547","#48556a","#253143","#0c1422","#080d18");
      path(`M0 ${-r} Q${l*.6} ${-r-1} ${l} ${-q} a${q} ${q} 0 0 1 0 ${2*q} L0 ${r} a${r} ${r} 0 0 1 0 ${-2*r}`,paint,ink,1.4);
      path(`M${l*.55} ${-r*.84} q-4 ${r*.66} 1 ${r*1.46}`,null,light?"#52667888":"#0b1021aa",1.4);
      if(l>16){
        path(`M${l*.65} ${-r*.9} q-3 4 -1 8 l-1 -3Z`,"#1c30446b");
        path(`M1 ${r*.55} Q${l} ${r*.95} ${l+q*.79} ${q*.24}`,null,"#16203798",1);
      }
      c.restore();
    }
    function sleeve(h){
      const [ex,ey]=h.elbow;
      c.save();c.translate(h.x,h.y);c.rotate(h.angle);c.scale(h.side,1);c.rotate(h.flex??0);
      c.translate(25,64);
      const dx=ex-h.x,dy=ey-h.y;
      const x=(Math.cos(h.angle)*dx+Math.sin(h.angle)*dy)*h.side-25;
      const y=Math.cos(h.angle)*dy-Math.sin(h.angle)*dx-64;
      c.rotate(-Math.atan2(x,y)-(h.flex??0));
      c.scale(1,Math.hypot(x,y)/400);
      path("M-38 -22 Q-46 22 -44 50 L-55 67 L-50 77 Q-70 143 -89 400 H95 Q72 117 56 69 L48 60 Q56 50 38 -21Z",
        fade(-56,0,64,0,ink,"#142331","#445367","#1c263a",ink),ink,2);
      path("M-39 27 Q-3 51 47 23 L52 54 Q16 70 -45 45Z",fade(-47,0,47,0,"#688127",lime,"#eaffaa","#689431"));
      path("M-51 73 Q-14 92 45 67 Q4 92 -51 73 M-53 104 Q-25 89 53 97 Q0 94 -53 104",ink);
      seam("M32 80 Q61 118 75 353");
      c.restore();
    }
    function hand(h){
      sleeve(h);
      c.save();c.translate(h.x,h.y);c.rotate(h.angle);c.scale(h.side,1);
      c.lineJoin=c.lineCap="round";
      // The distal joints disappear around the handle as each finger closes.
      for(let i=3;i>=0;i--){
        const chain=h.fingers[i],r=i===3?10:12;
        const joints=chain.map(([x,y,z])=>[x*(1+z/410),y-z*.11]);
        for(let j=2;j>=0;j--){
          if(chain[j][2]<-23)continue;
          const t=chain[j+1][2]<-23?(-23-chain[j][2])/(chain[j+1][2]-chain[j][2]):1;
          const end=joints[j].map((v,k)=>v+(joints[j+1][k]-v)*t);
          bone(joints[j],end,r-j,r-j-1,j===0);
        }
      }
      c.rotate(h.flex);
      path("M17 -65 C-12 -70 -29 -49 -27 -30 Q-42 0 -23 34 L-12 70 Q23 94 65 53 L32 16 Q26 -7 28 -39 Q31 -58 17 -65Z",
        fade(-29,0,52,-25,ink,"#253345","#4f6171","#1c293d",ink),ink,2);
      path("M-20 -46 Q-6 -70 19 -63 Q12 -45 22 -32 L19 7 Q25 21 41 34 L18 45 Q5 21 2 3 L-5 -29Z",
        fade(4,-65,10,41,"#fffff9","#c9dae1","#8394a8","#4a5c70"),ink,.65);
      seam("M14 -59 Q9 -43 18 -29 L15 8 Q20 24 35 35");
      for(let i=0;i<3;i++)path("M-4 "+(-23+9*i)+" l16 -6 -1 5 -14 6Z",ink);
      for(let i=0;i<3;i++)path("M19 "+(-30+12*i)+" q6 -3 10 2",null,"#060c1c99",2);
      path("M-10 -45 Q1 -57 13 -54 Q3 -56 -10 -45 M-5 -40 Q4 -50 12 -48 Q6 -50 -5 -40","#44536999");
      path("M-5 37 Q5 34 13 39 L4 33 M4 24 Q14 34 28 35 L21 36","#0a1523");
      path("M-15 40 Q12 56 48 24 L66 55 Q38 87 -6 73Z",fade(-9,55,56,33,"#172437","#485b69",ink),ink,2);
      seam("M-10 66 Q22 77 59 49");
      path("M-12 48 Q15 61 51 32 L55 39 Q24 68 -11 54Z",lime);
      // Opposed thumb rides above the rim and reaches the deploy button.
      const [base,knuckle,tip]=h.thumb;
      bone(base,knuckle,21,17,false);
      bone(knuckle,tip,16,14,true);
      c.translate(...tip);c.rotate(Math.atan2(knuckle[1]-tip[1],knuckle[0]-tip[0]));
      path("M-9 -4 Q-6 -13 13 -10 L18 -5 L13 6 Q-9 10 -9 -4",ink);
      path("M-5 -4 L10 -7 L12 -3 L-4 1Z",lime);
      c.restore();
    }
    const brushes={hand,sleeve,bone,path,fade,seam};
    artists.set(c,brushes);
    return brushes;
  }
  return {grip,artist};
})();
if(typeof module!=="undefined")module.exports=driverHands;
