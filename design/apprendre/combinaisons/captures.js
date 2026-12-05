#!/usr/bin/env node
/* Captures de la maquette « Combinaisons », a 360 et 1280 px (2026-12-05).
   Le site construit doit etre servi (node serveur_local.js 8066, depuis src).
   Usage : node captures.js [http://localhost:8066] [tout]
   « tout » : en plus, chaque exercice pose puis reussi, a 360 px. */
const path = require("path"), fs = require("fs");
const SRC = path.join(__dirname, "..", "..", "..", "src");
const { ouvrir } = require(path.join(SRC, "tests", "outils", "chrome_sans_fenetre.js"));
const { Game } = require(path.join(SRC, "engine.js"));
const D = require("./textes.js");
const BASE = (process.argv[2] || "http://localhost:8066").replace(/\/$/, ""), TOUT = process.argv.includes("tout");
const SORTIE = path.join(__dirname, "captures");
fs.mkdirSync(SORTIE, { recursive: true });
const plan = require(path.join(SRC, "chemin", "plan.json")).chapitres, c = {};
for (const id of plan) if (id !== "debut") { const n = require(path.join(SRC, "chemin", id + ".json")).etapes.length; c[id] = { e: n, x: 0, f: Array.from({ length: n + 1 }, (_, k) => k) }; }
const prog = { "chang64:prefs": { anim: false, son: false }, "chang64:debut": { e: 0, x: 0, f: [0, 1, 2, 3, 4, 5] }, "chang64:chemin": { v: 2, c, o: [], p: { x: 1 } } };
const maquette = "window.__DEF=" + JSON.stringify(D) + ";" + fs.readFileSync(path.join(__dirname, "maquette.js"), "utf8");
const CAS = [
  ["1-chemin", "chemin"], ["2-lecon", "lecon", "attirer", 0, 0], ["3-reussi", "lecon", "attirer", 0, 0, "f1f8 g5e6 e6d4"], ["4-faute", "lecon", "attirer", 0, 0, "g5e6"],
  ["5-couper", "lecon", "attirer", 3, 0], ["6-couper-reussi", "lecon", "attirer", 3, 0, "d1d8"], ["7-cavalier-reussi", "lecon", "tourner", 0, 0, "e7e8n e8d6"],
  ["8-moulin-qui-mange", "lecon", "tourner", 3, 1], ["9-moulin-qui-mange-reussi", "lecon", "tourner", 3, 1, "g3g7 g7f7 f7g7 g7d7"], ["10-moulin", "lecon", "tourner", 2, 0, "c7g7 g7g5"],
  ["11-mat-en-cinq", "lecon", "bout", 4, 1], ["12-mat-en-cinq-reussi", "lecon", "bout", 4, 1, "d4d8 g1g7 g7e7 e7d7 d8a8"],
  ["13-boss-36", "boss", "attirer", 5, 0], ["14-boss-37", "boss", "tourner", 5, 0], ["15-boss-38", "boss", "bout", 5, 0]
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
