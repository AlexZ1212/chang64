/* Planche des 4 medailles de la section Finales (2026-12-02), a montrer a
   Alexandre avant de les mettre au catalogue. Meme rendu que planche.js
   (fonction medaille recopiee), symboles de ../symboles.json.
   Usage : node design/badges/apprendre/planche-finales.js -> planche-finales.html */
const fs = require("fs"), path = require("path");
const S = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "symboles.json"), "utf8"));
const METAUX = {
  bronze: { face: ["#F0B98C", "#C07A47", "#7A4321"], tranche: ["#D99566", "#6A381A"], grave: "#4A2410" },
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
const B = [
 [
  "ch_mattour",
  "La bonne distance",
  "Finir les leçons du chapitre 17 : Mater avec une tour",
  "une tour et une règle",
  "Une tour travaille mieux de loin : le roi adverse ne peut pas l'attaquer. Ton roi, lui, doit venir tout près."
 ],
 [
  "ch_roipions",
  "Pion d'avenir",
  "Finir les leçons du chapitre 18 : Le roi et ses pions",
  "un pion et une jeune pousse",
  "Au début de la partie, le pion est la plus petite pièce. En finale, c'est souvent lui qui décide : chacun peut devenir une dame."
 ],
 [
  "ch_contrepion",
  "Fin de course",
  "Finir les leçons du chapitre 19 : Une pièce contre un pion",
  "un fou et une main levée",
  "Un pion qui court vers la dame peut valoir toute une partie. Tu sais maintenant l'arrêter avec un fou, un cavalier ou une tour."
 ],
 [
  "finales_fini",
  "Finaliste",
  "Finir les leçons des trois chapitres de finales",
  "un roi et un pion",
  "Toute la section Finales est faite. Le champion du monde José Raúl Capablanca conseillait d'étudier les finales avant tout le reste."
 ]
];
const AVANT = [];
const metal = id => S[id].m;
const carte = (id, nom, cond, sym, txt) => `<article><div class="m">${medaille(S[id].s, metal(id))}</div><div><h2>${nom}</h2><p class="c">${cond}</p>${sym ? `<p class="s">Médaille ${metal(id)} : ${sym}</p>` : ""}<p>${txt}</p></div></article>`;
const html = `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Médailles Finales</title>
<style>body{margin:0;background:#0F1414;color:#EAECEA;font:15px/1.45 system-ui,sans-serif;padding:16px}h1{font:600 20px Georgia,serif;margin:0 0 12px}
article{display:flex;gap:14px;align-items:flex-start;background:#171E1F;border:1px solid rgba(234,236,234,.12);border-radius:12px;padding:12px;margin-bottom:10px;max-width:640px}
.m{flex:none;width:92px;height:92px}.medaille{width:92px;height:92px}h2{font:600 17px Georgia,serif;margin:0 0 2px}p{margin:4px 0}.c{color:#DDAE95;font-size:13px}.s{color:#96A5A5;font-size:13px}
h1.b{margin-top:22px}</style></head><body><h1>Section Finales : 4 nouveaux badges</h1>
${B.map(b => carte(...b)).join("")}
${AVANT.map(([id, nom, cond, txt]) => carte(id, nom, cond, "", txt)).join("")}
</body></html>`;
/* Espaces insecables, comme sur le site (ponct) : jamais « : ; ! ? » seul en debut de ligne. */
const ins = h => h.replace(/« /g, "« ").replace(/ ([»:;!?])/g, " $1");
fs.writeFileSync(path.join(__dirname, "planche-finales.html"), ins(html));
console.log("planche-finales.html");
