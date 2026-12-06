/* Refonte UI, etape 5 (socle) : mesure du style de src/template.html.
   node mesure_style.js [fichier] [--detail]
   Compte les valeurs ecrites en dur (tailles de texte, couleurs, marges
   interieures, espacements, rayons) et celles qui passent par une variable. */
const fs = require("fs"), path = require("path");
const f = process.argv[2] && !process.argv[2].startsWith("--") ? process.argv[2] : path.join(__dirname, "..", "..", "..", "src", "template.html");
const detail = process.argv.includes("--detail");
const html = fs.readFileSync(f, "utf8");
const styles = [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map(m => m[1]);
let css = styles.join("\n").replace(/\/\*[\s\S]*?\*\//g, "");
const sansUrl = css.replace(/url\((?:"[^"]*"|'[^']*'|[^)]*)\)/g, "url()");
const compte = (re, src) => { const m = new Map(); for (const x of (src || sansUrl).matchAll(re)) { const k = x[1].trim().toLowerCase(); m.set(k, (m.get(k) || 0) + 1); } return m; };
const tri = m => [...m].sort((a, b) => b[1] - a[1]);
const total = m => [...m.values()].reduce((a, b) => a + b, 0);
const R = {
  "tailles de texte en dur": compte(/font-size:\s*([0-9.]+(?:px|rem|em))/g),
  "tailles de texte par variable": compte(/font-size:\s*(var\(--[a-z0-9-]+\))/g),
  "couleurs hexa en dur": compte(/(#[0-9a-fA-F]{3,8})\b(?![^{}]*\{)/g),
  "marges interieures en dur": compte(/[;{\s]padding:\s*([^;}!]+)/g),
  "espacements (gap) en dur": compte(/[;{\s]gap:\s*([^;}!]+)/g),
  "rayons en dur": compte(/border-radius:\s*([^;}!]+)/g)
};
console.log("fichier :", f, "| style :", css.length, "caracteres,", styles.length, "bloc(s)");
for (const k of Object.keys(R)) { console.log(k + " : " + R[k].size + " valeurs distinctes, " + total(R[k]) + " emplois"); if (detail) console.log("   " + tri(R[k]).slice(0, 60).map(x => x[0] + " x" + x[1]).join(" | ")); }
/* variables : definies, et redefinies ailleurs que dans le premier :root */
const defs = new Map();
for (const m of sansUrl.matchAll(/([^{}]+)\{([^{}]*)\}/g)) for (const d of m[2].matchAll(/(--[a-zA-Z0-9-]+)\s*:\s*([^;]+)/g)) { if (!defs.has(d[1])) defs.set(d[1], []); defs.get(d[1]).push([m[1].trim().slice(-70), d[2].trim()]); }
console.log("variables : " + defs.size + " noms");
if (detail) for (const [n, l] of defs) console.log("   " + n + " (" + l.length + ") " + l.map(x => "[" + x[0] + "] " + x[1].slice(0, 40)).join(" ; ").slice(0, 400));
module.exports = { R };
