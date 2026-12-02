/* Ecrit src/chemin/{mattour,roipions,contrepion}.json depuis textes.js (francais
   a relire par Alexandre) et anglais.js, et ajoute la section 4 a plan.json.
   Les traductions deja dans ces fichiers sont gardees tant que le francais n'a
   pas change. Usage : node design/apprendre/finales/fabrique.js */
const fs = require("fs"), path = require("path");
const CH = path.join(__dirname, "..", "..", "..", "src", "chemin");
const D = require("./textes.js"), EN = require("./anglais.js"), t = require("../../../src/tests/outils/finales_tables.js");
const garde = {};
const lire = o => { if (!o || typeof o !== "object") return; if (typeof o.fr === "string") { garde[o.fr] = o; return; } for (const k in o) lire(o[k]); };
for (const c of D.chapitres) { const f = path.join(CH, c.id + ".json"); if (fs.existsSync(f)) lire(JSON.parse(fs.readFileSync(f, "utf8"))); }
const P = JSON.parse(fs.readFileSync(path.join(CH, "plan.json"), "utf8"));
lire(P.sections.find(s => s.id === D.section.id));
/* Les 8 autres langues : langues/<code>.txt, une ligne par texte, dans l'ordre
   d'anglais.js. Memes cases citees que le francais, sinon on s'arrete. */
const CLES = Object.keys(EN), AUTRES = {}, cases = x => (x.match(/(?<![A-Za-z])[a-h][1-8](?!\d)/g) || []).sort().join();
for (const l of ["es", "pt", "de", "ru", "it", "tr", "pl", "id"]) {
  const L = fs.readFileSync(path.join(__dirname, "langues", l + ".txt"), "utf8").replace(/\r/g, "").trim().split("\n");
  if (L.length !== CLES.length) throw new Error(l + " : " + L.length + " textes au lieu de " + CLES.length);
  CLES.forEach((k, i) => { if (cases(k) !== cases(L[i])) throw new Error(l + " " + (i + 1) + " : cases [" + cases(L[i]) + "] au lieu de [" + cases(k) + "] : " + L[i]); (AUTRES[k] = AUTRES[k] || {})[l] = L[i].trim(); });
}
const vus = new Set();
const T = fr => {
  if (!EN[fr]) throw new Error("pas d'anglais : " + fr);
  vus.add(fr);
  const o = Object.assign({}, garde[fr], AUTRES[fr], { en: EN[fr], fr }), r = {};
  for (const l of ["en", "fr", "es", "pt", "de", "ru", "it", "tr", "pl", "id"]) if (o[l]) r[l] = o[l];
  return r;
};
for (const c of D.chapitres) {
  const o = { id: c.id };
  if (c.finale) o.finale = c.finale;
  o.titre = T(c.titre); o.desc = T(c.desc);
  o.etapes = c.etapes.map(e => ({ titre: T(e.titre), intro: T(e.intro), exos: e.exos.map(x => {
    const r = { fen: x.fen, sol: x.sol }, b = {};
    x.fen.split(" ")[0].split("/").forEach((l, i) => { let k = 0; for (const z of l) { if (/\d/.test(z)) k += +z; else { b[z] = "abcdefgh"[k] + (8 - i); k++; } } });
    const pieces = Object.keys(b).sort().join("");
    if (x.aussi) { r.aussi = x.aussi; r.fautes = t.coupsKRK(t.num(b.K), t.num(b.R), t.num(b.k)).filter(y => y.n < 0).map(y => y.uci).sort(); }
    if (x.controle) r.controle = x.controle;
    if (["KRk", "KPk", "Kkp", "KRkp"].includes(pieces)) r.table = true;
    r.consigne = T(x.consigne);
    if (x.reponse) r.reponse = x.reponse;
    if (x.ensuite) r.ensuite = T(x.ensuite);
    if (x.faux) r.faux = Object.fromEntries(Object.entries(x.faux).map(([u, v]) => [u, T(v)]));
    if (x.idee) r.idee = T(x.idee);
    if (x.mieux) r.mieux = T(x.mieux);
    r.apres = T(x.apres);
    if (x.suite) { r.suite = x.suite; if (x.suiteMat) r.suiteMat = true; if (x.suiteCalme) { r.suiteCalme = true; r.controleSuite = true; } }
    return r;
  }) }));
  o.boss = { fen: c.boss.fen, niveau: c.boss.niveau, finale: true, titre: T(c.boss.titre), intro: T(c.boss.intro), gagne: T(c.boss.gagne) };
  fs.writeFileSync(path.join(CH, c.id + ".json"), JSON.stringify(o, null, 2) + "\n");
  if (!P.chapitres.includes(c.id)) P.chapitres.push(c.id);
}
const s = { id: D.section.id, de: D.section.de, titre: T(D.section.titre), desc: T(D.section.desc) }, k = P.sections.findIndex(x => x.id === s.id);
if (k < 0) P.sections.push(s); else P.sections[k] = s;
P.aVenir = { en: "Coming next: openings.", fr: "À venir : les ouvertures.", es: "Próximamente: las aperturas.", pt: "Em breve: as aberturas.", de: "Demnächst: Eröffnungen.", ru: "Скоро: дебюты.", it: "In arrivo: le aperture.", tr: "Yakında: açılışlar.", pl: "Wkrótce: debiuty.", id: "Segera hadir: pembukaan." };
fs.writeFileSync(path.join(CH, "plan.json"), JSON.stringify(P, null, 2) + "\n");
console.log(vus.size + " textes ; anglais en trop : " + (Object.keys(EN).filter(f => !vus.has(f)).join(" | ") || "aucun"));
