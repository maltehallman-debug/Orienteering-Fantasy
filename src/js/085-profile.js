/* ---------- profile ---------- */
function authCard() {
  /* forgotten password: Supabase mails a link back here, where a new password is set */
  if (authMode === "forgot")
    return `<div class="card authcard"><h3>Glömt lösenordet</h3>
   <p class="note" style="margin:0 0 14px">Skriv e-postadressen du loggar in med, så skickar vi en länk där du väljer ett nytt lösenord.</p>
   <div class="field"><label for="authEmail">E-post</label><input class="name" id="authEmail" type="email" value="${esc(authEmail)}" autocomplete="email" autocapitalize="none" autocorrect="off" inputmode="email" enterkeyhint="send"></div>
   <div class="row" style="margin-top:6px"><button class="btn light" id="authReset" ${authBusy ? "disabled" : ""}>${authBusy ? "Ett ögonblick…" : "Skicka länken"}</button><button class="btn quiet" id="authBack">Tillbaka till inloggningen</button></div>
   ${authMsg ? `<p class="note" style="margin:12px 0 0;color:${authOk ? "var(--good)" : "var(--warn)"}">${esc(authMsg)}</p>` : ""}</div>`;
  return `<div class="card authcard"><h3>${authMode === "up" ? "Skapa ditt konto" : "Logga in"}</h3>
   ${authMode === "up" ? `<p class="note" style="margin:0 0 14px">Med Google eller med e-post och lösenord.</p>` : ""}
   <button class="g-goog" type="button" data-google="1" ${authBusy ? "disabled" : ""}><svg class="g-ico" viewBox="0 0 48 48" width="18" height="18" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>Fortsätt med Google</button><div class="g-or" style="margin:14px 0">eller</div>
   ${authMode === "up" ? `<label class="agree"><input type="checkbox" id="authAgree" ${authAgree ? "checked" : ""}> <span>Jag är minst 13 år och godkänner <button type="button" class="linkish" data-info="terms">villkoren</button> och <button type="button" class="linkish" data-info="privacy">integritetspolicyn</button>.</span></label>` : ""}
   ${authMode === "up" ? `<div class="field"><label for="authName">Managernamn</label><input class="name" id="authName" maxlength="24" value="${esc(authName)}" autocomplete="nickname" autocapitalize="words"></div><div class="field"><label for="authTeam">Lagnamn</label><input class="name" id="authTeam" maxlength="30" value="${esc(authTeam)}" placeholder="Syns i ligorna" autocomplete="off" autocapitalize="words"></div>` : ""}
   <div class="field"><label for="authEmail">E-post</label><input class="name" id="authEmail" type="email" value="${esc(authEmail)}" autocomplete="email" autocapitalize="none" autocorrect="off" inputmode="email"></div>
   <div class="field"><label for="authPw">Lösenord${authMode === "up" ? " (minst 8 tecken)" : ""}</label><input class="name" id="authPw" type="password" value="${esc(authPw)}" autocomplete="${authMode === "up" ? "new-password" : "current-password"}" enterkeyhint="go"></div>
   ${authMode === "up" ? "" : `<button class="linkish" id="authForgot" type="button">Glömt lösenordet?</button>`}
   <div class="row" style="margin-top:6px"><button class="btn light" id="${authMode === "up" ? "authUp" : "authIn"}" ${authBusy ? "disabled" : ""}>${authBusy ? "Ett ögonblick…" : authMode === "up" ? "Skapa konto" : "Logga in"}</button>${authMode === "up" ? `<button class="btn quiet" id="authSwap">Jag har redan ett konto</button>` : ""}</div>
   ${authMode === "up" ? "" : `<div class="auth-new"><span>Ny på Fantasy Orientering?</span><button class="btn" id="authSwap">Skapa ett konto</button></div>`}
   ${authMsg ? `<p class="note" style="margin:12px 0 0;color:${authOk ? "var(--good)" : "var(--warn)"}">${esc(authMsg)}</p>` : ""}</div>`;
}
/* a row in a list on the profile: a tile with an icon, what it is, and an arrow when it opens something */
const PF_IC = {
  cam: '<path d="M4 8.5h3.2L9 6h6l1.800 2.500H20v10.500H4z"/><circle cx="12" cy="13.300" r="3.200"/>',
  bin: '<path d="M5 7h14M10 7V4.500h4V7M7 7l1 12.500h8L17 7"/>',
  out: '<path d="M10 4.500H5.500v15H10M14 8l4 4-4 4M18 12H9.500"/>',
  cup: '<path d="M7.5 4.5h9v5a4.500 4.500 0 0 1-9 0zM7.500 6H4.500v1a3 3 0 0 0 3 3M16.500 6h3v1a3 3 0 0 1-3 3M12 14v5M8 19.500h8"/>',
  idea: '<path d="M4.500 5.500h15v11H12l-4.500 3.500v-3.500h-3z"/><path d="M12 8.500v3M12 13.800v.1"/>',
  lock: '<rect x="5.500" y="11" width="13" height="9" rx="2.500"/><path d="M8.500 11V8a3.500 3.500 0 0 1 7 0v3"/>',
};
const PF_GOOG =
  '<svg class="g-ico" viewBox="0 0 48 48" width="18" height="18" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>';
