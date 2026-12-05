/* Les boss joues par le programme (2026-12-05), comme pour Defendre :
   echecs (39, 41) : le boss est l'ordinateur du site (engine_browser.js), le
   joueur est le meme ordinateur a un autre niveau, sans livre, sans pendule ;
   makruk (40) : le boss est l'ordinateur de makruk.js au niveau Facile, le
   joueur le meme a un autre niveau (0 Facile, 1 Moyen, 2 Difficile).
   g : le joueur gagne, p : il perd, n : nulle, arret : 400 demi-coups.
   Usage : node boss-joues.js <chapitre> <niveau du joueur> <parties> */
const fs = require("fs"), path = require("path"), vm = require("vm");
const SRC = path.join(__dirname, "..", "..", "..", "src"), D = require("./textes.js");
const c = D.chapitres.find(x => x.id === process.argv[2]), nj = +process.argv[3], N = +process.argv[4];
const r = { g: 0, n: 0, p: 0, arret: 0 };
if (c.makruk) {
  const MK = require(path.join(SRC, "makruk.js"));
  for (let k = 0; k < N; k++) {
    const P = new MK.Partie(), t0 = Date.now(); let coups = 0, fin = "arret";
    while (coups < 400) {
      const f = P.fin(); if (f) { fin = f.gagnant === 1 ? "g" : f.gagnant === -1 ? "p" : "n"; break; }
      const m = MK.chercher(P, MK.NIVEAUX[P.trait > 0 ? nj : c.boss.niveau - 1]);
      if (!m) break; P.jouer(m); coups++;
    }
    r[fin]++;
    console.log(c.num + " joueur " + nj + " partie " + (k + 1) + " : " + fin + " en " + coups + " demi-coups, " + Math.round((Date.now() - t0) / 1000) + " s | " + JSON.stringify(r));
  }
} else {
  const ctx = vm.createContext({ console, Date, Math });
  vm.runInContext(fs.readFileSync(path.join(SRC, "engine_browser.js"), "utf8") + "\n;this.O={Game,coupOrdinateur,NIVEAU_ELO};", ctx);
  const { Game, coupOrdinateur, NIVEAU_ELO } = ctx.O;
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
}
