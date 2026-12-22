/* ---- badges ---- */
const BDG_TIER = {
  navy: ["#0a5a96", "#003c68", "#ffe74d"],
  gold: ["#fbe08a", "#d4a21e", "#5a2a06"],
  silver: ["#f1f5f9", "#9eadc2", "#1d2a3d"],
  bronze: ["#f6b27a", "#c4460c", "#3f1308"],
};
const BDG_ICON = {
  beta: (c) =>
    `<text x="32" y="41.5" text-anchor="middle" font-family="Montserrat,Arial,sans-serif" font-weight="900" font-size="25" fill="${c}">β</text>`,
  trophy: (c) =>
    `<path d="M23 20h18v6c0 6-4 10-9 10s-9-4-9-10z M23 23h-4c0 5 2 7 5 7 M41 23h4c0 5-2 7-5 7 M32 36v6 M26 45h12" fill="none" stroke="${c}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`,
  star: (c) => `<path d="m32 19 3.9 8.3 9.1 1.1-6.7 6.2 1.8 9-8.1-4.6-8.1 4.6 1.8-9-6.7-6.2 9.1-1.1z" fill="${c}"/>`,
  bolt: (c) => `<path d="M34 18 23 34h8l-2 12 11-16h-8z" fill="${c}"/>`,
  flag: (c) =>
    `<rect x="22" y="22" width="20" height="20" fill="#fff" stroke="${c}" stroke-width="2"/><path d="M22 22h20L22 42z" fill="#f47b20"/>`,
  compass: (c) =>
    `<circle cx="32" cy="32" r="12" fill="none" stroke="${c}" stroke-width="3"/><path d="m36.5 27.5-3 6-6 3 3-6z" fill="${c}"/>`,
};
/* the beta badge is the compass medal: navy medal with a compass rose and needle, "BETA", on a yellow ribbon.
   mini = the small one next to a name in the league tables */
