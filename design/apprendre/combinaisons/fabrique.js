/* Ecrit src/chemin/{attirer,tourner,bout}.json depuis textes.js (francais
   valide par Alexandre le 05/12) et langues/<code>.txt : une ligne par texte,
   dans l'ordre de textes.js, memes cases citees que le francais, sinon on
   s'arrete. Ajoute la section « Combinaisons » a plan.json.
   Un seul bon coup partout (QCM 2) : pas de champ aussi ni fautes.
   suiteAussi : les autres coups releves au milieu des suites (suite-aussi.json,
   Stockfish profondeur 16, QCM 3 et decision du 05/12 pour 37.4.2).
   Usage : node design/apprendre/combinaisons/fabrique.js */
const fs = require("fs"), path = require("path");
const { Game } = require("../../../src/engine.js");
const CH = path.join(__dirname, "..", "..", "..", "src", "chemin"), D = require("./textes.js"), AUSSI = require("./suite-aussi.json");
const LANGUES = ["en", "fr", "es", "pt", "de", "ru", "it", "tr", "pl", "id"];
const FR = [];
const vu = s => { if (s && !FR.includes(s)) FR.push(s); };
vu(D.section.titre); vu(D.section.desc);
for (const c of D.chapitres) {
  vu(c.titre); vu(c.desc);
  for (const e of c.etapes) { vu(e.titre); vu(e.intro); for (const x of e.exos) { for (const k of ["consigne", "apres"]) vu(x[k]); for (const u in x.faux || {}) vu(x.faux[u]); } }
  vu(c.boss.titre); vu(c.boss.intro); vu(c.boss.gagne);
}
const cases = x => (x.match(/(?<![A-Za-z])[a-h][1-8](?!\d)/g) || []).sort().join();
const TX = Object.fromEntries(FR.map(f => [f, { fr: f }]));
for (const l of LANGUES.filter(l => l !== "fr")) {
  const f = path.join(__dirname, "langues", l + ".txt");
  if (!fs.existsSync(f)) { console.log("pas encore de " + l); continue; }
  const L = fs.readFileSync(f, "utf8").replace(/\r/g, "").trim().split("\n");
  FR.forEach((k, i) => { if (L[i] === undefined || cases(k) !== cases(L[i])) throw new Error(l + " " + (i + 1) + " : [" + k + "] / [" + L[i] + "]"); TX[k][l] = L[i].trim(); });
  if (L.length !== FR.length) throw new Error(l + " : " + L.length + " textes au lieu de " + FR.length);
}
const T = f => { const r = {}; for (const l of LANGUES) if (TX[f][l]) r[l] = TX[f][l]; return r; };
const utilises = new Set();
for (const c of D.chapitres) {
  const o = { id: c.id, titre: T(c.titre), desc: T(c.desc) };
  o.etapes = c.etapes.map((e, ie) => ({ titre: T(e.titre), intro: T(e.intro), exos: e.exos.map((x, ix) => {
    const nom = c.num + "." + (ie + 1) + "." + (ix + 1);
    const r = { fen: x.fen, sol: x.sol };
    r.consigne = T(x.consigne);
    if (x.faux) r.faux = Object.fromEntries(Object.entries(x.faux).map(([u, v]) => [u, T(v)]));
    r.apres = T(x.apres);
    if (x.suite) {
      r.suite = x.suite; r.controleSuite = true;
      const g = new Game(x.fen); let m = null;
      for (const u of [x.sol[0]].concat(x.suite)) { m = g.moves().find(y => g.uci(y) === u); if (!m) throw new Error(nom + " : " + u + " illegal"); g.makeMove(m); }
      if (x.suiteMat) { if (!g.isCheckmate()) throw new Error(nom + " : la suite ne finit pas par un mat"); r.suiteMat = true; }
      else if (!m.captured) r.suiteCalme = true;
      if (AUSSI[nom]) { r.suiteAussi = AUSSI[nom]; utilises.add(nom); }
    } else if (AUSSI[nom]) throw new Error(nom + " : des coups releves sans suite");
    return r;
  }) }));
  o.boss = { fen: c.boss.fen, niveau: c.boss.niveau, titre: T(c.boss.titre), intro: T(c.boss.intro), gagne: T(c.boss.gagne) };
  fs.writeFileSync(path.join(CH, c.id + ".json"), JSON.stringify(o, null, 2) + "\n");
}
for (const k in AUSSI) if (!utilises.has(k)) throw new Error("suite-aussi.json : " + k + " ne correspond a aucun exercice");
const P = JSON.parse(fs.readFileSync(path.join(CH, "plan.json"), "utf8"));
for (const c of D.chapitres) if (!P.chapitres.includes(c.id)) P.chapitres.push(c.id);
const s = { id: D.section.id, de: D.section.de, titre: T(D.section.titre), desc: T(D.section.desc) }, k = P.sections.findIndex(x => x.id === s.id);
if (k < 0) P.sections.push(s); else P.sections[k] = s;
/* La section suivante (chapitres 39 a 41, une autre session) : « Autour de l'echiquier ». */
P.aVenir = { en: "Coming next: around the board.", fr: "À venir : autour de l'échiquier.", es: "Próximamente: alrededor del tablero.", pt: "Em breve: em volta do tabuleiro.", de: "Demnächst: rund ums Schachbrett.", ru: "Скоро: вокруг доски.", it: "In arrivo: intorno alla scacchiera.", tr: "Yakında: tahtanın çevresinde.", pl: "Wkrótce: wokół szachownicy.", id: "Segera hadir: di sekitar papan catur." };
fs.writeFileSync(path.join(CH, "plan.json"), JSON.stringify(P, null, 2) + "\n");
console.log(FR.length + " textes, " + utilises.size + " exercices avec d'autres coups releves");
