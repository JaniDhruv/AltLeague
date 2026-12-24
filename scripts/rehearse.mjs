// Local integration check. Run after python -m altleague.demo.
import {execFileSync} from "node:child_process";
import {readFileSync, writeFileSync} from "node:fs";
import {resolve} from "node:path";
import {pathToFileURL} from "node:url";

async function journey(expected) {
  const byId = id => document.getElementById(id);
  function check(ok, message) {
    if (!ok) throw Error(message);
  }
  function choose(id, value) {
    byId(id).value = value;
    byId(id).dispatchEvent(new Event("change"));
  }
  function view(name, length) {
    document.querySelector('[data-view="' + name + '"]').click();
    check(byId("body").rows.length === length, name + " table incomplete");
  }
  function verifyComparison() {
    view("race", 20);
    check(byId("metrics").textContent.includes("435"), "driver total");
    check(byId("metrics").textContent.includes("845"), "constructor total");
    check(byId("cutoff").textContent.includes("Ocon"), "cutoff loss");
    const outcome = active;
    check(outcome.race.map(r => r.car).join() === [...expected.classified, ...expected.nc].join(),
      "reclassified field");
    for (const row of outcome.race) {
      check(row.delta === (expected.driverDeltaByCar[row.car] ?? 0), "driver " + row.id);
      check(outcome.drivers.find(d => d.id === row.id).delta === row.delta, "season " + row.id);
    }
    view("drivers", 21);
    view("teams", 10);
    for (const row of outcome.teams) {
      check(row.delta === (expected.constructorDelta[row.id] ?? 0), "team " + row.id);
    }
  }
  async function upload(text, id="file") {
    const files = new DataTransfer();
    files.items.add(new File([text], "demo.json", {type:"application/json"}));
    byId(id).files = files.files;
    await byId(id).onchange();
  }
  try {
    choose("season", "2025");
    choose("driver", "lando-norris");
    choose("event", "1140");
    const baseline = byId("body").innerHTML;
    check(!byId("controls").checkValidity(), "confirmation missing");
    byId("ack").click();
    byId("position").value = "19";
    check(!byId("controls").checkValidity(), "P19 accepted");
    byId("position").value = "4";
    byId("run").click();
    verifyComparison();

    // Read the actual export Blob without writing to the user's Downloads folder.
    let saved;
    const original = HTMLAnchorElement.prototype.click;
    HTMLAnchorElement.prototype.click = function() {
      saved = fetch(this.href).then(response => response.text());
    };
    byId("save").click();
    HTMLAnchorElement.prototype.click = original;
    const text = await saved;
    check(JSON.parse(text).position === 4, "export");
    byId("reset").click();
    check(byId("body").innerHTML === baseline && !byId("ack").checked, "baseline changed");
    choose("driver", "fernando-alonso");
    check(byId("event").options.length === 2, "driver selection");
    await upload(text);
    check(byId("status").textContent.includes("Imported"), "import");
    verifyComparison();
    await upload('{"season":2024}');
    check(byId("error").textContent && byId("metrics").textContent.includes("435"), "invalid import");
    byId("reset").click();
    check(byId("body").innerHTML === baseline, "reset after import");
    byId("seasonMode").click();
    const switchView = name => document.querySelector('[data-season="'+name+'"]').click();
    const board = byId("seasonBody");
    let count=0;
    for(const option of byId("weekend").options){
      choose("weekend",option.value);
      count+=board.rows.length;
    }
    check(count===600 && byId("weekend").options.length===30,"calendar");
    byId("templates").open=true;
    choose("template","0");
    check(!byId("presetForm").checkValidity(),"preset confirmation");
    byId("finish0").value="3";
    byId("finish0").dispatchEvent(new Event("input"));
    check(byId("seasonSave").disabled,"preview applied too early");
    byId("presetAck").click();
    byId("presetForm").requestSubmit();
    check(board.rows.length===21 && board.rows[0].cells[4].textContent==="438","edited preset");
    const expectedDrivers=board.innerHTML;
    switchView("teams");
    check(board.rows.length===10 && board.rows[0].cells[4].textContent==="848","team total");
    const expectedTeams=board.innerHTML;
    switchView("timeline");
    choose("track","drivers/fernando-alonso");
    check(board.rows.length===30 && board.rows[29].cells[5].textContent==="55","combined Alonso total");
    const timeline=board.innerHTML;
    HTMLAnchorElement.prototype.click=function(){
      saved=fetch(this.href).then(response=>response.text());
    };
    byId("seasonSave").click();
    HTMLAnchorElement.prototype.click=original;
    const seasonText=await saved;
    check(JSON.parse(seasonText).edits.length===2,"season export");
    byId("changes").querySelector("button[aria-label]").click();
    check(board.rows[29].cells[5].textContent==="57","individual reset");
    byId("seasonReset").click();
    check(byId("seasonSave").disabled,"full reset");
    await upload(seasonText,"seasonFile");
    for(const [name,html] of [["drivers",expectedDrivers],["teams",expectedTeams],["timeline",timeline]]){
      switchView(name);
      check(board.innerHTML===html,"season round trip "+name);
    }
    switchView("ceilings");
    check(board.rows[0].cells[4].textContent==="623","driver ceiling");
    choose("ceilingType","teams");
    check(board.rows[0].cells[4].textContent==="1079","team ceiling");
    document.title = "DEMO_PASS";
  } catch (error) {
    document.title = "DEMO_FAIL " + error.message;
  }
}

const browser = process.env.CHROME_PATH || "C:/Program Files/Google/Chrome/Application/chrome.exe";
const html = readFileSync("data/normalized/altleague.html", "utf8");
const oracle = JSON.parse(readFileSync("docs/data-audit/2025-acceptance.json", "utf8"));
const dutch = oracle.replacements.find(r => r.raceId === "1140" && r.position === 4);
const testPage = resolve("data/normalized/rehearsal.html");
const script = "<script>(" + journey.toString() + ")(" + JSON.stringify(dutch) + ")</script>";
writeFileSync(testPage, html.replace("</body>", () => script + "</body>"));
const output = execFileSync(browser, [
  "--headless=new", "--no-first-run", "--disable-background-networking",
  "--virtual-time-budget=5000", "--dump-dom", pathToFileURL(testPage).href,
], {encoding:"utf8", maxBuffer:8_000_000, timeout:30000, windowsHide:true});
const title = output.match(/<title>(.*?)<\/title>/)?.[1];
if (title !== "DEMO_PASS") throw Error(title || "Browser did not finish the rehearsal");
console.log("PASS: single race, calendar, editable preset, both titles, running totals, resets, ceilings and JSON round trips.");
