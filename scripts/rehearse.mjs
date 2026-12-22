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
  async function upload(text) {
    const files = new DataTransfer();
    files.items.add(new File([text], "demo.json", {type:"application/json"}));
    byId("file").files = files.files;
    await byId("file").onchange();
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
console.log("PASS: Dutch GP P4, all driver and constructor deltas, reset, JSON round trip and invalid import.");
