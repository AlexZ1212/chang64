/* Aides communes de la section « Milieu de partie » (2026-12-05) : lecture d'une
   position, cases vues par une piece, pions isoles, doubles, arrieres, cases fortes.
   Tout est vu du cote des Blancs : le joueur a toujours les Blancs. */
const path = require("path"), SRC = path.join(__dirname, "..", "..", "..", "src");
const { Game } = require(path.join(SRC, "engine.js"));
const COL = "abcdefgh";
const lire = f => { const b = {}; f.split(" ")[0].split("/").forEach((l, i) => { let x = 0; for (const c of l) { if (/\d/.test(c)) x += +c; else { b[COL[x] + (8 - i)] = c; x++; } } }); return b; };
const blanc = p => p === p.toUpperCase();
const nom = (i, j) => i >= 0 && i < 8 && j >= 0 && j < 8 ? COL[i] + (j + 1) : null;
const xy = c => [c.charCodeAt(0) - 97, +c[1] - 1];
/* Cases vues (attaquees) par la piece de la case de. */
function voit(b, de) {
  const p = b[de].toLowerCase(), [x, y] = xy(de), o = [];
  if (p === "n") for (const [i, j] of [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]]) o.push(nom(x + i, y + j));
  if (p === "k") for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) if (i || j) o.push(nom(x + i, y + j));
  if (p === "p") for (const i of [-1, 1]) o.push(nom(x + i, y + (b[de] === "P" ? 1 : -1)));
  const L = []; if ("rq".includes(p)) L.push([1, 0], [-1, 0], [0, 1], [0, -1]); if ("bq".includes(p)) L.push([1, 1], [1, -1], [-1, 1], [-1, -1]);
  for (const [i, j] of L) for (let a = x + i, c = y + j; nom(a, c); a += i, c += j) { o.push(nom(a, c)); if (b[nom(a, c)]) break; }
  return o.filter(Boolean);
}
const coup = (g, u) => g.moves().find(m => g.uci(m) === u);
const joue = (f, l) => { const g = new Game(f); for (const u of l || []) { const m = coup(g, u); if (!m) throw new Error("illegal " + u + " " + f); g.makeMove(m); } return g; };
const ucis = (f, l) => { const g = joue(f, l); return g.moves().map(m => g.uci(m)); };
const passe = f => { const a = f.split(" "); a[1] = a[1] === "w" ? "b" : "w"; a[3] = "-"; return a.join(" "); };
const swap = t => t.replace(/[a-zA-Z]/g, c => c === c.toLowerCase() ? c.toUpperCase() : c.toLowerCase());
const mir = u => u.replace(/[1-8]/g, d => 9 - d);
function miroir(f) { const a = f.split(" "); const r = a[2] === "-" ? "-" : swap(a[2]).split("").sort().join(""); return [swap(a[0].split("/").reverse().join("/")), a[1] === "w" ? "b" : "w", r, a[3] === "-" ? "-" : mir(a[3]), "0", "1"].join(" "); }
/* Pieces d'un camp qui attaquent une case (rayons arretes par les pieces). */
const attaquants = (b, estBlanc, c) => Object.keys(b).filter(s => blanc(b[s]) === estBlanc && voit(b, s).includes(c));
const roi = (b, estBlanc) => Object.keys(b).find(s => b[s] === (estBlanc ? "K" : "k"));
/* Le roi et ses huit voisines. */
const zone = c => { const [x, y] = xy(c), o = []; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const n = nom(x + i, y + j); if (n) o.push(n); } return o; };
/* Nombre de pieces blanches (hors roi et pions) qui voient au moins une case de la zone du roi noir. */
const assaillants = b => { const z = zone(roi(b, false)); return Object.keys(b).filter(s => /[NBRQ]/.test(b[s]) && voit(b, s).some(c => z.includes(c))); };
const pions = (b, estBlanc) => Object.keys(b).filter(s => b[s] === (estBlanc ? "P" : "p"));
const colonne = c => c[0];
const voisines = c => [COL[c.charCodeAt(0) - 98], COL[c.charCodeAt(0) - 96]].filter(Boolean);
const isole = (b, c, estBlanc) => !pions(b, estBlanc).some(p => voisines(c).includes(p[0]));
const double = (b, c, estBlanc) => pions(b, estBlanc).filter(p => p[0] === c[0]).length >= 2;
/* Une case ou aucun pion noir ne pourra jamais attaquer : pas de pion noir sur les colonnes voisines, plus haut. */
const horsPionsNoirs = (b, c) => !pions(b, false).some(p => voisines(c).includes(p[0]) && +p[1] > +c[1]);
/* Pion noir arriere : aucun pion noir voisin en arriere ou a sa hauteur pour le proteger en avancant, et la case devant lui vue par un pion blanc. */
const arriere = (b, c) => { const dev = c[0] + (+c[1] - 1); return !isole(b, c, false) && !pions(b, false).some(p => voisines(c).includes(p[0]) && +p[1] >= +c[1]) && pions(b, true).some(p => voit(b, p).includes(dev)); };
/* Coups (pseudo) d'une piece vers des cases non tenues par un pion adverse. */
const mobilite = (b, de) => { const w = blanc(b[de]); return voit(b, de).filter(c => !(b[c] && blanc(b[c]) === w) && !pions(b, !w).some(p => voit(b, p).includes(c))).length; };
const couleur = c => (xy(c)[0] + xy(c)[1]) % 2; /* 0 : case noire */
const prise = (f, u) => !!lire(f)[u.slice(2, 4)] || (lire(f)[u.slice(0, 2)] || "").toLowerCase() === "p" && u[0] !== u[2];
const echec = (f, l) => { const g = joue(f, l); return g.inCheck(g.turn); };
const VAL = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
/* Prises qui gagnent quelque chose pour le camp au trait : {case: {g, de}}. */
function prises(f) {
  const g = new Game(f), b = lire(f), o = {};
  for (const m of g.moves()) {
    const u = g.uci(m), a = u.slice(2, 4); if (!b[a]) continue;
    g.makeMove(m); const rep = g.moves().some(x => g.uci(x).slice(2, 4) === a); g.undoMove();
    const gain = VAL[b[a].toLowerCase()] - (rep ? VAL[b[u.slice(0, 2)].toLowerCase()] : 0);
    if (gain > 0) { const p = o[a]; if (!p || p.g < gain) o[a] = { g: gain, de: u.slice(0, 2) }; }
  }
  return o;
}
const materiel = (b, estBlanc) => Object.values(b).filter(p => blanc(p) === estBlanc).reduce((s, p) => s + VAL[p.toLowerCase()], 0);
module.exports = { Game, SRC, lire, voit, coup, joue, ucis, passe, miroir, mir, attaquants, roi, zone, assaillants, pions, isole, double, horsPionsNoirs, arriere, mobilite, couleur, prise, echec, prises, VAL, materiel, blanc, voisines, xy, nom };
