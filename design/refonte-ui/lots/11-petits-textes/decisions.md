# Lot 11 : les petits textes (2026-12-07)

## Demande

WAVE signalait 34 textes trop petits (« Very small text ») sur /fr/. La règle est
qu'aucun texte ne descend sous 11 points, et partout pareil (le téléphone sert de
référence). Seule exception : les coordonnées de l'échiquier (lettres a-h et
chiffres sur les cases, 9 et 8,3 points) gardent leur taille.

## Relevé (site construit, fr et de, 360 et 1 280, écrans cachés compris)

| Élément | Où | Avant |
|---|---|---|
| `.strip .stat span` | bandeau de chiffres de l'accueil | 10, puis rapetissé jusqu'à 8 par `homeStripAjuster` (ui2.js) |
| `.strip .stat em` | même bandeau, ligne du dessous | 9,5 |
| `.stat span` | encadrés de Résoudre, Exercice du jour, Finales | 10 |
| `.chud-label`, `.chud-meta i` | jeu des coordonnées en cours | 10,5 et 9,5 |
| `.rushitem span` | Sprint | 10 |
| `.cal-dow` | jours du calendrier | 10 |
| `.sheet-head` | tête de la feuille de partie | 10 |
| `.navchip .navnum` | numéros des coups | 10,5 |
| `.evalv b` | chiffre de la barre d'évaluation | 9 |
| `.bx-nom` | noms des médailles, rapetissés jusqu'à 9,5 par `bxNomsAjuster` (badges.js) | 9,5 à 11 |
| `.sq .co`, texte de l'échiquier | coordonnées | 9 et 8,3 (exception, ne bouge pas) |

Fichiers : `scenes_dom.js` (relevé), `essai-11.css` (maquette), `scenes.js`,
`coupes.js`, `planche43.js` puis `planches/43-petits-textes.png`.

## Choix d'Alexandre (QCM de la planche 43)

1. Oui, 11 points partout (`var(--t1)`), sauf les coordonnées de l'échiquier.
2. 2b : un mot trop long pour sa case se coupe au lieu de rapetisser. On met
   un trait d'union discret dans la traduction (« Aufgaben­wertung » en
   allemand) et `overflow-wrap:anywhere` en dernier recours.
3. Oui : un nom de médaille trop long passe sur deux lignes.

## Code

- `src/template.html` : 10 règles passent à `var(--t1)`. `.strip .stat span`
  reçoit en plus `overflow-wrap:anywhere`.
- `src/ui2.js` : `homeStripAjuster` s'arrête à 11.
- `src/badges.js` : `bxNomsAjuster` s'arrête à 11.
- `src/langues/de/app.js` : « Aufgaben­wertung » (U+00AD).
- `src/nouveautes.json` : entrée « Des petits textes plus lisibles » en 10
  langues (`nouveaute.js`).
- `src/tests/check_ux_suite.js` : 4 tests.
  - Aucune taille sous 11 sauf `.sq .co`.
  - Les deux scripts s'arrêtent à 11.
  - Le trait d'union discret en allemand.

## Mesures après le code

- **Tout le site, fr et de, 360 et 1 280** : 317 écrans comparés
  (`captures/lot11-avant` puis `lot11-apres`).
  - Aucune erreur, aucun nouveau débordement, la page ne déborde jamais.
  - La page grandit de 3 à 6 points à l'accueil.
  - Ce qui passe à la ligne, tout montré sur la planche 43 :
    - des noms de médailles allemands (16 sur ordinateur, 4 sur téléphone) et 2 français ;
    - « COUPS JOUÉS » et « GEBRAUCHTE ZÜGE » dans Finales.
  - Il reste moins de 11 points uniquement dans la planche de médailles du banc,
    qui ne fait pas partie du site.
  - Deux étiquettes vides de « Mon historique » sont relevées dans Résoudre. Le
    panneau est fermé et elles ne se voient pas.
- **Dix langues, téléphone (360)** : `captures/lot11-langues`, comparé à
  `captures/lot11-langues-avant` (anciennes tailles remises par une feuille de style).
  - Rien ne déborde, la page ne déborde jamais.
  - Des étiquettes passent à la ligne, sur la planche 44 (`planche44.js`,
    `planches/44-autres-langues.png`, envoyée à Alexandre le 7/12) :
    - au bandeau de l'accueil, en, es, pt, pl, id, ru et tr. Les libellés
      « PUNTUACIÓN » et « PONTUAÇÃO DE EXERCÍCIOS » passent à trois lignes. La
      page grandit de 5 à 19 points.
    - en italien, « PUNTEGGIO ESERCIZI » (Résoudre) et « MOSSE USATE » (Finales).
  - C'est la conséquence de son choix 2 (le mot passe à la ligne au lieu de
    rapetisser). À lui de dire avant la publication s'il veut autre chose.

## Tests ciblés (site construit, 7/12)

Tous verts. La suite complète reste à lancer par la session principale.

- `check_ux_suite`, `check_pages_a_lire`, `check_poids_script` (page sous 500 000).
- Médailles et pièces : `check_badges_membres`, `check_badges_apprendre`,
  `check_medailles_vide`, `check_contours_pieces`, `check_medailles_anneau`.
- Ceux qui lisent les nouveautés : `check_a_toi`, `check_classes_ecrans`,
  `check_coach_pourquoi`, `check_entraineur_ouvertures`, `check_erreurs_lisibles`,
  `check_mes_tournois`, `check_notifs_page`, `check_petits_points_2811`.
- Ceux qui touchent ces textes : `check_ajustements_2411` (bxNomsAjuster),
  `check_correctifs_2711` (homeStripAjuster), `check_feuille_pieces`.
- Et `check_boutons_nommes`.
