/* Refonte UI, lot 3 « medailles » (2026-12-06) : applique la regle « en
   diagonale, avec un vrai vide » (design/badges/diagonale.js) a toutes les
   medailles qui portent un petit dessin.

     node recomposer.js            mesure avant et apres, ecrit mesures.json (rien d'autre)
     node recomposer.js --ecrire   ecrit aussi src/badges-medailles.json et design/badges/symboles.json

   Le dessin d'apres est garde dans apres.json (lu par planche.js). */
const fs = require("fs"), path = require("path");
const RACINE = path.join(__dirname, "..", "..", "..", "..");
const D = require(path.join(RACINE, "design", "badges", "diagonale.js"));
const FM = path.join(RACINE, "src", "badges-medailles.json"), FS = path.join(RACINE, "design", "badges", "symboles.json");
(async () => {
  const brutM = fs.readFileSync(FM, "utf8"), M = JSON.parse(brutM);
  const ids = Object.keys(M).filter(k => Array.isArray(M[k]) && /data-accent="1"/.test(M[k][1]));
  const mesures = {}, apres = {};
  let i = 0;
  for (const id of ids) {
    const av = await D.mesurer(M[id][1]);
    let r;
    try { r = await D.composer(M[id][1]); } catch (e) { console.log("ECHEC " + id + " : " + e.message); mesures[id] = { avant: av, erreur: e.message }; continue; }
    /* Stable : recomposer le resultat rend la meme chaine. */
    const r2 = await D.composer(r.s);
    mesures[id] = { metal: M[id][0], avant: av, apres: { vide: r.vide, rayon: r.rayon, sujet: r.sujet, accent: r.accent, cale: r.cale, tours: r.tours, nu: r.nu }, stable: r2.s === r.s };
    apres[id] = r.s;
    if (++i % 20 === 0) console.log(i + " / " + ids.length);
  }
  fs.writeFileSync(path.join(__dirname, "mesures.json"), JSON.stringify(mesures, null, 1));
  fs.writeFileSync(path.join(__dirname, "apres.json"), JSON.stringify(apres));
  const L = Object.values(mesures).filter(m => m.apres), a = x => Math.round(x * 100) / 100;
  const mini = (f) => Math.min(...L.map(f)), maxi = f => Math.max(...L.map(f));
  console.log(ids.length + " medailles a petit dessin, " + L.length + " recomposees, " + L.filter(m => !m.stable).length + " instables");
  console.log("vide   avant " + a(mini(m => m.avant.vide)) + " a " + a(maxi(m => m.avant.vide)) + " | apres " + a(mini(m => m.apres.vide)) + " a " + a(maxi(m => m.apres.vide)));
  console.log("rayon  avant " + a(mini(m => m.avant.rayon)) + " a " + a(maxi(m => m.avant.rayon)) + " | apres " + a(mini(m => m.apres.rayon)) + " a " + a(maxi(m => m.apres.rayon)) + " (anneau a " + a(D.RMAX) + ")");
  console.log("sujet  hauteur avant " + a(mini(m => m.avant.sujet.h)) + " a " + a(maxi(m => m.avant.sujet.h)) + " | apres " + a(mini(m => m.apres.sujet.h)) + " a " + a(maxi(m => m.apres.sujet.h)));
  console.log("accent plus grand cote avant " + a(mini(m => Math.max(m.avant.accent.w, m.avant.accent.h))) + " a " + a(maxi(m => Math.max(m.avant.accent.w, m.avant.accent.h))) + " | apres " + a(mini(m => Math.max(m.apres.accent.w, m.apres.accent.h))) + " a " + a(maxi(m => Math.max(m.apres.accent.w, m.apres.accent.h))));
  console.log("sujet rapetisse pour tenir le vide : " + L.filter(m => m.apres.tours > 0).length + " medailles (jusqu'a " + maxi(m => m.apres.tours) + " pas)");
  if (process.argv.includes("--ecrire")) {
    let m = brutM; const S = JSON.parse(fs.readFileSync(FS, "utf8")); let n = 0, ns = 0;
    for (const id of Object.keys(apres)) {
      const av = JSON.stringify(M[id][1]), ap = JSON.stringify(apres[id]);
      if (av === ap) continue;
      /* Un meme dessin peut servir a plusieurs medailles : toutes ses copies changent ensemble. */
      if (S[id] && S[id].s !== apres[id]) { S[id].s = apres[id]; ns++; }
      if (m.split(av).length < 2) { if (m.split(ap).length < 2) throw new Error(id + " : dessin introuvable tel quel"); continue; }
      m = m.split(av).join(ap); n++;
    }
    fs.writeFileSync(FM, m); fs.writeFileSync(FS, JSON.stringify(S));
    console.log("ecrit : " + n + " medailles dans src/badges-medailles.json, " + ns + " dans design/badges/symboles.json");
  }
})();
