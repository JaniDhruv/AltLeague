"use strict";

const scenarioFiles = (() => {
  const identity = ["schema","season","session","raceId","driver","snapshot","rules","engine"];
  const keys = [...identity, "position", "acknowledged"];
  const maxBytes = 4096;

  function checkPosition(race, position) {
    if (!Number.isInteger(position) || position < 1 || position > race.outcomes.length)
      throw Error("The finishing position is outside the eligible field.");
  }

  function encode(race, position) {
    checkPosition(race, position);
    const fields = Object.fromEntries(identity.map(key => [key, race[key]]));
    return JSON.stringify({...fields, position, acknowledged:true}, null, 2);
  }

  function decode(text, cases) {
    if (typeof text !== "string" || new TextEncoder().encode(text).length > maxBytes)
      throw Error("Scenario file exceeds 4 KB.");
    let input;
    try { input = JSON.parse(text); }
    catch { throw Error("Select a valid AltLeague JSON file."); }
    if (!input || typeof input !== "object" || Array.isArray(input) ||
        Object.keys(input).length !== keys.length || !keys.every(k => Object.hasOwn(input,k)) ||
        input.acknowledged !== true)
      throw Error("Expected one acknowledged AltLeague scenario with no extra fields.");
    const race = cases.find(c => identity.every(k => c[k] === input[k]));
    if (!race) throw Error("This scenario does not match an eligible event or this demo’s versions.");
    const position = input.position;
    checkPosition(race, position);
    return {race, position};
  }
  return {encode, decode, maxBytes};
})();

if (typeof module !== "undefined") module.exports = scenarioFiles;
