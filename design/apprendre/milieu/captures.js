#!/usr/bin/env node
/* Captures de la maquette « Milieu de partie », a 360 et 1280 px (2026-12-05).
   Le site construit doit etre servi (node serveur_local.js 8066, depuis src).
   Usage : node captures.js [http://localhost:8066] [tout]
   « tout » : en plus, chaque exercice pose puis reussi, a 360 px. */
const path = require("path"), fs = require("fs");
const SRC = path.join(__dirname, "..", "..", "..", "src");
const { ouvrir } = require(path.join(SRC, "tests", "outils", "chrome_sans_fenetre.js"));
const { Game } = require(path.join(SRC, "engine.js"));
const D = require("./textes.js"), R = require("./releve.json");
const BASE = (process.argv[2] || "http://localhost:8066").replace(/\/$/, ""), TOUT = process.argv.includes("tout");
const SORTIE = path.join(__dirname, "captures");
fs.mkdirSync(SORTIE, { recursive: true });
/* Les vraies fautes viennent du releve de Stockfish. */
for (const c of D.chapitres) for (const e of c.etapes) for (const ex of e.exos) if (ex.aussi && R[ex.ref]) ex.fautes = R[ex.ref].coups.filter(x => x.cp <= R[ex.ref].coups[0].cp - 150).map(x => x.u);
/* Les chapitres 25 a 27 (Penser avant de jouer) sont prepares par une autre session : ici, de simples
   remplacants deja finis, pour que la numerotation soit la bonne (28 a 31). */
const fr = o => typeof o === "string" ? o : o.fr, PL = require(path.join(SRC, "chemin", "planifier.json"));
const remplacant = (id, titre) => ({ id, titre, desc: "Chapitre préparé à part.", etapes: PL.etapes.map(e => ({ titre: fr(e.titre), intro: fr(e.intro), exos: e.exos.map(x => Object.assign({}, x, { consigne: fr(x.consigne), apres: x.apres && fr(x.apres), faux: undefined, idee: x.idee && fr(x.idee), mieux: x.mieux && fr(x.mieux) })) })), boss: { fen: PL.boss.fen, niveau: 3, titre: "Le boss", intro: "Boss.", gagne: "Gagné." } });
const O = { section: { id: "penser", de: "revue", titre: "Penser avant de jouer", desc: "Passer en revue les échecs, les prises et les menaces, calculer juste, et gagner les parties gagnées." }, chapitres: [remplacant("revue", "Échecs, prises, menaces"), remplacant("calculer", "Calculer"), remplacant("conclure", "Gagner une partie gagnée")] };
D.avant = { section: O.section, chapitres: O.chapitres };
const plan = require(path.join(SRC, "chemin", "plan.json")).chapitres, c = {};
for (const id of plan) if (id !== "debut") { const n = require(path.join(SRC, "chemin", id + ".json")).etapes.length; c[id] = { e: n, x: 0, f: Array.from({ length: n + 1 }, (_, k) => k) }; }
for (const x of O.chapitres) c[x.id] = { e: 5, x: 0, f: [0, 1, 2, 3, 4, 5] };
const prog = { "chang64:prefs": { anim: false, son: false }, "chang64:debut": { e: 0, x: 0, f: [0, 1, 2, 3, 4, 5] }, "chang64:chemin": { v: 2, c, o: [], p: { x: 1 } } };
const maquette = "window.__DEF=" + JSON.stringify(Object.assign({}, D, { chapitres: D.chapitres.filter(c => c.boss) })) + ";" + fs.readFileSync(path.join(__dirname, "maquette.js"), "utf8");
const CAS = [
  ["1-chemin", "chemin"], ["2-lecon", "lecon", "attaque", 0, 0], ["3-reussi", "lecon", "attaque", 0, 0, "e3d4"], ["4-il-y-a-mieux", "lecon", "attaque", 0, 0, "c1b2"],
  ["5-faute", "lecon", "attaque", 0, 0, "d2d3"], ["6-tour", "lecon", "attaque", 1, 0], ["7-tour-reussi", "lecon", "attaque", 1, 0, "e1e4"],
  ["8-pions-reussi", "lecon", "attaque", 2, 0, "h4h5"], ["9-chasser-reussi", "lecon", "attaque", 3, 0, "e4e5"], ["10-case-reussi", "lecon", "attaque", 4, 1, "g4g6"],
  ["11-boss-28", "boss", "attaque", 5, 0],
  ["12-fou-29", "lecon", "bonnespieces", 1, 0], ["13-fou-29-reussi", "lecon", "bonnespieces", 1, 0, "c4c5"], ["14-isole-30-reussi", "lecon", "faiblesses", 0, 0, "a1d1"],
  ["15-doubles-30", "lecon", "faiblesses", 2, 0], ["16-zugzwang-31-reussi", "lecon", "prophylaxie", 3, 0, "c6b6"], ["17-entree-31-reussi", "lecon", "prophylaxie", 2, 0, "a1b3"]
];
/* seul=9 : seulement les cas dont le nom contient ce texte. */
const SEUL = (process.argv.find(a => a.startsWith("seul=")) || "").slice(5);
if (TOUT) for (const ch of D.chapitres) ch.etapes.forEach((e, i) => e.exos.forEach((ex, j) => { const n = ch.num + "." + (i + 1) + "." + (j + 1); CAS.push(["ex/" + n + "-a", "lecon", ch.id, i, j], ["ex/" + n + "-b", "lecon", ch.id, i, j, [ex.sol[0]].concat((ex.suite || []).filter((_, k) => k % 2)).join(" ")]); }));
(async () => {
  let ennuis = 0;
  for (const [l, h] of [[360, 820], [1280, 860]]) {
    const b = await ouvrir({ largeur: l, hauteur: h });
    for (const [f, nom, ch, e, x, coup] of CAS) {
      if (l === 1280 && f.startsWith("ex/") || SEUL && !f.includes(SEUL)) continue;
      await b.aller(BASE + "/fr/");
      await b.js("localStorage.clear();" + Object.keys(prog).map(k => "localStorage.setItem(" + JSON.stringify(k) + "," + JSON.stringify(JSON.stringify(prog[k])) + ");").join("") + "1");
      await b.aller(BASE + "/fr/"); await b.js("new Promise(r=>setTimeout(r,800))");
      await b.js(maquette + ";1");
      await b.js("DEF(" + [nom, ch, e, x, coup].map(v => JSON.stringify(v === undefined ? null : v)).join(",") + ").then(()=>new Promise(r=>setTimeout(r,500)))");
      const large = await b.js("document.documentElement.scrollWidth");
      if (large > l) { ennuis++; console.log(f + " deborde a " + l + " : " + large); }
      const bas = await b.js("(()=>{const q=[...document.querySelectorAll('#debutStatus,#btnDebutSuite,#btnLeconBoss')].filter(e=>e.offsetParent);return Math.max(0,...q.map(e=>e.getBoundingClientRect().bottom))})()");
      if (bas > h) console.log(f + " a " + l + " : bas " + Math.round(bas) + " sur " + h);
      const dest = path.join(SORTIE, f + "-" + l + ".png"); fs.mkdirSync(path.dirname(dest), { recursive: true });
      await b.capture(dest);
    }
    await b.fermer();
  }
  console.log(ennuis ? ennuis + " ennui(s)" : "aucun debordement");
  process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
