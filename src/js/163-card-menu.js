/* ---------- a tap on a card in your team: what you can do with it ----------
   The card is lifted and a bar stands under it: boost it, move it to the other team, sell it, or open the runner's profile.
   The buttons are the same data-* ones as everywhere else (160-events.js). Before the week is played a locked team has
   nothing to do, so there the tap opens the profile. Look in 205-card-menu.css. */
const CM_IC = {
  boost: BOLT,
  swap: SWAP,
  sell: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13M10.300 11v5.5M13.700 11v5.5"/></svg>`,
  prof: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4.5 20.5c.8-4.200 3.8-6.300 7.5-6.300s6.700 2.100 7.5 6.300"/></svg>`,
};
const cardInTeam = (i) => document.querySelector(`#view .sqc[data-card="${i}"]`);
function cardMenu(i, keys) {
  const was = cardAt;
  cardMenuOff();
  if (was === i || !cardInTeam(i)) return;
  cardAt = i;
  const on = plan.captain === i,
    nm = esc(nameOf(i)),
    b = (k, data, txt, label, more = "") =>
      `<button type="button" role="menuitem" class="cm-${k}" ${data} aria-label="${label}"${more}>${CM_IC[k]}<span>${txt}</span></button>`,
    m = document.createElement("div");
  m.id = "cardMenu";
  m.setAttribute("role", "menu");
  m.setAttribute("aria-label", nameOf(i));
  m.innerHTML =
    b("boost", `data-boost="${i}"`, on ? "Boostad" : "Boosta", on ? nm + " är boostad" : "Boosta " + nm, on ? " disabled" : "") +
    b("swap", `data-swap="${i}"`, "Flytta", `Flytta ${nm} till ${plan.a.includes(i) ? "andralaget" : "förstalaget"}`) +
    b("sell", `data-sell="${i}"`, "Sälj", "Sälj " + nm) +
    b("prof", `data-prof="${i}"`, "Profil", "Visa " + nm);
  document.body.append(m);
  cardMenuAt();
  /* the last row can have the bar under the edge of the screen (or under the tab bar) */
  const low = m.getBoundingClientRect().bottom - (innerHeight - (innerWidth < 1100 ? 96 : 20));
  if (low > 0) scrollBy({ top: low, behavior: RM ? "auto" : "smooth" });
  buzz("tap");
  if (keys) m.querySelector("button:not(:disabled)").focus({ preventScroll: true });
}
/* under its card, and never outside the page. Asked after every render() too, so it follows a card that has moved */
function cardMenuAt() {
  const m = document.getElementById("cardMenu"),
    c = cardAt !== null && tab === "team" && cardInTeam(cardAt);
  if (!m || m.classList.contains("out")) return;
  if (!c) return cardMenuOff();
  const r = c.querySelector(".sqc-sh").getBoundingClientRect(),
    x = Math.max(10, Math.min(document.documentElement.clientWidth - m.offsetWidth - 10, r.left + (r.width - m.offsetWidth) / 2));
  m.style.left = x + scrollX + "px";
  m.style.top = c.getBoundingClientRect().bottom + scrollY + 6 + "px";
  m.style.transformOrigin = `${r.left + r.width / 2 - x}px 0`;
  document.querySelectorAll("#view .sqc[data-card]").forEach((e) => {
    e.classList.toggle("pick", e === c);
    e.classList.toggle("dim", e !== c);
  });
}
function cardMenuOff() {
  if (cardAt === null) return;
  cardAt = null;
  document.querySelectorAll("#view .sqc").forEach((e) => e.classList.remove("pick", "dim"));
  const m = document.getElementById("cardMenu");
  if (!m) return;
  m.removeAttribute("id"); /* the next one can open at once */
  m.className = "cm-out";
  setTimeout(() => m.remove(), RM ? 0 : 160);
}
/* anything else that is pressed puts the card down; a button in the bar has still to do its work, so this only hides it */
addEventListener("click", (e) => cardAt !== null && !e.target.closest("[data-cmenu]") && cardMenuOff(), true);
addEventListener(
  "keydown",
  (e) => {
    const m = document.getElementById("cardMenu");
    if (!m) return;
    const i = cardAt,
      B = [...m.querySelectorAll("button:not(:disabled)")],
      k = B.indexOf(document.activeElement),
      step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (e.key === "Escape" || e.key === "Tab") {
      cardMenuOff();
      cardInTeam(i)?.querySelector("[data-cmenu]").focus({ preventScroll: true });
      if (e.key === "Escape") e.stopPropagation();
      e.preventDefault();
    } else if (step && k >= 0) {
      e.preventDefault();
      B[(k + step + B.length) % B.length].focus({ preventScroll: true });
    }
  },
  true,
);
addEventListener("resize", cardMenuAt, { passive: true });
