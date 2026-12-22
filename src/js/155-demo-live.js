/* ?demo=live: a made-up team and league on a live round, a bar on top that says so, nothing saved */
/* the demo's sign-out: the same live week, seen by a visitor */
function demoOut() {
  dbOk = false;
  cloud.uid = null;
  resetLocal();
  myLgn = {};
  lgOpen = null;
  const b = document.querySelector(".demobar-out");
  if (b) b.textContent = "Logga in";
  document.documentElement.classList.remove("gated");
  if (tab !== "home")
    nav(() => {
      tab = "home";
    });
  else render();
}
function demoLive() {
  dbOk = true;
  cloud.uid = "me";
  mgrName = "Du";
  myTeam = "Ditt lag";
  const r = LIVE,
    raced = [...Array(E.N).keys()].filter((i) => D.runners[i].p && E.starts[r][i] > 0).sort((a, b) => E.pts[r][b] - E.pts[r][a]);
  const team = (seed) => {
    const sq = [],
      cc = {};
    let cost = 0;
    const pool = raced.slice(seed * 3).concat([...Array(E.N).keys()].filter((i) => D.runners[i].p));
    for (const i of pool) {
      if (sq.length >= D.squad) break;
      if (sq.includes(i)) continue;
      const c = D.runners[i].c;
      if ((cc[c] || 0) >= D.clubMax) continue;
      const p = E.price(i, r);
      if (cost + p > D.budget - (D.squad - 1 - sq.length) * 25) continue;
      sq.push(i);
      cc[c] = (cc[c] || 0) + 1;
      cost += p;
    }
    return sq;
  };
  /* the demo's next week falls in the winter pause in the real calendar: make it an ordinary game week, with the
     season opener's races as the example, so the team page has races and the chips can be picked */
  const nx = D.rounds[r + 1];
  if (nx && (nx.skip || nx.wait)) {
    nx.skip = 0;
    nx.wait = 0;
    nx.final = 0;
    nx.forced = "on";
    if (nx.no == null && D.rounds[r].no != null) nx.no = D.rounds[r].no + 1;
    const day = (k) => {
        const d = new Date(nx.start + "T12:00:00Z");
        d.setUTCDate(d.getUTCDate() + k);
        return d.toISOString().slice(0, 10);
      },
      nm = (D.launch && D.launch.name) || "Sverigepremiären";
    nx.lock = day(3) + "T20:00:00+01:00";
    D.upcoming = D.upcoming
      .filter((u) => u.date < nx.start || u.date > nx.end)
      .concat(
        [
          [4, "medeldistans"],
          [5, "långdistans"],
          [6, "sprint"],
        ].map(([k, x]) => ({ name: nm + ", " + x, date: day(k), big: 1 })),
      );
  }
  const mine = team(1);
  picks = {};
  picks[r] = { squad: mine, captain: mine[0], chip: null };
  state = E.newState(LIVE);
  liveSync();
  const people = [
    ["me", "Ditt lag", "Du", 1, null],
    ["b", "Kurvlinjen FC", "Ella", 0, null],
    ["c", "Vägvalet", "Hugo", 3, "tc"],
    ["d", "Höjdkurvan", "Saga", 5, null],
    ["e", "Felstämplarna", "Oskar", 8, null],
  ];
  const rows = people.map(([id, tm, mgr, seed, chip]) => {
    const sq = id === "me" ? mine : team(seed),
      pk = {};
    pk[r] = { squad: sq, captain: sq[0], chip };
    const sim = E.season(pk, LIVE, r),
      by = {};
    sim.rounds.forEach((x) => (by[x.round] = x));
    return { id, name: tm, mgr, team: tm, av: null, sim, by, total: sim.state.total };
  });
  myLeagues = ["DEMO-LIGA"];
  myLgn = { "DEMO-LIGA": "Demoligan" };
  leagueRows["DEMO-LIGA"] = rows;
  leagueRows.GLOBAL = rows.slice();
  const old = document.querySelector(".demobar");
  if (old) old.remove();
  const bar = document.createElement("div");
  bar.className = "demobar";
  bar.innerHTML =
    '<b>Demo</b><span class="db-l">Lördag kväll i en livevecka. Laget och ligan är påhittade, inget sparas.</span><span class="db-s">Inget sparas</span><button type="button" class="demobar-out">Logga ut</button><a href="/">Avsluta</a><button type="button" class="demobar-x" aria-label="Stäng rutan">×</button>';
  bar.querySelector(".demobar-x").onclick = () => {
    bar.remove();
    document.documentElement.style.setProperty("--dbh", "0px");
  };
  /* see the live week as a visitor who is not signed in, and back */
  bar.querySelector(".demobar-out").onclick = () => {
    if (dbOk) demoOut();
    else {
      demoLive();
      if (tab !== "home")
        nav(() => {
          tab = "home";
        });
    }
  };
  document.body.prepend(bar);
  const dbh = () => {
    if (bar.isConnected) document.documentElement.style.setProperty("--dbh", bar.offsetHeight + "px");
  };
  dbh();
  addEventListener("resize", dbh, { passive: true });
  render();
}
