/* Le picto de la carte des tournois (7/12, bug vu par Alexandre) : le pion de
   « Contre un joueur en ligne » et la coupe, places par la regle des medailles
   (design/badges/diagonale.js), comme les trois pictos du lot 3.
     node design/refonte-ui/lots/8-pictos/coupe_tournoi.js */
const path = require("path"), fs = require("fs");
const RACINE = path.join(__dirname, "..", "..", "..", "..");
const L3 = require(path.join(RACINE, "design", "refonte-ui", "lots", "3-medailles", "pictos_main.js"));
const D = require(path.join(RACINE, "design", "badges", "diagonale.js"));
const P = require(path.join(RACINE, "src", "pictos_build.js")).PICTOS;
const tn = fs.readFileSync(path.join(RACINE, "src", "tournoi_ecrans.js"), "utf8");
const COUPE = tn.split('const TN_COUPE = "')[1].split('"')[0];
(async () => {
  const p = L3.separer(P.enligne);
  p.piece = p.piece.replace(/transform="translate\([-\d.]+ [-\d.]+\) scale\([-\d.]+\)/, 'transform="translate(0 0) scale(1)');
  const dessin = '<g transform="scale(.1875) translate(-128 -128)"><path fill="currentColor" d="' + COUPE + '"/></g>';
  const c = await D.composer(p.piece + '<g data-accent="1">' + dessin + "</g>");
  const m = /^<g data-cale="1"[^>]*><g data-sujet="1" transform="([^"]*)">[\s\S]*<g data-accent="1" transform="([^"]*)">/.exec(c.s);
  const T = t => /^translate\(([-\d.]+) ([-\d.]+)\) scale\(([-\d.]+)\) translate\(([-\d.]+) ([-\d.]+)\)$/.exec(t).slice(1).map(Number);
  const o = /^<g [^>]*transform="translate\(([-\d.]+) ([-\d.]+)\) scale\(([-\d.]+)\)/.exec(p.piece).slice(1).map(Number), s = T(m[1]), a = T(m[2]);
  const r = x => Math.round(x * 1000) / 1000;
  console.log("piece(x, y, taille)", [s[0] + s[2] * (s[3] + o[0]), s[1] + s[2] * (s[4] + o[1]), s[2] * o[2]].map(r).join(", "));
  console.log("accentDessin(taille, x, y)", [a[2], a[0] + a[2] * a[3], a[1] + a[2] * a[4]].map(r).join(", "), "| vide", c.videNu.toFixed(2));
  const e = await L3.composer(P); console.log("pour comparer, enligne :", e.enligne.piece.map(r).join(", "), "|", e.enligne.dessin.map(r).join(", "));
})();
