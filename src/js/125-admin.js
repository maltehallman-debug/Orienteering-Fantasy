/* admins: add or remove competitions and force game weeks on or off (applied by the nightly data refresh) */
let ovr = [],
  ovrMsg = "",
  ovrBusy = false,
  ovrAdd = "",
  applyMsg = "",
  applyBusy = false;
/* names everyone can see: the same check as the database's name_ok(), so the page can say no before saving */
const BADW = /(fitta|fittor|knull|fuck|cunt|nigg|whore|slut|pussy|penis|vagina|porn|våldt|hitler|nazi|bitch)/,
  BADS = /(^|[^a-zåäö])(kuk|snopp|hora|horor|bög|rape|cock|porr|neger|balle|slyn)/;
const nameOk = (t) => {
  if (!t) return true;
  const x = String(t)
    .toLowerCase()
    .replace(/[013457@$]/g, (c) => ({ 0: "o", 1: "i", 3: "e", 4: "a", 5: "s", 7: "t", "@": "a", $: "s" })[c]);
  return !BADW.test(x) && !BADS.test(x);
};
/* admin: removal requests and managers' names */
let myFlag = null,
  myPf = { name: "", team: "" },
  rnF = { name: "", team: "" },
  rnMsg = "",
  rnBusy = false;
let rmReqs = [],
  allPf = [],
  modMsg = "",
  rmF = { kind: "runner", runner: "", msg: "", contact: "" },
  rmStat = "",
  rmBusy = false,
  delAsk = false,
  delBusy = false,
  delMsg = "";
