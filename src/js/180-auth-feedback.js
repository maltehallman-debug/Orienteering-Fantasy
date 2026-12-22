/* Google sign-in: Supabase sends the player to Google and back here with a session. During the closed beta only
   existing accounts get in (Google links to the account with the same email); new accounts are refused by the database. */
async function googleIn(msg) {
  if (!cloud.sb) {
    msg("Inloggningen laddas fortfarande. Försök igen om en stund.");
    return;
  }
  try {
    sessionStorage.setItem("of-oauth", "1");
  } catch (e) {}
  const r = await cloud.sb.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: location.origin + location.pathname, queryParams: { prompt: "select_account" } },
  });
  if (r.error) msg("Kunde inte öppna Google-inloggningen. Försök igen.");
}
/* an account made with email and password can add Google as a second way in (Supabase: manual linking) */
let glMsg = "";
async function googleLink() {
  if (!cloud.sb || !cloud.uid) {
    glMsg = "Logga in först.";
    return render();
  }
  try {
    sessionStorage.setItem("of-oauth", "link");
  } catch (e) {}
  const r = await cloud.sb.auth.linkIdentity({
    provider: "google",
    options: { redirectTo: location.origin + location.pathname, queryParams: { prompt: "select_account" } },
  });
  if (r.error) {
    glMsg = /manual linking/i.test(r.error.message) ? "Det går inte att koppla Google just nu." : "Kunde inte öppna Google. Försök igen.";
    render();
  }
}
document.getElementById("gGoogle").addEventListener("click", () => (gateUp ? gateGoogleUp() : googleIn(gateMsg)));
/* the new-password sheet, opened by the link in the reset email (which also signs the player in) */
let pwOpen = false,
  pwMsg = "",
  pwBusy = false;
/* tips from managers: a bug, an idea or anything else; only admins read them */
const TABS_SV = { home: "Hem", team: "Lag", rounds: "Poäng", leagues: "Ligor", rules: "Regler", profile: "Profil", market: "Köp/sälj" };
let fbKind = "bug",
  fbBusy = false,
  fbMsg = "",
  fbList = [];
