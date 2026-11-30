/* Mesure des debordements des ecrans des tournois (phase 4, 2026-11-30).
   A charger dans le vrai site construit, la fenetre a 360 px de large, sur
   chaque page de langue : MESURET.tout() rend, pour la langue de la page,
   la liste des ecrans ou un element depasse de sa boite (hors des bandes qui
   defilent volontairement sur une ligne : .tn-meta, .tn-tete small,
   .tn-nom, noms du classement). Les donnees sont simulees : aucun fil n'est
   ouvert (WebSocket remplace le temps de la mesure), pseudos de 20 signes,
   300 joueurs, rangs a trois chiffres. */
(function () {
  const LIBRES = ".tn-meta,.tn-tete small,.tn-nom,.tn-liste .cpj-nom,.defile";
  function debords(racine) {
    const out = [];
    if (!racine || !racine.getClientRects().length) return ["(invisible)"];
    const r0 = racine.getBoundingClientRect();
    if (racine.scrollWidth > racine.clientWidth + 1) out.push("la vue defile en largeur (" + racine.scrollWidth + " > " + racine.clientWidth + ")");
    if (document.documentElement.scrollWidth > window.innerWidth + 1) out.push("la page defile en largeur (" + document.documentElement.scrollWidth + ")");
    for (const e of racine.querySelectorAll("*")) {
      if (e.closest(LIBRES) || !e.getClientRects().length) continue;
      const r = e.getBoundingClientRect();
      if (r.width === 0) continue;
      if (r.right > r0.right + 1 || r.left < r0.left - 1) out.push((e.className || e.tagName) + " sort de sa boite : " + (e.textContent || "").trim().slice(0, 40));
      else if (e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflowX !== "visible" && !/^(svg|path|g|use)$/i.test(e.tagName)) out.push((e.className || e.tagName) + " coupe son texte : " + (e.textContent || "").trim().slice(0, 40));
    }
    return out;
  }
  const attendre = ms => new Promise(r => setTimeout(r, ms));
  const P = ["Cavalier_noir_99_xyz", "Lune88_toujours_la_", "Tigre_vert_du_jardin", "Plume_12", "FouRapide"];
  function donnees() {
    const now = tnMaintenant(), jour = tnParis(now).date, id = jour + "-17";
    const debut = now + 7 * 60000, fin = debut + 30 * 60000;
    return { id, debut, fin, now,
      j: { actif: 1, h: now, max: 300, seuils: { vainqueur: 4, podium: 6 }, prochain: { id, debut, fin, inscription: debut - 600000, cad: 1 }, ferme: null, arene: null } };
  }
  function message(d, o) {
    const top = [];
    for (let i = 0; i < 20; i++) top.push([i + 1, P[i % P.length] + (i > 4 ? i : ""), 40 - i, 12, i % 3 === 0 ? 1 : 0]);
    /* En jeu : commence depuis 12 minutes, encore 18. */
    const enJeu = !(o && o.phase === "avant");
    return Object.assign({ t: "arene", id: d.id, debut: enJeu ? d.now - 720000 : d.debut, fin: enJeu ? d.now + 1080000 : d.fin, cad: 1, h: d.now, phase: "jeu", nb: 300, jeu: 148, n: 296, top, arrete: 0, garde: 0,
      moi: { p: "Tigre_vert_du_jardin", rang: 123, pts: 18, v: 9, n: 0, d: 3, parties: 12, pause: 0, office: 0, partie: null, coul: null, adv: null, libre: d.now + 5000, elo0: 1234, elo: 1288, cpt: null, sorti: 0 } }, o || {});
  }
  async function carte(nom, j) {
    TN.j = j; TN.lu = Date.now(); TN.ecart = j.h - Date.now();
    setMode("jouer"); await attendre(250);
    tnCarteDessiner(); await attendre(150);
    const c = document.getElementById("tnCarte");
    return [nom, c.classList.contains("hide") ? ["(carte cachee)"] : debords(c)];
  }
  async function arene(nom, m, o) {
    o = o || {};
    TN.m = m; TN.id = m ? m.id : TN.id; TN.refus = o.refus || ""; TN.apercu = o.apercu || 0; TN.dessin = "";
    if (typeof mode === "undefined" || mode !== "tournoi") { TN.vue = TN.id; setMode("tournoi"); await attendre(300); }
    TN.m = m; TN.refus = o.refus || ""; TN.apercu = o.apercu || 0; TN.dessin = "";
    tnRendre(); await attendre(150);
    return [nom, debords(document.querySelector("#pane-tournoi .tn-arene"))];
  }
  /* MESURET.voir(nom) : dessine les ecrans dans le meme ordre et s arrete sur
     celui-la, laisse a l ecran (pour les captures). */
  let arret = "";
  async function tout() {
    const VraiWS = window.WebSocket;
    window.WebSocket = class { constructor() { this.readyState = 0; } send() {} close() {} };
    const res = {};
    const note = ([nom, l]) => { if (l.length) res[nom] = l; if (nom === arret) throw "arret"; };
    try {
      const d = donnees(), j = d.j;
      /* La carte */
      const avant = JSON.parse(JSON.stringify(j)); avant.prochain.inscription = d.now + 3600000; avant.prochain.debut = d.now + 2 * 3600000 + 14 * 60000; avant.prochain.fin = avant.prochain.debut + 1800000;
      note(await carte("carte avant (2 h 14)", avant));
      const ouvert = JSON.parse(JSON.stringify(j)); ouvert.arene = { id: d.id, phase: "avant", nb: 288, jeu: 0, inscrit: 0, parties: 0, arrete: 0 };
      note(await carte("carte inscriptions ouvertes", ouvert));
      const jeu = JSON.parse(JSON.stringify(ouvert)); jeu.prochain.debut = d.now - 60000; jeu.prochain.fin = d.now + 29 * 60000; jeu.arene.phase = "jeu"; jeu.arene.inscrit = 1;
      note(await carte("carte en cours, inscrit", jeu));
      const complet = JSON.parse(JSON.stringify(jeu)); complet.arene.inscrit = 0; complet.arene.nb = 300;
      note(await carte("carte complet", complet));
      note(await carte("carte fiche privee", Object.assign(JSON.parse(JSON.stringify(avant)), { ferme: "prive" })));
      note(await carte("carte eleve de classe", Object.assign(JSON.parse(JSON.stringify(avant)), { ferme: "classe" })));
      note(await carte("carte indisponible", Object.assign(JSON.parse(JSON.stringify(avant)), { ferme: "indisponible" })));
      const fini = JSON.parse(JSON.stringify(j)); fini.prochain.id = "2099-01-01-17"; fini.arene = { id: d.id, phase: "fini", nb: 300, jeu: 0, inscrit: 1, parties: 12, arrete: 1 };
      note(await carte("carte fini", fini));
      /* L'arene */
      TN.j = j;
      const apercu = JSON.parse(JSON.stringify(j)); apercu.prochain.debut = d.now + 2 * 3600000 + 14 * 60000; apercu.prochain.fin = apercu.prochain.debut + 1800000; apercu.prochain.inscription = apercu.prochain.debut - 600000; TN.j = apercu;
      note(await arene("regles avant les inscriptions", null, { apercu: 1 }));
      TN.j = j;
      note(await arene("regles, inscriptions ouvertes", null, { apercu: 1 }));
      note(await arene("inscrit avant 17 h", message(d, { phase: "avant", top: [], n: 0, moi: Object.assign(message(d).moi, { rang: null, pts: 0 }) })));
      note(await arene("entre deux parties", message(d)));
      note(await arene("on cherche", message(d, { moi: Object.assign(message(d).moi, { libre: d.now - 1000 }) })));
      note(await arene("pause d'office", message(d, { moi: Object.assign(message(d).moi, { pause: 1, office: 1, libre: 0 }) })));
      note(await arene("pause", message(d, { moi: Object.assign(message(d).moi, { pause: 1, libre: 0 }) })));
      note(await arene("ma partie en cours", message(d, { moi: Object.assign(message(d).moi, { partie: "abcdefghjkmn", libre: 0 }) })));
      note(await arene("sorti", message(d, { moi: Object.assign(message(d).moi, { sorti: 1 }) })));
      note(await arene("apres 30 minutes", message(d, { phase: "prolongation", jeu: 17 })));
      note(await arene("fini", message(d, { phase: "fini", arrete: 1, jeu: 0 })));
      for (const r of ["session", "ferme", "prive", "classe", "indisponible", "tot", "complet", "fini", "onglets", "limite", "reseau"]) note(await arene("refus " + r, null, { refus: r }));
      /* La fenetre de fin */
      TN.refus = ""; TN.m = message(d, { phase: "fini", arrete: 1, jeu: 0 });
      setMode("jouer"); await attendre(200);
      tnFinOuvrir(); await attendre(700);
      note(["fenetre de fin", debords(document.getElementById("duelContenu"))]);
      duelFermer(); TN.finOuverte = false;
      /* Le bandeau pendant la partie */
      TN.m = message(d, { moi: Object.assign(message(d).moi, { partie: "abcdefghjkmn" }) });
      setMode("friend"); directId = "abcdefghjkmn"; TN.partie = "abcdefghjkmn";
      directRecu({ id: "abcdefghjkmn", n: 1, phase: "jeu", moi: "b", b: "Tigre_vert_du_jardin", nr: "Cavalier_noir_99_xyz", coups: ["e2e4", "e7e5"], cad: [300, 3], tb: 251000, tn: 268000, la: { b: 1, n: 1 }, nulle: "", rev: {}, fin: null, ar: d.id });
      await attendre(300); tnBandeau(); await attendre(150);
      note(["bandeau de la partie", debords(document.getElementById("tnBandeau"))]);
      directId = ""; directE = null; TN.partie = "";
    } catch (e) { if (e !== "arret") throw e; window.WebSocket = VraiWS; return res; } finally {
      if (arret) { arret = ""; return res; }
      window.WebSocket = VraiWS;
      tnFilFermer(); TN.m = null; TN.id = ""; TN.refus = ""; TN.apercu = 0;
    }
    return res;
  }
  async function voir(nom) { arret = nom; return tout(); }
  /* Captures : l horloge du serveur calee sur un samedi, 16 h 53 a Paris. */
  function samedi(h, m) { TN.ecart = Date.UTC(2026, 11, 5, (h || 16) - 1, m == null ? 53 : m, 0) - Date.now(); }
  window.MESURET = { tout, voir, debords, samedi };
})();
