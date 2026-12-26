"use strict";
// One clock drives the pit jack, the driver's hands and the visor latch.
const preparation=(()=>{
  const duration=4.85;
  function pose(t){
    function ease(a,b){
      const u=Math.max(0,Math.min(1,(t-a)/(b-a)));
      return u*u*(3-2*u);
    }
    const pull=ease(1.85,2.24)-.18*ease(2.33,2.58),fastened=ease(2.26,2.58);
    return {t,lift:.114*(1-ease(.08,.63)),jack:1-2.12*ease(.65,1.48),
      pinch:ease(1.46,1.87)-ease(2.64,2.95),pull,fastened,
      tabLength:(65+63*pull)*(1-fastened)+46*fastened,
      lower:ease(2.73,3.16),seal:ease(3.04,3.57),
      dip:1-.68*ease(2.69,3.48)+.16*ease(3.48,3.66)-.48*ease(3.67,4.71),
      left:1-ease(3.41,4.18),right:1-ease(3.7,4.52)};
  }
  // Close shot looking down at the cuff. The right index goes under the
  // loose tab, the thumb presses from above, then both release together.
  function tighten(c,w,h,p){
    const {hand,sleeve,bone,path,fade,seam}=driverHands.artist(c);
    c.save();
    c.translate(w*.5,h*(.53+.96*p.lower));
    const size=Math.min(w/410,h/297);
    c.scale(size,size);c.rotate(-.15*p.lower);
    c.lineJoin=c.lineCap="round";
    const left=driverHands.grip({wheel:0,acceleration:0},-1,p.t,.12+.37*(1-p.pull));
    Object.assign(left,{x:33-20*p.pull,y:-30-10*p.pull,angle:.82+.13*p.pull,elbow:[-249,195]});
    hand(left);
    // The loose end wraps back around the wrist. Keep both fingertips
    // attached until the strap sits flush, even while the wrist rolls.
    const l=p.tabLength,angle=.32-.23*p.pull-1.9*p.fastened;
    const x=left.x-49+l*Math.cos(angle),y=left.y+37+l*Math.sin(angle);
    const dx=(1-p.pinch)*148,dy=(1-p.pinch)*85;
    const u=x+dx,v=y+dy;
    sleeve({x:u+80,y:v+14,elbow:[325,236],side:1,angle:-.6});
    for(let j=2;j>=0;j--){
      const k=j*13;
      bone([u+59+k,v+12+k],[u+28+k,v+28+k],15,11,false);
      bone([u+28+k,v+28+k],[u+11+k,v+12+k],11,10,true);
    }
    bone([u+69,v+6],[u+30,v-17],21,15,false);
    bone([u+30,v-17],[u+3,v-9-26*(1-p.pinch)],15,12,true);
    c.save();c.translate(left.x-49,left.y+37);
    c.rotate(angle);
    path(`M-3 -15 H${l} q14 15 0 30 H-3Z`,fade(0,-15,0,15,"#69798b","#2d3949","#0e192b"),"#070e19",2);
    seam(`M1 -11 H${l-4} M1 11 H${l-4}`);
    for(let j=0;j<3;j++)path("M"+(8+j*10)+" -7 h6 l-6 14 h-6Z","#c4ff3c");
    c.restore();
    c.save();c.translate(u,v);
    path("M43 -16 Q73 -21 112 26 L130 62 Q103 98 65 87 L43 55 Q14 15 43 -16Z",
      fade(80,-10,103,76,"#9aaebb","#37485e","#131c2c","#070e1a"),"#09111e",2);
    seam("M61 -6 Q51 28 87 62");
    path("M63 82 Q103 83 121 47 l5 8 Q104 89 68 89Z","#c4ff3c");
    bone([72,48],[39,22],24,18,false);
    bone([39,22],[0,5+18*(1-p.pinch)],18,14,true);
    c.restore();c.restore();
  }
  function helmet(c,w,h,p){
    if(p.t<3.16){
      c.fillStyle="rgba(4,9,20,"+(.58*(1-p.lower))+")";c.fillRect(0,0,w,h);
      tighten(c,w,h,p);
    }
    // The nearer helmet lining follows the head, independent of the wheels.
    const {path,fade}=driverHands.artist(c);
    const pad=Math.min(h,w*.52)*.12*p.dip;
    c.save();c.translate(w/2,0);
    const a=w*.5-pad*.64,b=h*.5;
    c.globalAlpha=Math.min(1,p.dip*2.8);
    path(`M${-w} -5 H${w} V${h+5} H${-w}Z M0 ${pad*.48}
      Q${-a} ${pad*.5} ${-a} ${b} Q${-a} ${h-pad} 0 ${h-pad}
      Q${a} ${h-pad} ${a} ${b} Q${a} ${pad*.5} 0 ${pad*.48}Z`,
      fade(0,0,0,h,"#05070d","#1c2432","#06080f"),"#343f53",2);
    c.globalAlpha=1;
    if(p.seal>0 && p.seal<1){
      const edge=h*(1.24*p.seal-.12);
      const d=`M${-w} ${-h} H${w} V${edge-h*.28} Q0 ${edge+h*.28} ${-w} ${edge-h*.28}Z`;
      path(d,fade(0,edge-h,0,edge,"#0e163042","#487eb024","#77dfff4d"),"#061122",h*.024);
      c.translate(0,-h*.014);
      path(d,null,"#cdffffbb",h*.003);
    }
    c.restore();
  }
  return {duration,pose,helmet};
})();
if(typeof module!=="undefined")module.exports=preparation;
