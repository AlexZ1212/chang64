# Lot 7 « cadres » : le même bloc, la même largeur

2026-12-06. Branche `claude/refonte-ui-fable-34282b`. Rien publié. Dernier lot de la refonte.

## Le défaut

Relevé sur le site construit, tous les écrans du banc, téléphone de 360 et ordinateur de
1280, français et allemand (`captures/lot7-avant`, `releve.js`).

Sur téléphone, un bloc (la boîte « À toi de jouer. », un bouton, un tableau) n'avait pas la
même largeur d'un écran à l'autre :

| Écrans | Le bloc | D'où ça vient |
| --- | --- | --- |
| Jouer, Apprendre (la liste), Analyser, l'accueil : 18 écrans | de 25 à 335, **310** | page 8, filet 1, marge du panneau 16 (`.panel`) |
| Résoudre, Ouvertures, Finales, Par motif : 9 écrans | de 21 à 339, **318** | marge du panneau resserrée à 12 sur téléphone (pour gagner de la hauteur) |
| La leçon : 2 écrans | de 13 à 347, **334** | la leçon est une fenêtre d'un bord à l'autre de l'écran (idée d'Alexandre du 8/11), sans panneau autour du texte |

Sur ordinateur, la colonne des écrans sans échiquier avait quatre largeurs : 1080 (menus de
Jouer et d'Analyser, Explorer, Charger une partie), 860 (Apprendre), 760 (menu de Résoudre,
Par motif, Contre un ami) et 420 (le calendrier).

## Ce qu'Alexandre a tranché le 6/12

| Question | Réponse | Planche |
| --- | --- | --- |
| Largeur d'un bloc sur téléphone | **« le cadre d'un bloc dans apprendre tel que celui-ci doit avoir la même largeur dans le téléphone que le bloc dans la capture de la feuille de partie »** : 310 partout, la leçon comprise (dit pendant le relevé, avec deux captures) | 29 |
| Menu de Résoudre sur ordinateur : A 1080 en deux colonnes, B 1080 en quatre colonnes, ne rien changer | **A, 1080 en deux colonnes** | 29 |
| Colonne étroite des écrans à lire : A 760 partout, B 860 partout, ne rien changer | **B, 860 partout** | 29 |

## Ce qui est fait

Tout est dans la feuille de style (`src/template.html`), aucun programme touché.

- **Résoudre et Ouvertures, téléphone** : le panneau reprend 16 à gauche et à droite. Il reste
  resserré en haut et en bas (10 et 12), ce qui était le but du resserrage.
- **La leçon, téléphone** : le texte et les blocs sont rentrés de 12 (`.panel.debut`). Avec le
  filet et les 12 de la fenêtre, ils vont de 25 à 335. La fenêtre reste d'un bord à l'autre ;
  son titre, sa croix et l'échiquier gardent leur largeur.
- **Menu de Résoudre, ordinateur** : il prend les 1080 de la colonne du site, comme ceux de
  Jouer et d'Analyser. Les huit cartes restent sur deux colonnes, picto à gauche (choix du
  29/11). La règle ne vaut que quand l'onglet Résoudre est à l'écran : le menu n'est pas
  masqué quand on change d'onglet.
- **Colonne étroite, ordinateur** : une seule largeur, `--col-lire` (860), pour la liste
  d'Apprendre et pour les écrans sans échiquier (« Contre un ami », « Par motif », la partie
  en ligne avant qu'elle commence).
- **« Par motif », ordinateur** : dans la colonne de 860 ses tuiles seraient passées de trois à
  quatre colonnes (neuf motifs rangés 4, 4 et 1). Elles restent sur trois : tuile de 210 au
  moins, dans cet écran seulement (la liste des finales a la même grille et ne bouge pas).
- **Énoncé d'un exercice, téléphone** : il prend l'espacement des titres de panneau. Sans ça
  « Les Blancs jouent et gagnent du matériel. » (315,5 de large) passait sur deux lignes dans
  un bloc de 310. Il fait 309.
- **Bandeau du duel, téléphone** : ses marges et son écart rendent les 8 que le bloc a perdus
  (26 au lieu de 34). « Duel d'exercices » et « Exercice 1 sur 5 » restent sur une ligne.
