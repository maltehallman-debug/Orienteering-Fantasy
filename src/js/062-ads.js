/* ---------- ads, only in the demo. ?demo=live&reklam=1: an experiment with unpaid ads for CourseCraft (coursecraft.se).
   ?demo=live&reklam=2: for the game itself, in the same two places: find your own card, put your photo on it, tell a friend ----------
   The texts follow their own front page. The pictures are theirs (their share picture and app icon). */
const ADS_US = !!window.__DEMO && /[?&]reklam=2/.test(location.search);
const ADS_ON = !!window.__DEMO && /[?&]reklam=1/.test(location.search);
const AD_URL = "https://coursecraft.se/";
const adLink = (cls, inner) => `<a class="${cls}" href="${AD_URL}" target="_blank" rel="noopener">${inner}</a>`;
/* a made-up card: the headlamp figure, and on your own the mark where the photo goes */
const adCard = (tier, d, name, you) =>
  `<span class="ad-c"><span class="lc pc fifa-${tier}"><span class="pc-bg">${PC_ART}</span><span class="pc-face">${pcBust(d)}</span>${you ? `<span class="pc-boost">${PH_CAM}Din bild</span>` : ""}<b class="pc-name">${name}</b></span></span>`;
const adUs = () =>
  `<section class="ad-us" aria-label="Lägg till din bild"><div class="ad-fan" aria-hidden="true">${adCard("silver", 1, "Kompis")}${adCard("gold", 0, "Du", 1)}${adCard("bronze", 0, "Kompis")}</div><div class="ad-t"><b>Sätt ditt ansikte på kortet</b><span>Sök upp dig själv och lägg till en bild. Bakgrunden tas bort automatiskt. Tipsa sedan kompisarna så att de också syns.</span><div class="ad-b"><button type="button" class="btn on" data-adfind="1">Hitta ditt kort</button><button type="button" class="btn" data-adtell="1">Tipsa en kompis</button></div></div></section>`;
const adUsLine = () =>
  `<button type="button" class="ad-line ad-usl" data-adfind="1"><i aria-hidden="true">${PH_CAM}</i><span class="ad-t"><b>Är du med i spelet?</b><span>Lägg till din bild på kortet</span></span></button>`;
/* the runner list, ready to type a name in */
function adFind() {
  nav(() => {
    tab = "team";
  });
  setTimeout(() => {
    const q = document.getElementById("q");
    if (!q) return;
    q.focus({ preventScroll: true });
    q.scrollIntoView({ behavior: RM ? "auto" : "smooth", block: "center" });
  }, 350);
}
async function adTell() {
  const url = "https://www.fantasyorientering.se/",
    text = "Kolla om du är med i Fantasy Orientering och lägg till din bild på kortet!";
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
    : ADS_US
      ? adUs()
      : "";
/* team page: one line under the week's races */
const adLine = () =>
  ADS_ON
    ? adLink(
        "ad-line",
        `<img src="img/reklam-coursecraft-ikon.webp" width="180" height="180" alt="" loading="lazy" decoding="async"><span class="ad-t"><b>CourseCraft ↗</b><span>Avancerad och enkel banläggning</span></span>`,
      )
    : ADS_US
      ? adUsLine()
      : "";
