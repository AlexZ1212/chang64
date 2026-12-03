/* Mesure du tournoi de classe a 360 px (2026-12), dans un vrai navigateur, sur
   la page d'une langue du site construit : pour chaque ecran, rien ne sort de
   l'ecran ni de son bloc, aucun texte n'est coupe, aucune ligne ne commence
   par « : ; ! ? ». Les vrais ecrans du site (classes_ecrans.js,
   tournoi_ecrans.js), nourris de reponses inventees : rien ne part au serveur.
   Rend la liste des defauts (vide = bon). Outil de mesure, pas un test : jsdom
   ne calcule pas les largeurs. mesurer_360.js le lance dans les 10 langues. */
window.TCMESURE = async () => {
  const defauts = [], pause = ms => new Promise(r => setTimeout(r, ms));
  const MIN = 60000, J = 864e5;
  const PSEUDOS = ["Lune88", "Tigre_vert", "Cavalier_noir", "Fou_de_la_reine_noir", "Plume_12", "Etoile_bleue", "Pingouin_7", "Roi_des_pions_blancs", "Marmotte", "Zebre_44", "Hibou_3", "Comete"];
  const tn = (dans, duree, cad) => { const debut = Date.now() + dans; return { id: "cabcdefghjkmn", debut, fin: debut + duree * MIN, inscription: debut - 10 * MIN, cad }; };
  let cas = {};
  const vraiFetch = window.__tcFetch || (window.__tcFetch = window.fetch.bind(window));
  const semaine = () => { const d = new Date(); d.setUTCHours(12, 0, 0, 0); d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7)); return d.toISOString().slice(0, 10); };
  const finis = [{ id: "cbbbbbbbbbbbb", debut: Date.now() - 3 * J, cad: 10, duree: 45, joueurs: 22, rang: 3 }, { id: "cccccccccccc2", debut: Date.now() - 10 * J, cad: 9, duree: 20, joueurs: 104, rang: 0 }];
  window.fetch = async (u, o) => {
    const s = String(u), rep = (j, st) => new Response(JSON.stringify(j), { status: st || 200, headers: { "Content-Type": "application/json" } });
    if (s.includes("/api/groupe/liste")) {
      return rep(cas.prof
        ? { h: Date.now(), crees: [{ id: 7, sorte: cas.sorte || 1, code: "K7QM3P", ouvert: 1, n: 24, max: 40, cree: Date.now() - 30 * J, epreuves: [], tournoi: cas.tournoi || null }], rejoints: [], max: { crees: 10, rejoints: 3, epreuves: 3 } }
        : { h: Date.now(), crees: [], rejoints: [{ id: 7, sorte: cas.sorte || 1, prof: "Maitre_des_echecs_20", n: 24, depuis: Date.now() - 20 * J, epreuves: [], tournoi: cas.tournoi || null }], max: { crees: 10, rejoints: 3, epreuves: 3 } });
    }
    if (s.includes("/api/groupe/tableau")) {
      const membres = PSEUDOS.map((p, i) => ({ p, s: 42 - 2 * i, n: 910 - 6 * i, j: 3, venu: 1, jours: 0, depuis: Date.now() - 20 * J, a: [["regles", 6, 0]], o: [], pa: [3, 2, 1, 0] }));
      return rep(cas.prof
        ? { role: "prof", h: Date.now(), id: 7, sorte: cas.sorte || 1, code: "K7QM3P", ouvert: 1, cree: Date.now() - 30 * J, semaine: semaine(), max: 40, parties_max: 30, membres, themes: [], epreuves: [], tournoi: cas.tournoi || null, tournois: finis }
        : { role: "membre", h: Date.now(), id: 7, sorte: cas.sorte || 1, prof: "Maitre_des_echecs_20", semaine: semaine(), membres: membres.map(m => ({ p: m.p, s: m.s })), epreuves: [], tournoi: cas.tournoi || null, tournois: finis });
    }
    if (s.includes("/api/partie/tournoi-classe")) return rep({ actif: 1, h: Date.now(), cadences: [9, 1, 10], durees: [20, 30, 45, 60], tournoi: null, role: "", arene: null });
    if (s.includes("/api/tournoi/classement")) {
      return rep({ id: "cbbbbbbbbbbbb", debut: Date.now() - 3 * J, cad: 10, joueurs: 12, g: 1, moi: null,
        liste: PSEUDOS.map((p, i) => Object.assign({ rang: i + 1, p, points: Math.max(0, 14 - i), v: Math.max(0, 6 - (i >> 1)), n: i & 1, d: i >> 1 }, i === 1 ? { moi: 1 } : {})) });
    }
    if (s.includes("/api/")) return rep({ erreur: "session" }, 401);
    return vraiFetch(u, o);
  };
  const debutDeLigne = el => {
    const mauvais = [], marche = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let n = marche.nextNode(); n; n = marche.nextNode()) {
      const s = n.textContent;
      for (let i = 1; i < s.length; i++) {
        if (!/[:;!?»]/.test(s[i]) || !/\s/.test(s[i - 1])) continue;
        const r = document.createRange(); r.setStart(n, i); r.setEnd(n, i + 1);
        const a = r.getBoundingClientRect(); r.setStart(n, Math.max(0, i - 2)); r.setEnd(n, Math.max(1, i - 1));
        const b = r.getBoundingClientRect();
        if (a.width && b.width && a.top > b.top + 4) mauvais.push(s.slice(Math.max(0, i - 12), i + 1));
      }
    }
    return mauvais;
  };
  const mesurer = (nom, racine) => {
    const large = document.documentElement.clientWidth, cadre = racine.getBoundingClientRect();
    if (document.documentElement.scrollWidth > large + 1) defauts.push(nom + " : la page deborde (" + document.documentElement.scrollWidth + ")");
    if (!cadre.width) { defauts.push(nom + " : invisible"); return; }
    for (const el of racine.querySelectorAll("*")) {
      if (getComputedStyle(el).display === "none" || el.closest(".hide") || el.closest("[hidden]")) continue;
      const r = el.getBoundingClientRect(); if (!r.width) continue;
      /* Un bloc qui defile de cote (tableau de la classe, puces) garde ses enfants dans son cadre. */
      let defile = false;
      for (let p = el.parentElement; p && p !== racine.parentElement; p = p.parentElement) if (/auto|scroll|hidden/.test(getComputedStyle(p).overflowX)) { defile = true; break; }
      const quoi = nom + " : " + el.tagName + " « " + (el.textContent || "").trim().slice(0, 40) + " »";
      if (!defile && r.right > large + 0.5) defauts.push(quoi + " sort de l'ecran (" + Math.round(r.right) + ")");
      if (!defile && r.right > cadre.right + 0.5) defauts.push(quoi + " sort de son bloc");
      const st = getComputedStyle(el);
      if (!/auto|scroll/.test(st.overflowX) && el.children.length === 0 && el.scrollWidth > el.clientWidth + 1 && st.textOverflow !== "ellipsis" && st.display !== "inline" && el.tagName !== "SELECT" && el.tagName !== "OPTION") defauts.push(quoi + " texte coupe");
    }
    for (const x of debutDeLigne(racine)) defauts.push(nom + " : ponctuation en debut de ligne : " + x);
  };
  const pret = async prof => {
    await lotCharger("compte"); await lotCharger("tournoi");
    cp = prof ? { pseudo: "Maitre_des_echecs_20", cle: "m", version: 1, dev: "x", n: 0, sync: 0 } : { pseudo: "Fou_de_la_reine_noir", cle: "f", version: 1, dev: "x", n: 0, sync: 0, classe: 1, groupes: 1, prive: 1 };
    prog.classesNoms = { 7: "Classe de CM2 B du mardi matin" };
    window.checkBadges = () => {}; window.bxVerifier = () => {};
    const bv = document.getElementById("bravo"); if (bv) bv.hidden = true;
    if (typeof duelFermer === "function") duelFermer();
    clOublier(); clTnOuvert = null;
  };
  const vue = () => document.getElementById("menuClassesVue");
  async function menu(nom, ecran, donnee, apres) {
    setMode("jouer"); menuOuvrir(); menuVue(ecran === "maClasse" ? "maClasse" : "classes");
    await pause(450);
    if (ecran !== "classes" && ecran !== "maClasse") { clVue(ecran, donnee); await pause(500); }
    if (apres) { await apres(); await pause(250); }
    mesurer(nom, vue());
    mesurer(nom + " (titre)", document.getElementById("menuTitre").parentElement);
  }
  /* ----- L'enseignant, dans le menu ----- */
  for (const sorte of [1, 2]) {
    cas = { prof: 1, sorte }; await pret(true);
    await menu("prof tableau sans tournoi " + sorte, "tableau", 7);
    cas = { prof: 1, sorte, tournoi: tn(134 * MIN, 30, 1) };
    await menu("prof tableau annonce " + sorte, "tableau", 7);
    cas = { prof: 1, sorte, tournoi: tn(-5 * MIN, 60, 10) };
    await menu("prof tableau en cours " + sorte, "tableau", 7, async () => { const b = vue().querySelector("[data-cl-tn-fin]"); if (b) b.click(); });
    cas = { prof: 1, sorte };
    clTn.debut = "now";
    await menu("prof nouveau maintenant " + sorte, "tnNouveau", 7);
    clTn.debut = "plus";
    await menu("prof nouveau heure " + sorte, "tnNouveau", 7, async () => { const b = vue().querySelector(".info-tip"); if (b) b.click(); });
    await menu("prof classement passe " + sorte, "tnClassement", JSON.stringify({ id: "cbbbbbbbbbbbb", g: 7, prof: 1 }));
    clTn.debut = "now";
  }
  /* ----- L'eleve, dans le menu et dans Jouer ----- */
  for (const dans of [134 * MIN, 4 * MIN, -5 * MIN, -31 * MIN]) {
    cas = { tournoi: tn(dans, 30, 9) }; await pret(false);
    await menu("eleve ma classe " + Math.round(dans / MIN), "maClasse");
  }
  for (const [role, dans] of [["membre", 134 * MIN], ["membre", 4 * MIN], ["membre", -5 * MIN], ["prof", 4 * MIN]]) {
    cas = { prof: role === "prof" ? 1 : 0, tournoi: tn(dans, 45, 10) }; await pret(role === "prof");
    menuFermer(); await clListeCharger(true); setMode("jouer"); await pause(300);
    tnCarteClasseDessiner(); await pause(150);
    mesurer("carte de Jouer " + role + " " + Math.round(dans / MIN), document.getElementById("tnCarteClasse"));
  }
  /* ----- L'arene ----- */
  window.tnFilOuvrir = () => {}; window.tnFilFermer = () => {};
  const top = PSEUDOS.map((p, i) => [i + 1, p, Math.max(0, 14 - i), 4, i & 1]);
  const message = (phase, moi, plus) => Object.assign({ t: "arene", id: "cabcdefghjkmn", debut: Date.now() - 5 * MIN, fin: Date.now() + 25 * MIN, cad: 10, h: Date.now(), phase, nb: 12, jeu: 5, n: phase === "avant" ? 0 : 12, top: phase === "avant" ? [] : top, arrete: phase === "fini" ? 1 : 0, garde: 0, g: 1, moi }, plus || {});
  const moi = { p: "Fou_de_la_reine_noir", rang: 4, pts: 11, v: 5, n: 1, d: 0, parties: 6, pause: 0, office: 0, partie: null, coul: null, adv: null, libre: 0, elo0: 812, elo: 838, cpt: null, sorti: 0 };
  async function arene(nom, info, m) {
    menuFermer();
    TN.cl = info; TN.id = TN.vue = info.id; TN.m = m; TN.refus = ""; TN.apercu = 0; TN.dessin = ""; TN.ecart = 0;
    setMode("tournoi"); await pause(250);
    TN.m = m; tnRendre(); await pause(200);
    mesurer(nom, document.getElementById("pane-tournoi"));
  }
  const info = (role, voir, sorte) => ({ id: "cabcdefghjkmn", debut: Date.now() - 5 * MIN, fin: Date.now() + 25 * MIN, inscription: Date.now() - 15 * MIN, cad: 10, g: 7, sorte, role, nom: role === "prof" ? "Classe de CM2 B du mardi matin" : "", chez: "x", voir });
  for (const sorte of [1, 2]) {
    await pret(true);
    await arene("arene prof avant " + sorte, info("prof", true, sorte), message("avant", null, { debut: Date.now() + 3 * MIN, ins: PSEUDOS }));
    await arene("arene prof jeu " + sorte, info("prof", true, sorte), message("jeu", null));
    document.querySelector('#pane-tournoi .btnrow [data-tn="finir"]').click(); await pause(100);
    mesurer("arene prof terminer arme " + sorte, document.getElementById("pane-tournoi"));
    await arene("arene prof prolongation " + sorte, info("prof", true, sorte), message("prolongation", null));
    await arene("arene prof fin " + sorte, info("prof", true, sorte), message("fini", null));
    tnGrand(); await pause(250);
    mesurer("grande fenetre " + sorte, document.getElementById("cpjGrand"));
    document.getElementById("cpjGrand").classList.remove("ouvert");
    await arene("arene prof joueur " + sorte, info("prof", false, sorte), message("jeu", Object.assign({}, moi, { libre: Date.now() + 4000 })));
    await pret(false);
    await arene("arene eleve avant " + sorte, info("membre", false, sorte), message("avant", Object.assign({}, moi, { rang: null, parties: 0, pts: 0 }), { debut: Date.now() + 3 * MIN }));
    await arene("arene eleve jeu " + sorte, info("membre", false, sorte), message("jeu", Object.assign({}, moi, { libre: Date.now() + 4000 })));
    await arene("arene eleve sorti " + sorte, info("membre", false, sorte), message("jeu", Object.assign({}, moi, { sorti: 1 })));
    TN.refus = "disparu"; TN.dessin = ""; tnRendre(); await pause(100);
    mesurer("arene refus " + sorte, document.getElementById("pane-tournoi"));
    TN.refus = "";
    TN.m = message("fini", moi); TN.fin = {}; tnFinOuvrir(); await pause(400);
    mesurer("fin eleve " + sorte, document.getElementById("duelContenu"));
    duelFermer(); TN.finOuverte = false;
  }
  return defauts;
};
