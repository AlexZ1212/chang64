/* Mesure a coller dans la console d'un vrai navigateur (2026-11-29), page
   d'accueil d'une langue ouverte a 360 px de large : les trois explications
   des notifications de la correspondance ne debordent pas et aucune ligne ne
   commence par « : ; ! ? » :
   - « Comment faire » deplie sous l'interrupteur bloque (notifs.js), pour
     chaque appareil ;
   - la ligne de plus du guide d'installation sur iPhone (webapp.js) ;
   - la phrase de plus du « i » de la cadence (template.html).
   Rend la liste des defauts (vide = tout va bien). Outil de mesure, pas un
   test : jsdom ne calcule pas les largeurs. Meme mesure que mesure_notifs.js. */
window.mesureNotifsExplications = async () => {
  const pause = ms => new Promise(r => setTimeout(r, ms));
  const defauts = [], J = 864e5;
  const debutDeLigne = el => {
    const mauvais = [];
    const marche = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let n = marche.nextNode(); n; n = marche.nextNode()) {
      const s = n.textContent;
      for (let i = 1; i < s.length; i++) {
        if (!/[:;!?»]/.test(s[i]) || !/\s/.test(s[i - 1])) continue;
        const r = document.createRange();
        r.setStart(n, i); r.setEnd(n, i + 1);
        const a = r.getBoundingClientRect();
        r.setStart(n, Math.max(0, i - 2)); r.setEnd(n, Math.max(1, i - 1));
        const b = r.getBoundingClientRect();
        if (a.width && b.width && a.top > b.top + 4) mauvais.push(s.slice(Math.max(0, i - 12), i + 1));
      }
    }
    return mauvais;
  };
  const mesurer = (nom, racine) => {
    const large = document.documentElement.clientWidth;
    if (document.documentElement.scrollWidth > large) defauts.push(nom + " : la page deborde (" + document.documentElement.scrollWidth + ")");
    const cadre = racine.getBoundingClientRect();
    if (cadre.width === 0) { const cache = []; for (let e = racine; e && e !== document.documentElement; e = e.parentElement) if (getComputedStyle(e).display === "none" || e.hidden) cache.push(e.id || e.className || e.tagName); defauts.push(nom + " : invisible (" + cache.join(", ") + ", onglet " + mode + ")"); }
    for (const el of [racine, ...racine.querySelectorAll("*")]) {
      if (getComputedStyle(el).display === "none" || el.closest(".hide")) continue;
      const r = el.getBoundingClientRect();
      if (!r.width) continue;
      if (r.right > large + 0.5 || r.left < -0.5) defauts.push(nom + " : sort de l'ecran : " + el.tagName + " " + (el.textContent || "").slice(0, 30));
      if (r.right > cadre.right + 0.5) defauts.push(nom + " : sort de son bloc : " + el.tagName + " " + (el.textContent || "").slice(0, 30));
      if (el.scrollWidth > el.clientWidth + 1 && el.children.length === 0) defauts.push(nom + " : texte coupe : " + (el.textContent || "").slice(0, 30));
      if ((el.tagName === "BUTTON" || el.tagName === "SUMMARY") && r.height < 43.5) defauts.push(nom + " : zone a toucher de moins de 44 px : " + Math.round(r.height));
    }
    for (const x of debutDeLigne(racine)) defauts.push(nom + " : ponctuation en debut de ligne : " + x);
  };
  const vraiPlat = appPlateforme, vraiInst = estDejaInstallee, vraiCas = notifsCas;

  /* 1. « Comment faire », interrupteur bloque, sur chaque appareil. */
  cp = { pseudo: "Anna", cle: "anna", version: 1, dev: "x", n: 0, sync: 0 };
  setMode("jouer");
  const parties = () => corrRecu([{ id: "abcdefghjkmn", s: "jeu", adv: "Maximilien_du_74", cad: 7, coul: "b", atoi: true, ech: Date.now() + 2.2 * J, h: Date.now() }]);
  notifsServeur = "B" + "A".repeat(86);
  notifsCas = () => "bloque";
  const ligne = document.getElementById("notifsLigne");
  for (const [nom, plat, inst] of [["ordinateur", "ordi", false], ["android", "android", false], ["android-app", "android", true], ["iphone-app", "ios", true]]) {
    appPlateforme = () => plat; estDejaInstallee = () => inst;
    if (mode !== "jouer") setMode("jouer");   /* la page peut changer d'onglet d'elle-meme juste apres le chargement */
    parties();   /* la liste, redite : sans serveur, sa relecture la viderait */
    notifsRendre();
    document.getElementById("notifsAide").open = true;
    await pause(40);
    ligne.scrollIntoView({ block: "center" });
    mesurer(LANG + " comment faire " + nom, ligne);
  }
  notifsCas = vraiCas;

  /* 2. Le « i » de la cadence, en correspondance. */
  setMode("friend");
  try { amiModeRegler("corr"); } catch (e) {}
  await pause(100);
  const tip = document.getElementById("tipAmiCadence");
  tip.classList.remove("hide");
  await pause(40);
  tip.scrollIntoView({ block: "center" });
  mesurer(LANG + " cadence", tip);
  tip.classList.add("hide");

  /* 3. Le guide d'installation, sur iPhone, application pas installee. */
  appPlateforme = () => "ios"; estDejaInstallee = () => false;
  menuOuvrir(); menuVue("app");
  await pause(400);
  mesurer(LANG + " installer", document.querySelector("#menuAppVue .app-avantages"));
  const vue = document.getElementById("menuAppVue");
  if (vue.scrollWidth > vue.clientWidth + 1) defauts.push(LANG + " installer : la vue deborde");
  appPlateforme = vraiPlat; estDejaInstallee = vraiInst;
  return JSON.stringify({ langue: LANG, defauts });
};
window.mesureNotifsExplications()