const pfIc = (k) =>
  `<i class="pf-ic" aria-hidden="true">${PF_IC[k] ? `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${PF_IC[k]}</svg>` : k}</i>`;
const pfRow = (ic, h, p, at, go = 1, tag = "button") =>
  `<${tag} class="pf-row"${tag === "button" ? ' type="button"' : ""} ${at}>${pfIc(ic)}<span><b>${h}</b>${p ? `<small>${p}</small>` : ""}</span>${go ? '<svg class="pf-go" viewBox="0 0 10 16" aria-hidden="true"><path d="m2 2 6 6-6 6"/></svg>' : ""}</${tag}>`;
function pfLeague(c) {
  const L = standings(c).rows,
    k = L.findIndex((m) => m.id === cloud.uid);
  return pfRow(
    "cup",
    esc(lgName(c)),
    k >= 0 && state.log.length ? `Plats ${L[k].rank || k + 1} av ${L.length}` : "",
    `data-lgopen="${esc(c)}"`,
  );
}
/* the medals stand on a shelf, the one shown in the leagues first; the whole shelf opens the choice */
function pfMedals() {
  if (!myBadges.length) return "";
  const L = myBadges.slice().sort((a, b) => !!b.featured - !!a.featured),
    n = L.length > 4 ? 3 : 4;
  return `<button type="button" class="card pf-md" id="medalsOpen"><span class="pf-mh"><b>Medaljer</b><em>${L.length}</em><svg class="pf-go" viewBox="0 0 10 16" aria-hidden="true"><path d="m2 2 6 6-6 6"/></svg></span><span class="pf-ms">${L.slice(
    0,
    n,
  )
    .map((b) => `<span class="pf-m">${medal(b)}<small>${esc(b.name)}</small></span>`)
    .join("")}${L.length > n ? `<span class="pf-m"><i>+${L.length - n}</i></span>` : ""}</span></button>`;
}
function profileView() {
  if (!dbOk)
    return `<h2 style="margin-top:0">Profil</h2>${inviteBanner()}<div class="grid2">${authCard()}
</div>
   ${practiceCard()}${privacyCard()}`;
  const me = { id: cloud.uid, name: mgrName || cloud.email.split("@")[0], av: myAv };
  /* weeks without play do not count as rounds played */
  const L = state.log.filter((l) => !D.rounds[l.round].skip),
    best = L.slice().sort((a, b) => b.total - a.total)[0];

  return `<section class="pf-hero" aria-labelledby="pfT">
   <div class="pf-txt"><div class="pf-id"><label class="pf-av" for="avFile" title="${myAv ? "Byt bild" : "Lägg till en bild"}">${mgrDot(me, 1)}${pfIc("cam")}</label><input type="file" id="avFile" accept="image/*" hidden ${avBusy ? "disabled" : ""}><div><h2 id="pfT"${(myTeam || me.name).length > 16 ? ' class="long"' : ""}>${esc(myTeam || me.name)}</h2>${myTeam ? `<div class="sub">${esc(me.name)}</div>` : ""}${cloud.email ? `<small class="pf-mail">${esc(cloud.email)}</small>` : ""}</div></div></div></section>
  <div class="kv"><div><span>Poäng</span><b>${fp(state.total)}</b></div><div><span>Omgångar</span><b>${L.length}</b></div><div><span>Bästa</span><b>${best ? fp(best.total) : "–"}</b></div><div><span>Chips</span><b>${E.CHIPS.filter((c) => !state.chips[c]).length}${DX ? "/" + E.CHIPS.length : ""}</b></div></div>
  ${pfMedals()}
  ${badgeAdmin(cloud.uid)}
  ${cloud.admin ? `<label class="admsw"><input type="checkbox" role="switch" id="admSw" ${showAdmin ? "checked" : ""}><span class="trk" aria-hidden="true"></span><span><b>Adminverktyg</b><span class="sub">${showAdmin ? "Visas" : "Dolda"}</span></span></label>` : ""}
  ${inviteCard()}${adminGameCard()}${igCard()}${reviewCard()}
  ${L.length ? seasonBars() : ""}
  <div class="grid2" style="margin-top:12px">
   <div class="dx-pcol">
   <div class="card"><h3>Ditt lag</h3>
    <div class="field"><label for="teamName">Lagnamn</label><input class="name" id="teamName" maxlength="30" value="${esc(myTeam)}" placeholder="Syns i dina ligor" autocapitalize="words" enterkeyhint="done"></div>
    <div class="field"><label for="mgrName">Managernamn</label><input class="name" id="mgrName" maxlength="24" value="${esc(mgrName)}" autocapitalize="words" enterkeyhint="done"></div>
    <p class="note" id="nameMsg" style="margin:6px 0 0;color:var(--warn)">${nameOk(mgrName) && nameOk(myTeam) ? "" : "Det namnet är inte tillåtet. Välj ett annat: alla i spelet ser det."}</p>
    <p class="note" id="cloudstat" style="margin:10px 0 0">${esc(cloudMsg || "")}</p></div>
   <div class="card pf-list"><h3>Konto</h3>
    ${pfRow("cam", avBusy ? "Laddar upp…" : myAv ? "Byt bild" : "Lägg till en bild", "", 'for="avFile"', 1, "label")}
    ${myAv ? pfRow("bin", "Ta bort bilden", "", `id="avDel" ${avBusy ? "disabled" : ""}`, 0) : ""}
    ${avMsg ? `<p class="note" style="margin:4px 0 8px;color:var(--warn)">${esc(avMsg)}</p>` : ""}
    ${cloud.google ? pfRow(PF_GOOG, "Google kopplat", esc(cloud.google), "", 0, "div") : pfRow(PF_GOOG, "Koppla till Google", "Logga in utan lösenord", 'data-glink="1"')}
    ${glMsg ? `<p class="note" style="margin:4px 0 8px;color:var(--warn)">${esc(glMsg)}</p>` : ""}
    ${pfRow("out", "Logga ut", "", 'id="authOut"', 0)}</div>
   </div>
   <div class="dx-pcol">
   <div class="card pf-list"><h3>Dina ligor</h3>${myLeagues.length ? myLeagues.map(pfLeague).join("") : `<button class="btn on" data-tab="leagues">Starta eller gå med i en liga</button>`}</div>
   ${privacyCard()}
   </div>
  </div>`;
}
/* privacy, leaving a runner out, and deleting your account */
function privacyCard() {
  return `<div class="card pf-list" style="margin-top:12px"><h3>${dbOk ? "Hjälp och integritet" : "Integritet"}</h3>
   ${dbOk ? pfRow("idea", "Tipsa oss", "Hittat en bugg eller har en idé?", 'id="fbOpen"') : ""}
   ${pfRow("lock", "Integritetspolicy", "", 'data-info="privacy"')}
   ${dbOk && !delAsk ? pfRow("bin", "Radera mitt konto", "", 'id="delAcc" data-bad="1"') : ""}
   ${
     dbOk && delAsk
       ? `<div class="delbox"><p style="margin:0 0 10px"><b>Radera ditt konto för gott?</b> Dina trupper, poäng, ligor du startat och din bild raderas. Det går inte att ångra.</p>
     <div class="row"><button class="btn danger" id="delYes" ${delBusy ? "disabled" : ""}>${delBusy ? "Raderar…" : "Radera för gott"}</button><button class="btn" id="delNo" ${delBusy ? "disabled" : ""}>Behåll det</button></div></div>`
       : ""
   }
   ${delMsg ? `<p class="note" style="margin:10px 0 0;color:${dbOk ? "var(--warn)" : "var(--good)"}">${esc(delMsg)}</p>` : ""}</div>`;
}
function seasonBars() {
  /* weeks without play are not rounds: they are left out of the bars */
  const L = state.log.filter((l) => !D.rounds[l.round].skip);
  if (!L.length) return "";
  const mx = Math.max(100, ...L.map((l) => l.total));
  return `<div class="card"><span class="eyebrow">Poäng per omgång</span><div class="sbars">${L.map((l) => `<button data-tab="rounds" data-round="${state.log.indexOf(l)}" title="${rdName(D.rounds[l.round])}: ${fp(l.total)}"><span class="v">${Math.round(l.total / 10)}</span><i style="--k:${state.log.indexOf(l)};height:${Math.max(2, Math.round((Math.max(0, l.total) / mx) * 90))}px"></i><span>${rdNo(D.rounds[l.round])}</span></button>`).join("")}${DX ? dxNextBars(L) : ""}</div></div>`;
}
function practiceCard() {
  return "";
  const live = isLive();
  return `<div class="card" style="margin-top:12px"><h3>Övning</h3>
   <p class="note" style="margin:0 0 12px">${live ? "Spela om säsongen med riktiga resultat. Räknas inte i ligor." : "Du spelar om tidigare omgångar."}</p>
   <div class="row"><button class="btn" id="mode">${confirmMode ? (live ? "Bekräfta: starta en omspelning" : "Bekräfta: tillbaka till säsongen") : live ? "Starta en övningsomgång" : "Tillbaka till säsongen"}</button>
   ${live ? "" : `<button class="btn quiet" id="reset">${confirmReset ? "Bekräfta: börja om" : "Börja om"}</button>`}</div></div>`;
}
