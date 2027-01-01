function leaguesView() {
  if (dbOk && lgOpen && (myLeagues.includes(lgOpen) || lgOpen === "GLOBAL" || (lgOpen === "DEMO" && adminOn() && leagueRows.DEMO)))
    return leagueDetail(lgOpen);
  if (!dbOk) {
    /* signed out: a look at what the leagues hold, blurred and locked until you sign in */
    const fake = [
      ["Kurvlinjen FC", "Ella", 209, 209],
      ["Vägvalet", "Hugo", 190, 190],
      ["Höjdkurvan", "Saga", 160, 160],
      ["Felstämplarna", "Oskar", 146, 146],
      ["Stigfinnarna", "Elsa", 131, 131],
    ];
    const tbl = (
      h,
      e,
      rows,
    ) => `<div class="card"><div class="ev" style="border:0;padding:0"><div>${e ? `<span class="eyebrow">${e}</span>` : ""}<h3 style="margin:2px 0 0">${h}</h3></div><span class="btn more">Hela tabellen →</span></div>
      <div class="lgl"><div class="lgl-h"><span>#</span><span>Lag</span><span>Vecka</span><span>Total</span></div>${rows.map(([t, m, w, tot], k) => `<div class="lgl-r"><span class="pl">${k + 1}</span><span class="tm"><span class="mdot t${k % 4}">${t[0]}</span><span><b class="nmb"><span class="nmt">${t}</span></b><span class="sub">${m}</span></span></span><span class="n">${w}p</span><span class="n"><b>${tot}p</b></span></div>`).join("")}</div></div>`;
    return `<h2 style="margin-top:0">Ligor</h2>${inviteBanner()}<div class="lg-locked"><div class="lg-blur" aria-hidden="true">${tbl("Veckans manager", "Topp 5 · Omgång 1", fake)}${tbl(
      "Demoligan",
      DX ? "" : "5 spelare",
      fake
        .slice()
        .reverse()
        .map((x, k, a) => [x[0], x[1], a[a.length - 1 - k][2], a[a.length - 1 - k][3]]),
    )}</div>
      <div class="lg-lock"><div class="lg-lock-in"><span class="lg-lock-ic"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2.5"/><path d="M8 11V7.5a4 4 0 0 1 8 0V11"/></svg></span><h3>Spela mot dina kompisar</h3><p>Logga in för att se ligorna, starta en egen och bjuda in kompisarna.</p><div class="row"><button class="btn on" data-tab="profile" data-authmode="in">Logga in</button><button class="btn" data-tab="profile" data-authmode="up">Skapa konto</button></div></div></div></div>`;
  }
  const played = leagueRows.GLOBAL ? leagueRows.GLOBAL.length && standings("GLOBAL").cur !== undefined : hasStarted(LIVE),
    n = myLeagues.length;
  return `<h2 style="margin-top:0">Ligor</h2>${inviteBanner()}
  ${isLive() ? "" : `<p class="note" style="margin:0 0 12px;color:var(--warn)">Du är i en övningsomgång. Ligor räknar bara säsongen.</p>`}
  ${isLive() && played ? `<section class="rail" aria-label="Topplistor">${weekCard()}${globalCard()}</section>` : ""}
  ${n ? `<div class="rail-t"><h3 class="rail-h">Dina ligor</h3><button class="btn" data-newlg="1">Ny liga</button></div>` : ""}
  ${
    n
      ? `<section class="rail" aria-label="Dina ligor">${myLeagues
          .map(
            (
              c,
            ) => `<div class="card lg-card"><div class="ev" style="border:0;padding:0"><div><h3 style="margin:2px 0 0">${esc(lgName(c))}</h3></div><button class="btn more" data-lgopen="${esc(c)}">Öppna →</button></div>
    ${leagueTable(c, 5)}<div class="lg-foot"><button class="btn" data-sharesheet="${esc(c)}">Bjud in</button></div></div>`,
          )
          .join("")}</section>`
      : `<div class="card lg-new"><h3>Starta din första liga</h3>${leagueForms()}</div>`
  }
  ${
    isLive() && !played
      ? `<div class="card lg-soon"><h3>Topplistor</h3><div><b>Veckans manager</b><span>från ${dshort(stoDay(lockAt(LIVE)))}</span></div><div><b>Årets manager</b><span>från ${dshort(stoDay(lockAt(LIVE)))}</span></div></div>`
      : ""
  }
  ${tips("leagues", "box")}
  ${adminOn() ? `<div class="card admin" style="margin-top:12px"><div class="ev" style="border:0;padding:0;align-items:center"><div><span class="eyebrow">Admin</span><h3 style="margin:2px 0 0">Demoliga</h3></div><button class="btn on" data-demo="1">Visa demoliga</button></div></div>` : ""}`;
}
/* start a league or join one: on the page while you have none, then in a sheet behind "Ny liga" */
const leagueForms =
  () => `<div class="lg-f"><input class="name" id="newLeague" maxlength="24" placeholder="Ligans namn" value="${esc(newLeague)}" aria-label="Ligans namn"><button class="btn on" id="createLeague">Skapa</button></div>
    <div class="lg-f"><input class="name" id="joinCode" maxlength="40" placeholder="Ligans kod" value="${esc(joinCode)}" aria-label="Ligakod" autocapitalize="characters" autocorrect="off"><button class="btn" id="joinLeague">Gå med</button></div>
    ${leagueMsg ? `<p class="note" role="status" style="margin:8px 0 0">${esc(leagueMsg)}</p>` : ""}`;
