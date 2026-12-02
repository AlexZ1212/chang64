/* Verification automatique de chang64.
   Lancement : node tests/check_explications_idees.js
   Le site doit avoir ete construit au prealable : node build_site.js

   Explications d'exercices, defauts de redaction releves le 01/12 (10
   explications tirees au hasard, toutes vraies) :
   1. « La piece en e5 » : la piece est nommee (« Le pion en e5 », « La dame
      en f5 », « La nouvelle dame en b1 » apres une promotion) ;
   2. defense differente de la solution rejouee : « Si l'adversaire joue
      plutot Kg7, … » au lieu de « La meilleure defense est Kg7 » quand la
      solution rejoue un autre coup ;
   3. idee principale : l'echec a la decouverte (et la piece imprenable), la
      dame attaquee par un coup tranquille, seulement si c'est vrai.
   Chaque affirmation est recalculee ici avec engine.js, independamment de la
   page, sur un exercice sur dix de la banque. */
const path = require("path"), jd = require("jsdom");
const SITE = path.join(__dirname, "..", "site");
const lire = require("./outils/page_langue.js").lire;
const { Game, pType, pColor } = require(path.join(__dirname, "..", "engine.js"));
const banque = require(path.join(__dirname, "..", "banque.js")).charger();
let ok = 0, ko = 0;
const T = (n, c, d) => { if (c) { ok++; console.log("  OK   " + n); } else { ko++; console.log("  FAIL " + n + (d !== undefined ? "  -> " + d : "")); } };
const net = s => String(s).replace(/[  ]/g, " ");
function page(l) {
  const rep = l === "en" ? "" : l + "/";
  return new jd.JSDOM(lire(path.join(SITE, rep, "index.html")), { runScripts: "dangerously", pretendToBeVisual: true, url: "https://chang64.com/" + rep,
    virtualConsole: new jd.VirtualConsole(), beforeParse(w) { w.fetch = () => Promise.resolve({ ok: false, status: 404, json: () => Promise.reject(new Error("hors test")) }); } }).window;
}
const PAR = new Map(banque.map(p => [p.id, p]));
const SQ = i => "abcdefgh"[i & 7] + (8 - (i >> 4));
const NOM = { p: "pawn", n: "knight", b: "bishop", r: "rook", q: "queen", k: "king" };
/* Reference, avec engine.js : la position apres le premier coup. */
function apres(p) { const g = new Game(p.fen), m = g.moves().find(x => g.uci(x) === p.sol[0]); g.makeMove(m); return { g, m }; }

