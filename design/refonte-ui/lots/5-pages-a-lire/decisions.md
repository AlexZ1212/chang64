# Lot 5 « pages à lire » : décisions

2026-12-06. Branche `claude/refonte-ui-fable-34282b`. Rien publié.

## Ce qui était déjà choisi

Choix A d'Alexandre sur les planches 5 et 6 de la passe 2 (`passe2/choix-alexandre.md`) :
la barre d'onglets du site s'ajoute au-dessus du menu des rubriques, qui reste ;
l'échiquier prend le cadre de l'appli, les flèches et la légende sortent du cadre,
la ligne de coups perd sa boîte, les boutons prennent toute la largeur ou se rangent
côte à côte quand ils tiennent à deux. Aucun texte changé.

## Ce qu'Alexandre a tranché le 6/12

| Question | Réponse | Planche |
| --- | --- | --- |
| Ce qui reste collé en haut quand la page descend | **B, tout reste collé** (« le logo défile » compliquait la navigation) | 22 |
| Bouton de langue | **« Même hauteur que le burger. Tous les deux sur le même alignement de droite »**, puis **« Il faut même épaisseur de contour, même hauteur de bouton »** | 24, 25 |
| Barre d'onglets | **« Il faut que le menu soit toujours au même endroit »** et **« Il doit glisser en micro animation comme partout ailleurs »**, aussi depuis une page à lire | 25 |
| Bulle de l'onglet allumé (sa capture de téléphone) | **« un espacement identique autour de la bulle »** : commit `390458be5`, puis la bulle posée au dixième de point dans ce lot | 23, 25 |
| Ordre de l'en-tête (sur la planche 21) | **« Pourquoi un ordre différent pour le sous-menu sur mobile et ordi ? Pourquoi tu prends pas en référence ce qu'on a fait pour mobile ? »** : le même ordre partout | 21 |
| Sur téléphone, trois boutons à la suite : un par ligne dans toutes les langues (A), ou comme avant (B). « Montre avant qu'on valide » | **« Ok, A »** : un par ligne | 26 |
| Médailles du podium des tournois (elles montrent toutes « 1-0 ») | **une planche de propositions, après le lot 5** | à faire |

## Ce qui est fait

- **Barre d'onglets** (`ongletsSite()` dans `src/build_site.js`, classe `.sitetabs`) : cinq liens
  vers l'appli (`#onglet=jouer`, `apprendre`, `puzzles`, `edit`, `explore`), écrits avec les mots
  de l'appli dans chaque langue (`langues/<code>/app.js`), aucun texte nouveau. « Explorer » est
  allumé sur une page de rubrique, aucun onglet ne l'est ailleurs (page introuvable).
  Mêmes valeurs que `.tabs` de l'appli.
- **La bulle glisse** : la bulle est un élément posé par le petit script de la page, avec la
  durée (0,36 s) et la courbe de l'appli. Un toucher sur un autre onglet fait glisser la
  bulle, puis l'appli s'ouvre 0,2 seconde après, la barre au même endroit et le même onglet
  allumé. Rien n'attend si le système demande moins de mouvement, ni pour un clic avec une
  touche (nouvel onglet). Le retour par « page précédente » remet la bulle sur « Explorer ».
  Sans script, l'onglet allumé garde son fond.
