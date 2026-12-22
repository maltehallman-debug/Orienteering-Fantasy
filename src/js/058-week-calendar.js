/* ---------- the week calendar (a sheet; look in 170-week-calendar.css) ----------
   On top, on the map: the round, when it locks, and its seven days as a course, where each day with races is a control.
   Below: the races day by day, with the own runners who have entered, and the rounds that come next. */
const WK_LOCK =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2.5" fill="currentColor"/><path d="M8 11V7.5a4 4 0 0 1 8 0V11"/></svg>';
const wkCap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const stoDay = (ms) => new Date(ms).toLocaleDateString("sv-SE", { timeZone: "Europe/Stockholm" });
/* how long it is to the lock, in words */
function wkLeft(r) {
  const h = (lockAt(r) - Date.now()) / 36e5;
  if (h <= 0) return "Låst";
  const d = Math.round((Date.parse(stoDay(lockAt(r))) - Date.parse(stoDay(Date.now()))) / 864e5);
  return d > 1 ? "om " + d + " dagar" : d === 1 ? "i morgon" : h >= 1 ? "om " + Math.floor(h) + " tim" : "om " + Math.ceil(h * 60) + " min";
}
/* the days the week's races are on. The premiere's are known before its races are listed */
function wkDays(r) {
  const rd = D.rounds[r],
    c = comps(r);
  if (c.length) return [...new Set(c.map((x) => x.date))];
  return rd.launch && D.launch ? (D.launch.dates || []).filter((d) => d >= rd.start && d <= rd.end) : [];
}
/* who in the own team has entered a race */
const wkMine = (x, r) =>
  inUI() && plan.squad
    ? plan.squad.filter((i) => entOf(i, r).some((u) => u.date === x.date && compName(u.name).toLowerCase() === x.n.toLowerCase()))
    : [];
