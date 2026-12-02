/* Verification de la proposition « Finales » (textes.js) : regles, tables
   exactes (tables.js), Stockfish a la profondeur 20, et chaque affirmation des
   textes. Ecrit relecture.md. Usage, depuis src :
     node ../design/apprendre/finales/verifie.js [--sans-moteur] */
const path = require("path"), fs = require("fs");
require("os").setPriority(15);
const SRC = path.join(__dirname, "..", "..", "..", "src");
const { Game } = require(path.join(SRC, "engine.js")), { ouvrir } = require(path.join(SRC, "tests", "outils", "stockfish_node.js"));
const t = require("../../../src/tests/outils/finales_tables.js"), D = require("./textes.js"), kbpk = require("../../../src/tests/outils/finales_kbpk.js"), krkp = require("../../../src/tests/outils/finales_krkp.js");
const { num, nom } = t;
let ok = 0, ko = 0;
const T = (n, c, d) => { if (c) ok++; else { ko++; console.log("  FAIL " + n + (d !== undefined ? "  -> " + d : "")); } };
const lire = f => { const b = {}; f.split(" ")[0].split("/").forEach((l, i) => { let x = 0; for (const c of l) { if (/\d/.test(c)) x += +c; else { b["abcdefgh"[x] + (8 - i)] = c; x++; } } }); return b; };
const coup = (g, u) => g.moves().find(m => g.uci(m) === u);
const joue = (f, l) => { const g = new Game(f); for (const u of l) { const m = coup(g, u); if (!m) throw new Error("illegal " + u + " " + f); g.makeMove(m); } return g; };
const ou = (b, p) => Object.keys(b).filter(s => b[s] === p);
const dist = (a, b) => t.D(num(a), num(b));
const mir = s => s[0] + (9 - +s[1]);
/* Resultat exact d'une position a un pion, vu des Blancs : 1, 0 ou -1. */
function gainKPK(f) {
  const b = lire(f), w = f.split(" ")[1] === "w", P = ou(b, "P")[0], p = ou(b, "p")[0], K = ou(b, "K")[0], k = ou(b, "k")[0];
  if (P) return (w ? t.kpk().w : t.kpk().b)[t.I(num(K), num(P), num(k))] ? 1 : 0;
  return (w ? t.kpk().b : t.kpk().w)[t.I(num(mir(k)), num(mir(p)), num(mir(K)))] ? -1 : 0;
}
/* Cases vues par la piece de la case « de ». */
function voit(b, de) {
  const p = b[de].toLowerCase(), x = de.charCodeAt(0) - 97, y = +de[1] - 1, o = [];
  const n = (i, j) => i >= 0 && i < 8 && j >= 0 && j < 8 ? "abcdefgh"[i] + (j + 1) : null;
  if (p === "n") for (const [i, j] of [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]]) o.push(n(x + i, y + j));
  if (p === "k") for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) if (i || j) o.push(n(x + i, y + j));
  if (p === "p") for (const i of [-1, 1]) o.push(n(x + i, y + (b[de] === "P" ? 1 : -1)));
  const L = []; if (p === "r") L.push([1, 0], [-1, 0], [0, 1], [0, -1]); if (p === "b") L.push([1, 1], [1, -1], [-1, 1], [-1, -1]);
  for (const [i, j] of L) for (let a = x + i, c = y + j; n(a, c); a += i, c += j) { o.push(n(a, c)); if (b[n(a, c)]) break; }
  return o.filter(Boolean);
}
const V = (f, l, de, cases) => { const b = lire(joue(f, l).fen()); return cases.every(c => voit(b, de).includes(c)); };
/* Cases que le roi noir peut atteindre, tour et roi blancs immobiles. */
function cage(f) {
  const b = lire(f), k = ou(b, "k")[0], r = ou(b, "R")[0], K = ou(b, "K")[0], s = new Set([k]), q = [k];
  while (q.length) { const c = q.pop(); for (const d of t.ROI[num(c)].map(nom)) { if (s.has(d) || dist(d, K) < 2 || d === r || t.voitTour(num(r), num(d), [num(K)])) continue; s.add(d); q.push(d); } }
  return s;
}
/* Les trois cases devant un pion : roi blanc dessus, les Noirs jouent, gain
   partout ou le roi noir ne touche pas le pion. */