/* "Apply now": a server function checks you are an admin and starts the data refresh on GitHub straight away */
async function applyNow() {
  if (applyBusy) return;
  applyBusy = true;
  applyMsg = "Starting…";
  render();
  try {
    const r = await cloud.sb.functions.invoke("apply-now", { method: "POST" });
    const o = r.data || {};
    applyMsg = o.msg || (r.error ? "Kunde inte starta uppdateringen: " + (r.error.message || "fel") : "Startad.");
    if (r.error && r.error.context) {
      try {
        const j = await r.error.context.json();
        if (j && j.msg) applyMsg = j.msg;
      } catch (e) {}
    }
  } catch (e) {
    applyMsg = "Kunde inte starta uppdateringen.";
  }
  applyBusy = false;
  render();
}
async function loadOvr() {
  if (!cloud.admin) return;
  try {
    const [q, r, p] = await Promise.all([
      cloud.sb.from("game_overrides").select("id,kind,ref,label,created_at").order("created_at"),
      cloud.sb.from("removal_requests").select("*").eq("handled", false).order("created_at"),
      cloud.sb.from("profiles").select("id,name,team,name_flag").order("created_at").limit(2000),
    ]);
    try {
      const f = await cloud.sb.from("feedback").select("*").eq("handled", false).order("created_at", { ascending: false }).limit(200);
      if (!f.error) fbList = f.data || [];
    } catch (e) {}
    if (!q.error) ovr = q.data || [];
    if (!r.error) rmReqs = r.data || [];
    if (!p.error) allPf = p.data || [];
  } catch (e) {}
  render();
}
async function modProfile(id, patch, what) {
  try {
    const q = await cloud.sb.from("profiles").update(patch).eq("id", id);
    modMsg = q.error ? "Kunde inte spara: " + q.error.message : what;
    pfCache.delete(id);
  } catch (e) {
    modMsg = "Kunde inte spara.";
  }
  await loadOvr();
}
async function rmDone(id) {
  try {
    await cloud.sb.from("removal_requests").update({ handled: true }).eq("id", id);
  } catch (e) {}
  await loadOvr();
}
/* someone asks for a runner to be left out of the game (no account needed) */
async function sendRemoval() {
  if (rmBusy) return;
  const kind = rmF.kind || "runner",
    f = { kind, runner: rmF.runner.trim(), message: rmF.msg.trim() || null, contact: rmF.contact.trim() || null };
  if (f.runner.length < 2) {
    rmStat = kind === "runner" ? "Skriv löparens namn och klubb." : "Skriv vad det gäller.";
    infoSheet("contact");
    return;
  }
  if (kind === "rights" && !f.contact) {
    rmStat = "Skriv en e-postadress eller ett telefonnummer så att vi kan svara.";
    infoSheet("contact");
    return;
  }
  rmBusy = true;
  rmStat = "Skickar…";
  infoSheet("contact");
  try {
    let q = await cloud.sb.from("removal_requests").insert(f);
    if (q.error && /kind/.test(q.error.message || "")) {
      const g = Object.assign({}, f);
      delete g.kind;
      g.message = ("[" + kind + "] " + (g.message || "")).trim();
      q = await cloud.sb.from("removal_requests").insert(g);
    }
    if (q.error) throw q.error;
    rmF = { kind, runner: "", msg: "", contact: "" };
    rmStat = kind === "runner" ? "Tack. Vi tar bort löparen från spelet inom några dagar." : "Tack, vi har fått ditt meddelande.";
  } catch (e) {
    rmStat = "Kunde inte skicka. Försök igen om en stund.";
  }
  rmBusy = false;
  infoSheet("contact");
}
/* the account and everything in it, for good: a server function checks it is your own account and deletes it */
async function deleteAccount() {
  if (delBusy) return;
  delBusy = true;
  delMsg = "Raderar…";
  render();
  try {
    const r = await cloud.sb.functions.invoke("delete-account", { method: "POST" });
    if (r.error || !r.data || !r.data.ok) throw new Error("delete");
    delAsk = false;
    delMsg = "";
    cloud.ready = false;
    resetLocal();
    sqStore = {};
    sqMem = {};
    pfCache.clear();
    try {
      localStorage.removeItem(SQK);
    } catch (e) {}
    localUid = null;
    try {
      localStorage.removeItem(KEY);
    } catch (e) {}
    tab = "profile";
    cloudMsg = "";
    await cloud.sb.auth.signOut().catch(() => {});
    leagueRows = {};
    delMsg = "Ditt konto är raderat.";
  } catch (e) {
    delMsg = "Kunde inte radera kontot. Försök igen.";
  }
  delBusy = false;
  render();
}
const hasOvr = (k, ref) => ovr.some((o) => o.kind === k && String(o.ref) === String(ref));
async function setOvr(kind, ref, label, on) {
  if (ovrBusy) return;
  ovrBusy = true;
  ovrMsg = "";
  render();
  try {
    if (kind === "week_on" || kind === "week_off")
      await cloud.sb.from("game_overrides").delete().in("kind", ["week_on", "week_off"]).eq("ref", ref);
    else await cloud.sb.from("game_overrides").delete().eq("kind", kind).eq("ref", ref);
    if (on) {
      const q = await cloud.sb.from("game_overrides").insert({ kind, ref: String(ref), label: (label || "").slice(0, 120) });
      if (q.error) throw q.error;
    }
    ovrMsg = "Sparat. Tryck på Uppdatera nu för att uppdatera sidan direkt, annars sker det i natt.";
  } catch (e) {
    ovrMsg = "Kunde inte spara: " + (e.message || "error");
  }
  ovrBusy = false;
  await loadOvr();
}
/* the long lists of game weeks and races are folded away unless asked for (remembered on this device) */
let admLists = (() => {
  try {
    return localStorage.getItem("of-admlists") === "1";
  } catch (e) {
    return false;
  }
})();
/* admin: invite codes for the closed beta. A code lets someone create an account; it can be used a set number of times */
let invites = [],
  invMsg = "",
  invBusy = false,
  invUses = 1,
  invNote = "",
  invLoaded = false;
