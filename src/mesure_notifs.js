/* Mesure a coller dans la console d'un vrai navigateur (2026-11-28), page
   d'accueil d'une langue ouverte a 360 px de large : les etats de
   l'interrupteur et de la carte des notifications de la correspondance
   (notifs.js) ne debordent pas, et aucune ligne ne commence par « : ; ! ? ».
   Rend la liste des defauts (vide = tout va bien). Outil de mesure, pas un
   test : jsdom ne calcule pas les largeurs. */
(async () => {
  const pause = ms => new Promise(r => setTimeout(r, ms));
  const defauts = [], J = 864e5;
  cp = { pseudo: "Anna", cle: "anna", version: 1, dev: "x", n: 0, sync: 0 };
  setMode("jouer");
  corrRecu([{ id: "abcdefghjkmn", s: "jeu", adv: "Maximilien_du_74", cad: 7, coul: "b", atoi: true, ech: Date.now() + 2.2 * J, h: Date.now() }]);
  notifsServeur = "B" + "A".repeat(86);
  const vraiCas = notifsCas, vraiOn = notifsAllumees, vraiDue = notifsCarteDue;
  /* Une ligne qui commence par un signe de ponctuation seul. */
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
    if (cadre.width === 0) defauts.push(nom + " : invisible");
    for (const el of [racine, ...racine.querySelectorAll("*")]) {
      if (getComputedStyle(el).display === "none" || el.closest(".hide")) continue;
      const r = el.getBoundingClientRect();
      if (!r.width) continue;
      if (r.right > large + 0.5 || r.left < -0.5) defauts.push(nom + " : sort de l'ecran : " + el.tagName + " " + (el.textContent || "").slice(0, 30));
      if (r.right > cadre.right + 0.5) defauts.push(nom + " : sort de son bloc : " + el.tagName + " " + (el.textContent || "").slice(0, 30));
      if (el.scrollWidth > el.clientWidth + 1 && el.children.length === 0) defauts.push(nom + " : texte coupe : " + (el.textContent || "").slice(0, 30));
      if (el.tagName === "BUTTON" && r.height < 43.5) defauts.push(nom + " : bouton de moins de 44 px : " + Math.round(r.height));
    }
    for (const x of debutDeLigne(racine)) defauts.push(nom + " : ponctuation en debut de ligne : " + x);
  };
  const ligne = document.getElementById("notifsLigne");
  for (const [nom, cas, on, message] of [["eteint", "pret", false, ""], ["allume", "pret", true, ""], ["bloque", "bloque", false, ""], ["echec", "pret", false, t("Notifications could not be turned on. Try again later.")], ["iphone", "ios", false, ""]]) {
    notifsCas = () => cas; notifsAllumees = () => on; notifsMessage = message;
    notifsRendre();
    await pause(30);
    mesurer(LANG + " interrupteur " + nom, ligne);
  }
  notifsMessage = "";
  setMode("friend");
  await pause(100);
  const carte = document.getElementById("notifsCarte");
  for (const due of ["pret", "ios"]) {
    notifsCarteDue = () => due;
    carte.dataset.cas = "";
    notifsCarte();
    await pause(30);
    carte.scrollIntoView({ block: "center" });
    mesurer(LANG + " carte " + due, carte);
  }
  notifsCas = vraiCas; notifsAllumees = vraiOn; notifsCarteDue = vraiDue;
  return JSON.stringify({ langue: LANG, defauts });
})()
