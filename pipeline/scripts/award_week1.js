// Gives the "Vann vecka 1" badge to the manager(s) with the most points in the first real game week (the round
// marked launch), once that week is final and three days have passed since it ended. Reads the public squads,
// scores them with the same engine as the page and sends the winners to award_week1(), which only ever awards once.
const path = require("path");
const { KEY, loadGame, toPick, select, rpc } = require("./supabase.js");
const S = process.argv[2] || path.join(__dirname, "..");
const DRY = process.argv.includes("--dry");
(async () => {
  if (!KEY && !DRY) return console.log("week 1 medal: no key, skipped");
  const { D, E, index } = loadGame(S);
  const L = D.rounds.findIndex((r) => r.launch);
  if (L < 0) return console.log("week 1 medal: no launch round");
  const rd = D.rounds[L],
    end = new Date(rd.end + "T23:59:59+01:00");
  if (!rd.final || Date.now() < end.getTime() + 3 * 864e5) return console.log("week 1 medal: week not final yet");
  const res = await select(`squads?select=user_id,squad,captain,chip&round=eq.${L}`);
  if (!res.ok) return console.log("week 1 medal: squads not read", res.status);
  const rows = await res.json();
  let best = 0,
    win = [];
  for (const q of rows) {
    const pick = toPick(q, index);
    if (!pick) continue;
    let t = 0;
    try {
      const o = E.season({ [L]: pick }, L, L);
      t = o.rounds[0] ? o.rounds[0].total : 0;
    } catch (e) {
      continue;
    }
    if (t > best) {
      best = t;
      win = [q.user_id];
    } else if (t === best && t > 0) win.push(q.user_id);
  }
  console.log("week 1 medal:", rows.length, "squads, top", best, "by", win.length);
  if (!win.length || best <= 0 || DRY) return;
  const r = await rpc("award_week1", { uids: win, note: `${best} poäng i ${rd.name || "Sverigepremiären"}` });
  console.log("week 1 medal:", r.ok ? "awarded " + (await r.text()) : "refused " + r.status);
})().catch((e) => console.log("week 1 medal: failed", e.name));
