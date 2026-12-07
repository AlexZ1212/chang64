/* Planche 39 (7/12) : le picto de la carte des tournois, avant et apres.
   Alexandre : « Vérifie le picto dans jouer sur les tournoi, hier j'ai cru voir un bug ».
   « Avant » refait EXACTEMENT ce que faisait tnPicto() en ligne : il prenait le dessin
   d'« En ligne » et cherchait le globe a sa place d'avant le lot 3 ; ne le trouvant
   plus, il ajoutait la coupe par-dessus. « Apres » : PICTOS.tournoi.
     Depuis src/ : node ../design/refonte-ui/lots/8-pictos/planche39.js <sortie.png> */
const fs = require("fs"), path = require("path"), sharp = require("sharp");
const P = require(path.join(__dirname, "..", "..", "..", "..", "src", "pictos_build.js"));
const tn = fs.readFileSync(path.join(__dirname, "..", "..", "..", "..", "src", "tournoi_ecrans.js"), "utf8");
const COUPE = tn.split('const TN_COUPE = "')[1].split('"')[0];

function ancien() {
  let d = P.PICTOS.enligne;
  const coupe = '<g transform="translate(12 -12) scale(.48)"><g transform="scale(.1875) translate(-128 -128)"><path fill="currentColor" d="' + COUPE + '"/></g></g>';
  const i = d.lastIndexOf('<g transform="translate(12 -12)');
  return i < 0 ? d + coupe : d.slice(0, i) + coupe + "</g>";
}
const avant = ancien(), apres = P.PICTOS.tournoi;
if (avant.indexOf(P.GLOBE_LANGUE) < 0) throw new Error("l'avant ne reproduit pas le bug");
if (apres.indexOf(P.GLOBE_LANGUE) >= 0 || apres.split(COUPE).length !== 2) throw new Error("l'apres porte encore le globe");

/* Les couleurs du theme violet de sa capture, et celles du theme par defaut. */
const THEMES = [
  { nom: "Thème violet (ta capture)", fond: "#1d1a2b", carre: "#28233a", bord: "#4a4166", encre: "#bba3ea", oeil: "#28233a" },
  { nom: "Thème de base", fond: "#151a1a", carre: "#232a2a", bord: "#3a4444", encre: "#e6b297", oeil: "#232a2a" }
];
const F = 'font-family="Arial, sans-serif"';
const carre = (x, y, cote, dessin, th) =>
  `<rect x="${x}" y="${y}" width="${cote}" height="${cote}" rx="${cote * 0.2}" fill="${th.carre}" stroke="${th.bord}" stroke-width="2"/>` +
  `<svg x="${x + cote * 0.1}" y="${y + cote * 0.1}" width="${cote * 0.8}" height="${cote * 0.8}" viewBox="-24 -24 48 48" color="${th.encre}" style="--oeil:${th.oeil}">${dessin.split("var(--oeil)").join(th.oeil)}</svg>`;
let c = "", y = 170;
for (const th of THEMES) {
  c += `<rect x="30" y="${y - 20}" width="1140" height="330" rx="14" fill="${th.fond}"/>`;
  c += `<text x="60" y="${y + 18}" ${F} font-size="16" letter-spacing="1" fill="#aaa">${th.nom.toUpperCase()}</text>`;
  c += `<text x="60" y="${y + 60}" ${F} font-size="15" fill="#ddd">Avant</text>` + carre(60, y + 75, 200, avant, th);
  c += `<text x="330" y="${y + 60}" ${F} font-size="15" fill="#e6b297" font-weight="bold">Après</text>` + carre(330, y + 75, 200, apres, th);
  c += `<text x="640" y="${y + 60}" ${F} font-size="15" fill="#ddd">Taille réelle (56 points), avant puis après</text>` + carre(640, y + 75, 56, avant, th) + carre(720, y + 75, 56, apres, th);
  y += 360;
}
const notes = [
  "Avant : la coupe est posée par-dessus le globe de « Contre un joueur en ligne », qui reste dessous.",
  "Le haut du globe dépasse de la coupe : c'est ce que tu as vu. En ligne depuis le lot 3 (6/12).",
  "Après : un pion et la coupe, rien d'autre. Placés par la règle des médailles, comme les autres",
  "cartes à deux dessins : la coupe en haut à droite, de la largeur du globe, avec un vrai vide."
];
notes.forEach((t, i) => c += `<text x="40" y="${y + 10 + i * 26}" ${F} font-size="15" fill="#ccc">${t.replace(/« /g, "« ").replace(/ »/g, " »")}</text>`);
const H = y + 120;
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="${H}"><rect width="100%" height="100%" fill="#101414"/>
<rect x="30" y="28" width="118" height="26" rx="4" fill="#e6b297"/><text x="89" y="46" text-anchor="middle" ${F} font-size="13" font-weight="bold" fill="#1b1f1f">PLANCHE 39</text>
<text x="30" y="96" ${F} font-size="28" font-weight="bold" fill="#fff">Le picto de la carte des tournois, dans Jouer</text>
<text x="30" y="126" ${F} font-size="15" fill="#aaa">Le dessin réel, calculé comme sur le site, avant et après la correction.</text>${c}</svg>`;
sharp(Buffer.from(svg)).png().toFile(process.argv[2]).then(() => console.log("ok"));
