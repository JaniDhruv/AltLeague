"use strict";

// Mix the procedural motor, wind and crowd under optional recorded team radio.
function trackside(button=$("soundDash"),radioClip) {
  let ctx, motor, wind, crowd, scrub, rumble, harmonics, gate, enabled=false, cheer;
  let filter,latched=false;
  let bed,recording,voice,pressTape;
  function channel(level) {
    const gain=ctx.createGain();
    gain.gain.value=level;
    gain.connect(bed);
    return gain;
  }
  function noise(buffer,hz,q) {
    const source=ctx.createBufferSource(), filter=ctx.createBiquadFilter(), volume=channel(0);
    source.buffer=buffer;source.loop=true;
    filter.type="bandpass";filter.frequency.value=hz;filter.Q.value=q;
    source.connect(filter).connect(volume);
    source.start();
    return volume.gain;
  }
  function init() {
    ctx=new AudioContext();
    gate=ctx.createGain();
    gate.gain.value=0;
    bed=ctx.createGain();
    bed.connect(gate);
    if(radioClip){
      // Decode once on the sound gesture. Never play a late line on decode.
      try{
        const bytes=Uint8Array.from(atob(radioClip.split(",")[1]),c=>c.charCodeAt(0));
        ctx.decodeAudioData(bytes.buffer).then(buffer=>{recording=buffer;}).catch(()=>{});
      }catch{/* A missing clip leaves captions and driving sounds available. */}
    }
    filter=ctx.createBiquadFilter();
    filter.type="lowpass";filter.frequency.value=21000;
    gate.connect(filter).connect(ctx.destination);
    motor=channel(0);
    harmonics=[1,2,3,6].map((ratio,i)=>{
      const tone=ctx.createOscillator(), mix=ctx.createGain();
      tone.type=i===0?"triangle":"sine";
      mix.gain.value=[.54,.27,.14,.05][i];
      tone.connect(mix).connect(motor);
      tone.frequency.value=104*ratio;
      tone.start();
      return {tone,ratio};
    });
    const buffer=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate);
    const samples=buffer.getChannelData(0);
    for(let j=0;j<samples.length;j++) samples[j]=Math.random()*2-1;
    wind=noise(buffer,330,1.4);
    crowd=noise(buffer,990,2.1);
    scrub=noise(buffer,1650,4.1);
    rumble=noise(buffer,125,1.8);
  }
  function loadPress(clip){
    if(!enabled || !ctx)return;
    if(!pressTape){
      try{
        const bytes=Uint8Array.from(atob(clip.split(",")[1]),c=>c.charCodeAt(0));
        pressTape=ctx.decodeAudioData(bytes.buffer).catch(()=>null);
      }catch{return;}
    }
    return pressTape;
  }
  function transmit(call,tape=recording){
    if(voice){
      voice.onended=null;
      voice.stop();
      voice.disconnect();
      voice=null;
      bed.gain.setTargetAtTime(1,ctx.currentTime,.12);
    }
    if(!call || !tape || !enabled || ctx.state!=="running")return;
    const source=ctx.createBufferSource();
    source.buffer=tape;
    source.connect(gate);
    source.onended=()=>{
      if(voice!==source)return;
      voice=null;
      bed.gain.setTargetAtTime(1,ctx.currentTime,.12);
    };
    const start=ctx.currentTime;
    source.start(start,call.offset,call.duration);
    voice=source;
    bed.gain.setTargetAtTime(.28,ctx.currentTime,.035);
    return ()=>ctx.currentTime-start;
  }
  function visor(seal){
    if(!enabled || latched)return;
    const t=ctx.currentTime;
    filter.frequency.setTargetAtTime(19000*(1-seal)**2+780,t,.04);
    if(seal<1)return;
    latched=true;
    // A short double contact at the latch, routed through the mute gate.
    for(const offset of [0,.042]){
      const click=ctx.createOscillator(),level=channel(.22);
      click.type="triangle";
      click.frequency.setValueAtTime(offset?740:1210,t+offset);
      click.frequency.exponentialRampToValueAtTime(170,t+offset+.024);
      level.gain.exponentialRampToValueAtTime(.001,t+offset+.034);
      click.connect(level);click.start(t+offset);click.stop(t+offset+.035);
    }
  }
  function update(phase,s) {
    if(!enabled) return;
    const now=ctx.currentTime;
    if(phase!=="preparation"){
      latched=false;
      filter.frequency.setTargetAtTime(21000,now,.16);
    }
    const driving=phase==="drive", playing=driving||phase==="lights"||phase==="preparation";
    const pitch=driving ? (s.pitch??(2.65*s.speed+(s.deployed?27:0)))+Math.sin(s.elapsed*18)*1.2 : 99;
    for(const {tone,ratio} of harmonics) tone.frequency.setTargetAtTime(pitch*ratio,now,.055);
    const shift=s?.shiftTime>0;
    motor.gain.setTargetAtTime(playing ? driving?(shift?.034:.14):.066 : 0,now,shift?.01:.055);
    const loaded=driving && s.rpm && s.speed>6;
    scrub.setTargetAtTime(loaded && s.sliding?.22:0,now,.055);
    const kerb=loaded && Math.abs(s.lane)>5.45 && !s.off;
    const gravel=kerb?.27+.18*Math.sin(s.distance*2):s?.off?.35:0;
    rumble.setTargetAtTime(loaded?(s.impact || s.contact?.6:gravel):0,now,.025);
    wind.setTargetAtTime(driving ? s.off?.43:s.deployed?.26:.11 : 0,now,.09);
    if(phase==="flag" && (s.podium??s.passed)) {
      crowd.setTargetAtTime(s.passed?.62:.36,now,.11);
      clearTimeout(cheer);
      cheer=setTimeout(()=>crowd.setTargetAtTime(0,ctx.currentTime,.55),s.passed?2400:1300);
    } else {
      clearTimeout(cheer);
      crowd.setTargetAtTime(playing ? s.passed?.24:.085 : 0,now,.18);
    }
  }
  async function toggle(phase,s) {
    try {
      if(!ctx) init();
      await ctx.resume();
      enabled=!enabled;
      if(!enabled)transmit(null);
      gate.gain.setTargetAtTime(enabled?.75:0,ctx.currentTime,.04);
      button.textContent=enabled?"Sound on":"Sound off";
      button.setAttribute("aria-pressed",enabled);
      update(phase,s);
    } catch {
      button.textContent="Unavailable";
      button.disabled=true;
    }
  }
  return {update,toggle,visor,transmit,loadPress};
}
