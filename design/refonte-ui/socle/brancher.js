#!/usr/bin/env node
/* Refonte UI, etape 5 : le socle, branche SANS changement visible.

   node brancher.js            ecrit src/template.html
   node brancher.js --essai    compte seulement, n'ecrit rien

   Le script remplace, dans le bloc <style> de src/template.html, des valeurs
   ecrites en dur par des variables de MEME valeur. Rien d'autre ne bouge :
   - les commentaires, les regles @font-face et les url() ne sont pas lus ;
   - seules les valeurs exactement egales a un cran de l'echelle sont
     branchees ; les autres restent en dur (elles sont la liste de travail des
     lots suivants, ou un changement se montrera sur planche) ;
   - il peut etre relance : une valeur deja branchee n'est pas retouchee.

   Les variables (posees dans le premier :root) :
   --t1 a --t8   l'echelle des tailles de texte ;
   --sans, --serif, --mono   les trois familles de polices ;
   --s1 a --s5   l'echelle des espacements (gap et padding a une valeur) ;
   --btn-t, --btn-pad   le bouton (.btn) ;
   --glace, --glace-bord, --fleche, --duel-pt   quatre couleurs de role,
   les memes dans tous les themes, ecrites en dur a plusieurs endroits. */
const fs = require("fs"), path = require("path");
const FICHIER = path.join(__dirname, "..", "..", "..", "src", "template.html");
const ESSAI = process.argv.includes("--essai");

