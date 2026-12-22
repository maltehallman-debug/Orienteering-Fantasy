/* one entry per competition: results are stored per class ("Namn (H16)") and some organisers publish a race twice */
const compName = (n) =>
  n
    .replace(/ \([DH]\d+(?:-\d+)?[A-Z]*\)$/, "")
    .replace(/\s*\((lokal kopia|local copy)[^)]*\)?\s*$/i, "")
    .trim();
function comps(r) {
  if (D.rounds[r] && D.rounds[r].skip) return [];
  const m = new Map(),
    add = (name, date, tier, lr, eo, big, sz) => {
      const n = compName(name),
        k = n.toLowerCase() + "|" + date;
      const o = m.get(k);
      if (!o) m.set(k, { n, date, tier, lr: lr || 0, eo: eo || 0, big: big || 0, sz: sz || 0 });
      else {
        o.tier = Math.max(o.tier, tier);
        if (!o.lr && lr) o.lr = lr;
        if (!o.eo && eo) o.eo = eo;
        o.big = o.big || big || 0;
        o.sz = Math.max(o.sz, sz || 0);
      }
    };
  D.rounds[r].ev.forEach((ei) => {
    const e = D.events[ei];
    add(e.name, e.date, e.tier, e.lr, e.eo, 0, e.n || 0);
  });
  sched(r).forEach((u) => add(u.name, u.date, 1, u.lr, u.eo, u.big));
  return [...m.values()].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.n.localeCompare(b.n, "sv")));
}
const DAYS = ["söndag", "måndag", "tisdag", "onsdag", "torsdag", "fredag", "lördag"];
const dayName = (s) => DAYS[new Date(s + "T12:00:00Z").getUTCDay()];

/* ---------- orienteering maps as pictures: the photos on orientering.se, as real O-maps ----------
   Pieces of a real orienteering map (Järvafältet, 1:15 000, text removed) with a purple course drawn on top for each
   race. One seed picks the piece, the part of it shown and the course, so a race always gets the same picture. */
/* the legal pages: who is responsible for the data, and the date the terms and policy apply from */
const LEGAL_DATE = "3 december 2026";
const CONTROLLER = "Fantasy Orientering drivs av Malte Hallman som privatperson, och han är personuppgiftsansvarig.";
/* the official launch: the round of Sverigepremiären. The countdown runs to its start (Monday, when squads lock) */
const launchDates = () => {
  const ds = (D.launch && D.launch.dates) || [];
  if (!ds.length) return "";
  const a = ds[0],
    b = ds[ds.length - 1],
    [, ma] = a.split("-"),
    [, mb] = b.split("-");
  return a === b ? dshort(a) : ma === mb ? +a.split("-")[2] + "–" + dshort(b) : dshort(a) + " – " + dshort(b);
};
/* the day the game opens to everyone (until then: the closed beta) */
const PUBLIC_AT = "2027-03-01",
  PUBLIC_MS = Date.parse(PUBLIC_AT + "T00:00:00+01:00");
