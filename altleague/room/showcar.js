// Original concept geometry. X runs nose to tail, Y is height, Z spans the axles.
// Each strip connects successive cross sections into a shaded triangle mesh.
function showModel(paint,trim,flash,chassis,sidewall="#ffce39") {
  const carbon="#171a23", black="#080910", steel="#9eabb9", rubber="#17181b";
  const mesh=[],vertices=new Set(),materials=new Map();
  // A tiny local decal texture follows the geometry through every camera angle.
  const label=document.createElement("canvas");
  label.width=512;label.height=96;
  const ink=label.getContext("2d");
  ink.font="italic 1000 80px Arial";
  ink.textAlign="center";
  ink.fillText(chassis.toUpperCase(),256,78,460);
  const decal=ink.getImageData(0,0,512,96).data;
  const darkInk=garageMaterial("#10131b"), paleInk=garageMaterial("#f2f6ff");
  let lettering=false,axle=null;
  function face(a,b,c,color,smooth=false) {
    const [x,y,z]=b.map((v,i)=>v-a[i]), [p,q,r]=c.map((v,i)=>v-a[i]);
    const nx=y*r-z*q, ny=z*p-x*r, nz=x*q-y*p;
    const length=Math.hypot(nx,ny,nz);
    if(length<1e-10) return;
    function vertex(point) {
      const v=smooth?point:point.slice();
      vertices.add(v);
      v.nx=(v.nx||0)+nx/length;
      v.ny=(v.ny||0)+ny/length;
      v.nz=(v.nz||0)+nz/length;
      return v;
    }
    if(!materials.has(color)) materials.set(color,garageMaterial(color,color===rubber));
    mesh.push({a:vertex(a),b:vertex(b),c:vertex(c),material:materials.get(color),lettering,color,axle});
  }
  function shell(rows,color,cap=true,smooth=true) {
    rows.forEach((row,j)=>{
      const prev=rows[j-1];
      row.forEach((v,i)=>{
        const k=(i+1)%row.length;
        if(prev) {
          face(prev[i],prev[k],v,color,smooth);
          face(v,prev[k],row[k],color,smooth);
        }
        if(cap && (!j || j===rows.length-1)) face(row[0],v,row[k],color);
      });
    });
  }
  const ring=(n,f)=>Array.from({length:n},(_,i)=>f(Math.cos(i*2*Math.PI/n),Math.sin(i*2*Math.PI/n)));
  const curve=v=>Math.sign(v)*Math.abs(v)**.68;
  function body(color,sections) {
    shell(sections.map(([x,low,high,w,z=0])=>ring(36,(u,v)=>
      [x,(high+low+(high-low)*curve(u))/2,z+w*curve(v)])),color);
  }
  function box(color,x,y,z,l,h,w,slope=0) {
    shell([-1,1].map(i=>[-1,1].flatMap(j=>[j,-j].map(k=>
      [x+i*l/2,y+j*h/2+i*slope/2,z+k*w/2]))),color,true,false);
  }
  function rod(color,a,b,r=.018) {
    // Suspension and halo supports predominantly run across Z or along X.
    const lateral=Math.abs(a[2]-b[2])>Math.abs(a[0]-b[0]);
    shell([a,b].map(([x,y,z])=>ring(8,(u,v)=>lateral?[x+r*u,y+r*v,z]:[x,y+r*v,z+r*u])),color);
  }
  // Monocoque, airbox, seat and dorsal fin.
  body(carbon,[[-1.43,.045,.1,.38],[-.8,.04,.14,.83],[1.45,.045,.15,.78],[2.38,.16,.24,.47]]);
  body(paint,[[-2.84,.11,.145,.05],[-2.78,.117,.214,.094],[-2.56,.17,.3,.13],[-1.5,.32,.57,.18],
    [-.85,.22,.64,.29],[-.59,.14,.64,.36],[.4,.12,.56,.39],[1.6,.12,.38,.27],[2.14,.14,.34,.16]]);
  body(trim,[[-2.73,.224,.239,.035],[-2.56,.283,.31,.049],[-1.52,.555,.577,.075],[-.84,.63,.646,.11]]);
  lettering=true;
  body(paint,[[.28,.46,.86,.23],[.38,.41,1.04,.17],[.56,.33,1.02,.19],
    [.81,.27,.937,.216],[1.2,.23,.73,.18],[2,.24,.48,.115]]);
  lettering=false;
  body(trim,[[.53,.95,1.02,.03],[1.12,.72,.93,.022],[1.77,.5,.59,.02]]);
  box(black,.43,1.038,0,.056,.076,.08);
  box(flash,.43,1.084,0,.077,.034,.4);
  body(black,[[.27,.8,.95,.106],[.38,.81,.97,.12]]);
  body(black,[[-.65,.56,.65,.14],[-.41,.53,.67,.278],[.27,.52,.665,.26]]);
  body(flash,[[-.28,.68,.797,.08],[-.18,.61,.86,.145],[-.04,.63,.84,.137],[.02,.71,.78,.073]]);
  body(black,[[-.29,.73,.793,.08],[-.2,.73,.798,.15],[-.115,.74,.8,.13]]);
  rod(carbon,[-.62,.6,0],[-.51,.86,0],.023);
  // Spanwise airfoil sections curve upwards into the endplates.
  function wing(color,span,chord,section) {
    const profile=[[-.5,0],[-.39,-.062],[.12,-.02],[.5,.16],[.15,.088],[-.19,.08],[-.42,.065]];
    shell(Array.from({length:25},(_,i)=>{
      const t=i/12-1,[x,y,rise]=section(Math.abs(t));
      return profile.map(([u,v])=>[x+u*chord,y+chord*(v+rise*u),t*span]);
    }),color);
  }
  function plate(color,s,z,outline) {
    shell([z-.009,z+.009].map(depth=>outline.map(([x,y])=>[x,y,s*depth])),color,true,false);
  }
  for(let i=0;i<4;i++) {
    wing([carbon,carbon,paint,carbon][i],.97,.157,t=>[
      -2.79+i*.113+.121*t*t,.081+i*.048+(.031+i*.013)*Math.sin(t*Math.PI*1.12),.11+i*.054]);
  }
  box(black,2.18,.33,0,.56,.35,.28);
  box("#ff2026",2.47,.305,0,.035,.118,.073);
  wing(carbon,.575,.37,t=>[2.365,.781+.11*t**4,.25]);
  wing(paint,.575,.175,t=>[2.494,.952+.028*t**4,.32]);
  wing(carbon,.547,.19,t=>[2.44,.47+.05*t*t,.15]);
  box(black,2.365,.988,0,.255,.03,.052,.012);
  for(const s of [-1,1]) {
    plate(paint,s,.967,[[-2.76,.061],[-2.724,.201],[-2.62,.278],[-2.409,.3],[-2.306,.266],[-2.295,.082]]);
    plate(carbon,s,.98,[[-2.773,.053],[-2.71,.139],[-2.337,.185],[-2.277,.12],[-2.266,.051]]);
    plate(trim,s,.576,[[2.18,.778],[2.219,.903],[2.33,1.002],[2.576,1.03],[2.58,.852],[2.454,.762],[2.394,.652],[2.253,.651]]);
    plate(paint,s,.587,[[2.221,.905],[2.33,1.006],[2.577,1.031],[2.577,.942]]);
    box(carbon,2.29,.62,.086*s,.074,.5,.04);
    box(flash,2.57,.868,.59*s,.018,.103,.012);
    for(const x of [-2.595,-2.45]) rod(black,[x,.078,s*.68],[x+.049,.291,s*.68],.008);
    for(const z of [.265,.404]) box(carbon,2.11,.122,s*z,.62,.15,.018,.099);
    // Sculpted undercut and intake, layered contrasting flank.
    body(paint,[[-.55,.36,.554,s*.182,.49*s],[-.37,.18,.607,s*.25,.515*s],
      [.25,.153,.547,.285*s,.498*s],[.83,.132,.374,.266*s,.465*s],[1.54,.125,.211,.129*s,.3*s]]);
    body(black,[[-.568,.404,.527,.157,.507*s],[-.475,.389,.553,.185,.507*s]]);
    body(trim,[[-.41,.22,.297,.045,.705*s],[.24,.134,.347,.09,.719*s],
      [.84,.12,.291,.081,.663*s],[1.43,.13,.22,.091,.409*s]]);
    rod(flash,[-.35,.295,.755*s],[.25,.348,.776*s],.009);
    plate(carbon,s,.788,[[-.911,.085],[-.814,.208],[-.646,.252],[-.59,.113],[.886,.113],[1.03,.074]]);
    for(let i=0;i<4;i++) {
      const z=(.345+.108*i)*s;
      rod(carbon,[-1.116,.079,z],[-.78,.18,z+.071*s],.021);
    }
    // Diagonal slashes wrap around the upper edge of the sidepod.
    for(const x of [-.18,-.065,.05]) {
      const line=t=>[x+t,.58-(x+t)*.096,(.49+1.15*t)*s];
      const band=t=>[x+t+.06,.574-(x+t)*.096,(.49+1.15*t)*s];
      face(line(0),band(0),line(.19),trim);
      face(band(0),band(.19),line(.19),trim);
    }
    rod(carbon,[-.54,.636,.212*s],[-.44,.713,.56*s]);
    body(paint,[[-.52,.72,.745,.069,s*.56],[-.481,.69,.768,.096,s*.56],[-.401,.702,.765,.093,s*.56]]);
    box(steel,-.4,.73,.56*s,.01,.045,.161);
    rod(carbon,[-.51,.86,0],[-.36,.865,.255*s],.028);
    rod(carbon,[-.36,.865,.255*s],[.14,.8,.292*s],.027);
    rod(carbon,[.14,.8,.292*s],[.28,.576,.299*s],.034);
    for (const x of [-1.87,1.85]) {
      const w=x<0?.31:.39, edge=.998, inner=edge-w;
      for(const dx of [-.35,.48]) for(const y of [.22,.48])
        rod(black,[x+dx,y,.133*s],[x,y*.8+.07,.815*s],.025);
      rod(steel,[x+.08,.5,.155*s],[x-.085,.238,.759*s],.014);
      const tyre=(color,...rows)=>shell(rows.map(([z,r])=>ring(52,(u,v)=>
        [x+r*u,.36+r*v,z*s])),color,false);
      axle=x;
      tyre(rubber,[inner,.242],[inner,.317],[inner+.012,.344],[inner+.04,.359],
        [edge-.051,.36],[edge-.023,.354],[edge-.005,.336],[edge,.315],[edge,.237]);
      tyre(sidewall,[edge+.001,.27],[edge+.001,.278]);
      tyre(black,[inner,.002],[inner,.242],[edge,.246],[edge-.01,.221],[edge-.016,.002]);
      tyre(steel,[edge+.001,.222],[edge+.001,.23]);
      tyre(trim,[edge,.054],[edge,.082]);
      // Sidewall paint and radial vents in the wheel covers.
      const mark=(r,t)=>[x+r*Math.cos(t),.36+r*Math.sin(t),(edge+.003)*s];
      for(const angle of [1.57,4.71]) for(let j=-4;j<=4;j++) {
        const t=angle+.093*j;
        const a=mark(.294,t),b=mark(.294,t+.064),c=mark(.325,t+.044),d=mark(.325,t+.108);
        face(a,b,c,sidewall);face(b,c,d,sidewall);
      }
      for(let i=0;i<12;i++) {
        const point=(r,t)=>[x+r*Math.cos(i*Math.PI/6+t),.36+r*Math.sin(i*Math.PI/6+t),(edge+.002)*s];
        face(point(.055,0),point(.201,.13),point(.201,.26),"#444a56");
      }
      tyre(steel,[edge+.004,.018],[edge+.004,.045]);
      tyre(black,[edge+.005,.001],[edge+.005,.024]);
      axle=null;
    }
  }
  for(const v of vertices) {
    const length=Math.hypot(v.nx,v.ny,v.nz)||1;
    v.nx/=length;v.ny/=length;v.nz/=length;
  }
  const luma=[1,3,5].reduce((sum,i)=>sum+parseInt(paint.slice(i,i+2),16),0);
  return {mesh,vertices,decal,ink:luma>520||paint==="#ff7b0b"?darkInk:paleInk};
}

