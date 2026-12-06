# Refonte UI, étape 5 : le socle, branché sans changement visible

Dimanche 6 décembre 2026. Branche `claude/refonte-ui-fable-34282b`, réunie au
site en ligne (origin/main `a5e7a59aa`, chantier 12 compris). Rien n'est publié.

## Ce qui est fait

Dans le style de `src/template.html`, des valeurs écrites en dur à des centaines
d'endroits passent maintenant par 22 variables, posées au début du premier
`:root`. Chaque variable vaut exactement la valeur qu'elle remplace : l'écran
ne change pas d'un point.

| Variables | Valeurs | Emplois branchés |
|---|---|---|
| `--t1` à `--t8` (tailles de texte) | 11, 12, 13, 14, 16, 19, 22, 28 px | 164 |
| `--sans`, `--serif`, `--mono` (polices) | Archivo, Source Serif 4, JetBrains Mono | 83 |
| `--s1` à `--s5` (espacements) | 4, 8, 12, 16, 24 px | 99 |
| `--btn-t`, `--btn-pad` (le bouton `.btn`) | 13,5 px ; 10px 14px | 2 |
| `--glace`, `--glace-bord`, `--fleche`, `--duel-pt` (couleurs de rôle) | `#9FD9F2`, `#7FCBEF`, `#2E8B3D`, `#5FB37C` | 14 |

L'outil est `brancher.js` (dans ce dossier). Il peut être relancé sans risque :
une valeur déjà branchée n'est pas retouchée (deuxième passage : zéro
remplacement). Il ne lit ni les commentaires, ni les `@font-face`, ni les
`url()`.

## La preuve : les captures avant et après

Banc `src/mesure_planche_ui.js`, à 360, 768 et 1 280 points, en français et en
allemand, comparaison point par point.

**460 captures sur 475 sont identiques au point près.** Les 15 autres ne
diffèrent que par trois éléments qui bougent tout seuls d'un passage à l'autre,
socle ou pas :

- le code QR de la fenêtre « Inviter » (6 captures) : il contient l'adresse du
  serveur d'essai, tirée au hasard à chaque passage ;
- la pastille en haut à droite du bouton du menu, à 768 points (7 captures,
  12 points sur son bord) ;
- un lissage d'un seul cran de couleur, invisible à l'œil, sur 5 points de la
  page légale (1 capture) et sur 20 points de l'écran de promotion
  (1 capture).

Preuve que ce n'est pas le socle : j'ai recapturé ces écrans une deuxième fois
sur le **même** site (dossier `socle-temoin`, 90 captures). Entre ces deux
passages du même site, 14 captures diffèrent, aux mêmes endroits et du même
nombre de points (code QR, pastille du menu à 768, 5 points de la page
légale, 20 points de la promotion). Le banc a donc ce bruit de fond, et rien
d'autre ne bouge.

Les quatre nouveautés du chantier 12 n'étaient pas dans le banc. Je les ai
ajoutées pour ce contrôle (`scenes_chantier12.js`) : jouer sans voir
l'échiquier (exercice et partie), finales jouables, entraîneur d'ouvertures
(liste et ligne en cours), carte et ligne du rappel de l'exercice du jour.

**36 captures sur 36 identiques** (six écrans, trois largeurs, deux langues).

Pour refaire :

    cd src
    node mesure_planche_ui.js --sortie=../design/refonte-ui/captures/socle-apres
    node mesure_planche_ui.js --comparer=../design/refonte-ui/captures/socle-avant --sortie=../design/refonte-ui/captures/socle-apres

