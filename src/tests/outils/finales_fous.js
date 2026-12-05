/* Deux fous contre un roi (2026-12-05, repris de design/apprendre/finales2/fous.js pour le chapitre 35), calcul exact sans moteur d'analyse :
   - cage(fen) : cases que le roi noir peut atteindre si les pieces blanches ne
     bougent pas (comme pour la tour au chapitre 17) ;
   - jugement de chaque coup blanc : pat, fou perdu (attaque par le roi noir
     et pas defendu), sinon taille de la cage apres le coup. */
const path = require("path");
const { Game } = require(path.join(__dirname, "..", "..", "engine.js"));
const lire = f => { const b = {}; f.split(" ")[0].split("/").forEach((l, i) => { let x = 0; for (const c of l) { if (/\d/.test(c)) x += +c; else { b["abcdefgh"[x] + (8 - i)] = c; x++; } } }); return b; };
const xy = s => [s.charCodeAt(0) - 97, +s[1] - 1], nm = (x, y) => x >= 0 && x < 8 && y >= 0 && y < 8 ? "abcdefgh"[x] + (y + 1) : null;
function vues(b, de, sans) {
  const p = b[de].toLowerCase(), [x, y] = xy(de), o = [];
  if (p === "k") { for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) if (i || j) o.push(nm(x + i, y + j)); }
  if (p === "n") for (const [i, j] of [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]]) o.push(nm(x + i, y + j));
  if (p === "p") for (const i of [-1, 1]) o.push(nm(x + i, y + (b[de] === "P" ? 1 : -1)));
  const L = []; if ("rq".includes(p)) L.push([1, 0], [-1, 0], [0, 1], [0, -1]); if ("bq".includes(p)) L.push([1, 1], [1, -1], [-1, 1], [-1, -1]);
  for (const [i, j] of L) for (let a = x + i, c = y + j; nm(a, c); a += i, c += j) { o.push(nm(a, c)); if (b[nm(a, c)] && nm(a, c) !== sans) break; }
  return o.filter(Boolean);
}
/* cases tenues par les Blancs, le roi noir retire (il ne se cache pas derriere lui-meme) */
function tenues(b) { const k = Object.keys(b).find(s => b[s] === "k"), t = new Set(); for (const s in b) if (b[s] === b[s].toUpperCase()) for (const c of vues(b, s, k)) t.add(c); return t; }
function cage(fen) {
  const b = lire(fen), k = Object.keys(b).find(s => b[s] === "k"), t = tenues(b), vu = new Set([k]), q = [k];
  while (q.length) { const c = q.pop(), [x, y] = xy(c); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const d = nm(x + i, y + j); if (!d || vu.has(d) || t.has(d) || (b[d] && b[d] !== b[d].toLowerCase())) continue; vu.add(d); q.push(d); } }
  return vu;
}
function juge(fen) {
  const g = new Game(fen), o = [];
  for (const m of g.moves()) {
    const u = g.uci(m); g.makeMove(m); const f = g.fen(); const n = g.moves().length, ech = g.inCheck(); g.undoMove();
    const b = lire(f), k = Object.keys(b).find(s => b[s] === "k"), t = tenues(b);
    const perdu = Object.keys(b).filter(s => "BN".includes(b[s]) && vues(b, k).includes(s) && !t.has(s));
    o.push({ u, pat: !n && !ech, mat: !n && ech, perdu: perdu.length > 0, cage: cage(f).size });
  }
  return o.sort((a, c) => a.cage - c.cage);
}
module.exports = { cage, juge, lire, vues, tenues };
if (require.main === module) for (const f of process.argv.slice(2)) console.log(f, juge(f).map(x => x.u + ":" + (x.pat ? "PAT" : x.perdu ? "PERD" : x.mat ? "MAT" : x.cage)).join(" "));
