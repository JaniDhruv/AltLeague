"use strict";
// Start times refer to the single, locally embedded Rio recording. Each
// three-second slot has leading and trailing silence around one transmission.
const engineerRadio=(()=>{
  const clip="/* rio-radio.mp3 */";
  const lines=[
    ["grid1","Pole position! Beautiful lap."],
    ["grid2","P2. Front row."],
    ["grid3","P3. Good lap."],
    ["grid4","P4. Second row."],
    ["grid5","P5 on the grid."],
    ["grid6","P6. Third row."],
    ["grid7","P7. We can fight from there."],
    ["grid8","P8. Let's work our way forward."],
    ["start","We're racing. Watch turn one."],
    ["gain","Nice move. Keep pushing."],
    ["loss","We lost a place. Stay close."],
    ["last","Final lap. Bring it home."],
    ["win","Yes! You won it! What a drive!"],
    ["podium","That's a podium! Brilliant work."],
    ["finish","Chequered flag. Bring it back to the garage."]
  ];
  const cues=new Map(lines.map(([id,text],i)=>[id,{id,text,offset:i*3+.12,duration:2.72}]));

  // Read snapshots only. Use wall seconds for speech even if the simulation
  // runs faster or slower. A single pending slot keeps only the newest fact.
  function create(){
    let previous,active=null,pending=null,quietUntil=0,baseline;
    function stop(now){
      active=null;
      quietUntil=now+1.15;
    }
    function say(id,now){
      pending=null;
      const cue=cues.get(id);
      active={...cue,until:now+cue.duration};
    }
    return function next(snapshot,now){
      const {phase,position,lap,enabled}=snapshot;
      const entered=phase!==previous?.phase;
      const was=previous;
      previous=snapshot;
      if(active && now>=active.until)stop(active.until);
      if(!enabled || !["drive","qualified","flag"].includes(phase)){
        active=pending=null;
        baseline=position;
        quietUntil=0;
        return null;
      }
      if(entered){
        active=pending=null;
        baseline=position;
        if(phase==="qualified"){
          if(was?.phase!=="pause")say("grid"+position,now);
        }else if(phase==="flag")say(position===1?"win":position<=3?"podium":"finish",now);
        else if(was?.phase!=="pause")say("start",now);
      }else if(phase==="drive"){
        const changed=position!==was.position;
        if(changed && (active?.id==="gain" || active?.id==="loss"))stop(now);
        if(lap===3 && was.lap<3){
          // A lap call displaces any position report, including an unsettled pass.
          pending={id:"last",ready:now,expires:Infinity};
          baseline=position;
        }else if(changed){
          if(pending?.id==="last")baseline=position;
          else pending=position===baseline?null:{
            id:position<baseline?"gain":"loss",ready:now+1.05,expires:now+4
          };
        }
        if(pending && now>pending.expires){
          pending=null;baseline=position;
        }
        if(pending && !active && now>=quietUntil && now>=pending.ready){
          say(pending.id,now);
          baseline=position;
        }
      }
      return active;
    };
  }
  return {create,clip};
})();
if(typeof module!=="undefined")module.exports=engineerRadio;
