/* Planche avant/apres des medailles corrigees le 01/12 : chaque medaille a
   80 px et 180 px, dessinee par le vrai bxMedaille (src/badges.js ; pour
   « avant », le badges.js d'avant, avec son reflet clair) ; a cote des
   elephants, le logo (src/ds/signe.svg) a la meme echelle que l'elephant
   grave dans la medaille de 180 px.
   Usage : node planche.js <avant.json> <apres.json> <sortie.html> [badges.js d'avant]
   (IDS=a,b,c pour choisir les medailles) */
const fs = require("fs"), path = require("path");
const R = path.join(__dirname, "..", "..", "..");
const [fa, fb, out, ancien] = process.argv.slice(2);
const morceau = B => B.slice(B.indexOf("const BX_METAUX="), B.indexOf("/* ---------- Compteurs"));
const CODE = morceau(fs.readFileSync(path.join(R, "src/badges.js"), "utf8"));
/* Prefixe a part pour les id des masques : sinon « apres » reprendrait ceux d « avant ». */
const CODE_AVANT = (ancien ? morceau(fs.readFileSync(ancien, "utf8")) : CODE).replace(/"bxm"/g, "\"bxa\"");
const dessin = (md, code) => new Function("bxMedailles", code + ";return bxMedaille;")(md);
const A = JSON.parse(fs.readFileSync(fa, "utf8")), N = JSON.parse(fs.readFileSync(fb, "utf8"));
const LOGO = fs.readFileSync(path.join(R, "src/ds/signe.svg"), "utf8").match(/ d="([^"]+)"/)[1];
const IDS = (process.env.IDS || "rating_1000,rating_1200,fete_0812,saison_songkran,boss_1,chemin_fini,boss_tous,ch_regles,mb_ami_partie").split(",");
const TAILLE = 180;
/* Echelle de l'elephant grave (unites du logo -> unites de la medaille) : 1.45
   fois tous les scale() des groupes qui l'entourent. */
function echelle(s) {
  const i = s.indexOf(LOGO.slice(0, 30)); if (i < 0) return null;
  const pile = [], re = /<g\b[^>]*>|<\/g>/g; let t;
  const avant = s.slice(0, i);
  while ((t = re.exec(avant))) { if (t[0] === "</g>") pile.pop(); else pile.push((t[0].match(/transform="([^"]*)"/) || [])[1] || ""); }
  let k = 1.45;
  for (const tr of pile) for (const m of tr.matchAll(/scale\(([\d.]+)\)/g)) k *= +m[1];
  return k;
}
const logo = k => { const w = 64 * k * TAILLE / 120; return `<svg width="${w.toFixed(1)}" height="${w.toFixed(1)}" viewBox="0 0 64 64" style="color:#E9E4D6"><path fill="currentColor" fill-rule="evenodd" d="${LOGO}"/></svg>`; };
const da = dessin(A, CODE_AVANT), dn = dessin(N, CODE);
let h = `<!doctype html><meta charset="utf-8"><style>body{margin:0;background:#141a18;color:#ECEAE3;font:13px system-ui,sans-serif;padding:16px}
table{border-collapse:collapse}td{padding:6px 10px;vertical-align:middle;text-align:center}th{font-weight:600;padding:4px 10px 10px;color:#97A49D;font-size:15px}
td.id{text-align:left;font-family:monospace;font-size:12px}.s80 svg.bx-medaille{width:80px;height:80px}.s180 svg.bx-medaille{width:${TAILLE}px;height:${TAILLE}px}
tr+tr+tr td{border-top:1px solid #2a3330}.bx-medaille .bx-reflet{transform:translateX(-140px)}.sep{border-left:2px solid #c44}.logo{min-width:110px}</style>
<table><tr><th></th><th colspan="3">Avant</th><th colspan="3" class="sep">Après</th></tr>
<tr><th></th><th>80 px</th><th>${TAILLE} px</th><th>logo, même échelle</th><th class="sep">80 px</th><th>${TAILLE} px</th><th>logo, même échelle</th></tr>`;
for (const id of IDS) {
  const ka = echelle(A[id][1]), kn = echelle(N[id][1]);
  h += `<tr><td class="id">${id}</td><td class="s80">${da(id, true)}</td><td class="s180">${da(id, true)}</td><td class="logo">${ka ? logo(ka) : ""}</td>` +
    `<td class="s80 sep">${dn(id, true)}</td><td class="s180">${dn(id, true)}</td><td class="logo">${kn ? logo(kn) : ""}</td></tr>`;
}
fs.writeFileSync(out, h + "</table>");
console.log("planche :", IDS.length, "medailles");