function newLeagueSheet() {
  showSheet(
    "newlg",
    "Ny liga",
    `<header class="ih"><div class="hd"><button class="btn" data-close="1">Stäng</button></div><h2>Ny liga</h2></header><div class="lg-sh">${leagueForms()}</div>`,
  );
}
/* after the forms have answered: the page, and the sheet if they stand there */
function leagueFormDone(ok) {
  render();
  if (!document.querySelector('#modal .sheet[data-key="newlg"]')) return;
  if (ok) closeModal();
  else newLeagueSheet();
}
/* the details live in small sheets so the rules page stays short */
const INFO_IC = {
  rules: '<path d="M6 21V4M6 5h12l-3 4.5L18 14H6"/>',
  sum: '<rect x="5" y="3" width="14" height="18" rx="3"/><path d="M8.5 7.5h7M8.5 12h.01M12 12h.01M15.5 12h.01M8.5 16.5h.01M12 16.5h3.5"/>',
  chip: '<path d="M13.5 3 6 13.5h5.5L10.5 21 18 10.5h-5.5z"/>',
  data: '<path d="M5 20v-7M12 20V5M19 20v-10"/>',
  terms: '<path d="M7 3h7l4 4v14H7zM14 3v4h4M10 12h5M10 16h5"/>',
  privacy: '<path d="M12 3l7 3v5.5c0 4.5-3 7.8-7 9.5-4-1.7-7-5-7-9.5V6zM9 12l2.2 2.2L15 10"/>',
  contact: '<rect x="3.5" y="5.5" width="17" height="13" rx="2.5"/><path d="M4.5 7.5 12 13l7.5-5.5"/>',
};
const infoIc = (k) =>
  `<svg class="ii" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${INFO_IC[k]}</svg>`;
