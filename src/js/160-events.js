const toTop = () => {
  if (leaving) return;
  try {
    window.scrollTo(0, 0);
  } catch (e) {}
};
document.addEventListener("click", (ev) => {
  const g = ev.target.closest("[data-ctrl]");
  if (g) {
    const k = +g.dataset.ctrl,
      li = state.log.findIndex((l) => l.round === k),
      nt = li >= 0 ? "rounds" : "team";
    if (li >= 0) viewRound = li;
    if (nt !== tab)
      nav(() => {
        tab = nt;
      });
    else render();
    return;
  }
  const mg = ev.target.closest("[data-mgr]");
  if (mg && !ev.target.closest("button")) {
    const [c, id] = mg.dataset.mgr.split("|");
    managerSheet(c, id, null);
    return;
  }
  const t = ev.target.closest("button,.modal");
  if (!t) return;
  const d = t.dataset;
  if (d.close && myFlag && document.querySelector('#modal .sheet[data-key="rename"]')) return;
  if (d.close && (ev.target === t || t.tagName === "BUTTON")) {
    closeModal();
    profileOpen = null;
    phForm = null;
    phMsg = "";
    return;
  }
  if (d.prof !== undefined) {
    profile(+d.prof);
    return;
  }
  if (d.week !== undefined) {
    weekSheet(+d.week);
    return;
  }
  if (d.info) {
    infoSheet(d.info);
    return;
  }
  if (d.wkset) {
    const r = d.wkref;
    if (d.wkset === "auto") setOvr("week_on", r, "", false);
    else setOvr(d.wkset === "on" ? "week_on" : "week_off", r, "Omgångsvecka " + r, true);
    return;
  }
  if (d.rcset) {
    setOvr("race_remove", d.rcref, d.rclabel || "", d.rcset === "drop");
    return;
  }
  if (d.rmhide) {
    setOvr("runner_hide", d.rmhide, d.rmlabel || "", true);
    return;
  }
  if (d.rmshow) {
    setOvr("runner_hide", d.rmshow, "", false);
    return;
  }
  if (d.rmdone) {
    rmDone(+d.rmdone);
    return;
  }
  if (d.igdl) {
    igDownload(d.igdl);
    return;
  }
  if (d.fbdone) {
    fbDone(+d.fbdone);
    return;
  }
  if (d.fbkind) {
    fbKind = d.fbkind;
    document.querySelectorAll("[data-fbkind]").forEach((b) => b.setAttribute("aria-checked", String(b.dataset.fbkind === fbKind)));
    const x = $("#fbText");
    if (x) x.placeholder = FBK[fbKind][2];
    return;
  }
  if (d.pfflag) {
    modProfile(
      d.pfflag,
      { name_flag: d.flag || null },
      d.flag ? "Sparat. Managern måste välja ett nytt namn nästa gång spelet öppnas." : "Markeringen borttagen.",
    );
    return;
  }
  if (d.rcadd) {
    setOvr("race_add", d.rcadd, "", false);
    return;
  }
  if (t.id === "applyNow") {
    applyNow();
    return;
  }
  if (t.id === "rmSend") {
    sendRemoval();
    return;
  }
  if (t.id === "rnSave") {
    saveRename();
    return;
  }
  if (t.id === "tsSave") {
    saveTeamSheet();
    return;
  }
  if (t.id === "gsSave") {
    saveGoogleSheet();
    return;
  }
  if (t.dataset && t.dataset.glink) {
    glMsg = "";
    googleLink();
    return;
  }
  if (t.dataset && t.dataset.google) {
    googleIn((m) => {
      authMsg = m;
      render();
    });
    return;
  }
  if (t.id === "delAcc") {
    delAsk = true;
    delMsg = "";
    render();
    return;
  }
  if (t.id === "delNo") {
    delAsk = false;
    render();
    return;
  }
  if (t.id === "delYes") {
    deleteAccount();
    return;
  }
  if (t.id === "ovrAddBtn") {
    const v = ($("#ovrAdd") || {}).value || "";
    const m = v.match(/(?:eventId=|Show\/|^\s*)(\d{3,7})/i);
    if (!m) {
      ovrMsg = "Klistra in en tävlingslänk eller tävlingens nummer.";
      render();
      return;
    }
    ovrAdd = "";
    setOvr("race_add", m[1], "Tävling " + m[1], true);
    return;
  }
  if (d.tab) {
    const nt = d.tab;
    if (d.authmode) authMode = d.authmode;
    if (nt !== tab) buzz("tap");
    if (d.focus)
      setTimeout(() => {
        const f = document.getElementById(d.focus);
        if (f) f.focus();
      }, 700);
    if (d.round !== undefined) viewRound = +d.round;
    confirmAuto = confirmReset = confirmMode = false;
    if (nt !== tab)
      nav(() => {
        tab = nt;
      });
    else {
      render();
      toTop();
    }
    return;
  }
  if (d.recapshare) {
    const k = state.log.findIndex((l) => l.round === +d.recapshare);
    if (k >= 0) {
      viewRound = k;
      shareBoard();
    }
    return;
  }
  if (d.rival !== undefined) {
    try {
      d.rival ? localStorage.setItem(RIVK, d.rival) : localStorage.removeItem(RIVK);
    } catch (err) {}
    if (mgrOpen) managerSheet(mgrOpen.code, mgrOpen.id, mgrOpen.view);
    render();
    return;
  }
  /* from a runner card: the contact form, filled in for that runner */
  if (d.rmfor) {
    const i = +d.rmfor;
    rmF = { kind: "runner", runner: nameOf(i) + ", " + clubOf(i) + " (" + D.runners[i].k + ")", msg: "", contact: "" };
    rmStat = "";
    infoSheet("contact");
    return;
  }
  if (d.newsall) {
    newsAll = !newsAll;
    render();
    return;
  }
  if (t.id === "mkFilter" || t.id === "mkSortP") {
    mkOpen = t.id === "mkSortP" ? true : !mkOpen;
    mkJust = mkOpen;
    render();
    mkJust = false;
    if (mkOpen) {
      const pn = document.getElementById("mkPanel");
      if (pn && pn.getBoundingClientRect().bottom > innerHeight)
        pn.scrollIntoView({ block: "nearest", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    }
    return;
  }
  if (t.id === "mkDone") {
    mkOpen = false;
    render();
    const m = document.getElementById("market");
    if (m && m.getBoundingClientRect().top < 0) m.scrollIntoView({ block: "start" });
    return;
  }
  if (d.ftog) {
    if (d.ftog === "afford") afford = !afford;
    else entF = !entF;
    shown = 12;
    render();
    return;
  }
  if (d.fx !== undefined) {
    const k = d.fx;
    if (k === "tier") tierF = "";
    else if (k === "club") clubF = "";
    else if (k === "afford") afford = false;
    else if (k === "ent") entF = false;
    else if (k === "cls") clsF = "";
    shown = 12;
    render();
    return;
  }
  if (t.id === "mkClear") {
    tierF = "";
    clsF = "";
    clubF = "";
    afford = false;
    entF = false;
    shown = 12;
    render();
    return;
  }
  if (d.ftier !== undefined) {
    tierF = d.ftier;
    shown = 12;
    render();
    return;
  }
  if (d.fcls !== undefined) {
    const c = d.fcls;
    if (!c) clsF = "";
    else {
      const sel = clsF ? clsF.split(",") : [];
      clsF = (sel.includes(c) ? sel.filter((x) => x !== c) : sel.concat([c])).join(",");
    }
    shown = 12;
    render();
    return;
  }
  if (d.infomenu) {
    infoMenu();
    return;
  }
  if (d.gorules) {
    const go = () => {
      if (tab !== "rules")
        nav(() => {
          tab = "rules";
        });
      else render();
    };
    if ((history.state || {}).sheet) {
      addEventListener("popstate", () => setTimeout(go, 0), { once: true });
      closeModal();
    } else {
      closeModal();
      go();
    }
    return;
  }
  if (d.gomkt) {
    const m = document.getElementById("market");
    if (m) {
      /* clear whatever is pinned to the top (the nav, the facts bar), so the heading lands just below it */
      let off = 0;
      for (let y = 4; y < 260; y += 12) {
        let e = document.elementFromPoint(innerWidth / 2, y);
        while (e && e !== document.body) {
          const ps = getComputedStyle(e).position;
          if (ps === "fixed" || ps === "sticky") {
            const r = e.getBoundingClientRect();
            if (r.top <= y && r.bottom < innerHeight / 2) off = Math.max(off, r.bottom);
            break;
          }
          e = e.parentElement;
        }
      }
      off += 12;
      scrollTo({
        top: m.getBoundingClientRect().top + scrollY - off,
        behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
      });
    }
    return;
  }
  if (d.autofill) {
    const n = autoFill();
    buzz(n ? "ok" : "warn");
    if (n) save();
    render();
    return;
  }
  if (d.add !== undefined) {
    const i = +d.add;
    buzz(canAddReason(i) ? "warn" : "ok");
    if (!canAddReason(i)) {
      plan.squad.push(i);
      if (!Array.isArray(plan.a)) plan.a = [];
      if (plan.a.length < AS) plan.a.push(i);
      fixLeaders();
      justAdded = i;
      save();
      const [x, y] = centerOf(t);
      burst(x, y, 14);
    }
    render();
    if (profileOpen === i && document.querySelector("#modal .rp")) profile(i);
    return;
  }
  if (d.sell !== undefined) {
    const i = +d.sell;
    buzz("tap");
    plan.squad = plan.squad.filter((j) => j !== i);
    plan.a = (plan.a || []).filter((j) => j !== i);
    if (swapSel === i) swapSel = null;
    fixLeaders();
    save();
    render();
    if (profileOpen === i && document.querySelector("#modal .rp")) profile(i);
    return;
  }
  if (d.swap !== undefined) {
    const i = +d.swap;
    buzz("tap");
    swapSel = swapSel === i ? null : i;
    render();
    return;
  }
  if (d.swapwith !== undefined) {
    const j = +d.swapwith,
      i = swapSel;
    buzz("ok");
    swapSel = null;
    if (i !== null && i !== j) {
      const ia = plan.a.includes(i),
        ja = plan.a.includes(j);
      if (ia !== ja) {
        if (ia) plan.a[plan.a.indexOf(i)] = j;
        else plan.a[plan.a.indexOf(j)] = i;
        save();
      }
    }
    render();
    return;
  }
  if (d.moveto) {
    const i = swapSel;
    buzz("ok");
    swapSel = null;
    if (i !== null) {
      if (d.moveto === "A" && !plan.a.includes(i) && plan.a.length < AS) plan.a.push(i);
      else if (d.moveto === "B" && plan.a.includes(i) && plan.squad.length - plan.a.length < D.squad - AS)
        plan.a = plan.a.filter((x) => x !== i);
      fixLeaders();
      save();
    }
    render();
    return;
  }
  if (d.boost !== undefined) {
    const i = +d.boost;
    if (!isLive() && lock && lock.round === R()) return;
    if (plan.squad.includes(i) && plan.captain !== i) {
      buzz("big");
      plan.captain = i;
      plan.vice = null;
      justBoosted = i;
      save();
      const [x, y] = centerOf(t);
      burst(x, y, 30);
    }
    render();
    return;
  }
  if (d.chip !== undefined) {
    const c = d.chip || null,
      y = scrollY;
    /* the banner over the squad only when the squad is on screen; the chip tile itself always answers */
    const sq = document.querySelector(".squadwrap"),
      r = sq && sq.getBoundingClientRect();
    chipSeen = !!(r && r.bottom > 80 && r.top < innerHeight - 80);
    if (t.closest(".chm")) $("#modal").innerHTML = "";
    if (c !== plan.chip) {
      buzz(c ? "big" : "tap");
      plan.chip = c;
      justChip = c;
      save();
    }
    render();
    /* stay where you were: closing the menu steps back in the history, and some phones scroll the page on that */
    const keep = () => {
      if (Math.abs(scrollY - y) > 2) window.scrollTo(0, y);
    };
    keep();
    addEventListener(
      "popstate",
      () => {
        keep();
        requestAnimationFrame(keep);
      },
      { once: true },
    );
    setTimeout(keep, 120);
    if (c) {
      const dc = document.querySelector(".sd-chip .cdot");
      if (dc) {
        const [x, y] = centerOf(dc);
        burst(x, y);
      }
    }
    return;
  }
  if (d.sort) {
    if (!sortChosen) {
      sortChosen = true;
      sortKey = curSort();
    }
    if (sortKey === d.sort) sortDir = -sortDir;
    else {
      sortKey = d.sort;
      sortDir = d.sort === "name" ? 1 : -1;
    }
    render();
    return;
  }
  if (d.round !== undefined) {
    viewRound = +d.round;
    render();
    return;
  }
  if (d.lteam) {
    lpTeam = d.lteam;
    render();
    if (mgrOpen && document.querySelector("#modal .sheet")) managerSheet(mgrOpen.code, mgrOpen.id, mgrOpen.view);
    return;
  }
  if (d.mround !== undefined && mgrOpen) {
    managerSheet(mgrOpen.code, mgrOpen.id, +d.mround);
    return;
  }
  if (d.sharemgr && mgrOpen) {
    const m = (leagueRows[mgrOpen.code] || []).find((x) => x.id === mgrOpen.id);
    if (m) shareBoard({ m, view: mgrOpen.view, rs: mgrOpen.code === "DEMO" ? demoRs : null });
    return;
  }
  if (d.demo && adminOn()) {
    if (buildDemo()) {
      lgOpen = "DEMO";
      render();
      toTop();
    }
    return;
  }
  if (t.id === "shareBoard") {
    shareBoard();
    return;
  }
  if (t.id === "more") {
    shown += 40;
    refreshMarket();
    return;
  }
  if (t.id === "play") {
    try {
      const [bx, by] = centerOf(t);
      if (isFinal(R())) {
        doPlay(plan.chip);
        viewRound = state.log.length - 1;
        tab = "rounds";
        animNext = true;
        confirmAuto = false;
        render();
        toTop();
        burst(innerWidth / 2, innerHeight * 0.3, 60);
      } else {
        const e = E.planErrors(state, { squad: ordered(plan), captain: plan.captain, chip: plan.chip });
        if (e.length) throw new Error(e.join("; "));
        if (isLive()) {
          if (hasStarted(R())) throw new Error("Den här omgången har redan startat.");
          picks[R()] = { squad: plan.squad.slice(), captain: plan.captain, chip: plan.chip || null };
          liveSync();
          publishPick(R());
        } else lock = { round: R(), squad: plan.squad.slice(), captain: plan.captain, vice: null, chip: plan.chip || null };
        save();
        justLocked = true;
        burst(bx, by);
        render();
        const sq = document.querySelector(".squad");
        if (sq && !RM) sq.scrollIntoView({ behavior: "smooth", block: "center" });
        else toTop();
      }
    } catch (e) {
      $("#view").insertAdjacentHTML("afterbegin", `<p class="errs">${esc(e.message)}</p>`);
    }
    return;
  }
  if (t.id === "unlock") {
    if (lock && !hasStarted(lock.round)) {
      const r0 = lock.round;
      plan = { squad: lock.squad.slice(), captain: lock.captain, vice: null, chip: lock.chip };
      lock = null;
      if (isLive()) {
        delete picks[r0];
        publishPick(r0);
      }
      fixLeaders();
      save();
      render();
    }
    return;
  }
  if (t.id === "auto") {
    if (!confirmAuto) {
      confirmAuto = true;
      render();
      return;
    }
    try {
      while (!done() && isFinal(R())) {
        doPlay(null);
      }
    } catch (e) {}
    confirmAuto = false;
    viewRound = Math.max(0, state.log.length - 1);
    tab = state.log.length ? "rounds" : "team";
    animNext = true;
    render();
    toTop();
    return;
  }
  if (t.id === "reset") {
    if (!confirmReset) {
      confirmReset = true;
      render();
      return;
    }
    state = E.newState(state.start);
    plan = { squad: [], captain: null, vice: null, chip: null };
    lock = null;
    confirmReset = false;
    save();
    tab = "team";
    render();
    return;
  }
  if (t.id === "mode") {
    if (!confirmMode) {
      confirmMode = true;
      render();
      return;
    }
    const toLive = !isLive();
    state = E.newState(toLive ? LIVE : 0);
    plan = { squad: [], captain: null, vice: null, chip: null };
    lock = null;
    confirmMode = false;
    viewRound = 0;
    if (toLive) liveSync();
    save();
    tab = "team";
    animNext = true;
    render();
    toTop();
    return;
  }
  if (d.sharesheet) {
    shareSheet(d.sharesheet);
    return;
  }
  if (d.copycode) {
    const c = d.copycode,
      done = () => {
        copied = "code:" + c;
        shareSheet(c);
        setTimeout(() => {
          copied = "";
          if (document.querySelector('#modal .sheet[data-key="share|' + c + '"]')) shareSheet(c);
        }, 2200);
      };
    try {
      navigator.clipboard.writeText(c).then(done, () => {});
    } catch (e) {}
    return;
  }
  if (d.copy) {
    const u = inviteUrl(d.copy),
      inSheet = !!document.querySelector('#modal .sheet[data-key="share|' + d.copy + '"]'),
      done = () => {
        copied = d.copy;
        if (inSheet) shareSheet(d.copy);
        else render();
        setTimeout(() => {
          copied = "";
          if (inSheet && document.querySelector('#modal .sheet[data-key="share|' + d.copy + '"]')) shareSheet(d.copy);
          else render();
        }, 2200);
      };
    try {
      navigator.clipboard.writeText(u).then(done, () => {
        prompt("Kopiera inbjudningslänken", u);
      });
    } catch (e) {
      prompt("Kopiera inbjudningslänken", u);
    }
    return;
  }
  if (d.share) {
    try {
      navigator
        .share({
          title: "Gå med i " + lgName(d.share) + " på Fantasy Orientering",
          text: "Gå med i min liga " + lgName(d.share) + " på Fantasy Orientering",
          url: inviteUrl(d.share),
        })
        .catch(() => {});
    } catch (e) {}
    return;
  }
  if (d.jump) {
    const m = document.getElementById("market");
    if (m) m.scrollIntoView({ behavior: RM ? "auto" : "smooth", block: "start" });
    return;
  }
  if (t.id === "themeBtn") {
    const i = THEMES.findIndex((x) => x[0] === curTheme());
    setTheme(THEMES[(i + 1) % THEMES.length][0], t);
    return;
  }
  if (d.theme) {
    setTheme(d.theme, t);
    return;
  }
  if (t.id === "mgr") {
    if (!dbOk) authMode = authMode || "in";
    if (tab !== "profile")
      nav(() => {
        tab = "profile";
      });
    else {
      render();
      toTop();
    }
    return;
  }
  if (d.phopen !== undefined) {
    phForm = { i: +d.phopen, rel: "", consent: false, blob: null, url: "" };
    phMsg = "";
    profile(+d.phopen);
    if (t.classList.contains("rp-addph")) {
      const bx = document.querySelector(".modal .phbox");
      if (bx) bx.scrollIntoView({ behavior: RM ? "auto" : "smooth", block: "center" });
    }
    return;
  }
  if (t.id === "phCancel") {
    phForm = null;
    phMsg = "";
    if (profileOpen !== null) profile(profileOpen);
    return;
  }
  if (t.id === "phSend") {
    sendPhoto();
    return;
  }
  if (t.id === "phSignIn") {
    $("#modal").innerHTML = "";
    profileOpen = null;
    authMode = "in";
    if (tab !== "profile")
      nav(() => {
        tab = "profile";
      });
    else {
      render();
      toTop();
    }
    return;
  }
  if (d.phdel) {
    if (confirm("Ta bort fotot?")) dropPhoto(d.phdel, false);
    return;
  }
  if (d.phok) {
    approvePhoto(d.phok);
    return;
  }
  if (d.phno) {
    if (confirm("Neka och radera fotot?")) dropPhoto(d.phno, true);
    return;
  }
  if (d.lgopen) {
    const c = d.lgopen;
    lgSort = d.lgsortw ? "w" : "t";
    fetchLeague(c);
    nav(() => {
      tab = "leagues";
      lgOpen = c;
    });
    return;
  }
  if (d.lgback) {
    nav(() => {
      lgOpen = null;
    });
    return;
  }
  if (d.lgsort) {
    lgSort = d.lgsort === "w" ? "w" : "t";
    render();
    return;
  }
  if (d.mgrr) {
    const [c, id] = d.mgrr.split("|");
    managerSheet(c, id, null);
    return;
  }
  if (t.id === "wTeam" || t.id === "wLeague" || t.id === "wSignIn") {
    $("#modal").innerHTML = "";
    const nt = t.id === "wTeam" ? "team" : t.id === "wSignIn" ? "profile" : "leagues";
    if (t.id === "wSignIn") {
      authMode = "in";
    }
    if (nt !== tab)
      nav(() => {
        tab = nt;
      });
    else {
      render();
      toTop();
    }
    return;
  }
  if (t.id === "createLeague") {
    const n = newLeague.trim();
    if (!n) {
      leagueMsg = "Ge ligan ett namn först.";
      render();
      return;
    }
    joinLeague(mkCode(n), n).then((ok) => {
      if (ok) newLeague = "";
      render();
    });
    return;
  }
  if (t.id === "joinLeague") {
    joinLeague(joinCode, "").then((ok) => {
      if (ok) joinCode = "";
      render();
    });
    return;
  }
  if (d.leave) {
    const c = d.leave;
    /* leaving needs a second tap: one stray tap must not take you out of a league */
    showSheet(
      "leave|" + c,
      "Lämna " + lgName(c),
      `<div class="hd"><div><span class="eyebrow">Lämna ligan</span><h2 style="margin:2px 0 0">Lämna ${esc(lgName(c))}?</h2></div></div>
      <p class="note" style="margin:10px 0 16px">Ditt lag försvinner ur ligans tabell. Du kan gå med igen med koden <b>${esc(c)}</b>${myOwn[c] ? ", och då är du fortfarande värd" : ""}.</p>
      <div class="lg-actions"><button class="btn danger" data-leaveok="${esc(c)}">Ja, lämna ligan</button><button class="btn" data-close="1">Avbryt</button></div>`,
    );
    return;
  }
  if (d.leaveok) {
    const c = d.leaveok;
    $("#modal").innerHTML = "";
    if (lgOpen === c) lgOpen = null;
    myLeagues = myLeagues.filter((x) => x !== c);
    delete myLgn[c];
    if (leagueUnsubs[c]) {
      try {
        leagueUnsubs[c]();
      } catch (e) {}
      delete leagueUnsubs[c];
    }
    if (cloud.sb && cloud.uid)
      cloud.sb
        .from("league_members")
        .delete()
        .eq("code", c)
        .eq("user_id", cloud.uid)
        .then(() => {});
    leagueMsg = "";
    save();
    render();
    return;
  }
});
document.addEventListener("keydown", (ev) => {
  if (ev.key === "Escape" && !(myFlag && document.querySelector('#modal .sheet[data-key="rename"]'))) {
    closeModal();
    profileOpen = null;
    phForm = null;
    phMsg = "";
  }
  if ((ev.key === "Enter" || ev.key === " ") && ev.target.matches && ev.target.matches("[data-mgr]")) {
    ev.preventDefault();
    const [c, id] = ev.target.dataset.mgr.split("|");
    managerSheet(c, id, null);
    return;
  }
  if ((ev.key === "Enter" || ev.key === " ") && ev.target.matches && ev.target.matches("[data-ctrl]")) {
    ev.preventDefault();
    ev.target.dispatchEvent(new MouseEvent("click", { bubbles: true }));
  }
});
document.addEventListener("input", (ev) => {
  const t = ev.target;
  if (t.id === "q") {
    if (ev.isComposing) return;
    qRaw = t.value;
    shown = 12;
    refreshMarket();
    if (/^\s*(pannlampa|natt|nattorientering)\s*$/i.test(qRaw)) egg.night();
  }
  if (t.id === "mgrName") {
    mgrName = t.value.slice(0, 24);
    nameNote();
    save();
  }
  if (t.id === "teamName") {
    myTeam = t.value.slice(0, 30);
    nameNote();
    save();
  }
  if (t.id === "rmRunner") rmF.runner = t.value.slice(0, 120);
  if (t.id === "rmKind") {
    rmF.kind = t.value;
    infoSheet("contact");
  }
  if (t.id === "igRound") {
    igR = +t.value;
    igMsg = "";
    return;
  }
  if (t.id === "rnName") rnF.name = t.value.slice(0, 24);
  if (t.id === "rnTeam") rnF.team = t.value.slice(0, 30);
  if (t.id === "rmMsg") rmF.msg = t.value.slice(0, 1000);
  if (t.id === "rmContact") rmF.contact = t.value.slice(0, 200);
  if (t.id === "newLeague") newLeague = t.value;
  if (t.id === "joinCode") joinCode = t.value;
});
document.addEventListener("compositionend", (ev) => {
  if (ev.target.id === "q") {
    qRaw = ev.target.value;
    shown = 12;
    refreshMarket();
  }
});
document.addEventListener("change", (ev) => {
  const t = ev.target;
  if (t.id === "tierF") {
    tierF = t.value;
    shown = 12;
    render();
  }
  if (t.id === "avFile") {
    const fl = t.files && t.files[0];
    t.value = "";
    if (fl) setAvatar(fl);
  }
  if (phForm && t.id === "phFile") {
    const fl = t.files && t.files[0];
    phMsg = "";
    /* the plain crop checks the file first; then the background goes, or the plain one stays */
    const fi = phForm.i,
      cut = async () => {
        const r = await cropPhoto(fl);
        if (!MAP || !DX) return r;
        phBusy = true;
        phMsg = "Tar bort bakgrunden…";
        profile(fi);
        try {
          const x = await cutPhoto(fl);
          phMsg = "Bakgrunden är borttagen.";
          return x;
        } catch (e) {
          phMsg = "Bakgrunden gick inte att ta bort på den här bilden, så den tonas ut i kortet.";
          return r;
        } finally {
          phBusy = false;
        }
      };
    cut().then(
      (r) => {
        if (!phForm || phForm.i !== fi) return;
        phForm.blob = r.blob;
        phForm.url = r.url;
        phForm.full = r.full;
        profile(phForm.i);
      },
      (e) => {
        if (!phForm || phForm.i !== fi) return;
        phMsg = e.message;
        profile(phForm.i);
      },
    );
  }
  if (phForm && t.name === "phRel") {
    phForm.rel = t.value;
    profile(phForm.i);
  }
  if (phForm && t.id === "phConsent") {
    phForm.consent = t.checked;
    profile(phForm.i);
  }
  if (t.id === "clubF") {
    clubF = t.value;
    shown = 12;
    render();
  }
  if (t.id === "clsF") {
    clsF = t.value;
    shown = 12;
    render();
  }
  if (t.id === "mkSort") {
    const [k, dr] = t.value.split(":");
    sortChosen = true;
    sortKey = k;
    sortDir = +dr || -1;
    render();
  }
  if (t.id === "afford") {
    afford = t.checked;
    render();
  }
  if (t.id === "admListSw") {
    admLists = !t.checked;
    try {
      localStorage.setItem("of-admlists", admLists ? "1" : "0");
    } catch (e) {}
    render();
    return;
  }
  if (t.id === "admSw") {
    showAdmin = t.checked;
    try {
      localStorage.setItem("of-admin", showAdmin ? "1" : "0");
    } catch (e) {}
    renderTabs();
    render();
  }
  if (t.id === "entF") {
    entF = t.checked;
    shown = 12;
    render();
  }
});
