# Refonte UI, deuxième passe : les choix d'Alexandre

Dimanche 6 décembre 2026. Deuxième passe, reprise de zéro après le refus de la
première (voir `../retours-alexandre-6-12.md`). Rien n'est changé dans le site :
tout ce qui suit est décidé sur planches, à brancher plus tard (étape 5, après
le chantier 12).

Les planches sont dans `planches/`, les outils qui les fabriquent dans `outils/`
et `scenes.js` (voir « Refaire les planches » en bas).

## 1. Ses trois remarques (QCM du 6/12, planches 1 à 3)

| Sujet | Son choix | Ce que ça veut dire |
|---|---|---|
| Picto des duels | **A, deux cavaliers face à face** | Un cavalier clair (en contour) et un cavalier sombre (plein), nez à nez. Remplace les épées croisées partout : ligne « Duels entre membres » du menu, carte « Duel d'exercices » de Résoudre, médailles des duels (« Touché ! »). Dessin : `outils/glyphes_duel.js`, entrée `cavaliers2`. |
| Médailles à deux dessins | **A, en diagonale, avec un vrai vide** | La pièce en bas à gauche, le petit dessin en haut à droite. Les deux ne se touchent jamais (au moins 2,6 unités de vide sur un symbole de 48), plus aucun trait creux qui mord dans la pièce. Règle : `outils/regles_medailles.js`, entrée `diagonale`. Vaut pour les 111 médailles qui portent un petit dessin. |
| « À toi », la présentation | **A, la même boîte, l'éléphant partout** | La présentation des exercices (boîte sombre, filet cuivre, éléphant à gauche) s'étend aux parties, aux finales, aux leçons, aux parties entre membres et à la correspondance. |
| « À toi », les mots | **« À toi de jouer. » partout** | Avec la précision quand il y en a une : « À toi de jouer. Un seul coup suffit. » (tient sur une ligne à 360 points). À aligner dans les 10 langues au moment du lot. |

Pistes écartées : deux pions et un éclair, les lettres VS, pion clair contre
pion sombre ; médailles côte à côte ou « pièce de monnaie » (exergue) ;
éléphant sans boîte, ligne d'état sans éléphant ; « À toi. » court.

## 2. Ses goûts (QCM du 6/12)

- **Sites qui lui plaisent** : presque tous ceux proposés (Chess.com, Duolingo,
  un journal ou une revue), **sauf Lichess, « horrible »**. Ses mots : « Attention
  il ne faut pas les copier. Il faut que notre site ait sa propre personnalité
  et design system. On a notre éléphant qui est en flat design, on ne le change
  pas. Je ne veux pas d'un éléphant mascotte. »
- **À garder absolument** : les couleurs (ardoise, cuivre, vert de l'échiquier),
  les cartes avec picto, les médailles en relief. (Il n'a pas coché les titres
  en Source Serif : la police reste dans l'identité, mais elle n'est pas
  intouchable dans son emploi.)
- **Ce qui le gêne** : trop de boîtes (cadres dans des cadres, filets partout),
  des écrans pas pareils (tailles, espacements, boutons différents), et « rien
  de précis » : il veut surtout plus de soin dans les détails.
- **Barre d'onglets** : **il la garde telle quelle** (capsule, onglet actif en
  cuivre). On n'y touche pas.

Ce que j'en déduis (interprétation, pas ses mots) : il ne veut pas un nouveau
« style », il veut le site d'aujourd'hui mieux rangé. Ni austère (Lichess), ni
mascotte. Le travail est un système : moins de cadres, les mêmes tailles et les
mêmes boutons partout, des détails soignés.

## 3. La direction : « la même maison, mieux rangée » (QCM du 6/12, planches 4 à 6)

Il valide la direction : « Oui, on part là-dessus ». On garde l'allure
d'aujourd'hui (couleurs, cartes à picto, médailles en relief, barre d'onglets en
capsule) et on range. Pas de nouveau style.

| Sujet | Son choix | Ce que ça veut dire |
|---|---|---|
| Explorer | **Les cartes sortent du grand cadre** | Les cinq cartes sont posées sur la page, « Explorer » devient un titre d'écran (Source Serif, comme « Contre l'ordinateur »). Planche 4, première ligne. |
| Feuille de partie | **On n'y touche pas** | Ses mots : « La feuille de partie était plus claire avant. » Le tableau garde son propre cadre dans le panneau. |
| Échiquier et pendules en partie | **A, les cadres gardés** | Ses mots : « pour la partie, c'est bien de garder A avec le cadre. » La version sans cadre est écartée. |
| Pages à lire (ouvertures, motifs, finales, pièges, lexique) | **A, les onglets du site en plus** | La barre d'onglets du site (Explorer allumé) s'ajoute au-dessus du menu des rubriques, qui reste tel quel. L'échiquier prend le même cadre que dans l'appli, les flèches et les légendes sortent du cadre, la ligne de coups perd sa boîte, les boutons prennent toute la largeur ou se rangent côte à côte quand ils tiennent à deux. Aucun texte changé. Planches 5 et 6. |