function launchTick() {
  /* the time left until the squads lock for the next round that is played, as a small clock with a lock in the top
     bar (6d 02:37:37); the hours only when there is less than a day left */
  const el = document.getElementById("hclock");
  if (!el) return;
  const now = Date.now();
  let ms = 0;
  let nr = -1;
  for (let i = 0; i < D.rounds.length; i++) {
    const rd = D.rounds[i];
    if (rd.skip || rd.wait) continue;
    const at = lockAt(i);
    if (at > now) {
      ms = at - now;
      nr = i;
      break;
    }
  }
  const lb = document.getElementById("tbLabel");
  /* before the public opening the clock counts to it */
  if (now < PUBLIC_MS && !/[?&]demo=live/.test(location.search) && !(nr >= 0 && D.rounds[nr].beta)) {
    ms = PUBLIC_MS - now;
    if (lb && lb.textContent !== "Spelet öppnar om") lb.textContent = "Spelet öppnar om";
    const d = Math.floor(ms / 864e5),
      p = (n) => String(n).padStart(2, "0"),
      txt = d
        ? `${d}d ${p(Math.floor(ms / 36e5) % 24)}:${p(Math.floor(ms / 6e4) % 60)}:${p(Math.floor(ms / 1e3) % 60)}`
        : `${p(Math.floor(ms / 36e5) % 24)}:${p(Math.floor(ms / 6e4) % 60)}:${p(Math.floor(ms / 1e3) % 60)}`;
    if (!el.firstChild)
      el.innerHTML =
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2.5" fill="currentColor"/><path d="M8 11V7.5a4 4 0 0 1 8 0V11"/></svg><span></span>';
    const s = el.querySelector("span");
    if (s.textContent !== txt) s.textContent = txt;
    el.setAttribute("aria-label", `${d} dagar tills spelet öppnar för alla den 1 mars`);
    el.title = "Tid kvar tills spelet öppnar för alla";
    el.hidden = false;
    return;
  }
  if (ms <= 0) {
    el.hidden = true;
    if (lb) lb.textContent = "Fantasy Orientering";
    return;
  }
  /* the label says what the clock counts to: the season's first round, or the next round's lock */
  if (lb) {
    const played = nr > LIVE && D.rounds.slice(LIVE, nr).some((x) => !x.skip && !x.wait && !x.beta);
    const t = nr >= 0 && D.rounds[nr].beta ? "Betarundan låses om" : nr >= LIVE && !played ? "Säsongen startar om" : "Laget låses om";
    if (lb.textContent !== t) lb.textContent = t;
  }
  const d = Math.floor(ms / 864e5),
    p = (n) => String(n).padStart(2, "0"),
    hms = `${p(Math.floor(ms / 36e5) % 24)}:${p(Math.floor(ms / 6e4) % 60)}:${p(Math.floor(ms / 1e3) % 60)}`,
    txt = d ? `${d}d ${hms}` : hms;
  if (!el.firstChild)
    el.innerHTML =
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2.5" fill="currentColor"/><path d="M8 11V7.5a4 4 0 0 1 8 0V11"/></svg><span></span>';
  const s = el.querySelector("span");
  if (s.textContent !== txt) s.textContent = txt;
  el.setAttribute("aria-label", `${d} dagar och ${Math.floor(ms / 36e5) % 24} timmar tills lagen låses`);
  el.title = "Tid kvar tills lagen låses";
  el.hidden = false;
}
setInterval(() => {
  if (!document.hidden) launchTick();
}, 1000);

