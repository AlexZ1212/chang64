/* Les boss joues par le programme (2026-12-05), comme defendre/boss-joues.js : le
   boss est l'ordinateur du site (engine_browser.js), le joueur est le meme
   ordinateur a un autre niveau. Sans livre, sans pendule. Le joueur a les Blancs.
   Usage : node boss-joues.js <fen> <niveau du boss> <niveau du joueur> <parties> [nom] */
require("os").setPriority(15);
const fs = require("fs"), path = require("path"), vm = require("vm");
const SRC = path.join(__dirname, "..", "..", "..", "src");
const ctx = vm.createContext({ console, Date, Math });
vm.runInContext(fs.readFileSync(path.join(SRC, "engine_browser.js"), "utf8") + "\n;this.O={Game,coupOrdinateur,NIVEAU_ELO};", ctx);
const { Game, coupOrdinateur, NIVEAU_ELO } = ctx.O;
const [fen, nb, nj, N, nom] = [process.argv[2], +process.argv[3], +process.argv[4], +process.argv[5], process.argv[6] || ""];
const r = { g: 0, n: 0, p: 0, arret: 0 };
for (let k = 0; k < N; k++) {
  const g = new Game(fen), t0 = Date.now(); let coups = 0, fin = "arret";
  while (coups < 400) {
    if (!g.moves().length) { fin = g.inCheck(g.turn) ? (g.turn ? "g" : "p") : "n"; break; }
    if (g.isDraw && g.isDraw()) { fin = "n"; break; }
    const m = coupOrdinateur(g, NIVEAU_ELO[g.turn ? nb : nj]);
    if (!m) break; g.makeMove(m); coups++;
  }
  r[fin]++;
  console.log(nom + " boss " + nb + " joueur " + nj + " partie " + (k + 1) + " : " + fin + " en " + coups + " demi-coups, " + Math.round((Date.now() - t0) / 1000) + " s | " + JSON.stringify(r));
}
