/* Ecrit src/chemin/{attaque,bonnespieces,faiblesses,prophylaxie}.json depuis
   textes.js (francais relu par Alexandre) et langues/<code>.txt : une ligne
   par texte, dans l'ordre de textes.js, memes cases citees que le francais,
   sinon on s'arrete. Ajoute la section 8 (« milieu ») a plan.json.
   aussi : textes.js (releve de Stockfish, profondeur 20, profond.js).
   fautes : releve.json, regle de la Strategie (strategie/releve.js) : au moins
   1,6 pion de moins que le meilleur coup, et les Blancs perdent (-1 pion), ou
   le coup est au moins 1 pion sous le meilleur coup refuse.
   Usage : node design/apprendre/milieu/fabrique.js          (ecrit)
           node design/apprendre/milieu/fabrique.js --liste  (les textes francais, un par ligne) */
const fs = require("fs"), path = require("path");
const CH = path.join(__dirname, "..", "..", "..", "src", "chemin"), D = require("./textes.js"), R = require("./releve.json");
const LANGUES = ["en", "es", "pt", "de", "ru", "it", "tr", "pl", "id"];
const FR = [];
const vu = s => { if (s && !FR.includes(s)) FR.push(s); };
vu(D.section.titre); vu(D.section.desc);
for (const c of D.chapitres) {
  vu(c.titre); vu(c.desc);
  for (const e of c.etapes) { vu(e.titre); vu(e.intro); for (const x of e.exos) for (const k of ["consigne", "apres", "idee", "mieux"]) vu(x[k]); }
  vu(c.boss.titre); vu(c.boss.intro); vu(c.boss.gagne);
}
if (process.argv[2] === "--liste") { console.log(FR.join("\n")); process.exit(0); }
const cases = x => (x.match(/(?<![A-Za-z])[a-h][1-8](?!\d)/g) || []).sort().join();
const TX = Object.fromEntries(FR.map(f => [f, { fr: f }]));
for (const l of LANGUES) {
  const f = path.join(__dirname, "langues", l + ".txt");
  if (!fs.existsSync(f)) { console.log("pas encore de " + l); continue; }
  const L = fs.readFileSync(f, "utf8").replace(/\r/g, "").trim().split("\n");
  FR.forEach((k, i) => { if (L[i] === undefined || cases(k) !== cases(L[i])) throw new Error(l + " " + (i + 1) + " : [" + k + "] / [" + L[i] + "]"); TX[k][l] = L[i].trim(); });
  if (L.length !== FR.length) throw new Error(l + " : " + L.length + " textes au lieu de " + FR.length);
}
const T = f => { const r = {}; for (const l of ["en", "fr"].concat(LANGUES.slice(1))) if (TX[f][l]) r[l] = TX[f][l]; return r; };
let n = 0;
for (const c of D.chapitres) {
  const o = { id: c.id, theme: "Quiet move", titre: T(c.titre), desc: T(c.desc) };
  o.etapes = c.etapes.map(e => ({ titre: T(e.titre), intro: T(e.intro), exos: e.exos.map(x => {
    const r = R[x.ref];
    if (!r || r.cle !== x.fen || r.prof !== 20) throw new Error(x.ref + " : pas de releve a la profondeur 20 pour cette position");
    const L = r.coups, top = Math.max(...L.map(m => m.cp)), bons = x.sol.concat(x.aussi);
    if (!bons.every(u => L.find(m => m.u === u && m.cp >= top - 30))) throw new Error(x.ref + " : un coup accepte n'est pas a 0,3 pion du meilleur");
    if (L.some(m => !bons.includes(m.u) && m.cp > top - 30)) throw new Error(x.ref + " : un coup refuse vaut le meilleur");
    const refuse = Math.max(...L.filter(m => !bons.includes(m.u)).map(m => m.cp));
    n++;
    return { fen: x.fen, sol: x.sol, consigne: T(x.consigne), apres: T(x.apres), aussi: x.aussi,
      fautes: L.filter(m => !bons.includes(m.u) && top - m.cp >= 160 && (m.cp <= -100 || m.cp <= refuse - 100)).map(m => m.u).sort(),
      idee: T(x.idee), mieux: T(x.mieux) };
  }) }));
  o.boss = { fen: c.boss.fen, niveau: c.boss.niveau, titre: T(c.boss.titre), intro: T(c.boss.intro), gagne: T(c.boss.gagne) };
  fs.writeFileSync(path.join(CH, c.id + ".json"), JSON.stringify(o, null, 2) + "\n");
}
const P = JSON.parse(fs.readFileSync(path.join(CH, "plan.json"), "utf8"));
for (const c of D.chapitres) if (!P.chapitres.includes(c.id)) P.chapitres.push(c.id);
const s = { id: D.section.id, de: D.section.de, titre: T(D.section.titre), desc: T(D.section.desc) }, k = P.sections.findIndex(x => x.id === s.id);
if (k < 0) P.sections.push(s); else P.sections[k] = s;
fs.writeFileSync(path.join(CH, "plan.json"), JSON.stringify(P, null, 2) + "\n");
console.log(FR.length + " textes, " + n + " exercices");
