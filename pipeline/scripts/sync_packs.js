// Challenges and packs: sends config/packs.json, the rarity pool and every manager's challenge progress to the
// database (px_sync). The database creates a pack when a period's goal is reached, once per challenge and period,
// and only while "enabled" is true in the config; the card in a pack is drawn by the database when it is opened.
// Usage: node sync_packs.js <pipeline dir> [--dry]
const fs = require("fs"),
  path = require("path");
const { KEY, loadGame, toPick, rpc } = require("./supabase.js");
const S = process.argv[2] || path.join(__dirname, ".."),
  DRY = process.argv.includes("--dry");
(async () => {
  if (!KEY && !DRY) return console.log("packs: no key, skipped");
  const C = JSON.parse(fs.readFileSync(path.join(S, "config/packs.json"), "utf8"));
  const { D, E, index } = loadGame(S),
    L0 = D.liveStart || 0;
  // the pool: everyone in the game, by price; the dearest are the rarest
  const last = D.prices[D.prices.length - 1],
    P = C.pool;
  const ids = D.runners
    .map((r, i) => i)
    .filter((i) => D.runners[i].p)
    .sort((a, b) => last[b] - last[a]);
  const pool = ids.map((i, n) => ({
    k: D.runners[i].id,
    r:
      n < P.legendarisk
        ? "legendarisk"
        : n < P.legendarisk + P.episk
          ? "episk"
          : n < P.legendarisk + P.episk + P.sallsynt
            ? "sallsynt"
            : "vanlig",
  }));
  // the rounds that count: live, finished, not skipped
  const done = D.rounds.map((r, i) => i >= L0 && r.final && !r.skip && r.ev.length > 0);
  // periods count played rounds only: a skipped week is not part of any period, so there is no clock to beat
  const played = D.rounds.map((r, i) => i).filter((i) => i >= L0 && !D.rounds[i].skip),
    pos = new Map(played.map((r, k) => [r, k]));
  const best = Array.from({ length: E.R }, () => new Map());
  D.rounds.forEach((rd, r) =>
    rd.ev.forEach((e) =>
      D.res[e].forEach((x) => {
        if (x[2] === 1) best[r].set(x[0], (best[r].get(x[0]) || 0) + 1);
      }),
    ),
  );
  let rows = [];
  if (KEY) {
    // locked squads only, read with the key (squads are otherwise private to their league)
    const res = await rpc("px_squads", { from_round: L0 });
    if (res.ok) rows = await res.json();
    else console.log("packs: squads not read", res.status);
  }
  const by = new Map();
  rows.forEach((q) => {
    if (!by.has(q.user_id)) by.set(q.user_id, {});
    by.get(q.user_id)[q.round] = q;
  });
  const progress = [],
    upto = Math.max(L0, done.lastIndexOf(true));
  for (const [uid, qs] of by) {
    const picks = {};
    for (const [r, q] of Object.entries(qs)) {
      const pick = toPick(q, index);
      if (pick) picks[r] = pick;
    }
    let o;
    try {
      o = E.season(picks, L0, upto);
    } catch (e) {
      continue;
    }
    // one line per finished round: what each kind of challenge looks at
    const wk = new Map();
    for (const x of o.rounds) {
      if (!done[x.round]) continue;
      const r = x.round,
        rs = x.rows;
      wk.set(r, {
        team: x.total / 10,
        captain: x.capLive == null ? 0 : E.pts[r][x.capLive] / 10,
        bargain: rs.map((y) => y.i),
        wins: rs.reduce((a, y) => a + (best[r].get(y.i) || 0), 0),
        allscore: rs.filter((y) => y.starts > 0 && E.pts[r][y.i] >= 50).length,
      });
    }
    for (const c of C.challenges) {
      const per = new Map();
      for (const [r, w] of wk) {
        if (!pos.has(r)) continue;
        const p = Math.floor(pos.get(r) / c.weeks);
        if (!per.has(p)) per.set(p, []);
        per.get(p).push([r, w]);
      }
      for (const [p, l] of per) {
        l.sort((a, b) => a[0] - b[0]);
        let v = 0,
          g = c.goal;
        if (c.kind === "team") v = Math.max(...l.map(([, w]) => w.team));
        else if (c.kind === "captain") v = Math.max(...l.map(([, w]) => w.captain));
        else if (c.kind === "bargain")
          v = Math.max(0, ...l.flatMap(([r, w]) => w.bargain.filter((i) => E.price(i, r) <= c.maxPrice).map((i) => E.pts[r][i] / 10)));
        else if (c.kind === "wins") v = l.reduce((a, [, w]) => a + w.wins, 0);
        else if (c.kind === "total") v = l.reduce((a, [, w]) => a + w.team, 0);
        else if (c.kind === "allscore") v = Math.max(...l.map(([, w]) => w.allscore));
        else if (c.kind === "streak") {
          // played rounds in a row from the period's first, each with at least goal points
          g = c.weeks;
          for (const r of played.slice(p * c.weeks, (p + 1) * c.weeks)) {
            const w = wk.get(r);
            if (!w || w.team < c.goal) break;
            v++;
          }
        }
        progress.push({ u: uid, c: c.id, p, v: Math.round(v * 10) / 10, g });
      }
    }
  }
  const won = progress.filter((x) => x.v >= x.g).length;
  console.log("packs:", by.size, "managers,", progress.length, "progress rows,", won, "goals reached,", C.enabled ? "on" : "off");
  if (DRY) return;
  const r = await rpc("px_sync", { cfg: C, pool, progress });
  console.log("packs:", r.ok ? "synced, new packs " + (await r.text()) : "refused " + r.status);
})().catch((e) => console.log("packs: failed", e && e.name));
