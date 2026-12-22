/* what the email link brought back: a session (confirmed) or an error such as an expired link */
const AUTH_BACK = (() => {
  try {
    const h = new URLSearchParams(location.hash.replace(/^#/, "")),
      q = new URLSearchParams(location.search),
      g = (k) => h.get(k) || q.get(k) || "";
    return {
      ok: !!(h.get("access_token") || q.get("code")),
      oauth: !!h.get("provider_token"),
      type: g("type"),
      err: g("error_description").replace(/\+/g, " "),
      code: g("error_code"),
    };
  } catch (e) {
    return {};
  }
})();
if (AUTH_BACK.err) {
  try {
    history.replaceState(null, "", location.pathname + location.search);
  } catch (e) {}
}
let welcomed = false;
function welcomeSheet(kind) {
  const nm = esc(mgrName || cloud.email.split("@")[0] || "");
  const joined = myLeagues.length ? lgName(myLeagues[myLeagues.length - 1]) : "";
  const body =
    kind === "ok"
      ? `<svg class="tick" viewBox="0 0 92 92" aria-hidden="true"><circle cx="46" cy="46" r="40"/><path d="M29 47 l11 11 l23 -25"/></svg>
    <h2>E-posten är bekräftad</h2><p>Välkommen${nm ? ", " + nm : ""}. Du är inloggad${joined ? " och med i ligan <b>" + esc(joined) + "</b>" : ""}. Din trupp sparas nu på ditt konto på alla enheter.</p>
    <div class="row"><button class="btn on" id="wTeam">Välj din trupp</button>${joined ? `<button class="btn" id="wLeague">Öppna ligan</button>` : ""}</div>`
      : `<svg class="tick bad" viewBox="0 0 92 92" aria-hidden="true"><circle cx="46" cy="46" r="40"/><path d="M33 33 l26 26 M59 33 l-26 26"/></svg>
    <h2>Länken fungerade inte</h2><p>${AUTH_BACK.code === "otp_expired" ? "Bekräftelselänken har gått ut eller har redan använts." : esc(AUTH_BACK.err || "Länken kunde inte användas.")} Om du redan har bekräftat din e-post, logga bara in. Annars skapar du kontot igen för att få en ny länk.</p>
    <div class="row"><button class="btn on" id="wSignIn">Logga in</button><button class="btn" data-close="1">Stäng</button></div>`;
  $("#modal").innerHTML =
    `<div class="modal" data-close="1"><div class="sheet welcome" role="dialog" aria-modal="true" aria-label="${kind === "ok" ? "E-posten är bekräftad" : "Problem med länken"}">${body}</div></div>`;
  if (kind === "ok") setTimeout(() => burst(innerWidth / 2, innerHeight * 0.3, 70), 500);
}
const SB_URL = "https://hjpfmubvpvftxyyemltn.supabase.co",
  SB_KEY = "sb_publishable_Ent2RuVrh-iKyjT1or8gOw_UFdZ74ch";
let authAgree = false,
  authEmail = "",
  authPw = "",
  authName = "",
  authTeam = "",
  authMode = pendingJoin ? "up" : "in",
  authMsg = "",
  authOk = false,
  authBusy = false,
  copied = "";
function queueCloud() {
  if (!cloud.ready) return;
  clearTimeout(cloudTimer);
  cloudTimer = setTimeout(pushCloud, 1200);
}
/* an admin has flagged this manager's name: a sheet that stays until they choose a new one */
/* an account without a team name gets asked for one: it is what others see in the leagues */
let tsMsg = "";
function teamSheet() {
  $("#modal").innerHTML = `<div class="modal"><div class="sheet welcome" role="dialog" aria-modal="true" aria-label="Välj ett lagnamn">
    <h2>Välj ett lagnamn</h2><p>Lagnamnet syns i ligorna och i topplistorna. Du kan ändra det senare under Profil.</p>
    <div class="field"><label for="tsTeam">Lagnamn</label><input class="name" id="tsTeam" maxlength="30" autocapitalize="words" autocomplete="off"></div>
    <p class="note" style="margin:8px 0 0;color:var(--warn)">${esc(tsMsg)}</p>
    <div class="row"><button class="btn on" id="tsSave">Spara</button></div></div></div>`;
  setTimeout(() => {
    const x = $("#tsTeam");
    x && x.focus();
  }, 60);
}
/* a new account made with Google has not chosen names or accepted the terms yet: ask once, before anything else */
let gsMsg = "",
  gsBusy = false;
const googleNew = (u) => !!(u && u.app_metadata && u.app_metadata.provider === "google" && !(u.user_metadata || {}).of_ok);
function googleSheet() {
  const v = (id) => ($(id) || {}).value || "";
  const nm = v("#gsName"),
    tm = v("#gsTeam"),
    ag = !!($("#gsAgree") || {}).checked;
  $("#modal").innerHTML = `<div class="modal"><div class="sheet welcome" role="dialog" aria-modal="true" aria-label="Välkommen">
    <h2>Välkommen!</h2>
    <div class="field"><label for="gsName">Managernamn</label><input class="name" id="gsName" maxlength="24" autocapitalize="words" autocomplete="nickname" value="${esc(nm)}"></div>
    <div class="field"><label for="gsTeam">Lagnamn</label><input class="name" id="gsTeam" maxlength="30" autocapitalize="words" autocomplete="off" value="${esc(tm)}"></div>
    <label class="agree"><input type="checkbox" id="gsAgree" ${ag ? "checked" : ""}> <span>Jag är minst 13 år och godkänner <button type="button" class="linkish" data-info="terms">villkoren</button>.</span></label>
    <p class="note" style="margin:0;color:var(--warn)">${esc(gsMsg)}</p>
    <div class="row"><button class="btn on" id="gsSave" ${gsBusy ? "disabled" : ""}>${gsBusy ? "Sparar…" : "Spara och fortsätt"}</button></div></div></div>`;
  if (!nm)
    setTimeout(() => {
      const x = $("#gsName");
      x && x.focus();
    }, 60);
}
async function saveGoogleSheet() {
  if (gsBusy) return;
  const nm = (($("#gsName") || {}).value || "").trim().slice(0, 24),
    tm = (($("#gsTeam") || {}).value || "").trim().slice(0, 30),
    ag = !!($("#gsAgree") || {}).checked;
  gsMsg = !nm
    ? "Välj ett managernamn."
    : !tm
      ? "Välj ett lagnamn."
      : !nameOk(nm) || !nameOk(tm)
        ? "Det namnet är inte tillåtet. Välj ett annat."
        : !ag
          ? "Bekräfta att du är minst 13 år och godkänner villkoren."
          : "";
  if (gsMsg) return googleSheet();
  gsBusy = true;
  googleSheet();
  try {
    const q = await cloud.sb.from("profiles").update({ name: nm, team: tm }).eq("id", cloud.uid);
    if (q.error) throw q.error;
    const u = await cloud.sb.auth.updateUser({ data: { of_ok: true, name: nm, team: tm } });
    if (u.error) throw u.error;
    mgrName = nm;
    myTeam = tm;
    myPf = { name: nm, team: tm };
    pfCache.delete(cloud.uid);
    gsBusy = false;
    gsMsg = "";
    $("#modal").innerHTML = "";
    save();
    pushCloud();
    render();
  } catch (e) {
    gsBusy = false;
    gsMsg = /not allowed/.test(e.message || "") ? "Det namnet är inte tillåtet. Välj ett annat." : "Kunde inte spara. Försök igen.";
    googleSheet();
  }
}
function saveTeamSheet() {
  const v = (($("#tsTeam") || {}).value || "").trim().slice(0, 30);
  if (!v) {
    tsMsg = "Skriv ett lagnamn.";
    return teamSheet();
  }
  if (!nameOk(v)) {
    tsMsg = "Det lagnamnet är inte tillåtet. Välj ett annat.";
    return teamSheet();
  }
  myTeam = v;
  tsMsg = "";
  $("#modal").innerHTML = "";
  save();
  pushCloud();
  render();
}
function renameSheet() {
  if (!myFlag) return;
  const nf = myFlag === "name" || myFlag === "both",
    tf = myFlag === "team" || myFlag === "both";
  const what = nf && tf ? "Ditt managernamn och lagnamn" : nf ? "Ditt managernamn" : "Ditt lagnamn";
  showSheet(
    "rename",
    "Välj ett nytt namn",
    `<div class="rn-warn"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.8 1.6 21h20.8z" fill="currentColor"/><path d="M12 9v5.5M12 17.6v.4" stroke="#7f1d1d" stroke-width="2.4" stroke-linecap="round"/></svg>
   <span class="rn-k">Varning · regelbrott</span><h2>Namnet är inte tillåtet</h2></div>
   <p class="rn-p">${what} bryter mot villkoren för Fantasy Orientering. Namn som alla kan se får inte vara grova, stötande eller sårande. <b>Välj ett nytt för att fortsätta spela.</b> Bryter du mot reglerna igen kan ditt konto tas bort.</p>
   ${nf ? `<div class="field"><label for="rnName">Nytt managernamn</label><input class="name" id="rnName" maxlength="24" value="${esc(rnF.name)}" autocapitalize="words" autocomplete="off"></div>` : ""}
   ${tf ? `<div class="field"><label for="rnTeam">Nytt lagnamn</label><input class="name" id="rnTeam" maxlength="30" value="${esc(rnF.team)}" autocapitalize="words" autocomplete="off"></div>` : ""}
   <div class="row" style="margin-top:12px"><button class="btn on" id="rnSave" ${rnBusy ? "disabled" : ""}>${rnBusy ? "Sparar…" : "Spara"}</button></div>
   ${rnMsg ? `<p class="note" style="margin:10px 0 0;color:var(--warn)">${esc(rnMsg)}</p>` : ""}`,
  );
}
async function saveRename() {
  if (rnBusy || !myFlag) return;
  const nf = myFlag === "name" || myFlag === "both",
    tf = myFlag === "team" || myFlag === "both",
    up = { name_flag: null };
  const nm = rnF.name.trim(),
    tm = rnF.team.trim();
  if (nf) {
    if (!nm) {
      rnMsg = "Skriv ett nytt managernamn.";
      return renameSheet();
    }
    if (nm.toLowerCase() === myPf.name.toLowerCase()) {
      rnMsg = "Välj ett annat managernamn.";
      return renameSheet();
    }
    if (!nameOk(nm)) {
      rnMsg = "Det namnet är inte heller tillåtet.";
      return renameSheet();
    }
    up.name = nm.slice(0, 24);
  }
  if (tf) {
    if (!tm) {
      rnMsg = "Skriv ett nytt lagnamn.";
      return renameSheet();
    }
    if (tm.toLowerCase() === myPf.team.toLowerCase()) {
      rnMsg = "Välj ett annat lagnamn.";
      return renameSheet();
    }
    if (!nameOk(tm)) {
      rnMsg = "Det lagnamnet är inte heller tillåtet.";
      return renameSheet();
    }
    up.team = tm.slice(0, 30);
  }
  rnBusy = true;
  rnMsg = "";
  renameSheet();
  try {
    const q = await cloud.sb.from("profiles").update(up).eq("id", cloud.uid);
    if (q.error) throw q.error;
    if (up.name) {
      mgrName = up.name;
      myPf.name = up.name;
    }
    if (up.team) {
      myTeam = up.team;
      myPf.team = up.team;
    }
    myFlag = null;
    rnF = { name: "", team: "" };
    pfCache.delete(cloud.uid);
    rnBusy = false;
    closeModal();
    save();
    render();
    return;
  } catch (e) {
    rnMsg = /not allowed/.test(e.message || "") ? "Det namnet är inte heller tillåtet." : "Kunde inte spara. Försök igen.";
  }
  rnBusy = false;
  renameSheet();
}
function nameNote() {
  const e = document.getElementById("nameMsg");
  if (e) e.textContent = nameOk(mgrName) && nameOk(myTeam) ? "" : "Det namnet är inte tillåtet. Välj ett annat: alla i spelet ser det.";
}