function cles(p) {
  const x = num(p), l = [-1, 0, 1].map(d => nom(x + 16 + d)), K = t.kpk(); let bon = true;
  for (const c of l) for (let k = 0; k < 64; k++) { if (t.D(num(c), k) < 2 || k === x || t.D(k, x) === 1) continue; if (!K.b[t.I(num(c), x, k)]) bon = false; }
  return ["les trois cases gagnent toutes", bon, l.join()];
}
const couleurCase = s => (num(s) % 8 + (num(s) >> 3)) & 1;
/* Les affirmations des textes, exercice par exercice : [ce qui est dit, vrai ?]. */
const AFF = {
  "17.1.1": (F, S) => [["colonne h seule", [...cage(joue(F, [S]).fen())].every(c => c[0] === "h")]],
  "17.1.2": (F, S) => [["colonnes g et h", [...cage(joue(F, [S]).fen())].every(c => "gh".includes(c[0]))]],
  "17.1.3": (F, S) => [["ton roi defend la tour", V(F, [S], "d2", ["c2"])], ["la tour tient la colonne c", [...cage(joue(F, [S]).fen())].every(c => "ab".includes(c[0]))]],
  "17.2.1": (F, S, ex) => [["attaquee", V(F, [], "h7", ["g6"])], ["toujours colonne h", ex.sol.concat(ex.aussi).every(u => [...cage(joue(F, [u]).fen())].every(c => c[0] === "h"))]],
  "17.2.2": F => [["attaquee", V(F, [], "e2", ["d3"])], ["defend", V(F, ["b1c2"], "c2", ["d3"])], ["rapproche", dist("c2", "e2") < dist("b1", "e2")], ["cage fermee", cage(joue(F, ["b1c2"]).fen()).size <= cage(F).size]],
  "17.3.1": F => [["garde e3 e4", V(F, ["c2d3"], "d3", ["e3", "e4"])], ["retrecit", cage(joue(F, ["c2d3"]).fen()).size < cage(F).size, cage(F).size + " puis " + cage(joue(F, ["c2d3"]).fen()).size], ["cinquieme rangee", V(F, [], "c5", ["d5", "e5", "f5"])]],
  "17.3.2": F => [["garde g6", V(F, ["g8f7"], "f7", ["g6"])], ["retrecit", cage(joue(F, ["g8f7"]).fen()).size < cage(F).size, cage(F).size + " puis " + cage(joue(F, ["g8f7"]).fen()).size]],
  "17.4.1": (F, S, ex) => [["une seule reponse, d1", ex.sol.every(u => { const g = joue(F, [u]); return g.moves().length === 1 && g.uci(g.moves()[0]) === "c1d1"; })], ["puis mat", ex.sol.every(u => { const g = joue(F, [u, "c1d1"]); return g.moves().some(x => { g.makeMove(x); const r = g.isCheckmate(); g.undoMove(); return r; }); })]],
  "17.4.2": (F, S, ex) => [["seul coup h7", ex.sol.every(u => { const g = joue(F, [u]); return g.moves().length === 1 && g.uci(g.moves()[0]) === "h6h7"; })]],
  "17.5.1": F => [["garde c3 c4 c5", V(F, [], "d4", ["c3", "c4", "c5"])], ["va sur la colonne a", (() => { const g = joue(F, ["e1b1"]); return g.moves().every(m => g.uci(m)[2] === "a"); })()]],
  "17.5.2": (F, S, ex) => [["mat", joue(F, [S, ...ex.suite]).isCheckmate()], ["mat en trois", t.coupsKRK(num("d4"), num("h7"), num("a5"))[0].n === 4]],
  "18.1.1": (F, S) => [["gain", gainKPK(joue(F, [S]).fen()) === 1], cles("e4")],
  "18.1.2": (F, S) => [["touche b6 et c6", V(F, [S], "b5", ["b6", "c6"])], ["c7 puis c5 gagne", gainKPK(joue(F, [S, "d6c7", "b5c5"]).fen()) === 1], cles("c4")],
  "18.1.3": F => [["le roi noir touche d4", V(F, [], "c5", ["d4"])], cles("e2")],
  "18.2.1": (F, S) => [["garde a8 b8 c8", V(F, [S], "b7", ["a8", "b8", "c8"])]],
  "18.2.2": (F, S) => [["touche b1 et b2", V(F, [S], "c1", ["b1", "b2"])], ["nulle", gainKPK(joue(F, [S]).fen()) === 0], ["les autres perdent", (() => { const g = new Game(F); return g.moves().map(m => g.uci(m)).filter(u => u !== S).every(u => gainKPK(joue(F, [u]).fen()) === -1); })()]],
  "18.3.1": F => [["b4 defend c5", V(F, [], "b4", ["c5"])], ["roi noir en b4, trait aux Blancs : c5 passe", dist("b4", "c8") > 3]],
  "18.3.2": () => [["a cote des pions", dist("d3", "d4") === 1 && dist("d3", "e4") === 1]],
  "18.4.1": F => [["attaque f4", V(F, [], "e4", ["f4"])], ["f4 pris : le pion a passe", dist("f4", "a8") > 4]],
  "18.4.2": F => [["c4 attaque b4", V(F, [], "c4", ["b4"])], ["b4 est perdu", (() => { const g = new Game(F); return g.moves().every(m => { if (g.uci(m).startsWith("b4")) return true; g.makeMove(m); const x = !!coup(g, "c4b4"); g.undoMove(); return x; }); })()], ["f4 puis g4", dist("e3", "f4") === 1 && dist("f4", "g4") === 1], ["trop loin", dist("b4", "g4") === 5]],
  "18.5.1": F => [["h6 prenable", !!coup(new Game(F), "h7h6")], ["garde f5 g5, attaque h6", V(F, ["h7g6"], "g6", ["f5", "g5", "h6"])], ["prendre fait nulle", gainKPK(joue(F, ["h7h6"]).fen()) === 0]],
  "18.5.2": F => [["attaque c5, touche d7", V(F, ["b7c6"], "c6", ["c5", "d7"])]],
  "19.1.1": F => [["garde f2", V(F, ["g7d4"], "d4", ["f2"])]],
  "19.1.2": F => [["touche d4", V(F, [], "d5", ["d4"])], ["garde f2", V(F, ["f6h4"], "h4", ["f2"])], ["d4 perd le fou", !!coup(joue(F, ["f6d4"]), "d5d4")]],
  "19.1.3": F => [["garde e1", V(F, ["d4c3"], "c3", ["e1"])], ["repris en e1, b6 passe", dist("e1", "b8") > 3], ["f2 perd le fou", !!coup(joue(F, ["d4f2"]), "f3f2")]],
  "19.2.1": F => [["echec et attaque c2", V(F, ["b5d4"], "d4", ["f5", "c2"])], ["prend ensuite", (() => { const g = joue(F, ["b5d4"]); return g.moves().every(m => { g.makeMove(m); const r = !!coup(g, "d4c2"); g.undoMove(); return r; }); })()]],
  "19.2.2": (F, S, ex) => [["echec", V(F, [S], "f5", ["h6"])], ["garde h1", V(F, [S, ...ex.suite], "g3", ["h1"])]],
  "19.3.1": F => [["cinquieme rangee", V(F, ["g3g5"], "g5", ["a5", "b5", "c5"])]],
  "19.3.2": F => [["cinquieme rangee", V(F, ["h3h5"], "h5", ["c5", "d5", "e5"])]],
  "19.4.1": F => [["tour attaque d4", V(F, [], "a4", ["d4"])], ["roi noir defend", V(F, [], "c5", ["d4"])]],
  "19.4.2": F => [["ton roi cache", !voit(lire(F), "g8").includes("g3")], ["decouvre", V(F, ["g6h5"], "g8", ["g3"])]],
  "19.5.1": F => [["le fou voit la couleur de a8", couleurCase("b1") === couleurCase("a8")], ["garde a6 et b5", V(F, ["b1d3"], "d3", ["a6", "b5"])]],
  "19.5.2": () => [["le fou noir ne voit pas a1", couleurCase("a4") !== couleurCase("a1")], ["c1 a un pas", dist("d2", "c1") === 1]]
};

