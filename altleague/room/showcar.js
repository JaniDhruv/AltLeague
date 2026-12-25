// Original concept geometry. X runs nose to tail, Y is height, Z spans the axles.
// Each strip connects successive cross sections into a shaded triangle mesh.
function showModel(paint,trim,flash) {
  const carbon="#222634", black="#11141b", steel="#919daa", rubber="#292a30";
  const mesh=[];
  function face(a,b,c,color) {
    const [x,y,z]=b.map((v,i)=>v-a[i]), [p,q,r]=c.map((v,i)=>v-a[i]);
    const nx=y*r-z*q, ny=z*p-x*r, nz=x*q-y*p;
    const length=Math.hypot(nx,ny,nz);
    if (!length) return;
    const light=Math.abs((.31*nx-.86*ny+.4*nz)/length);
    const sheen=45*light**18;
    const rgb=[1,3,5].map(i=>Math.min(255,parseInt(color.slice(i,i+2),16)*(.48+.61*light)+sheen));
    mesh.push({a,b,c,rgb});
  }
  function shell(rows,color,cap=true) {
    rows.forEach((row,j)=>{
      const prev=rows[j-1];
      row.forEach((v,i)=>{
        const k=(i+1)%row.length;
        if(prev) {
          face(prev[i],prev[k],v,color);
          face(v,prev[k],row[k],color);
        }
        if(cap && (!j || j===rows.length-1)) face(row[0],v,row[k],color);
      });
    });
  }
  const ring=(n,f)=>Array.from({length:n},(_,i)=>f(Math.cos(i*2*Math.PI/n),Math.sin(i*2*Math.PI/n)));
  const curve=v=>Math.sign(v)*Math.abs(v)**.68;
  function body(color,sections) {
    shell(sections.map(([x,low,high,w,z=0])=>ring(24,(u,v)=>
      [x,(high+low+(high-low)*curve(u))/2,z+w*curve(v)])),color);
  }
  function box(color,x,y,z,l,h,w,slope=0) {
    shell([-1,1].map(i=>[-1,1].flatMap(j=>[j,-j].map(k=>
      [x+i*l/2,y+j*h/2+i*slope/2,z+k*w/2]))),color);
  }
  function rod(color,a,b,r=.018) {
    // Suspension and halo supports predominantly run across Z or along X.
    const lateral=Math.abs(a[2]-b[2])>Math.abs(a[0]-b[0]);
    shell([a,b].map(([x,y,z])=>ring(8,(u,v)=>lateral?[x+r*u,y+r*v,z]:[x,y+r*v,z+r*u])),color);
  }
  // Monocoque, airbox, seat and dorsal fin.
  body(carbon,[[-1.43,.045,.1,.38],[-.8,.04,.14,.83],[1.45,.045,.15,.78],[2.38,.16,.24,.47]]);
  body(paint,[[-2.8,.155,.24,.095],[-2.58,.17,.3,.13],[-1.5,.32,.57,.18],
    [-.85,.22,.64,.29],[-.59,.14,.64,.36],[.4,.12,.56,.39],[1.6,.12,.38,.27],[2.14,.14,.34,.16]]);
  body(trim,[[-2.73,.236,.249,.045],[-1.52,.555,.577,.075],[-.84,.63,.646,.11]]);
  body(paint,[[.28,.46,.86,.23],[.38,.41,1.04,.17],[.56,.33,1.02,.19],
    [1.2,.23,.73,.18],[2,.24,.48,.115]]);
  body(trim,[[.53,.95,1.02,.03],[1.12,.72,.93,.022],[1.77,.5,.59,.02]]);
  box(flash,.43,1.084,0,.08,.042,.4);
  body(black,[[.27,.8,.95,.106],[.38,.81,.97,.12]]);
  body(black,[[-.65,.56,.65,.14],[-.41,.53,.67,.278],[.27,.52,.665,.26]]);
  body(flash,[[-.28,.68,.797,.08],[-.18,.61,.86,.145],[-.04,.63,.84,.137],[.02,.71,.78,.073]]);
  body(black,[[-.29,.73,.793,.08],[-.2,.73,.798,.15],[-.115,.74,.8,.13]]);
  rod(carbon,[-.62,.6,0],[-.51,.86,0],.023);
  // Wings, gearbox and rear light.
  for(let i=0;i<4;i++) box(i===2?paint:carbon,-2.75+i*.105,.1+i*.048,0,.14,.035,1.94,.032);
  box(black,2.18,.33,0,.56,.35,.28);
  box("#ff2026",2.47,.305,0,.035,.118,.073);
  box(trim,2.36,.843,0,.35,.06,1.16,.12);
  box(paint,2.495,.977,0,.17,.059,1.16,.077);
  box(carbon,2.47,.49,0,.19,.04,1.09,.04);
  for(const s of [-1,1]) {
    box(paint,-2.586,.188,.966*s,.48,.217,.029,.068);
    box(trim,2.381,.84,.58*s,.402,.364,.024,.044);
    box(carbon,2.29,.62,.086*s,.074,.5,.04);
    box(flash,2.42,.951,.595*s,.31,.026,.01);
    // Sculpted undercut and intake, layered contrasting flank.
    body(paint,[[-.55,.36,.554,s*.182,.49*s],[-.37,.18,.607,s*.25,.515*s],
      [.25,.153,.547,.285*s,.498*s],[.83,.132,.374,.266*s,.465*s],[1.54,.125,.211,.129*s,.3*s]]);
    body(black,[[-.568,.404,.527,.157,.507*s],[-.475,.389,.553,.185,.507*s]]);
    body(trim,[[-.32,.205,.29,.045,.71*s],[.24,.16,.363,.07,.719*s],
      [.84,.12,.334,.08,.65*s],[1.43,.13,.22,.091,.409*s]]);
    rod(flash,[-.33,.31,.76*s],[.3,.388,.775*s],.012);
    // Diagonal slashes wrap around the upper edge of the sidepod.
    for(const x of [-.18,-.065,.05]) {
      const line=t=>[x+t,.58-(x+t)*.096,(.49+1.15*t)*s];
      const band=t=>[x+t+.06,.574-(x+t)*.096,(.49+1.15*t)*s];
      face(line(0),band(0),line(.19),trim);
      face(band(0),band(.19),line(.19),trim);
    }
    rod(carbon,[-.54,.636,.212*s],[-.44,.713,.56*s]);
    box(paint,-.45,.73,.56*s,.109,.076,.18);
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
      tyre(rubber,[inner,.242],[inner,.32],[inner+.03,.36],[edge-.032,.36],[edge,.332],[edge,.237]);
      tyre("#ffcf52",[edge+.001,.288],[edge+.001,.302]);
      tyre(black,[inner,.002],[inner,.242],[edge,.246],[edge-.016,.002]);
      tyre(steel,[edge+.001,.211],[edge+.001,.219]);
      tyre(trim,[edge,.08],[edge,.108]);
      for(let i=0;i<12;i++) {
        const point=(r,t)=>[x+r*Math.cos(i*Math.PI/6+t),.36+r*Math.sin(i*Math.PI/6+t),(edge+.002)*s];
        face(point(.055,0),point(.201,.13),point(.201,.26),"#444a56");
      }
      tyre(steel,[edge+.004,.001],[edge+.004,.048]);
    }
  }
  return mesh;
}

