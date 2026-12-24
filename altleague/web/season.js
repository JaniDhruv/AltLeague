"use strict";

// Every position outcome is scored by Python. Different sessions are independent.
const seasonLab = (() => {
  const codec = typeof module !== "undefined" ? require("./scenario-files.js") : scenarioFiles;
  const maxBytes = 32768;
  const key = race => race.raceId+"/"+race.session;
  function group(edits) {
    const indexed = new Map();
    for (const edit of edits) {
      const id = key(edit.race);
      if (indexed.has(id)) throw Error("One change per session. Remove the existing change first.");
      if (!Number.isInteger(edit.position) || !edit.race.outcomes[edit.position-1])
        throw Error("Choose a valid finishing position.");
      indexed.set(id,edit);
    }
    return indexed;
  }
  function encode(edits) {
    const entries = [...group(edits)].sort(([a],[b])=>a.localeCompare(b));
    if (!entries.length) throw Error("Add a change before exporting.");
    return JSON.stringify({seasonSchema:1,edits:entries.map(([,e])=>
      JSON.parse(codec.encode(e.race,e.position)))});
  }
  function decode(text,options) {
    if (new TextEncoder().encode(text).length>maxBytes) throw Error("File exceeds 32 KB.");
    const file=JSON.parse(text);
    if (file?.seasonSchema!==1 || Object.keys(file).length!==2 || !Array.isArray(file.edits) ||
        !file.edits.length || file.edits.length>options.length)
      throw Error("Choose a full-season JSON export.");
    const edits=file.edits.map(e=>codec.decode(JSON.stringify(e),options));
    group(edits);
    return edits;
  }
  // Compare points first, then counts of GP P1s, P2s, ... including non-scoring places.
  function rank(records, side) {
    const compareRecords=(a,b)=>{
      const difference=b[side+"Points"]-a[side+"Points"];
      if(difference) return difference;
      const x=a[side+"Places"], y=b[side+"Places"];
      for(let p=1;p<Math.max(x.length,y.length);p++) {
        const diff=(y[p]||0)-(x[p]||0);
        if(diff) return diff;
      }
      return 0;
    };
    records.sort(compareRecords);
    records.forEach((record,i)=>{
      const previous=records[i-1];
      const tied=i>0 && compareRecords(previous,record)===0;
      record[side+"Rank"]=tied ? previous[side+"Rank"] : i+1;
      record[side+"Tied"]=tied;
      if(tied) previous[side+"Tied"]=true;
    });
  }

  function table(weekends, field) {
    const participants=new Set(weekends.flatMap(s=>s.rows.map(r=>r[field])));
    const records=Array.from(participants,id=>{
      const record={id,beforePoints:0,afterPoints:0,beforePlaces:[],afterPlaces:[],timeline:[]};
      for(const session of weekends) {
        let before=0,after=0;
        const entries=session.rows.filter(r=>r[field]===id);
        for(const row of entries) {
          before+=row.points;
          after+=row.afterPoints;
          if(session.session!=="race") continue;
          for(const [counts,place] of [[record.beforePlaces,row.position],[record.afterPlaces,row.after]]) {
            if(Number.isInteger(place)) counts[place]=(counts[place]||0)+1;
          }
        }
        record.beforePoints+=before;
        record.afterPoints+=after;
        record.timeline.push({key:session.key,entered:entries.length>0,before,after,delta:after-before,
          actual:record.beforePoints,scenario:record.afterPoints});
      }
      record.delta=record.afterPoints-record.beforePoints;
      return record;
    });
    rank(records,"before");
    rank(records,"after");
    return records;
  }

  function compare(calendar,edits) {
    const pending=group(edits);
    const weekends=calendar.map(session=>{
      const edit=pending.get(session.key);
      pending.delete(session.key);
      const changes=edit?.race.outcomes[edit.position-1].race;
      const rows=session.rows.map(r=>{
        const change=changes?.find(c=>c.id===r.id);
        if(changes && !change) throw Error("Incomplete scenario field.");
        return {...r,after:change?.after??r.position,afterPoints:change?.afterPoints??r.points};
      });
      return {...session,rows};
    });
    if(pending.size) throw Error("Unknown session.");
    return {drivers:table(weekends,"id"),teams:table(weekends,"team")};
  }

  function presets(options) {
    const templates=[
      ["Dutch P4 + China P10", [["1140","lando-norris",4],["1127","fernando-alonso",10]]],
      ["Alonso in the points", [["1127","fernando-alonso",10],["1133","fernando-alonso",8]]],
      ["Antonelli top six", [["1132","kimi-antonelli",6],["1134","kimi-antonelli",6]]],
      ["Haas at the cutoff", [["1131","oliver-bearman",10],["1132","esteban-ocon",10]]]
    ];
    const available=[];
    for(const [name,requests] of templates){
      const edits=requests.map(([id,driver,position])=>({
        race:options.find(r=>r.session==="race" && r.raceId===id && r.driver===driver),
        position
      }));
      if(edits.every(e=>e.race?.outcomes[e.position-1])){
        group(edits);
        available.push({name,edits});
      }
    }
    return available;
  }

  return {maxBytes,key,group,encode,decode,compare,presets};
})();
if (typeof module !== "undefined") module.exports = seasonLab;