(async () => {
  const sans = process.argv.includes("--sans-moteur"), neuf = async () => { if (sans) return null; for (const k in require.cache) if (k.includes("sf-chemin-finales")) delete require.cache[k]; return ouvrir("finales" + process.pid); }; process.setMaxListeners(0);
  /* Un moteur neuf par position : avec sa memoire des positions d avant, il s est bloque sur 19.4.2. */
  let sf = null;
  const md = ["# Section « Finales », chapitres 17 à 19 : français à relire (02/12/2026)", "",
    "Chaque position est vérifiée. Aucune solution n'est une prise. Le bon coup est écrit « de, vers » : c1g1 veut dire que la pièce va de c1 à g1.", "",
    "## Section 4 : " + D.section.titre, D.section.desc, ""];
  const vues = new Set();
  for (const c of D.chapitres) {
    md.push("# Chapitre " + c.num + " : " + c.titre, c.desc, "");
    T(c.id + " : cinq lecons", c.etapes.length === 5);
    for (let i = 0; i < 5; i++) {
      const e = c.etapes[i]; md.push("## Leçon " + (i + 1) + " : " + e.titre, e.intro, "");
      T(c.num + "." + (i + 1) + " intro courte", e.intro.length <= 420);
      for (let j = 0; j < e.exos.length; j++) {
        if (sf) sf.fermer(); sf = await neuf();
        const ex = e.exos[j], n = c.num + "." + (i + 1) + "." + (j + 1), g = new Game(ex.fen), L = g.moves().map(m => g.uci(m));
        T(n + " position nouvelle", !vues.has(ex.fen)); vues.add(ex.fen);
        T(n + " legal", ex.sol.every(u => L.includes(u)), L.join(" "));
        const inv = new Game(ex.fen.replace(" w ", " b ")), kn = ou(lire(ex.fen), "k")[0];
        T(n + " le roi noir n'est pas deja en echec", !g.moves().some(m => g.uci(m).slice(2, 4) === kn));
        T(n + " aucune prise", g.moves().filter(m => ex.sol.concat(ex.aussi || []).includes(g.uci(m))).every(m => !m.captured));
        T(n + " consigne courte", ex.consigne.length <= 190, ex.consigne.length);
        const b = lire(ex.fen), trois = Object.keys(b).length === 3;
        let preuve = "";
        if (ou(b, "R").length && trois) {
          const K = t.coupsKRK(num(ou(b, "K")[0]), num(ou(b, "R")[0]), num(ou(b, "k")[0])), best = K[0].n;
          T(n + " la solution est le mat le plus court, et elle seule", ex.sol.slice().sort().join() === K.filter(x => x.n === best).map(x => x.uci).sort().join(), K.slice(0, 6).map(x => x.uci + ":" + x.n).join(" "));
          ex.fautes = K.filter(x => x.n < 0).map(x => x.uci);
          T(n + " aussi : un coup de plus au plus", (ex.aussi || []).every(u => K.find(x => x.uci === u).n <= best + 2));
          const acc = ex.sol.concat(ex.aussi || []), refuses = K.filter(x => x.n >= 0 && !acc.includes(x.uci));
          T(n + " tout coup refuse est plus lent que les acceptes", refuses.every(x => x.n > Math.max(...acc.map(u => K.find(y => y.uci === u).n))));
          preuve = "mat en " + (best / 2 + 1) + ", le meilleur coup refusé mate en " + (Math.min(...refuses.map(x => x.n)) / 2 + 1);
        } else if (trois) {
          const r = L.map(u => [u, gainKPK(joue(ex.fen, [u]).fen())]), m = Math.max(...r.map(x => x[1]));
          T(n + " un seul coup garde le resultat (table)", r.filter(x => x[1] === m).map(x => x[0]).join() === ex.sol.join(), JSON.stringify(r));
          preuve = (m ? "seul coup qui gagne" : "seul coup qui sauve la nulle") + ", table exacte";
        }
        if (ou(b, "R").length && ou(b, "p").length && Object.keys(b).length === 4) {
          const g4 = krkp.coups(ex.fen).filter(x => x[1]).map(x => x[0]);
          T(n + " un seul coup gagne (table exacte)", g4.join() === ex.sol.join(), g4.join()); preuve = "seul coup qui gagne, table exacte";
        }
        if (n === "19.5.1" || n === "19.5.2") preuve = kbpk.prouver(n, ex, T);
        if (!sans && !ex.aussi && !ex.reponse) {
          const M = await sf.coups(Game, ex.fen, 12), s = M.find(x => x.uci === ex.sol[0]), a = M.filter(x => !ex.sol.includes(x.uci));
          T(n + " Stockfish 12 : seul bon coup (controle meilleur)", ex.sol.includes(M[0].uci) && a[0].cp <= s.cp - 100, M.slice(0, 4).map(x => x.uci + ":" + x.cp).join(" "));
          const h = -(await sf.evaluer(ex.fen, 20, [ex.sol[0]])).cp, h2 = -(await sf.evaluer(ex.fen, 20, [a[0].uci])).cp;
          T(n + " Stockfish 20 : net", h2 <= h - 250 && (h >= 300 || Math.abs(h) <= 50 || /table exacte/.test(preuve)), h + " contre " + a[0].uci + " " + h2);
          if (!preuve) preuve = (h >= 300 ? "seul coup qui gagne" : "seul coup qui sauve la nulle") + ", Stockfish profondeur 20";
          for (const u of Object.keys(ex.faux || {})) if (u !== "*") T(n + " faux " + u + " perd vraiment", M.find(x => x.uci === u).cp <= s.cp - 150);
          if (h >= 300 && /^(19|18\.[45])/.test(n)) console.log(n + " refus perdants ou nuls : " + a.slice(0, 3).map(x => x.uci + ":" + x.cp).join(" "));
          if (ex.suite) { const j2 = [ex.sol[0]]; for (let k = 0; k < ex.suite.length; k++) { const Q = await sf.coups(Game, ex.fen, 14, j2), q = Q.find(x => x.uci === ex.suite[k]); T(n + " suite coup " + (k + 1), q && q.cp >= Q[0].cp - 60 && (k % 2 === 0 || Q[1].cp <= Q[0].cp - 100), Q.slice(0, 4).map(x => x.uci + ":" + x.cp).join(" ")); j2.push(ex.suite[k]); } }
        }
        T(n + " a ses affirmations", !!AFF[n]);
        for (const [q, v, d] of AFF[n](ex.fen, ex.sol[0], ex)) T(n + " : " + q, v, d);
        if (ex.aussi) T(n + " textes", !!ex.idee && !!ex.mieux);
        md.push("**" + (i + 1) + "." + (j + 1) + "** `" + ex.fen.split(" ")[0] + "` bon coup : " + ex.sol.join(" ou ") + " (" + preuve + ")",
          "- Consigne : " + ex.consigne);
        if (ex.ensuite) md.push("- Deuxième coup : " + ex.ensuite);
        md.push("- Réussi : " + ex.apres);
        if (ex.aussi) { if (ex.aussi.length) md.push("- Avec " + ex.aussi.join(", ") + " : Bon coup aussi. " + ex.idee); md.push("- Coup plus lent : " + D.FAUX_MIEUX + " " + ex.mieux); }
        for (const u in ex.faux || {}) md.push("- " + (u === "*" ? "Raté" : "Raté avec " + u) + " : " + ex.faux[u]);
        md.push("");
      }
    }
    const B = c.boss; md.push("## " + B.titre, "`" + B.fen.split(" ")[0] + "` niveau " + B.niveau, "", B.intro, "", "Gagné : " + B.gagne, "");
    if (sf) sf.fermer(); sf = await neuf();
    if (!sans) { const e = await sf.evaluer(B.fen, 24); T(c.id + " boss gagnant", e.cp >= 400, e.cp); if (c.num === 17) T("boss 17 gagne (table exacte)", krkp.coups(B.fen).some(x => x[1])); console.log(c.num + " boss : " + (e.mate ? "mat " + e.mate : e.cp)); }
  }
  md.push("# Badges proposés", ...D.badges.map(b => "- **" + b.titre + "** : " + b.cond), "");
  const tout = md.join("\n");
  T("pas de tic", !/[·•—]/.test(tout));
  T("tutoiement", !/\b(vous|votre|vos)\b/i.test(tout));
  fs.writeFileSync(path.join(__dirname, "relecture.md"), tout);
  console.log(ok + " OK, " + ko + " FAIL"); process.exit(ko ? 1 : 0);
})();
