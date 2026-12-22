function reviewCard() {
  if (!adminOn()) return "";
  const byId = RI;
  return `<div class="card"><h3>Foton som väntar på godkännande (${pendingPhotos.length})</h3>
   <p class="note" style="margin:0 0 10px">Godkänn bara foton som tydligt visar löparen. För löpare i D/H 16 och 18 måste en förälder eller vårdnadshavare skicka fotot.</p>
   <div class="review">${
     pendingPhotos
       .map((x) => {
         const i = byId.get(x.runner_id);
         return `<div class="it"><img src="${esc(photoPublic(x.path))}" alt=""><div><b>${esc(i !== undefined ? nameOf(i) : x.runner_id)}</b><div class="sub">${i !== undefined ? esc(D.runners[i].k + ", " + clubOf(i)) : "Löparen finns inte i nuvarande data"}</div><div class="sub">${{ self: "Skickat av löparen", guardian: "Skickat av en förälder eller vårdnadshavare", admin: "Tillagt av en admin" }[x.relation] || ""}, ${dshort(String(x.created_at).slice(0, 10))}</div></div>
     <div class="row"><button class="btn on" data-phok="${esc(x.id)}">Godkänn</button><button class="btn" data-phno="${esc(x.id)}">Neka</button></div></div>`;
       })
       .join("") || `<p class="note" style="margin:0">Inget att granska.</p>`
   }</div></div>`;
}
function teamHero() {
  let r = R();
  if (D.rounds[r].skip && nextPlayed(r) >= 0) r = nextPlayed(r);
  const rd = D.rounds[r],
    ms = lockAt(r) - Date.now(),
    d = Math.floor(ms / 864e5),
    u = comps(r),
    first = u[0];
  const title = first
    ? esc(first.n.replace(/:.*/, "").replace(/,.*/, ""))
    : rd.launch
      ? "Sverigepremiären"
      : "Veckan från " + dshort(rd.start);
  const cd = isFinal(r) ? "Klar" : hasStarted(r) ? "Pågår" : ms < 864e5 ? Math.max(1, Math.ceil(ms / 36e5)) + " tim" : d + " dagar";
  /* the map theme says it shorter: "5 Dagar" and a padlock */
  const soon = !hasStarted(r) && !isFinal(r),
    left = MAP
      ? `<b>${cd.replace(/[a-z]/, (c) => c.toUpperCase())}</b>${soon ? `<svg class="lk" viewBox="0 0 24 24" aria-hidden="true"><path d="M7.5 10.5V7.6a4.5 4.5 0 0 1 9 0v2.9" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/><rect x="4.6" y="10" width="14.8" height="11" rx="3" fill="currentColor"/></svg><span class="sr"> till låsning</span>` : ""}`
      : `<b>${cd}</b>${soon ? " till låsning" : ""}`;
  return `<section class="hm-hero lag-hero" aria-labelledby="lagT">${(DX && dxMap("hm-img")) || (MAP && " ") || `<picture class="hm-img"><source media="(min-width:700px)" srcset="img/lag-skog-2000.jpg"><img src="img/lag-skog-1100.jpg" alt="" decoding="async"></picture>`}
   <div class="hm-txt"><span class="hm-k">${esc(rdName(rd))} · ${esc(dshort(rd.start))} – ${esc(dshort(rd.end))}</span><h2 id="lagT">${title}</h2>
    <div class="lag-meta"><span class="lag-cd">${left}</span><button class="btn more" data-week="${r}">Veckokalender ${MAP ? `<i class="go-ar" aria-hidden="true">→</i>` : "→"}</button></div></div></section>`;
}
function renderHero() {
  const show = tab === "team" && !inUI() && isLive();
  const w = (t, i0) =>
    t
      .split(" ")
      .map((x, k) => `<span class="w" style="--i:${i0 + k}">${esc(x)}</span>`)
      .join(" ");
  if (!show && tab === "team" && !done()) {
    setHTML($("#hero"), teamHero());
    return;
  }
  setHTML(
    $("#hero"),
    show
      ? `<div class="intro"><div><h1 style="margin-top:4px">${w("Välj tio.", 0)}<br>${w("Dubbla ditt A-lag.", 2)}<br><em>${w("Slå alla.", 6)}</em></h1>
   <div class="row"><button class="btn go" style="width:auto" data-tab="profile" data-authmode="in">Logga in</button><button class="btn" data-tab="profile" data-authmode="up">Skapa ett konto</button></div></div></div>`
      : "",
  );
}

function renderTicker() {}
