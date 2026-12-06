/* Refonte UI, passe 2 (2026-12-06) : les trois planches des remarques
   d'Alexandre (picto du duel, « A toi », medailles). Lit les captures du banc
   (captures/passe2, voir ../scenes.js) et ecrit ../planches/*.png.
   node planches_remarques.js [duel] [atoi] [medailles] */
const path = require("path");
const { planche, coupe, RACINE } = require("./planche.js");
const { medaille } = require("./medaille.js");
const { G } = require("./glyphes_duel.js");
const MD = require(path.join(RACINE, "src", "badges-medailles.json"));
const CAP = path.join(RACINE, "design", "refonte-ui", "captures", "passe2");
const SORTIE = path.join(__dirname, "..", "planches");
const quoi = process.argv.slice(2);
const veut = n => !quoi.length || quoi.includes(n);
const rang = (lettre, nom, texte, vues, gris) => `<div class="rang"><div class="nom"><i class="lettre${gris ? " gris" : ""}" style="font-style:normal">${lettre}</i><b>${nom}</b><span>${texte}</span></div>${vues.join("")}</div>`;
const vue = (titre, src, extra) => `<div class="vue"><small>${titre}</small><img src="${src}" alt="">${extra || ""}</div>`;

async function duel() {
  const lignes = [
    ["actuel", "", "Aujourd'hui", "Deux épées croisées. À la taille du menu, on voit surtout une croix.", true],
    ["cavaliers2", "A", "Deux cavaliers face à face", "Un clair, un sombre, nez à nez : deux camps qui s'affrontent, avec les pièces du site."],
    ["eclair", "B", "Deux pions et un éclair", "Le signe du « contre » des jeux : deux joueurs, un éclair entre eux."],
    ["vs", "C", "Les lettres VS", "Le plus direct. Ce sont des lettres, pas un dessin : le seul picto du site dans ce cas."],
    ["pions", "D", "Pion clair contre pion sombre", "Proche de la carte « Contre un ami » (deux pions), en plus contrasté."]
  ];
  let corps = "";
  for (const [k, lettre, nom, texte, gris] of lignes) {
    const m = await coupe(path.join(CAP, "duel", "duel-menu-" + k + "_fr_360.png"), path.join(CAP, "coupes", "duel-menu-" + k + ".png"), 188, 126);
    const c = await coupe(path.join(CAP, "duel", "duel-carte-" + k + "_fr_360.png"), path.join(CAP, "coupes", "duel-carte-" + k + ".png"), 296, 150);
    const sym = k === "actuel" ? MD.duel_gagne[1] : '<g transform="scale(1.02)">' + G[k].svg + "</g>";
    const med = `<div class="vue"><small>La médaille « Touché ! »</small><div class="med">${medaille("argent", sym, { taille: 104 })}${medaille("argent", sym, { taille: 46 })}${medaille("ombre", sym, { taille: 46 })}</div></div>`;
    corps += rang(lettre || "•".replace("•", "="), nom, texte, [vue("Dans le menu", m), vue("Carte de Résoudre", c), med], gris);
  }
  corps += `<p class="note">Le dessin choisi remplace les épées partout : la ligne du menu, la carte « Duel d'exercices » et les médailles des duels. Les captures sont celles du vrai site, à la largeur d'un téléphone (360 points).</p>`;
  await planche("1-picto-duel", "Le picto des duels", "Tu ne comprends pas le picto de <b>Duels entre membres</b>, même en trait. Voici quatre dessins sans épée, montrés là où le picto apparaît.", corps, SORTIE);
}

