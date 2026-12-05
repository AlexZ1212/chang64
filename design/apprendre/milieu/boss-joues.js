/* Les boss joues par le programme (repris de « Défendre et sauver », 2026-12-05) : le boss est l'ordinateur du
   site (engine_browser.js), le joueur est le meme ordinateur a un autre niveau.
   Sans livre d'ouvertures, sans pendule, temps par coup du site.
   Usage : node boss-joues.js <chapitre> <niveau du joueur> <parties> */
const fs = require("fs"), path = require("path"), vm = require("vm");
const SRC = path.join(__dirname, "..", "..", "..", "src"), D = require("./textes.js");
const ctx = vm.createContext({ console, Date, Math });
vm.runInContext(fs.readFileSync(path.join(SRC, "engine_browser.js"), "utf8") + "\n;this.O={Game,coupOrdinateur,NIVEAU_ELO};", ctx);
const { Game, coupOrdinateur, NIVEAU_ELO } = ctx.O;
const c = D.chapitres.find(x => x.id === process.argv[2]), nj = +process.argv[3], N = +process.argv[4];
const r = { g: 0, n: 0, p: 0, arret: 0 };
for (let k = 0; k < N; k++) {
  const g = new Game(c.boss.fen), t0 = Date.now(); let coups = 0, fin = "arret";
  while (coups < 400) {
    if (!g.moves().length) { fin = g.inCheck(g.turn) ? (g.turn ? "g" : "p") : "n"; break; }
    if (g.isDraw && g.isDraw()) { fin = "n"; break; }
    const m = coupOrdinateur(g, NIVEAU_ELO[g.turn ? c.boss.niveau : nj]);
    if (!m) break; g.makeMove(m); coups++;
  }
  r[fin]++;
  console.log(c.num + " joueur " + nj + " partie " + (k + 1) + " : " + fin + " en " + coups + " demi-coups, " + Math.round((Date.now() - t0) / 1000) + " s | " + JSON.stringify(r));
}