/* entries (Eventor): which runners in the game have entered a race, and which races a runner has entered this week */
const ENT = D.entered || {};
/* Köp and Sälj are the same width: each holds both words, the other one hidden, so the wider decides */
const mkLbl = (t) => `<span class="mk-l"><span>${t}</span><span aria-hidden="true">${t === "Köp" ? "Sälj" : "Köp"}</span></span>`;
const entOf = (i, r) => {
  const rd = D.rounds[r];
  if (!rd) return [];
  const o = rd.only && rd.only.toLowerCase();
  return (ENT[i] || [])
    .map((k) => D.upcoming[k])
    .filter((u) => u && u.date >= rd.start && u.date <= rd.end && (!o || u.name.toLowerCase().includes(o)));
};
const _entN = new Map();
Object.values(ENT).forEach((a) => a.forEach((k) => _entN.set(k, (_entN.get(k) || 0) + 1)));
const entCount = (x) => {
  let n = 0;
  D.upcoming.forEach((u, k) => {
    if (u.date === x.date && compName(u.name).toLowerCase() === x.n.toLowerCase()) n += _entN.get(k) || 0;
  });
  return n;
};
const entTag = (i) => {
  const r = R(),
    e = r < E.R && !isFinal(r) ? entOf(i, r) : [];
  if (!e.length) return "";
  const t = "Anmäld: " + e.map((u) => compName(u.name) + " (" + dshort(u.date) + ")").join(", ");
  return `<span class="entered" title="${esc(t)}" aria-label="${esc(t)}" role="img">✓</span>`;
};
const skipNote = (r) => {
  const rd = D.rounds[r],
    nb = rd && rd.wait ? D.rounds.slice(r + 1).find((x) => !x.skip && !x.wait) : null;
  if (nb && nb.beta) {
    const u = sched(D.rounds.indexOf(nb)),
      ds = u.map((x) => x.date),
      dd = ds.length
        ? ds[0] === ds[ds.length - 1]
          ? dshort(ds[0])
          : +ds[0].split("-")[2] + "–" + dshort(ds[ds.length - 1])
        : dshort(nb.start) + " – " + dshort(nb.end);
    return `<div class="skipnote"><b>Uppehåll till nästa betatestrunda.</b> Nästa omgång är betatestrundan på ${esc(nb.only || "")} ${dd}, där bara de loppen räknas. Inga poäng räknas och byten är fria fram till dess.</div>`;
  }
  if (rd && rd.wait)
    return `<div class="skipnote"><b>Uppehåll till den officiella lanseringen.</b> Efter betatestrundan vilar spelet till lanseringen. Spelet öppnar för alla 1 mars, och nästa omgång är Sverigepremiären${D.launch && D.launch.dates ? " " + launchDates() : ""}. Inga poäng räknas och byten är fria fram till dess.</div>`;
  if (rd && rd.pending && !rd.skip && rd.big >= 2)
    return `<div class="skipnote ${rd.big >= 2 ? "ok" : ""}"><b>${rd.big >= 2 ? "Spelvecka" : "Kan hoppas över"}</b> · ${rd.big || 0} stor${rd.big === 1 ? "" : "a"} tävling${rd.big === 1 ? "" : "ar"} hittills (100+ deltagare och minst 5 topplöpare). Avgörs när omgången startar måndag ${dshort(rd.start)}.</div>`;
  return rd && rd.skip
    ? `<div class="skipnote"><b>Ingen spelvecka den här veckan.</b> ${rdName(rd)} har ${rd.big ? "bara en stor tävling" : "inga stora tävlingar"}, och en spelvecka behöver två. Inga poäng räknas, byten är fria och chips sparas.</div>`
    : "";
};
function weekList(r) {
  const c = comps(r),
    by = {};
  c.forEach((x) => {
    (by[x.date] = by[x.date] || []).push(x);
  });
  const rd = D.rounds[r],
    days = [];
  for (let t = Date.parse(rd.start + "T12:00:00Z"); t <= Date.parse(rd.end + "T12:00:00Z"); t += 864e5)
    days.push(new Date(t).toISOString().slice(0, 10));
  if (DX) return skipNote(r) + dxWeek(days, by);
  return `${skipNote(r)}<div class="wk">${days.map((d) => `<div class="wkd ${by[d] ? "" : "empty"}"><div class="wkh"><b>${((n) => n.charAt(0).toUpperCase() + n.slice(1))(dayName(d))}</b><span class="sub">${dshort(d)}</span></div>${by[d] ? by[d].map((x) => `<div class="wkr">${x.eo && EV_LINKS ? `<a href="https://eventor.orientering.se/Events/Show/${x.eo}" target="_blank" rel="noopener">${esc(x.n)}</a>` : x.lr ? `<a href="https://liveresultat.orientering.se/followfull.php?comp=${x.lr}" target="_blank" rel="noopener">${esc(x.n)}</a>` : `<span>${esc(x.n)}</span>`}${x.big ? `<span class="tag big">Stor</span>` : ""}${x.tier > 1 ? `<span class="tag w">×${x.tier}</span>` : ""}${entCount(x) ? `<span class="tag ent" title="Löpare i spelet som har anmält sig">${entCount(x)} anmälda</span>` : ""}</div>`).join("") : `<div class="sub">Inga lopp</div>`}</div>`).join("")}</div>`;
}

