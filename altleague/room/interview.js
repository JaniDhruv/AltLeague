"use strict";
// Each question is followed by its two possible responses on the recording.
// Mouth keys are the fourth root of mean square PCM level in 40 ms windows.
const interview=(()=>{
  const clip="/* kai-interview.mp3 */";
  const lines=[
    ["Pole to victory! Where did you feel the pressure?","",
      "0000015fffffd97456efb5218fc404045abcc84200000000000002aeff98a446ca6116aba49202ffd5558a52000000000000"],
    ["So it was all about that run to turn one.","The run to turn one.",
      "0000000147abc7205a866300007cccccb79823cfcb5007dec5135aeed964320000026a3549bcb7534afdb732000000000000"],
    ["Those last few corners must have felt endless.","Those last few corners.",
      "0000007ce8656effeb54029984029ddfd79763520000000047fff84405c9211afeb500003ae9875641132210000000000000"],
    ["You came through to win! When did you believe?","",
      "000000006a9324cea951128aa9635975aaaa43200000000000000026bcb87751785124887209a77ba7643100000000000000"],
    ["You saw a chance right from the lights.","As soon as the lights went out.",
      "0000001378754559ffecab91255bcca85211332000000000248dfd821100014beea6531bd86ccc7300233100000000000000"],
    ["So you only let yourself believe at the flag!","Only when I saw the flag.",
      "000002449a6663004cdc8777887cda415abb7547efda41009babada865410000000029c910054114aca84200000000000000"],
    ["You moved up the order. What was the key?","",
      "00000028b77bc96219fa50037abecbb648741000000000000005cfd82000003affeca843313850208aba7410000000000000"],
    ["Picking your moment. That patience paid off.","I waited for my opening.",
      "00000004b802999aea8affea866321000000000007cb60024a97434365323331000002369976528a85100000000000000000"],
    ["You backed yourself on the brakes. I love that.","I trusted myself on the brakes.",
      "0000000496209dc941024997546cbb8210000028ba8685008cb961013320000017a9555589b71108a7310000000000000000"],
    ["You dropped back today. What will you look at first?","",
      "00000000476349da3007bb7201256269875320000000000016bb5116a9546656a8126b820119caa530232100000000000000"],
    ["A closer look at the launch, then. Thanks for your time.","My launch off the line.",
      "0000000004124dfc7658a79d503b913866ddb852022048843210000000000ab9412422679983137dcc963210000000000000"],
    ["Those braking points. Plenty to go through with the team.","Where I was braking.",
      "00000008ba831018ba73146630589a642133200000000003ab74236623736ab8620058874440053225886432000000000000"],
    ["You finished where you started. How does that feel?","",
      "000000000027952216877964135bca76754434ddcc9124432000000000000004adb77743ac94011488aa7531000000000000"],
    ["You're happy to take those points home.","I’m happy with the points.",
      "000000000000000000000000000000000149ccb833bcc704741362349961008a87430026876413338cb85332000000000000"],
    ["You wanted more. We'll see you back out there.","I wanted more today.",
      "0000000001885bec73456146aa995420000000000003896355588753444431000000adc503addb5004897530000000000000"]
  ];
  function cue(i){
    const [text,label,keys]=lines[i];
    // Leave a little air before the first consonant and after the last word.
    const first=Math.max(0,keys.search(/[^0]/)-4);
    const end=Math.min(100,keys.replace(/0+$/,"").length+7);
    return {text,label,start:i*4+first/25,duration:(end-first)/25,keys:keys.slice(first,end)};
  }
  function ask({grid,position}){
    const index=position===1?(grid===1?0:3):grid>position?6:grid<position?9:12;
    return {...cue(index),answers:[cue(index+1),cue(index+2)]};
  }
  function frame(aspect,push){
    const stacked=aspect<=1;
    const scale=Math.min(stacked?.27:.36,aspect*.445)*(.95+.05*push);
    const x=stacked?.226:-.285,sx=scale/aspect;
    // Leave room for the operator's hand, even on the smallest portrait crop.
    const operatorScale=Math.min(1,(stacked?.22:.166)/sx);
    const operatorX=1.2*((stacked?-.681:-.727)-x)/sx;
    return {camera:[sx,scale,x,stacked?.365:.139],operatorScale,operatorX};
  }
  function pose(line,seconds,still,from=0){
    const t=still?0:Math.max(0,seconds);
    const {sin,exp}=Math,beat=(at,width)=>exp(-(((t-at)/width)**2));
    const sample=i=>parseInt(line.keys[i]||"0",16)/15;
    const frame=t*25,i=Math.floor(frame),f=frame-i;
    const open=(sample(i)*(1-f)+sample(i+1)*f)*.84;
    const reach=Math.min(1,Math.max(0,(t-line.duration+.35)/.65));
    const returnTime=Math.min(1,t/.46);
    const offer=line.answers?reach*reach*(3-2*reach):
      still?0:from*(1-returnTime*returnTime*(3-2*returnTime));
    const nod=line.answers?beat(1.4,.22):beat(.36,.16)+.6*beat(.79,.2);
    return {t,offer,open,round:open*(.44*sin(11*t)-.09),
      breath:.032*sin(3*t),yaw:.084+.055*sin(2*t),roll:.034*sin(2.7*t)-.05*offer,
      pitch:.078*nod-.025*offer,brow:.052*beat(.66,.32)+.037*offer,
      blink:beat(1.63,.055)+beat(3.75,.062),glance:-.022,gaze:-.01,
      push:.5-.5*Math.cos(Math.min(t/4,1)*Math.PI),focus:0};
  }
  return {ask,clip,pose,frame};
})();
if(typeof module!=="undefined")module.exports=interview;
