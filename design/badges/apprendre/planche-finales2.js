/* Planche des 5 medailles de la section Finales avancees (2026-12-05), a
   montrer a Alexandre avant de les mettre au catalogue. Meme rendu que
   planche-defendre.js (fonction medaille recopiee). Les pieces viennent de
   src/pieces_browser.js comme dans symboles.js (P) ; les petits signes
   (ancre, mur fendu, panneau stop, diamant) sont dessines a la main en aplat :
   aucun n'existe au catalogue ni chez les autres sections.
   Usage : node design/badges/apprendre/planche-finales2.js
   -> planche-finales2.html et planche-finales2-symboles.json */
const fs = require("fs"), path = require("path"), vm = require("vm");
const RACINE = path.join(__dirname, "..", "..", "..");
const ctx = {}; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(RACINE, "src/pieces_browser.js"), "utf8").replace(/^const PIECES=/m, "PIECES="), ctx);
const { TRAIT } = require("../contours.js");
const formes = l => l.map(f => {
  const a = Object.entries(f).filter(([k]) => !["t", "fixe", "sw"].includes(k)).map(([k, v]) => `${k}="${v}"`).join(" ");
  return f.fixe ? `<${f.t || "path"} ${a} style="fill:var(--oeil);stroke:none"/>` : `<${f.t || "path"} ${a}/>`;
}).join("");
const P = (l, tr = "") => `<g fill="currentColor"${TRAIT} transform="${tr} translate(-24 -24) scale(1.0667)">${formes(ctx.PIECES[l])}</g>`;
const G = "translate(-5.5 5.5) scale(.82)";
const A = corps => `<g data-accent="1"><g fill="currentColor" transform="translate(14.5 -14.5) scale(.5)">${corps}</g></g>`;
const CREUX = 'style="fill:var(--oeil);stroke:none"';
/* Dessins faits main, repere -24..24 */
const ANCRE = `<path fill-rule="evenodd" d="M0 -23a6 6 0 1 1 0 12a6 6 0 1 1 0-12zM0 -20a3 3 0 1 0 0 6a3 3 0 1 0 0-6z"/><rect x="-2.6" y="-12" width="5.2" height="31" rx="1.5"/><rect x="-11" y="-8" width="22" height="4.6" rx="2.3"/><path d="M-19.5 3A19.5 19.5 0 0 0 19.5 3L14.5 3A14.5 14.5 0 0 1 -14.5 3Z"/><path d="M-23 7L-17 -2L-12 8Z"/><path d="M23 7L17 -2L12 8Z"/>`;
const MUR = [[-21, -16, 19, 9], [0, -16, 21, 9], [-21, -4, 9, 9], [-10, -4, 20, 9], [12, -4, 9, 9], [-21, 8, 19, 9], [0, 8, 21, 9]].map(([x, y, w, h]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="1"/>`).join("")
  + `<path ${CREUX} d="M1 -18L-4 -6L3 -1L-3 9L2 18L5.5 18L1 9L7 -1L0.5 -6L5 -18Z"/>`;
const oct = r => Array.from({ length: 8 }, (_, k) => { const a = (22.5 + 45 * k) * Math.PI / 180; return (r * Math.cos(a)).toFixed(2) + " " + (r * Math.sin(a)).toFixed(2); }).join("L");
const STOP = `<path d="M${oct(17)}Z" transform="translate(3 -3)"/><rect ${CREUX} x="-7" y="-6" width="20" height="6" rx="1.5"/>`;
const DIAMANT = `<path d="M-20 -6L-12 -17L12 -17L20 -6L0 20Z"/><rect ${CREUX} x="-19" y="-7.2" width="38" height="2.2"/><path ${CREUX} d="M-7.5 -5L-0.8 15L-4.2 -5Z"/><path ${CREUX} d="M7.5 -5L0.8 15L4.2 -5Z"/><path ${CREUX} d="M-12.5 -16.5L-9.5 -16.5L-6.5 -7.2L-9.5 -7.2Z"/><path ${CREUX} d="M12.5 -16.5L9.5 -16.5L6.5 -7.2L9.5 -7.2Z"/>`;
const S = {
  ch_tours: { s: P("r", G) + A(ANCRE), m: "argent" },
  ch_pionpasse: { s: P("p", G) + A(MUR), m: "argent" },
  ch_damepion: { s: P("q", G) + A(STOP), m: "or" },
  ch_matsrares: { s: P("n", G) + A(DIAMANT), m: "or" },
  finales5_fini: { s: P("b", "translate(-10.5 2) scale(.7)") + P("b", "translate(10.5 2) scale(.7)"), m: "or" }
};
fs.writeFileSync(path.join(__dirname, "planche-finales2-symboles.json"), JSON.stringify(S, null, 1));
const METAUX = {
  argent: { face: ["#FFFFFF", "#C9CFCC", "#7E8784"], tranche: ["#E4E8E6", "#5E6765"], grave: "#2F3634" },
  or: { face: ["#FFF0C2", "#E9B44C", "#9C6512"], tranche: ["#F6CF77", "#7A4C0C"], grave: "#4E3104" }
};
let n = 0;
function medaille(sym, metal) {
  const m = METAUX[metal], i = "m" + (++n);
  return `<svg class="medaille" viewBox="-60 -60 120 120" aria-hidden="true"><defs>
<radialGradient id="${i}f" cx="35%" cy="28%" r="80%"><stop offset="0" stop-color="${m.face[0]}"/><stop offset=".45" stop-color="${m.face[1]}"/><stop offset="1" stop-color="${m.face[2]}"/></radialGradient>
<linearGradient id="${i}t" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${m.tranche[0]}"/><stop offset="1" stop-color="${m.tranche[1]}"/></linearGradient>
<mask id="${i}m" maskUnits="userSpaceOnUse" x="-60" y="-60" width="120" height="120"><g transform="scale(1.45)" style="color:#fff;--oeil:#000">${sym}</g></mask></defs>
<circle r="56" cy="3" fill="rgba(0,0,0,.45)"/><circle r="55" fill="url(#${i}t)"/><circle r="47" fill="url(#${i}f)"/>
<circle r="43" fill="none" stroke="${m.grave}" stroke-opacity=".35" stroke-width="1"/><circle r="47" fill="none" stroke="#000" stroke-opacity=".25" stroke-width="1.2"/>
<rect x="-60" y="-60" width="120" height="120" transform="translate(0 .9)" fill="#fff" opacity=".45" mask="url(#${i}m)"/>
<rect x="-60" y="-60" width="120" height="120" fill="${m.grave}" mask="url(#${i}m)"/></svg>`;
}
const D = require("../../apprendre/finales2/textes.js");
const carte = b => `<article><div class="m">${medaille(S[b.id].s, S[b.id].m)}</div><div><h2>${b.titre}</h2><p class="c">${b.cond}</p><p class="s">Médaille ${S[b.id].m} : ${b.dessin}</p><p>${b.texte}</p></div></article>`;
const html = `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Médailles Finales avancées</title>
<style>body{margin:0;background:#0F1414;color:#EAECEA;font:15px/1.45 system-ui,sans-serif;padding:16px}h1{font:600 20px Georgia,serif;margin:0 0 12px}
article{display:flex;gap:14px;align-items:flex-start;background:#171E1F;border:1px solid rgba(234,236,234,.12);border-radius:12px;padding:12px;margin-bottom:10px;max-width:640px}
.m{flex:none;width:92px;height:92px}.medaille{width:92px;height:92px}h2{font:600 17px Georgia,serif;margin:0 0 2px}p{margin:4px 0}.c{color:#DDAE95;font-size:13px}.s{color:#96A5A5;font-size:13px}</style></head><body><h1>Section Finales avancées : 5 nouveaux badges</h1>
${D.badges.map(carte).join("")}
</body></html>`;
const ins = h => h.replace(/« /g, "« ").replace(/ ([»:;!?])/g, " $1");
fs.writeFileSync(path.join(__dirname, "planche-finales2.html"), ins(html));
console.log("planche-finales2.html");
