/* Planche 42 (lot 9 suite, 7/12) : le blanc entre la bulle de l'onglet choisi et
   le trait gris de la barre. Alexandre : « Ici a un ou deux pixels pres, la bulle
   n'epouse pas parfaitement le contour gris ».
   Captures : scenes.js avec BULLE_JOUR=4, 3, 2 (echelle 4), recadrees dans
   captures/bulle-coupes. Sa capture : copiee dans planches/42-sa-capture.png.
   Depuis src/ : node ../design/refonte-ui/lots/9-onglets/bulle/planche42.js */
const path = require("path"), sharp = require("sharp");
const CAP = path.join(__dirname, "..", "..", "..", "captures", "bulle-coupes");
const F = 'font-family="Arial, sans-serif"';
const NB = " ";
const ech = s => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/« /g, "«" + NB).replace(/ »/g, NB + "»").replace(/ ([:;!?])/g, NB + "$1");
const texte = (x, y, t, taille, couleur, gras, milieu) => `<text x="${x}" y="${y}" ${F} font-size="${taille}" fill="${couleur}"${gras ? ' font-weight="bold"' : ""}${milieu ? ' text-anchor="middle"' : ""}>${ech(t)}</text>`;
const W = 1200;
let svg = "", img = [], y = 150;
const titreRang = (num, titre, sous) => {
  svg += `<rect x="40" y="${y}" width="30" height="30" rx="5" fill="#e6b297"/>` + texte(55, y + 21, num, 17, "#1b1f1f", true, true);
  svg += texte(85, y + 22, titre, 22, "#fff", true) + (sous ? texte(85, y + 46, sous, 14, "#aaa") : "");
  y += sous ? 66 : 44;
};
(async () => {
  /* 1. Sa capture, mesuree. */
  titreRang("1", "Ta capture, mesurée", "Le blanc entre la bulle et le trait gris, mesuré le long de la courbe, au dixième de pixel.");
  const sa = await sharp(path.join(__dirname, "..", "planches", "42-sa-capture.png")).resize(137 * 3, 136 * 3, { kernel: "nearest" }).png().toBuffer();
  img.push({ input: sa, left: 40, top: y });
  const L = ["En haut : 8 pixels de ton écran, soit 4 points.", "En bas : 8 pixels.", "À gauche : 8 pixels.",
    "Tout le long de la courbe, mesuré tous les 10 degrés : entre 7,9 et 8,15 pixels.",
    "La bulle suit donc le trait gris à moins d'un dixième de point près.",
    "Ce que tu vois vient de l'œil : un anneau fin autour d'une courbe paraît",
    "plus large dans les angles qu'en haut et en bas. Le seul remède est un blanc",
    "plus étroit, qui rend l'écart moins visible. Les trois essais ci-dessous."];
  L.forEach((t, i) => svg += texte(490, y + 40 + i * 30, t, 16, i === 4 ? "#e6b297" : "#ddd", i === 4));
  y += 136 * 3 + 40;
  /* 2. Les trois blancs, de pres (telephone, 4 fois). */
  titreRang("2", "Trois blancs, vus de près", "Téléphone de 360 points, agrandi 4 fois. Le trait gris et le mot ne bougent pas : seule la bulle grandit.");
  const opts = [[4, "A, garder", "4 points (aujourd'hui)", false], [3, "B", "3 points", true], [2, "C", "2 points", false]];
  let x = 40;
  for (const [j, lettre, nom, conseil] of opts) {
    svg += `<rect x="${x}" y="${y}" width="364" height="232" rx="12" fill="#1a2121" stroke="${conseil ? "#e6b297" : "#33403f"}" stroke-width="${conseil ? 2 : 1}"/>`;
    svg += texte(x + 14, y + 26, lettre + (conseil ? "   conseillé" : ""), 14, conseil ? "#e6b297" : "#999", true) + texte(x + 350, y + 26, nom, 14, "#eee", true).replace("<text ", '<text text-anchor="end" ');
    img.push({ input: await sharp(path.join(CAP, "zoom-jour" + j + ".png")).resize(344).toBuffer(), left: x + 10, top: y + 42 });
    x += 384;
  }
  y += 252;
  /* 3. La barre entiere, telephone puis ordinateur. */
  titreRang("3", "La barre entière, à sa vraie taille (agrandie 2 fois)", "Téléphone de 360 points, onglet Jouer.");
  for (const [j, lettre, nom] of opts) {
    svg += texte(40, y + 40, lettre, 15, "#e6b297", true) + texte(40, y + 60, nom, 13, "#aaa");
    img.push({ input: await sharp(path.join(CAP, "barre360-jour" + j + ".png")).toBuffer(), left: 240, top: y });
    y += 124;
  }
  svg += texte(85, y + 10, "Ordinateur de 1 280 points, onglet Explorer (taille réelle).", 14, "#aaa");
  y += 30;
  for (const [j, lettre0] of opts) { const lettre = lettre0[0];
    svg += texte(40, y + 38, lettre, 15, "#e6b297", true);
    img.push({ input: await sharp(path.join(CAP, "barre1280-jour" + j + ".png")).resize(1100).toBuffer(), left: 70, top: y });
    y += 76;
  }
  y += 10;
  const notes = ["Dans les trois cas, la barre garde sa hauteur, les mots restent à leur place et le blanc entre les mots ne change pas.",
    "Le même blanc partout : barre de l'application, pages à lire, à toutes les largeurs et dans les dix langues."];
  notes.forEach((t, i) => svg += texte(40, y + 14 + i * 24, t, 15, "#ccc"));
  const H = y + 70;
  const fond = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><rect width="100%" height="100%" fill="#101414"/>
<rect x="40" y="28" width="118" height="26" rx="4" fill="#e6b297"/>${texte(99, 46, "PLANCHE 42", 13, "#1b1f1f", true, true)}
${texte(40, 96, "La bulle de l'onglet choisi et le trait gris", 28, "#fff", true)}
${texte(40, 126, "Ta remarque : « à un ou deux pixels près, la bulle n'épouse pas parfaitement le contour gris ».", 15, "#aaa")}${svg}</svg>`;
  await sharp(Buffer.from(fond)).composite(img).png().toFile(path.join(__dirname, "..", "planches", "42-bulle-et-trait-gris.png"));
  console.log("ok", H);
})();
