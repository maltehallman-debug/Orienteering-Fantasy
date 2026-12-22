/* closed-beta gate: sign in only, no new accounts */
let gateForgot = false;
function gateMsg(t) {
  const m = document.getElementById("gMsg");
  if (m) {
    m.textContent = t;
    m.classList.toggle("ok", /^(Klart|Om det finns)/.test(t));
  }
}
document.getElementById("gForgot").addEventListener("click", () => {
  gateForgot = !gateForgot;
  document.getElementById("gPwF").style.display = gateForgot ? "none" : "";
  document.getElementById("gGo").textContent = gateForgot ? "Skicka länk" : "Logga in";
  document.getElementById("gForgot").textContent = gateForgot ? "Tillbaka till inloggningen" : "Glömt lösenordet?";
  gateMsg("");
});
/* invite mode: a code from an admin lets a new player create an account during the closed beta */
let gateUp = false;
function setGateUp(on) {
  gateUp = on;
  gateForgot = false;
  const g = document.getElementById("gate");
  g.classList.toggle("up", on);
  document.getElementById("gPwF").style.display = "";
  document.getElementById("gForgot").textContent = "Glömt lösenordet?";
  document.getElementById("gGo").textContent = on ? "Skapa konto" : "Logga in";
  document.getElementById("gGoogleT").textContent = on ? "Skapa konto med Google" : "Fortsätt med Google";
  document.getElementById("gInvite").textContent = on ? "Har du redan ett konto? Logga in" : "Har du en inbjudningskod? Skapa konto";
  document.getElementById("gPw").autocomplete = on ? "new-password" : "current-password";
  document.getElementById("gPw").placeholder = on ? "Minst 8 tecken" : "Ange lösenord";
  document.getElementById("gLead").textContent = on
    ? "Skapa ditt konto med inbjudningskoden du har fått."
    : "Spelet öppnar för alla 1 mars. Fram till dess är det bara öppet för betatestare. Logga in med ditt konto för att fortsätta.";
  gateMsg("");
}
document.getElementById("gInvite").addEventListener("click", () => setGateUp(!gateUp));
document.getElementById("gEye").addEventListener("click", (e) => {
  const i = document.getElementById("gPw"),
    on = i.type === "password";
  i.type = on ? "text" : "password";
  e.currentTarget.setAttribute("aria-pressed", on);
  e.currentTarget.setAttribute("aria-label", on ? "Dölj lösenordet" : "Visa lösenordet");
  e.currentTarget.classList.toggle("on", on);
});
{
  const m = /[?&]invite=([A-Za-z0-9-]{4,12})/.exec(location.search);
  if (m) {
    document.getElementById("gCode").value = m[1].toUpperCase();
    setGateUp(true);
  }
}
const normCode = (c) => {
  c = c.toUpperCase().replace(/[^A-Z0-9]/g, "");
  return c.length === 8 ? c.slice(0, 4) + "-" + c.slice(4) : c;
};
/* the fields both ways of signing up need: code, names and the agreement. Returns them, or null after a message */
function gateUpFields() {
  const fx = (id) => {
    const e = document.getElementById(id);
    if (e) {
      e.focus({ preventScroll: true });
      e.scrollIntoView({ block: "center", behavior: "smooth" });
    }
  };
  const code = normCode(document.getElementById("gCode").value),
    name = document.getElementById("gName").value.trim(),
    team = document.getElementById("gTeam").value.trim();
  if (!/^[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(code)) {
    gateMsg("Skriv inbjudningskoden, till exempel ABCD-1234.");
    fx("gCode");
    return null;
  }
  if (!name) {
    gateMsg("Skriv lagledarens namn.");
    fx("gName");
    return null;
  }
  if (!team) {
    gateMsg("Skriv lagets namn. Det syns i ligorna.");
    fx("gTeam");
    return null;
  }
  if (!nameOk(name) || !nameOk(team)) {
    gateMsg("Det namnet är inte tillåtet. Välj ett annat.");
    fx("gName");
    return null;
  }
  if (!document.getElementById("gAgree").checked) {
    gateMsg("Kryssa i rutan för att godkänna villkoren och integritetspolicyn.");
    fx("gAgree");
    return null;
  }
  return { code, name, team };
}
/* sign up with Google: the code is held for ten minutes while the player is at Google, and the names wait here */
async function gateGoogleUp() {
  if (!cloud.sb) {
    gateMsg("Inloggningen laddas fortfarande. Försök igen om en stund.");
    return;
  }
  const f = gateUpFields();
  if (!f) return;
  const b = document.getElementById("gGoogle");
  b.disabled = true;
  try {
    const r = await cloud.sb.rpc("hold_invite", { p_code: f.code });
    if (r.error || r.data !== true) {
      gateMsg("Koden finns inte eller är redan använd.");
      b.disabled = false;
      return;
    }
    try {
      sessionStorage.setItem("of-gsignup", JSON.stringify({ name: f.name.slice(0, 24), team: f.team.slice(0, 30) }));
    } catch (e) {}
    await googleIn(gateMsg);
  } catch (e) {
    gateMsg("Något gick fel. Försök igen.");
  }
  b.disabled = false;
}
async function gateSignUp(email, pw, b) {
  const f = gateUpFields();
  if (!f) return;
  const { code, name, team } = f;
  if (pw.length < 8) {
    gateMsg("Lösenordet behöver minst 8 tecken.");
    return;
  }
  const ok = await cloud.sb.rpc("check_invite", { p_code: code });
  if (ok.error || ok.data !== true) {
    gateMsg("Koden finns inte eller är redan använd.");
    return;
  }
  const r = await cloud.sb.auth.signUp({
    email,
    password: pw,
    options: {
      data: { name: name.slice(0, 24), team: team.slice(0, 30), invite: code },
      emailRedirectTo: location.origin + location.pathname,
    },
  });
  if (r.error) {
    gateMsg(
      /closed_beta|Database error/i.test(r.error.message)
        ? "Koden finns inte eller är redan använd."
        : /already registered|already exists/i.test(r.error.message)
          ? "Det finns redan ett konto med den adressen. Logga in i stället."
          : "Kunde inte skapa kontot. Försök igen.",
    );
    return;
  }
  mgrName = name.slice(0, 24);
  myTeam = team.slice(0, 30);
  if (!r.data.session) {
    gateMsg("Klart! Kolla din e-post och klicka på länken, sedan är du inne.");
    document.getElementById("gPw").value = "";
  }
}
document.getElementById("gateForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const email = document.getElementById("gEmail").value.trim(),
    pw = document.getElementById("gPw").value,
    b = document.getElementById("gGo");
  if (gateUp) {
    if (!cloud.sb) {
      gateMsg("Inloggningen laddas fortfarande. Försök igen om en stund.");
      return;
    }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
      gateMsg("Skriv din e-postadress.");
      return;
    }
    b.disabled = true;
    try {
      await gateSignUp(email, pw, b);
    } catch (err) {
      gateMsg("Något gick fel. Försök igen.");
    }
    b.disabled = false;
    return;
  }
  if (!cloud.sb) {
    gateMsg("Inloggningen laddas fortfarande. Försök igen om en stund.");
    return;
  }
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    gateMsg("Skriv din e-postadress.");
    return;
  }
  b.disabled = true;
  try {
    if (gateForgot) {
      const r = await cloud.sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname });
      gateMsg(r.error ? "Kunde inte skicka länken. Försök igen." : "Om det finns ett konto med den adressen kommer en länk strax.");
    } else {
      if (!pw) {
        gateMsg("Skriv ditt lösenord.");
        b.disabled = false;
        return;
      }
      const r = await cloud.sb.auth.signInWithPassword({ email, password: pw });
      if (r.error)
        gateMsg(r.error.message === "Invalid login credentials" ? "Fel e-post eller lösenord." : "Kunde inte logga in. Försök igen.");
      else {
        gateMsg("");
        document.getElementById("gPw").value = "";
      }
    }
  } catch (err) {
    gateMsg("Något gick fel. Försök igen.");
  }
  b.disabled = false;
});
setTimeout(() => {
  if (!cloud.sb && document.documentElement.classList.contains("gated")) gateMsg("Kunde inte ladda inloggningen. Ladda om sidan.");
}, 10000);
