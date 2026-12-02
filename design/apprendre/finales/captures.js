#!/usr/bin/env node
/* Captures de la maquette « Finales », a 360 et 1280 px (2026-12-02).
   Le site construit doit etre servi (node serveur_local.js 8064, depuis src).
   Usage : node captures.js [http://localhost:8064] [tout]
   « tout » : en plus, chaque exercice pose puis reussi, a 360 px. */
const path = require("path"), fs = require("fs");
const SRC = path.join(__dirname, "..", "..", "..", "src");
const { ouvrir } = require(path.join(SRC, "tests", "outils", "chrome_sans_fenetre.js"));
const t = require("../../../src/tests/outils/finales_tables.js"), D = require("./textes.js");
const BASE = (process.argv[2] || "http://localhost:8064").replace(/\/$/, ""), TOUT = process.argv.includes("tout");
const SORTIE = path.join(__dirname, "captures");
fs.mkdirSync(SORTIE, { recursive: true });
/* Les vraies fautes du chapitre 17 : les coups qui perdent la tour ou font pat. */
for (const c of D.chapitres) for (const e of c.etapes) for (const ex of e.exos) if (ex.aussi) {
  const g = {}; ex.fen.split(" ")[0].split("/").forEach((l, i) => { let x = 0; for (const ch of l) { if (/\d/.test(ch)) x += +ch; else { g[ch] = (7 - i) * 8 + x; x++; } } });
  ex.fautes = t.coupsKRK(g.K, g.R, g.k).filter(x => x.n < 0).map(x => x.uci);
}
const plan = require(path.join(SRC, "chemin", "plan.json")).chapitres, c = {};
for (const id of plan) if (id !== "debut") { const n = require(path.join(SRC, "chemin", id + ".json")).etapes.length; c[id] = { e: n, x: 0, f: Array.from({ length: n + 1 }, (_, k) => k) }; }
const prog = { "chang64:prefs": { anim: false, son: false }, "chang64:debut": { e: 0, x: 0, f: [0, 1, 2, 3, 4, 5] }, "chang64:chemin": { v: 2, c, o: [], p: { x: 1 } } };
const maquette = "window.__FIN=" + JSON.stringify(D) + ";" + fs.readFileSync(path.join(__dirname, "maquette.js"), "utf8");
const CAS = [
  ["1-chemin", "chemin"], ["2-lecon", "lecon", "mattour", 0, 0], ["3-reussi", "lecon", "mattour", 0, 0, "c1g1"], ["4-il-y-a-mieux", "lecon", "mattour", 0, 0, "c1f1"],
  ["5-faute", "lecon", "mattour", 1, 0, "g2f2"], ["6-pions", "lecon", "roipions", 4, 0, "h7g6"], ["7-piece", "lecon", "contrepion", 2, 0], ["8-boss", "boss", "mattour", 5, 0], ["9-boss-nulle", "boss-nulle", "roipions", 5, 0]
];
/* ex=19.3.2 : seulement cet exercice (avec tout). */
const EX = (process.argv.find(a => a.startsWith("ex=")) || "").slice(3);
if (EX) CAS.length = 0;
if (TOUT) for (const ch of D.chapitres) { ch.etapes.forEach((e, i) => e.exos.forEach((ex, j) => { const n = ch.num + "." + (i + 1) + "." + (j + 1); if (EX && EX !== n) return; CAS.push(["ex/" + n + "-a", "lecon", ch.id, i, j], ["ex/" + n + "-b", "lecon", ch.id, i, j, ex.sol[0]]); })); if (!EX) CAS.push(["ex/" + ch.num + "-boss", "boss", ch.id, 5, 0]); }
(async () => {
  let ennuis = 0;
  for (const [l, h] of [[360, 820], [1280, 860]]) {
    const b = await ouvrir({ largeur: l, hauteur: h });
    for (const [f, nom, ch, e, x, coup] of CAS) {
      if (l === 1280 && f.startsWith("ex/")) continue;
      await b.aller(BASE + "/fr/");
      await b.js("localStorage.clear();" + Object.keys(prog).map(k => "localStorage.setItem(" + JSON.stringify(k) + "," + JSON.stringify(JSON.stringify(prog[k])) + ");").join("") + "1");
      await b.aller(BASE + "/fr/"); await b.js("new Promise(r=>setTimeout(r,800))");
      await b.js(maquette + ";1");
      await b.js("FIN(" + [nom, ch, e, x, coup].map(v => JSON.stringify(v === undefined ? null : v)).join(",") + ").then(()=>new Promise(r=>setTimeout(r,500)))");
      const large = await b.js("document.documentElement.scrollWidth");
      if (large > l) { ennuis++; console.log(f + " deborde a " + l + " : " + large); }
      const bas = await b.js("(()=>{const q=[...document.querySelectorAll('#debutStatus,#btnDebutSuite,#btnLeconBoss')].filter(e=>e.offsetParent);return Math.max(0,...q.map(e=>e.getBoundingClientRect().bottom))})()");
      if (bas > h) console.log(f + " a " + l + " : bas " + Math.round(bas) + " sur " + h);
      const p = path.join(SORTIE, f + "-" + l + ".png"); fs.mkdirSync(path.dirname(p), { recursive: true });
      await b.capture(p);
    }
    await b.fermer();
  }
  console.log(ennuis ? ennuis + " ennui(s)" : "aucun debordement");
  process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