(les captures ne sont pas suivies par git ; le dossier « avant » se refait en
construisant le site depuis le commit d'avant).

## Les chiffres

Poids de la page (ce que mesure `tests/check_poids_script.js`, plafond
500 000 caractères) :

| Page | Avant | Après | Écart |
|---|---|---|---|
| allemande (la plus lourde) | 488 672 | 489 178 | + 506 |
| française | 484 937 | 485 443 | + 506 |
| anglaise | 341 708 | 342 214 | + 506 |

Le socle coûte 506 caractères : les variables de polices en font gagner, les
variables de tailles, d'espacements et de couleurs en coûtent un peu plus. Il
reste 10 822 caractères de marge sur la page allemande.

Le style, compté par `chiffres.js` (hors commentaires, hors `@font-face`, hors
définitions de variables) :

| | Avant | Après |
|---|---|---|
| Variables définies | 41 | 63 |
| Tailles de texte écrites en dur | 36 valeurs, 342 emplois | 28 valeurs, 177 emplois |
| Tailles de texte par variable | 0 | 165 emplois |
| Polices écrites en dur | 8 écritures, 86 emplois | 3 écritures, 3 emplois |
| Polices par variable | 0 | 83 emplois |
| Espacements d'une valeur (gap, padding) en dur | 15 valeurs, 196 emplois | 10 valeurs, 97 emplois |
| Espacements par variable | 2 emplois | 102 emplois |
| Couleurs hexa hors variables | 23 valeurs, 43 emplois | 19 valeurs, 29 emplois |
| Couleurs rgb() hors variables | 33 valeurs, 67 emplois | inchangé |

Les couleurs des thèmes passaient déjà par des variables (`--ink`, `--slate`,
`--brass`... redéfinies par les 16 thèmes) : il n'y avait presque rien à
brancher. Sur 281 couleurs hexa écrites dans le style, 238 sont des
définitions de variables.

## Ce qui reste écrit en dur, et pourquoi

Rien de ce qui suit n'a été touché : le ranger changerait l'écran, donc cela se
montre sur planche, lot par lot.

- **Tailles de texte hors échelle** (177 emplois) : 12,5 px (46), 13,5 px (40),
  11,5 px (19), 15 px (11), 14,5 px (10), 17 px (8), 18 px (5), 10 px (5),
  24, 21 et 20 px (4 chacune), puis 9, 9,5, 10,5, 15,5, 23, 29 et 30 px, et
  les tailles qui suivent la largeur de l'écran (`clamp`). C'est la liste de
  travail du lot « système » : ramener ces demi-points sur les huit crans.
- **Espacements hors échelle** : 6 px (27), 10 px (24), 14 px (12), 2 px (12),
  3, 5, 7, 20 et 22 px. Les marges à deux ou quatre valeurs (« 10px 14px »)
  ne sont pas comptées ici : 95 écritures différentes avant le socle.
- **Deux écritures d'Archivo** (`'Archivo',sans-serif` pour la feuille de
  partie vide, `Archivo,system-ui,sans-serif` pour les descriptions
  d'Explorer) : leur police de secours n'est pas celle de la variable. Les
  brancher pourrait changer un signe absent d'Archivo, donc elles attendent
  un lot visible.
- **Couleurs écrites en dur, à décider** (19 valeurs, 29 emplois) : `#101413`
  (texte des pastilles de résultat et contour des pièces prises, 4), `#fff`
  (4, quatre rôles différents), `#0F1414` (fond de la page avant le thème,
  2), `#232B28` (pièces noires prises, 2), `#fff2d4` (survol de la promotion
  et de la palette de l'éditeur, 2), les trois couleurs des étiquettes
  d'analyse (gaffe `#D9584A`, erreur `#C4762A`, imprécision `#8A7A2A`), le
  rouge du bouton dangereux `#E4907C`, le point perdu en duel `#C9604F`, le
  dégradé du flocon (3), et quelques valeurs à un seul emploi. Les remplacer
  par les couleurs du thème changerait les 15 autres thèmes : à voir sur
  planche.
- **Graisses, interlignes, ombres, seuils de largeur** : mesurés (600 pour
  110 emplois sur 146 ; 17 interlignes ; 20 ombres pour 46 emplois ; 22
  seuils de largeur pour 70 règles), pas branchés. Les seuils de largeur ne
  peuvent pas passer par une variable.

## Les tests

Six tests lisaient l'ancienne écriture. Ils sont ajustés sans être affaiblis :
ils vérifient que la règle cite la variable ET que la variable vaut la valeur
attendue, ou ils lisent la valeur de la variable avant de comparer.

- `check_cartes_alignees.js`, `check_correctifs_2711.js`, `check_gels.js` :
  la règle cite la variable, la variable vaut la valeur.
- `check_pied_de_page.js`, `check_marque_pages_statiques.js` : comparaison de
  l'application et des pages à lire (jsdom ne remplace pas les variables).
- `check_acces_accessibilite.js` : taille minimale de 12 px, lue à travers la
  variable.

Tests ciblés lancés sur le site reconstruit, tous sans échec : 32 tests,
1 353 vérifications. Ce sont les tests qui lisent le style ou les écrans
touchés : `check_cartes_alignees`, `check_correctifs_2711`, `check_gels`,
`check_poids_script`, `check_pied_de_page`, `check_acces_accessibilite`,
`check_ajustements_2411`, `check_bloc_joueur`, `check_carre_parties`,
`check_defilement_marge`, `check_marque_pages_statiques`,
`check_overlay_et_verrouillage`, `check_placement_blocs`,
`check_bandeau_sans_pendule`, `check_couleur_aleatoire`,
`check_etat_selection_visible`, `check_onglet_jouer`, `check_partie_ecran`,
`check_sprint_apparence`, `check_exercices_interface`, `check_ecran_exercice`,
`check_ux_suite`, `check_seo_entete`, `check_correspondance_ecran`,
`check_modale_couleur`, `check_recherche_ouvertures`, `check_jouer_sans_voir`,
`check_finales_jouables`, `check_rappel_jour`,
`check_entraineur_ouvertures --rapide`, `check_calendrier_etats`,
`check_coups_prepares`.

La suite complète n'a pas été lancée (une seule à la fois sur le PC : à la
session principale).

## Fichiers

- `src/template.html` : le style branché.
- `src/tests/` : les six tests ci-dessus.
- `design-system/README.md` : la note « Le socle ».
- `design/refonte-ui/socle/` : `brancher.js` (l'outil), `chiffres.js` (les
  comptes de ce rapport), `mesure_style.js` et `mesure2.js` (les mesures de
  départ), `scenes_chantier12.js` (les écrans ajoutés au contrôle).