function compassMedal(mini) {
  /* the beta tester medal: three contour lines like a small hill on the map with a red dot on the top, only lines so
     the page shows through the middle, and "BETA" on a yellow pill. The mini (next to a name) is two lines and the dot */
  const N = "#003c68",
    R = "#e5484d";
  if (mini)
    return `<svg class="tk-mini cm-mini" viewBox="-32 -32 64 64" aria-hidden="true"><g fill="none" stroke="${N}" stroke-linejoin="round"><path d="M-26 5C-29-9-19-24-3-26 11-29 26-19 27-4 29 10 19 24 3 26-12 29-24 19-26 5Z" stroke-width="5.5"/><path d="M-11 2C-12-5-6-11 1-11 8-11 12-5 11 2 10 8 5 11-1 11-7 11-11 8-11 2Z" stroke-width="4.5" transform="translate(5 -3) rotate(12)"/></g><circle cx="6" cy="-4" r="4" fill="${R}"/></svg>`;
  return `<svg class="md md-c" viewBox="-40 -44 80 92" aria-hidden="true"><g transform="translate(0 -6)" fill="none" stroke="${N}" stroke-linejoin="round"><path d="M-30 6C-33-10-22-27-4-30 12-33 30-22 31-5 33 12 22 27 4 30-14 33-27 22-30 6Z" stroke-width="3"/><path d="M-19 4C-21-8-13-19-1-20 12-21 22-12 21 0 20 11 11 18 0 19-11 20-18 14-19 4Z" stroke-width="2.2" opacity=".75" transform="translate(3 -2) rotate(-8)"/><path d="M-9 2C-10-4-5-10 1-10 7-10 11-5 10 1 9 7 4 10-1 10-6 10-9 7-9 2Z" stroke-width="1.6" opacity=".6" transform="translate(6 -4) rotate(14)"/><circle cx="7" cy="-5" r="3.2" fill="${R}" stroke="none"/></g>
   <rect x="-21" y="27" width="42" height="15" rx="7.5" fill="#ffe74d"/><text y="37.6" text-anchor="middle" font-family="Montserrat,Arial,sans-serif" font-weight="900" font-size="8.6" letter-spacing="1.6" fill="${N}">BETA</text></svg>`;
}
function badgeMini(b) {
  if (b.icon === "beta") return compassMedal(true);
  const t = BDG_TIER[b.tier] || BDG_TIER.navy;
  return `<svg class="tk-mini md-mini" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="28" fill="${t[1]}"/>${(BDG_ICON[b.icon] || BDG_ICON.star)(t[2])}</svg>`;
}
const featB = {};
const featTag = (id) => {
  const b = featB[id];
  return b ? `<span class="fbdg" title="${esc(b.name)}">${badgeMini(b)}</span>` : "";
};
async function loadFeatured(ids) {
  if (!cloud.sb || !ids.length) return;
  for (let k = 0; k < ids.length; k += 200) {
    const q = await cloud.sb
      .from("user_badges")
      .select("user_id,badge_id,badges(name,icon,tier)")
      .eq("featured", true)
      .in("user_id", ids.slice(k, k + 200));
    if (q.error) return;
    ids.slice(k, k + 200).forEach((id) => {
      delete featB[id];
    });
    (q.data || []).forEach((x) => {
      if (x.badges) featB[x.user_id] = { id: x.badge_id, ...x.badges };
    });
  }
}
function medalSheet() {
  const cur = (myBadges.find((b) => b.featured) || {}).id || "";
  showSheet(
    "medals",
    "Medaljer",
    `<header class="ih"><div class="hd"><span class="wkc-k">Din profil</span><button class="btn" data-close="1">Stäng</button></div><h2>Medaljer</h2></header><p class="note" style="margin:0 0 14px">Välj vilken medalj som syns bredvid ditt namn i ligorna.</p>
   <div class="mpick" role="radiogroup" aria-label="Medalj i ligorna">${myBadges.map((b) => `<button class="mp ${cur === b.id ? "on" : ""}" role="radio" aria-checked="${cur === b.id}" data-bdgfeat="${esc(b.id)}">${medal(b)}<span><b>${esc(b.name)}</b>${b.description ? `<span class="sub">${esc(b.description)}</span>` : ""}</span><i class="ck" aria-hidden="true"></i></button>`).join("")}
    <button class="mp none ${cur ? "" : "on"}" role="radio" aria-checked="${!cur}" data-bdgfeat=""><span class="nomd" aria-hidden="true">–</span><span><b>Ingen medalj</b><span class="sub">Visa bara ditt lagnamn.</span></span><i class="ck" aria-hidden="true"></i></button></div>`,
  );
}
document.addEventListener("click", (e) => {
  if (e.target.closest("#medalsOpen")) medalSheet();
});
async function featureBadge(bid) {
  const r = await cloud.sb.rpc("set_featured_badge", { p_badge: bid });
  if (r.error) return;
  myBadges.forEach((b) => {
    b.featured = b.id === bid;
  });
  const b = myBadges.find((x) => x.id === bid);
  if (b) featB[cloud.uid] = b;
  else delete featB[cloud.uid];
  if (document.querySelector('#modal .sheet[data-key="medals"]')) medalSheet();
  render();
}
/* the medal for winning the first real game week: a yellow disc with a big 1 and a control flag, "VECKA 1" below */
/* dots under the home lists rail: one per card, the one in view marked */
function railDots() {
  document.querySelectorAll(".hm-rail").forEach((r) => {
    const d = r.nextElementSibling;
    if (!d || !d.classList.contains("hm-dots")) return;
    const n = r.children.length;
    if (d.children.length !== n) d.innerHTML = n > 1 ? "<i></i>".repeat(n) : "";
    const w = r.children[0] ? r.children[0].getBoundingClientRect().width + 10 : 1,
      k = Math.min(n - 1, Math.round(r.scrollLeft / w));
    [...d.children].forEach((x, i) => x.classList.toggle("on", i === k));
  });
}
document.addEventListener(
  "scroll",
  (e) => {
    if (e.target.classList && e.target.classList.contains("hm-rail")) railDots();
  },
  { capture: true, passive: true },
);
new MutationObserver(() => railDots()).observe(document.getElementById("view") || document.body, { childList: true, subtree: false });
function medal(b) {
  if (b.icon === "beta") return compassMedal(false);
  const t = BDG_TIER[b.tier] || BDG_TIER.navy,
    id = "bg" + Math.random().toString(36).slice(2, 8),
    ic = (BDG_ICON[b.icon] || BDG_ICON.star)(t[2]);
  return `<svg class="md" viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${t[0]}"/><stop offset="1" stop-color="${t[1]}"/></linearGradient></defs>
   <path d="M20 44 14 60l8-3 4 7 6-16zM44 44l6 16-8-3-4 7-6-16z" fill="${t[1]}" opacity=".85"/><circle cx="32" cy="32" r="22" fill="url(#${id})"/><circle cx="32" cy="32" r="18" fill="none" stroke="${t[2]}" stroke-opacity=".35" stroke-width="1.5"/>${ic}</svg>`;
}
let badgeDefs = [],
  myBadges = [],
  userBadges = {},
  bdgPick = "";
