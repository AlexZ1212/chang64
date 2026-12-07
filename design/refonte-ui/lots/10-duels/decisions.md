# Lot 10 « duels entre membres » : le dessin des duels décliné

2026-12-07. Branche `claude/refonte-ui-fable-34282b`. Rien publié.

## La demande

Alexandre : « Les deux cavaliers visuellement n'allaient pas. Évidemment à décliner ailleurs
s'il y a d'autres picto Duels entre membres ».

## Ce qui portait déjà le bon dessin

- Menu : la ligne « Duels entre membres » porte l'éclair (lot 8, planche 36).
- La fenêtre de fin d'un duel entre membres reprend la médaille « Touché ! » (`duelTete`,
  duel.js) : deux pions et un éclair depuis la planche 37.
- L'écran « Duels entre membres » n'a pas d'autre picto (capturé vide et relu dans
  compte_ecrans.js).

## Ce qu'Alexandre a tranché (planche 41)

| Médaille | Réponse |
| --- | --- |
| « Duel remporté » (`mb_defi_gagne`, gagner un duel contre un membre) | **A, deux pions, l'éclair et une étoile** (le dessin des duels, plus l'étoile de la victoire) |
| « Par avion » (`mb_defi`, inviter un membre à un duel) | **A, garder l'avion** (l'invitation qui part) |
| « Match retour » (`mp_revanche`, revanche en direct entre membres) | **A, deux pions et la flèche** : les derniers cavaliers face à face du site disparaissent |

## Ce qui est fait

- `src/badges-medailles.json` : les deux dessins, écrits par `candidats.js --ecrire`. Le métal
  ne change pas (argent pour les deux). L'étoile est celle de l'ancienne médaille, avec le même
  jour de 2,8 que les pièces et l'éclair ; les pions sont ceux des duels, avec leurs contours.
  Aucune autre des 350 médailles ne porte ces dessins.
- `src/badges-catalogue.js` : la note de dessin des deux médailles.
- `src/nouveautes.json` : une phrase de plus dans l'entrée du 7/12 (« Les médailles « Duel
  remporté » et « Match retour » le reprennent. »), dix langues, avec les noms des médailles de
  chaque langue (badges-textes) et ses guillemets.
- `src/duel.js`, `src/pictos_build.js` : deux commentaires qui parlaient encore des cavaliers.
- `src/tests/check_contours_pieces.js` : trois contrôles sur les deux médailles.
- `design/badges/symboles.json` : la source des dessins reprend les deux nouveaux dessins (les
  tests exigent qu'elle dise la même chose que le site). `symboles.js` garde l'ancienne
  définition, avec une note : la fabrique ne peut plus tourner (icônes Phosphor absentes du
  dépôt) et ne doit pas les réécrire. `contours.js --verifier` : rien à traiter.

## Tests ciblés (7/12)

Tous verts : check_contours_pieces 32, check_medailles_anneau 18, check_badges_membres 154,
check_medailles_vide 16, check_badges_apprendre 232, check_profil_membre 82,
check_onglet_jouer 27, check_mes_tournois 37, check_poids_script 44, check_ux_suite 33,
check_tournois_ecrans 89. Pas de suite complète.

## Fichiers du lot

- `candidats.js`, `candidats.json` : les candidats ; repart toujours des dessins d'origine,
  gardés dans `candidats.json` (« actuel »).
- `planche41.js` : la planche 41. `nouveaute.js` : la phrase et les notes (ne se rejoue pas).
