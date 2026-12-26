"use strict";
// Driver-eye coordinates. Each finger bends through three joints, away from
// the viewer (-z) and back around the far side of the grip.
const driverHands=(()=>{
  function grip(p,side,time,reach=0){
    const a=p.wheel*.64,load=Math.min(1,Math.max(0,-p.acceleration/18));
    const squeeze=.88+.026*Math.sin(time*3+side)+.09*load;
    const fingers=[78,85,78,64].map((length,i)=>{
      const paddle=i===0 && p.shiftTime>0 && side===(p.shiftSide??1);
      // Follow the outer edge down in depth first, then fold in behind
      // the handle. Only the knuckles and thumb face the driver.
      const curl=(1-reach)*(.94+.08*squeeze+(paddle?.045:0));
      const spread=(i-1.5)*(.05+.29*reach);
      const chain=[[[26,31,33,30][i],-48+21*i-3*curl-(paddle?4:0),1]];
      for(const [fraction,angle] of [[.45,1.57],[.31,2.71],[.24,3.24]]){
        const [x,y,z]=chain.at(-1),l=length*fraction;
        chain.push([x+l*Math.cos(spread)*Math.cos(curl*angle),
          y+l*Math.sin(spread),z-l*Math.cos(spread)*Math.sin(curl*angle)]);
      }
      return chain;
    });
    const press=side>0?Number(p.deployed||0):0;
    const thumb=[[0,13],[-24-10*press-9*reach,-10-4*load],[-37-17*press-21*reach,-37-15*press+22*reach]];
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
        const chain=h.fingers[i],r=i===3?10:11.5;
        const joints=chain.map(([x,y,z])=>[x*(1+z/410),y-z*.11]);
        for(let j=2;j>=0;j--){
          if(chain[j][2]<-23)continue;
          const t=chain[j+1][2]<-23?(-23-chain[j][2])/(chain[j+1][2]-chain[j][2]):1;
          const end=joints[j].map((v,k)=>v+(joints[j+1][k]-v)*t);
          bone(joints[j],end,r-j,r-j-1,false);
        }
      }
      c.rotate(h.flex);
      path("M23 -63 C-9 -68 -18 -53 -19 -37 C-23 -21 -37 -11 -23 26 L-9 63 Q20 92 61 50 L44 21 C36 6 43 -27 36 -49 Q35 -60 23 -63Z",
        fade(-25,0,47,-19,ink,"#26384b","#455469","#222f44",ink),ink,1.7);
      // Padded metacarpals cross the back of the glove towards the rim.
      path("M-14 -48 Q0 -68 25 -61 Q17 -46 25 -23 L30 10 Q36 28 46 30 L17 45 Q-4 14 -4 -16Z",
        fade(8,-65,16,37,"#eef6f5","#8fa6b7","#455973","#142337"),ink,1);
      seam("M20 -58 Q16 -45 23 -21 L27 11 Q29 22 41 32");
      for(let i=0;i<4;i++){
        const [x,y]=h.fingers[i][0];
        c.save();c.rotate(-h.flex);c.translate(x,y);c.rotate(-.18+i*.085);
        path("M-13 -6 Q-4 -13 6 -9 Q12 -5 9 5 Q4 10 -9 6 L-14 2Z",
          fade(-6,-9,6,8,"#60748b","#394d64","#142237",ink),ink,.75);
        path("M-9 -5 Q-2 -9 5 -6",null,"#b5d4e194",1.2);
        c.restore();
      }
      path("M-8 -36 Q6 -44 13 -49 L17 -15 L24 15 L8 25 L-6 -1Z","#101e31");
      for(let i=0;i<3;i++)path("M-1 "+(-21+9*i)+" l14 -8 2 5 -14 8Z",i===0?lime:"#dae7ed");
      path("M-8 30 Q10 38 26 25 Q13 39 -8 30 M1 37 Q15 42 33 27 Q16 46 1 37",ink);
      path("M-15 40 Q12 56 48 24 L66 55 Q38 87 -6 73Z",fade(-9,55,56,33,"#172437","#485b69",ink),ink,2);
      seam("M-10 66 Q22 77 59 49");
      path("M-12 48 Q15 61 51 32 L55 39 Q24 68 -11 54Z",lime);
      // Opposed thumb rides above the rim and reaches the deploy button.
      const [base,knuckle,tip]=h.thumb;
      const [kx,ky]=knuckle,[tx,ty]=tip;
      path(`M${base[0]+10} ${base[1]+8} Q-6 30 ${kx-12} ${ky+8}
        Q${tx-14} ${ty+15} ${tx-12} ${ty-4} Q${tx-5} ${ty-19} ${tx+10} ${ty-9}
        C${kx+5} ${ky-26} ${kx+11} ${ky-11} -5 -11 Q8 -5 10 21Z`,
        fade(kx-16,ky+10,kx+13,ky-11,ink,"#344459","#697b90","#1c2c40"),ink,1.6);
      path(`M${kx-10} ${ky+3} q10 -3 17 -13 M${kx-8} ${ky+6} q10 -3 16 -12`,null,"#09152b99",1.35);
      c.translate(...tip);c.rotate(Math.atan2(knuckle[1]-tip[1],knuckle[0]-tip[0]));
      path("M-10 -4 Q-6 -13 13 -10 L19 -6 L14 8 Q-10 12 -10 -4",ink);
      path("M-5 -4 L10 -7 L12 -3 L-4 1Z",lime);
      seam("M-6 6 Q8 10 15 5");
      c.restore();
    }
    const brushes={hand,sleeve,bone,path,fade,seam};
    artists.set(c,brushes);
    return brushes;
  }
  return {grip,artist};
})();
if(typeof module!=="undefined")module.exports=driverHands;