async function loadBadges(uid) {
  if (!cloud.sb || !uid) return [];
  let r = await cloud.sb
    .from("user_badges")
    .select("badge_id,awarded_at,featured,badges(name,description,icon,tier,sort)")
    .eq("user_id", uid);
  if (r.error)
    r = await cloud.sb.from("user_badges").select("badge_id,awarded_at,badges(name,description,icon,tier,sort)").eq("user_id", uid);
  const L = (r.data || [])
    .filter((x) => x.badges)
    .map((x) => ({ id: x.badge_id, at: x.awarded_at, featured: !!x.featured, ...x.badges }))
    .sort((a, b) => (a.sort || 0) - (b.sort || 0));
  userBadges[uid] = L;
  if (uid === cloud.uid) {
    myBadges = L;
    const f = L.find((b) => b.featured);
    if (f) featB[uid] = f;
    else delete featB[uid];
  }
  return L;
}
async function loadBadgeDefs() {
  if (!cloud.sb) return;
  const r = await cloud.sb.from("badges").select("id,name,description,icon,tier,sort").order("sort");
  if (!r.error) badgeDefs = r.data || [];
}
function badgeRow(L, uid, own) {
  if (!L || !L.length) return "";
  const adm = adminOn() && uid;
  return `<div class="bdg-row" role="list" aria-label="Badges">${L.map((b) => `<div class="bdg ${own && b.featured ? "feat" : ""}" role="listitem" title="${esc(b.description || "")}">${medal(b)}<span><b>${esc(b.name)}</b>${b.description ? `<span class="sub">${esc(b.description)}</span>` : ""}${own && b.featured ? `<span class="bdg-on">Visas i ligorna</span>` : ""}</span>${adm ? `<button class="x" data-bdgdel="${esc(uid)}|${esc(b.id)}" aria-label="Ta bort ${esc(b.name)}">×</button>` : ""}</div>`).join("")}</div>`;
}
function badgeAdmin(uid) {
  if (!adminOn() || !badgeDefs.length) return "";
  const have = new Set((userBadges[uid] || []).map((b) => b.id)),
    opts = badgeDefs.filter((b) => !have.has(b.id));
  if (!opts.length) return "";
  return `<div class="bdg-adm"><span class="host">Admin</span><select id="bdgPick" aria-label="Badge att ge">${opts.map((b) => `<option value="${esc(b.id)}" ${bdgPick === b.id ? "selected" : ""}>${esc(b.name)}</option>`).join("")}</select><button class="btn" data-bdgadd="${esc(uid)}">Ge badge</button></div>`;
}
document.addEventListener("change", (e) => {
  if (e.target.id === "bdgPick") bdgPick = e.target.value;
});
document.addEventListener("click", (e) => {
  const f = e.target.closest("[data-bdgfeat]");
  if (f) {
    e.stopPropagation();
    featureBadge(f.dataset.bdgfeat || null);
  }
});
document.addEventListener("click", async (e) => {
  const a = e.target.closest("[data-bdgadd],[data-bdgdel]");
  if (!a) return;
  let uid, bid;
  if (a.dataset.bdgadd) {
    uid = a.dataset.bdgadd;
    bid = (document.getElementById("bdgPick") || {}).value;
    if (!bid) return;
    await cloud.sb.from("user_badges").insert({ user_id: uid, badge_id: bid });
  } else {
    [uid, bid] = a.dataset.bdgdel.split("|");
    await cloud.sb.from("user_badges").delete().eq("user_id", uid).eq("badge_id", bid);
  }
  await loadBadges(uid);
  if (mgrOpen && mgrOpen.id === uid) managerSheet(mgrOpen.code, mgrOpen.id, mgrOpen.view);
  else render();
});