const FBK = {
  bug: ["🐞", "Bugg", "Vad hände, och vad hade du väntat dig? Var i spelet var du?"],
  idea: ["💡", "Idé", "Vad skulle göra spelet bättre?"],
  other: ["💬", "Annat", "Skriv vad du vill."],
};
const fbIc = (k) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${{ bug: '<rect x="7.5" y="8" width="9" height="11" rx="4.5"/><path d="M9 8a3 3 0 0 1 6 0M12 12v7M7.5 12H4M7.5 16l-3 2M16.5 12H20M16.5 16l3 2M9.5 5.5 8 3.5M14.5 5.5l1.5-2"/>', idea: '<path d="M9 17.5h6M10 20.5h4M12 3.5a6 6 0 0 0-3.6 10.8c.6.5.9 1.1.9 1.7V17.5h5.4V16c0-.6.3-1.2.9-1.7A6 6 0 0 0 12 3.5z"/>', other: '<path d="M5 5h14a1.5 1.5 0 0 1 1.5 1.5v8A1.5 1.5 0 0 1 19 16h-7l-4.5 3.5V16H5a1.5 1.5 0 0 1-1.5-1.5v-8A1.5 1.5 0 0 1 5 5z"/>' }[k]}</svg>`;
function fbSheet() {
  const t = ($("#fbText") || {}).value;
  $("#modal").innerHTML =
    `<div class="modal" data-close="1"><div class="sheet welcome" role="dialog" aria-modal="true" aria-label="Tipsa oss">
    <h2>Tipsa oss</h2><p>Det du skickar går direkt till oss som gör spelet.</p>
    <div class="fbkind" role="radiogroup" aria-label="Vad gäller det?">${Object.entries(FBK)
      .map(
        ([k, [, l]]) =>
          `<button type="button" role="radio" aria-checked="${fbKind === k}" data-fbkind="${k}"><i aria-hidden="true">${fbIc(k)}</i>${l}</button>`,
      )
      .join("")}</div>
    <div class="field"><label for="fbText">Ditt tips</label><textarea class="name" id="fbText" maxlength="4000" rows="5" placeholder="${FBK[fbKind][2]}">${esc(t || "")}</textarea></div>
    <p class="note" id="fbMsg" style="margin:8px 0 0;color:var(--warn)">${esc(fbMsg)}</p>
    <div class="row"><button class="btn on" id="fbSend" ${fbBusy ? "disabled" : ""}>${fbBusy ? "Skickar…" : "Skicka"}</button><button class="btn" data-close="1">Avbryt</button></div></div></div>`;
  setTimeout(() => {
    const x = $("#fbText");
    x && x.focus();
  }, 60);
}
async function sendFb() {
  if (fbBusy || !cloud.sb || !cloud.uid) return;
  const m = (($("#fbText") || {}).value || "").trim();
  if (m.length < 3) {
    fbMsg = "Skriv lite mer, så att vi förstår.";
    fbSheet();
    return;
  }
  fbBusy = true;
  fbMsg = "";
  fbSheet();
  const ctx = `${TABS_SV[tab] || tab} · ${innerWidth}×${innerHeight} · ${navigator.userAgent}`.slice(0, 500);
  try {
    const q = await cloud.sb.from("feedback").insert({ kind: fbKind, message: m.slice(0, 4000), context: ctx });
    if (q.error) throw q.error;
    fbBusy = false;
    fbMsg = "";
    $("#modal").innerHTML =
      `<div class="modal" data-close="1"><div class="sheet welcome" role="dialog" aria-modal="true" aria-label="Tack"><svg class="tick" viewBox="0 0 92 92" aria-hidden="true"><circle cx="46" cy="46" r="40"/><path d="M29 47 l11 11 l23 -25"/></svg><h2>Tack!</h2><p>Vi har fått ditt tips och läser allt som kommer in.</p><div class="row"><button class="btn on" data-close="1">Klart</button></div></div></div>`;
  } catch (e) {
    fbBusy = false;
    fbMsg = "Kunde inte skicka just nu. Försök igen om en stund.";
    fbSheet();
  }
}
async function fbDone(id) {
  try {
    await cloud.sb.from("feedback").update({ handled: true }).eq("id", id);
  } catch (e) {}
  await loadOvr();
}
function pwSheet() {
  pwOpen = true;
  $("#modal").innerHTML =
    `<div class="modal"><div class="sheet welcome" role="dialog" aria-modal="true" aria-label="Välj ett nytt lösenord">
    <h2>Välj ett nytt lösenord</h2><p>Minst 8 tecken. Sedan är du inloggad som vanligt.</p>
    <div class="field"><label for="pwNew">Nytt lösenord</label><input class="name" id="pwNew" type="password" autocomplete="new-password" minlength="8"></div>
    <div class="field"><label for="pwNew2">Samma lösenord igen</label><input class="name" id="pwNew2" type="password" autocomplete="new-password" enterkeyhint="done"></div>
    <p class="note" id="pwMsg" style="margin:8px 0 0;color:var(--warn)">${esc(pwMsg)}</p>
    <div class="row"><button class="btn on" id="pwSave" ${pwBusy ? "disabled" : ""}>${pwBusy ? "Ett ögonblick…" : "Spara lösenordet"}</button><button class="btn" id="pwLater">Senare</button></div></div></div>`;
  setTimeout(() => {
    const x = $("#pwNew");
    x && x.focus();
  }, 60);
}
function pwDone() {
  if (!pwOpen && !pwBusy) return;
  pwOpen = false;
  pwBusy = false;
  pwMsg = "";
  clearTimeout(pwSlow);
  $("#modal").innerHTML =
    `<div class="modal" data-close="1"><div class="sheet welcome" role="dialog" aria-modal="true" aria-label="Lösenordet är bytt"><svg class="tick" viewBox="0 0 92 92" aria-hidden="true"><circle cx="46" cy="46" r="40"/><path d="M29 47 l11 11 l23 -25"/></svg><h2>Lösenordet är bytt</h2><p>Du är inloggad. Nästa gång loggar du in med det nya lösenordet.</p><div class="row"><button class="btn on" data-close="1">Klart</button></div></div></div>`;
}
let pwSlow = 0;
async function savePw() {
  if (pwBusy || !cloud.sb) return;
  const a = ($("#pwNew") || {}).value || "",
    b = ($("#pwNew2") || {}).value || "";
  const say = (t) => {
    pwMsg = t;
    const x = $("#pwMsg");
    if (x) x.textContent = t;
  };
  const idle = () => {
    const b2 = $("#pwSave");
    if (b2) {
      b2.disabled = false;
      b2.textContent = "Spara lösenordet";
    }
  };
  if (a.length < 8) return say("Lösenordet måste vara minst 8 tecken.");
  if (a !== b) return say("Lösenorden är inte likadana.");
  pwBusy = true;
  say("");
  const btn = $("#pwSave");
  if (btn) {
    btn.disabled = true;
    btn.textContent = "Ett ögonblick…";
  }
  /* never an endless wait: after a while say so and let them try again; a late answer still finishes the job */
  pwSlow = setTimeout(() => {
    if (!pwBusy) return;
    pwBusy = false;
    idle();
    say("Det tar längre tid än vanligt. Försök igen, eller ladda om sidan och be om en ny länk.");
  }, 12000);
  try {
    const r = await cloud.sb.auth.updateUser({ password: a });
    if (r.error) {
      clearTimeout(pwSlow);
      pwBusy = false;
      idle();
      say(
        /different from the old/i.test(r.error.message)
          ? "Välj ett annat lösenord än det gamla."
          : /session|expired|missing/i.test(r.error.message)
            ? "Länken har gått ut. Be om en ny under Logga in."
            : "Det gick inte att spara. Försök igen.",
      );
    } else {
      pwBusy = true;
      pwDone();
    }
  } catch (e) {
    clearTimeout(pwSlow);
    pwBusy = false;
    idle();
    say("Det gick inte att spara. Försök igen.");
  }
}
async function sendReset() {
  if (authBusy || !cloud.sb) return;
  authMsg = "";
  authOk = false;
  const email = authEmail.trim();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    authMsg = "Skriv en riktig e-postadress.";
    render();
    return;
  }
  authBusy = true;
  render();
  try {
    const r = await cloud.sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname });
    /* the same answer whether or not the address has an account, so the form never tells who plays */
    if (r.error && /rate|too many|seconds/i.test(r.error.message)) authMsg = "Vänta en stund innan du ber om en ny länk.";
    else {
      authOk = true;
      authMsg = "Om det finns ett konto med den adressen har vi skickat en länk. Kolla din e-post, även skräpposten.";
    }
  } catch (e) {
    authMsg = "Något gick fel. Försök igen.";
  }
  authBusy = false;
  render();
}
async function doAuth(kind) {
  if (kind === "forgot") return sendReset();
  if (authBusy || !cloud.sb) return;
  authMsg = "";
  authOk = false;
  const email = authEmail.trim(),
    pw = authPw;
  if (!email || !pw) {
    authMsg = "Fyll i din e-post och ett lösenord.";
    render();
    return;
  }
  if (kind === "up" && pw.length < 8) {
    authMsg = "Lösenordet måste vara minst 8 tecken.";
    render();
    return;
  }
  if (kind === "up" && !authAgree) {
    authMsg = "Kryssa i att du är minst 13 år och godkänner villkoren.";
    render();
    return;
  }
  if (kind === "up" && !authName.trim()) {
    authMsg = "Välj ett managernamn.";
    render();
    return;
  }
  if (kind === "up" && !authTeam.trim()) {
    authMsg = "Välj ett lagnamn. Det syns i ligorna.";
    render();
    return;
  }
  if (kind === "up" && (!nameOk(authName.trim()) || !nameOk(authTeam.trim()))) {
    authMsg = "Det namnet är inte tillåtet. Välj ett annat.";
    render();
    return;
  }
  authBusy = true;
  render();
  try {
    if (kind === "up") {
      const r = await cloud.sb.auth.signUp({
        email,
        password: pw,
        options: {
          data: { name: (authName || mgrName || "").trim().slice(0, 24), team: authTeam.trim().slice(0, 30) },
          emailRedirectTo: location.origin + location.pathname,
        },
      });
      if (r.error) authMsg = r.error.message;
      else if (!r.data.session) authMsg = "Kolla din e-post och klicka på bekräftelselänken, logga sedan in.";
      else {
        authPw = "";
        if (authName) mgrName = authName.trim().slice(0, 24);
        if (authTeam.trim()) myTeam = authTeam.trim().slice(0, 30);
      }
    } else {
      const r = await cloud.sb.auth.signInWithPassword({ email, password: pw });
      if (r.error) authMsg = r.error.message === "Invalid login credentials" ? "Fel e-post eller lösenord." : r.error.message;
      else authPw = "";
    }
  } catch (e) {
    authMsg = "Något gick fel. Försök igen.";
  }
  authBusy = false;
  render();
}
const mkCode = (n) => {
  const slug = (
    n
      .toUpperCase()
      .replace(/[^A-Z0-9ÅÄÖ]+/g, "_")
      .replace(/^_+|_+$/g, "") || "LEAGUE"
  ).slice(0, 14);
  const al = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let r = "";
  for (let i = 0; i < 4; i++) r += al[Math.floor(Math.random() * al.length)];
  return slug + "-" + r;
};
async function joinLeague(code, name) {
  code = code.trim().toUpperCase();
  if (!cloud.uid) {
    leagueMsg = "Logga in först.";
    return false;
  }
  if (!/^[A-Z0-9ÅÄÖ_]{1,14}-[A-Z0-9]{4}$/.test(code)) {
    leagueMsg = "Koden ser inte rätt ut. Den ska se ut som NAMN-1A2B.";
    return false;
  }
  if (myLeagues.includes(code)) {
    leagueMsg = "Du är redan med i den här ligan.";
    return false;
  }
  if (myLeagues.length >= 8) {
    leagueMsg = "Du kan vara med i högst 8 ligor.";
    return false;
  }
  if (name) {
    const r = await cloud.sb.from("leagues").insert({ code, name: name.slice(0, 40), owner: cloud.uid });
    if (r.error) {
      leagueMsg = "Kunde inte skapa ligan. Försök igen.";
      return false;
    }
  }
  const m = await cloud.sb.from("league_members").insert({ code, user_id: cloud.uid });
  if (m.error) {
    leagueMsg = m.error.code === "23503" ? "Ingen liga har den koden." : "Kunde inte gå med i ligan. Försök igen.";
    return false;
  }
  if (!name) {
    try {
      const lg = await cloud.sb.from("leagues").select("name").eq("code", code).maybeSingle();
      if (lg.data && lg.data.name) myLgn[code] = String(lg.data.name).slice(0, 24);
    } catch (e) {}
  }
  myLeagues.push(code);
  if (name) {
    myLgn[code] = name;
    myOwn[code] = true;
  }
  watchLeague(code);
  save();
  pushCloud();
  leagueMsg = "Du är med i " + lgName(code) + ".";
  return true;
}
document.addEventListener("input", (e) => {
  const t = e.target;
  if (t.id === "authAgree") authAgree = t.checked;
  if (t.id === "authEmail") authEmail = t.value;
  if (t.id === "authPw") authPw = t.value;
  if (t.id === "authName") authName = t.value;
  if (t.id === "authTeam") authTeam = t.value;
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && ["authEmail", "authPw", "authName"].includes(e.target.id)) doAuth(authMode);
  if (e.key === "Enter" && ["pwNew", "pwNew2"].includes(e.target.id)) savePw();
});
document.addEventListener("click", (e) => {
  const t = e.target.closest("button");
  if (!t) return;
  if (t.id === "authIn" || t.id === "authUp") doAuth(t.id === "authUp" ? "up" : "in");
  if (t.id === "authSwap") {
    authMode = authMode === "in" ? "up" : "in";
    authMsg = "";
    authOk = false;
    render();
  }
  if (t.dataset.wmall) {
    wmAll = !wmAll;
    render();
    return;
  }
  if (t.id === "authForgot") {
    authMode = "forgot";
    authMsg = "";
    authOk = false;
    render();
    setTimeout(() => {
      const x = $("#authEmail");
      x && x.focus();
    }, 30);
  }
  if (t.id === "authBack") {
    authMode = "in";
    authMsg = "";
    authOk = false;
    render();
  }
  if (t.id === "authReset") sendReset();
  if (t.id === "pwSave") savePw();
  if (t.id === "fbOpen") {
    fbMsg = "";
    fbSheet();
    return;
  }
  if (t.id === "fbSend") {
    sendFb();
    return;
  }
  if (t.id === "pwLater") {
    pwOpen = false;
    $("#modal").innerHTML = "";
  }
  if (t.id === "avDel") {
    delAvatar();
    return;
  }
  if (t.id === "authOut") signOutAll();
});
