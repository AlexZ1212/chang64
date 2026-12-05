#!/usr/bin/env node
/* Captures de la maquette « Défendre et sauver », a 360 et 1280 px (2026-12-03).
   Le site construit doit etre servi (node serveur_local.js 8066, depuis src).
   Usage : node captures.js [http://localhost:8066] [tout]
   « tout » : en plus, chaque exercice pose puis reussi, a 360 px. */
const path = require("path"), fs = require("fs");
const SRC = path.join(__dirname, "..", "..", "..", "src");
const { ouvrir } = require(path.join(SRC, "tests", "outils", "chrome_sans_fenetre.js"));
const { Game } = require(path.join(SRC, "engine.js"));
const D = require("./textes.js"), R = require("./releve.json"), O = require("../ouvertures/textes.js"), RO = require("../ouvertures/releve.json");
const BASE = (process.argv[2] || "http://localhost:8066").replace(/\/$/, ""), TOUT = process.argv.includes("tout");
const SORTIE = path.join(__dirname, "captures");
fs.mkdirSync(SORTIE, { recursive: true });
const p = x => x.replace(/[+#!?]/g, "");
const fenDe = l => { const g = new Game(); for (const s of l.split(" ").filter(Boolean)) g.makeMove(g.moves().find(x => p(g.san(x)) === p(s))); return g.fen(); };
for (const c of O.chapitres) { for (const e of c.etapes) for (const ex of e.exos) ex.fen = fenDe(ex.ligne); c.boss.fen = fenDe(c.boss.ligne); }
/* Les vraies fautes viennent du releve de Stockfish. */
for (const c of D.chapitres) for (const e of c.etapes) for (const ex of e.exos) if (ex.aussi) ex.fautes = R[ex.ref].coups.filter(x => x.cp <= R[ex.ref].coups[0].cp - 150).map(x => x.u);
D.avant = { section: O.section, chapitres: O.chapitres };
const plan = require(path.join(SRC, "chemin", "plan.json")).chapitres, c = {};
for (const id of plan) if (id !== "debut") { const n = require(path.join(SRC, "chemin", id + ".json")).etapes.length; c[id] = { e: n, x: 0, f: Array.from({ length: n + 1 }, (_, k) => k) }; }
for (const x of O.chapitres) c[x.id] = { e: 5, x: 0, f: [0, 1, 2, 3, 4, 5] };
const prog = { "chang64:prefs": { anim: false, son: false }, "chang64:debut": { e: 0, x: 0, f: [0, 1, 2, 3, 4, 5] }, "chang64:chemin": { v: 2, c, o: [], p: { x: 1 } } };
const maquette = "window.__DEF=" + JSON.stringify(D) + ";" + fs.readFileSync(path.join(__dirname, "maquette.js"), "utf8");
const CAS = [
  ["1-chemin", "chemin"], ["2-lecon", "lecon", "parer", 0, 0], ["3-reussi", "lecon", "parer", 0, 0, "f2f3"], ["4-il-y-a-mieux", "lecon", "parer", 0, 0, "e3e4"],
  ["5-faute", "lecon", "parer", 0, 0, "d4f3"], ["6-pat", "lecon", "sauver", 0, 1], ["7-pat-reussi", "lecon", "sauver", 0, 1, "d5g8"],
  ["8-echecs-sans-fin", "lecon", "sauver", 1, 0, "e5e8 e8h5 h5e8"], ["9-intermediaire", "lecon", "intermediaire", 0, 0], ["10-intermediaire-reussi", "lecon", "intermediaire", 0, 0, "d5e7 e7c8"],
  ["11-boss-22", "boss", "parer", 5, 0], ["12-boss-23", "boss", "sauver", 5, 0], ["13-boss-24", "boss", "intermediaire", 5, 0]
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