async function atoi() {
  const lignes = [
    ["0", "", "Aujourd'hui", "Deux formules (« À toi. » et « À toi de jouer. ») et deux présentations : l'éléphant dans l'exercice, pas dans la partie.", true],
    ["a", "A", "La même boîte, l'éléphant partout", "Le plus petit changement : l'éléphant arrive aussi dans la partie."],
    ["b", "B", "L'éléphant te parle, sans boîte", "Plus de fond sombre ni de filet : le message ne ressemble plus à un bouton."],
    ["c", "C", "Une ligne d'état, sans éléphant", "Un simple filet cuivre. L'éléphant ne revient que pour réagir : réussi ou raté."]
  ];
  let corps = "";
  for (const [k, lettre, nom, texte, gris] of lignes) {
    const e = await coupe(path.join(CAP, "atoi", "atoi-exo-" + k + "_fr_360.png"), path.join(CAP, "coupes", "atoi-exo-" + k + ".png"), 318, 196);
    const p = await coupe(path.join(CAP, "atoi", "atoi-partie-" + k + "_fr_360.png"), path.join(CAP, "coupes", "atoi-partie-" + k + ".png"), 296, 176);
    corps += rang(lettre || "=", nom, texte, [vue("Dans un exercice", e), vue("Dans une partie", p)], gris);
  }
  const e2 = await coupe(path.join(CAP, "atoi", "atoi-exo-court_fr_360.png"), path.join(CAP, "coupes", "atoi-exo-court.png"), 318, 196);
  const p2 = await coupe(path.join(CAP, "atoi", "atoi-partie-court_fr_360.png"), path.join(CAP, "coupes", "atoi-partie-court.png"), 296, 176);
  corps += `<h1 style="font-size:22px;margin-top:26px">Et les mots ?</h1><p class="intro">Les lignes A, B et C disent partout « À toi de jouer. ». L'autre choix est la formule courte, « À toi. », montrée ici dans la présentation A.</p>` +
    rang("2", "« À toi. » partout", "Plus court. Seul dans la partie, il est un peu sec.", [vue("Dans un exercice", e2), vue("Dans une partie", p2)], true);
  corps += `<p class="note">Captures du vrai site à 360 points. La même règle vaudra pour les finales, les leçons, les parties entre membres et la correspondance, dans les 10 langues.</p>`;
  await planche("2-a-toi", "« À toi » : une formule, une présentation", "Aujourd'hui, le site dit la même chose de deux façons. Les lignes A, B et C montrent trois présentations uniques, sur les deux écrans.", corps, SORTIE);
}

async function medailles() {
  const { composer } = require("./regles_medailles.js");
  const ids = [["ouv_gambit_dame", "Gambit dame"], ["ch_securite", "Rien en prise"], ["ch_histoire", "Remonter le temps"], ["ch_regles", "Arbitre"], ["ch_menaces", "D'une pierre deux coups"], ["mp_1", "Pièce touchée"], ["theme_knight_fork_100", "Couvert d'argent"]];
  const lignes = [
    [null, "", "Aujourd'hui", "Le petit dessin est posé sur la pièce : les deux formes entrent l'une dans l'autre.", true],
    ["diagonale", "A", "En diagonale, avec un vrai vide", "La pièce en bas à gauche, le petit dessin en haut à droite. Rien ne se touche, aucun trait creux."],
    ["cote", "B", "Côte à côte", "Les deux dessins posés sur la même ligne. Le petit dessin est plus grand, la pièce plus petite."],
    ["exergue", "C", "Comme une pièce de monnaie", "La pièce seule au centre, un filet, puis le petit dessin dessous. Très net, mais le petit dessin devient minuscule."]
  ];
  let corps = "";
  for (const [regle, lettre, nom, texte, gris] of lignes) {
    let cases = "";
    for (const [id, titre] of ids) {
      const sym = regle ? (await composer(MD[id][1], regle)).sym : MD[id][1];
      cases += `<div class="vue cm"><small>${titre}</small>${medaille(MD[id][0], sym, { taille: 118 })}<div class="med">${medaille(MD[id][0], sym, { taille: 46 })}${medaille("ombre", sym, { taille: 46 })}</div></div>`;
    }
    corps += rang(lettre || "=", nom, texte, [cases], gris);
  }
  corps += `<p class="note">Sous chaque grande médaille : sa taille réelle dans la page des badges, gagnée puis pas encore gagnée. La règle choisie s'appliquera aux 111 médailles qui portent un petit dessin.</p>`;
  await planche("3-medailles", "Les médailles : deux dessins qui ne se touchent plus", "Tu trouves que les formes entrent les unes dans les autres. Voici trois façons de composer une médaille, sur sept médailles d'aujourd'hui.", corps, SORTIE,
    ".cm{width:124px;text-align:center}.cm small{min-height:32px;text-transform:none;letter-spacing:0;line-height:1.25}.cm>svg{display:block;margin:0 auto}.cm .med{justify-content:center;margin-top:8px;gap:6px}.rang{gap:14px}");
}