// Precompute studio lighting by screen-space normal. The overhead strips stay
// fixed as the car turns. Softer highlights distinguish rubber from bodywork.
function garageMaterial(color,rubber) {
  const size=192, rgba=new Uint8ClampedArray(size*size*4);
  const [r,g,b]=[1,3,5].map(i=>parseInt(color.slice(i,i+2),16));
  const gloss=rubber?.12:Math.max(r,g,b)<50?.48:1;
  for(let j=0;j<size;j++) for(let i=0;i<size;i++) {
    const x=(i-95.5)/95.5,y=(j-95.5)/95.5,z=Math.sqrt(Math.max(0,1-x*x-y*y));
    const key=Math.max(0,y*.79-x*.42+z*.42);
    const light=.25+.72*key+.23*Math.max(0,y+x*.6)+.24*z;
    const strip=Math.max(0,1-19*Math.abs(y-.71-.14*x));
    const rim=Math.max(0,1-z*3.3)*Math.max(0,y+.32);
    const shine=gloss*(104*strip+105*rim+69*key**26+28*Math.max(0,y));
    const offset=(j*size+i)*4;
    rgba[offset]=r*light+shine;
    rgba[offset+1]=g*light+shine*1.04;
    rgba[offset+2]=b*light+shine*1.12;
    rgba[offset+3]=255;
  }
  return new Uint32Array(rgba.buffer);
}

