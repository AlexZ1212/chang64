/* Planche 44 (lot 11, 7/12) : dans les huit autres langues, les etiquettes qui
   passent sur deux lignes a 11 points (telephone, 360). Avant : captures/lot11-langues-avant
   (anciennes tailles remises par une feuille de style), apres : captures/lot11-langues
   (site construit avec le lot 11). Depuis la racine du depot :
     node design/refonte-ui/lots/11-petits-textes/planche44.js */
const path = require("path"), fs = require("fs"), sharp = require("sharp");
const CAP = path.join(__dirname, "..", "..", "captures");
const F = 'font-family="Arial, sans-serif"', NB = " ";
const ech = s => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/« /g, "«" + NB).replace(/ »/g, NB + "»").replace(/ ([:;!?])/g, NB + "$1");
const texte = (x, y, t, taille, couleur, gras, ancre) => `<text x="${x}" y="${y}" ${F} font-size="${taille}" fill="${couleur}"${gras ? ' font-weight="bold"' : ""}${ancre ? ' text-anchor="' + ancre + '"' : ""}>${ech(t)}</text>`;
const W = 1200, COL = 540;
const LANGUE = { en: "anglais", es: "espagnol", pt: "portugais", pl: "polonais", id: "indonésien", ru: "russe", tr: "turc", it: "italien", fr: "français" };
/* [scene, langue, filtre de la zone, note, etiquette du bas de la bande (sinon la plus basse)] */
const RANGS = [
  ["f1-accueil", "en", /^#homeStrip/, "« PUZZLE RATING » passe sur deux lignes."],
  ["f1-accueil", "es", /^#homeStrip/, "« PUNTUACIÓN DE EJERCICIOS » passe de deux à trois lignes, « DÍAS SEGUIDOS » sur deux."],
  ["f1-accueil", "pt", /^#homeStrip/, "« PONTUAÇÃO DE EXERCÍCIOS » passe de deux à trois lignes, « DIAS SEGUIDOS » sur deux."],
  ["f1-accueil", "pl", /^#homeStrip/, "« Z KOMPUTEREM » et « RANKING ZADAŃ » passent sur deux lignes."],
  ["f1-accueil", "id", /^#homeStrip/, "« HARI BERUNTUN » passe sur deux lignes."],
  ["f1-accueil", "ru", /^#homeStrip/, "« РЕЙТИНГ ЗАДАЧ » passe sur deux lignes."],
  ["f1-accueil", "tr", /^#homeStrip/, "« BULMACA PUANI » passe sur deux lignes."],
  ["f2-exercices", "it", /^#solvePuzzlesSidebar .*span/, "Résoudre : « PUNTEGGIO ESERCIZI » passe sur deux lignes.", "PUNTEGGIO ESERCIZI"],
  ["f4-finales", "it", /^#solveEndgamesScreen .*span/, "Finales : « MOSSE USATE » passe sur deux lignes, comme « COUPS JOUÉS » en français.", "RECORD PERSONALE"]
];
const zoneDe = (R, re, ancre) => {
  let E = R.elements.filter(e => e.sorte === "texte" && re.test(e.el) && e.txt && e.r[2] > 0);
  /* Les etiquettes en capitales seulement (pas les boutons ni les paragraphes), sur la meme bande que la premiere. */
  E = E.filter(e => e.txt === e.txt.toUpperCase() && /[A-ZА-Я]/.test(e.txt));
  const a = ancre && E.find(e => e.txt === ancre), y0e = a ? a.r[1] + a.r[3] : Math.max(...E.map(e => e.r[1])); E = E.filter(e => y0e - e.r[1] < 90 && e.r[1] <= y0e);
  const x0 = Math.min(...E.map(e => e.r[0])), y0 = Math.min(...E.map(e => e.r[1])), x1 = Math.max(...E.map(e => e.r[0] + e.r[2])), y1 = Math.max(...E.map(e => e.r[1] + e.r[3]));
  return [Math.max(0, x0 - 14), Math.max(0, y0 - 46), Math.min(R.largeur, x1 + 14), y1 + 14];
};
const couper = async (dossier, scene, lg, re, ancre) => {
  const base = path.join(CAP, dossier, "familles", scene + "_" + lg + "_360"), R = JSON.parse(fs.readFileSync(base + ".json", "utf8"));
  const [x0, y0, x1, y1] = zoneDe(R, re, ancre), m = await sharp(base + ".png").metadata(), e = m.width / R.largeur;
  const top = Math.round(y0 * e), left = Math.round(x0 * e);
  const b = await sharp(base + ".png").extract({ left, top, width: Math.min(m.width - left, Math.round((x1 - x0) * e)), height: Math.min(m.height - top, Math.round((y1 - y0) * e)) }).png().toBuffer();
  const mm = await sharp(b).metadata(), larg = Math.min(COL, Math.round(mm.width * 0.75));
  const r = await sharp(b).resize({ width: larg }).png().toBuffer();
  return { b: r, w: larg, h: (await sharp(r).metadata()).height, haut: R.hauteur };
};
(async () => {
  let svg = "", img = [], y = 170;
  svg += texte(40 + COL / 2, y, "AVANT (10 ET 9,5 POINTS)", 13, "#999", true, "middle") + texte(620 + COL / 2, y, "LOT 11 (11 POINTS)", 13, "#e6b297", true, "middle");
  y += 20;
  let n = 0;
  for (const [scene, lg, re, note, ancre] of RANGS) {
    n++;
    const A = await couper("lot11-langues-avant", scene, lg, re, ancre), P = await couper("lot11-langues", scene, lg, re, ancre);
    const num = String(n);
    svg += `<rect x="40" y="${y}" width="30" height="30" rx="5" fill="#e6b297"/>` + texte(55, y + 21, num, 16, "#1b1f1f", true, "middle");
    svg += texte(82, y + 21, "Téléphone, " + LANGUAGE(lg), 19, "#fff", true) + texte(82, y + 44, note + " Page : " + (P.haut - A.haut > 0 ? "+" : "") + (P.haut - A.haut) + " points.", 14, "#aaa");
    y += 60;
    img.push({ input: A.b, left: 40 + Math.round((COL - A.w) / 2), top: y }, { input: P.b, left: 620 + Math.round((COL - P.w) / 2), top: y });
    y += Math.max(A.h, P.h) + 34;
  }
  const notes = [
    "Rien ne déborde, dans aucune des dix langues. Allemand et français : déjà sur la planche 43.",
    "Comme tu l'as choisi (question 2), le mot passe à la ligne au lieu de rapetisser."
  ];
  notes.forEach((t, i) => svg += texte(40, y + 6 + i * 24, t, 15, "#ccc"));
  const H = y + 60;
  const fond = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><rect width="100%" height="100%" fill="#101414"/>
<rect x="40" y="28" width="118" height="26" rx="4" fill="#e6b297"/>${texte(99, 46, "PLANCHE 44", 13, "#1b1f1f", true, "middle")}
${texte(40, 96, "Les petits textes : ce qui passe à la ligne dans les autres langues", 28, "#fff", true)}
${texte(40, 126, "Téléphone (360). Seules les étiquettes qui changent de nombre de lignes sont montrées.", 15, "#aaa")}${svg}</svg>`;
  await sharp(Buffer.from(fond)).composite(img).png().toFile(path.join(__dirname, "planches", "44-autres-langues.png"));
  console.log("ok", H);
})();
function LANGUAGE(lg) { return LANGUE[lg]; }