const TAILLES = { 11: "--t1", 12: "--t2", 13: "--t3", 14: "--t4", 16: "--t5", 19: "--t6", 22: "--t7", 28: "--t8" };
const PAS = { 4: "--s1", 8: "--s2", 12: "--s3", 16: "--s4", 24: "--s5" };
const POLICES = [
  [/^(['"])JetBrains Mono\1,monospace$/, "--mono"],
  [/^(['"])Source Serif 4\1,Georgia,serif$/, "--serif"],
  /* Seule l'ecriture exacte de la variable est branchee. Les deux autres
     ecritures d'Archivo ('Archivo',sans-serif et Archivo,system-ui,sans-serif,
     une regle chacune) n'ont pas la meme police de secours : les brancher
     pourrait changer un signe absent d'Archivo. Elles restent telles quelles,
     a aligner dans un lot visible. */
  [/^'Archivo',ui-sans-serif,system-ui,sans-serif$/, "--sans"]
];
const VARIABLES = `
  /* Socle de la refonte UI (2026-12-06, etape 5 : branche sans changement
     visible, voir design/refonte-ui/socle/). Toute nouvelle regle puise ici
     plutot que d'ecrire une valeur en dur.
     Texte : huit crans. Les tailles hors echelle encore ecrites en dur dans
     cette page sont a ranger sur un cran, lot par lot, sur planche. */
  --t1:11px;--t2:12px;--t3:13px;--t4:14px;--t5:16px;--t6:19px;--t7:22px;--t8:28px;
  /* Polices : Archivo pour l'interface, Source Serif 4 pour les titres,
     JetBrains Mono pour les coups et les chiffres. */
  --sans:'Archivo',ui-sans-serif,system-ui,sans-serif;
  --serif:'Source Serif 4',Georgia,serif;
  --mono:'JetBrains Mono',monospace;
  /* Espacements : cinq crans (gap, padding). */
  --s1:4px;--s2:8px;--s3:12px;--s4:16px;--s5:24px;
  /* Le bouton (.btn) : sa taille de texte et sa marge interieure. */
  --btn-t:13.5px;--btn-pad:10px 14px;`;

/* Couleurs de role : memes valeurs dans les seize themes. Les couleurs des
   themes passent deja par des variables (--ink, --brass...) ; les autres
   couleurs ecrites en dur ne servent qu'a un endroit, ou a des roles
   differents (#fff, #101413) : elles restent telles quelles. */
const COULEURS = { "#9fd9f2": "--glace", "#7fcbef": "--glace-bord", "#2e8b3d": "--fleche", "#5fb37c": "--duel-pt" };
const VARIABLES_COULEURS = `
  /* Quatre couleurs de role, hors themes : le gel (texte et flocon, puis
     filet et pastille), les fleches du clic droit, le point gagne en duel. */
  --glace:#9FD9F2;--glace-bord:#7FCBEF;--fleche:#2E8B3D;--duel-pt:#5FB37C;`;

const html = fs.readFileSync(FICHIER, "utf8");
const md = /^<style>$/m.exec(html), d = md ? md.index : -1, f = html.indexOf("</style>", d);
if (d < 0 || f < 0) throw new Error("bloc <style> introuvable");
let css = html.slice(d + 7, f);
const N = { tailles: 0, polices: 0, espacements: 0, bouton: 0, couleurs: 0 };

/* Decoupe : commentaires, @font-face et url() sont gardes tels quels. */
const GARDE = /\/\*[\s\S]*?\*\/|@font-face\s*\{[^}]*\}|url\((?:"[^"]*"|'[^']*'|[^)]*)\)/g;
function partout(src, fn) { let out = "", i = 0; for (const m of src.matchAll(GARDE)) { out += fn(src.slice(i, m.index)) + m[0]; i = m.index + m[0].length; } return out + fn(src.slice(i)); }

css = partout(css, s => s
  .replace(/font-size:(\s*)(\d+)px(?![\d.])/g, (m, e, n) => TAILLES[n] ? (N.tailles++, `font-size:${e}var(${TAILLES[n]})`) : m)
  .replace(/font-family:(\s*)([^;}]+)/g, (m, e, v) => { const p = POLICES.find(x => x[0].test(v.trim())); return p ? (N.polices++, `font-family:${e}var(${p[1]})`) : m; })
  .replace(/(^|[;{\s])(gap|padding):(\s*)(\d+)px(?=\s*[;}])/g, (m, a, prop, e, n) => PAS[n] ? (N.espacements++, `${a}${prop}:${e}var(${PAS[n]})`) : m));

/* Les couleurs de role : dans les declarations seulement, jamais dans une
   definition de variable (« --nom:... »). */
css = partout(css, s => s.replace(/(^|[;{\s])([a-zA-Z0-9-]+):([^;{}]*)/g, (m, a, prop, v) => prop.startsWith("--") ? m :
  a + prop + ":" + v.replace(/#[0-9a-fA-F]{6}(?![0-9a-fA-F])/g, h => COULEURS[h.toLowerCase()] ? (N.couleurs++, "var(" + COULEURS[h.toLowerCase()] + ")") : h)));

/* Le bouton : la regle .btn de base, et elle seule. */
css = css.replace(/(\n\.btn\{font:inherit;)font-size:13\.5px(;font-weight:600;[^}]*?)padding:10px 14px;/, (m, a, b) => { N.bouton += 2; return `${a}font-size:var(--btn-t)${b}padding:var(--btn-pad);`; });

/* Les variables, une seule fois, au debut du premier :root. */
if (!css.includes("--t1:11px")) { const r = css.indexOf(":root{"); if (r < 0) throw new Error(":root introuvable"); css = css.slice(0, r + 6) + VARIABLES + css.slice(r + 6); }

if (!css.includes("--glace:#9FD9F2")) { const k = "--btn-t:13.5px;--btn-pad:10px 14px;", i = css.indexOf(k); if (i < 0) throw new Error("socle introuvable"); css = css.slice(0, i + k.length) + VARIABLES_COULEURS + css.slice(i + k.length); }

console.log("branche :", JSON.stringify(N));
if (!ESSAI) { fs.writeFileSync(FICHIER, html.slice(0, d + 7) + css + html.slice(f)); console.log("ecrit :", FICHIER); }
