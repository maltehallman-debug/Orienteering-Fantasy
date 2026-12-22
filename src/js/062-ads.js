/* ---------- the game's own ad, for every player: find your own card, put your photo on it. Who has sent a photo is asked to
   tell a friend instead. In its two places the demo can show an experiment instead, unpaid ads for CourseCraft (?demo=live&reklam=1) ----------
   The texts follow their own front page. The pictures are theirs (their share picture and app icon). */
const adOwn = () => !PHOTOS_OFF && inUI();
const adHas = () => myPhotos.some((x) => x.status === "approved" || x.status === "pending");
const ADS_ON = !!window.__DEMO && /[?&]reklam=1/.test(location.search);
const AD_URL = "https://coursecraft.se/";
const adLink = (cls, inner) => `<a class="${cls}" href="${AD_URL}" target="_blank" rel="noopener">${inner}</a>`;
/* a made-up card: the headlamp figure, and on your own the mark where the photo goes */
const adCard = (tier, d, name, you) =>
  `<span class="ad-c"><span class="lc pc fifa-${tier}"><span class="pc-bg">${PC_ART}</span><span class="pc-face">${pcBust(d)}</span>${you ? `<span class="pc-boost">${PH_CAM}Din bild</span>` : ""}<b class="pc-name">${name}</b></span></span>`;
const adUs = () => {
  const has = adHas(),
    find = `<button type="button" class="btn ${has ? "" : "on"}" data-adfind="1">${has ? "Hitta ett kort" : "Hitta ditt kort"}</button>`,
    tell = `<button type="button" class="btn ${has ? "on" : ""}" data-adtell="1">Tipsa en kompis</button>`;
  return `<section class="ad-us" aria-label="Bilder på korten"><div class="ad-fan" aria-hidden="true">${adCard("silver", 1, "Kompis")}${adCard("gold", 0, has ? "Kompis" : "Du", !has)}${adCard("bronze", 0, "Kompis")}</div><div class="ad-t"><b>${has ? "Få med kompisarna på korten" : "Sätt ditt ansikte på kortet"}</b><span>${has ? "Du har redan lagt till en bild. Tipsa kompisarna så att de också söker upp sig och lägger till sin." : "Sök upp dig själv och lägg till en bild. Bakgrunden tas bort automatiskt. Tipsa sedan kompisarna så att de också syns."}</span><div class="ad-b">${has ? tell + find : find + tell}</div></div></section>`;
};
/* two photo prints, a friend and you, and an arrow that moves like the other ones */
const adUsLine = () => {
  const has = adHas();
  return `<button type="button" class="ad-line ad-usl" ${has ? "data-adtell" : "data-adfind"}="1"><span class="ad-ph" aria-hidden="true"><i>${pcBust(1)}</i><i>${pcBust(0)}</i></span><span class="ad-t"><b>${has ? "Kompisarna på korten" : "Din bild på kortet"} ${goAr()}</b><span>${has ? "Tipsa dem att lägga till sin bild" : "Sök upp dig och lägg till"}</span></span></button>`;
};
/* who came from the ad sees "Lägg till foto" pulse on the runner's profile, until it is pressed or five minutes have gone */
let adAt = 0;
const adSeek = () => Date.now() - adAt < 3e5;
/* the runner list, ready to type a name in. The focus is set in the press itself: a phone opens its keyboard only then */
function adFind() {
  adAt = Date.now();
  /* pressed in a sheet: it closes without a step back in the history, which would scroll the page back */
  if (document.querySelector("#modal .modal")) {
    try {
      history.replaceState({ ...history.state, sheet: 0 }, "");
    } catch (e) {}
    closeModal();
  }
  if (tab !== "team")
    nav(() => {
      tab = "team";
    });
  const q = () => document.getElementById("q");
  if (!q()) return;
  q().focus({ preventScroll: true });
  /* near the top, so the names found show above the keyboard; once more when the page has settled */
  const go = (how) => {
    const e = q();
    if (!e) return;
    if (document.activeElement !== e) e.focus({ preventScroll: true });
    window.scrollTo({ top: e.getBoundingClientRect().top + scrollY - 135, behavior: RM ? "auto" : how });
  };
  go("smooth");
  setTimeout(go, 450, "smooth");
}
async function adTell() {
  const url = "https://www.fantasyorientering.se/",
    text =
      Date.now() < PUBLIC_MS
        ? "Du kan finnas som kort i Fantasy Orientering! Spelet öppnar för alla 1 mars, då kan du lägga till din bild."
        : "Kolla om du är med i Fantasy Orientering och lägg till din bild på kortet!";
  try {
    if (navigator.share) return await navigator.share({ title: "Fantasy Orientering", text, url });
    await navigator.clipboard.writeText(text + " " + url);
    setSay("Texten är kopierad");
  } catch (e) {
    if (!e || e.name !== "AbortError") setSay("Det gick inte att dela");
  }
}
/* start page: a box of its own after the news */
const adHome = () =>
  ADS_ON
    ? adLink(
        "ad-box",
        `<img src="img/reklam-coursecraft.webp" width="1200" height="630" alt="CourseCraft" loading="lazy" decoding="async"><span class="ad-t"><b>Avancerad och enkel banläggning</b><span>Lägg banan, gör layouten och exportera till Livelox, direkt i webbläsaren.</span><i>coursecraft.se ↗</i></span>`,
      )
    : adOwn()
      ? adUs()
      : "";
/* team page: one line under the week's races */
const adLine = () =>
  ADS_ON
    ? adLink(
        "ad-line",
        `<img src="img/reklam-coursecraft-ikon.webp" width="180" height="180" alt="" loading="lazy" decoding="async"><span class="ad-t"><b>CourseCraft ↗</b><span>Avancerad och enkel banläggning</span></span>`,
      )
    : adOwn()
      ? adUsLine()
      : "";
