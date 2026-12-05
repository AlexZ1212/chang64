/* Controle des positions des chapitres 39 a 41 (2026-12-05).
   Echecs (39, 41) : moteur de regles du site (engine.js) + Stockfish du site,
   profondeur en argument (18 par defaut), sur TOUS les coups de chaque position.
   Makruk (40) : regles de src/makruk.js, et une recherche materielle a 4 demi-coups
   sur tous les coups (Stockfish ne joue pas le makruk).
   Usage (depuis ce dossier) : node verifie.js [prof] */
const path = require("path"), SRC = path.join(__dirname, "..", "..", "..", "src");
const { Game, allMatingMoves, mateIn } = require(path.join(SRC, "engine.js"));
const { ouvrir } = require(path.join(SRC, "tests", "outils", "stockfish_node.js"));
const MK = require(path.join(SRC, "makruk.js"));
const T = require("./textes.js"), PROF = +process.argv[2] || 18;
let ok = 0, ko = 0;
const vrai = (c, msg) => { if (c) ok++; else { ko++; console.log("ECHEC " + msg); } };
const note = x => x.mate ? (x.mate > 0 ? 10000 - x.mate : -10000 - x.mate) : x.cp;
const lit = x => x.mate ? "M" + x.mate : (x.cp / 100).toFixed(1);

/* Makruk : valeur materielle vue du camp au trait, recherche a prof demi-coups. */
const VAL = [0, 100, 300, 270, 500, 180, 0, 180];
function mkNote(P, prof) {
  const L = P.coups();
  if (!L.length) return P.enEchec(P.trait) ? -100000 : 0;
  if (prof === 0) { let s = 0; for (let i = 0; i < 64; i++) { const p = P.b[i]; if (p) s += Math.sign(p) * VAL[Math.abs(p)]; } return s * P.trait; }
  let m = -Infinity;
  for (const c of L) { P.jouer(c); m = Math.max(m, -mkNote(P, prof - 1)); P.annuler(); }
  return m;
}

