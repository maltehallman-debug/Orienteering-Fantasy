// What the nightly Node scripts share: the public database address, the scoring engine and the game data.
// ROUND_SYNC_KEY comes from the environment and is only ever sent in a request body, never printed.
const fs = require("fs"),
  path = require("path");
const { makeEngine } = require("../../src/engine.js");
const SB_URL = "https://hjpfmubvpvftxyyemltn.supabase.co",
  SB_KEY = "sb_publishable_Ent2RuVrh-iKyjT1or8gOw_UFdZ74ch"; // the page's public key
const KEY = (process.env.ROUND_SYNC_KEY || "").trim();
const HEADERS = { apikey: SB_KEY, Authorization: "Bearer " + SB_KEY, "Content-Type": "application/json" };

/** The game data as built, the engine running on it, and runner id -> index (old ids included). */
function loadGame(dir) {
  const D = JSON.parse(fs.readFileSync(path.join(dir, "build/data.json"), "utf8"));
  const index = new Map(D.runners.map((r, i) => [r.id, i]));
  Object.entries(D.alias || {}).forEach(([k, i]) => {
    if (!index.has(k)) index.set(k, i);
  });
  return { D, E: makeEngine(D), index };
}
/** A squad row from the database as a pick for E.season, or null when a runner is unknown. */
function toPick(row, index) {
  const squad = (row.squad || []).map((x) => index.get(x));
  if (!squad.length || squad.includes(undefined)) return null;
  const cap = index.get(row.captain);
  return { squad, captain: cap === undefined ? squad[0] : cap, chip: row.chip || null };
}
const select = (query) => fetch(`${SB_URL}/rest/v1/${query}`, { headers: HEADERS });
/** Calls a database function; the key goes along as k. */
const rpc = (name, args) =>
  fetch(`${SB_URL}/rest/v1/rpc/${name}`, { method: "POST", headers: HEADERS, body: JSON.stringify({ k: KEY, ...args }) });

module.exports = { KEY, loadGame, toPick, select, rpc };