(async () => {
  const fr = page("fr"), en = page("en");
  await new Promise(r => setTimeout(r, 1500));
  const F = id => net(fr.explainSentence(PAR.get(id))), E = id => net(en.explainSentence(PAR.get(id)));

  console.log("--- 1. La piece nommee ---");
  T("p267704 : « Le pion en e5 attaque à la fois … »", /^Le pion en e5 attaque à la fois le cavalier en f6 et le fou en d6\./.test(F("p267704")), F("p267704"));
  T("p175963 : « La dame en f5 attaque à la fois … »", /^La dame en f5 attaque à la fois/.test(F("p175963")), F("p175963"));
  T("p266647 : « La nouvelle dame en b1 … » apres la promotion", /La nouvelle dame en b1 attaque à la fois la tour en d1 et la tour en b5\./.test(F("p266647")), F("p266647"));
  T("anglais : « The pawn on e5 attacks both … »", /^The pawn on e5 attacks both the knight on f6 and the bishop on d6 at once\./.test(E("p267704")), E("p267704"));

  console.log("--- 2. Defense differente de la solution rejouee ---");
  T("p193181 : « Si l'adversaire joue plutôt Kg7, … » (la solution rejoue Ke7)", /Si l'adversaire joue plutôt Kg7, la suite Bxe8 Rxe8 gagne la dame contre un fou\./.test(F("p193181")) && !/meilleure défense/.test(F("p193181")), F("p193181"));
  T("p87177 : « Si l'adversaire joue plutôt f5, … » (la solution rejoue Rfxd8)", /Si l'adversaire joue plutôt f5,/.test(F("p87177")), F("p87177"));

  console.log("--- 3. Idee principale ---");
  T("p266647 : l'echec a la decouverte de la tour a2, la dame imprenable", /b1=Q\+ est un échec à la découverte : la tour en a2 fait échec au roi\. La dame en b1 ne peut pas être prise\./.test(F("p266647")), F("p266647"));
  T("p238490 : « Bf6 attaque la dame en d4. »", /^Bf6 ne prend rien et ne fait pas échec\. Bf6 attaque la dame en d4\.$/.test(F("p238490")), F("p238490"));

  console.log("--- Sur un exercice sur dix de la banque (anglais), chaque affirmation recalculee ---");
  let n = 0, piece = 0, dec = 0, dame = 0, def = 0;
  const faux = { piece: [], dec: [], imp: [], dame: [], def: [], reste: [] };
  for (let i = 0; i < banque.length; i += 10) {
    const p = banque[i]; let s;
    try { s = net(en.explainSentence(p)); } catch (e) { faux.reste.push(p.id + " plante"); continue; }
    n++;
    if (/^The piece on /.test(s)) faux.reste.push(p.id + " : encore « The piece on »");
    const mA = s.match(/^The (?:new )?(pawn|knight|bishop|rook|queen|king) on ([a-h][1-8]) attacks both/);
    if (mA) { piece++; const { g } = apres(p), i2 = (8 - +mA[2][1]) * 16 + (mA[2].charCodeAt(0) - 97), x = g.board[i2];
      if (!x || NOM["xpnbrqk"[pType(x)]] !== mA[1]) faux.piece.push(p.id + " : " + mA[1] + " en " + mA[2]); }
    const mD = s.match(/(\S+) is a discovered check: the (\w+) on ([a-h][1-8]) gives check\./);
    if (mD) { dec++; const { g, m } = apres(p);
      const k = g.kingSq[g.turn], c = (8 - +mD[3][1]) * 16 + (mD[3].charCodeAt(0) - 97), x = g.board[c];
      /* Vrai : echec, la piece nommee est a nous, ce n'est pas celle qui a bouge, et elle voit le roi (rien entre). */
      let voit = false; const dx = Math.sign((k & 7) - (c & 7)), dy = Math.sign((k >> 4) - (c >> 4)), d = dy * 16 + dx;
      if (d) { voit = true; for (let q = c + d; q !== k; q += d) { if (q & 0x88) { voit = false; break; } if (g.board[q]) { voit = false; break; } } }
      if (!(g.inCheck() && x && pColor(x) !== g.turn && c !== m.to && NOM["xpnbrqk"[pType(x)]] === mD[2] && voit)) faux.dec.push(p.id + " : " + mD[0]);
      const mI = s.match(/The (\w+) on ([a-h][1-8]) cannot be taken\./);
      if (mI && (mI[1] === "king" || g.moves().some(y => SQ(y.to) === mI[2]))) faux.imp.push(p.id + " : " + mI[0]); }
    const mQ = s.match(/^(\S+) captures nothing and gives no check\. \1 attacks the queen on ([a-h][1-8])\./);
    if (mQ) { dame++; const { g, m } = apres(p), q = (8 - +mQ[2][1]) * 16 + (mQ[2].charCodeAt(0) - 97), x = g.board[q];
      /* Vrai : une dame adverse est la, et la piece qui a bouge pourrait la prendre si c'etait son tour. */
      const g2 = new Game(g.fen().replace(/ [wb] /, g.turn === 0 ? " b " : " w ").replace(/ [a-h][36] /, " - "));
      if (!x || pType(x) !== 5 || pColor(x) !== g.turn || !g2.pseudoMoves().some(y => y.from === m.to && y.to === q)) faux.dame.push(p.id + " : " + mQ[0]); }
    const mR = s.match(/If the opponent plays (\S+) instead,/);
    if (mR) { def++; const g = new Game(p.fen); let rep = "";
      for (let j = 0; j < 2 && j < p.sol.length; j++) { const m = g.moves().find(x => g.uci(x) === p.sol[j]); if (j === 1) rep = g.san(m); g.makeMove(m); }
      if (!rep || rep.replace(/[+#]/g, "") === mR[1].replace(/[+#]/g, "")) faux.def.push(p.id + " : rejoue " + rep + ", phrase " + mR[1]); }
  }
  console.log("    " + n + " phrases : " + piece + " pieces nommees, " + dec + " echecs a la decouverte, " + dame + " dames attaquees, " + def + " defenses differentes");
  T("aucune « The piece on » ne reste, aucune phrase ne plante", faux.reste.length === 0, faux.reste.slice(0, 3).join(" | "));
  T("la piece nommee est bien celle qui est sur la case", piece > 1000 && faux.piece.length === 0, faux.piece.slice(0, 3).join(" | "));
  T("chaque echec a la decouverte est vrai (une autre piece voit le roi)", dec > 100 && faux.dec.length === 0, faux.dec.slice(0, 3).join(" | "));
  T("« ne peut pas être prise » : aucune reponse ne la prend, jamais pour un roi", faux.imp.length === 0, faux.imp.slice(0, 3).join(" | "));
  T("chaque dame attaquee l'est vraiment par la piece qui a bouge", dame > 100 && faux.dame.length === 0, faux.dame.slice(0, 3).join(" | "));
  T("« Si l'adversaire joue plutôt » seulement quand la solution rejoue un autre coup", def > 50 && faux.def.length === 0, faux.def.slice(0, 3).join(" | "));
  fr.close(); en.close();
  console.log("\n" + ok + " OK, " + ko + " FAIL");
  process.exit(ko ? 1 : 0);
})().catch(e => { console.log("  FAIL plantage -> " + (e && e.stack || e)); console.log("\n" + ok + " OK, " + (ko + 1) + " FAIL"); process.exit(1); });
