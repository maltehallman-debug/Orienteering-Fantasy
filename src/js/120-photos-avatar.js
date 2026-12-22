const PH_CAM =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8.5A2.5 2.5 0 0 1 6.5 6h1.6l1.4-2h5l1.4 2h1.6A2.5 2.5 0 0 1 20 8.5v8a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 16.5z"/><circle cx="12" cy="12.5" r="3.5"/></svg>';
function photoSection(i) {
  if (PHOTOS_OFF) return "";
  const mine = myPhotos.filter((x) => RI.get(x.runner_id) === i);
  const list = mine
    .map(
      (x) =>
        `<div class="mine"><span>Ditt foto <span class="st ${x.status}">${x.status === "approved" ? "visas" : x.status === "pending" ? "väntar på godkännande" : "inte godkänt"}</span></span><button class="btn quiet" data-phdel="${esc(x.id)}">${x.status === "approved" ? "Ta bort det" : "Dra tillbaka"}</button></div>`,
    )
    .join("");
  if (!dbOk)
    return `<div class="phbox"><h3>Är det här du?</h3><p class="note" style="margin:0">Logga in för att lägga till ett eget foto${youthCls(i) ? ", eller så kan en förälder eller vårdnadshavare göra det åt dig" : ""}. Det syns på ditt kort när det har godkänts.</p><div class="row"><button class="btn" id="phSignIn">Logga in för att lägga till ett foto</button></div></div>`;
  if (!phForm || phForm.i !== i)
    return `<div class="phbox"><h3>Är det här du?</h3>${list}<div class="row"><button class="btn on" data-phopen="${i}">Lägg till ett foto</button></div></div>`;
  const f = phForm,
    youth = /16$/.test(D.runners[i].k),
    rel = [];
  if (!youth) rel.push(["self", D.runners[i].k.endsWith("18") ? "Det här är jag och jag är 18 eller äldre" : "Det här är jag"]);
  rel.push(["guardian", "Jag är förälder eller vårdnadshavare"]);
  if (adminOn()) rel.push(["admin", "Admin: jag har löparens tillstånd"]);
  if (rel.length === 1 && !f.rel) f.rel = rel[0][0]; /* only one way it can be: already chosen */
  return `<div class="phbox"><h3>Lägg till foto</h3>
   <label class="phpick"><input type="file" id="phFile" accept="image/*" aria-label="Välj ett foto"><span class="phc">${f.url ? `<img src="${f.url}" alt="Förhandsvisning">` : PH_CAM}</span><span class="phl">${f.url ? "Byt foto" : "Välj foto"}</span></label>
   ${rel.length > 1 ? `<div style="display:grid;gap:8px">${rel.map(([k, l]) => `<label><input type="radio" name="phRel" value="${k}" ${f.rel === k ? "checked" : ""}> ${l}</label>`).join("")}</div>` : ""}
   <label><input type="checkbox" id="phConsent" ${f.consent ? "checked" : ""}> ${rel.length === 1 && f.rel === "guardian" ? "Jag är förälder eller vårdnadshavare och godkänner att fotot visas på sidan" : "Jag har rätt att dela fotot och godkänner att det visas på sidan"}</label>
   <div class="row"><button class="btn on" id="phSend" ${phBusy || !f.blob || !f.rel || !f.consent ? "disabled" : ""}>${phBusy ? (f.blob ? "Skickar…" : "Vänta…") : "Skicka"}</button><button class="btn quiet" id="phCancel">Avbryt</button></div>
   ${phMsg ? `<p class="note" style="margin:0">${esc(phMsg)}</p>` : ""}${list}</div>`;
}
/* square crop and re-encode in the browser: small upload, no EXIF or GPS data */
function cropPhoto(file, max = 512) {
  return new Promise((res, rej) => {
    if (!file || !/^image\//.test(file.type)) {
      rej(new Error("Välj en bildfil."));
      return;
    }
    if (file.size > 25e6) {
      rej(new Error("Filen är för stor."));
      return;
    }
    const u = URL.createObjectURL(file),
      img = new Image();
    img.onload = () => {
      const n = Math.min(img.naturalWidth, img.naturalHeight);
      if (n < 120) {
        URL.revokeObjectURL(u);
        rej(new Error("Fotot är för litet. Använd ett som är minst 120 pixlar brett."));
        return;
      }
      const S = Math.min(max, n),
        c = document.createElement("canvas");
      c.width = c.height = S;
      const sx = (img.naturalWidth - n) / 2,
        sy = Math.max(0, (img.naturalHeight - n) * 0.3);
      c.getContext("2d").drawImage(img, sx, sy, n, n, 0, 0, S, S);
      URL.revokeObjectURL(u);
      c.toBlob(
        (b) => (b ? res({ blob: b, url: c.toDataURL("image/jpeg", 0.6) }) : rej(new Error("Kunde inte läsa fotot."))),
        "image/jpeg",
        0.86,
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(u);
      rej(new Error("Kunde inte läsa fotot."));
    };
    img.src = u;
  });
}
const uuid = () => {
  try {
    return crypto.randomUUID();
  } catch (e) {
    return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
      const r = (Math.random() * 16) | 0;
      return (c === "x" ? r : (r & 3) | 8).toString(16);
    });
  }
};
/* profile picture: a 256px JPEG in the user's own folder; a new file name each time so caches never show the old one */
async function setAvatar(file) {
  if (!cloud.sb || !cloud.uid) return;
  avMsg = "";
  avBusy = true;
  render();
  try {
    const { blob } = await cropPhoto(file, 256),
      old = myAv,
      path = cloud.uid + "/" + uuid() + ".jpg";
    const u = await cloud.sb.storage.from("avatars").upload(path, blob, { contentType: "image/jpeg", upsert: false });
    if (u.error) throw new Error("upload");
    const p = await cloud.sb.from("profiles").update({ avatar: path }).eq("id", cloud.uid);
    if (p.error) {
      cloud.sb.storage.from("avatars").remove([path]);
      throw new Error("save");
    }
    myAv = path;
    if (old)
      cloud.sb.storage
        .from("avatars")
        .remove([old])
        .then(
          () => {},
          () => {},
        );
    Object.values(leagueRows).forEach((rs) =>
      (rs || []).forEach((m) => {
        if (m.id === cloud.uid) m.av = path;
      }),
    );
  } catch (e) {
    avMsg = e && e.message && !/^(upload|save)$/.test(e.message) ? e.message : "Kunde inte spara bilden. Försök igen.";
  }
  avBusy = false;
  render();
}
async function delAvatar() {
  if (!cloud.sb || !cloud.uid || !myAv) return;
  const old = myAv;
  avBusy = true;
  avMsg = "";
  render();
  const p = await cloud.sb.from("profiles").update({ avatar: null }).eq("id", cloud.uid);
  if (p.error) avMsg = "Kunde inte ta bort bilden. Försök igen.";
  else {
    myAv = null;
    cloud.sb.storage
      .from("avatars")
      .remove([old])
      .then(
        () => {},
        () => {},
      );
    Object.values(leagueRows).forEach((rs) =>
      (rs || []).forEach((m) => {
        if (m.id === cloud.uid) m.av = null;
      }),
    );
  }
  avBusy = false;
  render();
}
/* the approved photos are asked for when the login starts and again when it knows who you are: one request at a
   time, and the page is only redrawn when the answer changed something */