- **La bulle épouse son onglet** : elle était posée au point entier (`offsetLeft`,
  `offsetWidth`), alors qu'un onglet mesure par exemple 62,3 sur 35,4. Elle est maintenant
  posée sur le rectangle exact, dans les pages (script de la page) et dans l'appli
  (`placerGlisseur` dans `src/ui3.js`, avec deux garde-fous qui gardent l'ancien calcul
  pendant une animation d'échelle). Cela vaut pour toutes les rangées à bulle de l'appli.
- **En-tête** : la ligne du logo prend la hauteur de celle de l'appli (44 points, 28 sous 600),
  la barre tombe donc au même endroit que dans l'appli. Le même ordre à toutes les largeurs :
  le logo (avec le bouton de langue à droite), les onglets, puis les rubriques dessous, à
  gauche. Sur ordinateur les rubriques ne sont donc plus sur la ligne du logo (c'était mon
  choix, « comme aujourd'hui » : Alexandre l'a refusé sur la planche 21). Tout reste collé en haut.
- **Bouton de langue** : construit comme le bouton du menu de l'appli (`.burger`) : un seul
  filet de 1 point, le fond de la page, les mêmes coins, la même hauteur (44, puis 28 sous 600
  avec une zone de 44 qui répond au doigt), le même bord droit, le même survol. L'ancien
  montage (un cadre, 3 points de vide, une pastille pleine) se lisait comme un contour plus épais.
- **Échiquier** (`habiller()`) : le plateau entre dans `.cadre` (fond, filet, coins de 8,
  marge de 10 puis 5 sous 600, ombre : ceux de `.board-frame`). Les flèches et la légende
  sont dehors.
- **Ligne de coups** : plus de boîte, alignée sur le haut du cadre sur ordinateur.
- **Boutons** : la forme de `.btn` (13,5 px, marges 10 et 14, coins de 8, 42,9 points de haut,
  plein et creux à la même hauteur). Les boutons qui se suivent sont réunis dans `.ctas` :
  côte à côte s'ils tiennent, toute la largeur sous 600. Sous 600, à partir de trois boutons,
  un par ligne dans toutes les langues (sinon trois lignes en français, mais un bouton seul
  puis deux côte à côte en allemand, selon la longueur des mots). Validé par Alexandre sur
  la planche 26 (« Ok, A ») : comme avant, sur 20 groupes de trois boutons, 9 tenaient sur
  trois lignes, 5 en « un, puis deux » et 6 en « deux, puis un ».
- **Dates de contenu** : l'habillage est posé après `datesDe()`, aucune page n'est datée par ce lot.

## Mesuré dans le navigateur

13 pages en français (les six rubriques, index et page de détail, et la page introuvable) à 360,
768 et 1280 (`scenes.js`, planche 21), et 99 pages dans les 9 autres langues à 360.

| | 360 | 768 | 1280 |
| --- | --- | --- | --- |
| Barre d'onglets, appli et pages : depuis le haut, largeur, hauteur | 52, 344, 45,4 | 88, 740, 46,1 | 88, 1080, 46,1 |
| Premier onglet, appli et pages : depuis la gauche, largeur | 13, 62,3 | 19, 143,6 | 105, 211,6 |
| Rubriques, dans les pages : depuis la gauche, depuis le haut | 8, 107,4 | 14, 144,1 | 100, 144,1 |
| Hauteur de l'en-tête collé, dans les pages (dans l'appli : 93,4, 126,1, 126,1) | 149,1 | 181,8 | 181,8 |
| Bouton en haut à droite, appli (menu) et pages (langue) : haut, hauteur, bord droit | 12, 28, 352 | 28, 44, 754 | 28, 44, 1180 |
| Le même bouton : filet, coins, fond | 1 point, 8, fond de la page | 1 point, 8, fond de la page | 1 point, 8, fond de la page |
| Cadre de l'échiquier, appli et pages | marge 5, coins 8, ombre | marge 10, coins 8, ombre | marge 10, coins 8, ombre |
| Hauteur des boutons | 42,9 | 42,9 | 42,9 |
| Pages qui dépassent de l'écran | aucune | aucune | aucune |

Les 9 autres langues à 360 : barre à 52, 344 de large, 45,4 de haut ; rubriques à 8 de la
gauche et 107,4 du haut ; bouton de langue à 12, 28 de haut, bord droit à 352 ; boutons de
42,9, trois boutons toujours sur trois lignes ; aucune page ne dépasse ; aucun onglet ne sort
de la barre (le plus étroit fait 57,8).

La bulle (`mesure_bulle.js`, vrai navigateur, transitions réelles, planche 25) :

