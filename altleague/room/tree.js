const root = {parent:-1,edits:[],scheme:"normal",points:[],label:"History"};
const timelines = [root];
let branchIndex = 0, category = "drivers";

function child(parent,index,position,scheme,points) {
  const source = timelines[parent];
  if (!Number.isInteger(parent) || !source) throw Error("Unknown parent.");
  if (index!==null) {
    const race = cases[index];
    if (!Number.isInteger(index) || !race) throw Error("Choose a retirement.");
    if (source.edits.some(e=>e.race.round===race.round)) throw Error("This round already has an edit. Choose an earlier branch or a different race.");
    const edits = [...source.edits,{race,position}];
    seasonLab.group(edits);
    return {...source,parent,edits,index,position,label:"R"+race.round+" · "+race.code+" P"+position};
  }
  const labels = {normal:"2025 points",double:"Double finale",all:"20 to 1",custom:"Custom"};
  if (!Object.hasOwn(labels,scheme) || typeof scheme!=="string") throw Error("Invalid scoring.");
  if (scheme==="custom" && (!Array.isArray(points) || !points.length || points.length>20 ||
      points.some((p,i)=>!Number.isInteger(p) || p<0 || p>999 || (i && p>points[i-1])))) {
    throw Error("Enter 1–20 scores from 0 to 999 in descending order.");
  }
  return {parent,index:null,edits:source.edits,scheme,points:scheme==="custom"?points:[],label:labels[scheme]};
}
const savedTree = readLocal("timelines",[]);
if (Array.isArray(savedTree)) {
  for (const args of savedTree) {
    try { timelines.push(child(...args)); } catch { break; }
  }
}
function addNode(...args) {
  try {
    timelines.push(child(branchIndex,...args));
    branchIndex = timelines.length-1;
    saveLocal("timelines",timelines.slice(1).map(b=>[b.parent,b.index,b.position,b.scheme,b.points]));
    drawTree();
  } catch(error) { $("warning").textContent = error.message; }
}

// Rescore the complete post-edit order. Keep the verified Core rank and countback routine.
function resolve(node,round,kind) {
  const calendar = sessions.filter(s=>s.round<=round);
  const edits = node.edits.filter(e=>e.race.round<=round);
  if(node.scheme==="normal") return seasonLab.compare(calendar,edits)[kind];
  const changes = seasonLab.group(edits);
  const modified = calendar.map(s=>{
    if(s.session!=="race") return s;
    const edit = changes.get(s.key);
    const order = edit?.race.outcomes[edit.position-1].race;
    return {...s,rows:s.rows.map(row=>{
      const update = order?.find(r=>r.id===row.id);
      const position = update?.after ?? row.position;
      const historicalScale = update?.afterPoints ?? row.points;
      const points = !Number.isInteger(position) ? 0 : node.scheme==="all" ? 21-position :
        node.scheme==="double" ? historicalScale*(s.round===24 ? 2 : 1) : node.points[position-1] ?? 0;
      return {...row,position,points};
    })};
  });
  const before = seasonLab.compare(calendar,[])[kind];
  return seasonLab.compare(modified,[])[kind].map(record=>{
    const real = before.find(r=>r.id===record.id);
    return {...record,beforeRank:real.beforeRank,beforeTied:real.beforeTied,beforePoints:real.beforePoints,
      delta:record.afterPoints-real.beforePoints};
  });
}
function compareTree() {
  const node = timelines[branchIndex], round = +$("cutoff").value;
  $("through").textContent = short(races[round-1]);
  $("treeName").textContent = branchIndex ? "Timeline "+branchIndex : "History";
  $("driverView").setAttribute("aria-pressed",category==="drivers");
  $("teamView").setAttribute("aria-pressed",category==="teams");
  const rows = resolve(node,round,category);
  $("path").textContent = [node.scheme==="custom" ? "GP points · "+node.points.join(" / ") :
    $("scheme").querySelector('[value="'+node.scheme+'"]').textContent,
    ...node.edits.map(e=>short(races[e.race.round-1])+" · "+e.race.code+" P"+e.position+
      (e.race.round>round?" (upcoming)":""))].join("  /  ");
  $("parallel").innerHTML = (round===24 ? "<h3>"+titleReason(rows)+"</h3>" : "") + split(rows);
}
function drawTree() {
  $("warning").textContent = "";
  const node = timelines[branchIndex];
  $("scheme").value = node.scheme;
  $("customPoints").hidden = node.scheme!=="custom";
  if(node.points.length) $("points").value = node.points.join(", ");
  $("branches").innerHTML = timelines.map((entry,i)=>`<button class="ghost" data-id="${i}"
    aria-pressed="${i===branchIndex}">${i ? (entry.parent||"Root")+" → "+i+" / " : ""}${entry.label}</button>`).join("");
  compareTree();
}
$("branches").onclick = e=>{
  if(!e.target.dataset.id) return;
  branchIndex = +e.target.dataset.id;
  drawTree();
};
setCases($("change"));
$("change").onchange = ()=>setPositions($("assumed"),$("change").value);
$("change").onchange();
$("fork").onclick = ()=>addNode(+$("change").value,+$("assumed").value);
$("scheme").onchange = ()=>$("customPoints").hidden = $("scheme").value!=="custom";
$("applyRules").onclick = ()=>addNode(null,null,$("scheme").value,
  $("points").value.split(",").map(s=>/^\d+$/.test(s.trim()) ? Number(s) : NaN));
$("cutoff").oninput = compareTree;
$("driverView").onclick = ()=>{ category="drivers";compareTree(); };
$("teamView").onclick = ()=>{ category="teams";compareTree(); };
$("tree").onclick = ()=>{ studio("tree"); drawTree(); };
