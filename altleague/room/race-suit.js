"use strict";
// Metres. Each row gives height, half width, half depth and optional offsets
// from the centre line. Shared rings keep the cloth closed through the joints.
const raceSuit=(()=>{
  const sub=(a,b)=>a.map((v,i)=>v-b[i]);
  const unit=a=>{const n=Math.hypot(...a);return a.map(v=>v/n);};
  const cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x];
  function frames({shoulder,elbow,hand}){
    const up=unit(sub(elbow,shoulder)),down=unit(sub(hand,elbow));
    const normal=cross(up,down);
    const x=unit(Math.hypot(...normal)>.0001?normal:cross(up,Math.abs(up[2])<.9?[0,0,1]:[1,0,0]));
    // Same hinge axis for both transforms. Both map the sleeve's .35 m
    // cross-section onto the elbow, even at maximum flexion.
    const frame=y=>[...x,0,...y,0,...cross(x,y),0,...elbow.map((v,i)=>v-y[i]*.35),1];
    return [frame(up),frame(down)];
  }
  const dark=[.055,.078,.135],navy=[.115,.16,.24],mid=[.18,.234,.31];
  const silver=[.72,.79,.86],white=[.94,.97,1],paint=[-2,1,0],shade=[-2,.65,0];
  function cut(rows,panel,fold=0,segments=32){
    const rings=rows.map(([y,w,d,x=0,z=0],j)=>Array.from({length:segments},(_,i)=>{
      const a=2*Math.PI*i/segments,u=Math.sin(a),v=Math.cos(a);
      const ripple=fold*Math.sin(2*a+j*.53)*Math.cos(3*a-j*.6);
      return [x+w*u*(1+ripple),y+fold*.085*Math.sin(2*a+j*.36),z+d*v*(1+ripple)];
    }));
    const mesh=[];
    const vertices=rings.map((ring,j)=>ring.map((p,i)=>{
      const around=sub(ring[(i+1)%segments],ring[(i+segments-1)%segments]);
      const along=sub((rings[j+1]??ring)[i],(rings[j-1]??ring)[i]);
      return [...p,...unit(cross(around,along))];
    }));
    for(let j=0;j<rows.length-1;j++)for(let i=0;i<segments;i++){
      const next=(i+1)%segments;
      const a=vertices[j][i],b=vertices[j][next],c=vertices[j+1][i],d=vertices[j+1][next];
      const angle=(i+.5)*2*Math.PI/segments;
      const color=panel((rows[j][0]+rows[j+1][0])/2,Math.sin(angle),Math.cos(angle));
      if(!color)continue;
      for(const v of [a,b,c,b,d,c])mesh.push(...v,...color);
    }
    return mesh;
  }
  function patterns(){
    const body=cut([
      [.821,.088,.059],[.863,.18,.092],[.923,.197,.133],[.98,.187,.133],
      [1.013,.177,.126],[1.02,.18,.131],[1.068,.178,.131],[1.076,.173,.122],
      [1.088,.185,.132],[1.103,.178,.128],[1.12,.187,.139],[1.19,.19,.131],
      [1.268,.207,.136],[1.29,.211,.141],[1.302,.21,.141],[1.37,.221,.145],
      [1.409,.23,.133],[1.432,.223,.125],[1.463,.178,.109],[1.478,.111,.098],
      [1.49,.106,.1],[1.527,.101,.096],[1.545,.096,.09]
    ],(y,u,v)=>{
      const edge=Math.abs(u);
      if(y>1.527)return paint;
      if(y>1.478)return dark;
      if(y>1.43)return edge>.64?paint:navy;
      if(y>1.408)return white;
      if(y<1.013)return edge>.94?shade:navy;
      if(y<1.076)return y<1.02 || y>1.068?mid:dark;
      if(edge>.83)return dark;
      if(edge>.75)return white;
      if(y>1.302)return paint;
      if(y>1.29)return white;
      if(y>1.268)return shade;
      if(v<0 && y>1.19)return paint;
      return navy;
    },.026);
    // A single trouser leg, mirrored at the pelvis. Ease through the thigh,
    // fold at the kneecap and gather into the boot above the ankle.
    const leg=cut([
      [.111,.057,.063,.156],[.151,.066,.073,.155],[.169,.076,.082,.154],
      [.182,.072,.073,.154],[.201,.081,.081,.153],[.219,.073,.079,.152],
      [.305,.083,.091,.146,-.008],[.389,.087,.094,.139,-.003],
      [.446,.084,.085,.134,.018],[.461,.09,.087,.132,.024],
      [.477,.084,.088,.131,.026],[.499,.09,.092,.129,.032],
      [.534,.092,.098,.127,.038],[.563,.092,.102,.125,.032],
      [.582,.096,.106,.124,.027],[.61,.093,.103,.122,.023],
      [.719,.109,.119,.112,.012],[.806,.111,.131,.102,.003],
      [.855,.11,.135,.096],[.894,.107,.133,.092],[.927,.101,.121,.09],
      [.959,.083,.103,.089],[.978,.067,.078,.087]
    ],(y,u,v)=>{
      if(u>.68 && y>.17 && y<.928)return u<.82?white:paint;
      if(y>.444 && y<.58 && v>.59 && Math.abs(u)<.68)return dark;
      if(y<.168 || u<-.73)return dark;
      return navy;
    },.047);
    const boot=cut([
      [.004,.067,.135,0,.058],[.017,.077,.152,0,.06],[.034,.076,.153,0,.06],
      [.045,.078,.152,0,.061],[.069,.075,.144,0,.059],[.082,.074,.119,0,.038],
      [.104,.071,.089,0,.013],[.129,.067,.08],[.174,.067,.074]
    ],(y,u,v)=>y<.034?dark:y<.045?paint:y<.069 && v>.66?mid:y>.1?dark:navy);
    const sleeve=cut([
      [-.077,.013,.015],[-.067,.048,.049],[-.038,.08,.082],[0,.091,.093],
      [.064,.093,.094],[.09,.091,.091],[.102,.091,.091],[.142,.086,.087],
      [.169,.082,.084],[.209,.08,.079],[.242,.077,.079],[.266,.08,.081],
      [.281,.074,.073],[.309,.081,.078],[.325,.076,.076],[.35,.077,.075],
      [.375,.074,.072],[.396,.077,.075],[.411,.071,.07],[.446,.075,.073],
      [.488,.07,.068],[.555,.06,.06],[.573,.061,.06],[.594,.058,.056],
      [.606,.058,.055],[.626,.054,.054],[.632,.048,.046]
    ],(y,u,v)=>{
      if(y>.594)return dark;
      if(y>.573)return white;
      if(y>.555)return paint;
      if(y>.102 && y<.142)return dark;
      if(y>.09 && y<.102)return white;
      if(y>.266 && y<.411)return v>.3?shade:navy;
      if(v<-.6)return navy;
      return paint;
    },.046,24);
    const helmet=cut([
      [-.146,.071,.091,0,.021],[-.139,.119,.145,0,.038],[-.126,.131,.156,0,.042],
      [-.103,.136,.159,0,.041],[-.092,.134,.158,0,.038],[-.066,.137,.16,0,.025],
      [-.048,.139,.155,0,.023],[-.035,.141,.158,0,.017],[.048,.141,.155,0,.006],
      [.059,.142,.162,0,.006],[.071,.14,.159,0,.002],[.091,.133,.146],
      [.119,.105,.12,0,-.006],[.139,.071,.082,0,-.008],[.152,.035,.042],[.155,.001,.001]
    ],(y,u,v)=>{
      if(y<-.126 || (y>-.103 && y<-.092 && v>.92))return dark;
      if(y>-.048 && y<.059)return navy;
      if(y>.059 && y<.071)return dark;
      if(Math.abs(u)>.38 && Math.abs(u)<.56)return white;
      return v<-.35?shade:paint;
    },0,48);
    const visor=cut([
      [-.05,.144,.163,0,.023],[-.036,.15,.168,0,.02],[-.01,.152,.173,0,.017],
      [.014,.152,.171,0,.015],[.032,.15,.168,0,.012],[.06,.144,.166,0,.008]
    ],(y,u,v)=>v<-.06?null:y>.032||y<-.036?dark:[.064,.21,.29],0,48);
    return {body,leg,boot,sleeve,helmet,visor};
  }
  return {frames,patterns};
})();
if(typeof module!=="undefined")module.exports=raceSuit;