function wkRace(x, r) {
  const n = entCount(x),
    me = wkMine(x, r),
    pl = dxPlace(x.n),
    sub = [pl ? pl[1] : "", n ? n + " anmälda" : ""].filter(Boolean).join(" · "),
    name = x.lr
      ? `<a href="https://liveresultat.orientering.se/followfull.php?comp=${x.lr}" target="_blank" rel="noopener">${esc(x.n)} ↗</a>`
      : esc(x.n);
  return `<li class="wkc-r"><b>${name}${x.tier > 1 ? `<i class="wkc-x">×${x.tier}</i>` : ""}</b>${sub || x.big ? `<span class="wkc-s">${x.big ? `<i class="wkc-big">Stor tävling</i>` : ""}${sub}</span>` : ""}${
    me.length
      ? `<span class="wkc-me">${me
          .slice(0, 5)
          .map((i) => avatar(i, "sm"))
          .join("")}<span>${me.length === 1 ? esc(nameOf(me[0])) + " är anmäld" : me.length + " av dina är anmälda"}</span></span>`
      : ""
  }</li>`;
}
/* what a week without listed races says; a week that is not played has the tips instead */
function wkEmpty(r) {
  const rd = D.rounds[r];
  if (rd.skip) {
    if (!document.querySelector('#modal .sheet[data-key="week"]')) {
      tipNext("week");
      tipKeep("week");
    }
    return tips("week", "line");
  }
  return `<div class="wkc-no"><b>${rd.launch ? "Säsongen börjar här" : "Inga lopp än"}</b><span>${rd.launch ? "Loppen visas så fort de är inlagda." : "Loppen dyker upp här några dagar innan."}</span></div>`;
}
/* the next rounds that are played, whichever week is shown */
function wkNext(r) {
  const L = [];
  for (let q = R(); q < E.R && L.length < 5; q++) if (!D.rounds[q].skip) L.push(q);
  if (L.length < 2) return "";
  return `<h3 class="wkc-h">Kommande omgångar</h3><ol class="wkc-l">${L.map((q) => {
    const rd = D.rounds[q],
      n = comps(q).length;
    return `<li><button type="button" data-week="${q}" class="${q === r ? "on" : ""}" ${q === r ? 'aria-current="true"' : ""}><b>${rd.launch ? "Sverigepremiären" : rdName(rd)}</b><span>${rd.launch && D.launch ? launchDates() : dspan(rd.start, rd.end)}</span><em>${n ? n + " lopp" : ""}</em>${goAr()}</button></li>`;
  }).join("")}</ol>`;
}
function weekSheet(r) {
  /* only this week and the ones ahead: weeks that are over are not shown */
  const lo = Math.min(R(), E.R - 1);
  if (r === undefined || r === null) r = R();
  r = Math.max(lo, Math.min(E.R - 1, r));
  const rd = D.rounds[r],
    c = comps(r),
    on = wkDays(r),
    play = !rd.skip,
    lockD = play ? stoDay(lockAt(r)) : "",
    today = stoDay(Date.now()),
    days = [];
  for (let t = Date.parse(rd.start + "T12:00:00Z"); t <= Date.parse(rd.end + "T12:00:00Z"); t += 864e5)
    days.push(new Date(t).toISOString().slice(0, 10));
  const strip = days
      .map((d, k) => {
        const race = on.includes(d),
          n = c.filter((x) => x.date === d).length,
          lk = d === lockD,
          say = `${wkCap(dayName(d))} ${dshort(d)}${race ? ": " + (n ? n + " lopp" : "tävlingsdag") : ""}${lk ? ", laget låses" : ""}`,
          /* the line runs from the first control to the last one */
          leg = on.length && d > on[0] && d <= on[on.length - 1];
        return `<${n ? `button type="button" data-wkday="${d}"` : "div"} class="wkc-d ${race ? "race" : ""} ${lk ? "lock" : ""} ${d === today ? "now" : ""} ${leg ? "leg" : ""}" style="--i:${k}" aria-label="${say}"><i>${wkCap(dayName(d)).slice(0, 3)}</i><b>${+d.slice(8)}</b>${lk ? `<em>${WK_LOCK}</em>` : ""}</${n ? "button" : "div"}>`;
      })
      .join(""),
    list = [...new Set(c.map((x) => x.date))]
      .map(
        (d) =>
          `<section class="wkc-day" id="wkd-${d}"><div class="wkc-date"><i>${wkCap(dayName(d)).slice(0, 3)}</i><b>${+d.slice(8)}</b><i>${dshort(d).replace(/^\d+\s*/, "")}</i></div><ul>${c
            .filter((x) => x.date === d)
            .map((x) => wkRace(x, r))
            .join("")}</ul></section>`,
      )
      .join("");
  showSheet(
    "week",
    "Veckokalender, " + rdThe(rd),
    `<div class="wkc"><header class="wkc-top"><div class="hd"><span class="wkc-k">${r === R() ? "Den här omgången" : "Veckokalender"}</span><button class="btn" data-close="1">Stäng</button></div>
   <div class="wkc-nav"><button type="button" class="wkc-a" data-week="${r - 1}" aria-label="Förra veckan" ${r <= lo ? "disabled" : ""}>←</button><div><h2>${rd.launch ? "Sverigepremiären" : rdName(rd)}</h2><span>${dspan(rd.start, rd.end)}</span></div><button type="button" class="wkc-a" data-week="${r + 1}" aria-label="Nästa vecka" ${r >= E.R - 1 ? "disabled" : ""}>→</button></div>
   <div class="wkc-c">${strip}</div>
   ${play ? `<p class="wkc-lk">${WK_LOCK}<span>${hasStarted(r) ? "Lagen är låsta" : `Laget låses ${lockText(r).replace(/ \d+ \S+ kl/, " kl")} <b>${wkLeft(r)}</b>`}</span></p>` : ""}</header>
   ${c.length ? list : wkEmpty(r)}
   ${wkNext(r)}</div>`,
  );
}
/* a day pressed in the course: its races come into view and light up */
function wkShow(d) {
  const e = document.getElementById("wkd-" + d);
  if (!e) return;
  e.scrollIntoView({ block: "center", behavior: RM ? "auto" : "smooth" });
  e.classList.remove("hit");
  void e.offsetWidth;
  e.classList.add("hit");
}
