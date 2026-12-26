"use strict";
// The arrival and Rio's close-up share one WebGL context. Cache the garage
// plate for the close-up until the selected sidewall changes.
const garageBriefing=(()=>{
  function garage(colour){
    const plate=document.createElement("canvas"),car=document.createElement("canvas");
    plate.width=1920;plate.height=1080;
    const g=plate.getContext("2d");
    const image=$("pitBay");
    if(image.naturalWidth)g.drawImage(image,0,0,1920,1080);
    g.fillStyle="#0819326b";g.fillRect(0,0,1920,1080);
    const glow=g.createRadialGradient(1390,425,0,1390,425,665);
    glow.addColorStop(0,"#54c9f661");glow.addColorStop(1,"#005fb500");
    g.fillStyle=glow;g.fillRect(0,0,1920,1080);
    g.fillStyle="#fff";g.font="italic 1000 68px Arial";
    g.textAlign="center";g.fillText("A L T L E A G U E",1260,351);
    g.fillStyle="#bcff38";g.fillRect(875,388,755,5);
    g.font="bold 23px monospace";g.fillText("H A R B O U R   /   0 1",1260,442);
    drawShowCar(car,showModel("#a2e829","#151924","#85fff1","AL 01",colour),.85,.165,false,
      {label:0,controls:1,overhead:0},{clientWidth:960,clientHeight:460});
    g.drawImage(car,624,179,1344,644);
    return plate;
  }
  function mediaWall(){
    const c=document.createElement("canvas");
    c.width=1920;c.height=1080;
    const g=c.getContext("2d"),glow=g.createLinearGradient(0,0,1600,660);
    glow.addColorStop(0,"#225966");glow.addColorStop(.55,"#12223f");glow.addColorStop(1,"#080e20");
    g.fillStyle=glow;g.fillRect(0,0,c.width,c.height);
    for(let j=0;j<8;j++)for(let k=-1;k<8;k++){
      const x=k*310+j%2*155,y=j*146+65;
      g.fillStyle=(k+j)%2?"#81a9bd":"#4c788b";
      g.font="italic 1000 32px Arial";
      g.fillText((k+j)%2?"ALTLEAGUE":"HARBOUR",x,y);
      g.fillRect(x,y+14,174,4);
    }
    g.shadowColor="#64ffff";g.shadowBlur=32;g.fillStyle="#b6fff7";
    for(const x of [132,160,1160,1188])g.fillRect(x,0,9,1080);
    return c;
  }
  function screen(info){
    const surface=document.createElement("canvas");
    surface.width=768;surface.height=432;
    const g=surface.getContext("2d");
    g.fillStyle="#071122";g.fillRect(0,0,768,432);
    g.fillStyle=info.colour;g.fillRect(0,0,768,12);
    g.beginPath();g.arc(193,135,64,0,Math.PI*2);g.lineWidth=16;g.strokeStyle=info.colour;g.stroke();
    g.font="italic 1000 82px Arial";g.fillText(info.compound,289,164);
    g.fillStyle="#293a54";g.fillRect(108,228,635,5);
    g.font="bold 42px monospace";g.fillStyle="#aeecff";g.fillText(info.level+"  /  "+info.camera,115,307);
    g.fillStyle="#fff";g.fillText(info.gearbox+"  /  "+info.steering+" ASSIST",115,384);
    return surface;
  }
  const vertex=`#version 300 es
  layout(location=0) in vec3 position;
  layout(location=1) in vec3 normal;
  layout(location=2) in vec3 color;
  layout(location=3) in float material;
  uniform mat4 joint;
  uniform vec4 camera;
  uniform float blink;
  uniform vec2 mouth;
  out vec3 N, point, albedo;
  out vec2 local;
  flat out int style;
  void main(){
    style=int(material);
    vec3 v=position;
    local=v.xy;
    if(style>=7 && style<=9){
      float s=v.x/.314;
      float arch=max(0.,1.-s*s);
      float edge=style==7?1.:0.;
      if(style==9){
        edge=clamp(.5+(v.y+.607-.041*s*s)/.017,0.,1.);
        local=vec2(s,edge);
      }
      v.x*=1.-mouth.y*.32;
      v.y+=mouth.x*arch*mix(-.151,.029,edge);
      // Follow the curvature of the face as the corners come in.
      v.z+=mouth.y*(.044+.095*s*s)-mouth.x*arch*(1.-edge)*.03;
    }else if(style==1 && v.z>.38){
      float jaw=(1.-smoothstep(-1.,-.57,v.y))*mouth.x;
      v.y-=jaw*.096;
      v.z-=jaw*.017;
    }
    if(style==4 || style==6 || style==10){
      // Keep the lash thickness and let the lid slide over a round iris.
      float s=(abs(v.x)-.343)/.231;
      float arch=pow(max(0.,1.-s*s),.74);
      float closed=.013+s*.018-.035*arch;
      if(style==4){
        v.y=mix(v.y,closed,blink);
        local.y=v.y;
      }else{
        v.y+=blink*arch*(style==10?-.145:.04);
        v.z+=blink*(style==10?.052:.018);
      }
    }
    point=(joint*vec4(v,1.)).xyz;
    N=transpose(inverse(mat3(joint)))*normal;
    albedo=color;
    float w=1.-point.z/12.;
    gl_Position=vec4(point.x*camera.x+camera.z*w,point.y*camera.y+camera.w*w,-point.z*.09,w);
  }`;
  const fragment=`#version 300 es
  precision highp float;
  in vec3 N,point,albedo;
  in vec2 local;
  flat in int style;
  uniform vec2 gaze;
  uniform sampler2D tablet;
  uniform vec2 mouth;
  out vec4 outColor;
  void main(){
    vec3 eye=normalize(vec3(-point.xy,12.-point.z));
    vec3 n=normalize(N);
    if(dot(n,eye)<0.)n=-n;
    vec3 light=normalize(vec3(-.65,.65,1.));
    vec3 edge=normalize(vec3(.86,.38,-.45));
    float warm=max(0.,dot(n,light));
    float rim=max(0.,dot(n,edge));
    float fill=max(0.,dot(n,normalize(vec3(.82,-.16,1.))));
    float spec=max(0.,dot(normalize(eye+light),n));
    vec3 c=albedo*(vec3(.43,.425,.50)+vec3(.79,.72,.64)*warm+vec3(.09,.18,.28)*fill);
    c+=vec3(.23,.58,.8)*pow(rim,1.7)*(style==1?.78:.98);
    c+=vec3(.38,.74,1.)*pow(1.-abs(dot(n,eye)),3.)*max(0.,n.x)*.51;
    if(style==1){
      c*=1.-.19*smoothstep(.42,.73,point.y);
      c+=vec3(.065,.08,.105)*max(0.,dot(n,vec3(-.35,-.71,.38)))*max(0.,1.-point.z*.12);
    }
    c+=vec3(1.,.93,.85)*pow(spec,style==2?44.:24.)*(style==2?.32:style==1?.079:.035);
    if(style==5)c+=vec3(.12,.08,.08)*pow(max(0.,dot(n,normalize(vec3(-.4,.87,.6)))),10.);
    if(style==3)c=albedo;
    if(style==9){
      float teeth=smoothstep(.15,.45,mouth.x)*smoothstep(.65,.72,local.y)
        *(1.-smoothstep(.54,.8,abs(local.x)));
      c=mix(vec3(.16,.043,.058),vec3(.81,.69,.58),teeth);
      c+=vec3(.23,.086,.082)*(1.-smoothstep(.06,.32,local.y))*mouth.x;
    }
    if(style==4){
      vec2 delta=local-vec2(sign(local.x)*.329,.025)-gaze;
      float d=length(delta);
      c=vec3(.92,.86,.8)*clamp(1.-local.y*2.1,.66,1.);
      if(d<.095){
        c=vec3(.11,.053,.039)+vec3(.39,.22,.086)*(1.-smoothstep(-.06,.08,delta.y));
        if(d>.081 || d<.053)c=vec3(.057,.045,.06);
        c+=vec3(.82,.88,1.)*(1.-smoothstep(.011,.023,length(delta-vec2(-.031,.041))));
        c+=vec3(.36,.55,.69)*(1.-smoothstep(.003,.012,length(delta-vec2(.042,-.025))));
      }
    }
    if(style==11)c=texture(tablet,vec2(.5+local.x/2.19,.5-local.y/1.24)).rgb;
    outColor=vec4(c,1.);
  }`;
  const plateVertex=`#version 300 es
  out vec2 uv;
  void main(){
    vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);
    gl_Position=vec4(p,.99,1.);
    uv=p*vec2(.5,-.5);
  }`;
  const plateFragment=`#version 300 es
  precision highp float;
  in vec2 uv;
  uniform vec4 framing;
  uniform sampler2D image;
  out vec4 outColor;
  void main(){
    vec2 p=uv*framing.xy+vec2(framing.z,.5);
    vec3 scene=textureLod(image,p,framing.w).rgb;
    outColor=vec4(scene*(1.-.82*dot(uv,uv)),1.);
  }`;
  function renderer(canvas){
    const gl=canvas.getContext("webgl2",{alpha:false,antialias:true,preserveDrawingBuffer:true});
    if(!gl)throw Error("WebGL 2 unavailable");
    function program(vs,fs){
      const p=gl.createProgram();
      for(const [type,src] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
        const shader=gl.createShader(type);
        gl.shaderSource(shader,src);gl.compileShader(shader);
        if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
        gl.attachShader(p,shader);gl.deleteShader(shader);
      }
      gl.linkProgram(p);
      if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
      return p;
    }
    const stage=program(plateVertex,plateFragment),actor=program(vertex,fragment);
    const tex=gl.createTexture(),display=gl.createTexture();
    let lastColour,lastSetup,arrive;
    function upload(texture,image){
      gl.bindTexture(gl.TEXTURE_2D,texture);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
      gl.generateMipmap(gl.TEXTURE_2D);
    }
    const prepare=({vertices,indices,matrix})=>{
      const vao=gl.createVertexArray();
      gl.bindVertexArray(vao);
      for(const [target,data] of [[gl.ARRAY_BUFFER,new Float32Array(vertices)],
                                 [gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(indices)]]){
        gl.bindBuffer(target,gl.createBuffer());gl.bufferData(target,data,gl.STATIC_DRAW);
      }
      for(let i=0;i<4;i++){
        gl.enableVertexAttribArray(i);
        gl.vertexAttribPointer(i,i===3?1:3,gl.FLOAT,false,40,i*12);
      }
      return {vao,matrix,count:indices.length};
    };
    let parts,pressParts,wall;
    const loc=name=>gl.getUniformLocation(actor,name);
    const joint=loc("joint"),camera=loc("camera"),gaze=loc("gaze"),blink=loc("blink");
    const mouth=loc("mouth"),framing=gl.getUniformLocation(stage,"framing");
    gl.enable(gl.DEPTH_TEST);
    return (p,info,entering,viewport=canvas)=>{
      const w=viewport.clientWidth,h=viewport.clientHeight;
      if(!w || !h)return;
      const ratio=Math.min(devicePixelRatio,2,1920/w,1440/h);
      if(canvas.width!==Math.round(w*ratio)||canvas.height!==Math.round(h*ratio)){
        canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
      }
      gl.viewport(0,0,canvas.width,canvas.height);
      if(entering){
        arrive??=arrival.renderer(gl,program);
        return arrive(p,w/h,info.colour);
      }
      if(p.press){
        pressParts??=engineer.model("presenter").map(prepare);
        if(!wall){wall=gl.createTexture();upload(wall,mediaWall());}
      }else if(info.colour!==lastColour){
        upload(tex,garage(info.colour));
        lastColour=info.colour;
      }
      if(!p.press && info!==lastSetup){
        upload(display,screen(info));
        lastSetup=info;
      }
      gl.bindTexture(gl.TEXTURE_2D,p.press?wall:tex);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.useProgram(stage);
      gl.bindVertexArray(null);
      const aspect=w/h,wide=Math.max(0,Math.min(1,(aspect-.75)*1.2));
      const crop=Math.min(1,aspect*9/16),zoom=.95-.052*p.push;
      gl.uniform4f(framing,crop*zoom,Math.min(1,16/9/aspect)*zoom,.5+.12*(1-wide)+.024*p.focus,3.02-2.42*p.focus);
      gl.drawArrays(gl.TRIANGLES,0,3);
      gl.useProgram(actor);
      gl.bindTexture(gl.TEXTURE_2D,display);
      if(p.press)Object.assign(p,interview.frame(aspect,p.push));
      gl.uniform4fv(camera,p.press?p.camera:engineer.framing(aspect,p));
      gl.uniform2f(gaze,p.glance,p.gaze);
      gl.uniform1f(blink,p.blink);
      gl.uniform2f(mouth,p.open,p.round);
      for(const part of p.press?pressParts:(parts??=engineer.model().map(prepare))){
        gl.bindVertexArray(part.vao);
        gl.uniformMatrix4fv(joint,false,part.matrix(p));
        gl.drawElements(gl.TRIANGLES,part.count,gl.UNSIGNED_INT,0);
      }
    };
  }

  const dialog=$("briefing"),canvas=$("engineerScene"),seek=$("briefTime");
  const voice=$("briefVoice"),sound=$("briefSound"),caption=$("briefCaption");
  const {speaker,lines,clip}=engineer.briefing;
  const description=canvas.getAttribute("aria-label");
  let draw,frame,playback,onLeave,entering,setup,edit;
  const fields={bayLevel:"difficulty",bayTyre:"tyre",bayAssist:"assist",bayGear:"manual",bayCamera:"view"};
  function updateSetup(values){
    setup=arrival.tablet(values);
    for(const [id,key] of Object.entries(fields)){
      $(id).value=key==="manual"?setup.gearbox.toLowerCase():values[key];
    }
    dialog.style.setProperty("--compound",setup.colour);
    $("bayEdit").textContent=$("baySettings").hidden?setup.compound+" · Setup":"Done";
  }
  for(const [id,key] of Object.entries(fields))$(id).onchange=()=>{
    updateSetup(edit(key,$(id).value));
    paint(+seek.value);
  };
  function editor(open){
    $("baySettings").hidden=!open;
    $("bayEdit").setAttribute("aria-expanded",open);
    $("bayEdit").textContent=open?"Done":setup.compound+" · Setup";
  }
  $("bayEdit").onclick=()=>{
    if($("baySettings").hidden)stop();
    editor($("baySettings").hidden);
  };
  function syncSound(){
    const control=$("gpSound");
    voice.muted=control.getAttribute("aria-pressed")!=="true";
    sound.setAttribute("aria-pressed",String(!voice.muted));
    sound.disabled=control.disabled || !!playback?.silent;
    sound.textContent=playback?.silent?"Captions only":control.textContent;
  }
  sound.onclick=async()=>{
    await $("gpSound").onclick();
    syncSound();
  };
  function paint(ms){
    seek.value=Math.min(+seek.max,ms);
    seek.style.setProperty("--progress",100*seek.value/seek.max+"%");
    $("briefReadout").textContent="0:0"+Math.floor(seek.value/1000)+" / 0:0"+seek.max/1000;
    const p=entering?arrival.pose(seek.value/1000):engineer.pose(seek.value/1000);
    if(caption.textContent!==(p.caption??""))caption.textContent=p.caption??"";
    draw(p,setup,entering);
  }
  function stop(state="paused"){
    cancelAnimationFrame(frame);
    playback=null;
    voice.pause();
    syncSound();
    dialog.dataset.state=state;
    $("briefPause").textContent="Play";
    if(dialog.dataset.intro==="true"){
      $("briefBack").textContent=state==="ended" || state==="unavailable"?"Continue to setup →":"Skip to setup →";
    }
    if(state==="closed" || state==="unavailable")caption.textContent="";
  }
  // The recording includes the lead-in and listening beat. Fall back to a
  // monotonic clock from the last displayed frame if playback is denied or stalls.
  function captionsOnly(run){
    if(playback!==run || run.silent)return;
    voice.pause();
    run.silent=true;
    run.start=performance.now()-Number(seek.value);
    syncSound();
  }
  function tick(now){
    const run=playback;
    if(!dialog.open || !run)return;
    if(entering){
      const elapsed=now-run.start;
      if(elapsed>=+seek.max)return begin(false,true);
      paint(elapsed);
      frame=requestAnimationFrame(tick);
      return;
    }
    if(!run.silent){
      if(voice.currentTime!==run.last){
        run.last=voice.currentTime;
        run.progress=now;
      }else if(now-run.progress>800 || voice.error)captionsOnly(run);
    }
    const elapsed=run.silent?now-run.start:voice.ended?8000:voice.currentTime*1000;
    paint(Math.max(0,elapsed));
    if(elapsed>=8000)stop("ended");
    else frame=requestAnimationFrame(tick);
  }
  function play(ms){
    stop();
    editor(false);
    const run=playback={progress:performance.now(),silent:false};
    dialog.dataset.state="playing";
    $("briefPause").textContent="Pause";
    paint(ms);
    if(entering){
      run.start=performance.now()-ms;
      frame=requestAnimationFrame(tick);
      return;
    }
    try{
      if(!voice.hasAttribute("src"))voice.src=clip;
      voice.currentTime=ms/1000;
      voice.play().catch(()=>captionsOnly(run));
    }catch{captionsOnly(run);}
    frame=requestAnimationFrame(tick);
  }
  function unavailable(){
    stop("unavailable");
    $("briefError").textContent="3D preview unavailable. "+speaker+" — "+lines.map(l=>l.text).join(" ");
    $("briefError").hidden=false;
    $("briefTransport").hidden=true;
    $("bayActions").hidden=true;
    editor(false);
    sound.hidden=true;
  }
  function begin(isArrival,continuePlaying=false){
    stop();
    entering=isArrival;
    editor(false);
    dialog.dataset.scene=entering?"arrival":"briefing";
    canvas.setAttribute("aria-label",entering?
      "Floodlights come on at Harbour Circuit. A mechanic rolls a spare wheel by as the car stops on the jack.":description);
    seek.max=entering?arrival.duration*1000:8000;
    $("briefStage").textContent=entering?"HARBOUR  /  ARRIVAL":"HARBOUR  /  GARAGE 01";
    $("briefName").textContent=entering?"Harbour Circuit":speaker;
    $("briefRole").textContent=entering?"Night race   /   Pit lane":"Race engineer";
    $("enterBay").hidden=!entering;
    $("briefError").hidden=true;
    $("bayActions").hidden=$("briefTransport").hidden=sound.hidden=false;
    try{
      draw??=renderer(canvas);
      if(reduced() && !continuePlaying){stop();paint(entering?5700:1900);}
      else play(0);
    }catch(error){console.warn(error);unavailable();}
  }
  function open(intro,values,change,done){
    edit=change;
    updateSetup(values);
    onLeave=done;
    dialog.dataset.intro=String(intro);
    $("briefExit").hidden=!intro;
    $("briefBack").textContent=intro?"Skip to setup →":"Back to setup ×";
    dialog.showModal();
    begin(intro);
  }
  function leave(exit=false){
    if(!onLeave)return;
    const done=onLeave;
    onLeave=null;
    stop("closed");
    dialog.close();
    done(exit);
  }
  $("briefBack").onclick=()=>leave();
  $("enterBay").onclick=()=>begin(false);
  $("briefExit").onclick=()=>leave(true);
  dialog.oncancel=e=>{e.preventDefault();leave();};
  dialog.onclose=()=>{if(!dialog.open)leave();};
  $("briefReplay").onclick=()=>play(0);
  $("briefPause").onclick=()=>{
    if(dialog.dataset.state==="playing")stop();
    else play(seek.value===seek.max?0:+seek.value);
  };
  seek.oninput=()=>{stop();if(!entering)voice.currentTime=seek.value/1000;paint(+seek.value);};
  canvas.addEventListener("webglcontextlost",e=>{e.preventDefault();draw=null;unavailable();});
  canvas.addEventListener("webglcontextrestored",()=>{
    $("briefError").hidden=true;
    $("briefTransport").hidden=false;
    $("bayActions").hidden=false;
    sound.hidden=false;
    if(dialog.open){draw=renderer(canvas);stop();paint(+seek.value);}
  });
  document.addEventListener("visibilitychange",()=>{
    if(document.hidden && dialog.open && dialog.dataset.state==="playing")stop();
  });
  new ResizeObserver(()=>{if(draw && dialog.open)paint(+seek.value);}).observe(canvas);
  function trackShot(screen,p,tyre){
    draw({...arrival.pose(arrival.duration),...p,pitch:-Math.asin(p.lift/3.72)},
      {colour:tyre==="soft"?"#ff495d":"#ffce39"},true,screen);
    screen.getContext("2d").drawImage(canvas,0,0,screen.width,screen.height);
    return true;
  }
  function release(screen,p,tyre){
    return !!draw && trackShot(screen,{...p,release:true},tyre);
  }
  function finish(screen,shot){
    draw??=renderer(canvas);
    return trackShot(screen,{ceremony:shot,lift:0},shot.result.tyre);
  }
  function press(screen,p){
    draw??=renderer(canvas);
    draw({...p,press:true},null,false,screen);
    screen.getContext("2d").drawImage(canvas,0,0,screen.width,screen.height);
  }
  return {open,release,finish,press};
})();
