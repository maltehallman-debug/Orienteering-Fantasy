/* ---------- an experiment: unpaid ads for CourseCraft (coursecraft.se), only in the demo (?demo=live&reklam=1) ----------
   The texts follow their own front page. The pictures are theirs (their share picture and app icon). */
const ADS_ON = !!window.__DEMO && /[?&]reklam=1/.test(location.search);
const AD_URL = "https://coursecraft.se/";
const adLink = (cls, inner) => `<a class="${cls}" href="${AD_URL}" target="_blank" rel="noopener">${inner}</a>`;
/* start page: a box of its own after the news */
const adHome = () =>
  ADS_ON
    ? adLink(
        "ad-box",
        `<img src="img/reklam-coursecraft.webp" width="1200" height="630" alt="CourseCraft" loading="lazy" decoding="async"><span class="ad-t"><small>Obetald reklam</small><b>Avancerad och enkel banläggning</b><span>Lägg banan, gör layouten och exportera till Livelox, direkt i webbläsaren.</span><i>coursecraft.se ↗</i></span>`,
      )
    : "";
/* team page: one line under the week's races */
const adLine = () =>
  ADS_ON
    ? adLink(
        "ad-line",
        `<img src="img/reklam-coursecraft-ikon.webp" width="180" height="180" alt="" loading="lazy" decoding="async"><span class="ad-t"><small>Obetald reklam</small><b>CourseCraft ↗</b><span>Avancerad och enkel banläggning</span></span>`,
      )
    : "";
