/* Planche 46 (lot 12, 7/12) : les blocs a pastille glissante, aujourd'hui et
   avec la regle commune (maquette essai-12.css + bord droit exact), telephone 360,
   francais. Chaque bloc entier, puis son bout droit agrandi 4 fois (la ou
   Alexandre a vu le blanc de droite plus etroit que celui du haut).
   Depuis la racine du depot :
     node design/refonte-ui/lots/12-cadences/planche46.js */
const path = require("path"), fs = require("fs"), sharp = require("sharp");
const CAP = path.join(__dirname, "..", "..", "captures");
const F = 'font-family="Arial, sans-serif"', NB = " ";
const ech = s => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/« /g, "«" + NB).replace(/ »/g, NB + "»").replace(/ ([:;!?])/g, NB + "$1");
const texte = (x, y, t, taille, couleur, gras, ancre) => `<text x="${x}" y="${y}" ${F} font-size="${taille}" fill="${couleur}"${gras ? ' font-weight="bold"' : ""}${ancre ? ' text-anchor="' + ancre + '"' : ""}>${ech(t)}</text>`;
const v = n => String(Math.round(n * 100) / 100).replace(".", ",");
const W = 1200, COL = 540;
/* [scene, debut du selecteur, titre] */
const RANGS = [
  ["c2-jouer", "#tabsNav", "La barre d'onglets (Jouer choisi)"],
  ["c1b-accueil-dernier", "#tcCats", "Accueil : les cadences, Correspondance choisie"],
  ["c3b-en-ligne-dernier", "#directCats", "Jouer en ligne : les cadences, Correspondance choisie"],
  ["c4b-stats-dernier", ".tc-cats", "Statistiques : les cadences, la dernière choisie", "menuOrdiBilan"],
  ["c2b-jouer-dernier", "#tcCats2", "Jouer contre l'ordinateur : les cadences, la dernière choisie"],
  ["c2-jouer", "#segColor", "Jouer contre l'ordinateur : la couleur"],
  ["c5-editeur", "#editTurnSeg", "Analyser : le trait"],
  ["c6-coordonnees", "#readySide", "Coordonnées : la vue"],
  ["c2-jouer", "#segLevel", "Jouer contre l'ordinateur : la force (nom et Elo sur deux lignes)"]
];
const lire = (dossier, scene, sel, dans) => {
  const base = path.join(CAP, dossier, "cadences", scene + "_fr_360");
  if (!fs.existsSync(base + ".json")) return null;
  const R = JSON.parse(fs.readFileSync(base + ".json", "utf8"));
  const m = (R.mesure || []).find(x => x.sel.startsWith(sel) && (!dans || x.dans === dans));
  return m ? { m, png: base + ".png", R } : null;
};
const couper = async (o, zone, larg) => {
  /* Les mesures sont prises par rapport a l'ecran ; une capture de la page entiere est decalee du defilement. */
  const meta = await sharp(o.png).metadata(), e = meta.width / o.R.largeur, dy = meta.height / e >= o.R.hauteur - 2 ? -(o.R.defilement || 0) : 0;
  const [x, y, w, h] = zone, left = Math.max(0, Math.round(x * e)), top = Math.max(0, Math.round((y - dy) * e));
  const b = await sharp(o.png).extract({ left, top, width: Math.min(meta.width - left, Math.round(w * e)), height: Math.min(meta.height - top, Math.round(h * e)) }).png().toBuffer();
  const r = await sharp(b).resize({ width: larg }).png().toBuffer();
  return { b: r, w: larg, h: (await sharp(r).metadata()).height };
};
const ligne = m => `haut ${v(m.haut)} | bas ${v(m.bas)} | gauche ${v(m.gauche)} | droite ${v(m.droite)} | hauteur ${v(m.hauteur)}`;
(async () => {
  let svg = "", img = [], y = 170, n = 0;
  svg += texte(40 + COL / 2, y, "AUJOURD'HUI", 13, "#999", true, "middle") + texte(620 + COL / 2, y, "RÈGLE COMMUNE (MAQUETTE)", 13, "#e6b297", true, "middle");
  y += 20;
  const inventaire = [];
  for (const [scene, sel, titre, dans] of RANGS) {
    const A = lire("lot12-avant", scene, sel, dans), P = lire("lot12-essai", scene, sel, dans);
    if (!A || !P) { console.log("absent", scene, sel); continue; }
    n++;
    inventaire.push([titre, A.m, P.m]);
    svg += `<rect x="40" y="${y}" width="${n > 9 ? 40 : 30}" height="30" rx="5" fill="#e6b297"/>` + texte(40 + (n > 9 ? 20 : 15), y + 21, String(n), 16, "#1b1f1f", true, "middle");
    svg += texte(n > 9 ? 92 : 82, y + 21, titre, 19, "#fff", true);
    y += 44;
    svg += texte(40, y, ligne(A.m), 13, "#aaa") + texte(620, y, ligne(P.m), 13, "#e6b297");
    y += 14;
    /* Le bloc entier, a sa taille d'ecran agrandie 1,5 fois (au plus la colonne). */
    const [ax, ay, aw, ah] = A.m.rect, [px, py, pw, ph] = P.m.rect;
    const la = Math.min(COL, Math.round(aw * 1.5)), lp = Math.min(COL, Math.round(pw * 1.5));
    const BA = await couper(A, [ax - 4, ay - 4, aw + 8, ah + 8], la), BP = await couper(P, [px - 4, py - 4, pw + 8, ph + 8], lp);
    img.push({ input: BA.b, left: 40 + Math.round((COL - BA.w) / 2), top: y }, { input: BP.b, left: 620 + Math.round((COL - BP.w) / 2), top: y });
    y += Math.max(BA.h, BP.h) + 10;
    /* Le bout droit, agrandi 4 fois. */
    const ZA = await couper(A, [ax + aw - 80, ay - 4, 84, ah + 8], 336), ZP = await couper(P, [px + pw - 80, py - 4, 84, ph + 8], 336);
    img.push({ input: ZA.b, left: 40 + Math.round((COL - ZA.w) / 2), top: y }, { input: ZP.b, left: 620 + Math.round((COL - ZP.w) / 2), top: y });
    y += Math.max(ZA.h, ZP.h) + 34;
  }
  const notes = [
    "Aujourd'hui, au bout d'une rangée qui défile, le blanc de droite va de 3,3 à 4,6 selon la langue et la largeur (le navigateur",
    "arrondit le bout du défilement). Avec la règle : 3 partout, à 0,02 près, dans les dix langues, à 360, 390 et 1 280.",
    "Les segments (couleur, trait, vue, Préférences) passent de 37,8 à 45,38 sur téléphone, de 43,38 à 45,38 sur ordinateur.",
    "La barre d'onglets ne bouge pas sur téléphone ; sur ordinateur elle passe de 46,14 à 45,38. La rangée des forces reste plus haute.",
    "Les puces sous les cadences (10+0, 10+5…) n'ont pas de contour autour d'elles : leur liseré cuivre est la pastille."
  ];
  notes.forEach((t, i) => svg += texte(40, y + 6 + i * 24, t, 15, "#ccc"));
  const H = y + 40 + notes.length * 24;
  const fond = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><rect width="100%" height="100%" fill="#101414"/>
<rect x="40" y="28" width="118" height="26" rx="4" fill="#e6b297"/>${texte(99, 46, "PLANCHE 46", 13, "#1b1f1f", true, "middle")}
${texte(40, 96, "Les blocs à pastille : le même blanc partout, la même hauteur", 28, "#fff", true)}
${texte(40, 126, "Blanc entre la pastille allumée et le contour, sur les quatre côtés, et hauteur du bloc. Sous chaque bloc, son bout droit agrandi 4 fois.", 15, "#aaa")}${svg}</svg>`;
  await sharp(Buffer.from(fond)).composite(img).png().toFile(path.join(__dirname, "planches", "46-blocs-a-pastille.png"));
  fs.writeFileSync(path.join(__dirname, "planches", "46-inventaire.json"), JSON.stringify(inventaire.map(([t, a, p]) => ({ t, avant: [a.haut, a.bas, a.gauche, a.droite, a.hauteur], apres: [p.haut, p.bas, p.gauche, p.droite, p.hauteur] })), null, 1));
  console.log("ok", H, n);
})();
