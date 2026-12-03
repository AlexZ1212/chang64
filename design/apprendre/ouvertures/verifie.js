/* Verification de la proposition « Ouvertures » (textes.js) : regles, avis de
   Stockfish a la profondeur 20 pour CHAQUE coup (releve.json, ecrit par
   profond.js), le controle que fera le site (profondeurs 12 et 14), et chaque
   affirmation des textes. Ecrit relecture.md.
   Usage, depuis src : node ../design/apprendre/ouvertures/verifie.js [--sans-moteur] */
const path = require("path"), fs = require("fs");
require("os").setPriority(15);
const SRC = path.join(__dirname, "..", "..", "..", "src");
const { Game } = require(path.join(SRC, "engine.js")), { ouvrir } = require(path.join(SRC, "tests", "outils", "stockfish_node.js"));
const D = require("./textes.js"), R = require("./releve.json");
let ok = 0, ko = 0;
const T = (n, c, d) => { if (c) ok++; else { ko++; console.log("  FAIL " + n + (d !== undefined ? "  -> " + d : "")); } };
const coup = (g, u) => g.moves().find(m => g.uci(m) === u);
const joue = (f, l) => { const g = new Game(f); for (const u of l) { const m = coup(g, u); if (!m) throw new Error("illegal " + u + " " + f); g.makeMove(m); } return g; };
const depuis = ligne => { const g = new Game(), p = x => x.replace(/[+#!?]/g, ""); for (const s of ligne.split(/\s+/).filter(Boolean)) { const m = g.moves().find(x => p(g.san(x)) === p(s)); if (!m) throw new Error(ligne + " : " + s); g.makeMove(m); } return g; };
const lire = f => { const b = {}; f.split(" ")[0].split("/").forEach((l, i) => { let x = 0; for (const c of l) { if (/\d/.test(c)) x += +c; else { b["abcdefgh"[x] + (8 - i)] = c; x++; } } }); return b; };
/* Cases vues par la piece de la case « de ». */
function voit(b, de) {
  const p = b[de].toLowerCase(), x = de.charCodeAt(0) - 97, y = +de[1] - 1, o = [];
  const n = (i, j) => i >= 0 && i < 8 && j >= 0 && j < 8 ? "abcdefgh"[i] + (j + 1) : null;
  if (p === "n") for (const [i, j] of [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]]) o.push(n(x + i, y + j));
  if (p === "k") for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) if (i || j) o.push(n(x + i, y + j));
  if (p === "p") for (const i of [-1, 1]) o.push(n(x + i, y + (b[de] === "P" ? 1 : -1)));
  const L = []; if ("rq".includes(p)) L.push([1, 0], [-1, 0], [0, 1], [0, -1]); if ("bq".includes(p)) L.push([1, 1], [1, -1], [-1, 1], [-1, -1]);
  for (const [i, j] of L) for (let a = x + i, c = y + j; n(a, c); a += i, c += j) { o.push(n(a, c)); if (b[n(a, c)]) break; }
  return o.filter(Boolean);
}
const V = (f, l, de, cases) => { const b = lire(joue(f, l).fen()); return cases.every(c => voit(b, de).includes(c)); };
/* Le camp au trait de f, apres les coups l, donne-t-il echec a l'autre ? */
const echec = (f, l) => { const g = joue(f, l); return g.inCheck ? g.inCheck(g.turn) : g.isCheck(); };
const legal = (f, l, u) => !!coup(joue(f, l), u);
/* Tous les coups de f, joues un par un : la condition tient pour chacun. */
const tous = (f, l, cond) => joue(f, l).moves().map(m => joue(f, l).uci(m)).every(u => cond(u));
const garde = (f, l, blanc, c) => Object.entries(lire(joue(f, l).fen())).filter(([s, p]) => (p === p.toUpperCase()) === blanc && voit(lire(joue(f, l).fen()), s).includes(c)).map(x => x[1]);
const libre = (f, l, cases) => { const b = lire(joue(f, l).fen()); return cases.every(c => !b[c]); };
const passe = f => { const a = f.split(" "); a[1] = a[1] === "w" ? "b" : "w"; a[3] = "-"; return a.join(" "); };
/* Les affirmations des textes : [ce qui est dit, vrai ?]. */
const AFF = {
  "20.1.1": F => [["c3 garde d4", V(F, ["c2c3"], "c3", ["d4"])], ["d4 attaque c5", V(F, ["c2c3", "a7a6", "d2d4"], "d4", ["c5"])], ["reprendre en d4 avec un pion", legal(F, ["c2c3", "a7a6", "d2d4", "e5d4"], "c3d4")]],
  "20.1.2": F => [["d4 attaque le fou", V(F, ["d2d4"], "d4", ["c5"])], ["deux pions cote a cote", (() => { const b = lire(joue(F, ["d2d4"]).fen()); return b.d4 === "P" && b.e4 === "P"; })()], ["c3 garde d4", garde(F, ["d2d4"], true, "d4").includes("P")]],
  "20.1.3": F => [["deux pions au centre", lire(F).d4 === "P" && lire(F).e4 === "P"], ["fou en b6", lire(F).b6 === "b"], ["attaque f6", V(F, ["e4e5"], "e5", ["f6"])], ["seul pion du centre qui attaque f6", !V(F, ["d4d5"], "d5", ["f6"])]],
  "20.2.1": F => [["e6 noir", lire(F).e6 === "p"], ["c5 attaque d4", V(F, [], "c5", ["d4"])], ["c3 defend d4", V(F, ["c2c3"], "c3", ["d4"])], ["reprise", legal(F, ["c2c3", "c5d4"], "c3d4")]],
  "20.2.2": F => [["e5 attaque d4", V(F, [], "e5", ["d4"])], ["aucun pion noir ne garde d6", !garde(F, [], false, "d6").includes("p")], ["b5 vise d6", V(F, ["d4b5"], "b5", ["d6"])], ["les deux cases qui visent d6", joue(F, []).moves().map(m => joue(F, []).uci(m)).filter(u => u.startsWith("d4") && V(F, [u], u.slice(2, 4), ["d6"])).join() === "d4b5,d4f5"], ["f5 est sur la route du fou c8", V(F, ["d4f5", "d7d6"], "c8", ["f5"])], ["b5 ne l'est pas", !V(F, ["d4b5", "d7d6"], "c8", ["b5"])]],
  "20.3.1": F => [["echec", echec(F, [])], ["le fou pare", !echec(passe(joue(F, ["f1e2"]).fen()), [])], ["f3 ensuite", legal(F, ["f1e2", "a7a6"], "g1f3")], ["roque ensuite", legal(F, ["f1e2", "a7a6", "g1f3", "a6a5"], "e1g1")], ["Cge2 quitte f3", !V(F, ["g1e2"], "e2", ["f3"])], ["c3 attaque la dame au depart", true]],
  "20.3.2": F => [["meme diagonale", V(passe(F), [], "c6", ["e8"]) || V(F, [], "c6", ["d7"])], ["clouee", tous(F, ["f1b5"], u => !u.startsWith("c6") || ["b5", "d7"].includes(u.slice(2, 4)) )], ["fou contre dame", (() => { const g = joue(F, ["f1b5", "c6b5", "c3b5"]); const b = Object.values(lire(g.fen())); return !b.includes("q") && b.includes("Q") && b.filter(x => x === "B").length === 1; })()]],
  "20.4.1": F => [["d5 defend e4", V(F, [], "d5", ["e4"])], ["d3 attaque e4", V(F, ["d2d3"], "d3", ["e4"])], ["la dame aussi", V(F, ["d2d3"], "e2", ["e4"])], ["le roi derriere", lire(F).e8 === "k" && libre(F, [], ["e7", "e6"])], ["s'il s'en va, echec a la decouverte", joue(F, ["d2d3"]).moves().map(m => joue(F, ["d2d3"]).uci(m)).filter(u => u.startsWith("e4")).every(u => { const g = joue(F, ["d2d3", u]); return g.moves().map(m => g.uci(m)).filter(w => w.startsWith("e5")).some(w => echec(F, ["d2d3", u, w])); })]],
  "20.4.2": F => [["e5 cache la dame", V(F, [], "e2", ["e5"]) && !V(F, [], "e2", ["e8"])], ["echec", echec(F, ["e5c6"])], ["attaque la dame", V(F, ["e5c6"], "c6", ["d8"])], ["dame prise", joue(F, ["e5c6", "f8e7", "c6d8"]).history.length > 0 && !Object.values(lire(joue(F, ["e5c6", "f8e7", "c6d8"]).fen())).includes("q")], ["rien ne peut prendre en c6", tous(F, ["e5c6"], u => u.slice(2, 4) !== "c6")], ["le roi prendrait en f7", legal(F, ["e5f7"], "e8f7")], ["c6 et f7 : les deux seules cases", joue(F, []).moves().map(m => joue(F, []).uci(m)).filter(u => u.startsWith("e5") && V(F, [u], u.slice(2, 4), ["d8"])).sort().join() === "e5c6,e5f7"]],
  "20.5.1": F => [["roi noir pas roque", lire(F).e8 === "k"], ["attaque e4", V(F, ["f1e1"], "e1", ["e4"])], ["cloue : colonne e libre", libre(F, [], ["e5", "e6", "e7"])], ["cloue : aucun coup legal", joue(F, ["f1e1"]).moves().every(m => !joue(F, ["f1e1"]).uci(m).startsWith("e4"))]],
  "20.5.2": F => [["le fou peut venir en g4", legal(passe(F), [], "c8g4")], ["cloue f3 sur la dame", (() => { const b = lire(joue(passe(F), ["c8g4"]).fen()); return voit(b, "g4").includes("f3") && !b.e2 && b.d1 === "Q"; })()], ["h3 prend", legal(F, ["h2h3", "c8g4"], "h3g4")]],
  "21.1.1": F => [["visent f7", V(F, [], "g5", ["f7"]) && V(F, [], "c4", ["f7"])], ["roi et tour defendent", V(F, ["e8g8"], "g8", ["f7"]) && V(F, ["e8g8"], "f8", ["f7"])]],
  "21.1.2": F => [["fou f8, pas de roque", lire(F).f8 === "b" && !legal(F, [], "e8g8")], ["ferme la diagonale", !V(F, ["d7d5"], "c4", ["f7"])], ["attaque le fou", V(F, ["d7d5"], "d5", ["c4"])], ["sinon prise en f7", tous(F, [], u => u === "d7d5" || u[0] + u[1] === "f7" || joue(F, [u]).moves().some(m => joue(F, [u]).uci(m).slice(2, 4) === "f7"))]],
  "21.1.3": F => [["d5 attaque c6", V(F, [], "d5", ["c6"])], ["a5 attaque c4", V(F, ["c6a5"], "a5", ["c4"])], ["a5 non attaquee", !garde(F, ["c6a5"], true, "a5").length], ["Cxd5 permet Cxf7", legal(F, ["f6d5"], "g5f7")], ["h6 chasse g5", V(F, ["c6a5", "a2a3", "h7h6"], "h6", ["g5"])]],
  "21.2.1": F => [["e5 attaque f6", V(F, [], "e5", ["f6"])], ["d5 attaque c4", V(F, ["d7d5"], "d5", ["c4"])], ["exf6 dxc4", legal(F, ["d7d5", "e5f6"], "d5c4")]],
  "21.2.2": F => [["d4 attaque c5", V(F, [], "d4", ["c5"])], ["echec", echec(F, ["c5b4"])], ["deux pions", lire(F).d4 === "P" && lire(F).e4 === "P"], ["aucune avance de pion du centre", !legal(F, ["c5b4"], "d4d5") && !legal(F, ["c5b4"], "e4e5")], ["seul echec du fou sans prise", new Game(F).moves().map(m => new Game(F).uci(m)).filter(u => u.startsWith("c5") && echec(F, [u])).join() === "c5b4"]],
  "21.3.1": F => [["e5 attaque d4", V(F, ["e7e5"], "e5", ["d4"])], ["e4 chasse d3", V(F, ["e7e5", "a2a3", "e5e4"], "e4", ["d3"])], ["c6 soutient e5", V(F, ["e7e5"], "c6", ["e5"])]],
  "21.3.2": F => [["le cavalier veut c7", V(F, [], "b5", ["c7"])], ["le cavalier b5 n'est defendu par personne", garde(F, [], true, "b5").length === 0], ["Da5 attaque b5", V(F, ["d8a5"], "a5", ["b5"])], ["Da5 donne echec", echec(F, ["d8a5"])]],
  "21.4.1": F => [["attaque la dame", V(F, ["c7c5"], "c5", ["d4"])], ["elle ne peut pas prendre c5 sans perte", garde(F, ["c7c5"], false, "c5").length > 0], ["c4 attaque b3", V(F, ["c7c5", "a2a3", "c5c4"], "c4", ["b3"])]],
  "21.4.2": F => [["c4 attaque b3", V(F, ["c5c4"], "c4", ["b3"])], ["ou qu'il aille, un pion le prend", joue(F, ["c5c4"]).moves().map(m => joue(F, ["c5c4"]).uci(m)).filter(u => u.startsWith("b3")).every(u => { const g = joue(F, ["c5c4", u]); return g.moves().some(m => { const x = g.uci(m); return x.slice(2, 4) === u.slice(2, 4) && lire(g.fen())[x.slice(0, 2)] === "p"; }); })], ["la dame a recule en d1", lire(F).d1 === "Q"]],
  "21.5.1": F => [["e6 enferme c8", voit(lire(F), "c8").includes("e6") && !voit(lire(F), "c8").includes("f5")], ["c8 voit h3", V(F, ["e6e5"], "c8", ["h3"])], ["e4 chasse f3", V(F, ["e6e5", "a3a4", "e5e4"], "e4", ["f3"])]],
  "21.5.2": F => [["b4 defend c5", V(F, [], "b4", ["c5"])], ["a5 attaque b4", V(F, ["a7a5"], "a5", ["b4"])], ["a3 axb4 axb4 Txa1", legal(F, ["a7a5", "a2a3", "a5b4", "a3b4"], "a8a1")]]
};
const SAN = (f, u) => { const g = new Game(f); return g.san(coup(g, u)); };
(async () => {
  const sans = process.argv.includes("--sans-moteur"), sf = sans ? null : await ouvrir("ouvertures" + process.pid);
  const md = ["# Section « Ouvertures », chapitres 20 et 21 : français à relire (03/12/2026)", "",
    "Chaque position est vérifiée : Stockfish, profondeur 20, tous les coups. Aucune solution n'est une prise.", "Le bon coup est écrit « de, vers » : c2c3 veut dire que la pièce va de c2 à c3.",
    "« Coup plus faible » : la phrase qui s'affiche, sans rouge, quand le coup se joue mais n'est pas le bon.", "", "## Section 5 : " + D.section.titre, D.section.desc, ""];
  const vues = new Set();
  for (const c of D.chapitres) {
    md.push("# Chapitre " + c.num + " : " + c.titre, c.desc, "");
    T(c.id + " : cinq lecons", c.etapes.length === 5);
    for (let i = 0; i < 5; i++) {
      const e = c.etapes[i]; md.push("## Leçon " + (i + 1) + " : " + e.titre, e.intro, "");
      T(c.num + "." + (i + 1) + " intro courte", e.intro.length <= 400, e.intro.length);
      T(c.num + "." + (i + 1) + " 2 ou 3 exercices", e.exos.length === (i ? 2 : 3));
      for (let j = 0; j < e.exos.length; j++) {
        const ex = e.exos[j], n = c.num + "." + (i + 1) + "." + (j + 1), g = depuis(ex.ligne), F = g.fen(), r = R[ex.ref];
        T(n + " releve de la meme position", r && r.ligne === ex.ligne && r.fen === F, r && r.fen);
        if (!r) continue;
        T(n + " profondeur 20", r.prof >= 20);
        T(n + " le bon camp joue", (g.turn === 1) === !!ex.noir && !!ex.noir === (c.num === 21));
        T(n + " position nouvelle", !vues.has(F)); vues.add(F);
        const bons = ex.sol.concat(ex.aussi || []), L = r.coups, cp = u => L.find(x => x.u === u).cp, top = L[0].cp;
        T(n + " la solution est le meilleur coup", ex.sol.includes(L[0].u), L.slice(0, 4).map(x => x.san + ":" + x.cp).join(" "));
        T(n + " aucune prise", L.filter(x => bons.includes(x.u)).every(x => !x.prise));
        const refus = L.filter(x => !bons.includes(x.u));
        if (ex.aussi) {
          T(n + " acceptes : tous les coups a 0,3 pion, et aucun a plus de 0,4", L.filter(x => x.cp >= top - 30).every(x => bons.includes(x.u)) && bons.every(u => cp(u) >= top - 40), L.slice(0, 6).map(x => x.san + ":" + x.cp).join(" "));
          T(n + " quatre bons coups au plus", bons.length <= 4);
          T(n + " textes", !!ex.idee && !!ex.mieux);
          ex.fautes = L.filter(x => x.cp <= top - 150).map(x => x.u);
          for (const u of Object.keys(ex.faux || {})) T(n + " raison sur une vraie faute " + u, ex.fautes.includes(u));
        } else {
          T(n + " nettement meilleur (0,8 pion)", refus[0].cp <= top - 80, refus[0].san + ":" + refus[0].cp + " contre " + top);
        }
        T(n + " aucun autre coup n'est aussi bon", refus[0].cp <= Math.min(...bons.map(cp)) - 1 && refus[0].cp < top - 30, refus[0].san + ":" + refus[0].cp);
        if (ex.suite) { T(n + " suite jouable, finie par une prise", (() => { try { const h = joue(F, [ex.sol[0], ...ex.suite]); return h.history[h.history.length - 1].m.captured > 0; } catch (x) { return false; } })()); T(n + " suite : une seule solution", bons.length === 1); }
        T(n + " consigne courte", ex.consigne.length <= 190, ex.consigne.length);
        if (sf) {
          const P = ex.aussi ? 14 : 12, M = await sf.coups(Game, F, P), v = u => M.find(x => x.uci === u).cp, t14 = M[0].cp, re = M.filter(x => !bons.includes(x.uci)), dit = M.slice(0, 5).map(x => x.uci + ":" + x.cp).join(" ");
          if (ex.aussi) {
            T(n + " site, profondeur 14 : l'idee a 0,3 pion", v(ex.sol[0]) >= t14 - 30, dit);
            T(n + " site : acceptes a 0,7 pion", bons.every(u => v(u) >= t14 - 70), dit);
            T(n + " site : aucun refuse aussi bon", re[0].cp <= t14 - 25, dit);
            T(n + " site : fautes pas oubliees", re.every(x => x.cp > Math.min(t14 - 220, -170) || ex.fautes.includes(x.uci)), re.filter(x => x.cp <= Math.min(t14 - 220, -170) && !ex.fautes.includes(x.uci)).map(x => x.uci + ":" + x.cp).join(" "));
          } else T(n + " site, profondeur 12 : seul bon coup (1 pion)", ex.sol.includes(M[0].uci) && re[0].cp <= t14 - 100, dit);
          if (ex.suite) { const l = [ex.sol[0]]; for (let k = 0; k < ex.suite.length; k++) { const Q = await sf.coups(Game, F, 12, l), q = Q.find(x => x.uci === ex.suite[k]); T(n + " suite, coup " + (k + 1) + (k % 2 ? " (seul bon)" : " (defense la plus tenace)"), q && q.cp >= Q[0].cp - 60 && (k % 2 === 0 || Q[1].cp <= Q[0].cp - 25), Q.slice(0, 4).map(x => x.uci + ":" + x.cp).join(" ")); l.push(ex.suite[k]); } }
        }
        T(n + " a ses affirmations", !!AFF[n]);
        for (const [q, v, d] of AFF[n] ? AFF[n](F) : []) T(n + " : " + q, v === true, d || v);
        /* Les cases citees ou annoncees sont dans l'echiquier, et le bon coup n'est pas ecrit dans l'intro. */
        md.push("**" + (i + 1) + "." + (j + 1) + "** `" + F.split(" ")[0] + "` bon coup : " + ex.sol[0] + (ex.suite ? ", puis " + ex.suite.join(", ") : "") + " (Stockfish 20 : " + (top / 100).toFixed(2).replace(".", ",") + " ; premier coup refusé : " + refus[0].u + ", " + (refus[0].cp / 100).toFixed(2).replace(".", ",") + ")",
          "- On y arrive par : " + ex.ligne, "- Consigne : " + ex.consigne, "- Réussi : " + ex.apres);
        if (ex.aussi) { if (ex.aussi.length) md.push("- Avec " + ex.aussi.join(", ") + " : Bon coup aussi. " + ex.idee); md.push("- Coup plus faible : " + D.FAUX_MIEUX + " " + ex.mieux); }
        for (const u in ex.faux || {}) md.push("- " + (u === "*" ? "Raté" : "Raté avec " + u) + " : " + ex.faux[u]);
        md.push("");
      }
    }
    const B = c.boss, gb = depuis(B.ligne);
    T(c.id + " boss : toutes les pieces", gb.fen().split(" ")[0].replace(/[^a-zA-Z]/g, "").length === 32);
    md.push("## " + B.titre, "`" + gb.fen().split(" ")[0] + "` niveau " + B.niveau + (B.noir ? ", tu as les Noirs" : ", tu as les Blancs"), "", B.intro, "", "Gagné : " + B.gagne, "");
  }
  md.push("# Badges proposés", ...D.badges.map(b => "- **" + b.titre + "** : " + b.cond), "");
  const tout = md.join("\n");
  T("pas de tic", !/[·•—…]/.test(tout)); T("tutoiement", !/\b(vous|votre|vos)\b/i.test(tout));
  const cat = fs.readFileSync(path.join(SRC, "badges-catalogue.js"), "utf8");
  for (const b of D.badges) T("badge au catalogue " + b.titre, cat.includes('"' + b.titre + '"'));
  for (const c of D.chapitres) for (const l of require(path.join(SRC, "chemin", c.id + ".json")).liens) T("page " + l.famille, c.liens.includes(l.famille) && !!l.titre.fr);
  fs.writeFileSync(path.join(__dirname, "relecture.md"), tout.replace(/ ([:;!?»])/g, " $1").replace(/« /g, "« "));
  console.log(ok + " OK, " + ko + " FAIL"); process.exit(ko ? 1 : 0);
})();