// Small orthographic depth buffer keeps the standalone viewer independent of GPU support.
function drawShowCar(canvas,mesh,yaw,tilt,moving) {
  const ratio=Math.min(moving?1:Math.max(2,devicePixelRatio),(moving?1000:2500)/canvas.clientWidth);
  const w=canvas.width=Math.round(canvas.clientWidth*ratio);
  const h=canvas.height=Math.round(canvas.clientHeight*ratio);
  const ctx=canvas.getContext("2d"), frame=ctx.createImageData(w,h);
  const depth=new Float32Array(w*h).fill(-Infinity);
  const cos=Math.cos(yaw),sin=Math.sin(yaw),ct=Math.cos(tilt),st=Math.sin(tilt);
  const extent=5.65*Math.abs(sin)+2*Math.abs(cos);
  const scale=Math.min(w/Math.max(3.85,7.65*Math.abs(cos)+2.25*Math.abs(sin)),h*.54/(1.13*ct+extent*st));
  function project(v) {
    const [x,y,z]=v, d=z*cos-x*sin;
    v.px=w*.5+scale*((x+.13)*cos+z*sin);
    v.py=h*.56-scale*((y-.49)*ct-(d-.13*sin)*st);
    v.depth=(y-.49)*st+d*ct;
  }
  for(const {a,b,c,rgb} of mesh) {
    project(a);project(b);project(c);
    const bx=b.px-a.px, by=b.py-a.py, cx=c.px-a.px, cy=c.py-a.py;
    const det=bx*cy-cx*by;
    if(Math.abs(det)<.001) continue;
    const lo=Math.max(0,Math.ceil(Math.min(a.px,b.px,c.px)));
    const hi=Math.min(w-1,Math.max(a.px,b.px,c.px));
    const bottom=Math.min(h-1,Math.max(a.py,b.py,c.py));
    for(let y=Math.max(0,Math.ceil(Math.min(a.py,b.py,c.py)));y<=bottom;y++) {
      for(let x=lo;x<=hi;x++) {
        const u=((x-a.px)*cy-(y-a.py)*cx)/det;
        const v=((y-a.py)*bx-(x-a.px)*by)/det;
        if(u<0 || v<0 || u+v>1) continue;
        const i=y*w+x, d=a.depth+u*(b.depth-a.depth)+v*(c.depth-a.depth);
        if(d<depth[i]) continue;
        depth[i]=d;
        frame.data[4*i]=rgb[0];frame.data[4*i+1]=rgb[1];frame.data[4*i+2]=rgb[2];frame.data[4*i+3]=255;
      }
    }
  }
  ctx.putImageData(frame,0,0);
  ctx.globalCompositeOperation="destination-over";
  for(const x of [-1.87,1.85]) for(const z of [-.83,.83]) {
    const point=[x,0,z];
    project(point);
    ctx.save();
    ctx.translate(point.px,point.py);
    ctx.scale(.43*scale,(.065+.22*st)*scale);
    const shadow=ctx.createRadialGradient(0,0,0,0,0,1);
    shadow.addColorStop(0,"#000e");
    shadow.addColorStop(1,"#0000");
    ctx.fillStyle=shadow;
    ctx.fillRect(-1,-1,2,2);
    ctx.restore();
  }
}
