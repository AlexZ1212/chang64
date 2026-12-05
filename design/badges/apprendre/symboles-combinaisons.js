/* Symboles des 4 medailles de la section Combinaisons (2026-12-05), sans
   telecharger Phosphor : chaque dessin reprend une piece d'Alexandre et un picto
   DEJA extraits dans ../symboles.json, dans une combinaison qui n'existe nulle part
   (catalogue et sessions voisines verifies). Ecrit symboles-combinaisons.json.
   A la mise au catalogue : reporter dans symboles.js sous la forme indiquee. */
const fs = require("fs"), path = require("path"), S = require("../symboles.json");
/* Le groupe <g ...> qui commence a i, jusqu'a sa balise fermante. */
function groupe(s, i) { let n = 0, j = i; const re = /<g[\s>]|<\/g>/g; re.lastIndex = i; let m; while ((m = re.exec(s))) { n += m[0] === "</g>" ? -1 : 1; if (!n) return [i, m.index + 4]; } throw new Error("groupe"); }
const sansAccent = id => { const s = S[id].s, i = s.indexOf('<g data-accent="1"'); const [a, b] = groupe(s, i); return [s.slice(0, a), s.slice(b)]; };
const corps = id => { const s = S[id].s, m = s.match(/scale\(\.1875\)">([\s\S]*?)<\/g>/); return m[1]; };
const accent = id => `<g data-accent="1"><g fill="currentColor" transform="translate(14.5 -14.5) scale(.5) translate(-24 -24) scale(.1875)">${corps(id)}</g></g>`;
const avec = (base, acc) => { const [a, b] = sansAccent(base); return a + accent(acc) + b; };
const N = {
  ch_attirer: [avec("solved_250", "ouv_legal"), "argent"],          /* tour (comme P("r", G)) + cadeau : P("r", G) + A("gift") */
  ch_tourner: [avec("solved_250", "sprint_20"), "or"],                /* tour + pales : P("r", G) + A("fan") */
  ch_bout: [avec("ouv_italienne", "theme_mate_in_one_100"), "or"], /* fou + jumelles : P("b", G) + A("binoculars") */
  combinaisons_fini: [avec("total_200", "theme_deflection_100"), "or"] /* cavalier + baguette : P("n", G) + A("magic-wand") */
};
const o = {}; for (const k in N) o[k] = { s: N[k][0], m: N[k][1] };
fs.writeFileSync(path.join(__dirname, "symboles-combinaisons.json"), JSON.stringify(o));
console.log(Object.keys(o).join(" "));
