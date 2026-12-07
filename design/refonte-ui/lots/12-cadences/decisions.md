# Lot 12 : les blocs à pastille glissante (2026-12-07)

## Demande

Alexandre a envoyé une capture zoomée de la pastille « Correspondance » allumée, sur téléphone.
Ses mots :

> « Certains blocs avec les cadences n'ont pas les mêmes mesures en haut et en bas vs à droite et à gauche. Il faut également que tous les blocs cadences aient la même hauteur. Dans jouer en ligne comme dans les stats. »

Puis :

> « Et ailleurs »

Autrement dit, tous les blocs à pastille glissante du site sont concernés.

## Relevé avant (navigateur du banc)

- `releve.js` est passé au banc par la nouvelle option `--mesure` de `mesure_planche_ui.js`. Pour
  chaque bloc visible, il relève la pastille telle qu'elle est dessinée et le blanc sur les quatre
  côtés. À droite, la rangée est défilée jusqu'au bout. Il relève aussi la hauteur du bloc.
- Passages :
  - tout le site, en français, à 360 (`captures/lot12-site`) ;
  - les écrans à pastille (`scenes.js`), dans les dix langues, à 360, 390 et 1 280
    (`captures/lot12-avant`).

| Bloc | Où | Blanc | Hauteur |
|---|---|---|---|
| `.tabs` | barre d'onglets de l'appli | 3 (pastille débordant d'un point, lot 9) | 45,38 ; 46,14 sur ordinateur |
| `.sitetabs` | barre des pages à lire | 3 (même débord) | 45,38 |
| `.tc-cats` | cadences : accueil, Jouer, Jouer en ligne, Statistiques | 4 ; à droite, au bout d'une rangée qui défile, de 3,3 à 4,6 | 45,38 |
| `.tc-cats.seg-force` | forces (nom et Elo) | 4 ; à droite de 3,6 à 4,4 | 52,38 |
| `.seg` | couleur, trait, vue, Préférences | 3 | 37,8 ; 43,38 sur ordinateur |
| `.tc-chips`, `.chips`, `.debut-pas` | puces, étapes | sans contour : la pastille est leur liseré | 40,92 et 28 |

D'où vient l'écart à droite ? Le navigateur arrête le défilement sur un point entier. Le blanc
de droite garde donc la partie décimale de la largeur des libellés.

## Choix d'Alexandre (QCM de la planche 46)

1. Le blanc : 3 points partout, celui de la barre d'onglets (son choix B de la planche 42).
2. La hauteur : 45,38 partout.
3. La rangée des forces, sur deux lignes, reste plus haute (50,38).
4. Les puces restent comme aujourd'hui.

## Code

- `src/template.html` :
  - `--pastille-blanc:3px` et `--pastille-h:calc(12.5px * 1.55 + 18px)` dans le premier `:root` ;
  - une seule règle pour `.tabs`, `.tc-cats` et `.seg` : le padding vaut le blanc, et les boutons
    font `--pastille-h` de haut ;
  - la rangée des forces est mise à part ;
  - la pastille des onglets ne déborde plus (le blanc vient du padding).
- `src/build_site.js` : même règle pour `.sitetabs`, avec des onglets de 37,38 et un libellé
  centré.
- `src/ui3.js` : `bordDroitExact(c)`, appelée par `placerGlisseur`. Au bout d'une rangée qui
  défile, le dernier bouton s'élargit de moins d'un point, moitié de chaque côté, pour que le
  bout tombe juste.
- `src/mesure_planche_ui.js` : nouvelle option `--mesure=fichier.js`.
- Tests :
  - `check_ux_suite` : 3 tests remplacent celui de la planche 42 ;
  - `check_pages_a_lire` : 2 tests remplacent celui du débord.

- `src/menu.js` : la rangée des cadences des Statistiques est construite après le chargement de la
  page. Elle n'était pas branchée sur les pastilles glissantes : sa pastille était le fond du
  bouton et son bout droit n'était pas réglé. `statsRangeeBrancher` appelle maintenant
  `initGlisseurs()`, comme le fait déjà makruk.js. Sa pastille glisse donc comme dans Jouer en ligne.
- `src/nouveautes.json` : nouvelle entrée « Des choix mieux alignés », en 10 langues
  (`nouveaute.js`).

## Mesures après le code (site construit)

- **Écrans à pastille** (`captures/lot12-apres`, 300 écrans) : dix langues, à 360, 390 et 1 280.
  - Blanc de 3 sur les quatre côtés, à 0,02 près, partout. C'est aussi le cas au bout des
    rangées qui défilent et dans les Statistiques.
  - Tous les blocs font 45,38 de haut, sauf la rangée des forces (50,38).
- **Tout le site** (`captures/lot12-site-apres`, 317 écrans) : français et allemand, à 360 et 1 280.
  - Même résultat, Préférences et pages à lire comprises.
  - Aucune erreur. Ni la page ni aucun bloc ne déborde, et aucun texte n'est coupé.
- **Planches** :
  - planche 46 : avant et maquette, avec le QCM ;
  - planche 47 : avant et site construit.

## Tests ciblés (site construit)

Tous verts. La suite complète reste à lancer par la session principale.

- `check_ux_suite`, `check_pages_a_lire`, `check_pied_de_page`, `check_poids_script`.
- Statistiques : `check_statistiques`, `check_stats_cadences`, `check_stats_ordi_cadences`.
- Jouer : `check_reglages_partie`, `check_overlay_et_verrouillage`, `check_nom_adversaire`,
  `check_jouer_cartes`.
- Mise en page et sélection : `check_largeur_page`, `check_etat_selection_visible`,
  `check_cadences_alignees`, `check_annonces_cases`.
- `check_ajustements_2411`, `check_boutons_nommes`, `check_pictos_menu`.
- Ceux qui lisent les nouveautés : `check_a_toi`, `check_classes_ecrans`, `check_coach_pourquoi`,
  `check_entraineur_ouvertures`, `check_erreurs_lisibles`, `check_mes_tournois`,
  `check_notifs_page`, `check_petits_points_2811`.
