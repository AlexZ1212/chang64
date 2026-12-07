/* Planche 43 (lot 11, 7/12) : les petits textes, avant et a 11 points (maquette).
   Recadrages : coupes.js (captures/lot11-coupes), plus la variante du mot coupe
   (scene f1b-accueil-coupe). Depuis la racine du depot :
     node design/refonte-ui/lots/11-petits-textes/planche43.js */
const path = require("path"), fs = require("fs"), sharp = require("sharp");
const CAP = path.join(__dirname, "..", "..", "captures"), C = path.join(CAP, "lot11-coupes");
const B = require(path.join(C, "bilan.json"));
const F = 'font-family="Arial, sans-serif"', NB = " ";
const ech = s => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/« /g, "«" + NB).replace(/ »/g, NB + "»").replace(/ ([:;!?])/g, NB + "$1");
const texte = (x, y, t, taille, couleur, gras, ancre) => `<text x="${x}" y="${y}" ${F} font-size="${taille}" fill="${couleur}"${gras ? ' font-weight="bold"' : ""}${ancre ? ' text-anchor="' + ancre + '"' : ""}>${ech(t)}</text>`;
const W = 1200, COL = 540;
/* [numero, titre, note, avant, apres, sous-zone en pixels de la capture [haut, hauteur] ou null, alerte] */
const RANGS = [
  ["1", "Accueil : le bandeau de chiffres (téléphone, français)", "Étiquettes de 10 et 9,5 points.", "bandeau-fr-avant", "bandeau-fr-essai", null, ""],
  ["2", "Accueil : le bandeau de chiffres (téléphone, allemand)", "« AUFGABENWERTUNG » était rapetissé à 8 points pour tenir dans sa case.", "bandeau-de-avant", "bandeau-de-essai", null, "À 11 points, le mot sort de sa case (voir la question 2)."],
  ["2b", "Le même, mot coupé par un trait d'union", "Comme pour les noms de médailles : « AUFGABEN- » puis « WERTUNG ».", "bandeau-de-avant", "f1b", null, ""],
  ["3", "Résoudre : l'encadré de chiffres (téléphone, français)", "Étiquettes de 10 points. Même chose pour Exercice du jour et Finales.", "exercices-fr-avant", "exercices-fr-essai", [0, 340], ""],
  ["4", "Finales (téléphone, français)", "« COUPS JOUÉS » passe sur deux lignes, comme « RECORD PERSONNEL » avant.", "finales-fr-avant", "finales-fr-essai", null, ""],
  ["5", "Coordonnées en cours (téléphone, allemand)", "« FINDE » 10,5 points, « SEKUNDEN », « RICHTIG », « VERFEHLT » 9,5 points.", "coordonnees-de-avant", "coordonnees-de-essai", null, ""],
  ["6", "Calendrier (téléphone, allemand)", "Les jours de la semaine, 10 points.", "calendrier-de-avant", "calendrier-de-essai", null, ""],
  ["7", "Partie : les numéros des coups (téléphone, allemand)", "« 3. », « 4. » : 10,5 points.", "feuille-de-avant", "feuille-de-essai", [0, 130], ""],
  ["8", "Partie : la tête de la feuille de partie (téléphone, allemand)", "« # », « WEISS », « SCHWARZ » : 10 points.", "feuille-de-avant", "feuille-de-essai", [-120, 110], ""],
  ["9", "Analyse : le chiffre de la barre d'évaluation (téléphone)", "« +0.5 », écrit de bas en haut : 9 points.", "eval-fr-avant", "eval-fr-essai", [70, 150], "", 2],
  ["10", "Noms des médailles (ordinateur, allemand)", "badges.js rapetisse un nom long jusqu'à 9,5 points pour le garder sur une ligne.", "medailles-de-1280-avant", "medailles-de-1280-essai", null, "À 11 points, 16 noms allemands passent sur deux lignes sur|ordinateur, 4 sur téléphone, 2 en français (voir la question 3)."]
];
(async () => {
  let svg = "", img = [], y = 170;
  /* La variante coupee : meme zone que « bandeau-de », prise dans sa propre capture. */
  const z = B["bandeau-de"].zones.essai, pf = path.join(CAP, "lot11-f-essai", "familles", "f1b-accueil-coupe_de_360.png");
  const m1 = await sharp(pf).metadata(), e1 = m1.width / 360;
  const f1b = await sharp(pf).extract({ left: Math.round(z[0] * e1), top: Math.round(z[1] * e1), width: Math.round((z[2] - z[0]) * e1), height: Math.min(m1.height - Math.round(z[1] * e1), Math.round((z[3] - z[1]) * e1)) }).png().toBuffer();
  const lire = async (nom, sous, zoom) => {
    let s = nom === "f1b" ? sharp(f1b) : sharp(path.join(C, nom + ".png"));
    if (sous) { const m = await s.metadata(); const top = sous[0] < 0 ? m.height + sous[0] : sous[0]; s = sharp(await s.extract({ left: 0, top, width: m.width, height: Math.min(sous[1], m.height - top) }).png().toBuffer()); }
    const m = await s.metadata();
    /* Telephone : captures agrandies 2 fois, montrees a 1,5 ; ordinateur : taille reelle, 1,5 aussi, dans la colonne. */
    const larg = Math.min(COL, Math.round(m.width * (zoom || (nom.includes("1280") ? 1.3 : 0.75))));
    const b = await s.resize({ width: larg }).png().toBuffer();
    return { b, h: (await sharp(b).metadata()).height, w: larg };
  };
  svg += texte(40 + COL / 2, y, "AUJOURD'HUI", 13, "#999", true, "middle") + texte(620 + COL / 2, y, "À 11 POINTS (MAQUETTE)", 13, "#e6b297", true, "middle");
  y += 20;
  for (const [num, titre, note, av, ap, sous, alerte, zoom] of RANGS) {
    svg += `<rect x="40" y="${y}" width="${num.length > 1 ? 40 : 30}" height="30" rx="5" fill="#e6b297"/>` + texte(40 + (num.length > 1 ? 20 : 15), y + 21, num, 16, "#1b1f1f", true, "middle");
    svg += texte(num.length > 1 ? 92 : 82, y + 21, titre, 19, "#fff", true) + texte(num.length > 1 ? 92 : 82, y + 44, note, 14, "#aaa");
    y += 60;
    const A = await lire(av, sous, zoom), P = await lire(ap, sous, zoom);
    img.push({ input: A.b, left: 40 + Math.round((COL - A.w) / 2), top: y }, { input: P.b, left: 620 + Math.round((COL - P.w) / 2), top: y });
    y += Math.max(A.h, P.h) + 12;
    if (alerte) { alerte.split("|").forEach((l, i) => svg += texte(620, y + 16 + i * 20, l, 14, "#e6b297", true)); y += 10 + 20 * alerte.split("|").length; }
    y += 22;
  }
  const notes = [
    "Ne changent pas : les coordonnées de l'échiquier (lettres et chiffres sur les cases, 9 et 8,3 points), comme demandé.",
    "Tout le reste du site passe à 11 points au moins. Relevé complet : 317 écrans, français et allemand, 360 et 1 280,",
    "écrans cachés compris. Rien d'autre ne passe à la ligne ni ne déborde (la page grandit de 3 à 6 points à l'accueil)."
  ];
  notes.forEach((t, i) => svg += texte(40, y + 6 + i * 24, t, 15, "#ccc"));
  const H = y + 70;
  const fond = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><rect width="100%" height="100%" fill="#101414"/>
<rect x="40" y="28" width="118" height="26" rx="4" fill="#e6b297"/>${texte(99, 46, "PLANCHE 43", 13, "#1b1f1f", true, "middle")}
${texte(40, 96, "Les petits textes : aucun texte sous 11 points", 28, "#fff", true)}
${texte(40, 126, "WAVE signale 34 textes trop petits sur l'accueil. Voici tous ceux du site, avant et à 11 points, partout pareil.", 15, "#aaa")}${svg}</svg>`;
  fs.mkdirSync(path.join(__dirname, "planches"), { recursive: true });
  await sharp(Buffer.from(fond)).composite(img).png().toFile(path.join(__dirname, "planches", "43-petits-textes.png"));
  console.log("ok", H);
})();
