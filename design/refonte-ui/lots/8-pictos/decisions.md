# Lot 8 « pictos » : un picto, un sens, un trait

2026-12-07. Branche `claude/refonte-ui-fable-34282b`. Rien publié.

Le point qui restait de la liste de cohérence d'Alexandre du 2/12 (« pictos pleins vs picto
creux, utilisation de 2x le même picto ») et du principe P5 (`principes/principes.md`).

## Le défaut

Relevé sur le site construit, menu d'un membre et d'un visiteur, téléphone de 360
(`captures/lot8-avant`, `scenes.js`, `inventaire.js`, `encre.js`).

- 22 lignes dans le menu (21 pour un membre, plus « Reprendre sur un autre appareil » pour un
  visiteur). 17 au trait, 2 pleines (« Mon compte », « Meilleurs joueurs »), 2 qui portaient les
  pièces pleines de leur carte (« Parties en cours », « Duels entre membres »), 1 anneau
  (« Objectif du jour »).
- Le même histogramme sur « Mes classes » et « Statistiques ». Le podium de « Mes tournois »
  leur ressemblait.
- La coupe avait deux sens : « Meilleurs joueurs » dans le menu, le tournoi sur sa carte et
  dans l'arène.
- Hors du menu, un seul dessin pour deux sens : les fiches et le cavalier, sur « Bibliothèque
  d'exemples tactiques » (Explorer) et sur « Charger une partie » (Analyser).
- « Duels entre membres » : deux cavaliers de 14,2 points de haut dans une case large de 29,
  qui débordait de 4,5 points de chaque côté de la colonne des pictos ; le cavalier clair
  dessiné avec un trait de 0,54 point, quand les autres lignes ont un trait de 1,25 point.

« Plein » ou « au trait » se mesure sur l'image du dessin (`encre.js`) : ce qui reste d'encre
après avoir rogné 9 points. Plus de 12 % : plein.

## Ce qu'Alexandre a tranché le 7/12

| Question | Réponse | Planche |
| --- | --- | --- |
| « Mon compte » | **A, au trait** | 34 |
| « Meilleurs joueurs » et « Mes tournois » | **A, on échange** : le podium pour le classement, la coupe pour les tournois | 34 |
| « Mes classes » | **A, la toque** | 34 |
| « Statistiques » | **A, courbe qui monte** | 34 |
| « Charger une partie » (Analyser) | la feuille et la flèche, **« Comme ça mais flèche vers le haut car on charge une partie »** | 34 |
| « Duels entre membres » | **« Le picto duels entre membre ne me convient pas »**, puis, devant les quatre candidats de la planche 36 : **« Pourquoi pas un éclair ? »** | 36 |
| « Parties en cours » | **A, sablier** | 36 |

L'éclair n'était pas un des candidats de la planche 36 : c'est son idée. Vérifié avant de
coder : aucun éclair ailleurs sur le site, il n'a donc qu'un sens. Il lui est montré sur le
site construit, planche 35.

## Ce qui est fait

- `src/template.html` : sept lignes du menu changent de dessin, toutes en Phosphor
  « regular » 2.1.1 (licence MIT), la famille que le menu utilisait déjà. Mon compte (`user`),
  Meilleurs joueurs (`ranking`), Mes classes (`graduation-cap`), Mes tournois (`trophy`),
  Statistiques (`chart-line-up`), Parties en cours (`hourglass`), Duels entre membres
  (`lightning`). La règle de la case large (`.tiroir-ico.duo`) est retirée.
- `src/jouer.js` : le programme ne pose plus rien dans le menu (il y posait les deux pions et
  les deux cavaliers). Le carré des parties en attente garde ses deux pions.
- `src/pictos_build.js` : `ana_charger` devient la feuille et la flèche vers le haut (Phosphor
  `file-arrow-up`, graisse pleine, comme les autres pictos de carte), à l'échelle 1,026 pour
  faire 40 de haut comme le stylo de la carte voisine. `biblio` garde les fiches et le cavalier.
