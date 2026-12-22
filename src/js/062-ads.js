/* ---------- the made-up cards in the tips (063-ad-boxes.js), the way to your own card, and the demo's experiment: on the
   start page and the team page it can show unpaid ads for CourseCraft instead of the tips (?demo=live&reklam=1) ----------
   The texts follow their own front page. The pictures are theirs (their share picture and app icon). */
const ADS_ON = !!window.__DEMO && /[?&]reklam=1/.test(location.search);
const AD_URL = "https://coursecraft.se/";
const adLink = (cls, inner) => `<a class="${cls}" href="${AD_URL}" target="_blank" rel="noopener">${inner}</a>`;
/* a made-up card: the headlamp figure, and on your own the mark where the photo goes */
const adCard = (tier, d, name, you) =>
  `<span class="ad-c"><span class="lc pc fifa-${tier}"><span class="pc-bg">${PC_ART}</span><span class="pc-face">${pcBust(d)}</span>${you ? `<span class="pc-boost">${PH_CAM}Din bild</span>` : ""}<b class="pc-name">${name}</b></span></span>`;
/* who came from the ad sees "Lägg till foto" beat three times on the runner's profile, until it is pressed or five minutes have gone */
let adAt = 0;
const adSeek = () => Date.now() - adAt < 3e5;
/* a sheet closes without a step back in the history, which would scroll the page back */
function sheetAway() {
  if (!document.querySelector("#modal .modal")) return;
  try {
    history.replaceState({ ...history.state, sheet: 0 }, "");
  } catch (e) {}
  closeModal();
}
/* the runner list, ready to type a name in. The focus is set in the press itself: a phone opens its keyboard only then */
function adFind() {
  adAt = Date.now();
  sheetAway();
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
    : tips("home", "box");
/* team page: one line under the week's races */
const adLine = () =>
  ADS_ON
    ? adLink(
        "ad-line",
        `<img src="img/reklam-coursecraft-ikon.webp" width="180" height="180" alt="" loading="lazy" decoding="async"><span class="ad-t"><b>CourseCraft ↗</b><span>Avancerad och enkel banläggning</span></span>`,
      )
    : tips("team", "line");