let photoLoad = null;
function loadPhotos(again) {
  if (photoLoad) return again ? photoLoad.then(() => loadPhotos()) : photoLoad;
  photoLoad = loadPhotos1().finally(() => {
    photoLoad = null;
  });
  return photoLoad;
}
async function loadPhotos1() {
  const sb = cloud.sb;
  if (!sb) return;
  const before = JSON.stringify([[...photoUrl], myPhotos, pendingPhotos]);
  try {
    const a = await sb.from("photo_submissions").select("runner_id,path,reviewed_at").eq("status", "approved");
    if (!a.error) {
      photoUrl.clear();
      (a.data || [])
        .sort((x, y) => String(x.reviewed_at).localeCompare(String(y.reviewed_at)))
        .forEach((x) => {
          const i = RI.get(x.runner_id);
          if (i !== undefined) photoUrl.set(D.runners[i].id, photoPublic(x.path));
        });
    }
    if (cloud.uid) {
      const m = await sb.from("photo_submissions").select("id,runner_id,path,status,created_at").eq("user_id", cloud.uid);
      if (!m.error) myPhotos = m.data || [];
    } else myPhotos = [];
    if (cloud.admin) {
      const q = await sb.from("photo_submissions").select("id,runner_id,path,relation,created_at").eq("status", "pending");
      if (!q.error) pendingPhotos = (q.data || []).sort((x, y) => String(x.created_at).localeCompare(String(y.created_at)));
    } else pendingPhotos = [];
  } catch (e) {}
  if (JSON.stringify([[...photoUrl], myPhotos, pendingPhotos]) === before) return;
  if (!(document.activeElement && document.activeElement.matches("input"))) render();
  const pi = document.querySelector(".modal [data-phopen],.modal #phSignIn,.modal .phbox");
  if (pi && profileOpen !== null) profile(profileOpen);
}
async function sendPhoto() {
  const f = phForm;
  if (!f || phBusy || !f.blob || !f.rel || !f.consent || !cloud.uid) return;
  if (window.__DEMO) {
    /* the demo saves nothing: the photo is on the runner's card until the page is reloaded */
    photoUrl.set(D.runners[f.i].id, f.url);
    f.full ? photoFull.set(D.runners[f.i].id, f.full) : photoFull.delete(D.runners[f.i].id);
    phForm = null;
    phMsg = "";
    render();
    profile(f.i);
    return;
  }
  phBusy = true;
  phMsg = "";
  profile(f.i);
  const path = cloud.uid + "/" + uuid() + ".jpg",
    st = cloud.sb.storage.from("runner-photos");
  try {
    const up = await st.upload(path, f.blob, { contentType: "image/jpeg", upsert: false });
    if (up.error) throw up.error;
    const ins = await cloud.sb.from("photo_submissions").insert({ runner_id: D.runners[f.i].id, path, relation: f.rel, consent: true });
    if (ins.error) {
      await st.remove([path]);
      throw ins.error;
    }
    phForm = null;
    phMsg = "";
    await loadPhotos(true);
    phMsg = "Skickat. Fotot syns på kortet när det har godkänts.";
  } catch (e) {
    phMsg = /Too many/.test((e && e.message) || "")
      ? "Du har redan 5 foton som väntar på godkännande."
      : "Kunde inte skicka fotot. Försök igen.";
  }
  phBusy = false;
  if (profileOpen !== null) profile(profileOpen);
}
async function dropPhoto(id, asAdmin) {
  const x = (asAdmin ? pendingPhotos : myPhotos).find((y) => y.id === id);
  if (!x) return;
  try {
    await cloud.sb.storage.from("runner-photos").remove([x.path]);
    await cloud.sb.from("photo_submissions").delete().eq("id", id);
  } catch (e) {}
  await loadPhotos(true);
}
async function approvePhoto(id) {
  try {
    await cloud.sb.from("photo_submissions").update({ status: "approved", reviewed_at: new Date().toISOString() }).eq("id", id);
  } catch (e) {}
  await loadPhotos(true);
}
