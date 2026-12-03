/* Captures du VRAI tournoi de classe (2026-12), de bout en bout, dans de vrais
   navigateurs (Chrome sans fenetre) contre le serveur local : un enseignant et
   cinq eleves, chacun dans son propre navigateur, avec un compte cree pour
   l'essai sur le banc local (rien ne touche la production). L'enseignant
   lance « maintenant », les eleves entrent, deux tours se jouent, il termine.
   Usage : node design/tournoi-classe/captures_reelles.js <dossier de sortie> [port]
   Le site construit doit etre servi : node src/serveur_local.js 8094 (un jour
   de semaine, ou les tournois du week-end ne se melent pas aux captures).
   Compter 8 minutes : la premiere partie part 3 minutes apres le lancement. */
const fs = require("fs"), path = require("path");
const { ouvrir } = require("../../src/tests/outils/chrome_sans_fenetre.js");
const sharp = require("../../src/node_modules/sharp");
const dodo = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  const sortie = process.argv[2], port = process.argv[3] || "8094", BASE = "http://localhost:" + port;
  if (!sortie) { console.error("dossier de sortie manquant"); process.exit(1); }
  fs.mkdirSync(sortie, { recursive: true });
  const dit = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);
  let n = 0;
  async function photo(c, nom, grand) {
    if (grand) { await c.taille(1280, 800); await dodo(700); }
    const png = path.join(sortie, "tmp.png");
    await c.capture(png);
    let img = sharp(png);
    if (grand) img = img.resize(1280);
    await img.jpeg({ quality: 86 }).toFile(path.join(sortie, String(++n).padStart(2, "0") + "-" + nom + (grand ? "-ordinateur" : "-360") + ".jpg"));
    fs.unlinkSync(png);
    if (grand) { await c.taille(360, 740); await dodo(700); }
    dit("capture", nom, grand ? "(ordinateur)" : "");
  }
  /* Un navigateur, un compte d'essai. */
  async function membre(pseudo) {
    const c = await ouvrir({ largeur: 360, hauteur: 740, echelle: 2 });
    await c.cdp("Emulation.setLocaleOverride", { locale: "fr-FR" });
    await c.aller(BASE + "/fr/");
    await dodo(1500);
    const r = await c.js(`(async () => {
      const v = pseudoValider(${JSON.stringify(pseudo)});
      const r = await cpApi("POST", "creer", { pseudo: v.pseudo, code: await cpEtirer(v.cle, "135790"), donnees: cpEnveloppe() });
      if (r.s === 201) { cpOuvrir(r.j.pseudo, r.j.version); cpBaseEcrire(cpEnveloppe()); cpEtat("ok"); }
      return r.s;
    })()`);
    if (r !== 201) throw new Error("compte " + pseudo + " : " + r);
    c.pseudo = pseudo;
    return c;
  }
  /* Ferme ce qui s'ouvre tout seul (felicitations, annonces) avant une capture. */
  const net = c => c.js(`(async () => { for (let i = 0; i < 6; i++) { const b = document.getElementById("bravo"); if (b && !b.hidden && typeof bravoFermer === "function") { bravoFermer(); await new Promise(r => setTimeout(r, 500)); } } return 1; })()`);
  const attendre = async (c, expr, max, quoi) => { for (let i = 0; i < max * 2; i++) { if (await c.js("!!(" + expr + ")")) return true; await dodo(500); } dit("ATTENTE DEPASSEE", quoi || expr); return false; };

  dit("comptes d'essai…");
  const P = await membre("M_Lefort");
  const NOMS = ["Tigre_vert", "Lune88", "Cavalier_noir", "FouRapide", "Plume_12"];
  const E = [];
  for (const p of NOMS) E.push(await membre(p));
  const H = E[0];   /* l'eleve des captures */

  dit("la classe…");
  const g = JSON.parse(await P.js(`(async () => { await lotCharger("compte"); const r = await clApi("POST", "creer", { sorte: 1 }); clNomPoser(r.j.id, "CM2 B"); clOublier(); return JSON.stringify(r.j); })()`));
  for (const c of E) {
    const s = await c.js(`(async () => { await lotCharger("compte"); const r = await clApi("POST", "rejoindre", { code: ${JSON.stringify(g.code)} }); if (r.j.prive === 1 && cp) { cp.prive = 1; cpSauver(); } clOublier(); await clListeCharger(true); return r.s; })()`);
    if (s !== 201 && s !== 200) throw new Error("rejoindre " + c.pseudo + " : " + s);
  }

  /* ----- L'enseignant lance ----- */
  const vers = sel => `(() => { const v = document.getElementById("menuClassesVue"), e = v.querySelector(${JSON.stringify(sel)}); if (e) v.scrollTop = Math.max(0, e.getBoundingClientRect().top - v.getBoundingClientRect().top + v.scrollTop - 130); return !!e; })()`;
  await P.js(`(async () => { menuOuvrir(); menuVue("classes"); await new Promise(r => setTimeout(r, 700)); clVue("tableau", ${g.id}); return 1; })()`);
  await attendre(P, `document.querySelector('#menuClassesVue [data-cl="tnNouveau"]')`, 10, "Nouveau tournoi");
  await net(P); await P.js(vers('[data-cl="tnNouveau"]')); await dodo(300);
  await photo(P, "prof-tableau-rubrique-tournoi");
  await P.js(`document.querySelector('#menuClassesVue [data-cl="tnNouveau"]').click()`); await dodo(600);
  await photo(P, "prof-nouveau-tournoi");
  await photo(P, "prof-nouveau-tournoi", true);
  await P.js(`document.querySelector('#clTnDebut [data-v="plus"]').click()`); await dodo(500);
  await photo(P, "prof-nouveau-heure-choisie");
  await P.js(`document.querySelector('#clTnDebut [data-v="now"]').click()`); await dodo(400);
  await P.js(`document.querySelector('#clTnDuree [data-v="20"]').click()`); await dodo(200);
  await P.js(`document.getElementById("clTnLancer").click()`);
  await attendre(P, `document.querySelector("#menuClassesVue [data-cl-tn-voir]")`, 10, "annonce");
  const lance = Date.now();
  await P.js(vers("[data-cl-tn-voir]")); await dodo(300);
  await photo(P, "prof-tournoi-annonce");

  /* ----- Les eleves le trouvent et entrent ----- */
  await H.js(`(async () => { clOublier(); await clListeCharger(true); setMode("jouer"); return 1; })()`);
  await attendre(H, `!document.getElementById("tnCarteClasse").classList.contains("hide")`, 15, "carte de Jouer");
  await net(H); await H.js("window.scrollTo(0, 0)"); await dodo(400);
  await photo(H, "eleve-carte-dans-jouer");
  await photo(H, "eleve-carte-dans-jouer", true);
  await H.js(`(async () => { menuOuvrir(); await new Promise(r => setTimeout(r, 500)); return 1; })()`); await dodo(400);
  await photo(H, "eleve-menu-point");
  await H.js(`menuVue("maClasse")`);
  await attendre(H, `document.querySelector("#menuClassesVue [data-cl-tn-entrer]")`, 10, "Ma classe");
  await dodo(400);
  await photo(H, "eleve-ma-classe-invitation");
  await H.js(`document.querySelector("#menuClassesVue [data-cl-tn-entrer]").click()`);
  await attendre(H, `typeof TN !== "undefined" && TN.m && TN.m.phase`, 15, "arene de l'eleve");
  for (const c of E.slice(1)) {
    await c.js(`(async () => { clOublier(); await clListeCharger(true); await lotCharger("tournoi"); tnClasseOuvrir(clTournois()[0], false); return 1; })()`);
    await attendre(c, `typeof TN !== "undefined" && TN.m && TN.m.phase`, 15, "arene de " + c.pseudo);
  }
  await dodo(2500); await net(H);
  await photo(H, "eleve-arene-avant");
  await P.js(`document.querySelector("#menuClassesVue [data-cl-tn-voir]").click()`);
  await attendre(P, `typeof TN !== "undefined" && TN.m && TN.m.phase`, 15, "arene de l'enseignant");
  await dodo(2500); await net(P);
  await photo(P, "prof-suivre-avant");
  await photo(P, "prof-suivre-avant", true);

  /* ----- Le tournoi ----- */
  dit("attente du debut (3 minutes apres le lancement)…");
  await attendre(P, `TN.m && TN.m.phase === "jeu"`, 200, "debut");
  dit("debut", Math.round((Date.now() - lance) / 1000) + " s apres le lancement");
  const FORTS = ["Lune88", "Cavalier_noir", "Tigre_vert"];
  const BLANCS = "e2e4 e7e5 d1h5 b8c6 f1c4 g8f6 h5f7".split(" "), NOIRS = "f2f3 e7e5 g2g4 d8h4".split(" ");
  const etat = c => c.js(`(typeof directE !== "undefined" && directE && directId && directE.ar) ? JSON.stringify({ id: directId, moi: directE.moi, b: directE.b, nr: directE.nr, n: (directE.coups || []).length, phase: directE.phase }) : ""`);
  /* Un tour : chaque partie va au mat ; rend quand plus personne ne joue. photoA : prise chez l'eleve des captures, en pleine partie. */
  async function tour(nom, photoPartie) {
    let pris = !photoPartie, calme = 0;
    for (let i = 0; i < 240 && calme < 6; i++) {
      let actifs = 0;
      for (const c of E) {
        const s = await etat(c); if (!s) continue;
        const e = JSON.parse(s);
        if (e.phase !== "debut" && e.phase !== "jeu") continue;
        actifs++;
        const suite = FORTS.indexOf(e.b) >= 0 && (FORTS.indexOf(e.nr) < 0 || FORTS.indexOf(e.b) < FORTS.indexOf(e.nr)) ? BLANCS : FORTS.indexOf(e.nr) >= 0 ? NOIRS : BLANCS;
        const aMoi = (e.n % 2 === 0) === (e.moi === "b");
        if (aMoi && e.n < suite.length) await c.js(`directF && directF.coup(${JSON.stringify(suite[e.n])})`);
        if (!pris && c === H && e.n >= 3) { await net(H); await H.js("window.scrollTo(0, 0)"); await dodo(600); await photo(H, "eleve-partie-bandeau"); pris = true; }
      }
      calme = actifs ? 0 : calme + 1;
      await dodo(350);
    }
    dit("tour", nom, "fini");
  }
  await attendre(H, `typeof directE !== "undefined" && directE && directE.ar`, 30, "premiere partie");
  await tour("1", true);
  await dodo(4500);
  await net(H); await H.js("window.scrollTo(0, 0)");
  await photo(H, "eleve-arene-entre-deux-parties");
  await net(P); await P.js("window.scrollTo(0, 0)");
  await photo(P, "prof-suivre-pendant");
  await photo(P, "prof-suivre-pendant", true);
  /* Second tour : on attend que des parties repartent. */
  for (let i = 0; i < 80; i++) { let x = 0; for (const c of E) { const s = await etat(c); if (s && /"phase":"(debut|jeu)"/.test(s)) x++; } if (x >= 2) break; await dodo(500); }
  await tour("2", false);
  await dodo(4500);
  await P.js(`document.querySelector('#pane-tournoi [data-tn="grand"]').click()`); await dodo(800);
  await photo(P, "prof-montrer-en-grand", true);
  await P.js(`document.querySelector("#cpjGrand [data-cl-grand-fermer]").click()`); await dodo(300);
  /* Terminer : deux appuis. Une partie repartie entre-temps va a son terme. */
  await P.js(`document.querySelector('#pane-tournoi .btnrow [data-tn="finir"]').click()`); await dodo(500);
  await photo(P, "prof-terminer-confirmation");
  await P.js(`document.querySelector('#pane-tournoi .btnrow [data-tn="finir"]').click()`);
  for (let i = 0; i < 6 && !(await P.js(`!!(TN.m && TN.m.arrete)`)); i++) { await tour("fin", false); await dodo(1500); }
  await attendre(P, `TN.m && TN.m.arrete`, 60, "classement arrete");
  await dodo(2500); await net(P); await P.js("window.scrollTo(0, 0)");
  await photo(P, "prof-fin-podium");
  await photo(P, "prof-fin-podium", true);
  await attendre(H, `document.querySelector("#duelContenu .tn-podium")`, 30, "fenetre de fin de l'eleve");
  await dodo(1200);
  await photo(H, "eleve-fin");
  await photo(H, "eleve-fin", true);
  await H.js(`(async () => { document.querySelector('[data-tn-fin="fermer"]').click(); await new Promise(r => setTimeout(r, 2200)); return 1; })()`);
  await photo(H, "eleve-badge-apres-la-fin");
  await net(H);
  await H.js(`(async () => { setMode("jouer"); clOublier(); menuOuvrir(); menuVue("maClasse"); return 1; })()`);
  await attendre(H, `document.querySelector('#menuClassesVue [data-cl="tnClassement"]')`, 15, "tournois passes");
  await H.js(vers('[data-cl="tnClassement"]')); await dodo(300);
  await photo(H, "eleve-ma-classe-tournois-passes");
  await H.js(`document.querySelector('#menuClassesVue [data-cl="tnClassement"]').click()`);
  await attendre(H, `document.querySelector("#menuClassesVue .tn-liste li")`, 10, "classement");
  await dodo(400);
  await photo(H, "eleve-classement-du-tournoi");
  await P.js(`document.querySelector('#pane-tournoi [data-tn="classe"]').click()`);
  await attendre(P, `document.querySelector('#menuClassesVue [data-cl="tnClassement"]')`, 15, "tableau apres");
  await P.js(vers('[data-cl="tnNouveau"]')); await dodo(300);
  await photo(P, "prof-tableau-apres");

  for (const c of [P].concat(E)) await c.fermer();
  dit("termine :", n, "captures dans", sortie);
})().catch(e => { console.error("ECHEC", e); process.exit(1); });
