/* Symboles des 3 medailles de l'entraineur d'ouvertures (2026-12-06,
   chantier 12), sans telecharger Phosphor : meme methode que
   symboles-combinaisons.js. Chaque dessin reprend une piece d'Alexandre et un
   picto DEJA extraits dans ../symboles.json, dans une combinaison qui n'existe
   nulle part. Ecrit symboles-entraineur.json.
   A la mise au catalogue : reporter dans symboles.js sous la forme indiquee. */
const fs = require("fs"), path = require("path"), S = require("../symboles.json");
function groupe(s, i) { let n = 0; const re = /<g[\s>]|<\/g>/g; re.lastIndex = i; let m; while ((m = re.exec(s))) { n += m[0] === "</g>" ? -1 : 1; if (!n) return [i, m.index + 4]; } throw new Error("groupe"); }
const sansAccent = id => { const s = S[id].s, i = s.indexOf('<g data-accent="1"'); const [a, b] = groupe(s, i); return [s.slice(0, a), s.slice(b)]; };
const corps = id => { const s = S[id].s, m = s.match(/scale\(\.1875\)">([\s\S]*?)<\/g>/); return m[1]; };
const accent = id => `<g data-accent="1"><g fill="currentColor" transform="translate(14.5 -14.5) scale(.5) translate(-24 -24) scale(.1875)">${corps(id)}</g></g>`;
const avec = (base, acc) => { const [a, b] = sansAccent(base); return a + accent(acc) + b; };
const N = {
  rep_1: [avec("solved_500", "err_1"), "bronze"],       /* pion + cerveau : P("p", G) + A("brain") */
  rep_3: [avec("total_200", "jeu_classique"), "argent"], /* cavalier + livres : P("n", G) + A("books") */
  rep_6: [avec("ligue_dame", "debut_fini"), "or"]       /* dame + toque : P("q", G) + A("graduation-cap") */
};
/* Les livres depassaient l'anneau interieur (rayon 43,2 pour 42,5 permis, check_medailles_anneau.js) : un peu plus petit. */
N.rep_3[0] = N.rep_3[0].replace('<g data-cale="1" transform="scale(1.000)', '<g data-cale="1" transform="scale(.970)');
const o = {}; for (const k in N) o[k] = { s: N[k][0], m: N[k][1] };
fs.writeFileSync(path.join(__dirname, "symboles-entraineur.json"), JSON.stringify(o));
console.log(Object.keys(o).join(" "));