- **Le « i » d'un petit titre** ne tombe plus seul à la ligne. Sa marge de droite annule sa
  place (30) et le titre garde ces 30 en réserve : tant que le titre et son « i » tiennent sur
  une ligne, rien ne bouge d'un point ; sinon le dernier mot passe à la ligne avec lui. Règle
  posée pour tous les petits titres du site. Vu sur « Calendrier des
  exercices du jour », 316 de large avec son « i » : il tenait dans 318, pas dans 310.
- **Barre des coups** (sous l'échiquier) : le premier et le dernier coup étaient à 7 du bord
  au lieu de 6, la marge de la barre. Le voile de défilement rendait sa largeur (25) mais pas
  l'écart de 1 entre deux coups. Même correction que pour la barre d'onglets (`390458be5`).
- **Nouveautés** : « Des blocs de la même largeur », 10 langues.

## Mesuré

Sur le site construit avec le lot (`captures/lot7-apres4` pour le français et l'allemand,
`lot7-langues4` pour les huit autres langues).

- **Téléphone de 360** : sur les huit écrans de la boîte (partie contre l'ordinateur, relecture,
  exercice, exercice du jour, duel, leçon, épreuve d'un chapitre, finale), le bloc va de 25 à
  335, 310 de large, dans les dix langues. Avant : 310, 318 ou 334.
- **Ordinateur de 1280**, dans les dix langues :

  | Écran | Avant | Après |
  | --- | --- | --- |
  | Menus de Jouer et d'Analyser, Charger une partie, Explorer | 1080 | 1080 |
  | Menu de Résoudre | 760 | **1080** |
  | Apprendre | 860 | 860 |
  | Par motif, Contre un ami | 760 | **860** |

- **Tout le site, avant et après** (`compare.js`, 317 écrans, français et allemand) : à 1280,
  13 écrans changent de place ou de largeur sur 159 (la barre des coups 7, Contre un ami 4, le
  menu de Résoudre 1, Par motif 1) ; à 360, 19 sur 158 (la barre des coups 7, les écrans de
  Résoudre 9, la leçon 2, Par motif 1). Aucun autre écran ne bouge. Aucune page ne dépasse de
  l'écran, à 360 comme à 1280, dans les dix langues.
- **« Par motif »** : trois colonnes de 270 dans les dix langues (elles faisaient 237).
- **Menu de Résoudre** : ses cartes font toutes 130 de haut en français (elles en faisaient de
  144 à 170, les textes passaient sur trois lignes).
- **Les « i » d'aide** : 392 relevés sur tout le site, français et allemand. Aucun ne change de
  place hors de Résoudre et de « Contre un ami », que le lot rétrécit ou élargit.
- **Page allemande** (la plus lourde) : 491 585 octets, sous le plafond de 500 000.
- **Tests ciblés**, 33 fichiers, tous bons sur le site final. `check_hors_ligne_provision`
  échoue quand il passe dans la série (25 sur 27) et réussit lancé seul, deux fois de suite : il
  regarde le hors-ligne, que ce lot ne touche pas. Pas de suite complète (c'est la session
  principale qui la lance).

### Ce que 8 points de moins changent sur un téléphone de 360

Dans Résoudre le bloc a perdu 8 de large. Pour savoir ce que ça change dans les dix langues,
le site du lot a été mesuré deux fois : tel quel, et avec le bloc remis à 318 par une feuille
d'essai (`comme-avant.css`, `captures/lot7-langues-comme-avant` ; en français et en allemand cet essai rend bien
les mesures du vrai site d'avant).

- **L'énoncé de l'exercice et le bandeau du duel** : même nombre de lignes qu'avant dans les
  dix langues (ils sont retouchés pour ça).
- **Deux petits titres passent sur deux lignes** : « Calendrier des exercices du jour » en
  français et en portugais, « Aufgabenwertung im Zeitverlauf » en allemand. Ils l'étaient déjà
  en italien pour le premier, en espagnol, en portugais et en indonésien pour le second. Leur
  « i » reste collé au dernier mot.
- **Deux énoncés**, par le calcul de leur largeur : « Juegan las negras y dan mate en 1
  jugada. » en espagnol (310,6 pour 310) et « Чёрные начинают и ставят мат в 1 ход. » en russe
  (311,5). Cinq autres énoncés en espagnol et quatre en russe étaient déjà sur deux lignes.
- **Les textes courants** (l'explication sous un exercice réussi, un message d'erreur) se
  replient parfois une ligne plus tôt.

À 375 de large et plus (un iPhone), le bloc fait au moins 325 : tout tient comme avant.

## Vu, pas touché

- **Le menu** glisse depuis le bord droit (de 43 à 360) : ses blocs ont leur propre largeur.
- **La barre de boutons fixée en bas de l'écran** pendant un exercice va d'un bord à l'autre,
  ses boutons de 12 à 348.
- **Les pages à lire** : le diagramme est à 16 du bord (328 de large), aligné sur le texte de
  la page, qui n'a pas de panneau. Leur colonne sur ordinateur fait 880.
- **Le calendrier** garde ses 420 sur ordinateur (une grille de sept jours).
- **Sur ordinateur, la largeur de la colonne à droite de l'échiquier** change d'un onglet à
  l'autre (618 dans Jouer, 458 dans Résoudre, 438 dans une leçon) : la taille de l'échiquier
  dépend de la hauteur de la fenêtre et de ce qu'il y a dessous. Ce n'est pas un cadre.
- **Dans l'éditeur, sur ordinateur, le lien « Retour »** commence à 98, 2 points à gauche de
  la colonne.
- **Dans le menu, les pions des lignes « Mes amis » et de la correspondance** n'ont pas leur
  contour (la couleur du contour n'est pas définie à cet endroit). Ce n'est pas un cadre : à
  reprendre à part.
- Le banc mesure parfois les pages à lire avant que leurs polices soient chargées : d'un
  passage à l'autre, quelques textes y changent de 1 à 4 points de large. Rien à voir avec
  ce lot (ces pages ont leur propre feuille de style).

## Fichiers

- `src/template.html` : les règles ci-dessus.
- `src/tests/check_a_toi.js` : 21 vérifications de plus (64 en tout).
- `src/tests/domaines.json` : `check_pages_a_lire` (lot 5) rangé dans le domaine « pages », il
  manquait.
- `src/nouveautes.json` : « Des blocs de la même largeur », 10 langues.
- `releve.js` (le relevé de tous les cadres), `scenes.js` (les huit écrans de la boîte, les
  écrans sans échiquier, l'énoncé d'un exercice), `essais.js` (les propositions de la planche
  29, posées dans le navigateur de mesure), `planche.js`, `planches/29` et `30`.
- `compare.js` (tout le site avant et après, écran par écran ; son résultat est dans
  `compare.json`, que la planche 30 lit), `langues.js` (les dix langues), `comme-avant.css` (le
  bloc de Résoudre remis à 318, pour comparer dans les dix langues).

---

# Suite du 6/12 au soir : le bord gauche (planches 31 et 32)

Ajout demandé par Alexandre après le premier commit du lot (`db8f23c25`) : « Oui,
ajoute-le », puis « Il faut que tout soit cohérent entre les différents menus ».

## Le défaut

Sur ordinateur, la barre d'onglets fait 1080 de large (de 100 à 1180 sur un écran de 1280),
dans l'appli comme dans les pages à lire. Le contenu, lui, n'avait pas toujours cette
largeur, et comme il était au milieu son bord gauche n'était pas celui de la barre. Mesuré
sur 31 écrans (`scenes-alignement.js`, `alignement.js`), à 1024, 1280 et 1440 :

| Écrans | Le contenu allait de | Largeur | Écart à gauche avec la barre |
| --- | --- | --- | --- |
| Jouer, Résoudre, Analyser, Explorer, Préférences, Charger une partie, une partie | 100 à 1180 | 1080 | 0 |
| Apprendre, Contre un ami, Par motif | 210 à 1070 | 860 | **110** |
| Les 20 pages à lire mesurées (ouvertures, familles, motifs, règles, enseignants, ton compte, lexique, finales, pièges, page introuvable ; français et allemand) | 200 à 1080 | 880 | **100** |
| Calendrier | 430 à 850 | 420 | **330** |

Sur téléphone, pas d'écart.

## Ce qu'Alexandre a tranché

| Question | Réponse | Planche |
| --- | --- | --- |
| Comment aligner : A, colonne étroite de 860 calée à gauche ; B, tout le contenu à la largeur de la barre | **« B, toute la largeur »** | 31 |

Je n'ai pas proposé de rétrécir la barre aux bords du contenu : elle aurait changé de largeur
d'un onglet à l'autre, alors qu'elle doit rester au même endroit partout (lot 5).

Ce choix remplace la réponse « B, 860 partout » de la planche 29 : la colonne étroite
n'existe plus.

## Ce qui est fait

- **Appli** (`src/template.html`) : `.layout.solo` (les écrans sans échiquier) n'a plus de
  largeur maximale ni de centrage ; `#pane-apprendre` non plus ; la variable `--col-lire` et
  l'exception du menu de Résoudre, devenues inutiles, sont retirées.
- **« Par motif »** : trois colonnes dites en clair à partir de 861 de large (neuf motifs,
  trois mats). Sans ça cinq tuiles tenaient de front dans 1080.
- **Pages à lire** (`src/build_site.js`) : le contenu passe de 880 à 1080, la largeur du
  bandeau du haut. Les paragraphes gardent leurs lignes courtes (66 caractères au plus, règle
  déjà en place), le champ de recherche ses 520. Les grilles de cartes et les tableaux
  prennent la largeur (quatre cartes de front au lieu de trois dans « Ouvertures »).
- **Trois blocs plus étroits que la page** se rangent au bord gauche au lieu du milieu : le
  calendrier (420, montré sur la planche 31), l'arène d'un tournoi (560) et l'avertissement
  « ce navigateur ne garde pas ta progression » (640). Les deux derniers n'étaient pas sur la
  planche 31 : même règle appliquée, montrés sur la planche 32 pour qu'Alexandre puisse dire
  s'il veut autre chose.
- **Nouveautés** : la deuxième phrase de « Des blocs de la même largeur » dit maintenant que
  tous les écrans et les pages à lire prennent la largeur de la barre d'onglets, 10 langues.

## Vu, pas touché

- **Le grand tableau des joueurs** (`.cpj-table`, 980 au milieu) s'ouvre dans une fenêtre qui
  couvre tout l'écran, avec son propre titre et sans barre d'onglets : il n'a pas de barre sur
  laquelle s'aligner.
- Dans une page à lire, le pied de page reste centré, d'un bord à l'autre de la colonne.

## Mesuré sur le site construit

- **Bord gauche** (`captures/lot7-alignement-apres`, 33 écrans : les 31 de la planche 31, plus
  l'arène d'un tournoi et l'avertissement) : écart de 0 avec la barre à 1024, 1280 et 1440 ;
  0 aussi sur tablette (768, 8 écrans dont les trois blocs étroits). À 1280 le contenu fait
  1080 sur 30 écrans ; calendrier 420, arène 560, avertissement 640, au bord gauche.
- **Comme l'essai** : sur les 31 écrans de la planche 31, les blocs du site construit sont ceux
  de l'essai B que la planche montrait (mêmes noms, mêmes bords gauche et droit).
- **Tout le site** (`compare.js --suite`, du site de `db8f23c25` au site final, français et
  allemand, résultat dans `compare-suite.json`) : sur ordinateur, 21 écrans sur 159 changent
  (les pages à lire 13, Contre un ami 4, Apprendre 2, Par motif 1, le calendrier 1) ; sur
  téléphone, 0 sur 158 ; aucune page ne dépasse de l'écran.
- **Dix langues** (`langues.js`) : les huit écrans sans échiquier vont de 100 à 1180 dans les
  dix langues (80 sur 80) ; sur téléphone le bloc reste de 25 à 335 (80 sur 80).
- **Poids** : page allemande 491 422 octets (plafond 500 000).
- **Tests ciblés** : 36 fichiers, tous au vert, dont `check_a_toi` (70 vérifications, 6 de
  plus), `check_pages_a_lire` (133), `check_onglet_apprendre` (105), `check_tournois_ecrans`
  (88), `check_avertissement_stockage` (10). `check_hors_ligne_provision` échoue encore quand
  il passe dans la série (25 sur 27, les deux mêmes vérifications qu'avant ce lot) et passe
  seul (27 sur 27, deux passages) : sensible à la charge de la machine, rien à voir avec ce lot.
  Pas de suite complète.

## Fichiers de la suite

- `src/template.html`, `src/build_site.js` : les règles ci-dessus.
- `src/tests/check_a_toi.js` : les vérifications de la colonne de 860 remplacées par celles de
  la nouvelle règle (largeur du site, plus de colonne étroite, trois blocs étroits au bord
  gauche, pages à lire à 1080 avec des lignes de 66 caractères).
- `src/nouveautes.json` : la phrase mise à jour, 10 langues.
- `scenes-alignement.js` (33 écrans), `alignement.js` (le tableau des bords), `essai-A.css`
  et `essai-B.css` (les deux propositions de la planche 31), `comme-avant-arene.css` (l'arène
  et l'avertissement remis au milieu, pour la colonne « avant » de la planche 32),
  `compare.js --suite` et `compare-suite.json`, `langues.js` (largeurs attendues : 1080),
  `planche.js` (planches 31 et 32), `planches/31` et `32`.

# Suite du 7/12 : les blocs étroits au milieu (planche 33)

Par-dessus le site en ligne du 7/12 au matin (lots 5 à 7 publiés, `279b65deb`, IndexNow
`9f05ac26d`). Rien publié.

## Ce qu'Alexandre a tranché

Sur la planche 32 (le calendrier, l'arène d'un tournoi et l'avertissement de stockage rangés au
bord gauche), sa réponse du 7/12 : **« Ben je pense que ça doit être centré non ? »**

La règle devient : sur ordinateur, un bloc plus étroit que la page se place **au milieu** de la
bande de la barre d'onglets. La même règle pour les trois. Le reste du choix B de la planche 31
ne bouge pas : les écrans et les pages à lire gardent toute la largeur de la barre.

## Ce qui est fait

Trois lignes de `src/template.html`, une par bloc : `#pane-calendar .panel`, `.tn-arene` et
`.storagewarn` reprennent des marges « auto » à gauche et à droite (ce qu'elles avaient avant
le commit `281541da1`). Aucun programme touché, aucun texte changé.

## Mesuré sur le site construit

Captures `lot7-milieu` et `lot7-milieu-768` (après), `lot7-milieu-avant` et
`lot7-milieu-avant-768` (le même site avec `comme-avant-gauche.css`, c'est-à-dire le site en
ligne). Les contrôles sont dans `planche.js` (`planche33`), qui s'arrête au premier écart.

| Bloc | 768 | 1024 | 1280 | 1440 |
| --- | --- | --- | --- | --- |
| Calendrier (420) | 160 et 160 | 288 et 288 | 330 et 330 | 330 et 330 |
| Arène d'un tournoi (560) | 90 et 90 | 218 et 218 | 260 et 260 | 260 et 260 |
| Avertissement (640) | 50 et 50 | 178 et 178 | 220 et 220 | 220 et 220 |

(Le vide à gauche et le vide à droite, entre le bloc et les bords de la barre.)

- Largeur des trois blocs : inchangée. Téléphone de 360 : les trois blocs au même endroit
  qu'avant, au point près.
- Les 10 autres écrans de l'appli mesurés (les cinq onglets, Contre un ami, Par motif, Charger
  une partie, Préférences, une partie) : rien ne bouge à 360, 1024, 1280 et 1440, le contenu
  part toujours du bord de la barre. La barre n'a pas bougé. Aucune page ne dépasse.
- La colonne « avant » de la planche est bien le site d'avant : mêmes blocs que sur le site de
  `281541da1`, sur 52 mesures sur 52.
- Page allemande : 491 648 octets (plafond 500 000).
- Pas remesuré : les 159 écrans du site. Seules ces trois règles changent, et un relevé des
  captures du lot (`lot7-apres5`, 1280) ne trouve aucun autre bloc étroit seul sur sa ligne
  dans l'appli.

## Vu, pas touché

- Dans une page à lire, le champ de recherche (`#coteFiltre`) et une carte seule sur sa ligne
  (`#contenu .cadre`, 300 de large) restent à gauche : ce sont des cases d'une grille, à la
  place qu'elles ont quand la ligne est pleine.
- La phrase des Nouveautés (« … commencent au même bord qu'elle ») n'est pas retouchée : elle
  parle des écrans et des pages, pas de ces trois blocs.

## Tests ciblés

22 fichiers au vert, dont `check_a_toi` (71, la règle « au milieu » y est vérifiée),
`check_avertissement_stockage` (10), `check_calendrier_etats` (40), `check_tournois_ecrans`
(88), `check_tournois_arene` (169). Pas de suite complète.

## Fichiers

- `src/template.html`, `src/tests/check_a_toi.js`
- `design/refonte-ui/lots/7-cadres/planche.js` (`planche33`), `comme-avant-gauche.css`,
  `planches/33-les-blocs-etroits-au-milieu.png`
