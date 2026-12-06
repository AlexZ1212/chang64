/* Fabrique de l'entraineur d'ouvertures (2026-12-06).
   Reunit les lignes (lignes.js), le code de l'idee de chaque coup du joueur
   (positions.js), les textes des dix langues (langues/<code>.js) et le releve
   Stockfish (releve.json) dans src/entraineur/ouvertures.json.
   « aussi » : a chaque coup du joueur, les autres coups a 60 centipions au plus
   du meilleur (« se joue aussi », sans rouge). Le coup de la ligne doit etre a
   30 centipions au plus du meilleur, sinon la fabrique s'arrete.
   Usage : node fabrique.js */
const path = require("path"), fs = require("fs");
const SRC = path.join(__dirname, "..", "..", "src");
const { Game } = require(path.join(SRC, "engine.js"));
const O = require("./lignes.js"), P = require("./positions.js"), R = require("./releve.json");
const LANGUES = ["en", "fr", "es", "pt", "de", "ru", "it", "tr", "pl", "id"];
const p = s => s.replace(/[+#]/g, "");
const MAX_LIGNE = 30, MAX_AUSSI = 40;
let ennuis = 0;
const sortie = { ouvertures: [], textes: {} };
for (const o of O) {
  const idees = {}, aussi = {};
  for (const l of o.lignes) {
    const g = new Game(), s = l.split(" "), uci = [], pre = [];
    for (let i = 0; i < s.length; i++) {
      const m = g.moves().find(x => p(g.san(x)) === p(s[i]));
      const joueur = (g.turn === 0) === (o.c === "w"), cle = pre.join(" ");
      if (joueur) {
        const code = P[o.id][cle];
        if (!code) { ennuis++; console.log("pas d'idee", o.id, JSON.stringify(cle)); }
        idees[cle] = code;
        const r = R[uci.join(" ")];
        if (!r) { ennuis++; console.log("pas de releve", o.id, cle); }
        else {
          const best = r.coups[0][1], ici = r.coups.find(c => p(c[0]) === p(s[i]));
          if (best - ici[1] > MAX_LIGNE) { ennuis++; console.log("coup faible", o.id, cle, s[i], best - ici[1]); }
          aussi[cle] = r.coups.filter(c => p(c[0]) !== p(s[i]) && best - c[1] <= MAX_AUSSI).map(c => p(c[0]));
        }
      }
      uci.push(g.uci(m)); pre.push(p(s[i])); g.makeMove(m);
    }
  }
  for (const k in P[o.id]) if (!(k in idees)) { ennuis++; console.log("idee orpheline", o.id, k); }
  sortie.ouvertures.push({ id: o.id, c: o.c, famille: o.famille, lignes: o.lignes.map(l => l.split(" ").map(p).join(" ")), idees, aussi });
}
for (const l of LANGUES) sortie.textes[l] = require("./langues/" + l + ".js");
if (ennuis) { console.log(ennuis + " ennui(s), rien d'ecrit"); process.exit(1); }
fs.mkdirSync(path.join(SRC, "entraineur"), { recursive: true });
fs.writeFileSync(path.join(SRC, "entraineur", "ouvertures.json"), JSON.stringify(sortie, null, 1) + "\n");
console.log("ecrit : src/entraineur/ouvertures.json,", sortie.ouvertures.length, "ouvertures,", sortie.ouvertures.reduce((a, o) => a + o.lignes.length, 0), "lignes");
