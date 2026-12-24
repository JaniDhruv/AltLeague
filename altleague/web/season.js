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
  return {maxBytes,key,group,encode,decode};
})();
if (typeof module !== "undefined") module.exports = seasonLab;
