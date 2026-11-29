// Gives the "Vann vecka 1" badge to the manager(s) with the most points in the first real game week (the round
// marked launch), once that week is final and three days have passed since it ended. Reads the public squads,
// scores them with the same engine as the page and sends the winners to award_week1(), which only ever awards once.
// ROUND_SYNC_KEY comes from the environment and is only sent in the request body, never printed.
const fs = require("fs"), vm = require("vm"), path = require("path");
const S = process.argv[2] || path.join(__dirname, "..");
const KEY = (process.env.ROUND_SYNC_KEY || "").trim();
const DRY = process.argv.includes("--dry");
const SB_URL = "https://hjpfmubvpvftxyyemltn.supabase.co", SB_KEY = "sb_publishable_Ent2RuVrh-iKyjT1or8gOw_UFdZ74ch";
const H = { apikey: SB_KEY, Authorization: "Bearer " + SB_KEY, "Content-Type": "application/json" };
(async () => {
  if (!KEY && !DRY) return console.log("week 1 medal: no key, skipped");
  const D = JSON.parse(fs.readFileSync(path.join(S, "build/data.json"), "utf8"));
  const L = D.rounds.findIndex(r => r.launch); if (L < 0) return console.log("week 1 medal: no launch round");
  const rd = D.rounds[L], end = new Date(rd.end + "T23:59:59+01:00");
  if (!rd.final || Date.now() < end.getTime() + 3 * 864e5) return console.log("week 1 medal: week not final yet");
  const ctx = {}; vm.createContext(ctx); vm.runInContext(fs.readFileSync(path.join(S, "build/engine.js"), "utf8") + ";this.makeEngine=makeEngine;", ctx);
  const E = ctx.makeEngine(D);
  const RI = new Map(D.runners.map((r, i) => [r.id, i])); Object.entries(D.alias || {}).forEach(([k, i]) => { if (!RI.has(k)) RI.set(k, i) });
  const res = await fetch(`${SB_URL}/rest/v1/squads?select=user_id,squad,captain,chip&round=eq.${L}`, { headers: H });
  if (!res.ok) return console.log("week 1 medal: squads not read", res.status);
  const rows = await res.json(); let best = 0, win = [];
  for (const q of rows) {
    const sq = (q.squad || []).map(x => RI.get(x)); if (!sq.length || sq.some(x => x === undefined)) continue;
    const cap = RI.get(q.captain); let t = 0;
    try { const o = E.season({ [L]: { squad: sq, captain: cap === undefined ? sq[0] : cap, chip: q.chip || null } }, L, L); t = o.rounds[0] ? o.rounds[0].total : 0 } catch (e) { continue }
    if (t > best) { best = t; win = [q.user_id] } else if (t === best && t > 0) win.push(q.user_id);
  }
  console.log("week 1 medal:", rows.length, "squads, top", best, "by", win.length);
  if (!win.length || best <= 0 || DRY) return;
  const r = await fetch(`${SB_URL}/rest/v1/rpc/award_week1`, { method: "POST", headers: H, body: JSON.stringify({ k: KEY, uids: win, note: `${best} poäng i ${rd.name || "Sverigepremiären"}` }) });
  console.log("week 1 medal:", r.ok ? "awarded " + (await r.text()) : "refused " + r.status);
})().catch(e => console.log("week 1 medal: failed", e.name));
