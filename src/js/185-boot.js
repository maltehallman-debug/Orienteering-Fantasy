render();
launchTick();
if (window.__DEMO) {
  demoLive();
  launchTick(); /* the demo's own week, at once */
} else initCloud();
/* the deadline reminders are gone: drop the service worker they used */
try {
  if ("serviceWorker" in navigator)
    navigator.serviceWorker
      .getRegistrations()
      .then((l) => l.forEach((x) => x.unregister()))
      .catch(() => {});
} catch (e) {}
{
  let oa = false,
    lk = false;
  try {
    const v = sessionStorage.getItem("of-oauth");
    oa = v === "1";
    lk = v === "link";
  } catch (e) {}
  if (AUTH_BACK.err && lk) {
    welcomed = true;
    try {
      sessionStorage.removeItem("of-oauth");
    } catch (e) {}
    tab = "profile";
    glMsg = /already|linked to another/i.test(AUTH_BACK.err)
      ? "Det Google-kontot hör redan till ett annat konto i spelet."
      : /manual linking/i.test(AUTH_BACK.err)
        ? "Det går inte att koppla Google just nu."
        : "Kopplingen avbröts. Försök igen.";
  } else if (AUTH_BACK.err && oa) {
    welcomed = true;
    try {
      sessionStorage.removeItem("of-oauth");
    } catch (e) {}
    let up = false;
    try {
      up = !!sessionStorage.getItem("of-gsignup");
      sessionStorage.removeItem("of-gsignup");
    } catch (e) {}
    if (up) setGateUp(true);
    const m =
      up && /Database error|closed_beta/i.test(AUTH_BACK.err)
        ? "Kunde inte skapa kontot. Inbjudningskoden hann gå ut eller användes redan. Försök igen."
        : /Database error|closed_beta/i.test(AUTH_BACK.err)
          ? "Det finns inget betakonto med det Google-kontot. Logga in med e-post och lösenord, eller skapa ett konto med en inbjudningskod."
          : "Google-inloggningen avbröts. Försök igen.";
    gateMsg(m);
    authMsg = m;
  } else if (AUTH_BACK.err) {
    welcomed = true;
    welcomeSheet("err");
  }
}
/* links straight to a text: /?info=terms, privacy or contact (the /villkor and /integritet pages link here) */
{
  const m = /[?&]info=(terms|privacy|contact|points|more|data)\b/.exec(location.search);
  if (m && !welcomed) setTimeout(() => infoSheet(m[1]), 300);
}
