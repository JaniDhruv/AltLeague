"use strict";
// One classification feeds both the timing board and every frame of the film.
const ceremony=(()=>{
  const duration=5.8;
  const {sin,cos,PI}=Math;
  function snapshot(classification,grid,tyre){
    const rows=Object.freeze(classification.map(row=>Object.freeze({...row})));
    const position=rows.findIndex(row=>row.player)+1;
    const kind=position===1?"victory":position<=3?"podium":"garage";
    const steps=position<=3?[rows[1],rows[0],rows[2]]:[];
    return Object.freeze({rows,grid,tyre,position,kind,steps:Object.freeze(steps)});
  }
  function pose(result,elapsed,still=false){
    const t=still?3.2:Math.max(0,Math.min(duration,elapsed));
    const ease=(a,b)=>{
      const u=Math.max(0,Math.min(1,(t-a)/(b-a)));
      return u*u*(3-2*u);
    };
    const cheer=result.kind!=="garage",win=result.kind==="victory";
    const raise=ease(.84,2.29),settle=ease(2.29,2.62);
    const trophy=win?{y:1.19-.08*ease(.4,.84)+.94*raise-.022*settle+.008*sin(4*t),
      z:.42+.12*sin(PI*raise)-.295*raise,base:.132}:null;
    const nod=ease(.5,1.4)-ease(2.7,3.4)+.52*(ease(3.6,3.97)-ease(4.05,4.44));
    return {result,t,trophy,cheer,nod,push:ease(0,duration),floorDepth:44,
      confetti:!still && cheer && t>1.65?(win?122:49):0};
  }
  // Two fixed-length links. Project an outward elbow guide onto the plane
  // normal to the shoulder-to-hand axis so both gloves follow the cup.
  function arm(side,target){
    const shoulder=[side*.209,1.39,0],hand=[side*(target.x??.205),target.y,target.z];
    const delta=hand.map((x,i)=>x-shoulder[i]);
    const d=Math.hypot(...delta),axis=delta.map(x=>x/d);
    const along=(.35**2-.34**2+d*d)/(2*d);
    const guide=[side*.76,-.83,-.23];
    const dot=axis.reduce((sum,x,i)=>sum+x*guide[i],0);
    const bend=guide.map((x,i)=>x-dot*axis[i]);
    const k=Math.sqrt(Math.max(0,.35**2-along**2))/Math.hypot(...bend);
    const elbow=shoulder.map((x,i)=>x+along*axis[i]+k*bend[i]);
    return {hand,shoulder,elbow};
  }
  function camera(p,aspect){
    const slide=sin(p.push*PI);
    if(!p.cheer)return {x:-.7+.24*p.push,y:1.06,d:Math.max(3.85-p.push*.48,3.45/aspect),
      yaw:.39-.31*p.push,angle:.044};
    return {x:0,y:1.48+.034*p.push,d:Math.max(7.13-.54*p.push,6.78/aspect+.85),
      yaw:(.19-.32*p.push)*Math.min(1,aspect),angle:.044-.096*slide};
  }
  function tablet(p){
    const x=-.7,y=1.22+.035*p.nod,z=1.78;
    return {x,y,z,grips:[[x-.245,y,z],[x+.245,y,z]]};
  }
  // Transform each world-space grip back through torso lean and body yaw.
  function reach([x,y,z],origin,yaw,lean){
    const dx=x-origin,dz=z-1.46,depth=sin(yaw)*dx+cos(yaw)*dz;
    return {x:cos(yaw)*dx-sin(yaw)*dz,
      y:.94+cos(lean)*(y-.94)+sin(lean)*depth,z:cos(lean)*depth-sin(lean)*(y-.94)};
  }
  function stage({box,ball,scale,upload,block}){
    const {compose,at,rx,ry,rz,bone}=engineer.math;
    const night="#0c1425",slate="#283b55",white="#ecf4ff",lime="#bdff35";
    const gold="#ffbe3e",steel="#87acca",blue="#5be3ff";
    const cuboid=(m,c,x,y,z,w,h,d,kind=0)=>box(compose(m,at(x,y,z),scale(w,h,d)),c,kind);
    const egg=(m,c,x,y,z,w,h,d,kind=0)=>ball(compose(m,at(x,y,z),scale(w,h,d)),c,kind);
    // Revolve a radius / height profile. Keep a separate normal for each
    // shoulder of the metalwork so the specular highlights follow its facets.
    function lathe(profile){
      const data=[],segments=24;
      for(let j=1;j<profile.length;j++){
        const [r0,y0]=profile[j-1],[r1,y1]=profile[j],dh=y1-y0;
        for(let i=0;i<segments;i++){
          for(const [a,r,y] of [[i,r0,y0],[i+1,r0,y0],[i,r1,y1],[i+1,r0,y0],[i+1,r1,y1],[i,r1,y1]]){
            const t=2*PI*a/segments;
            data.push(sin(t)*r,y,cos(t)*r,sin(t)*dh,r0-r1,cos(t)*dh,1,1,1);
          }
        }
      }
      return upload(data);
    }
    const bowl=lathe([[.011,-.09],[.115,-.089],[.122,-.074],[.046,-.048],[.032,-.018],
      [.05,.022],[.104,.058],[.147,.128],[.163,.218],[.175,.232],[.171,.25],
      [.15,.25],[.13,.139],[.098,.076],[0,.032]]);
    const plinth=lathe([[.13,0],[.13,.044],[.115,.048],[0,.048]]);
    const jacket=lathe([[.16,.84],[.204,.94],[.176,1.065],[.236,1.345],[.227,1.42],[.112,1.495],[.108,1.54]]);
    const limb=lathe([[.78,0],[1,.16],[.94,.48],[.73,.95],[.68,1]]);
    function link(m,c,a,b,width,kind=0){
      limb(compose(m,bone(a,b),scale(width,1,width)),c,kind);
    }
    function cup(root,trophy){
      const m=compose(root,at(0,trophy.y,trophy.z));
      bowl(m,gold,4);plinth(compose(m,at(0,-trophy.base)),night);
      egg(m,gold,0,-.109,.129,.07,.018,.004,4);
      for(const side of [-1,1]){
        const arc=[[.152,.18],[.215,.21],[.254,.16],[.25,.05],[.205,0],[.105,.071]];
        for(let i=1;i<arc.length;i++){
          const point=([x,y])=>[side*x,y,0];
          link(m,gold,point(arc[i-1]),point(arc[i]),.019,4);
          egg(m,gold,...point(arc[i]),.017,.017,.017,4);
        }
      }
    }
    function helmet(m,color,crew){
      egg(m,night,0,0,0,.164,.179,.175);
      egg(m,color,0,.043,0,.17,.157,.18);
      egg(m,white,0,.087,0,.165,.118,.096);
      egg(m,night,0,.012,.034,.174,.095,.173);
      egg(m,"#32819e",0,.016,.048,.166,.073,.166,4);
      egg(m,blue,0,.043,.069,.145,.007,.142,3);
      egg(m,color,0,-.083,.067,.156,.069,.153);
      cuboid(m,night,0,-.081,.219,.09,.021,.008);
      for(const side of [-1,1]){
        egg(m,slate,side*.163,.004,0,.02,.044,.04);
        if(crew){
          egg(m,night,side*.172,.009,0,.046,.09,.081);
          egg(m,lime,side*.201,.009,0,.019,.065,.06);
        }
      }
      if(crew)link(m,night,[-.19,-.04,.01],[-.089,-.089,.222],.011);
    }
    function glove(m,tip,color){
      egg(m,night,0,1,0,.07,.18,.064);
      egg(m,color,0,.98,.037,.072,.112,.037);
      for(let j=0;j<4;j++)egg(m,tip,(j-1.5)*.031,1.115,0,.019,.088,.051);
      egg(m,night,-.056,1.025,.027,.033,.104,.04);
    }
    function person(root,color,{yaw=0,pitch=0,lean=0,crew=false,hands,trophy}){
      // Feet stay planted as the driver bows from the hips or turns to the stand.
      const torso=compose(root,at(0,.94),rx(lean),at(0,-.94));
      jacket(compose(torso,scale(1,1,.65)),crew?night:color);
      egg(torso,crew?lime:night,0,1.396,0,.268,.087,.158);
      egg(torso,slate,0,1.511,0,.122,.062,.113);
      egg(torso,night,0,1.02,0,.19,.048,.128);
      cuboid(torso,steel,0,1.019,.129,.085,.045,.019);
      cuboid(torso,night,0,1.218,.148,.013,.29,.012);
      for(let i=0;i<3;i++){
        cuboid(compose(torso,at(-.112+i*.031,1.388,.153),rz(-.39)),white,0,0,0,.018,.064,.009);
      }
      cuboid(torso,white,.104,1.38,.15,.098,.028,.008);
      helmet(compose(torso,at(0,1.677,0),ry(yaw),rx(pitch)),color,crew);
      for(const side of [-1,1]){
        const hip=[side*.101,.91,0],knee=[side*.149,.522,.04],ankle=[side*.165,.101,side*.055];
        link(root,crew?slate:color,hip,knee,.119);
        egg(root,night,...knee,.094,.093,.103);
        link(root,crew?night:color,knee,ankle,.094);
        egg(root,night,ankle[0],.078,ankle[2]+.055,.094,.08,.159);
        egg(root,color,ankle[0],.092,ankle[2]+.129,.09,.04,.093);
        egg(root,night,ankle[0],.009,ankle[2],.14,.01,.205);
        const {shoulder,elbow,hand}=arm(side,trophy??hands(side));
        egg(torso,color,...shoulder,.101,.1,.102);
        link(torso,crew?slate:color,shoulder,elbow,.096);
        egg(torso,night,...elbow,.078,.077,.079);
        link(torso,crew?night:color,elbow,hand,.083);
        const forearm=compose(torso,bone(elbow,hand));
        egg(forearm,white,0,.70,0,.071,.056,.07);
        glove(compose(forearm,scale(side,1,1)),crew?night:white,color);
      }
      if(trophy)cup(torso,trophy);
    }
    function garage(p){
      const {t,nod}=p;
      const color=p.result.rows[p.result.position-1].color;
      const {x,y,z,grips}=tablet(p);
      const display=compose(at(x,y,z),rx(1.01-.12*nod));
      cuboid(display,night,0,0,0,.49,.291,.023);
      cuboid(display,slate,0,0,-.015,.451,.256,.009);
      for(let i=0;i<3;i++)cuboid(compose(display,at(-.048+i*.048,0,.013),rz(-.39)),
        lime,0,0,0,.028,.093,.004,3);
      for(let i=0;i<10;i++){
        const height=.094+.05*cos(i*2.5);
        cuboid(display,i===5?lime:blue,-.188+i*.042,-.077+height/2,-.022,.026,height,.004,3);
      }
      // The driver follows the mechanic's finger across the timing display.
      const lean=.063+.126*nod;
      person(compose(at(-1.23,0,1.46),ry(.84)),color,{
        lean,pitch:.43*nod,yaw:.41*(1-nod),
        hands:side=>side>0?reach(grips[0],-1.23,.84,lean):{x:.29,y:.743,z:.054}});
      person(compose(at(-.184,0,1.46),ry(-.84)),lime,{
        crew:true,pitch:.38*nod,yaw:-.45*(1-nod),
        hands:side=>side>0?reach(grips[1],-.184,-.84,0):{x:.021+.16*nod,y:1.24+.08*nod,z:.43+.04*sin(3*t)}});
    }
    function podium(p,eye){
      const {t,result}=p;
      block(night,...eye,48,48,48,1);
      block(night,0,-.06,0,32,.12,p.floorDepth,2);
      // Open-air rostrum, backlit rails and two banks of floodlights.
      const accent=p.trophy?gold:blue;
      for(const side of [-1,1]){
        for(let j=0;j<3;j++){
          const x=side*(2.49+.42*j);
          block(slate,x,1.42,-1.49,.18,2.84,.22);
          block(j===0?accent:blue,x,1.44,-1.367,.041,2.8,.017,3);
        }
        block(night,side*2.84,3.09,-1.45,1.39,.52,.16);
        for(let i=0;i<6;i++)for(let j=0;j<2;j++)
          block(white,side*(2.32+i*.206),2.98+j*.225,-1.354,.157,.157,.035,3);
        for(let j=0;j<2;j++){
          const beam=compose(at(side*(1.76+j*.35),.12,-1.29),rz(-side*(.18+.29*j+.11*sin(1.6*t+j))));
          cuboid(beam,j?blue:accent,0,1.59,0,.039,3.18,.04,3);
        }
      }
      block(night,0,.42,-1.56,6.1,.84,.13);
      for(const y of [.17,.77])block(accent,0,y,-1.475,5.74,.023,.025,3);
      block(slate,0,.064,0,5.58,.128,1.74);
      block(blue,0,.076,.874,5.45,.018,.008,3);
      result.steps.forEach((driver,i)=>{
        const x=(i-1)*1.22,h=[.56,.79,.42][i],rank=[2,1,3][i],c=driver.color;
        block(night,x,h/2,0,1.21,h,1.17);
        block(c,x,h-.031,0,1.21,.052,1.18,3);
        block(slate,x,h/2,.59,1.14,h-.127,.02);
        const mark=compose(at(x,h*.5+.047,.604),scale(.13,Math.min(.13,h*.21),.011));
        if(rank===1)cuboid(mark,gold,0,0,0,.42,1.94,1,3);
        else{
          for(const y of [-.86,0,.86])cuboid(mark,white,0,y,0,1.26,.257,1,3);
          for(const y of [-.43,.43])cuboid(mark,white,rank===2 && y<0?-.49:.49,y,0,.28,.83,1,3);
        }
        const beat=.5+.5*cos(t*10+i),wave=.5+.5*sin(t*5+i);
        const bow=i===1 && p.trophy ? .09*Math.max(0,1.91-p.trophy.y) : 0;
        const salute=driver.player || rank===1;
        const hands=side=>{
          if(!salute)return {x:.059+beat*.184,y:1.31+.049*beat,z:.41};
          if(side===1 || rank===1)return {x:.339+.153*wave,y:1.84+.131*wave,z:.167};
          return {x:.326,y:1.01,z:.204};
        };
        person(compose(at(x,h,0),ry(-x*.32+.065*sin(t*2+i))),c,{
          hands,trophy:i===1?p.trophy:null,lean:bow+.034*sin(4*t+i),
          pitch:.084*cos(3*t+i)-.115,yaw:.28*sin(2*t+i)});
      });
      // Pit crew stand below and to either side of the drivers.
      for(const side of [-1,1]){
        const bounce=Math.max(0,sin(6*t+side));
        person(compose(at(side*2.25,.066+.052*bounce,.56),ry(-side*1.91)),lime,{
          crew:true,pitch:-.28,hands:armSide=>({x:.37,y:1.68+.25*sin(6*t+side+armSide),z:.284})});
      }
      for(let i=0;i<p.confetti;i++){
        const age=t-1.65-(i%19)*(p.trophy?.124:.069);
        if(age<0)continue;
        const y=3.42+.74*sin(12*i)+1.16*age-1.19*age*age;
        if(y<0)continue;
        const x=3.26*sin(i*34)+.21*sin(i+age*5);
        box(compose(at(x,y,1.06+.84*cos(i*15)),rx(i+age*6),rz(i+age*4),scale(.026,.074,.006)),
          [accent,lime,white,"#ff758f"][i%4],3);
      }
    }
    return (shot,eye)=>shot.cheer?podium(shot,eye):garage(shot);
  }
  return {duration,snapshot,pose,camera,arm,tablet,stage};
})();
if(typeof module!=="undefined")module.exports=ceremony;
