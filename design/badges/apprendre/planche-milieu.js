/* Planche des 5 medailles de la section Milieu de partie (2026-12-05), a montrer a
   Alexandre avant de les mettre au catalogue. Meme rendu que planche.js
   (fonction medaille recopiee), symboles de ../symboles.json.
   Usage : node design/badges/apprendre/planche-milieu.js -> planche-milieu.html */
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
 ["ch_attaque", "À l'assaut", "Finir les leçons du chapitre 28 : Attaquer le roi", "un roi et une cible", "Tu sais amener tes pièces et tes pions contre le roi qui a roqué."],
 ["ch_bonnespieces", "Bien outillé", "Finir les leçons du chapitre 29 : Bonnes et mauvaises pièces", "un fou et une clé à molette", "Un fou gêné par ses pions, un cavalier qu'aucun pion ne chasse : tu sais voir quelle pièce est bonne."],
 ["ch_faiblesses", "Point faible", "Finir les leçons du chapitre 30 : Les faiblesses", "un pion et un pansement", "Pion isolé, pions doublés, pion resté en arrière : tu les repères, et tu les vises."],
 ["ch_prophylaxie", "Pas par là", "Finir les leçons du chapitre 31 : Zugzwang et prophylaxie", "un cavalier et un sens interdit", "Avant ton plan, tu empêches celui de l'adversaire. Ce mot savant, prophylaxie, veut dire précaution."],
 ["milieu_fini", "Bâtisseur", "Finir les leçons des quatre chapitres de Milieu de partie", "un marteau", "Toute la section Milieu de partie est faite. Tu sais construire une partie, pièce par pièce."]
];
const AVANT = [];
const metal = id => S[id].m;
const carte = (id, nom, cond, sym, txt) => `<article><div class="m">${medaille(S[id].s, metal(id))}</div><div><h2>${nom}</h2><p class="c">${cond}</p>${sym ? `<p class="s">Médaille ${metal(id)} : ${sym}</p>` : ""}<p>${txt}</p></div></article>`;
const html = `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Médailles Milieu de partie</title>
<style>body{margin:0;background:#0F1414;color:#EAECEA;font:15px/1.45 system-ui,sans-serif;padding:16px}h1{font:600 20px Georgia,serif;margin:0 0 12px}
article{display:flex;gap:14px;align-items:flex-start;background:#171E1F;border:1px solid rgba(234,236,234,.12);border-radius:12px;padding:12px;margin-bottom:10px;max-width:640px}
.m{flex:none;width:92px;height:92px}.medaille{width:92px;height:92px}h2{font:600 17px Georgia,serif;margin:0 0 2px}p{margin:4px 0}.c{color:#DDAE95;font-size:13px}.s{color:#96A5A5;font-size:13px}
h1.b{margin-top:22px}</style></head><body><h1>Section Milieu de partie : 5 nouveaux badges</h1>
${B.map(b => carte(...b)).join("")}
${AVANT.map(([id, nom, cond, txt]) => carte(id, nom, cond, "", txt)).join("")}
</body></html>`;
/* Espaces insecables, comme sur le site (ponct) : jamais « : ; ! ? » seul en debut de ligne. */
const ins = h => h.replace(/« /g, "« ").replace(/ ([»:;!?])/g, " $1");
fs.writeFileSync(path.join(__dirname, "planche-milieu.html"), ins(html));
console.log("planche-milieu.html");
