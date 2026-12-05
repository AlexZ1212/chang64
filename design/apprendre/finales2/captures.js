#!/usr/bin/env node
/* Captures de la maquette « Finales avancées », a 360 et 1280 px (2026-12-05).
   Le site construit doit etre servi (node serveur_local.js 8066, depuis src).
   Usage : node captures.js [http://localhost:8066] [tout] [seul=texte]
   « tout » : en plus, chaque exercice pose puis reussi, a 360 px.
   textes.js est mis ici a la forme des chapitres publies (src/chemin/LISEZ-MOI.md),
   sans champ nouveau : « seul » = controle meilleur, « mieux » et « fous » = aussi
   et fautes (comme au chapitre 17), « mat », « mat2 », « table » tels quels. */
const path = require("path"), fs = require("fs");
const SRC = path.join(__dirname, "..", "..", "..", "src");
const { ouvrir } = require(path.join(SRC, "tests", "outils", "chrome_sans_fenetre.js"));
const D = require("./textes.js"), F = require("./fous.js");
const R = Object.assign({}, ...["32", "33", "34"].map(n => require("./releve-" + n + ".json")));
const BASE = (process.argv[2] || "http://localhost:8066").replace(/\/$/, ""), TOUT = process.argv.includes("tout");
const SORTIE = path.join(__dirname, "captures");
fs.mkdirSync(SORTIE, { recursive: true });
const val = x => x.mate != null ? (x.mate > 0 ? 10000 - x.mate : -10000 - x.mate) : x.cp;
for (const c of D.chapitres) for (const e of c.etapes) for (const ex of e.exos) {
  const n = ex.note, ref = ex.ref; delete ex.note; delete ex.ref;
  if (n === "seul") ex.controle = "meilleur";
  if (n === "table") ex.table = true;
  if (n === "mat") ex.mat = true;
  if (n === "mieux") {
    const r = R[ref] && R[ref].fen === ex.fen ? R[ref] : { coups: [{ cp: 999 }] };
    const top = val(r.coups[0]), ok = ex.sol.concat(ex.aussi);
    ex.fautes = r.coups.filter(x => !ok.includes(x.u) && val(x) < (top >= 120 ? Math.min(100, top - 100) : -150)).map(x => x.u);
  }
  if (n === "fous") {
    const j = F.juge(ex.fen), faux = {};
    ex.fautes = j.filter(x => x.perdu || x.pat).map(x => { faux[x.u] = x.pat ? ex.faux.pat : ex.faux.perd; return x.u; });
    ex.faux = faux;
  }
}
const plan = require(path.join(SRC, "chemin", "plan.json")).chapitres, c = {};
for (const id of plan) if (id !== "debut") { const n = require(path.join(SRC, "chemin", id + ".json")).etapes.length; c[id] = { e: n, x: 0, f: Array.from({ length: n + 1 }, (_, k) => k) }; }
const prog = { "chang64:prefs": { anim: false, son: false }, "chang64:debut": { e: 0, x: 0, f: [0, 1, 2, 3, 4, 5] }, "chang64:chemin": { v: 2, c, o: [], p: { x: 1 } } };
const maquette = "window.__FIN=" + JSON.stringify(D) + ";" + fs.readFileSync(path.join(__dirname, "maquette.js"), "utf8");
const CAS = [
  ["1-chemin", "chemin"], ["2-lecon", "lecon", "tours", 1, 0], ["3-reussi", "lecon", "tours", 1, 0, "h1d1"], ["4-bon-coup-aussi", "lecon", "tours", 1, 0, "c4b5"],
  ["5-faute", "lecon", "tours", 1, 0, "c5c6"], ["6-il-y-a-mieux", "lecon", "matsrares", 0, 0, "c2c3"], ["7-mur-reussi", "lecon", "matsrares", 0, 0, "d1g4"],
  ["8-percee", "lecon", "pionpasse", 0, 0, "g5g6 f5f6 h5h6"], ["9-pat", "lecon", "damepion", 3, 0, "d2c2"], ["10-sous-promotion", "lecon", "matsrares", 3, 0, "f7f8r"],
  ["11-opposition", "lecon", "pionpasse", 4, 0],
  ["12-boss-32", "boss", "tours", 5, 0], ["13-boss-33", "boss", "pionpasse", 5, 0], ["14-boss-34", "boss", "damepion", 5, 0], ["15-boss-35", "boss", "matsrares", 5, 0]
];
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
      await b.js("FIN(" + [nom, ch, e, x, coup].map(v => JSON.stringify(v === undefined ? null : v)).join(",") + ").then(()=>new Promise(r=>setTimeout(r,500)))");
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
