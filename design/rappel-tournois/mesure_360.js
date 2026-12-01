/* Mesure du rappel des tournois a 360 px (2026-12-01), dans un vrai
   navigateur, apres design/mes-tournois/maquette.js et mesure_360.js : le
   vrai code, des reponses inventees (rappel, cle des notifications). Cas :
   bouton, autoriser, interrupteurs, rappel pose, carte de Jouer. Rend la
   liste des defauts (vide = bon). */
window.RTMESURE = async (capture) => {
  const defauts = [], H = Date.now();
  const cle = "B" + "A".repeat(86);
  let rappel = 0, permission = "default";
  try { Object.defineProperty(Notification, "permission", { get: () => permission, configurable: true }); } catch (e) { defauts.push("permission non simulable"); }
  const avant = window.fetch;
  window.fetch = async (u, o) => {
    const s = String(u);
    if (s.includes("/api/partie/notifs")) { const d = JSON.parse(o.body); if (d.rappel !== undefined) rappel = d.rappel; return new Response('{"ok":true}', { status: 200 }); }
    const r = await avant(u, o);
    if (!s.includes("/api/partie/tournoi")) return r;
    const j = await r.json(); j.cle = cle; j.rappel = rappel;
    return new Response(JSON.stringify(j), { status: 200, headers: { "Content-Type": "application/json" } });
  };
  const mesurer = nom => {
    const v = document.getElementById(nom === "jouer" ? "tnCarte" : "menuTournoisVue"), large = document.documentElement.clientWidth;
    if (!v || !v.getBoundingClientRect().width) { defauts.push(nom + " : invisible"); return; }
    const cadre = v.getBoundingClientRect();
    for (const el of v.querySelectorAll("*")) {
      if (getComputedStyle(el).display === "none") continue;
      const r = el.getBoundingClientRect(); if (!r.width) continue;
      const n = nom + " : " + el.tagName + " " + (el.textContent || "").trim().slice(0, 30);
      if (r.right > large + 0.5) defauts.push(n + " sort de l'ecran");
      if (r.right > cadre.right + 0.5) defauts.push(n + " sort de son bloc");
      if (!/auto|scroll/.test(getComputedStyle(el).overflowX) && el.scrollWidth > el.clientWidth + 1 && el.children.length === 0 && getComputedStyle(el).textOverflow !== "ellipsis") defauts.push(n + " texte coupe");
      if (el.tagName === "BUTTON" && r.height < 43.5 && !el.closest(".history-item")) defauts.push(n + " : zone a toucher de " + Math.round(r.height) + " px");
    }
  };
  const attendre = ms => new Promise(r => setTimeout(r, ms));
  const vue = () => document.getElementById("menuTournoisVue");
  await MTQ("plusieurs"); await attendre(1500);
  const voir = async (nom, fn) => { if (fn) await fn(); await attendre(450); mesurer(nom); if (capture && capture[nom]) await capture[nom](); };
  await voir("bouton");
  await voir("autoriser", async () => { vue().querySelector('[data-mt-rp="ouvrir"]').click(); });
  permission = "granted";
  await voir("interrupteurs", async () => { mtRappelRendre(); });
  await voir("pose", async () => { TN.j.rappel = 3; rappel = 3; MT_RP.ouvert = false; mtRappelRendre(); });
  /* La carte de Jouer, un samedi a 15 h (heure du serveur). */
  await voir("jouer", async () => {
    menuFermer(); await attendre(300); setMode("jouer");
    TN.lu = 0; await tnLire(true); TN.ecart = TN.j.prochain.debut - 2 * 3600e3 - Date.now(); TN.j.rappel = 0; tnCarteDessiner();
    document.getElementById("tnCarte").scrollIntoView({ block: "start" });
  });
  window.fetch = avant;
  return defauts;
};
