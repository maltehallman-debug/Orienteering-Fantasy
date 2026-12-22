/* ---------- an experiment: unpaid ads for CourseCraft (coursecraft.se), only in the demo (?demo=live&reklam=1) ----------
   What the texts say comes from their own front page. The drawing is ours; their logo is not used. */
const ADS_ON = !!window.__DEMO && /[?&]reklam=1/.test(location.search);
const AD_URL = "https://coursecraft.se/";
/* a piece of an orienteering map with a course on it */
const AD_MAP = `<svg class="ad-map" viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="320" height="180" fill="#fff"/>
  <path d="M-5 120C40 92 84 132 122 112S180 150 172 190H-5zM232-5C226 34 262 52 325 40V-5z" fill="#c9e8b5"/><path d="M196 70c26-14 62-8 70 12s-18 36-44 32-50-30-26-44z" fill="#ffd98a"/>
  <path d="M-5 34C40 30 58 62 104 58S168 14 214 20" fill="none" stroke="#2ea7e0" stroke-width="3"/>
  <g fill="none" stroke="#c9753d" stroke-width="1.4"><path d="M-5 78C50 60 86 96 140 84S236 40 325 66"/><path d="M-5 96C52 78 90 114 146 102S240 142 325 118"/><path d="M-5 146C60 126 104 160 160 142S262 170 325 146"/><ellipse cx="70" cy="22" rx="34" ry="13"/><ellipse cx="70" cy="22" rx="18" ry="6"/><ellipse cx="286" cy="92" rx="22" ry="12"/></g>
  <path d="M120-5C132 40 110 74 134 110s14 50 8 75" fill="none" stroke="#111" stroke-width="1.6" stroke-dasharray="7 4"/>
  <g fill="none" stroke="#a626a4" stroke-width="3.2"><path d="M36 122l12 20H24z"/><path d="M46 126l46-32M114 74l52-18M190 57l56 38M247 108l-29 22"/><circle cx="102" cy="84" r="12"/><circle cx="178" cy="50" r="12"/><circle cx="257" cy="101" r="12"/><circle cx="207" cy="138" r="12"/><circle cx="207" cy="138" r="7"/></g>
  <g fill="#a626a4" font-family="var(--font)" font-size="18" font-weight="700"><text x="84" y="66">1</text><text x="194" y="38">2</text><text x="274" y="94">3</text></g></svg>`;
const adLink = (cls, inner) => `<a class="${cls}" href="${AD_URL}" target="_blank" rel="noopener">${inner}</a>`;
/* start page: a box of its own after the news */
const adHome = () =>
  ADS_ON
    ? adLink(
        "ad-box",
        `${AD_MAP}<span class="ad-t"><small>Obetald reklam</small><b>Lägg egna banor i webbläsaren</b><span>CourseCraft är ett banläggningsprogram för orientering. Lägg banan, gör layouten och exportera till Livelox.</span><i>coursecraft.se ↗</i></span>`,
      )
    : "";
/* team page: one line under the week's races */
const adLine = () =>
  ADS_ON
    ? adLink(
        "ad-line",
        `${AD_MAP}<span class="ad-t"><small>Obetald reklam</small><b>CourseCraft</b><span>Banläggning direkt i webbläsaren ↗</span></span>`,
      )
    : "";
