#!/usr/bin/env node
/* Captures de la maquette « Défendre et sauver », a 360 et 1280 px (2026-12-03).
   Le site construit doit etre servi (node serveur_local.js 8093, depuis src).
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
const maquette = "window.__NOS=" + JSON.stringify(D) + ";" + fs.readFileSync(path.join(__dirname, "maquette.js"), "utf8");
const MK1 = D.chapitres[1].etapes[1].exos[1];
const CAS = [
  ["1-chemin", "chemin"], ["2-premier-coup", "lecon", "pendule", 0, 0], ["3-premier-coup-reussi", "lecon", "pendule", 0, 0, "e2e4"],
  ["4-roi-seul", "lecon", "pendule", 2, 0], ["5-roi-seul-reussi", "lecon", "pendule", 2, 0, "h8b2"], ["6-boss-39", "boss", "pendule", 3, 0],
  ["7-makruk-lecon", "makruk", MK1.fen, MK1.consigne, ""], ["8-makruk-reussi", "makruk", "k7/8/8/8/8/3Sn3/8/K7 w", MK1.apres, "e4d3"],
  ["9-makruk-boss", "makruk", "rnsmksnr/8/pppppppp/8/8/PPPPPPPP/8/RNSKMSNR w", D.chapitres[1].boss.intro, ""],
  ["10-opera", "lecon", "histoire", 1, 2], ["11-opera-mat", "lecon", "histoire", 1, 2, "b3b8 d1d8"],
  ["12-lasker-faux", "lecon", "histoire", 4, 1, "f6g4"], ["13-lasker-mat", "lecon", "histoire", 4, 2, "e1d2"], ["14-boss-41", "boss", "histoire", 5, 0]
];
/* seul=9 : seulement les cas dont le nom contient ce texte. */
const SEUL = (process.argv.find(a => a.startsWith("seul=")) || "").slice(5);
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
      await b.js("NOS(" + [nom, ch, e, x, coup].map(v => JSON.stringify(v === undefined ? null : v)).join(",") + ").then(()=>new Promise(r=>setTimeout(r,500)))");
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