function weekSheet(r) {
  /* only this week and the ones ahead: weeks that are over are not shown */
  const lo = Math.min(R(), E.R - 1);
  if (r === undefined || r === null) r = R();
  r = Math.max(lo, Math.min(E.R - 1, r));
  const rd = D.rounds[r],
    n = comps(r).length;
  showSheet(
    "week",
    "Lopp i " + rdThe(rd),
    `<div class="hd"><div><span class="eyebrow">${rdName(rd)}</span><h2 style="margin:4px 0 0">${n ? n + " lopp" : rd.launch ? "Sverigepremiären" : "Inga lopp listade än"}</h2><div class="sub">${n || !rd.launch || !D.launch ? dshort(rd.start) + " – " + dshort(rd.end) : esc(launchDates()) + " · loppen listas när de är inlagda"}</div></div><button class="btn" data-close="1">Stäng</button></div>
   <div class="rnav" style="margin:14px 0"><button class="btn" data-week="${r - 1}" ${r <= lo ? "disabled" : ""}>Förra veckan</button><b>${r === R() ? "Den här omgången" : r === R() + 1 ? "Nästa omgång" : rdName(rd)}</b><button class="btn" data-week="${r + 1}" ${r >= E.R - 1 ? "disabled" : ""}>Nästa vecka</button></div>
   ${weekList(r)}
`,
  );
}
function raceTags(r) {
  if (D.rounds[r].skip) return `<span class="note">Ingen spelvecka, inga lopp räknas.</span>`;
  const c = comps(r);
  if (!c.length)
    return (
      `<button class="btn quiet wkbtn" data-week="${r}">Veckokalender ${goAr()}</button>` +
      `<span class="note">Inga lopp listade än. De dyker upp på liveresultat några dagar innan.</span>`
    );
  /* stages of one competition (O-Event dag 1, 2, 3; Kapr 52 - E1, E2; Novembertävlingarna, medel and lång) become one
     row: the part before ", " or " - " when two or more races of the week share it */
  const base = (n) => {
    const m = n.match(/^(.+?)(?:,\s| - )/);
    return m ? m[1].trim() : n;
  };
  const cnt = {};
  c.forEach((x) => {
    const k = base(x.n).toLowerCase();
    cnt[k] = (cnt[k] || 0) + 1;
  });
  const g = new Map();
  c.forEach((x) => {
    const k = cnt[base(x.n).toLowerCase()] > 1 ? base(x.n) : x.n,
      o = g.get(k.toLowerCase());
    const sz = x.sz || (x.big ? 400 : 0);
    if (!o) g.set(k.toLowerCase(), { n: k, d0: x.date, d1: x.date, tier: x.tier, sz });
    else {
      if (x.date < o.d0) o.d0 = x.date;
      if (x.date > o.d1) o.d1 = x.date;
      o.tier = Math.max(o.tier, x.tier);
      o.sz = Math.max(o.sz, sz);
    }
  });
  /* the five biggest (by field size; a race not run yet counts as big when it is), shown in date order */
  const all = [...g.values()],
    top = all
      .slice()
      .sort((a, b) => b.sz - a.sz || b.tier - a.tier)
      .slice(0, 5);
  const day = (d) => {
    const n = dayName(d);
    return n.charAt(0).toUpperCase() + n.slice(1, 3);
  };
  const when = (x) =>
    x.d0 === x.d1 ? `${day(x.d0)} ${dshort(x.d0)}` : `${day(x.d0)} ${+x.d0.slice(8)}–${day(x.d1).toLowerCase()} ${dshort(x.d1)}`;
  return (
    all
      .filter((x) => top.includes(x))
      .map(
        (x) =>
          `<span class="tag ${x.tier > 1 ? "w" : ""}"><span class="fx-n">${esc(x.n)}${x.tier > 1 ? `<i class="fx-x">×${x.tier}</i>` : ""}</span><span class="fx-d">${when(x)}</span></span>`,
      )
      .join("") +
    `<button class="btn quiet wkbtn" data-week="${r}">${all.length > 5 ? "Se alla " + c.length + " lopp" : "Veckokalender"} ${goAr()}</button>`
  );
}