/* the bottom button: everything about the rules, the terms and the data in one small menu */
function infoMenu() {
  const it = (attr, ic, l) =>
    `<button type="button" class="rl-l" ${attr}>${infoIc(ic)}<span><b>${l}</b></span><i class="go-ar" aria-hidden="true">→</i></button>`;
  showSheet(
    "infomenu",
    "Regler och villkor",
    `<div class="ih-m"><header class="ih"><div class="hd"><button class="btn" data-close="1">Stäng</button></div><h2>Regler och villkor</h2></header>
   <div class="ih-l">${it('data-gorules="1"', "rules", "Så funkar det")}${it('data-info="points"', "sum", "Så räknas poängen")}${it('data-info="more"', "chip", "Chips, nivåer och ligor")}${it('data-info="data"', "data", "Om datan")}</div>
   <div class="ih-l">${it('data-info="terms"', "terms", "Användarvillkor")}${it('data-info="privacy"', "privacy", "Integritetspolicy")}${it('data-info="contact"', "contact", "Kontakt och anmälan")}</div></div>`,
  );
}
/* the headings of a legal text as a list at its top; a press goes there */
function legalToc(h) {
  const t = [];
  h = h.replace(/<h3>(.*?)<\/h3>/g, (_, x) => `<h3 id="lgl-${t.push(x)}" tabindex="-1">${x}</h3>`);
  return h.replace(
    /(<p class="note">.*?<\/p>)/,
    `$1<details class="ih-toc"><summary>Innehåll</summary><ol>${t.map((x, j) => `<li><button type="button" data-lgl="${j + 1}">${x.replace(/^\d+\. /, "")}</button></li>`).join("")}</ol></details>`,
  );
}
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-lgl]"),
    h = b && document.getElementById("lgl-" + b.dataset.lgl);
  if (!h) return;
  h.scrollIntoView({ block: "start", behavior: RM ? "auto" : "smooth" });
  h.focus({ preventScroll: true });
});
/* the sheets are one book: the row of names under the title goes straight to another one, without closing */
const INFO_TABS = [
  ["points", "Poäng"],
  ["more", "Chips och nivåer"],
  ["data", "Datan"],
  ["terms", "Villkor"],
  ["privacy", "Integritet"],
  ["contact", "Kontakt"],
];
function infoSheet(k) {
  if (!INFO_TABS.some(([i]) => i === k)) k = "points";
  const hd = (t) =>
    `<header class="ih"><div class="hd"><button class="btn" data-close="1">Stäng</button></div><h2>${t}</h2><nav class="ih-n" aria-label="Regler och villkor">${INFO_TABS.map(([i, l]) => `<button type="button" data-info="${i}"${i === k ? ' aria-current="page"' : ""}>${l}</button>`).join("")}</nav></header>`;
  /* one part of the formula: what it is worth stands to the right */
  const li = (h, v, p) => `<li><b>${h}</b><strong>${v}</strong><p>${p}</p></li>`,
    dl = (h, p) => `<details><summary>${h}</summary><p>${p}</p></details>`,
    n = (x) => x.toLocaleString("sv-SE");
  const body = {
    points: () =>
      hd("Så räknas poängen") +
      `<div class="info ih-b"><ol class="ih-scale" aria-label="Vad ett lopp brukar ge">${[
        ["−1", "Fel&shy;stämpling"],
        ["1", "I mål"],
        ["2–5", "Bra lopp"],
        ["8+", "Seger i ett starkt fält"],
      ]
        .map(([v, l], j) => `<li style="--k:${j}"><b>${v}</b><span>${l}</span></li>`)
        .join("")}</ol><p>En riktigt bra vecka för en löpare är runt 10 poäng.</p>
  <h3>Det här läggs ihop</h3><ul class="ih-f">
  ${li("Målgång", "2", "För en godkänd målgång.")}
  ${li("Slagna löpare", "högst 35", "Var och en är värd mellan 0,1 och 2,0 beroende på den slagna löparens klassbetyg. Att slå en av de bästa i H16 är värt ungefär 20 gånger mer än att slå en nybörjare.")}
  ${li("Fart", "högst 18", "18 minus 80 gånger andelen efter vinnaren, aldrig under 0. En löpare 10 % efter vinnaren får 10 innan fältets styrka räknas in.")}
  ${li("Pallplats", "12 · 7 · 4", "För seger, andraplats och tredjeplats.")}
  ${li("Felstämplat, utgått, diskvalificerad", "−5", "Före skalningen, i stället för allt ovan. Ej start ger 0.")}</ul>
  <h3>Sedan multipliceras det</h3><ul class="ih-f">
  ${li("Fältets styrka", "×0,75–1,5", "Gäller fart och pallplats. Beror på hur starka de tio bästa startande är.")}
  ${li("Små startfält", "40–100 %", "Gäller fart och pallplats. 40 % med 3 i mål upp till 100 % med 20 eller fler.")}
  ${li("Loppets vikt", "×1–1,4", "Ungdoms-SM ×1,4. Swedish League, DM och andra mästerskap ×1,2. Allt annat ×1.")}
  ${li("Skalning", "×0,11", "Loppets summa avrundas till heltal, minst 1 för en målgång.")}</ul>
  <h3>Klassbetyg</h3>${MAP ? `<div class="ih-cr" aria-hidden="true"><i></i><span style="--x:0">40</span><span style="--x:.27">56</span><span style="--x:1">99</span></div><p>Siffran på kortet visar löparens plats i sin egen klass: den bästa har 99, en löpare mitt i klassen ungefär 56. När poängen räknas jämförs löparen i stället med alla damer eller alla herrar.</p>` : ""}
  <p>Varje löpares klassbetyg bygger på hur snabbt hen springer jämfört med resten av fältet, justerat för hur starkt fältet var, i alla ${D.events.length} lopp i datan. Det avgör hur mycket en slagen löpare är värd.</p><p>Klassbetyget används bara för att räkna poäng. Priserna använder det aldrig, de bygger bara på resultat från före omgången.</p></div>`,
    more: () =>
      hd("Chips, nivåer och ligor") +
      `<div class="info ih-b"><h3>Chips</h3><p>Varje chip kan användas en gång, och ett per omgång.</p><ul class="ih-c chm">${E.CHIPS.map((c) => `<li class="cc">${chipCard(c)}</li>`).join("")}</ul>
  <h3>Nivåer</h3><ul class="ih-t"><li class="g"><b>Guld</b><span>från ${fm(D.tiers[0])}</span></li><li class="s"><b>Silver</b><span>från ${fm(D.tiers[1])}</span></li><li class="b"><b>Brons</b><span>under ${fm(D.tiers[1])}</span></li></ul>
  <p>Nivån följer priset och priset följer formen, så en löpare kan flytta upp eller ner en nivå. Löpare säljs till dagens pris.</p>
  <h3>Märken</h3><ul class="ih-w"><li><span class="idle y">!</span>Löparen har inte tävlat de senaste 2 spelveckorna</li><li><span class="idle r">!</span>Löparen har inte tävlat de senaste 10 spelveckorna</li><li><span class="entered">✓</span>Löparen är anmäld till ett lopp den här veckan</li></ul>
  <h3>Bra att veta</h3>
  ${dl("Boost", "En boostad löpare i förstalaget räknas ×4. Inget lopp, ingen boost.")}
  ${dl("Flytta mellan lagen", "Flytta löpare mellan förstalaget och andralaget när som helst innan omgången startar.")}
  ${dl("Veckor som hoppas över", "En spelvecka behöver minst två stora tävlingar (minst 100 anmälda och minst 5 av spelets topplöpare). En vecka som hoppas över ger inga poäng, byten är fria och chips kan inte spelas.")}
  ${dl("När laget låses", `Din trupp sparas av sig själv och låses kvällen före veckans första stora tävling, kl 20:00. Är den inte komplett spelar din senaste kompletta trupp. Säsongen pågår ${dshort(D.rounds[LIVE].start)} till ${dshort(D.rounds[E.R - 1].end)}.`)}
  ${dl("Ligor", "Andra managers ser ditt lag och dina poäng när en omgång har startat, aldrig innan.")}</div>`,
    data: () =>
      hd("Om datan") +
      `<div class="info ih-b"><ul class="ih-k"><li><b>${n(D.events.length)}</b><span>lopp sedan ${dshort(D.events[0].date)}</span></li><li><b>${n(D.runners.filter((x) => x.p).length)}</b><span>löpare med minst 3 starter</span></li><li><b>${dshort(D.asof)}</b><span>senaste resultatet</span></li></ul>
  ${dl("Vilka lopp räknas?", `D/H 16–21-resultat från ${D.events.length} lopp mellan ${dshort(D.events[0].date)} och ${dshort(D.events[D.events.length - 1].date)}, varje klass med minst 3 i mål. Bara riktiga tävlingar räknas: riktiga H/D 16-, 18-, 20- och 21-klasser (vanliga eller elit), minst två av åldersgrupperna i loppet (en för mästerskap), och inga klubbmästerskap, träningstävlingar, ungdomsserier, MTBO eller OL-skytte. Stafetter räknas på lagets resultat; patrull och sammanlagt räknas inte.`)}
  ${dl("Var kommer resultaten ifrån?", "Från liveresultat.orientering.se, där arrangörerna publicerar sina resultat, och bara för svenska lopp. En grön ✓ visar en löpare som är anmäld till ett lopp den här veckan.")}
  ${dl("Hur ofta uppdateras det?", `Sidan uppdateras med nya lopp varje dag. Datan gäller till och med ${dshort(D.asof)}. Priserna för varje omgång bygger bara på lopp före den.`)}
  ${dl("Lopp som pågår eller saknas", "Lopp som pågår, eller som inte finns på liveresultat än (som O-Event 6–8 november), visas i schemat och räknas när en klass har 3 eller fler i mål.")}
  <h3>Så sätts priset</h3>
  ${dl("Placeringen i klassen", "Priset kommer från löparens placering i sin klass (H16, D21 och så vidare) efter ett viktat snitt av tidigare poäng, där senare lopp väger tyngre. I varje klass kostar den bästa löparen €2 000 och resten av fältet går ner till €250. Stora klasser har fler dyra platser: i H21 kostar ungefär 60 löpare €900 eller mer, i en mindre klass som D20 ungefär 25.")}
  ${dl("Nya löpare", "Löpare med få eller inga lopp i spelets klasser, som de som just kommit upp i 16, prissätts till stor del efter hur de gick på senaste O-Ringen.")}
  ${dl("Mellan två omgångar", "Ett pris höjs med högst €100 (utom från €250, där det sätts fritt), och den som inte har sprungit sedan förra omgången behåller sitt pris.")}</div>`,
  };
  /* ---------- terms, privacy and the contact point ---------- */
  const lk = (k, t) => `<button class="linkish" data-info="${k}">${t}</button>`;
  body.terms = () =>
    hd("Användarvillkor") +
    `<div class="info ih-b legal">
  <p class="note">Gäller från ${LEGAL_DATE}. Genom att skapa ett konto godkänner du villkoren.</p>
  <h3>1. Om tjänsten</h3><p>Fantasy Orientering är ett gratis, ideellt fanprojekt som drivs av Malte Hallman som privatperson. Det har ingen koppling till Svenska Orienteringsförbundet (Svensk Orientering), liveresultat.orientering.se eller någon klubb eller arrangör, och är inte godkänt av dem. Namn och varumärken som nämns tillhör sina ägare.</p>
  <h3>2. Inga pengar, inga priser</h3><p>Spelet är gratis. Det finns inga insatser, inga avgifter och inga vinster i pengar eller annat värde, och spelet är inte ett spel om pengar. Om deltagarna i en privat liga själva bestämmer om något pris sker det helt utanför tjänsten och på deras eget ansvar.</p>
  <h3>3. Ditt konto</h3><p>Du måste vara minst 13 år för att skapa ett konto. Ett konto per person. Håll ditt lösenord för dig själv. Du kan radera ditt konto när som helst på Profilsidan.</p>
  <h3>4. Uppförande</h3><p>Managernamn, lagnamn, ligors namn och bilder får inte vara kränkande, hotfulla, diskriminerande, sexuella eller olagliga, får inte utge sig för att vara någon annan och får inte innehålla reklam. Ladda bara upp bilder som du har rätt att använda. Foton av någon under 18 år kräver tillstånd från en vårdnadshavare. Försök inte störa tjänsten eller komma åt andras konton.</p>
  <h3>5. Vad vi får göra</h3><p>Vi kan utan förvarning ändra eller ta bort namn, bilder och ligor och stänga av eller radera konton som bryter mot villkoren. Det du laddar upp äger du, men du ger oss rätt att visa det i spelet så länge det finns kvar.</p>
  <h3>6. Resultat och poäng</h3><p>Resultaten kommer från offentliga källor och kan vara fel, sena eller ändras i efterhand. Poäng och tabeller kan då räknas om. Spelets poäng är bara för skojs skull och ger ingen rätt till något.</p>
  <h3>7. Ansvar</h3><p>Tjänsten tillhandahålls i befintligt skick, utan garantier. Den kan ändras, ha fel, vara nere eller läggas ned när som helst utan ersättning. Så långt lagen tillåter ansvarar vi inte för skador eller förluster som uppstår av att använda eller inte kunna använda tjänsten.</p>
  <h3>8. Anmäl innehåll eller begär borttagning</h3><p>Anmäl namn eller bilder som bryter mot villkoren, eller be att en löpare tas bort, via ${lk("contact", "kontaktformuläret")}. Den som har rättigheter till material som visas här, till exempel en arrangör, en kartägare eller Svenska Orienteringsförbundet, kan begära att det tas bort. Vi tar bort det skyndsamt.</p>
  <h3>9. Ändringar och lag</h3><p>Villkoren kan ändras. Vid större ändringar meddelar vi det i spelet. Svensk lag gäller.</p>
  <p>${lk("privacy", "Integritetspolicy")} · ${lk("contact", "Kontakt och anmälan")}</p></div>`;
  body.privacy = () =>
    hd("Integritetspolicy") +
    `<div class="info ih-b legal">
  <p class="note">Gäller från ${LEGAL_DATE}.</p>
  <h3>Personuppgiftsansvarig</h3><p>${CONTROLLER} Frågor och begäranden skickas via ${lk("contact", "kontaktformuläret")}.</p>
  <h3>Löpare i spelet</h3><p><b>Vilka uppgifter:</b> namn, klubb, klass, resultat och anmälningar i D/H 16–21 från offentliga resultat- och anmälningslistor. Inga födelsedatum, adresser eller kontaktuppgifter. Löpare under 15 år är inte med.</p>
  <p><b>Varför och på vilken grund:</b> för att spelet ska kunna räkna poäng på riktiga lopp. Grunden är berättigat intresse (GDPR artikel 6.1 f). Uppgifterna är redan offentliga idrottsresultat, urvalet är litet och varje löpare kan invända och tas bort. <b>Du kan invända när som helst</b> via ${lk("contact", "kontaktformuläret")}, inget konto behövs. Då tar vi bort löparen ur spelet, och uppgiften används inte igen.</p>
  <p><b>Foton på löpare</b> visas bara om löparen själv, eller en vårdnadshavare för den som är under 18, har skickat in dem (samtycke, artikel 6.1 a). Samtycket kan återkallas när som helst, och då tas fotot bort.</p>
  <h3>Ditt konto</h3><p><b>Vilka uppgifter:</b> e-postadress, lösenord (som bara sparas krypterat), managernamn, lagnamn, bild, trupper, poäng och ligor. Andra spelare ser ditt managernamn, lagnamn, bild, trupper och poäng, aldrig din e-post.</p>
  <p><b>Logga in med Google:</b> om du väljer det får vi din e-postadress, ditt namn och din profilbild från Google. E-postadressen används för inloggningen. Namnet och bilden sparas i inloggningssystemet men visas aldrig för andra spelare. Bara förnamnet används som managernamn tills du har valt ett eget. Vi läser inget annat från ditt Google-konto, och uppgifterna från Google används inte för reklam och lämnas inte ut till någon annan. Du kan ta bort kopplingen i ditt Google-konto (myaccount.google.com, under Säkerhet) eller radera ditt konto här.</p>
  <p><b>Varför och på vilken grund:</b> för att driva ditt konto och spelet (avtal, artikel 6.1 b). <b>Hur länge:</b> tills du raderar kontot. Då raderas allt i det direkt. Om tjänsten läggs ned raderas alla konton.</p>
  <h3>Kontaktformuläret</h3><p>Det du skriver, och kontaktuppgifter om du lämnar dem, används bara för att hantera ditt ärende (berättigat intresse) och raderas när ärendet är klart.</p>
  <h3>Vilka som behandlar uppgifterna åt oss</h3><p><b>Supabase</b> (databas och inloggning, servrar i Frankfurt, EU). <b>Google</b> (bara om du loggar in med Google). <b>Vercel</b> (webbhotell och besöksstatistik). Vercel är ett amerikanskt företag som omfattas av EU:s och USA:s dataskyddsramverk, och dess servrar kan se din IP-adress när sidan laddas. <b>GitHub</b> (sajtens kod och den gamla adressen). Vi säljer eller lämnar aldrig ut uppgifter till någon annan.</p>
  <h3>Cookies och lagring</h3><p>Inga reklam- eller spårningscookies. Webbläsaren sparar ditt lag och din inloggning lokalt (localStorage). Det behövs för att tjänsten ska fungera och kräver därför inget samtycke. Besök räknas med Vercel Web Analytics utan cookies och utan något som kan peka ut dig. Typsnitt och kod hämtas från den här sajten, inte från Google eller andra.</p>
  <h3>Dina rättigheter</h3><p>Du kan begära att få veta vilka uppgifter vi har om dig, få dem rättade, raderade eller begränsade, få ut dem (dataportabilitet) och invända mot behandlingen. Skicka din begäran via ${lk("contact", "kontaktformuläret")}, så svarar vi inom en månad. Är du missnöjd kan du klaga hos Integritetsskyddsmyndigheten (imy.se).</p>
  <p>Inga automatiska beslut med rättslig verkan fattas om dig. Uppgifterna används inte för reklam eller profilering.</p>
  <p>${lk("terms", "Användarvillkor")} · ${lk("contact", "Kontakt och anmälan")}</p></div>`;
  body.contact = () =>
    hd("Kontakt och anmälan") +
    `<div class="info ih-b"><p>Här kan du be att en löpare tas bort, anmäla ett namn eller en bild, fråga om dina personuppgifter eller kontakta oss om något annat. Inget konto behövs. Vi läser allt och svarar om du lämnar en kontaktuppgift.</p>
   <div class="field"><label for="rmKind">Gäller</label><select class="name" id="rmKind">${[
     ["runner", "Ta bort en löpare ur spelet"],
     ["report", "Anmäl ett namn, en bild eller en liga"],
     ["rights", "Mina personuppgifter (se, rätta, radera …)"],
     ["privacy", "Upphovsrätt eller annat material som ska bort"],
     ["other", "Något annat"],
   ]
     .map(([v, l]) => `<option value="${v}" ${rmF.kind === v ? "selected" : ""}>${l}</option>`)
     .join("")}</select></div>
   <div class="field"><label for="rmRunner">${rmF.kind === "runner" ? "Löparens namn och klubb" : rmF.kind === "report" ? "Vilket namn, lag eller vilken liga" : "Ämne"}</label><input class="name" id="rmRunner" maxlength="120" value="${esc(rmF.runner)}" autocomplete="off"></div>
   <div class="field"><label for="rmMsg">Meddelande${rmF.kind === "runner" ? " (frivilligt)" : ""}</label><textarea class="name" id="rmMsg" maxlength="1000" rows="4">${esc(rmF.msg)}</textarea></div>
   <div class="field"><label for="rmContact">E-post eller telefon om du vill ha svar${rmF.kind === "rights" ? "" : " (frivilligt)"}</label><input class="name" id="rmContact" maxlength="200" value="${esc(rmF.contact)}" autocomplete="email"></div>
   <div class="row" style="margin-top:10px"><button class="btn on" id="rmSend" ${rmBusy ? "disabled" : ""}>Skicka</button>${rmStat ? `<span class="note">${esc(rmStat)}</span>` : ""}</div>
   <p class="note" style="margin:14px 0 0">${lk("privacy", "Integritetspolicy")} · ${lk("terms", "Användarvillkor")}</p></div>`;
  let h = body[k]();
  if (k === "terms" || k === "privacy") h = legalToc(h);
  /* from one of these sheets to another: the same sheet turns its page */
  const sh = document.querySelector('#modal .sheet[data-key^="info|"]'),
    turn = sh && sh.dataset.key !== "info|" + k;
  if (turn) {
    sh.dataset.key = "info|" + k;
    sh.innerHTML = dxTypo(h);
    smTag(sh, SM_DEPTH);
    sh.classList.add("turn");
    sh.scrollTop = sh.parentNode.scrollTop = 0;
  } else showSheet("info|" + k, "Regler och villkor", dxTypo(h));
  const on = document.querySelector("#modal .ih-n [aria-current]");
  if (on) on.parentNode.scrollLeft = on.offsetLeft - (on.parentNode.clientWidth - on.offsetWidth) / 2;
}
