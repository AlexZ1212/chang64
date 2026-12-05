/* Controle des seules affirmations (aff.js), sans Stockfish ni releve. Usage : node aff-essai.js */
const fs = require("fs"), path = require("path");
const s = fs.readFileSync(path.join(__dirname, "verifie.js"), "utf8");
const aides = s.slice(s.indexOf("const coup = "), s.indexOf("const AFF ="));
const { Game } = require(path.join(__dirname, "..", "..", "..", "src", "engine.js"));
const f = new Function("Game", aides + "; return { V, lire, joue, ucis, prend, mate, passe, menaceMat, legal, garde, echec, coupsRoi };");
const AFF = require("./aff.js")(f(Game)), D = require("./textes.js");
let ko = 0, ok = 0;
for (const c of D.chapitres) c.etapes.forEach(e => e.exos.forEach(ex => {
  const F = f(Game).joue(ex.fen, ex.avant ? [ex.avant] : []).fen();
  if (!AFF[ex.ref]) { console.log("SANS AFFIRMATIONS " + ex.ref); ko++; return; }
  for (const [q, v, d] of AFF[ex.ref](F)) if (v === true) ok++; else { ko++; console.log("FAUX " + ex.ref + " : " + q + " -> " + (d || v)); }
}));
console.log(ok + " vraies, " + ko + " fausses");