Deux leçons de cette passe, à garder pour la suite :

- **La règle « un cadre ne contient jamais un autre cadre » n'est PAS générale.**
  Il la prend pour des cartes enfermées dans un grand cadre (Explorer), il la
  refuse pour un tableau dans un panneau (feuille de partie). Chaque cas se
  montre sur capture avant d'être décidé.
- **Ne jamais retirer un chemin d'un clic.** Ma première simulation remplaçait
  le menu des rubriques par la barre d'onglets : passer d'Ouvertures à Lexique
  demandait deux clics. Son objection : « comment tu fais pour passer de par
  exemple Ouverture à Lexique en un clic ? ». D'où la version A, qui ajoute sans
  rien retirer.

Sur la méthode, ses demandes du jour : les planches portent leur numéro à
l'image (« nomme la planche que je sache »), et les captures sont soignées
avant d'être montrées (« Soigne tes captures stp », après un brouillon où
« Explorer » passait à la ligne).

## 4. Les règles retenues (étape 3, version courte)

1. On garde l'allure d'aujourd'hui : couleurs, cartes à picto, médailles en
   relief, barre d'onglets en capsule. Pas de nouveaux arrondis, pas de pilules
   en plus, pas de dégradé décoratif.
2. Les mêmes éléments partout : la barre d'onglets du site sur toutes les
   pages, le même cadre d'échiquier, les mêmes boutons (cuivre plein pour
   l'action principale, contour pour les autres).
3. Des cartes ne s'enferment pas dans un grand cadre. Pour les autres
   emboîtements, on montre avant de décider.
4. Une seule façon de dire « à toi » : la boîte sombre au filet cuivre, avec
   l'éléphant, et « À toi de jouer. ».
5. L'éléphant reste à plat (`src/ds/signe.svg`). Il parle dans la boîte de
   message, il ne devient pas une mascotte.
6. Deux dessins ne se touchent jamais : médailles en diagonale avec un vrai
   vide, picto des duels en deux cavaliers séparés.
7. On ne retire jamais un chemin d'un clic.
8. Le relief reste réservé à ce qu'on gagne (acquis du 28/11).

## 5. Ce qu'il faudra pour brancher (étape 5, après le chantier 12)

Rien n'est codé dans le site. Par lots, du plus petit au plus large :

- **Lot « À toi »** : l'éléphant dans `#status` (partie, ami, en ligne,
  correspondance), les finales et les leçons ; « À toi de jouer. » partout,
  dans les 10 langues (en français : `"Your move. {hint}"` et ses voisins dans
  `src/langues/fr/app.js` ; vérifier les 8 autres langues).
- **Lot picto des duels** : le glyphe `duel_gagne` de `src/pictos_build.js`
  (repris par `PICTOS.defi`), la ligne du menu, la carte « Duel d'exercices »,
  les médailles des duels. Dessin de départ : `outils/glyphes_duel.js`.
- **Lot médailles** : recomposer les 111 médailles à petit dessin de
  `src/badges-medailles.json` avec la règle `diagonale`
  (`outils/regles_medailles.js`), puis une planche complète à lui montrer
  avant publication (pas de dessin en double, les pièces gardent leurs
  contours).
- **Lot Explorer** : les cartes hors du cadre, le titre d'écran.
- **Lot pages à lire** : la barre d'onglets dans l'en-tête des pages
  construites par `src/build_site.js`, le cadre d'échiquier, la ligne de coups,
  les boutons. Styles de départ : `direction.js` (`PAGE_CSS`, `PAGE_JS`).

À signaler à part, vu en passant sur les captures (non traité ici) :
le nom d'ouverture s'affiche en anglais dans une partie en français
(« B40 | Sicilian Defense: French Variation »).

## Refaire les planches

    cd src
    node mesure_planche_ui.js --scenes-de=../design/refonte-ui/passe2/scenes.js --largeurs=360 --langues=fr --sortie=../design/refonte-ui/captures/passe2
    cd ../design/refonte-ui/passe2/outils
    node planches_remarques.js            (ou : duel, atoi, medailles, direction, lecture)

Il faut `src/site/` construit (`node build_site.js`) et les modules de
`src/node_modules` (sharp). Les captures (`captures/`) ne sont pas suivies par
git ; les planches finales (`planches/*.png`) le sont.
