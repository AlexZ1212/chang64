#!/usr/bin/env node
/* Captures de la maquette « Strategie » a 360 x 740 (2026-12-02).
   Usage, depuis src :  node serveur_local.js 8091   (dans une autre fenetre)
                        node ../design/apprendre/strategie/captures.js [http://localhost:8091]
   Pose une progression ou les chapitres 1 a 13 sont finis et leurs boss
   battus, colle maquette.js, puis capture chaque cas dans captures/. */
const path = require("path"), fs = require("fs");
const SRC = path.join(__dirname, "..", "..", "..", "src");
const { ouvrir } = require(path.join(SRC, "tests", "outils", "chrome_sans_fenetre.js"));
const BASE = (process.argv[2] || "http://localhost:8091").replace(/\/$/, "");
const DOSSIER = path.join(__dirname, "captures");
fs.mkdirSync(DOSSIER, { recursive: true });
const plan = require(path.join(SRC, "chemin", "plan.json")).chapitres;
const c = {};
for (const id of plan) {
  if (id === "debut") continue;
  const n = require(path.join(SRC, "chemin", id + ".json")).etapes.length;
  c[id] = { e: n, x: 0, f: Array.from({ length: n + 1 }, (_, k) => k) };
}
const progression = {
  "chang64:prefs": { anim: false, son: false },
  "chang64:debut": { e: 0, x: 0, f: [0, 1, 2, 3, 4, 5] },
  "chang64:chemin": { v: 2, c, o: [], p: { x: 1 } }
};
const maquette = fs.readFileSync(path.join(__dirname, "maquette.js"), "utf8");
(async () => {
  const b = await ouvrir({ largeur: 360, hauteur: 740 });
  const url = BASE + "/fr/";
  const cas = [["chemin", "1-chemin"], ["lecon", "2-lecon"], ["reussi", "3-lecon-idee"], ["aussi", "4-lecon-aussi-bon"], ["mieux", "5-lecon-mieux"], ["boss", "6-boss"]];
  for (const [nom, fichier] of cas) {
    await b.aller(url);
    await b.js("localStorage.clear();" + Object.keys(progression).map(k => "localStorage.setItem(" + JSON.stringify(k) + "," + JSON.stringify(JSON.stringify(progression[k])) + ");").join("") + "1");
    await b.aller(url);
    await b.js("new Promise(r=>setTimeout(r,800))");
    await b.js(maquette + ";1");
    await b.js("TQ(" + JSON.stringify(nom) + ").then(()=>new Promise(r=>setTimeout(r,500)))");
    const large = await b.js("document.documentElement.scrollWidth");
    if (large > 360) console.log(nom + " : la page deborde (" + large + " px)");
    await b.capture(path.join(DOSSIER, fichier + ".png"));
    console.log(nom + " : capture faite");
  }
  await b.fermer();
})().catch(e => { console.error(e); process.exit(1); });
