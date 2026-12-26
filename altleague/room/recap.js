// The official result and each driver's recorded lap history are separate feeds.
(()=>{
  const dialog=$("gpRecap"), round=$("recapRound"), channel=$("channel");
  let event, preferred;
  for(const r of races) round.add(new Option("R"+pad(r.round)+" · "+short(r),r.round));

  function open(r,code) {
    pause();
    preferred=code || readLocal("star",null);
    round.value=r.round;
    render();
    dialog.showModal();
    dialog.scrollTop=0;
  }
  $("openRecap").onclick=()=>open(race);
  $("viewerRecap").onclick=()=>open(race,selected("A").code);
  $("recapFilm").onclick=()=>{
    dialog.close();
    $("venue").value=event.round;
    $("tour").showModal();
    tell(0,!reduced());
  };
  $("teamRecap").onclick=()=>{
    const r=races[+$("lineup").value-1];
    const pair=r.drivers.filter(d=>d.team===$("baySelect").value);
    open(r,(pair.find(d=>d.code===readLocal("star",null)) || pair[0]).code);
  };
  round.onchange=render;
  channel.onchange=()=>{preferred=channel.value;renderDriver();};

  function render() {
    event=races[+round.value-1];
    const top=[1,2,3].map(p=>event.drivers.find(d=>d.finish===p));
    const {leads}=stats[event.round-1];
    $("recapHero").style.setProperty("--winner",colors[top[0].team]);
    $("recapVenue").innerHTML=`${outline(event)}
      <small>${event.circuit} · ${event.total} laps · ${leads} lead change${leads===1?"":"s"}</small>
      <h2>${short(event)}</h2>`;
    $("podium").replaceChildren(...top.map(d=>{
      const b=document.createElement("button");
      b.dataset.code=d.code;
      b.style.setProperty("--bay",colors[d.team]);
      b.innerHTML=`${suit(d,"podium")}<small>P${d.finish} / ${d.points} PTS</small>
        <strong>${d.code}</strong><span>${d.name}</span>`;
      b.onclick=()=>{channel.value=d.code;channel.onchange();};
      return b;
    }));
    channel.replaceChildren(...event.drivers.map(d=>new Option(
      (d.code===readLocal("star",null)?"★ ":"")+d.name,d.code)));
    channel.value=event.drivers.some(d=>d.code===preferred)?preferred:top[0].code;
    renderRace();
    renderDriver();
  }

  function clips(target,items) {
    $(target).replaceChildren(...items.sort((a,b)=>a.n-b.n).map(({n,d,title,detail})=>{
      const b=document.createElement("button");
      b.dataset.lap=n;
      b.innerHTML=`<b>L${pad(n)}</b><span>${title}<small>${detail}</small></span><i aria-hidden="true">↗</i>`;
      b.onclick=()=>{dialog.close();followEntry(event.round,d.code,n);};
      return b;
    }));
  }

  function quickest(drivers) {
    let best;
    for(const d of drivers) d.laps.forEach(([,ms],i)=>{
      if(!best || ms<best.ms) best={d,ms,n:i+1};
    });
    return best;
  }

  function renderRace() {
    const {activity,peak}=stats[event.round-1];
    const leaderAt=n=>event.drivers.find(d=>d.laps[n-1]?.[0]===1);
    const fastest=quickest(event.drivers);
    const changes=activity.filter(a=>a.newLead);
    const pit=activity.reduce((a,b)=>b.pits>a.pits?b:a);
    const items=[
      {n:1,d:leaderAt(1),title:"Opening lap",detail:leaderAt(1).name+" leads"},
      {n:peak.n,d:leaderAt(peak.n),title:"Busiest lap",detail:`${peak.moves} position changes · ${peak.pits} pit visits`},
      {...fastest,title:"Quickest recorded lap",detail:`${fastest.d.code} · ${clock(fastest.ms)} · Result ${finish(fastest.d)}`},
      {n:event.total,d:leaderAt(event.total),title:"Chequered flag",detail:leaderAt(event.total).name+" crosses first"}
    ];
    if(changes.length){
      const {n}=changes.at(-1);
      items.push({n,d:leaderAt(n),title:"Final lead change",detail:leaderAt(n-1).code+" → "+leaderAt(n).code});
    }
    if(pit.pits && pit.n!==peak.n) {
      const d=event.drivers.find(d=>d.laps[pit.n-1]?.[2]);
      items.push({n:pit.n,d,title:"Pit rush",detail:`${pit.pits} pit visits · Follow ${d.code}`});
    }
    clips("raceClips",items);
  }

  function renderDriver() {
    const d=event.drivers.find(d=>d.code===channel.value);
    for(const b of $("podium").children) b.setAttribute("aria-pressed",b.dataset.code===d.code);
    $("personal").style.setProperty("--bay",colors[d.team]);
    const laps=d.laps;
    $("channelInfo").innerHTML=`<strong>${team(d)} · ${finish(d)}</strong> · ${d.points} GP pts
      ${laps.length?lapTrace(d,event.total):"<p>No recorded laps at this GP.</p>"}`;
    if(!laps.length) return clips("driverClips",[]);
    const trace=$("channelInfo").querySelector("svg");
    const scrub=document.createElement("input");
    scrub.type="range";
    scrub.id="scrubFeed";
    scrub.setAttribute("aria-label","Inspect a recorded lap");
    scrub.min=1;
    scrub.max=laps.length;
    scrub.value=1;
    scrub.disabled=laps.length===1;
    scrub.style.width=100*(laps.length-1)/(event.total-1)+"%";
    const jump=document.createElement("button");
    jump.id="jumpFeed";
    jump.onclick=()=>{dialog.close();followEntry(event.round,d.code,+scrub.value);};
    scrub.oninput=()=>{
      const [pos,ms]=laps[scrub.value-1];
      const label=`L${pad(scrub.value)} · P${pos} · ${clock(ms)}`;
      scrub.setAttribute("aria-valuetext",label);
      jump.textContent=label+" ↗";
    };
    scrub.oninput();
    trace.after(scrub,jump);
    const fastest=quickest([d]);
    const items=[
      {d,n:1,title:"Opening lap",detail:"P"+laps[0][0]+" after lap one"},
      {...fastest,title:"Personal best",detail:clock(fastest.ms)},
      {d,n:laps.length,title:"Last recorded lap",detail:`P${laps.at(-1)[0]} on timing · Result ${finish(d)}`}
    ];
    laps.forEach(([, ,duration],i)=>{
      if(duration) items.push({d,n:i+1,title:"Pit visit",detail:duration+(duration.includes(":")?"":" s")});
    });
    clips("driverClips",items);
  }
})();