| | Appli | Page à lire |
| --- | --- | --- |
| Téléphone, d'« Explorer » à « Jouer » : arrivée | 0,36 s, en passant 11 points plus loin | 0,35 s, en passant 11 points plus loin |
| Ordinateur : arrivée | 0,36 s | 0,35 s |
| Durée et courbe | 0,36 s, 0,3 1,35 0,5 1 | 0,36 s, 0,3 1,35 0,5 1 |
| Puis l'appli s'ouvre | | barre 8, 52, 344, 45,4 avant et après, « Jouer » allumé |
| Écart entre la bulle et son onglet, 180 mesures (10 langues, 3 largeurs, chaque onglet) | 0 (avant : jusqu'à 0,8) | 0 (avant : jusqu'à 1 en allemand) |
| Vide autour de la bulle | 5, 5, 5, 5 (avant : 5 en haut, 5,4 en bas) | 5, 5, 5, 5 (avant : 4 à droite en allemand) |

Les polices : les pages déclarent leurs polices en `font-display:optional`, le banc garde donc
la police de secours à la première visite. `scenes.js` charge les vraies polices avant de
mesurer (sinon un onglet « Jouer » mesure 31 au lieu de 32,8). Le banc raccourcit les
transitions à 1 ms : le mouvement de la bulle se mesure avec `mesure_bulle.js`, pas avec lui.

## Poids

Chaque page à lire pèse environ 3,6 Ko de plus (les onglets, leurs règles, la bulle et son
script de 1,1 Ko, le cadre, les boutons). La page d'exercices la plus lourde passe de 82 266 à
85 900 octets, la moyenne de 76 030 à 79 666. Les deux plafonds de `check_pages_exercices.js`
sont relevés (82 vers 85 Ko, 75 vers 79 Ko), avec la raison datée. La page de l'appli en
allemand fait 489 117 caractères (plafond 500 000).

## Vu, pas touché

- Les planches 22 et 24 étaient des questions, montrées le 6/12 sur le site de ce moment-là
  (bouton de langue à pastille, rubriques sur la ligne du logo sur ordinateur). Leurs images
  ne sont pas gardées ici : relancées aujourd'hui, elles montreraient le site d'après ses
  réponses. Ses réponses sont dans le tableau du haut.

- Il n'existe pas de page légale à lire : les textes légaux sont dans l'appli
  (`data/legaux-<langue>.json`). La planche montre donc les six sortes de pages qui existent.
- Le réglage « animations coupées » de l'appli n'est pas lu par les pages à lire : elles
  suivent seulement le réglage du téléphone ou de l'ordinateur (« moins de mouvement »).
- Après un toucher sur un onglet depuis une page, l'appli ajoute sa propre ligne à
  l'historique : il faut deux « page précédente » pour revenir à la page. C'est le
  fonctionnement de tous les liens `#onglet=` vers l'appli, pas un effet de ce lot.
- La largeur du cadre : 328 sur téléphone dans les pages, 344 dans l'appli. Les pages ont
  16 points de marge de chaque côté, l'appli 8. À voir avec le lot « cadres ».
- Les flèches de l'échiquier animé font 44 sur 44 (la maquette en montrait 44 sur 40).
- La rangée des coups de l'appli (`.navscroll`) a le même montage que la barre d'onglets
  avant sa correction, avec 1 point d'écart au lieu de 3. Non corrigé.
- Les trois médailles du podium des tournois reprennent le dessin « 1-0 » de la médaille
  `mp_victoire`, repeint en or, argent et bronze (`tnMetaux` dans `tournoi_ecrans.js`).
  Planche de propositions à faire après ce lot.

## Fichiers

- `src/build_site.js` : `ongletsSite()`, `habiller()`, les règles `.sitetabs`, `.cadre`, `.ctas`,
  `.moves`, `.cta`, `header`, `.langsw`, le script de la bulle.
- `src/ui3.js` : `placerGlisseur()`, la bulle posée sur le rectangle exact.
- `src/tests/check_pages_a_lire.js` : le garde-fou du lot (133 vérifications).
  `check_pied_de_page.js`, `check_liens_pages.js`, `check_pages_exercices.js` : mis à jour.
- `src/nouveautes.json` : « Les onglets sur les pages à lire », 10 langues.
- `scenes.js`, `mesure_bulle.js`, `planche.js`, `planche_bulle.js`, `planches/21`, `23`, `25` et `26`.