(async () => {
  const sf = await ouvrir("nos-chapitres");
  for (const ch of T.chapitres) for (const [ie, et] of ch.etapes.entries()) for (const ex of et.exos) {
    const r = ex.ref;
    if (ch.makruk) {
      const P = new MK.Partie(ex.fen);
      const L = P.coups(), u = L.map(MK.uci);
      vrai(!P.enEchec(-P.trait), r + " : le camp qui n'a pas le trait est en echec");
      for (const s of ex.sol) vrai(u.includes(s), r + " : " + s + " illegal");
      if (ex.mat) {
        const mats = L.filter(m => { P.jouer(m); const f = P.fin && P.fin(); const x = !P.coups().length && P.enEchec(P.trait); P.annuler(); return x; }).map(MK.uci);
        vrai(JSON.stringify(mats.sort()) === JSON.stringify(ex.sol.slice().sort()), r + " : mats " + mats + " au lieu de " + ex.sol);
        console.log(r, "makruk, mats :", mats.join(" "));
      } else {
        const notes = L.map(m => { P.jouer(m); const v = -mkNote(P, 3); P.annuler(); return [MK.uci(m), v]; }).sort((a, b) => b[1] - a[1]);
        vrai(notes[0][0] === ex.sol[0] && notes[0][1] - notes[1][1] >= 150, r + " : " + JSON.stringify(notes.slice(0, 3)));
        console.log(r, "makruk :", notes.slice(0, 3).map(x => x[0] + " " + x[1]).join(", "));
      }
      if (ex.sol[0] === "e5e6") { const m = P.depuisUci("e5e6"); P.jouer(m); vrai(P.b[MK.caseDe("e6")] === 7, r + " : pas de bia ngai en e6"); P.annuler(); }
      continue;
    }
    let g = new Game(ex.fen);
    if (ex.avant) { const m = g.moves().find(x => g.uci(x) === ex.avant); vrai(!!m, r + " : avant illegal"); g.makeMove(m); }
    const fen = g.fen(), L = g.moves(), u = L.map(x => g.uci(x));
    for (const s of ex.sol) vrai(u.includes(s), r + " : " + s + " illegal");
    if (ex.joue) vrai(ex.sol.includes(ex.joue), r + " : la solution n'est pas le coup joue dans la partie (" + ex.joue + ")");
    if (ex.mat) {
      const mats = allMatingMoves(g, 1).map(x => g.uci(x));
      vrai(JSON.stringify(mats.sort()) === JSON.stringify(ex.sol.slice().sort()), r + " : mats " + mats);
    }
    if (ex.reponse) {
      const mats2 = allMatingMoves(g, 2).map(x => g.uci(x));
      vrai(JSON.stringify(mats2.sort()) === JSON.stringify(ex.sol.slice().sort()), r + " : mats en deux " + mats2);
      vrai(allMatingMoves(g, 1).length === 0, r + " : il y a un mat en un");
      const h = new Game(fen); h.makeMove(h.moves().find(x => h.uci(x) === ex.sol[0]));
      const rm = h.moves().find(x => h.uci(x) === ex.reponse); vrai(!!rm, r + " : reponse illegale");
      h.makeMove(rm); vrai(allMatingMoves(h, 1).length > 0, r + " : pas de mat apres la reponse");
      console.log(r, "mat en deux :", mats2.join(" "), "| reponses noires possibles :", (() => { const k = new Game(fen); k.makeMove(k.moves().find(x => k.uci(x) === ex.sol[0])); return k.moves().map(x => k.uci(x)).join(" "); })());
    }
    if (ex.nonDefendues) for (const c of ex.nonDefendues) { const k = new Game(fen); k.makeMove(k.moves().find(x => k.uci(x) === ex.sol[0])); vrai(!k.moves().some(x => k.uci(x).slice(2, 4) === c), r + " : " + c + " peut etre repris"); }
    if (ex.controle || ex.suite) {
      const N = await sf.coups(Game, fen, PROF);
      const bons = N.filter(x => ex.sol.includes(x.uci)), autres = N.filter(x => !ex.sol.includes(x.uci));
      const pire = Math.min(...bons.map(note)), mieuxAutre = autres.length ? Math.max(...autres.map(note)) : -1e9;
      if (ex.controle === "meilleur") vrai(pire - mieuxAutre >= 150, r + " : ecart trop faible " + pire + " / " + mieuxAutre);
      if (ex.controle === "premier") vrai(N[0].uci === ex.sol[0], r + " : le premier choix est " + N[0].uci);
      if (ex.controle === "bon") vrai(pire >= note(N[0]) - 60, r + " : une solution perd " + (note(N[0]) - pire));
      console.log(r, "sf" + PROF + " :", N.slice(0, 4).map(x => x.uci + " " + lit(x)).join(", "));
    }
    if (ex.suite) {
      const k = new Game(fen); let tout = [ex.sol[0]].concat(ex.suite);
      for (const s of tout) { const m = k.moves().find(x => k.uci(x) === s); vrai(!!m, r + " : suite injouable a " + s); if (!m) break; k.makeMove(m); }
      if (ex.suiteMat) vrai(k.isCheckmate(), r + " : la suite ne finit pas par un mat");
    }
    if (ex.faux) for (const f of Object.keys(ex.faux)) if (f !== "*") {
      vrai(u.includes(f), r + " : faux " + f + " illegal");
      const k = new Game(fen); k.makeMove(k.moves().find(x => k.uci(x) === f));
      console.log(r, "faux", f, ": reponses noires", k.moves().map(x => k.uci(x)).join(" "));
    }
  }
  /* Boss d'echecs : position et note de depart. */
  for (const ch of T.chapitres) if (ch.boss.fen) {
    const e = await sf.evaluer(ch.boss.fen, 16);
    console.log("boss", ch.num, "sf16 :", e.mate ? "M" + e.mate : (e.cp / 100).toFixed(1), ch.boss.fen);
  }
  console.log(ok + " points, " + ko + " echec(s)");
  process.exit(ko ? 1 : 0);
})();
