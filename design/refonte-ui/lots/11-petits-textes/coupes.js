/* Lot 11 « petits textes » (2026-12-07) : recadre, pour chaque famille de petits
   textes, la meme zone dans le site tel qu'il est (captures/lot11-f-avant) et dans
   la maquette a 11 points (captures/lot11-f-essai, essai-11.css). La zone est
   l'union des petits textes releves (champ petits du releve), avec une marge.
     node design/refonte-ui/lots/11-petits-textes/coupes.js */
const fs = require("fs"), path = require("path"), sharp = require("sharp");
const CAP = path.join(__dirname, "..", "..", "captures"), SORTIE = path.join(CAP, "lot11-coupes");
fs.mkdirSync(SORTIE, { recursive: true });
/* [nom, fichier de scene, filtre sur le petit texte, marge] */
const FAMILLES = [
  ["bandeau-fr", "familles/f1-accueil_fr_360", p => p.el.startsWith("#homeStrip"), 14],
  ["bandeau-de", "familles/f1-accueil_de_360", p => p.el.startsWith("#homeStrip"), 14],
  ["bandeau-de-1280", "familles/f1-accueil_de_1280", p => p.el.startsWith("#homeStrip"), 14],
  ["exercices-fr", "familles/f2-exercices_fr_360", p => p.el.startsWith("#solvePuzzlesSidebar"), 14],
  ["exercices-de", "familles/f2-exercices_de_360", p => p.el.startsWith("#solvePuzzlesSidebar"), 14],
  ["du-jour-de", "familles/f3-du-jour_de_360", p => p.el.startsWith("#solveDailySidebar"), 14],
  ["finales-fr", "familles/f4-finales_fr_360", p => p.el.startsWith("#solveEndgamesScreen"), 14],
  ["finales-de-1280", "familles/f4-finales_de_1280", p => p.el.startsWith("#solveEndgamesScreen"), 14],
  ["calendrier-de", "familles/f5-calendrier_de_360", p => /cal-dow/.test(p.cl), 14],
  ["feuille-de", "familles/f6-feuille_de_360", p => p.el.startsWith("#scoresheetPanel") || /navnum/.test(p.cl), 12],
  ["eval-fr", "familles/f7-analyse_fr_360", p => /evalnum|evalv/.test(p.el + p.cl + p.p1), 40],
  ["medailles-de-1280", "familles/f8-medailles_de_1280", p => /bx-nom/.test(p.cl), 150],
  ["medailles-fr-1280", "familles/f8-medailles_fr_1280", p => /bx-nom/.test(p.cl), 150],
  ["coordonnees-fr", "familles/f10-coordonnees_fr_360", p => /chud/.test(p.cl + p.p1 + p.p2), 14],
  ["coordonnees-de", "familles/f10-coordonnees_de_360", p => /chud/.test(p.cl + p.p1 + p.p2), 14]
];
(async () => {
  const bilan = {};
  for (const [nom, scene, filtre, marge] of FAMILLES) {
    const ja = path.join(CAP, "lot11-f-avant", scene + ".json");
    if (!fs.existsSync(ja)) { console.log("absent", scene); continue; }
    const A = JSON.parse(fs.readFileSync(ja, "utf8"));
    const p = (A.petits || []).filter(x => !x.sr && filtre(x));
    if (!p.length) { console.log("aucun petit texte", nom); continue; }
    /* Les noms de medailles : une seule rangee, celle du premier nom raccourci, avec la medaille au-dessus. */
    const q = /medailles/.test(nom) ? p.filter(x => Math.abs(x.r[1] - p[0].r[1]) < 6) : p;
    const haut = /medailles/.test(nom) ? 120 : 30;
    /* La meme zone de chaque cote : dans la maquette, les memes textes, retrouves par leur element et leur texte. */
    const zone = (R, cote) => {
      let r = q.map(x => x.r);
      if (cote === "essai") { const E = R.elements.filter(e => e.sorte === "texte"); const t = q.map(x => E.find(e => e.el === x.el && e.txt === x.txt.slice(0, 30))); if (t.every(Boolean)) r = t.map(e => e.r); else console.log("  essai : textes non retrouves pour", nom, "- zone d avant"); }
      let x0 = Math.min(...r.map(v => v[0])), y0 = Math.min(...r.map(v => v[1])), x1 = Math.max(...r.map(v => v[0] + v[2])), y1 = Math.max(...r.map(v => v[1] + v[3]));
      const mv = Math.min(marge, 14);
      return [Math.max(0, x0 - marge), Math.max(0, y0 - mv - haut), Math.min(R.largeur, x1 + marge), y1 + mv + 30];
    };
    const out = {}, zones = {};
    for (const cote of ["avant", "essai"]) {
      const R = cote === "avant" ? A : JSON.parse(fs.readFileSync(path.join(CAP, "lot11-f-essai", scene + ".json"), "utf8"));
      const [x0, y0, x1, y1] = zones[cote] = zone(R, cote);
      const png = path.join(CAP, "lot11-f-" + cote, scene + ".png"), m = await sharp(png).metadata();
      const ech = m.width / R.largeur, hautPng = m.height / ech;
      /* Capture de la page entiere ou de l ecran seulement (alors decalee du defilement). */
      const dy = hautPng >= R.hauteur - 2 ? 0 : (R.defilement || 0);
      const top = Math.max(0, Math.round((y0 - dy) * ech)), h = Math.min(m.height - top, Math.round((y1 - y0) * ech));
      const f = path.join(SORTIE, nom + "-" + cote + ".png");
      const left = Math.max(0, Math.round(x0 * ech)), width = Math.min(m.width - left, Math.round((x1 - x0) * ech));
      if (h <= 0 || width <= 0) { console.log("  hors capture :", nom, cote); continue; }
      await sharp(png).extract({ left, top, width, height: h }).toFile(f);
      out[cote] = f;
    }
    bilan[nom] = { scene, tailles: [...new Set(p.map(x => x.taille))], exemples: [...new Set(p.map(x => x.txt))].slice(0, 6), zones };
    console.log(nom, bilan[nom].tailles.join(" "), "|", bilan[nom].exemples.join(" / ").slice(0, 80));
  }
  fs.writeFileSync(path.join(SORTIE, "bilan.json"), JSON.stringify(bilan, null, 1));
})();
