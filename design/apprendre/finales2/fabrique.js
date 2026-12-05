/* Ecrit src/chemin/{tours,pionpasse,damepion,matsrares}.json depuis textes.js
   (francais relu par Alexandre) et langues/<code>.txt : une ligne par texte,
   dans l'ordre de textes.js, memes cases citees que le francais, sinon on
   s'arrete. Ajoute la section a plan.json (QCM du 05/12 : A partout, boss au
   niveau 3).
   Les notes de textes.js deviennent les champs deja connus du site
   (src/chemin/LISEZ-MOI.md), sans rien de nouveau dans la page :
   - "seul" : controle "meilleur" ;
   - "mieux" : aussi, et fautes = les coups qui ne gagnent plus (ou qui
     perdent, dans une position nulle), d'apres releve-<chapitre>.json
     (Stockfish, profondeur 20) ; « gagneTout » pour le test quand tout gagne ;
   - "fous" : aussi vide, fautes = fou perdu ou pat (calcul exact, fous.js),
     « mur » pour le test ;
   - "table", "mat", "mat2" (reponse, ensuite) tels quels ;
   - les raisons « pat » et « perd » de textes.js vont sur chaque coup concerne.
   Usage : node design/apprendre/finales2/fabrique.js [liste]
   « liste » : ecrit seulement langues/fr.txt, la liste des textes a traduire. */
const fs = require("fs"), path = require("path");
const { Game } = require("../../../src/engine.js");
const CH = path.join(__dirname, "..", "..", "..", "src", "chemin"), D = require("./textes.js"), F = require("./fous.js");
const R = Object.assign({}, ...["32", "33", "34"].map(n => require("./releve-" + n + ".json")));
const FR = [];
const vu = s => { if (s && !FR.includes(s)) FR.push(s); };
vu(D.section.titre); vu(D.section.desc);
for (const c of D.chapitres) {
  vu(c.titre); vu(c.desc);
  for (const e of c.etapes) { vu(e.titre); vu(e.intro); for (const x of e.exos) { for (const k of ["consigne", "apres", "idee", "mieux", "ensuite"]) vu(x[k]); for (const u in x.faux || {}) vu(x.faux[u]); } }
  vu(c.boss.titre); vu(c.boss.intro); vu(c.boss.gagne);
}
fs.mkdirSync(path.join(__dirname, "langues"), { recursive: true });
if (process.argv[2] === "liste") { fs.writeFileSync(path.join(__dirname, "langues", "fr.txt"), FR.join("\n") + "\n"); console.log(FR.length + " textes"); process.exit(0); }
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
const val = x => x.mate != null ? (x.mate > 0 ? 20000 - x.mate * 100 : -20000 - x.mate * 100) : x.cp;
let alertes = 0;
const alerte = m => { alertes++; console.log("ALERTE " + m); };
for (const c of D.chapitres) {
  const o = { id: c.id, titre: T(c.titre), desc: T(c.desc) };
  o.etapes = c.etapes.map(e => ({ titre: T(e.titre), intro: T(e.intro), exos: e.exos.map(x => {
    const g = new Game(x.fen); if (x.avant) g.makeMove(g.moves().find(m => g.uci(m) === x.avant));
    const pats = []; for (const m of g.moves()) { const u = g.uci(m); g.makeMove(m); if (!g.moves().length && !g.inCheck(g.turn)) pats.push(u); g.undoMove(); }
    const r = { fen: x.fen };
    if (x.avant) r.avant = x.avant;
    r.sol = x.sol;
    const faux = {};
    for (const [u, t] of Object.entries(x.faux || {})) {
      if (u === "pat") { for (const p of pats) faux[p] = t; }
      else if (u === "perd") { for (const j of F.juge(x.fen)) if (j.perdu && !j.pat) faux[j.u] = t; }
      else faux[u] = t;
    }
    if (x.note === "seul") r.controle = "meilleur";
    if (x.note === "table") r.table = true;
    if (x.note === "mat") r.mat = true;
    if (x.note === "mat2") r.reponse = x.reponse;
    if (x.note === "mieux") {
      const L = R[x.ref].coups, top = Math.max(...L.map(val)), seuil = top >= 120 ? Math.min(100, top - 100) : -150, bons = x.sol.concat(x.aussi);
      if (R[x.ref].fen !== x.fen) throw new Error(x.ref + " : releve d'une autre position");
      r.aussi = x.aussi;
      r.fautes = L.filter(m => !bons.includes(m.u) && val(m) < seuil).map(m => m.u).sort();
      if (top >= 1000) r.gagneTout = true;
    }
    if (x.note === "fous") {
      const J = F.juge(x.fen);
      if (J.filter(j => !j.perdu && !j.pat)[0].u !== x.sol[0]) throw new Error(x.ref + " : le mur le plus serre n'est pas la solution");
      r.aussi = []; r.fautes = J.filter(j => j.perdu || j.pat).map(j => j.u).sort(); r.mur = true;
    }
    /* Avec aussi, le site ne connait pas « * » : chaque faute recoit la raison generale. */
    if (r.fautes && faux["*"]) { for (const u of r.fautes) if (!faux[u]) faux[u] = faux["*"]; delete faux["*"]; }
    if (r.fautes) for (const u in faux) if (u !== "*" && !r.fautes.includes(u)) alerte(x.ref + " : " + u + " a sa raison sans etre une faute");
    const p = Object.keys(faux).filter(u => pats.includes(u));
    if (p.length) { if (p.sort().join() !== pats.slice().sort().join()) alerte(x.ref + " : pats " + pats.join(" ") + " / raisons " + p.join(" ")); r.pat = pats.slice().sort(); }
    r.consigne = T(x.consigne);
    if (Object.keys(faux).length) r.faux = Object.fromEntries(Object.entries(faux).map(([u, v]) => [u, T(v)]));
    if (x.idee) r.idee = T(x.idee);
    if (x.mieux) r.mieux = T(x.mieux);
    r.apres = T(x.apres);
    if (x.ensuite) r.ensuite = T(x.ensuite);
    if (x.suite) {
      r.suite = x.suite;
      const h = new Game(x.fen); let m = null;
      for (const u of (x.avant ? [x.avant] : []).concat(x.sol[0], x.suite)) { m = h.moves().find(y => h.uci(y) === u); h.makeMove(m); }
      if (!m.captured) r.suiteCalme = true;
    }
    return r;
  }) }));
  o.boss = { fen: c.boss.fen, niveau: c.boss.niveau, finale: true, titre: T(c.boss.titre), intro: T(c.boss.intro), gagne: T(c.boss.gagne) };
  fs.writeFileSync(path.join(CH, c.id + ".json"), JSON.stringify(o, null, 2) + "\n");
}
const P = JSON.parse(fs.readFileSync(path.join(CH, "plan.json"), "utf8"));
for (const c of D.chapitres) if (!P.chapitres.includes(c.id)) P.chapitres.push(c.id);
const s = { id: D.section.id, de: D.section.de, titre: T(D.section.titre), desc: T(D.section.desc) }, k = P.sections.findIndex(x => x.id === s.id);
if (k < 0) P.sections.push(s); else P.sections[k] = s;
fs.writeFileSync(path.join(CH, "plan.json"), JSON.stringify(P, null, 2) + "\n");
console.log(FR.length + " textes, " + alertes + " alerte(s)");
