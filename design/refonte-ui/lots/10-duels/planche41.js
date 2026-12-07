/* Planche 41 (lot 10, 7/12) : les medailles des duels entre membres, candidats.
   Depuis src/ : node ../design/refonte-ui/lots/10-duels/planche41.js */
const path = require("path"), sharp = require("sharp");
const C = require("./candidats.json"), M = require(path.join(__dirname, "..", "..", "..", "..", "src", "badges-medailles.json"));
const F = 'font-family="Arial, sans-serif"';
const ech = s => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/« /g, "« ").replace(/ »/g, " »");
const METAL = { or: ["#d8b25a", "#c9a14a", "#2b2416"], argent: ["#d4d7da", "#b9bec3", "#1d2226"], bronze: ["#c98d5c", "#b47a4c", "#2a1a10"] };
/* Une medaille : la face, et le dessin grave (son jour prend la couleur de la face, comme sur le site). */
const med = (x, y, r, dessin, metal) => { const [face, bord, encre] = METAL[metal];
  return `<circle cx="${x}" cy="${y}" r="${r}" fill="${bord}"/><circle cx="${x}" cy="${y}" r="${r * 0.86}" fill="${face}"/>` +
    `<svg x="${x - r * 0.72}" y="${y - r * 0.72}" width="${r * 1.44}" height="${r * 1.44}" viewBox="-24 -24 48 48" color="${encre}">${dessin.split("var(--oeil)").join(face)}</svg>`; };
const texte = (x, y, t, taille, couleur, gras, milieu) => `<text x="${x}" y="${y}" ${F} font-size="${taille}" fill="${couleur}"${gras ? ' font-weight="bold"' : ""}${milieu ? ' text-anchor="middle"' : ""}>${ech(t)}</text>`;
const lignes = (x, y, t, n, taille, couleur) => { const m = t.replace(/« /g, "« ").replace(/ »/g, " »").split(" "), L = []; let l = ""; for (const w of m) { if ((l + " " + w).length > n) { L.push(l); l = w; } else l = l ? l + " " + w : w; } L.push(l);
  return L.map((s, i) => texte(x, y + i * (taille + 5), s, taille, couleur, false, true)).join(""); };
let c = "", y = 160;
const rang = (num, titre, sous, metal, opts, refs) => {
  c += `<rect x="40" y="${y}" width="30" height="30" rx="5" fill="#e6b297"/>` + texte(55, y + 21, num, 17, "#1b1f1f", true, true);
  c += texte(85, y + 22, titre, 22, "#fff", true) + texte(85, y + 46, sous, 14, "#aaa");
  let x = 140; const yy = y + 130;
  for (const [cle, lettre, conseil] of opts) {
    const o = C[cle.split(":")[0]][cle.split(":")[1]];
    c += `<rect x="${x - 95}" y="${yy - 70}" width="190" height="260" rx="12" fill="#1a2121" stroke="${conseil ? "#e6b297" : "#33403f"}" stroke-width="${conseil ? 2 : 1}"/>`;
    c += texte(x - 80, yy - 46, lettre + (conseil ? "  conseillé" : ""), 13, conseil ? "#e6b297" : "#999", true);
    c += med(x, yy + 20, 52, o.dessin, metal) + lignes(x, yy + 100, o.nom, 22, 14, "#eee") + lignes(x, yy + 140, o.note, 26, 12, "#999");
    x += 210;
  }
  if (refs.length) {
    c += texte(x - 70, yy - 46, "POUR COMPARER", 12, "#888", true);
    for (const [k, nom] of refs) { c += med(x, yy + 20, 40, M[k][1], M[k][0]) + texte(x, yy + 84, nom, 12, "#bbb", false, true); x += 120; }
  }
  y += 340;
};
rang("1", "« Duel remporté »", "Gagner un duel d'exercices contre un membre (argent).", "argent",
  [["mb_defi_gagne:pionsEclairEtoile", "A", true], ["mb_defi_gagne:eclairEtoile", "B", false], ["mb_defi_gagne:actuel", "C, garder", false]],
  [["duel_gagne", "Touché !"], ["jeu_blitz", "Éclair (blitz)"]]);
rang("2", "« Par avion »", "Inviter un membre à un duel d'exercices (bronze).", "bronze",
  [["mb_defi:actuel", "A, garder", true], ["mb_defi:avionEclair", "B", false]],
  [["duel_lien", "Gant jeté"]]);
rang("3", "« Match retour »", "Une revanche en direct entre membres (argent). Les derniers cavaliers face à face du site.", "argent",
  [["mp_revanche:pionsBoucle", "A", true], ["mp_revanche:actuel", "B, garder", false]],
  [["ami_revanche", "Revanche !"], ["ami_partie", "Fair-play"]]);
const notes = [
  "Déjà fait : la fenêtre de fin d'un duel entre membres porte la médaille « Touché ! », donc deux pions et un éclair.",
  "Le menu porte l'éclair seul sur « Duels entre membres ». L'écran des duels n'a pas d'autre picto."
];
notes.forEach((t, i) => c += texte(40, y + 10 + i * 24, t, 15, "#ccc"));
const H = y + 70;
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="${H}"><rect width="100%" height="100%" fill="#101414"/>
<rect x="40" y="28" width="118" height="26" rx="4" fill="#e6b297"/>${texte(99, 46, "PLANCHE 41", 13, "#1b1f1f", true, true)}
${texte(40, 96, "Les médailles des duels entre membres", 28, "#fff", true)}
${texte(40, 126, "Ta demande : décliner le dessin des duels partout où il y a des duels entre membres. Il reste trois médailles à trancher.", 15, "#aaa")}${c}</svg>`;
sharp(Buffer.from(svg)).png().toFile(path.join(__dirname, "planches", "41-medailles-duels-membres.png")).then(() => console.log("ok"));
