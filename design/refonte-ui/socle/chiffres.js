/* Refonte UI, etape 5 (socle) : les chiffres du rapport, sur un ou plusieurs
   fichiers (avant, apres).
     node chiffres.js [fichier ...]        (defaut : src/template.html)
   Tout est compte dans le bloc <style> de la page, commentaires retires, hors
   @font-face et hors definitions de variables (une valeur ecrite dans
   « --nom:valeur » est la source, pas un emploi en dur). */
const fs = require("fs"), path = require("path");
const fichiers = process.argv.slice(2).filter(a => !a.startsWith("--"));
if (!fichiers.length) fichiers.push(path.join(__dirname, "..", "..", "..", "src", "template.html"));

function chiffres(f) {
  const html = fs.readFileSync(f, "utf8");
  const md = /^<style>$/m.exec(html), d = md.index + 7, fin = html.indexOf("</style>", d);
  const brut = html.slice(d, fin);
  const css = brut.replace(/\/\*[\s\S]*?\*\//g, "").replace(/@font-face\s*\{[^}]*\}/g, "").replace(/url\((?:"[^"]*"|'[^']*'|[^)]*)\)/g, "url()");
  const decls = [], defs = new Set();
  for (const m of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) for (const x of m[2].split(";")) {
    const i = x.indexOf(":"); if (i < 0) continue;
    const p = x.slice(0, i).trim(), v = x.slice(i + 1).trim();
    if (p.startsWith("--")) defs.add(p); else decls.push([p, v]);
  }
  const de = p => decls.filter(x => x[0] === p).map(x => x[1].replace(/\s*!important$/, ""));
  const dv = l => new Set(l).size + " valeurs, " + l.length + " emplois";
  const parVar = l => l.filter(v => /^var\(--[a-z0-9-]+\)$/.test(v));
  const enDur = l => l.filter(v => !/var\(/.test(v) && v !== "inherit");
  const tailles = de("font-size"), polices = de("font-family");
  const esp = [...de("gap"), ...de("padding")];
  const unSeul = esp.filter(v => /^\d+px$/.test(v));
  const hex = [], rgb = [];
  for (const x of decls) { for (const h of x[1].matchAll(/#[0-9a-fA-F]{3,8}\b/g)) hex.push(h[0].toLowerCase()); for (const r of x[1].matchAll(/rgba?\([^)]*\)/g)) rgb.push(r[0].replace(/\s/g, "")); }
  return {
    "style, commentaires compris (caracteres)": brut.length,
    "variables definies (noms)": defs.size,
    "tailles de texte ecrites en dur": dv(enDur(tailles)),
    "tailles de texte par variable": dv(parVar(tailles)),
    "polices ecrites en dur": dv(enDur(polices)),
    "polices par variable": dv(parVar(polices)),
    "espacements d'une seule valeur (gap, padding) en dur": dv(unSeul),
    "espacements par variable": dv(parVar(esp)),
    "couleurs hexa hors variables": dv(hex),
    "couleurs rgb() hors variables": dv(rgb),
    "  dont teinte cuivre par variable (--brass-rgb)": rgb.filter(v => v.includes("var(--brass-rgb)")).length + " emplois"
  };
}
const R = fichiers.map(chiffres), cles = Object.keys(R[0]);
for (const k of cles) console.log(k + " : " + R.map(r => r[k]).join("   ->   "));
module.exports = { chiffres };