async function loadInvites() {
  if (!cloud.admin || !cloud.sb) return;
  const r = await cloud.sb
    .from("invite_codes")
    .select("code,max_uses,uses,note,created_at,revoked")
    .order("created_at", { ascending: false })
    .limit(30);
  if (!r.error) {
    invites = r.data || [];
    invLoaded = true;
    if (tab === "profile") render();
  }
}
function inviteCard() {
  if (!adminOn()) return "";
  if (!invLoaded) setTimeout(loadInvites, 0);

  return `<div class="card admin"><h3>Admin · inbjudningskoder</h3>
   <p class="note" style="margin:0 0 12px">Under den slutna betan kan man bara skapa konto med en kod. Dela koden eller länken.</p>
   <div class="row" style="flex-wrap:wrap;gap:8px;align-items:center"><select id="invUses" aria-label="Antal användningar">${[1, 5, 10, 25, 100].map((n) => `<option value="${n}" ${invUses === n ? "selected" : ""}>${n === 1 ? "1 person" : n + " personer"}</option>`).join("")}</select>
    <input class="name" id="invNote" maxlength="60" placeholder="Vem är den till? (valfritt)" value="${esc(invNote)}" style="flex:1;min-width:160px">
    <button class="btn on" id="invNew" ${invBusy ? "disabled" : ""}>${invBusy ? "Skapar…" : "Skapa kod"}</button></div>
   ${invMsg ? `<p class="note" style="margin:10px 0 0">${esc(invMsg)}</p>` : ""}
   <div style="margin-top:12px">${
     invites.length
       ? invites
           .map(
             (
               x,
             ) => `<div class="adm-row"><div><b style="font-family:var(--font);letter-spacing:.06em">${esc(x.code)}</b> <span class="sub">${x.revoked ? "återkallad" : x.uses + " av " + x.max_uses + " använda"}${x.note ? " · " + esc(x.note) : ""} · ${dshort(String(x.created_at).slice(0, 10))}</span></div>
     ${x.revoked || x.uses >= x.max_uses ? "" : `<div class="row" style="gap:6px"><button class="btn" data-invcopy="${esc(x.code)}">${copied === x.code ? "Kopierad" : "Kopiera länk"}</button><button class="btn quiet" data-invrevoke="${esc(x.code)}">Återkalla</button></div>`}</div>`,
           )
           .join("")
       : `<p class="note" style="margin:0">Inga koder än.</p>`
   }</div></div>`;
}
document.addEventListener("change", (e) => {
  if (e.target.id === "invUses") invUses = +e.target.value;
});
document.addEventListener("input", (e) => {
  if (e.target.id === "invNote") invNote = e.target.value;
});
document.addEventListener("click", async (e) => {
  const t = e.target.closest("#invNew,[data-invcopy],[data-invrevoke]");
  if (!t) return;
  if (t.id === "invNew") {
    invBusy = true;
    invMsg = "";
    render();
    const r = await cloud.sb.rpc("create_invite", { p_uses: invUses, p_note: invNote.trim() || null });
    invBusy = false;
    if (r.error) {
      invMsg = "Kunde inte skapa koden. Försök igen.";
    } else {
      invMsg = "Ny kod: " + r.data;
      invNote = "";
      await loadInvites();
    }
    render();
    return;
  }
  if (t.dataset.invcopy) {
    const c = t.dataset.invcopy,
      l = location.origin + location.pathname + "?invite=" + c;
    try {
      await navigator.clipboard.writeText(l);
    } catch (err) {
      invMsg = "Kopiera länken: " + l;
    }
    copied = c;
    render();
    setTimeout(() => {
      if (copied === c) {
        copied = "";
        render();
      }
    }, 1800);
    return;
  }
  if (t.dataset.invrevoke) {
    const r = await cloud.sb.from("invite_codes").update({ revoked: true }).eq("code", t.dataset.invrevoke);
    invMsg = r.error ? "Kunde inte återkalla koden." : "Koden är återkallad.";
    await loadInvites();
    render();
  }
});
function adminGameCard() {
  if (!adminOn()) return "";
  const live = D.rounds.map((rd, r) => ({ rd, r })).filter((x) => x.r >= LIVE);
  const st = (rd) =>
    rd.forced === "on"
      ? "Tvingad på"
      : rd.forced === "off"
        ? "Tvingad av"
        : rd.skip
          ? "Hoppas över"
          : rd.pending
            ? (rd.big || 0) >= 2
              ? "Spelvecka (preliminär)"
              : "Kan hoppas över"
            : "Spelvecka";
  const wk = ({ rd }) => {
    const ref = rd.start,
      on = hasOvr("week_on", ref),
      off = hasOvr("week_off", ref);
    return `<div class="adm-row"><div><b>${rdName(rd)}</b> <span class="sub">${dshort(rd.start)} – ${dshort(rd.end)} · ${rd.big ?? "–"} stora · ${st(rd)}</span></div>
    <div class="seg"><button class="${!on && !off ? "on" : ""}" data-wkset="auto" data-wkref="${ref}">Auto</button><button class="${on ? "on" : ""}" data-wkset="on" data-wkref="${ref}">På</button><button class="${off ? "on" : ""}" data-wkset="off" data-wkref="${ref}">Av</button></div></div>`;
  };
  const soon = D.upcoming.filter((u) => u.eo);
  const added = ovr.filter((o) => o.kind === "race_add"),
    removed = ovr.filter((o) => o.kind === "race_remove");
  const played = [];
  for (let r = Math.min(openRound(), E.R) - 1; r >= 0 && played.length < 12; r--) {
    const m = new Map();
    D.rounds[r].ev.forEach((ei) => {
      const e = D.events[ei];
      if (!e.lr) return;
      const x = m.get(e.lr) || { lr: e.lr, n: compName(e.name.replace(/\s*\([^)]*\)\s*$/, "")), date: e.date, k: 0 };
      x.k++;
      m.set(e.lr, x);
    });
    if (m.size) played.push({ r, c: [...m.values()].sort((a, b) => (a.date < b.date ? -1 : 1)) });
  }
  const pRace = (x) => {
    const off = hasOvr("race_remove", "lr:" + x.lr);
    return `<div class="adm-row"><div><b${off ? ' style="text-decoration:line-through;opacity:.6"' : ""}>${esc(x.n)}</b> <span class="sub">${dshort(x.date)} · ${x.k} klass${x.k === 1 ? "" : "er"}${off ? " · tas bort vid nästa uppdatering" : ""}</span></div><button class="btn ${off ? "on" : ""}" data-rcset="${off ? "keep" : "drop"}" data-rcref="lr:${x.lr}" data-rclabel="${esc(x.n + " (" + dshort(x.date) + ")")}">${off ? "Borttagen · ångra" : "Ta bort"}</button></div>`;
  };
  const shownRef = (ref) =>
    soon.some((u) => String(u.eo) === String(ref)) || played.some((w) => w.c.some((x) => "lr:" + x.lr === String(ref)));
  const race = (u) => {
    const off = hasOvr("race_remove", u.eo);
    return `<div class="adm-row"><div><b>${esc(compName(u.name))}</b> <span class="sub">${dshort(u.date)}${u.big ? " · stor" : ""}</span></div><button class="btn ${off ? "on" : ""}" data-rcset="${off ? "keep" : "drop"}" data-rcref="${u.eo}" data-rclabel="${esc(compName(u.name))}">${off ? "Borttagen · ångra" : "Ta bort"}</button></div>`;
  };
  return `<div class="card admin"><h3>Admin · tävlingar och spelveckor</h3>
   ${D.noEventor && EV_LINKS ? `<p class="note" style="margin:0 0 12px;padding:10px 14px;border-radius:14px;background:rgba(255,149,64,.16)"><b>Utan Eventor.</b> Senaste datauppdateringen saknade Eventor. Tävlingar kommer från liveresultat, en sparad kopia av Eventors tävlingslista och handinlagda lopp. Vilka tävlingar som är stora uppskattas (mästerskap och kända stora tävlingar), och "anmäld" kommer bara från startlistor på liveresultat. Kontrollera spelveckorna och tvinga på eller av vid behov.</p>` : ""}
   <p class="note" style="margin:0 0 12px">Ändringar sparas direkt. De når sidan vid nästa datauppdatering: varje natt, eller tryck på Uppdatera nu. En tvingad vecka bortser från regeln om stora tävlingar.</p>
   <div class="row apply"><button class="btn on" id="applyNow" ${applyBusy ? "disabled" : ""}>Uppdatera nu</button><span class="note">${esc(applyMsg || "Bygger om sidan med dina ändringar, ungefär 5 till 8 minuter.")}</span></div>
   <label class="admsw" style="margin:4px 0 10px"><input type="checkbox" role="switch" id="admListSw" ${admLists ? "" : "checked"}><span class="trk" aria-hidden="true"></span><span><b>Dölj spelveckor och tävlingar</b><span class="sub">${admLists ? "Visas" : "Dolda"} · ${live.length} veckor, ${soon.length} tävlingar</span></span></label>
   ${
     admLists
       ? `   <h4>Spelveckor</h4><div class="adm-list">${live.map(wk).join("")}</div>
   <h4>Kommande tävlingar</h4><div class="adm-list">${soon.map(race).join("") || '<p class="note">Inga kommande lopp än.</p>'}</div>
   <h4>Spelade tävlingar</h4><p class="note" style="margin:0 0 8px">Tas en tävling bort räknas den inte längre, även i omgångar som är klara, och poängen räknas om vid nästa datauppdatering.</p>
   ${played.map((w, k) => `<details class="adm-wk" ${k === 0 ? "open" : ""}><summary><b>${rdName(D.rounds[w.r])}</b> <span class="sub">${dshort(D.rounds[w.r].start)} – ${dshort(D.rounds[w.r].end)} · ${w.c.length} tävling${w.c.length === 1 ? "" : "ar"}</span></summary><div class="adm-list">${w.c.map(pRace).join("")}</div></details>`).join("") || '<p class="note">Inga spelade tävlingar än.</p>'}
   ${
     removed.filter((o) => !shownRef(o.ref)).length
       ? `<h4>Borttagna</h4><div class="adm-list">${removed
           .filter((o) => !shownRef(o.ref))
           .map(
             (o) =>
               `<div class="adm-row"><div><b>${esc(o.label || o.ref)}</b> <span class="sub">Nr ${esc(o.ref)}</span></div><button class="btn" data-rcset="keep" data-rcref="${esc(o.ref)}">Ångra</button></div>`,
           )
           .join("")}</div>`
       : ""
   }`
       : ""
   }
   <h4>Lägg till en tävling</h4>
   <div class="row"><input class="name" id="ovrAdd" placeholder="Tävlingslänk eller tävlings-id" value="${esc(ovrAdd)}" inputmode="url" autocomplete="off"><button class="btn on" id="ovrAddBtn" ${ovrBusy ? "disabled" : ""}>Lägg till</button></div>
   ${added.length ? `<div class="adm-list">${added.map((o) => `<div class="adm-row"><div><b>${esc(o.label || "Tävling " + o.ref)}</b> <span class="sub">Tillagd · räknas som stor</span></div><button class="btn" data-rcadd="${esc(o.ref)}">Ta bort</button></div>`).join("")}</div>` : ""}
   ${ovrMsg ? `<p class="note" style="margin:10px 0 0">${esc(ovrMsg)}</p>` : ""}</div>${adminNewsCard()}${adminModCard()}`;
}
/* admin: requests to leave a runner out, hidden runners, and managers' names */
function adminModCard() {
  const hidden = ovr.filter((o) => o.kind === "runner_hide");
  const match = (t) => {
    const w = String(t)
      .toLowerCase()
      .split(/[\s,]+/)
      .filter((x) => x.length > 1);
    if (!w.length) return [];
    const out = [];
    D.runners.forEach((r, i) => {
      const n = (r.n + " " + r.c).toLowerCase();
      if (w.filter((x) => n.includes(x)).length >= Math.min(2, w.length)) out.push(i);
    });
    return out.slice(0, 6);
  };
  const req = (
    x,
  ) => `<div class="adm-row col"><div>${x.kind && x.kind !== "runner" ? `<span class="host">${{ report: "Anmälan", rights: "Personuppgifter", privacy: "Material", other: "Övrigt" }[x.kind] || esc(x.kind)}</span> ` : ""}<b>${esc(x.runner)}</b> <span class="sub">${esc(dshort(String(x.created_at).slice(0, 10)))}${x.contact ? " · " + esc(x.contact) : ""}</span>${x.message ? `<p class="note" style="margin:4px 0 0">${esc(x.message)}</p>` : ""}</div>
    <div class="row">${
      match(x.runner)
        .map(
          (i) =>
            `<button class="btn" data-rmhide="${esc(D.runners[i].id)}" data-rmlabel="${esc(nameOf(i) + ", " + clubOf(i))}">Dölj ${esc(nameOf(i))} · ${esc(clubOf(i))} · ${esc(D.runners[i].k)}</button>`,
        )
        .join("") || '<span class="note">Ingen löpare med det namnet i spelet.</span>'
    }<button class="btn quiet" data-rmdone="${x.id}">Klar</button></div></div>`;
  const bad = allPf.filter((p) => !nameOk(p.name) || !nameOk(p.team) || p.name_flag),
    pf = (p) => {
      const f = p.name_flag,
        tf = f === "team" || f === "both",
        nf = f === "name" || f === "both",
        flag = (t, n) => (t && n ? "both" : t ? "team" : n ? "name" : "");
      return `<div class="adm-row col"><div><b>${esc(p.team || "Inget lagnamn")}</b> <span class="sub">${esc(p.name || "")}</span>${f ? ` <span class="flagtag">Måste välja nytt ${f === "both" ? "namn och lagnamn" : f === "team" ? "lagnamn" : "namn"}</span>` : ""}</div><div class="row">
      ${p.team ? `<button class="btn ${tf ? "on" : ""}" data-pfflag="${esc(p.id)}" data-flag="${flag(!tf, nf)}">${tf ? "Lagnamn: ångra" : "Lagnamnet är inte tillåtet"}</button>` : ""}
      <button class="btn ${nf ? "on" : ""}" data-pfflag="${esc(p.id)}" data-flag="${flag(tf, !nf)}">${nf ? "Namn: ångra" : "Namnet är inte tillåtet"}</button></div></div>`;
    };
  return `<div class="card admin"><h3>Admin · löpare och managers</h3>
   <h4>Tips från managers (${fbList.length})</h4><div class="adm-list">${
     fbList
       .map((x) => {
         const p = allPf.find((q) => q.id === x.user_id) || {};
         return `<div class="adm-row col fbitem"><div><b>${(FBK[x.kind] || FBK.other)[0]} ${(FBK[x.kind] || FBK.other)[1]}</b> · ${esc(p.name || "Manager")}${p.team ? ` <span class="sub" style="display:inline">(${esc(p.team)})</span>` : ""}<span class="sub">${dshort(String(x.created_at).slice(0, 10))} · ${esc(x.context || "")}</span><p>${esc(x.message)}</p></div><div class="row"><button class="btn quiet" data-fbdone="${x.id}">Klar</button></div></div>`;
       })
       .join("") || '<p class="note">Inga tips.</p>'
   }</div>
   <h4>Vill tas bort (${rmReqs.length})</h4><div class="adm-list">${rmReqs.map(req).join("") || '<p class="note">Inga förfrågningar.</p>'}</div>
   ${hidden.length ? `<h4>Dolda löpare</h4><div class="adm-list">${hidden.map((o) => `<div class="adm-row"><div><b>${esc(o.label || o.ref)}</b> <span class="sub">Borttagen från spelet</span></div><button class="btn" data-rmshow="${esc(o.ref)}">Ångra</button></div>`).join("")}</div>` : ""}
   <h4>Namn att granska (${bad.length})</h4><p class="note" style="margin:0 0 8px">Markera ett namn som inte tillåtet så måste managern välja ett nytt nästa gång hen öppnar spelet. Tills dess ser andra "Manager".</p><div class="adm-list">${bad.map(pf).join("") || '<p class="note">Inga.</p>'}</div>
   <details style="margin-top:10px"><summary>Alla managers (${allPf.length})</summary><div class="adm-list">${allPf.map(pf).join("")}</div></details>
   ${modMsg ? `<p class="note" style="margin:10px 0 0">${esc(modMsg)}</p>` : ""}</div>`;
}