async function direction() {
  const c = async (n, y, h) => coupe(path.join(CAP, "dir", n + "_fr_360.png"), path.join(CAP, "coupes", n + "-" + y + ".png"), y, h);
  const duo = async (titre, texte, n0, n1, y, h, t0, t1) => `<div class="rang"><div class="nom"><b>${titre}</b><span>${texte}</span></div>${vue(t0 || "Aujourd'hui", await c(n0, y, h))}${vue(t1 || "Proposition", await c(n1, y, h))}</div>`;
  let corps = await duo("Explorer", "Aujourd'hui, cinq cartes dans un grand cadre. Proposition : les cartes sont posées sur la page, le titre devient un vrai titre d'écran.", "dir-explorer-0", "dir-explorer-a", 0, 640);
  corps += await duo("Sous l'échiquier", "L'éléphant arrive dans la partie (ton choix de la planche 2). La feuille de partie ne change pas : tu la trouves plus claire avec son cadre.", "dir-partiebas-0", "dir-partiebas-a", 0, 470);
  corps += await duo("La partie", "Tu as choisi A : l'échiquier et les pendules gardent leur cadre. B, sans cadre, est écarté.", "dir-partie-0", "dir-partie-b", 0, 632, "A, les cadres gardés", "B, sans cadre");
  corps += `<p class="note">L'onglet Jouer ne change pas : ses trois cartes à picto servent de modèle aux autres écrans. La barre d'onglets reste telle quelle. Captures du vrai site à 360 points.</p>`;
  await planche("4-direction-appli", "La direction : la même maison, mieux rangée", "Tu gardes les couleurs, les cartes à picto, les médailles et la barre d'onglets. Ce qui te gêne : trop de boîtes, des écrans pas pareils. Première règle : <b>des cartes ne s'enferment pas dans un grand cadre</b> (Explorer).", corps, SORTIE, ".nom{width:210px}");
  const trio = async (titre, texte, n, y, h) => `<div class="rang"><div class="nom"><b>${titre}</b><span>${texte}</span></div>${vue("Aujourd'hui", await c(n + "-0", y, h))}${vue("A, les onglets du site en plus", await c(n + "-a", y, h))}${vue("B, l'en-tête d'aujourd'hui", await c(n + "-b", y, h))}</div>`;
  let c2 = await trio("Une page d'ouverture", "Dans A comme dans B : l'échiquier dans le même cadre que partout, les flèches et les légendes sorties du cadre, la ligne de coups sans boîte, les deux boutons côte à côte. A ajoute la barre d'onglets du site (Explorer allumé) au-dessus du menu des rubriques, qui reste : on passe toujours d'Ouvertures à Lexique en un clic. B garde l'en-tête d'aujourd'hui.", "dir-ouverture", 0, 1380);
  c2 += `<p class="note">Aucun texte n'est changé. La même règle vaudra pour toutes les pages à lire : ouvertures, motifs, finales, pièges, lexique.</p>`;
  await planche("5-direction-page-ouverture", "Les pages à lire : les mêmes éléments que le reste du site", "Deuxième règle proposée : <b>les mêmes éléments partout</b>. Le même cadre d'échiquier, les mêmes boutons, et, dans A, la même barre d'onglets.", c2, SORTIE, ".nom{width:210px}");
}

async function lecture() {
  const duo = async (titre, texte, k, h) => `<div class="rang"><div class="nom"><b>${titre}</b><span>${texte}</span></div>${vue("Aujourd'hui", await coupe(path.join(CAP, "lec", "lec-" + k + "-0_fr_360.png"), path.join(CAP, "coupes", "lec-" + k + "-0.png"), 0, h))}${vue("Proposition", await coupe(path.join(CAP, "lec", "lec-" + k + "-a_fr_360.png"), path.join(CAP, "coupes", "lec-" + k + "-a.png"), 0, h))}</div>`;
  let corps = await duo("La liste des ouvertures", "La barre d'onglets du site s'ajoute au-dessus du menu des rubriques, qui reste. Le reste de la page ne bouge pas.", "ouvertures-index", 690);
  corps += await duo("Un terme du lexique", "L'échiquier garde un cadre, la légende en sort. Les boutons prennent toute la largeur, ou se rangent côte à côte quand ils tiennent à deux sur la ligne (planche 5).", "lexique", 1150);
  corps += await duo("Une finale", "Les flèches et la légende sortent du cadre de l'échiquier.", "finale", 770);
  corps += await duo("Un piège d'ouverture", "La ligne de coups perd sa boîte, l'échiquier prend le même cadre que partout.", "piege", 1190);
  corps += `<p class="note">Simulation posée sur les vraies pages, à 360 points. Aucun texte n'est changé.</p>`;
  await planche("6-simulation-pages-a-lire", "Simulation : quatre autres pages à lire", "La proposition A de la planche 5 (les onglets du site en plus du menu des rubriques), appliquée à quatre autres pages. À gauche aujourd'hui, à droite la proposition.", corps, SORTIE, ".nom{width:210px}");
}

(async () => {
  if (veut("lecture")) await lecture();
  if (veut("direction")) await direction();
  if (veut("medailles")) await medailles();
  if (veut("duel")) await duel();
  if (veut("atoi")) await atoi();
})();