- `src/tournoi_ecrans.js` : commentaire seulement (la coupe pleine de la carte est maintenant
  la coupe de « Mes tournois »).
- `src/nouveautes.json` : une entrée du 7/12 dans les dix langues. Elle ne nomme pas la ligne
  « Mes tournois » (`check_mes_tournois` le refuse : l'entrée des tournois attend son
  interrupteur) : elle dit « la coupe pour les tournois ».
- Tests : `check_pictos_menu.js` (nouveau, inscrit dans `domaines.json`), `check_carre_parties.js`,
  `check_onglet_jouer.js`, `check_a_toi.js` (un commentaire).

## Vu, pas touché

- Les cartes et les fenêtres de duel gardent les deux cavaliers ; la carte « Contre un ami » et
  le carré des parties en attente gardent les deux pions. Le sablier et l'éclair ne sont que
  dans le menu. À dire à Alexandre : le carré (en haut de page) et la ligne du menu parlent
  des mêmes parties avec deux dessins.
- Le globe : « Langue » dans le menu et « Contre un joueur en ligne » sur sa carte (son choix
  du 22/11).
- Le téléphone : « Installer l'application », « Ajouter un appareil », l'écran « tourne ton
  téléphone ». C'est un téléphone les trois fois.
- La flèche ronde : « Tes parties » (carte d'Analyser) et « Réinitialiser ma progression »
  (menu), deux dessins différents mais voisins.
- La classe et le club pleins sur leurs cartes : normal, une carte est en aplat.

## Mesuré après (planche 35)

Site construit, français et allemand, 360 et 1280, 28 écrans (`captures/lot8-apres`,
`planche35.js` s'arrête au premier écart).

| Contrôle | Avant | Après |
| --- | --- | --- |
| Lignes du menu au trait | 17 sur 22 | 21 sur 22 (l'autre : l'anneau) |
| Pictos pleins dans le menu | 4 | 0 |
| Même dessin sur deux lignes | 1 | 0 |
| Place des pictos (membre et visiteur, 360) | | 38 sur 38 à la place attendue ; celui des duels rentre dans la colonne |
| Taille des pictos (4 vues, 3 états du menu) | | 236 mesures, tous de 20 sur 20, alignés |
| Carte « Charger une partie » | case de 56 en 25 ; 320,3 | même case, dessin de 33,9 sur 40 |
| Reste d'Analyser, Explorer, Jouer (360) | | 151 éléments, aucun n'a bougé |
| Débordement, textes coupés, erreurs | | aucun |
| Page la plus lourde (allemand) | 491 648 | 492 521 (limite 500 000) |

Tests ciblés, un par un, tous verts : check_pictos_menu, check_a_toi, check_carre_parties,
check_onglet_jouer, check_cartes_alignees, check_jouer_cartes, check_classes_ecrans,
check_mes_tournois, check_tournois_ecrans, check_inviter_menu, check_lot_compte,
check_poids_script, check_sante_du_site, check_csp, check_ponctuation_html,
check_correctifs_2711, check_contours_pieces, check_correspondance, check_correspondance_ecran,
check_duel_regle, check_aiguillage, check_corrections_affichage. Pas de suite complète.

## Fichiers du lot

- `scenes.js` : les scènes du banc (menu d'un membre et d'un visiteur, cartes d'Analyser,
  d'Explorer, de Jouer et de Résoudre) ; `PICTOS_ESSAI` pose des candidats en maquette.
- `inventaire.js`, `encre.js` : tous les dessins du site, pleins ou au trait.
- `candidats_lire.js`, `candidats.json`, `candidats-pleins.json` : les dessins Phosphor.
- `pieces_trait.js`, `pieces-trait.json` : le cavalier et les pions du site dessinés au trait
  (candidats de la planche 36, non retenus).
- `essais.js`, `essai-1.json` à `essai-8.json` : les maquettes.
- `poser.js`, `poser2.js`, `nouveaute.js`, `nouveaute2.js` : ce qui a été posé dans le site
  (ne se rejouent pas).
- `planche.js` (34), `planche36.js` (36), `planche35.js` (35, avant et après).
