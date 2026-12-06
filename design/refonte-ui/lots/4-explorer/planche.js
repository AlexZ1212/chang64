/* Refonte UI, lot 4 « Explorer » : la planche avant/apres (2026-12-06).

     node planche.js

   Planche 18 : Explorer aux trois largeurs, capture sur le vrai site avant et
   apres le lot (scenes.js), puis la question de la largeur sur ordinateur. */
const path = require("path");
const { planche, coupe, RACINE } = require("../../passe2/outils/planche.js");
const CAP = path.join(RACINE, "design", "refonte-ui", "captures");
const AVANT = path.join(CAP, "lot4-explorer-avant", "onglets"), APRES = path.join(CAP, "lot4-explorer-apres", "onglets"), B = path.join(CAP, "lot4-explorer-b", "onglets");
const SORTIE = path.join(__dirname, "planches");
const STYLE = `
.rang{align-items:flex-start}
.vue img{outline:1px solid rgba(234,236,234,.14);border-radius:4px}
.vue.t img{width:300px}.vue.m img{width:430px}.vue.o img{width:530px}
h2{font:600 22px/1.2 'Source Serif 4',Georgia,serif;margin:30px 0 6px}
h2 small{font:400 14px Archivo;color:#96A5A5;margin-left:8px}
table{border-collapse:collapse;margin:6px 0 22px;font-size:15px}
th{font:600 12.5px Archivo;letter-spacing:.06em;text-transform:uppercase;color:#96A5A5;text-align:left;padding:8px 22px 8px 0;border-bottom:1px solid rgba(234,236,234,.22)}
td{padding:9px 26px 9px 0;border-bottom:1px solid rgba(234,236,234,.1);vertical-align:top}
td.ou{color:#96A5A5}
td b{font-weight:600;color:#DDAE95}
`;
/* Jamais « : ; ! ? » ni un guillemet seul en debut de ligne. */
const ins = h => h.replace(/>([^<]+)</g, (x, t) => ">" + t.replace(/« /g, "« ").replace(/ »/g, " »").replace(/ ([:;!?›|])/g, " $1") + "<");
const vue = (titre, src, c) => `<div class="vue ${c}"><small>${titre}</small><img src="${src}" alt=""></div>`;
const nom = (n, titre, texte, gris) => `<div class="nom"><i class="lettre${gris ? " gris" : ""}" style="font-style:normal">${n}</i><b>${titre}</b><span>${texte}</span></div>`;
(async () => {
  /* Le banc capture le telephone a 2 pixels par point, la tablette et l ordinateur a 1 : h est donne pour 2 pixels par point. */
  const c = async (dossier, f, cle, h) => coupe(path.join(dossier, f), path.join(CAP, "lot4-coupes", cle + ".png"), 0, h);
  const L = [["360", "Téléphone", "360 points de large. Les cartes prennent la largeur de l'écran, comme celles de Jouer et de Résoudre : 344 au lieu de 310.", "t", 740],
    ["768", "Tablette", "768 points. Deux colonnes, la même grille que Résoudre : 364 par carte, 12 entre les deux.", "m", 310],
    ["1280", "Ordinateur", "1280 points. Le titre et les cartes s'alignent sur les bords de la barre d'onglets.", "o", 300]];
  let corps = "", n = 0;
  for (const [l, t, texte, cl, h] of L) {
    const a = await c(AVANT, "5-explorer_fr_" + l + ".png", "avant-" + l, h), p = await c(APRES, "5-explorer_fr_" + l + ".png", "apres-" + l, h);
    corps += `<div class="rang">${nom(++n, t, texte)}${vue("Aujourd'hui", a, cl)}${vue("Après", p, cl)}</div>`;
  }
  const a1280 = await c(APRES, "5-explorer_fr_1280.png", "apres-1280", 300), b1280 = await c(B, "5-explorer_fr_1280.png", "b-1280", 300);
  const jouer = await c(AVANT, "1-jouer_fr_1280.png", "jouer-1280", 300), resoudre = await c(AVANT, "3-resoudre_fr_1280.png", "resoudre-1280", 300);
  corps += `<h2>Une question : la largeur sur ordinateur</h2>` +
    `<div class="rang">${nom(4, "Deux largeurs possibles", "Sur ordinateur, les écrans à cartes n'ont pas tous la même largeur aujourd'hui. À gauche, Explorer garde toute la largeur, comme Jouer et Analyser. À droite, il prend la colonne de Résoudre.")}${vue("A | Toute la largeur : deux cartes de 534", a1280, "o")}${vue("B | La colonne de Résoudre : deux cartes de 374", b1280, "o")}</div>` +
    `<div class="rang">${nom("=", "Pour comparer", "Jouer et Résoudre aujourd'hui, sur ordinateur. Aucun des deux ne change dans ce lot.", true)}${vue("Jouer : toute la largeur", jouer, "o")}${vue("Résoudre : colonne de 760", resoudre, "o")}</div>`;
  const C = (a, b, d) => `<tr><td class="ou">${a}</td><td>${b}</td><td>${d}</td></tr>`;
  corps += `<h2>Les mesures <small>relevées dans le navigateur, en points</small></h2><table><tr><th>Quoi</th><th>Aujourd'hui</th><th>Après</th></tr>` +
    C("Grand cadre autour des cartes", "oui (fond, filet, 16 de marge)", "<b>aucun</b>") +
    C("« Explorer »", "petite étiquette en capitales, Archivo 13", "<b>titre d'écran</b>, Source Serif 22, le même que « Travailler un motif »") +
    C("Phrase sous le titre", "12,5 points, grise", "12,5 points, grise (inchangée)") +
    C("Téléphone : bord gauche et largeur des cartes", "25 et 310", "<b>8 et 344</b> (Jouer, Résoudre, Analyser : 8 et 344)") +
    C("Téléphone : espace entre deux cartes", "10", "10") +
    C("Tablette : largeur des cartes", "347", "<b>364</b> (Résoudre : 364)") +
    C("Ordinateur : largeur des cartes", "517", "<b>534</b> (choix A) ou 374 (choix B)") +
    C("Hauteur d'une carte, picto, titre de carte", "90, 56, 19", "90, 56, 19") + `</table>` +
    `<p class="note">Aucun texte ne change, aucun lien ne bouge : les cinq cartes mènent aux mêmes pages. Vérifié aussi en allemand, la langue aux mots les plus longs.</p>`;
  await planche("18-explorer", "Explorer : les cartes sortent du grand cadre", "Ton choix de la planche 4, branché dans le vrai site. À gauche le site d'aujourd'hui, à droite le site après le lot, <b>aux trois largeurs</b>.", ins(corps), SORTIE, STYLE);
})();
