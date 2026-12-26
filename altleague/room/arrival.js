"use strict";
// Metres, +Y up. The camera tracks the car travelling left along the quay.
const arrival=(()=>{
  const duration=6;
  function pose(seconds){
    const t=Math.min(duration,Math.max(0,seconds));
    function ease(a,b){
      const u=Math.min(1,Math.max(0,(t-a)/(b-a)));
      return u*u*(3-2*u);
    }
    const x=9*(1-Math.min(1,t/3.45))**2;
    const jack=ease(3.3,4.33),lift=.114*ease(4.38,5.54);
    const wheel=4.25-11*ease(.68,5.78);
    return {t,x,spin:-x/.36,pitch:-Math.asin(lift/3.72),jack,lift,
      wheel,roll:(4.25-wheel)/.36,lights:ease(.08,1.38),push:ease(.15,3.7),close:ease(3.7,6)};
  }
  function tablet({tyre,difficulty,assist,manual,view}){
    return {colour:tyre==="soft"?"#ff495d":"#ffce39",compound:tyre.toUpperCase(),
      level:difficulty.toUpperCase(),steering:assist.toUpperCase(),
      gearbox:manual?"MANUAL":"AUTO",camera:view==="driver"?"COCKPIT":"OVERHEAD"};
  }
  // Distant harbour panorama. Keep the lights deterministic across replays.
  function harbour(){
    const canvas=document.createElement("canvas");
    canvas.width=3072;canvas.height=1024;
    const g=canvas.getContext("2d");
    let seed=441;
    const rand=()=>((seed=seed*16807%2147483647)/2147483647);
    const gradient=g.createLinearGradient(0,0,0,730);
    ["#040926","#151646","#373272","#925786","#f69a7a"].forEach((c,i)=>gradient.addColorStop(i/4,c));
    g.fillStyle=gradient;g.fillRect(0,0,3072,730);
    const glow=(x,y,r,c)=>{
      const light=g.createRadialGradient(x,y,0,x,y,r);
      light.addColorStop(0,c);light.addColorStop(1,"#9adfff00");
      g.fillStyle=light;g.fillRect(x-r,y-r,r*2,r*2);
    };
    for(let i=0;i<470;i++){
      g.fillStyle="#cbeaff99";g.fillRect(rand()*3072,rand()*440,2,2);
    }
    for(let layer=0;layer<2;layer++){
      for(let x=0;x<3072;){
        const w=35+rand()*112,y=710-(.27+rand()**2)*(layer?176:354);
        g.fillStyle=layer?"#131634":"#30265a";g.fillRect(x,y,w,730-y);
        g.fillRect(x+w*.25,y-13,w*.5,15);
        g.fillRect(x+w*.5,y-48,2,49);
        g.fillStyle=layer?"#54defc":"#f296ae";g.fillRect(x,y,w,3);
        for(let j=y+9;j<715;j+=13)for(let k=x+6;k<x+w-5;k+=10){
          if(rand()<.46)continue;
          g.fillStyle=rand()>.54?"#ffc990":"#98cffa";g.fillRect(k,j,5,5);
        }
        x+=w+rand()*12;
      }
    }
    for(const x of [1750]){
      g.save();g.translate(x,548);
      g.strokeStyle="#dceeff";g.shadowColor="#53bbff";g.shadowBlur=8;
      g.lineWidth=5;g.beginPath();g.moveTo(-67,177);g.lineTo(0,0);g.lineTo(67,177);g.stroke();
      for(const r of [153,161]){
        g.beginPath();g.arc(0,0,r,0,Math.PI*2);g.stroke();
      }
      for(let i=0;i<32;i++){
        g.rotate(Math.PI/16);g.lineWidth=1;g.beginPath();g.moveTo(0,0);g.lineTo(0,160);g.stroke();
        g.fillStyle="#fff";g.fillRect(-6,156,12,10);
      }
      g.restore();
    }
    g.fillStyle="#0a1e40";g.fillRect(0,723,3072,301);
    g.globalAlpha=.43;
    for(let y=0;y<299;y+=2)g.drawImage(canvas,20,720-y,3020,2,20+15*rand(),724+y,3020,2);
    g.globalAlpha=1;
    for(let i=0;i<55;i++){
      const x=rand()*3072,y=729+rand()*56;
      glow(x,y,52,"#ffb8688a");g.fillStyle="#ffe9af";g.fillRect(x,y,13,3);
    }
    for(const x of [420,1020,1900,2620]){
      g.save();g.translate(x,832);
      g.fillStyle="#b9cbed";g.beginPath();g.moveTo(-115,-23);g.lineTo(125,-14);
      g.lineTo(99,7);g.lineTo(-90,7);g.fill();
      for(let i=0;i<2;i++){
        g.fillRect(-53+i*28,-36-i*18,135-i*58,14);
        g.fillStyle="#344168";g.fillRect(-46+i*28,-32-i*18,118-i*58,6);g.fillStyle="#edfaff";
      }
      g.fillRect(32,-131,3,80);g.fillStyle="#ff5362";g.fillRect(30,-135,7,6);g.restore();
    }
    return canvas;
  }
  function renderer(gl,program){
    const {compose,at,rx,ry,rz,bone}=engineer.math;
    const scale=(x,y,z)=>[x,0,0,0,0,y,0,0,0,0,z,0,0,0,0,1];
    const shader=program(`#version 300 es
      layout(location=0) in vec3 position;
      layout(location=1) in vec3 normal;
      layout(location=2) in vec3 colour;
      uniform mat4 model,lower,view;
      uniform int kind;
      uniform float aspect;
      uniform vec3 paint,compound;
      out vec3 n,c,world;
      void main(){
        mat4 skin=model;
        // Blend the upper arm and forearm across the fabric at the elbow.
        if(kind==6){
          float w=smoothstep(.25,.45,position.y);
          skin=model*(1.-w)+lower*w;
        }
        world=(skin*vec4(position,1.)).xyz;
        vec3 p=(view*vec4(world,1.)).xyz;
        gl_Position=vec4(2.55*p.x/aspect,2.55*p.y,-1.002*p.z-.105,-p.z);
        if(kind==1)gl_Position.z=.99999*gl_Position.w;
        n=transpose(inverse(mat3(skin)))*normal;
        // Racewear encodes team panels with a negative red and a tint in green.
        if(kind>=5)c=colour.r<0.?paint*colour.g:colour;
        else c=colour.r<0.?compound:colour*paint;
      }`,`#version 300 es
      precision highp float;
      precision highp int;
      in vec3 n,c,world;
      uniform int kind;
      uniform sampler2D sky;
      uniform float power;
      uniform vec3 eye;
      uniform vec2 cars;
      out vec4 pixel;
      void main(){
        vec3 v=normalize(eye-world),N=normalize(n);
        if(dot(v,N)<0.)N=-N;
        float key=max(0.,dot(N,normalize(vec3(-.45,1.,.53))));
        float edge=pow(1.-abs(dot(N,v)),3.);
        vec3 r=reflect(-v,N);
        float strip=pow(max(0.,1.-abs(r.z-.3)),16.)*max(0.,r.y);
        vec3 col=c*(vec3(.39,.4,.54)+key*vec3(.84,.82,.74))+
          vec3(.38,.72,1.)*(edge*.45+strip*.54);
        if(kind==1){
          // Cylindrical projection around the lens prevents seams as the camera
          // rounds the nose. The quay hides the bottom of the panorama.
          vec2 uv=vec2(.44+atan(-v.x,v.z)*.28,.68+asin(v.y)*.84);
          col=texture(sky,uv).rgb;
        }
        if(kind==2){
          vec2 d=world.xz;
          vec2 grid=abs(fract(d*.7)-.5);
          float shine=.5+.5*sin(5.*d.x+.08*sin(25.*d.y));
          col=mix(vec3(.05,.071,.115),vec3(.31,.43,.56),.24+.072*shine+.31*edge);
          col+=vec3(.14,.17,.21)*pow(max(0.,cos(2.31*d.y)),16.)*smoothstep(.1,1.,edge);
          col+=vec3(.19,.26,.29)*exp(-abs(d.y+1.75)*4.);
          col*=.78+.22*smoothstep(0.,.009,min(grid.x,grid.y));
          vec2 offset=(d-vec2(cars.x,0.))/vec2(2.65,1.04);
          col*=.14+.86*smoothstep(.68,1.21,length(offset));
          col*=.27+.73*smoothstep(.05,.48,length(d-vec2(cars.y,1.88)));
          col*=.29+.71*smoothstep(.15,.53,length(d-vec2(cars.y+.51,1.88)));
          col*=.25+.75*smoothstep(.16,.87,length(d-vec2(-3.95,0.)));
        }
        if(kind==3)col=c*(.15+power);
        if(kind==4){
          float band=smoothstep(.12,.22,r.y)-smoothstep(.42,.46,r.y);
          col=c*(.43+.65*key+.39*edge+band)+vec3(.92,.97,1.)*
            (.41*edge+.63*strip+.31*band+pow(abs(r.x),32.));
        }
        if(kind==5 || kind==6){
          float rim=max(0.,dot(N,normalize(vec3(.8,.4,-.5))));
          col=c*(vec3(.48,.49,.59)+.76*key)+vec3(.48,.62,.84)*(.21*edge+.27*rim*rim);
        }
        if(kind==7){
          // Reflect the harbour lights in the curved glass, keeping the seals matte.
          float band=smoothstep(.03,.09,r.y)-smoothstep(.24,.28,r.y);
          float glass=step(.15,c.g);
          vec2 uv=vec2(.44+atan(r.x,-r.z)*.28,.68+asin(clamp(r.y,-1.,1.))*.84);
          col=c*(.46+.63*key)+glass*(.62*texture(sky,uv).rgb+
            vec3(.51,.87,1.)*(.24*edge+.68*strip+.32*band));
        }
        if(kind!=1)col*=.67+.33*power;
        pixel=vec4(col,1.);
      }`);
    const loc=name=>gl.getUniformLocation(shader,name);
    const uniforms=Object.fromEntries(["model","lower","view","aspect","paint","compound","eye","power","cars","kind"]
      .map(name=>[name,loc(name)]));
    const rgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255);
    const sky=gl.createTexture();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D,sky);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,harbour());
    gl.generateMipmap(gl.TEXTURE_2D);
    function upload(data){
      const vao=gl.createVertexArray();
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW);
      for(let i=0;i<3;i++){
        gl.enableVertexAttribArray(i);
        gl.vertexAttribPointer(i,3,gl.FLOAT,false,36,i*12);
      }
      return (m,color="#ffffff",kind=0,lower)=>{
        gl.uniformMatrix4fv(uniforms.model,false,m);
        if(kind===6)gl.uniformMatrix4fv(uniforms.lower,false,lower);
        gl.uniform3fv(uniforms.paint,rgb(color));
        gl.uniform1i(uniforms.kind,kind);
        gl.bindVertexArray(vao);
        gl.drawArrays(gl.TRIANGLES,0,data.length/9);
      };
    }
    const car=showModel("#b4ff24","#151924","#85fff1","AL 01");
    const chassis=[],front=[],rear=[],spare=[];
    for(const {a,b,c,color,axle} of car.mesh){
      const dest=axle===null?chassis:axle<0?front:rear;
      const tint=color==="#ffce39"?[-1,0,0]:rgb(color);
      for(const v of [a,b,c]){
        const attrs=[v.nx,v.ny,v.nz,...tint];
        dest.push(...v,...attrs);
        if(axle<0 && v[2]>.6)spare.push(v[0]-axle,v[1]-.36,v[2]-.843,...attrs);
      }
    }
    const body=upload(chassis),wheel=upload(spare);
    const axles=[[-1.87,upload(front)],[1.85,upload(rear)]];
    const cube=[],round=[];
    for(let k=0;k<3;k++)for(const sign of [-1,1]){
      const n=[0,0,0];n[k]=sign;
      for(const [a,b] of [[-1,-1],[-1,1],[1,1],[1,1],[1,-1],[-1,-1]]){
        const p=n.slice();p[(k+1)%3]=a;p[(k+2)%3]=b;
        cube.push(...p.map(x=>x*.5),...n,1,1,1);
      }
    }
    for(let j=0;j<12;j++)for(let i=0;i<20;i++){
      for(const [u,v] of [[0,0],[0,1],[1,1],[1,1],[1,0],[0,0]]){
        const a=Math.PI*(i+u)/10,b=Math.PI*((j+v)/12-.5);
        const p=[Math.sin(a)*Math.cos(b),Math.sin(b),Math.cos(a)*Math.cos(b)];
        round.push(...p,...p,1,1,1);
      }
    }
    const box=upload(cube),ball=upload(round);
    const block=(color,x,y,z,w,h,d,kind=0)=>box(compose(at(x,y,z),scale(w,h,d)),color,kind);
    const oval=(color,x,y,z,w,h,d)=>ball(compose(at(x,y,z),scale(w,h,d)),color);
    const rod=(color,a,b,w)=>ball(compose(bone(a,b),at(0,.5),scale(w,.62,w)),color);
    const navy="#142238",lime="#baff21",black="#0a101e",chrome="#99b5cb",ice="#bbf9ff";
    function bay(eye){
      block(black,...eye,48,48,48,1);
      block(navy,3,-.055,9,72,.11,27,2);
      for(const side of [-1,1]){
        block(ice,4,.004,side*1.38,32,.007,.035,3);
        block(lime,-.9,.006,side*1.46,5.5,.008,.043);
        for(let j=0;j<8;j++)block(chrome,j*.7-3,.005,side*1.29,.026,.009,.18);
      }
      for(let i=-6;i<36;i+=3){
        block(navy,i,.34,-4.26,.075,.68,.08);
        block(ice,i,.68,-4.26,3,.032,.04,3);
        block(chrome,i,.4,-4.26,3,.021,.04);
        if(i%2===0){
          block(navy,i,2.4,-4.24,.09,4.8,.08);
          block(black,i,4.65,-4.18,1.46,.48,.19);
          for(let j=-2;j<=2;j++)block(ice,i+j*.27,4.64,-4.07,.22,.35,.04,3);
        }
      }
      for(const x of [-5.4,3.45]){
        block(navy,x,1.68,-2.85,.35,3.36,.46);
        block(lime,x,1.68,-2.6,.067,3.28,.05,3);
      }
      for(const x of [14,18,22,26,30]){
        block(navy,x,1.52,-3.72,3.95,3.04,.4);
        for(let j=0;j<12;j++)block(black,x,.15+j*.22,-3.49,3.86,.022,.048);
        block(ice,x,2.91,-3.47,3.71,.06,.065,3);
        block(chrome,x-1.94,1.5,-3.43,.072,3,.13);
      }
      block(navy,-1,3.49,0,9.4,.25,6.35);
      block(black,-1,3.57,3.17,9.4,.41,.08);
      block(lime,-1,3.385,3.22,9.4,.032,.02,3);
      for(let i=0;i<3;i++){
        box(compose(at(-1.2+i*.18,3.59,3.22),rz(-.39),scale(.11,.26,.02)),lime,3);
      }
      for(let j=-2;j<=2;j++){
        block(ice,-1,3.34,j*1.36,8.8,.05,.106,3);
      }
      for(const x of [-3.85,-2.65,2.55]){
        block(navy,x,.53,-2.62,1.11,1.06,.67);
        block(chrome,x,1.08,-2.62,1.14,.04,.69);
        for(let j=0;j<6;j++)block(j===5?lime:black,x,.13+j*.155,-2.27,1,.035,.02);
        block(black,x,1.55,-2.58,1.04,.61,.08);
        for(let j=0;j<7;j++)block(j%3?ice:lime,x-.3+Math.sin(j)*.07,1.76-j*.068,-2.53,.24,.016,.01,3);
        for(let j=0;j<8;j++)block(ice,x+.064+j*.048,1.53,-2.53,.024,.21+.13*Math.cos(j),.01,3);
      }
    }
    // The moving technician leans into the spare. A second technician
    // lowers the jack handle while the pad lifts the nose.
    function crew(x,z,lean,step,reach){
      const hip=.82+.025*Math.abs(Math.cos(step))-.08*Math.abs(lean);
      const top=[x+Math.sin(lean)*.51,hip+Math.cos(lean)*.51,z];
      const dir=Math.sign(lean);
      const torso=compose(at(x,hip,z),rz(-lean));
      ball(compose(torso,at(0,.27),scale(.171,.37,.227)),navy);
      ball(compose(torso,at(0,.42),scale(.182,.134,.24)),lime);
      ball(compose(torso,at(0,.09),scale(.18,.061,.228)),black);
      const [sx,sy]=top,hx=sx+dir*.086,hy=sy+.227;
      oval(black,sx,sy+.088,z,.112,.137,.115);
      oval(navy,hx,hy,z,.158,.183,.155);
      oval(lime,hx,hy+.059,z,.169,.139,.164);
      oval(black,hx+dir*.047,hy+.012,z,.15,.095,.17);
      oval("#3f849b",hx+dir*.083,hy+.034,z,.124,.031,.161);
      for(const side of [-1,1]){
        const dz=z+side*.127,stride=Math.sin(step)*side;
        const foot=[x+.286*stride,.074+.138*Math.max(0,-side*Math.cos(step)),dz];
        const knee=[x+dir*(.116+.085*(1-Math.abs(stride)))+.135*stride,hip*.53,dz];
        rod(navy,[x,hip,dz],knee,.113);
        rod(navy,knee,foot,.083);
        oval(black,...knee,.102,.115,.108);
        oval(black,foot[0]+dir*.06,foot[1],dz,.159,.077,.088);
        oval(lime,foot[0],foot[1]+.074,dz,.071,.026,.074);
        const hand=[reach[0]+side*.036,reach[1],z+side*.113];
        const elbow=[(sx+hand[0])*.5-dir*.102,(sy+hand[1])*.5-.052,z+side*.265];
        rod(navy,[sx,sy-.062,z+side*.19],elbow,.088);
        rod(navy,elbow,hand,.073);
        oval(lime,...elbow,.078,.068,.077);
        oval(black,...hand,.105,.061,.079);
        oval(navy,hx,hy-.006,z+side*.156,.067,.085,.031);
      }
    }
    function pit(p){
      const base=-3.91+.88*p.jack,up=p.lift*1.24;
      block(black,base+.22,.044,0,.9,.06,.25);
      for(const side of [-1,1]){
        for(const x of [base-.17,base+.54])oval(black,x,.068,side*.15,.067,.068,.04);
        rod(chrome,[base,.05,side*.093],[base+.47,.085+up,side*.093],.032);
      }
      block(lime,base+.475,.115+up,0,.22,.045,.23);
      const angle=1.23-4.4*p.lift;
      const hand=[base-.93*Math.cos(angle),.126+.93*Math.sin(angle),0];
      rod(chrome,[base,.095,0],hand,.029);
      block(lime,...hand,.054,.053,.48);
      crew(hand[0]-.47,0,.45+2*p.lift,p.jack*2*Math.PI,[hand[0],hand[1]+.037]);
      if(p.release)return;
      wheel(compose(at(p.wheel,.36,1.88),rz(p.roll)));
      crew(p.wheel+.51,1.88,-.64,Math.PI/2-p.roll*1.91,[p.wheel+.075,.746]);
    }
    function tracking(p,aspect){
      const narrow=Math.max(0,Math.min(1,(1.42-aspect)*1.2));
      return {yaw:.14+.47*p.push+.28*p.close,
        d:(10.8-3.92*p.push-.97*p.close)*Math.max(1,1.27/aspect),
        x:p.x-.42-1.08*p.close-(p.release?1.3-.55*p.jack:0),y:.58+.76*(1-p.push)+.18*narrow,
        angle:.066+.095*p.push-.067*p.close};
    }
    let finishStage;
    return (p,aspect,colour)=>{
      const shot=p.ceremony;
      const {x,y,d,yaw,angle}=shot?ceremony.camera(shot,aspect):tracking(p,aspect);
      const eye=[x-d*Math.sin(yaw),y+d*Math.tan(angle),d*Math.cos(yaw)+(shot && !shot.cheer?1.52:0)];
      gl.useProgram(shader);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D,sky);
      gl.uniformMatrix4fv(uniforms.view,false,compose(rx(angle),ry(yaw),at(...eye.map(x=>-x))));
      gl.uniform3fv(uniforms.eye,eye);
      gl.uniform3fv(uniforms.compound,rgb(colour));
      gl.uniform1f(uniforms.aspect,aspect);
      gl.uniform1f(uniforms.power,p.lights);
      gl.uniform2f(uniforms.cars,shot?.cheer?50:p.x,p.wheel);
      gl.clearColor(.027,.048,.134,1);
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      if(shot){
        finishStage??=ceremony.stage({box,ball,scale,upload,block});
        if(shot.cheer)return finishStage(shot,eye);
      }
      bay(eye);
      const root=compose(at(p.x+1.85,.36),rz(p.pitch),at(-1.85,-.36));
      body(root);
      for(const [x,draw] of axles)draw(compose(root,at(x,.36),rz(p.spin),at(-x,-.36)));
      if(shot)finishStage(shot,eye);
      else pit(p);
    };
  }
  return {duration,pose,tablet,renderer};
})();
if(typeof module!=="undefined")module.exports=arrival;
