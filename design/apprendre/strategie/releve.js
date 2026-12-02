#!/usr/bin/env node
/* Releve des bons coups d'un exercice de strategie (2026-12-02).
   Usage, depuis src :
     node ../design/apprendre/strategie/releve.js actives            (chapitre : verifie et ecrit « aussi » et « fautes »)
     node ../design/apprendre/strategie/releve.js --fen "<fen>" e2e4 (une position, l'idee en dernier : affiche seulement)

   Chaque coup legal est note a DEUX profondeurs, 14 et 18. Un coup est « aussi
   bon » a 0,3 pion du meilleur (profondeur 18). Aucun coup ne doit changer de
   camp d'une profondeur a l'autre : les acceptes restent a moins de 0,45 pion
   aux deux, les refuses a plus de 0,45 aux deux. Une « faute » perd au moins
   1,6 pion a la profondeur 18 (1,4 a la profondeur 14), donc 1,5 avec une marge. Les coups qui perdent
   plus de 3 pions a la profondeur 14 ne sont pas rejoues a la 18. */
const path = require("path"), fs = require("fs");
require("os").setPriority(19);
const SRC = path.join(__dirname, "..", "..", "..", "src");
const { Game } = require(path.join(SRC, "engine.js"));
const { ouvrir } = require(path.join(SRC, "tests", "outils", "stockfish_node.js"));
const LIM = 45;
async function relever(sf, fen, sol) {
  const L = await sf.coups(Game, fen, 14);
  const t14 = L[0].cp;
  for (const x of L) { x.p14 = x.cp; x.p18 = x.p14 < t14 - 300 ? x.p14 : -(await sf.evaluer(fen, 17, [x.uci])).cp; }
  const t18 = Math.max(...L.map(x => x.p18));
  const R = { ennuis: [], aussi: [], fautes: [], top: t18 };
  const g = new Game(fen), prises = new Set(g.moves().filter(m => m.captured).map(m => g.uci(m)));
  /* Rater un gain n'est pas une faute : le coup laisse les Blancs nettement
     moins bien (un pion de retard), ou bien plus bas que le premier coup refuse. */
  const refuse = Math.max(-9e9, ...L.filter(x => t18 - x.p18 > LIM).map(x => x.p18));
  for (const x of L) {
    x.d14 = t14 - x.p14; x.d18 = t18 - x.p18;
    if (x.d18 <= LIM !== x.d14 <= LIM) R.ennuis.push(x.uci + " change de camp (" + x.d14 + " puis " + x.d18 + ")");
    if (x.d18 <= LIM) {
      if (x.d18 > 30) R.ennuis.push(x.uci + " est entre les deux (" + x.d18 + ")");
      if (!sol.includes(x.uci)) R.aussi.push(x.uci);
      if (prises.has(x.uci)) R.ennuis.push(x.uci + " est une prise");
    } else if (x.d18 >= 160 && x.d14 >= 140 && (x.p18 <= -100 || x.p18 <= refuse - 100)) R.fautes.push(x.uci);
    if (x.p18 === t18 && !sol.includes(x.uci)) R.ennuis.push("le meilleur coup " + x.uci + " n'est pas l'idee");
  }
  for (const u of sol) if (!L.some(x => x.uci === u && x.d18 <= LIM)) R.ennuis.push("l'idee " + u + " n'est pas parmi les bons coups");
  if (sol.length + R.aussi.length > 4) R.ennuis.push((sol.length + R.aussi.length) + " bons coups");
  R.tete = L.slice().sort((a, b) => b.p18 - a.p18).slice(0, 7).map(x => x.uci + " " + x.p14 + "/" + x.p18).join(" | ");
  return R;
}
(async () => {
  const a = process.argv.slice(2), sf = await ouvrir("releve" + process.pid);
  let ennuis = 0;
  if (a[0] === "--fen") {
    const R = await relever(sf, a[1], a.slice(2));
    console.log(R.tete + "\n  aussi " + (R.aussi.join(" ") || "-") + " | fautes " + R.fautes.join(" ") + "\n  " + (R.ennuis.join(" ; ") || "net"));
  } else for (const id of a) {
    const F = path.join(SRC, "chemin", id + ".json"), c = JSON.parse(fs.readFileSync(F, "utf8"));
    for (let i = 0; i < c.etapes.length; i++) for (let j = 0; j < c.etapes[i].exos.length; j++) {
      const ex = c.etapes[i].exos[j]; if (!ex.aussi) continue;
      const R = await relever(sf, ex.fen, ex.sol);
      ex.aussi = R.aussi; ex.fautes = R.fautes; ennuis += R.ennuis.length;
      console.log(id + " " + (i + 1) + "." + (j + 1) + " " + ex.fen + "\n  " + R.tete + "\n  aussi " + (R.aussi.join(" ") || "-") + " | " + R.fautes.length + " fautes\n  " + (R.ennuis.join(" ; ") || "net"));
    }
    fs.writeFileSync(F, JSON.stringify(c, null, 2) + "\n");
  }
  console.log(ennuis ? ennuis + " ennui(s)" : "fini");
  process.exit(0);
})();
