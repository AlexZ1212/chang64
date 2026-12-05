# Ce qui est codé et ce qui reste (chapitres 39 à 41, 05/12/2026)

Réponses d'Alexandre au QCM (relayées par la session principale) : 1 A, 2 A, 3 A, 4 « comme si les tournois étaient déjà ouverts » (le chapitre 39 garde sa phrase et sort avec les deux autres), 5 A à 11 A.

## Fait, français et anglais
- `fabrique.js` écrit `src/chemin/pendule.json`, `makruk.json`, `histoire.json` et la section « autour » de `plan.json`, depuis `textes.js` et `langues/en.txt` (130 textes, mêmes cases citées).
- `releve.js` : Stockfish (profondeur 16) sur tous les coups des quatre exercices à plusieurs solutions ; `fabrique.js` en tire les fautes (le coup perd au moins 1,5 pion et laisse filer l'avantage). Tout autre coup : « Ce coup se joue, mais il y a mieux », sans rouge (QCM 9).
- Deux phrases d'erreur retirées en 39.1.1 et 39.1.2 : elles disaient « Ce coup se joue » en rouge. Les vraies fautes y disent « Ce coup te coûte cher » suivi de la phrase « mieux ».
- Chapitres libres (`libre`, drapeau `l`) : ouverts dès que « Les bases » sont passées (`cheminOuvert`, `cheminBasesPassees`). Le boss du chapitre d'avant ne barre pas la suite, mais le bouton « Continuer » reste sur lui tant qu'il n'est pas passé (`cheminBossBarre`).
- Boss 39 à la pendule (`pendule: "5+3"`) : Blitz 5+3, niveau 2, depuis le départ. La cadence de Jouer revient à la partie neuve suivante, pas avant : la fin de partie (badges, partie gardée, PGN) lit encore 5+3. « Réessayer le boss » garde la pendule.
- Makruk (`makruk`, drapeau `m`) :
  - `makruk.js` reçoit un mode leçon : consigne, bon coup, raison du mauvais coup, explication, bouton « Suivant ».
  - `ui3.js` (`leconMakruk`, `leconMakrukOuvrir`) ouvre le plateau par-dessus la leçon. Le bouton « Indice » y devient « Plateau de makruk » pour le rouvrir.
  - `makrukCharger` charge `makruk.js` une seule fois, pour la porte comme pour le chapitre.
- Boss du makruk : une partie contre l'ordinateur du makruk au niveau Facile. Chaque partie finie contre lui, à ce niveau ou plus fort, compte comme un boss (`cheminBossCompter`). Ses parties comptent pour les badges du makruk. La porte ช้าง n'a pas bougé.
- Boss 41 : la partie de l'Opéra après 9…b5, niveau 2 (choix d'Alexandre du 05/12, au lieu du 3 du QCM), sans pendule.
- Quatre médailles (planche acceptée), entrée en tête de `nouveautes.json` (FR et EN), `CHAPITRES_CONNUS`, `LISEZ-MOI.md`.
- « Grand voyageur » est repéré par le premier chapitre de sa section (`CHEMIN_SECTION_BADGE_DE`), pas par son rang : les sections 25 à 38 peuvent arriver avant sans rien casser.

## Tests ciblés
- `check_chemin_autour.js` (nouveau) : 147 OK, 0 échec.
  - Contrôle la place dans le chemin, l'ouverture, chaque coup légal des chapitres 39 et 41, et chaque coup du makruk joué à la souris sur son plateau.
  - Contrôle aussi les trois boss.
- Voir le message à la session principale pour les autres.

## Les 10 langues
- Français validé par Alexandre (chapitres 39, 40, 41), avec la retouche du boss 41 : « Tu as les Blancs, à la place de Morphy. »
- 40.1.1 revérifié : le bia ngai noir est en g8 (six cases vides avant lui), il ne prend pas en g7. Rien changé.
- `langues/<code>.txt` pour les 9 autres langues (130 lignes chacune, mêmes cases citées que le français), relues par `node fabrique.js`.
- Les 4 médailles et l'entrée des nouveautés sont dans les 10 langues. Les conditions des badges de chapitre restent vides dans les fichiers de langue, comme les autres : le site les écrit avec le numéro du chapitre.

## Reste
- Réunion avec les chapitres 25 à 38 : `plan.json` (chapitres, sections, `aVenir`), `CHEMIN_SECTION_BADGE`, `badges-catalogue.js` et le total des badges visibles (`check_petits_points_2811`) vont se chevaucher.
  - Nos trois chapitres restent à la fin.
  - Le test de la séquence des métaux (`check_badges_apprendre`) sera à refaire.
- La règle de chute de pendule du serveur (`seulRoi`) n'est pas touchée (noté pour plus tard).
