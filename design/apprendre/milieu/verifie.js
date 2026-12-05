/* Verification de la proposition « Milieu de partie » (textes.js, 2026-12-05) : regles, avis de
   Stockfish a la profondeur 20 pour CHAQUE coup (releve.json, ecrit par profond.js), le
   controle que fera le site (profondeur 14), et chaque affirmation des textes (aff.js).
   Ecrit relecture.md. Usage : node verifie.js [--sans-moteur] */
const path = require("path"), fs = require("fs");
require("os").setPriority(15);
const SRC = path.join(__dirname, "..", "..", "..", "src");
const { Game } = require(path.join(SRC, "engine.js")), { ouvrir } = require(path.join(SRC, "tests", "outils", "stockfish_node.js"));
const D = require("./textes.js"), R = require("./releve.json");
let ok = 0, ko = 0;
const T = (n, c, d) => { if (c) ok++; else { ko++; console.log("  FAIL " + n + (d !== undefined ? "  -> " + d : "")); } };
const coup = (g, u) => g.moves().find(m => g.uci(m) === u);
const joue = (f, l) => { const g = new Game(f); for (const u of l) { const m = coup(g, u); if (!m) throw new Error("illegal " + u + " " + f); g.makeMove(m); } return g; };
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
/* Aides : tous les coups du camp au trait, prises d'une case, menace de mat. */
const ucis = (f, l) => { const g = joue(f, l || []); return g.moves().map(m => g.uci(m)); };
const prend = (f, l, c) => ucis(f, l).filter(u => u.slice(2, 4) === c);
const mate = (f, l) => joue(f, l).isCheckmate();
const pat = (f, l) => { const g = joue(f, l); return !g.moves().length && !g.inCheck(g.turn); };
/* Le camp qui vient de jouer ferait mat tout de suite par u si l'autre passait. */
const menaceMat = (f, l, u) => { const p = passe(joue(f, l).fen()); try { return mate(p, [u]); } catch (x) { return false; } };
const rest = (f, l, c) => lire(joue(f, l).fen())[c];
const bloque = (f, camp) => { const g = new Game(f), b = lire(f); return g.moves().map(m => g.uci(m)).filter(u => b[u.slice(0, 2)] === "K").length === 0; };
const bouge = f => { const b = lire(f); return [...new Set(ucis(f).map(u => b[u.slice(0, 2)]))].join(""); };
const echecs = f => ucis(f).filter(u => echec(f, [u]));
const coupsRoi = (f, l) => ucis(f, l).filter(u => /k/i.test(lire(joue(f, l).fen())[u.slice(0, 2)]));
/* Mat force : apres l, le camp adverse a chaque fois au plus un coup qui prolonge ; n = coups restants. */
const matForce = (f, l, n) => { const g = joue(f, l); if (g.isCheckmate()) return true; if (n <= 0) return false; const R = ucis(f, l); if (!R.length) return false; return R.every(r => ucis(f, [...l, r]).some(u => matForce(f, [...l, r, u], n - 1))); };
/* Les affirmations des textes : [ce qui est dit, vrai ?]. F : la position apres le coup « avant ». */
const AFF = require("./aff.js")({ V, lire, joue, ucis, prend, mate, passe, menaceMat, legal, garde, echec, coupsRoi });
const SAN = (f, u) => { const g = new Game(f); return g.san(coup(g, u)); };
(async () => {
  const sans = process.argv.includes("--sans-moteur"), sf = sans ? null : await ouvrir("milieu" + process.pid);
  const md = ["# Section « Milieu de partie », chapitres 28 à 31 : français à relire (05/12/2026)", "",
    "Chaque position est vérifiée : Stockfish, profondeur 20, tous les coups. Aucune solution n'est une prise.", "Le bon coup est écrit « de, vers » : c2c3 veut dire que la pièce va de c2 à c3.",
    "« Les Noirs jouent d'abord » : leur coup se fait sous les yeux du joueur, puis c'est à lui.", "« Coup plus faible » : la phrase qui s'affiche, sans rouge, quand le coup se joue mais n'est pas le bon.", "", "## Section 8 : " + D.section.titre, D.section.desc, ""];
  const vues = new Set();
  for (const c of D.chapitres) {
    md.push("# Chapitre " + c.num + " : " + c.titre, c.desc, "");
    T(c.id + " : cinq lecons", c.etapes.length === 5);
    for (let i = 0; i < 5; i++) {
      const e = c.etapes[i]; md.push("## Leçon " + (i + 1) + " : " + e.titre, e.intro, "");
      T(c.num + "." + (i + 1) + " intro courte", e.intro.length <= 400, e.intro.length);
      if (!e.exos.length) { md.push("*Exercices à composer après tes réponses.*", ""); continue; }
      T(c.num + "." + (i + 1) + " 2 ou 3 exercices", e.exos.length === (i ? 2 : 3));
      for (let j = 0; j < e.exos.length; j++) {
        const ex = e.exos[j], n = c.num + "." + (i + 1) + "." + (j + 1), g = joue(ex.fen, ex.avant ? [ex.avant] : []), F = g.fen(), r = R[ex.ref];
        T(n + " releve de la meme position", r && r.fen === F, r && r.fen);
        if (!r) continue;
        T(n + " profondeur 20", r.prof >= 20);
        T(n + " les Blancs jouent", F.split(" ")[1] === "w");
        T(n + " position nouvelle", !vues.has(F)); vues.add(F);
        const bons = ex.sol.concat(ex.aussi || []), L = r.coups, cp = u => L.find(x => x.u === u).cp, top = L[0].cp;
        T(n + (ex.aussi ? " la solution a 0,3 pion du meilleur, et le meilleur accepte" : " la solution est le meilleur coup"), ex.aussi ? cp(ex.sol[0]) >= L[0].cp - 30 && (ex.sol.includes(L[0].u) || ex.aussi.includes(L[0].u)) : ex.sol.includes(L[0].u), L.slice(0, 4).map(x => x.san + ":" + x.cp).join(" "));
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
        if (ex.suite) { T(n + " suite jouable", (() => { try { joue(F, [ex.sol[0], ...ex.suite]); return true; } catch (x) { return false; } })());
        if (ex.suitePat) T(n + " suite finie par un pat", pat(F, [ex.sol[0], ...ex.suite]));
        if (ex.suite && !ex.suitePat) T(n + " suite finie par une prise ou un echec", (() => { const l = [ex.sol[0], ...ex.suite], d = l.pop(), f = joue(F, l); return !!lire(f.fen())[d.slice(2, 4)] || echec(F, [...l, d]); })());
        if (ex.suite) T(n + " suite : une seule solution", bons.length === 1); }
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
          ...(ex.avant ? ["- Les Noirs jouent d'abord : " + ex.avant] : []), "- Consigne : " + ex.consigne, "- Réussi : " + ex.apres);
        if (ex.aussi) { if (ex.aussi.length) md.push("- Avec " + ex.aussi.join(", ") + " : Bon coup aussi. " + ex.idee); md.push("- Coup plus faible : " + D.FAUX_MIEUX + " " + ex.mieux); }
        for (const u in ex.faux || {}) md.push("- " + (u === "*" ? "Raté" : "Raté avec " + u) + " : " + ex.faux[u]);
        md.push("");
      }
    }
    if (!c.boss) { md.push("## Le boss", "*À régler après tes réponses (QCM 4).*", ""); continue; }
    const B = c.boss, gb = new Game(B.fen);
    T(c.id + " boss : pieces", gb.moves().length > 15);
    md.push("## " + B.titre, "`" + gb.fen().split(" ")[0] + "` niveau " + B.niveau + (B.noir ? ", tu as les Noirs" : ", tu as les Blancs"), "", B.intro, "", "Gagné : " + B.gagne, "");
  }
  md.push("# Badges proposés", ...D.badges.map(b => "- **" + b.titre + "** : " + b.cond + " (médaille " + b.metal + " : " + b.dessin + ")"), "");
  const tout = md.join("\n");
  T("pas de tic", !/[·•—…]/.test(tout)); T("tutoiement", !/\b(vous|votre|vos)\b/i.test(tout));
  const cat = fs.readFileSync(path.join(SRC, "badges-catalogue.js"), "utf8");
  for (const b of D.badges) T("badge nouveau " + b.titre, !cat.includes('"' + b.titre + '"'));
  fs.writeFileSync(path.join(__dirname, "relecture.md"), tout.replace(/ ([:;!?»])/g, " $1").replace(/« /g, "« "));
  console.log(ok + " OK, " + ko + " FAIL"); process.exit(ko ? 1 : 0);
})();
