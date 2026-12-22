/* ---------- profile ---------- */
function authCard() {
  /* forgotten password: Supabase mails a link back here, where a new password is set */
  if (authMode === "forgot")
    return `<div class="card"><h3>Glömt lösenordet</h3>
   <p class="note" style="margin:0 0 14px">Skriv e-postadressen du loggar in med, så skickar vi en länk där du väljer ett nytt lösenord.</p>
   <div class="field"><label for="authEmail">E-post</label><input class="name" id="authEmail" type="email" value="${esc(authEmail)}" autocomplete="email" autocapitalize="none" autocorrect="off" inputmode="email" enterkeyhint="send"></div>
   <div class="row" style="margin-top:6px"><button class="btn light" id="authReset" ${authBusy ? "disabled" : ""}>${authBusy ? "Ett ögonblick…" : "Skicka länken"}</button><button class="btn quiet" id="authBack">Tillbaka till inloggningen</button></div>
   ${authMsg ? `<p class="note" style="margin:12px 0 0;color:${authOk ? "var(--good)" : "var(--warn)"}">${esc(authMsg)}</p>` : ""}</div>`;
  return `<div class="card"><h3>${authMode === "up" ? "Skapa ditt konto" : "Logga in"}</h3>
   <p class="note" style="margin:0 0 14px">${authMode === "up" ? "Med Google eller med e-post och lösenord." : ""}</p>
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
   <div class="pf-txt"><div class="pf-id">${mgrDot(me, 1)}<div><h2 id="pfT">${esc(myTeam || me.name)}</h2><div class="sub">${[myTeam ? esc(me.name) : "", esc(cloud.email || "")].filter(Boolean).join(" · ")}</div></div></div></div></section>
  ${myBadges.length ? `<div class="bdg-head"><button class="btn" id="medalsOpen">${medal(myBadges.find((b) => b.featured) || myBadges[0]).replace('class="md', 'class="md btn-md')}Medaljer</button></div>` : ""}
  ${badgeAdmin(cloud.uid)}
  ${cloud.admin ? `<label class="admsw"><input type="checkbox" role="switch" id="admSw" ${showAdmin ? "checked" : ""}><span class="trk" aria-hidden="true"></span><span><b>Adminverktyg</b><span class="sub">${showAdmin ? "Visas" : "Dolda"}</span></span></label>` : ""}
  ${inviteCard()}${adminGameCard()}${igCard()}${reviewCard()}
  <div class="kv"><div><span>Poäng</span><b>${fp(state.total)}</b></div><div><span>Omgångar</span><b>${L.length}</b></div><div><span>Bästa</span><b>${best ? fp(best.total) : "–"}</b></div><div><span>Chips</span><b>${E.CHIPS.filter((c) => !state.chips[c]).length}${DX ? "/" + E.CHIPS.length : ""}</b></div></div>
  ${L.length ? seasonBars() : ""}
  <div class="grid2" style="margin-top:12px">
   <div class="card"><h3>Ditt lag</h3>
    <div class="avedit">${mgrDot({ id: cloud.uid, name: me.name, av: myAv }, 1)}<div class="row"><label class="btn" for="avFile">${avBusy ? "Laddar upp…" : myAv ? "Byt bild" : "Lägg till en bild"}</label><input type="file" id="avFile" accept="image/*" hidden ${avBusy ? "disabled" : ""}>${myAv ? `<button class="btn quiet" id="avDel" ${avBusy ? "disabled" : ""}>Ta bort</button>` : ""}</div></div>
    ${avMsg ? `<p class="note" style="margin:0 0 10px;color:var(--warn)">${esc(avMsg)}</p>` : ""}
    <div class="field"><label for="teamName">Lagnamn</label><input class="name" id="teamName" maxlength="30" value="${esc(myTeam)}" placeholder="Syns i dina ligor" autocapitalize="words" enterkeyhint="done"></div>
    <div class="field"><label for="mgrName">Managernamn</label><input class="name" id="mgrName" maxlength="24" value="${esc(mgrName)}" autocapitalize="words" enterkeyhint="done"></div>
    <p class="note" id="nameMsg" style="margin:6px 0 0;color:var(--warn)">${nameOk(mgrName) && nameOk(myTeam) ? "" : "Det namnet är inte tillåtet. Välj ett annat: alla i spelet ser det."}</p>
    <p class="note" id="cloudstat" style="margin:10px 0 0">${esc(cloudMsg || "")}</p>
    <div class="g-link-row">${cloud.google ? `<span class="g-linked"><svg class="g-ico" viewBox="0 0 48 48" width="18" height="18" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg><span><b>Google kopplat</b><small>${esc(cloud.google)}</small></span></span>` : `<button class="g-goog" type="button" data-glink="1"><svg class="g-ico" viewBox="0 0 48 48" width="18" height="18" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>Koppla till Google</button><small class="note">Logga in med Google i stället för lösenord.</small>`}${glMsg ? `<p class="note" style="margin:6px 0 0;color:var(--warn)">${esc(glMsg)}</p>` : ""}</div>
    <div class="row" style="margin-top:12px"><button class="btn" id="authOut">Logga ut</button></div></div>
   ${DX ? '<div class="dx-pcol">' : ""}<div class="card"><h3>Dina ligor</h3>${myLeagues.length ? `<div class="lglist">${myLeagues.map((c) => `<button class="lgi" data-lgopen="${esc(c)}"><span>${esc(lgName(c))}${myOwn[c] ? '<span class="host">Värd</span>' : ""}</span><span class="sub">Öppna →</span></button>`).join("")}</div>` : `<button class="btn on" data-tab="leagues">Starta eller gå med i en liga</button>`}</div>${DX ? dxFbCard() + privacyCard() + "</div>" : ""}
  </div>
  ${
    DX
      ? ""
      : `<div class="card fbcard"><div><h3>Hittat en bugg eller har en idé?</h3></div><button class="btn on" id="fbOpen">Tipsa oss</button></div>
  ${practiceCard()}${privacyCard()}`
  }`;
}
/* privacy, leaving a runner out, and deleting your account */
function privacyCard() {
  return `<div class="card" style="margin-top:12px"><h3>Integritet</h3>
   <div class="row"><button class="btn" data-info="privacy">Läs policyn</button>${dbOk && !delAsk ? `<button class="btn danger" id="delAcc">Radera mitt konto</button>` : ""}</div>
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