// Fit the actual projected silhouette to the view, including the wing tips.
function drawShowCar(canvas,{mesh,vertices,decal,ink},yaw,tilt,moving,{label,controls,overhead},size=canvas) {
  const ratio=Math.min(moving?1:Math.max(2,devicePixelRatio),(moving?960:2560)/size.clientWidth);
  const w=canvas.width=Math.round(size.clientWidth*ratio);
  const h=canvas.height=Math.round(size.clientHeight*ratio);
  const ctx=canvas.getContext("2d"), frame=ctx.createImageData(w,h);
  const pixels=new Uint32Array(frame.data.buffer);
  const depth=new Float32Array(w*h).fill(-Infinity);
  const cos=Math.cos(yaw),sin=Math.sin(yaw),ct=Math.cos(tilt),st=Math.sin(tilt);
  let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity;
  function project(v) {
    const [x,y,z]=v, d=z*cos-x*sin;
    v.depth=(y-.43)*st+d*ct;
    const perspective=1/(1-v.depth/13);
    v.px=(x+.13)*cos*perspective+z*sin*perspective;
    v.py=(d*st-(y-.43)*ct)*perspective;
    return v;
  }
  for(const v of vertices) {
    project(v);
    v.u=(v.nx*cos+v.nz*sin)*95;
    v.v=(v.ny*ct-(v.nz*cos-v.nx*sin)*st)*95;
    left=Math.min(left,v.px);right=Math.max(right,v.px);
    top=Math.min(top,v.py);bottom=Math.max(bottom,v.py);
  }
  const narrow=size.clientWidth<650;
  // The rear wing moves directly under the title at end-on angles. Reserve
  // the measured sign height as the car swings into the centre of the frame.
  const endOn=Math.max(0,1-1.5*Math.abs(cos));
  const start=(.32+endOn*Math.max(0,label+.022-.32))*(1-overhead)+.1*overhead;
  const end=Math.min(.87,controls-.018);
  const scale=Math.min(w*(narrow?.9:.755)/(right-left),h*(end-start)/(bottom-top),w*.285);
  const midX=w*.5-scale*(left+right)/2,midY=h*(start+end)/2-scale*(top+bottom)/2;
  for(const v of vertices) {
    v.px=midX+scale*v.px;
    v.py=midY+scale*v.py;
  }
  for(const {a,b,c,material,lettering} of mesh) {
    const bx=b.px-a.px, by=b.py-a.py, cx=c.px-a.px, cy=c.py-a.py;
    const det=bx*cy-cx*by;
    if(Math.abs(det)<.001) continue;
    const sign=det>0?-1:1;
    const lo=Math.max(0,Math.ceil(Math.min(a.px,b.px,c.px)));
    const hi=Math.min(w-1,Math.max(a.px,b.px,c.px));
    const last=Math.min(h-1,Math.max(a.py,b.py,c.py));
    for(let y=Math.max(0,Math.ceil(Math.min(a.py,b.py,c.py)));y<=last;y++) {
      for(let x=lo;x<=hi;x++) {
        const u=((x-a.px)*cy-(y-a.py)*cx)/det;
        const v=((y-a.py)*bx-(x-a.px)*by)/det;
        if(u<0 || v<0 || u+v>1) continue;
        const i=y*w+x, d=a.depth+u*(b.depth-a.depth)+v*(c.depth-a.depth);
        if(d<depth[i]) continue;
        depth[i]=d;
        const nx=a.u+u*(b.u-a.u)+v*(c.u-a.u);
        const ny=a.v+u*(b.v-a.v)+v*(c.v-a.v);
        let surface=material;
        if(lettering) {
          const dx=a[0]+u*(b[0]-a[0])+v*(c[0]-a[0])-.83;
          const dy=a[1]+u*(b[1]-a[1])+v*(c[1]-a[1])-.682;
          const col=Math.floor(256+(a[2]>0?1:-1)*dx*550);
          const row=Math.floor(48-(dy+.15*dx)*585);
          if(col>=0 && row>=0 && col<512 && row<96 && decal[4*(row*512+col)+3]>110) surface=ink;
        }
        pixels[i]=surface[Math.floor(96+sign*nx)+192*Math.floor(96+sign*ny)];
      }
    }
  }
  ctx.putImageData(frame,0,0);
  ctx.globalCompositeOperation="destination-over";
  // Place overlapping shadows on the ground plane under the chassis and tyres.
  function shadow(x,z,width,height,opacity) {
    const point=project([x,0,z]);
    ctx.save();
    ctx.translate(midX+scale*point.px,midY+scale*point.py);
    ctx.scale(width*scale,height*scale);
    const fade=ctx.createRadialGradient(0,0,0,0,0,1);
    fade.addColorStop(0,"#020307");
    fade.addColorStop(.42,"#020307b0");
    fade.addColorStop(1,"#02030700");
    ctx.fillStyle=fade;
    ctx.globalAlpha=opacity;
    ctx.fillRect(-1,-1,2,2);
    ctx.restore();
  }
  for(let i=-5;i<=4;i++) shadow(i*.48,0,.98,.13+.99*st,.77);
  for(const x of [-1.87,1.85]) for(const z of [-.83,.83]) {
    shadow(x,z,.62,.1+.41*st,.82);
    shadow(x,z,.3,.041+.21*st,.98);
  }
  for(const z of [-.72,0,.72]) shadow(-2.58,z,.48,.08+.35*st,.65);
}
