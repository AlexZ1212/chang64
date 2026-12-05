/* Ecrit src/chemin/{parer,sauver,intermediaire}.json depuis textes.js (francais
   a relire) et langues/<code>.txt : une ligne par texte, dans l'ordre de
   textes.js, memes cases citees que le francais, sinon on s'arrete.
   Ajoute la section 6 a plan.json.
   fautes : releve.json, Stockfish profondeur 20, regle de strategie/releve.js,
   plus les coups qui ont leur propre raison et perdent au moins 1,6 pion.
   Usage : node design/apprendre/defendre/fabrique.js */
const fs = require("fs"), path = require("path");
const { Game } = require("../../../src/engine.js");
const CH = path.join(__dirname, "..", "..", "..", "src", "chemin"), D = require("./textes.js"), R = require("./releve.json");
const FR = [];
const vu = s => { if (s && !FR.includes(s)) FR.push(s); };
vu(D.section.titre); vu(D.section.desc);
for (const c of D.chapitres) {
  vu(c.titre); vu(c.desc);
  for (const e of c.etapes) { vu(e.titre); vu(e.intro); for (const x of e.exos) { for (const k of ["consigne", "apres", "idee", "mieux"]) vu(x[k]); for (const u in x.faux || {}) vu(x.faux[u]); } }
  vu(c.boss.titre); vu(c.boss.intro); vu(c.boss.gagne);
}
const cases = x => (x.match(/(?<![A-Za-z])[a-h][1-8](?!\d)/g) || []).sort().join();
const TX = Object.fromEntries(FR.map(f => [f, { fr: f }]));
for (const l of ["en", "es", "pt", "de", "ru", "it", "tr", "pl", "id"]) {
  const f = path.join(__dirname, "langues", l + ".txt");
  if (!fs.existsSync(f)) { console.log("pas encore de " + l); continue; }
  const L = fs.readFileSync(f, "utf8").replace(/\r/g, "").trim().split("\n");
  FR.forEach((k, i) => { if (L[i] === undefined || cases(k) !== cases(L[i])) throw new Error(l + " " + (i + 1) + " : [" + k + "] / [" + L[i] + "]"); TX[k][l] = L[i].trim(); });
  if (L.length !== FR.length) throw new Error(l + " : " + L.length + " textes au lieu de " + FR.length);
}
const T = f => { const r = {}; for (const l of ["en", "fr", "es", "pt", "de", "ru", "it", "tr", "pl", "id"]) if (TX[f][l]) r[l] = TX[f][l]; return r; };
let alertes = 0;
for (const c of D.chapitres) {
  const o = { id: c.id, titre: T(c.titre), desc: T(c.desc) };
  o.etapes = c.etapes.map(e => ({ titre: T(e.titre), intro: T(e.intro), exos: e.exos.map(x => {
    const r = { fen: x.fen };
    if (x.avant) r.avant = x.avant;
    r.sol = x.sol;
    if (x.aussi) {
      const L = R[x.ref].coups, top = Math.max(...L.map(m => m.cp)), bons = x.sol.concat(x.aussi), refuse = Math.max(...L.filter(m => !bons.includes(m.u)).map(m => m.cp));
      r.aussi = x.aussi;
      r.fautes = L.filter(m => !bons.includes(m.u) && top - m.cp >= 160 && (m.cp <= -100 || m.cp <= refuse - 100 || (x.faux || {})[m.u])).map(m => m.u).sort();
      for (const u in x.faux || {}) if (!r.fautes.includes(u)) { alertes++; console.log("ALERTE " + x.ref + " : " + u + " a sa raison sans etre une faute (" + (L.find(m => m.u === u) || {}).cp + " contre " + top + ")"); }
    }
    if (x.controle) r.controle = x.controle;
    r.consigne = T(x.consigne);
    if (x.faux) r.faux = Object.fromEntries(Object.entries(x.faux).map(([u, v]) => [u, T(v)]));
    if (x.idee) r.idee = T(x.idee);
    if (x.mieux) r.mieux = T(x.mieux);
    r.apres = T(x.apres);
    if (x.suite) {
      r.suite = x.suite; r.controleSuite = true;
      const g = new Game(x.fen); let m = null;
      for (const u of (x.avant ? [x.avant] : []).concat(x.sol[0], x.suite)) { m = g.moves().find(y => g.uci(y) === u); g.makeMove(m); }
      if (x.suitePat) r.suitePat = true; else if (!m.captured) r.suiteCalme = true;
    }
    return r;
  }) }));
  o.boss = { fen: c.boss.fen, niveau: c.boss.niveau };
  if (c.boss.nulle) o.boss.nulle = true;
  Object.assign(o.boss, { titre: T(c.boss.titre), intro: T(c.boss.intro), gagne: T(c.boss.gagne) });
  fs.writeFileSync(path.join(CH, c.id + ".json"), JSON.stringify(o, null, 2) + "\n");
}
const P = JSON.parse(fs.readFileSync(path.join(CH, "plan.json"), "utf8"));
for (const c of D.chapitres) if (!P.chapitres.includes(c.id)) P.chapitres.push(c.id);
const s = { id: D.section.id, de: D.section.de, titre: T(D.section.titre), desc: T(D.section.desc) }, k = P.sections.findIndex(x => x.id === s.id);
if (k < 0) P.sections.push(s); else P.sections[k] = s;
P.aVenir = { en: "Coming next: thinking before you move.", fr: "À venir : penser avant de jouer.", es: "Próximamente: pensar antes de jugar.", pt: "Em breve: pensar antes de jogar.", de: "Demnächst: erst denken, dann ziehen.", ru: "Скоро: сначала думать, потом ходить.", it: "In arrivo: pensare prima di giocare.", tr: "Yakında: oynamadan önce düşünmek.", pl: "Wkrótce: najpierw myśl, potem ruch.", id: "Segera hadir: berpikir sebelum melangkah." };
fs.writeFileSync(path.join(CH, "plan.json"), JSON.stringify(P, null, 2) + "\n");
console.log(FR.length + " textes, " + alertes + " alerte(s)");
