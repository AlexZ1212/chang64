/* Verification automatique de chang64.
   Lancement : node tests/check_pages_sans_undefined.js
   Le site doit avoir ete construit au prealable : node build_site.js

   Releve d'Alexandre du 2026-12-07 sur /fr/exercices/prise-gagnante : « La
   piece adverse en undefined n'etait pas suffisamment defendue ». Trois
   exemples n'avaient pas leur champ explain ; content.js lit desormais la
   piece et la case dans la position (faitsExplication). Ce test lit le texte
   de toutes les pages construites, scripts et styles retires : aucun
   « undefined », « NaN » ni « [object Object] » ne doit s'y montrer. */
const fs = require("fs"), path = require("path");
const SITE = path.join(__dirname, "..", "site");
let ok = 0, ko = 0;
const T = (n, c, d) => { if (c) { ok++; console.log("  OK   " + n); } else { ko++; console.log("  FAIL " + n + (d ? "  -> " + d : "")); } };

const pages = [];
const voir = d => { for (const f of fs.readdirSync(d, { withFileTypes: true })) {
  const p = path.join(d, f.name);
  if (f.isDirectory()) { if (f.name !== "prog" && f.name !== "node_modules") voir(p); }
  else if (f.name.endsWith(".html")) pages.push(p);
} };
voir(SITE);

const fautes = [];
for (const p of pages) {
  const texte = fs.readFileSync(p, "utf8")
    .replace(/<script\b[\s\S]*?<\/script>/gi, " ")
    .replace(/<style\b[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ");
  const m = texte.match(/.{0,50}\b(undefined|NaN)\b.{0,30}|\[object Object\]/);
  if (m) fautes.push(path.relative(SITE, p) + " : " + m[0].replace(/\s+/g, " ").trim());
}
T(pages.length + " pages lues", pages.length > 1000, pages.length);
T("aucune ne montre « undefined », « NaN » ou « [object Object] »", !fautes.length, fautes.slice(0, 5).join(" | ") + (fautes.length > 5 ? " (+" + (fautes.length - 5) + ")" : ""));
T("prise gagnante : la piece et sa case sont nommees", /Le pion adverse en h2 n'était pas suffisamment défendu/.test(
  fs.readFileSync(path.join(SITE, "fr", "exercices", "prise-gagnante.html"), "utf8").replace(/<[^>]+>/g, "")));

console.log("\n=== " + ok + " OK, " + ko + " FAIL ===");
process.exit(ko ? 1 : 0);
