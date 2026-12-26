"use strict";
// A procedural rig exported as indexed geometry in joint-local coordinates.
// +Y up, +Z toward the lens. One unit is roughly a hand's breadth.
const engineer=(()=>{
  const {sin,cos,PI,sqrt,exp}=Math;
  const clamp=n=>Math.min(1,Math.max(0,n));
  // Times in shot seconds, including the lead-in on the embedded recording.
  // Each key is [time, jaw opening, lip rounding]. Negative rounding spreads the lips.
  const briefing={
    speaker:"Rio Vega",clip:"/* rio-briefing.mp3 */",
    lines:[
      {start:2,end:3.12,text:"Radio check.",keys:[
        [2,0,0],[2.08,.22,.45],[2.16,.64,-.37],[2.25,.19,-.42],
        [2.32,.35,-.61],[2.39,.49,.83],[2.47,.12,.32],[2.55,.23,.21],
        [2.6,.67,-.47],[2.69,.21,-.2],[2.76,0,0]
      ]},
      {start:3.15,end:4.32,text:"One clean lap.",keys:[
        [3.15,0,0],[3.22,.27,.78],[3.3,.65,.12],[3.42,.11,-.1],
        [3.51,.24,-.33],[3.57,.41,-.83],[3.68,.15,-.31],[3.77,.88,-.37],
        [3.86,.34,-.12],[3.92,0,0]
      ]},
      {start:4.36,end:6.69,text:"Give yourself room into turn one.",keys:[
        [4.36,0,0],[4.45,.33,-.44],[4.5,.1,-.14],[4.57,.41,.56],
        [4.64,.17,-.27],[4.74,.65,-.47],[4.85,.12,-.18],
        [4.93,.24,.65],[5.02,.43,1],[5.12,.29,.79],[5.21,0,0],
        [5.49,0,0],[5.58,.36,-.6],[5.65,.12,-.12],[5.7,.26,.73],
        [5.78,.13,.08],[5.88,.51,.23],[5.98,.2,.38],[6.03,.23,.83],
        [6.11,.63,.08],[6.22,.13,-.06],[6.28,0,0]
      ]}
    ]
  };
  function speech(t){
    const line=briefing.lines.find(l=>t>=l.start && t<l.end);
    const rest={caption:line?.text??"",open:0,round:0};
    if(!line)return rest;
    const i=line.keys.findIndex(key=>key[0]>t);
    if(i<=0)return rest;
    const [a,open,round]=line.keys[i-1],[b,nextOpen,nextRound]=line.keys[i];
    const f=(t-a)/(b-a),mix=f*f*(3-2*f);
    return {caption:line.text,open:open+(nextOpen-open)*mix,round:round+(nextRound-round)*mix};
  }
  function pose(seconds){
    const t=8*clamp(seconds/8);
    const ease=(a,b)=>{
      const u=clamp((t-a)/(b-a));
      return u*u*(3-2*u);
    };
    const pulse=(a,b,c,d)=>ease(a,b)-ease(c,d);
    const tap=pulse(2.06,2.91,3.43,4.2),point=pulse(4.05,4.95,5.48,6.62);
    const look=ease(.63,1.61),focus=ease(6.2,8);
    const blink=Math.max(...[.84,3.78,5.86,7.53].map(x=>exp(-(((t-x)/.062)**2))));
    return {t,...speech(t),tap,point,focus,lift:pulse(1.96,2.9,5.51,6.66),blink:blink<.001?0:blink,
      pitch:.38*(1-look)+.025*sin(t*3)+.067*pulse(3,3.18,3.3,3.68)-.05*point,
      yaw:-.19*(1-look)+.06*sin(t*1.8)+.41*point-.09*tap,
      roll:-.035+.081*tap-.052*point+.028*sin(t*1.4),
      gaze:-.066*(1-ease(.51,1.16))+.009*point,
      glance:.06*pulse(4,4.3,5.24,5.93)-.014*(1-look),
      tablet:-1.26-.94*ease(.52,2)-.05*point+.02*sin(3*t),
      breath:.026*sin(2.45*t),push:ease(0,2.9),
      brow:.059*pulse(1,1.5,1.9,2.4)+.026*tap+.04*pulse(3.42,3.55,3.76,4.1)+.031*pulse(4.8,5,5.15,5.45)};
  }

  function framing(aspect,p){
    const wide=clamp((aspect-.75)*1.2);
    const x=-wide*(.26+.053*p.push+.133*p.focus)-.028-(1-wide)*(.37*p.point+.13*p.focus);
    const scale=Math.min(.281,aspect*.45)*(.94+.16*p.push-.11*p.focus);
    // Pull back on narrow screens as the hand extends towards the pit lane.
    const sx=Math.min(scale/aspect,(.955-x)/(1.95+2.48*p.point));
    return [sx,sx*aspect,x,.25-.05*p.push+.146*clamp((aspect-.56)*2)];
  }
  // Column-major affine transforms shared by the renderer and the pose checks.
  const mul=(a,b)=>b.map((_,i)=>{
    const j=i&3,k=i-j;
    return a[j]*b[k]+a[j+4]*b[k+1]+a[j+8]*b[k+2]+a[j+12]*b[k+3];
  });
  const compose=(...parts)=>parts.reduce(mul);
  const at=(x=0,y=0,z=0)=>[1,0,0,0, 0,1,0,0, 0,0,1,0, x,y,z,1];
  const rx=a=>[1,0,0,0, 0,cos(a),sin(a),0, 0,-sin(a),cos(a),0, 0,0,0,1];
  const ry=a=>[cos(a),0,-sin(a),0, 0,1,0,0, sin(a),0,cos(a),0, 0,0,0,1];
  const rz=a=>[cos(a),sin(a),0,0, -sin(a),cos(a),0,0, 0,0,1,0, 0,0,0,1];
  const sub=(a,b)=>a.map((n,i)=>n-b[i]);
  const cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x];
  const unit=a=>{const n=Math.hypot(...a)||1;return a.map(v=>v/n);};
  // Local y follows the bone from attachment to endpoint.
  function bone(a,b){
    const axis=sub(b,a),x=unit(cross(axis,[0,0,1])),z=unit(cross(x,axis));
    return [...x,0,...axis,0,...z,0,...a,1];
  }
  function model(role="engineer"){
    const host=role==="presenter";
    const groups=[];
    let group;
    function joint(name,matrix){
      group={name,matrix,vertices:[],indices:[]};
      groups.push(group);
    }
    const rgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255);
    // Sample parametric patches with smooth finite-difference normals.
    function patch(col,material,n,m,point){
      const {vertices,indices}=group,base=vertices.length/10;
      const color=typeof col==="string"?rgb(col):col;
      for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
        const u=i/n,v=j/m,h=.0005;
        const pos=point(u,v);
        const du=sub(point(clamp(u+h),v),point(clamp(u-h),v));
        const dv=sub(point(u,clamp(v+h)),point(u,clamp(v-h)));
        const normal=unit(cross(du,dv));
        vertices.push(...pos,...normal,...(typeof color==="function"?color(...pos):color),material);
        if(i<n && j<m){
          const a=base+j*(n+1)+i,b=a+n+1;
          indices.push(a,a+1,b,b,a+1,b+1);
        }
      }
    }
    function oval(col,x,y,z,w,h,d,mat=0,angle=0,n=20){
      patch(col,mat,n,n/2,(u,v)=>{
        const a=PI*2*u,b=(v-.5)*3.1414,dx=w*sin(a)*cos(b),dy=h*sin(b);
        return [x+dx*cos(angle)-dy*sin(angle),y+dx*sin(angle)+dy*cos(angle),z+d*cos(a)*cos(b)];
      });
    }
    function box(col,x,y,z,w,h,d,mat=0){
      for(let i=0;i<3;i++)for(const side of [-1,1]){
        patch(col,mat,1,1,(u,v)=>{
          const p=[x,y,z],r=[w,h,d],j=(i+1)%3,k=(i+2)%3;
          p[i]+=side*r[i]/2;p[j]+=(u-.5)*r[j]*side;p[k]+=(v-.5)*r[k];
          return p;
        });
      }
    }
    function tube(col,path,r,mat=0,count=16,axis=[0,0,1]){
      patch(col,mat,10,count,(u,v)=>{
        const p=path(v),t=sub(path(v+.0005),path(v-.0005));
        const a=unit(cross(t,axis)),b=unit(cross(a,t));
        const width=typeof r==="function"?r(v):r;
        return p.map((k,i)=>k+width*(cos(u*2*PI)*a[i]+sin(u*2*PI)*b[i]));
      });
    }
    const line=(col,a,b,r,mat=0)=>tube(col,t=>a.map((x,i)=>x+(b[i]-x)*t),r,mat,2,
      Math.abs(b[2]-a[2])>.1?[0,1,0]:[0,0,1]);
    function loft(col,rows,mat=0,n=48){
      patch(col,mat,n,rows.length-1,(u,v)=>{
        const y=v*(rows.length-1),i=Math.min(rows.length-2,Math.floor(y));
        const [height,w,d,z]=rows[i].map((a,j)=>a+(rows[i+1][j]-a)*(y-i));
        return [w*sin(u*2*PI),height,z+d*cos(u*2*PI)];
      });
    }
    // Materials: cloth, skin, hard gloss, emissive, cornea, hair.
    const skin=host?"#d48f6d":"#b86c4f",shadow=host?"#a75b49":"#844234",
      hair=host?"#38221c":"#241820",black="#101622",navy=host?"#134751":"#202e40",
      lime=host?"#73f8ed":"#bcff38",steel="#87909e",white="#f4f7f6";
    const torso=p=>compose(at(0,p.breath,0),ry(p.yaw*.28));
    const head=p=>compose(torso(p),at(0,-.81,0),ry(p.yaw),rz(p.roll),rx(p.pitch),at(0,.81,0));
    joint("jacket",torso);
    loft(navy,[[-10,1.78,1,-.13],[-4.98,1.84,.98,-.13],[-3.34,1.99,1,-.11],[-2.18,2,.97,-.12],[-1.91,1.89,.86,-.13],
      [-1.74,1.64,.73,-.17],[-1.45,.91,.6,-.12],[-1.35,.58,.48,-.1]]);
    loft(shadow,[[-1.77,.52,.45,0],[-1.14,.49,.49,-.04],[-.54,.57,.53,-.08]],1);
    loft(black,[[-1.94,.88,.81,.016],[-1.61,.8,.78,.06],[-1.24,.7,.64,0],[-1.22,.53,.52,0]]);
    loft(lime,[[-1.42,.76,.72,.04],[-1.35,.743,.696,.03]]);
    box(black,0,-5.19,.89,.135,7.32,.115);
    box(steel,0,-5.17,.956,.025,7.27,.01,2);
    box(steel,0,-1.77,.96,.112,.27,.05,2);
    for(const sign of [-1,1]){
      tube(lime,u=>[sign*(.79+u*1.16),-1.57-.47*u,.32+.28*sin(u*PI)],.038);
      tube(black,u=>[sign*(1.43+.1*sin(u*PI)),-2.03-u*2,.59+.03*u],.037);
      for(let j=0;j<3;j++)tube("#526075",u=>[sign*(1.18-.83*u),-2.97-j*.14-.17*u,.73+.175*u],.014);
    }
    // Team flash and embroidered badge.
    for(let j=0;j<3;j++)patch(lime,0,6,2,(u,v)=>{
      const x=.52+j*.2+u*.14+.17*v;
      return [x,-2.55+.34*v,.88-.13*x*x];
    });
    for(let j=0;j<5;j++)box(j%2?lime:white,-1.05+j*.115,-2.4,.849,.064,.19,.05);
    joint("head",head);
    // Continuous face surface, with recessed sockets, cheekbones and nasal bridge.
    const gauss=(x,y,w,h)=>exp(-((x/w)**2+(y/h)**2));
    const width=y=>(host?.934:.886)*Math.max(.0001,1-((y-.06)/1.25)**2)**.406*
      (1-(host?.046:.087)*clamp(-y*1.4));
    function front(x,y){
      const a=Math.abs(x);
      return .82*sqrt(Math.max(.0001,1-(x/width(y))**2))*(1-.31*y*y)
        +.175*gauss(a,y+.65,.52,.48)+.147*gauss(a,y+.98,.38,.23)
        +.09*gauss(a-.44,y+.24,.3,.22)-.078*gauss(a-.335,y-.016,.236,.15)
        +.06*gauss(a-.33,y-.226,.28,.099)+.137*gauss(a,y+.13,.112,.307)
        +.264*gauss(a,y+.327,.152,.122)+.079*gauss(a-.134,y+.361,.087,.076);
    }
    const skinRGB=rgb(skin),beardRGB=rgb("#55312c");
    patch((x,y,z)=>{
      const a=Math.abs(x),t=clamp((-y-.68+.68*a**2)*18)*(host?.47:.85);
      const shade=1-.17*gauss(a-.34,y,.31,.15)-.09*gauss(a,y+.39,.23,.06);
      return skinRGB.map((v,i)=>(v+(beardRGB[i]-v)*t)*shade);
    },1,112,94,(u,v)=>{
      const a=(u-.5)*2*PI,y=-1.18+2.485*v,x=width(y)*sin(a);
      return [x,y,cos(a)>0?front(x,y):cos(a)*width(y)*1.04];
    });
    for(const side of [-1,1]){
      oval(shadow,.092*side,-.392,front(.092,-.392)+.003,.042,.016,.015,1,side*.29);
      oval("#341a1a",side*.09,-.39,front(.09,-.39)+.014,.026,.009,.011);
      // Freckles and ear under the headset.
      for(const [u,v] of [[.48,-.247],[.54,-.23],[.405,-.27],[.57,-.295]]){
        oval("#894533",side*u,v,front(u,v),.011,.009,.009,1,0,8);
      }
      oval(skin,side*.814,-.105,-.014,.163,.28,.138,1);
    }
    // Materials 7 and 8 separate the lip rims. Material 9 bridges them.
    for(const side of [-1,1])patch(side>0?"#854239":"#b05d51",side>0?7:8,40,6,(u,v)=>{
      const s=u*2-1,x=s*.314;
      const y=-.607+.041*s*s+side*(1-s*s)*v*(side>0?.055-.023*exp(-s*s*56):.061);
      return [x,y,front(x,y)+.014+.045*(1-s*s)*(1-v*v)];
    });
    patch("#30151b",9,40,8,(u,v)=>{
      const s=2*u-1,x=s*.314,y=-.607+.041*s*s+(v-.5)*.017;
      return [x,y,front(x,y)+.018+.047*(1-s*s)];
    });
    if(host){
      oval(hair,0,.815,-.134,.967,.598,.92,5);
      for(const s of [-1,1]){
        oval(hair,s*.835,.362,-.094,.136,.456,.472,5);
        oval(black,s*.932,-.12,.112,.068,.127,.085,2);
        tube(steel,t=>[s*(.968-.29*t),-.125-t*1.36,.092-.33*sin(PI*t)],.018);
      }
      for(let j=0;j<15;j++){
        const x=j/7-1;
        tube(j%3?hair:"#513128",t=>[x*(.8-.14*t)+.26*sin(PI*t),
          .69-.25*x*x+(.68-.12*x)*sin(t*1.93),.734-.32*x*x-.87*t*t],
          t=>.02+.147*sin(PI*t)**.55,5,24);
      }
    }else headset();
    function headset(){
      for(const side of [-1,1]){
        tube("#452527",t=>{
          const x=side*(.016+.321*t),y=-.495-.084*t*t;
          return [x,y,front(x,y)+.012];
        },u=>.019+.027*sin(PI*u),5);
      }
      // Sculpted curls and the swept forelock sit above the headset band.
      oval(hair,0,.719,-.064,.93,.702,.89,5);
      for(let j=0;j<13;j++){
        const x=(j-6)/6;
        const curl=t=>[x*.786+.25*sin(PI*t)*(1-x*x)-.11*cos(t*PI),
          .61+.62*sin(1.96*t)-.26*x*x+.092*x,.77-.54*t*t-.31*x*x+.055*sin(j*2)];
        tube(j%2?"#281b22":"#30202a",curl,t=>.024+.183*sin(PI*t)**.58,5,22);
      }
      for(const side of [-1,1]){
        oval(hair,side*.787,.372,.167,.115,.424,.273,5,side*.19);
        for(let j=0;j<3;j++)oval(hair,side*(.746-j*.05),.532+.066*j,.42+.062*j,.127,.23,.133,5,-.42);
      }
      tube("#111726",t=>[1.042*cos(PI*t),.063+1.405*sin(PI*t),-.15],.097,2,36);
      tube(steel,t=>[1.091*cos(PI*t),.06+1.466*sin(PI*t),-.129],.031,2,36);
      for(const side of [-1,1]){
        oval("#090c13",side*.898,-.046,.015,.225,.443,.359);
        oval(navy,side*1.006,-.033,.025,.206,.425,.349,2);
        oval(lime,side*1.059,-.022,.022,.184,.371,.321,2);
        oval(black,side*1.088,-.02,.025,.177,.335,.3,2);
        line(steel,[side*1.12,.49,.004],[side*1.188,.06,.213],.045,2);
        oval("#343c51",side*1.16,.028,.227,.085,.099,.067,2);
        oval(lime,side*1.075,-.192,.313,.044,.022,.029,3);
      }
      tube("#171622",t=>[-1.055+.706*t,-.181-.549*t-.09*sin(PI*t),.294+ .846*t],.03,2);
      oval(black,-.347,-.724,1.14,.151,.072,.076,0,-.27);
      oval("#8affeb",-.41,-.7,1.208,.026,.012,.013,3);
    }
    joint("brows",p=>compose(head(p),at(0,p.brow,.016)));
    for(const side of [-1,1]){
      tube(hair,t=>{
        const x=side*(.106+t*.525),y=.243+.063*sin(t*PI)-.061*t;
        return [x,y,front(x,y)+.022];
      },t=>(.045*(1-t*.92)+.022*sin(t*PI))*Math.min(1,t*14),5);
    }
    joint("eyes",head);
    for(const side of [-1,1]){
      const lid=(u,v)=>{
        const t=2*u-1,x=side*(.343+.231*t),f=Math.max(0,1-t*t);
        const y=.013+t*.018+(.11*v-.075*(1-v))*f**.74;
        return [x,y,front(x,y)+.016+.07*f*(1-(v-.5)**2)];
      };
      patch(white,4,28,10,lid);
      tube("#301b22",u=>lid(u,1),u=>.012+.012*sin(PI*u),10);
      tube("#834034",u=>lid(u,0),.009,6);
    }

    if(host){
      pressCrew();
      return groups;
    }
    function pressCrew(){
      // The microphone and fingers share a wrist transform. Reach out to
      // the driver when the question ends, then pull back for the reply.
      const wrist=p=>[-.68+.64*p.offer,-2.91+.39*p.offer+p.breath,1.94+1.65*p.offer];
      const elbow=[-2,-4.09,.72];
      joint("sleeves",torso);
      for(const s of [-1,1]){
        oval(navy,s*1.77,-2.48,-.04,.568,.69,.778);
        line(navy,[s*1.78,-2.34,0],s>0?[2.29,-5.38,.22]:elbow,.532);
      }
      oval(navy,...elbow,.545,.542,.548);
      joint("forearm",p=>bone(elbow,wrist(p)));
      loft(navy,[[0,.53,.53,0],[.34,.493,.467,0],[.81,.371,.37,0],[.93,.389,.371,0],[1,.29,.29,0]]);
      loft(lime,[[.84,.384,.38,0],[.87,.386,.38,0]]);
      joint("microphone",p=>compose(at(...wrist(p)),rz(-.23+.2*p.offer),rx(.87*p.offer)));
      line(black,[0,-.74,0],[0,1.16,0],.134,2);
      oval("#131827",0,1.36,0,.374,.442,.374);
      box(black,0,.84,0,.68,.463,.66);
      box(lime,0,.84,.334,.64,.401,.009,3);
      for(let i=0;i<3;i++)line(black,[-.21+i*.154,.71,.345],[-.103+i*.154,.97,.345],.052);
      oval(skin,-.132,-.027,-.04,.273,.388,.252,1);
      for(let j=0;j<4;j++)oval(skin,-.022,.229-j*.15,.151,.246-j*.013,.091,.106,1,-.107);
      oval(skin,.133,.174,-.075,.11,.234,.125,1,-.49);

      // Camera two sits behind the reporter, pointing at the player.
      joint("operator",p=>{
        const s=p.operatorScale??1;
        return compose(at(p.operatorX??-3.51,.15+p.breath,-2.4-1.85*s),ry(.139),rz(.019*sin(p.t*2)),
          [s,0,0,0,0,s,0,0,0,0,s,0,0,0,0,1]);
      });
      const coat="#283046",bronze="#965741";
      loft(coat,[[-13,1.55,.89,-.69],[-4,1.59,.91,-.69],[-2.39,1.69,.94,-.69],
        [-1.96,1.53,.81,-.64],[-1.46,.83,.68,-.64],[-1.2,.58,.52,-.64]]);
      line(black,[-.28,-1.24,-.63],[-.28,-1.91,-.63],.744);
      for(const s of [-1,1]){
        line(black,[s*.46,-1.73,.13],[s*.153,-3.94,.34],.067);
        line(steel,[s*.55,-1.77,.125],[s*1.41,-2.16,-.021],.033);
      }
      box(black,0,-4.37,.37,.83,1.06,.085);
      box(lime,0,-4.07,.416,.73,.181,.022);
      box(white,0,-4.43,.416,.55,.084,.022);
      for(let i=0;i<3;i++)box(white,.91+i*.122,-2.61,.125,.079,.288,.094);
      oval(bronze,-.54,-.36,-.72,.84,1.18,.93,1);
      oval(black,-.59,.47,-.82,.954,.71,.985);
      oval(black,-.6,.275,-.09,1.017,.097,.87);
      oval(black,-1.38,-.365,-.516,.225,.539,.468);
      oval(steel,-1.47,-.361,-.4,.152,.345,.431,2);
      oval(white,-1.035,-.146,.065,.117,.068,.028);
      oval(black,-1.008,-.146,.088,.056,.064,.021);
      oval(black,-1.06,.033,.082,.166,.045,.034,5,.128);
      oval(coat,-1.55,-2.86,-.36,.635,1.04,.66);
      line(coat,[-1.56,-3.2,-.17],[-.99,-1.04,.89],.427);
      oval(coat,1.37,-2.714,-.48,.514,1.02,.619);
      line(coat,[1.42,-3.42,-.36],[.65,-1.439,.819],.399);
      oval(bronze,.562,-1.33,.965,.34,.225,.46,1);
      oval(bronze,-.906,-.976,.857,.318,.367,.41,1);
      box(black,0,-.634,.475,1.82,1.31,1.5);
      box(coat,0,.133,.362,1.24,.29,.85);
      box("#ff3f52",-.394,.167,.796,.238,.095,.022,3);
      box(steel,.952,-.64,.563,.11,.82,.69,2);
      for(let j=0;j<4;j++)box(steel,.755,-.33-j*.115,1.239,.148,.036,.028);
      box(black,0,.389,.353,.86,.2,.379);
      box(white,.335,.14,.807,.407,.073,.032);
      for(const [z,r,c] of [[1.34,.63,coat],[1.45,.577,black],[1.52,.51,steel],
        [1.61,.471,black],[1.72,.425,"#143347"],[1.81,.314,"#091728"]]){
        oval(c,0,-.596,z,r,r,.115,2);
      }
      oval("#64c3df",-.116,-.48,1.923,.086,.054,.013,3);
      for(let j=0;j<4;j++)oval(bronze,-.846,-.67-j*.126,1.156,.213,.082,.096,1);
    }
    // The tablet hand stays attached to the bezel. The free hand follows
    // the headset, opens towards pit exit, then settles by the driver's side.
    const tablet=p=>compose(torso(p),at(-.58,p.tablet,1.83),rz(-.083),rx(-.27),ry(-.14));
    joint("tablet",tablet);
    box("#414d62",0,0,0,2.38,1.45,.114,2);
    box("#151e2a",0,0,.048,2.33,1.4,.064);
    patch(white,11,1,1,(u,v)=>[(u-.5)*2.19,(v-.5)*1.24,.084]);
    oval(skin,-1.197,-.268,-.038,.205,.34,.17,1,-.11);
    for(let i=0;i<4;i++){
      oval(skin,-1.085-i*.025,-.058-i*.146,.123,.247-i*.016,.077,.081,1,.17);
      oval("#db947b",-.931-i*.04,-.024-i*.146,.18,.066,.04,.024,1,.17);
    }
    const shoulder=[1.73,-2.24,-.07];
    const wrist=p=>[1.99-.5*p.tap+.86*p.point,-4.54+3.02*p.lift+.97*p.tap,1.13-.63*p.tap+.03*p.point];
    function elbow(p){
      // Bend outwards on the plane perpendicular to shoulder-to-wrist.
      const axis=sub(wrist(p),shoulder),length=Math.hypot(...axis);
      const pole=[.46+.32*p.tap,-1,-.3],dir=unit(axis);
      const proj=pole.reduce((a,x,i)=>a+x*dir[i],0);
      const bend=unit(pole.map((x,i)=>x-dir[i]*proj));
      const h=sqrt(Math.max(.01,1.45**2-length**2/4));
      return shoulder.map((x,i)=>x+axis[i]*.5+h*bend[i]);
    }
    joint("upper",p=>mul(torso(p),bone(shoulder,elbow(p))));
    jointSleeve();
    function jointSleeve(){
      oval(navy,0,.28,0,.52,.607,.565);
      loft(navy,[[.15,.49,.53,0],[.66,.5,.51,0],[.86,.474,.48,0],[1.05,.395,.402,0]]);
      loft(lime,[[.61,.51,.525,0],[.666,.51,.525,0]]);
      loft(black,[[.7,.513,.53,0],[.79,.495,.515,0]]);
    }
    joint("forearm",p=>mul(torso(p),bone(elbow(p),wrist(p))));
    function sleeve(){
      oval(navy,0,.025,0,.42,.238,.405);
      loft(navy,[[0,.414,.4,0],[.19,.455,.434,0],[.59,.388,.354,0],[.875,.302,.286,0]]);
      loft(black,[[.815,.329,.309,0],[.97,.277,.265,0]]);
      loft(lime,[[.86,.325,.301,0],[.891,.319,.3,0]]);
      oval(skin,0,1.002,0,.227,.155,.204,1);
    }
    sleeve();
    joint("hand",p=>compose(torso(p),at(...wrist(p)),rz(-2.8+2.47*p.lift+.77*p.tap-1.03*p.point),ry(-.38-.42*p.tap+.92*p.point)));
    oval(skin,0,.285,0,.27,.357,.141,1,-.095);
    oval(skin,-.241,.304,-.015,.102,.269,.102,1,.56);
    for(let i=0;i<4;i++){
      const x=-.184+.125*i,y=.648-[.015,0,.038,.099][i];
      oval(skin,x,y,0,.071,[.3,.317,.28,.222][i],.081,1,-x*.53);
      oval("#d58d7b",x*1.12,y+[.216,.232,.192,.136][i],.057,.047,.061,.02,1);
    }
    const left=[-1.731,-2.24,-.07],hinge=[-2.05,-3.43,.31];
    joint("otherArm",p=>mul(torso(p),bone(left,hinge)));
    jointSleeve();
    joint("otherForearm",p=>mul(torso(p),bone(hinge,[-1.77,p.tablet-.16,1.642])));
    sleeve();
    return groups;
  }
  return {pose,model,framing,briefing,math:{compose,at,rx,ry,rz,bone}};
})();
if(typeof module!=="undefined")module.exports=engineer;
