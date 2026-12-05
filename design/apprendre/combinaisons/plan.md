# Section « Combinaisons » d'Apprendre (chapitres 36 à 38) : plan, maquette, QCM (05/12/2026)

Branche `claude/apprendre-combinaisons-c097ef`. Aucun code du site touché. J'attends les réponses avant de coder.
Les textes français et toutes les positions sont dans `relecture.md`.

## Le plan, du plus simple au plus dur

Section « Combinaisons » : « Donner une pièce pour attirer ou couper, choisir la bonne promotion, et calculer jusqu'au mat. »
Cinq leçons par chapitre (trois exercices pour la première leçon du chapitre 36, deux pour les autres), puis un boss. C'est la fin du chemin : la plus difficile des sections.

### Chapitre 36. Attirer et couper
« Une pièce donnée attire le roi ou la dame sur la mauvaise case, ou coupe la ligne qui garde une case. »
1. **Attirer le roi** : la tour se donne avec échec, le roi la prend et tombe dans la fourchette du cavalier. (leçon de la maquette)
2. **Attirer la dame** : même idée, c'est la dame qui doit prendre.
3. **Attirer le roi vers le mat** : la tour se donne en h8, la dame arrive sur la colonne h et fait mat.
4. **Couper la route du pion** : une tour se met entre la tour adverse et la case de promotion.
5. **Le fou qui coupe** : même idée avec le fou.

Boss : l'ordinateur au niveau 4, avec un cavalier de moins.

### Chapitre 37. Promouvoir et tourner
« Faire un cavalier au lieu d'une dame, mater avec la dame neuve, et le moulin. »
1. **Le cavalier qui fait dame** : promotion en cavalier, avec échec et fourchette.
2. **La dame neuve fait mat** : promotion avec échec, puis les échecs jusqu'au mat.
3. **Le moulin** : la tour donne échec devant le fou, repart, et le fou donne échec à son tour.
4. **Le moulin qui mange** : à chaque départ de la tour, le fou donne échec, et la tour prend une pièce (nouvelle leçon du 05/12, à la place de « La tour plutôt que la dame », laissée aux Finales avancées, leçon 35.4).
5. **Un échec, puis la dame** : un échec qui gagne le temps qu'il faut au pion.

Boss : l'ordinateur au niveau 4, avec un fou de moins.

### Chapitre 38. Calculer jusqu'au bout
« Trois, quatre, cinq coups de suite, tous forcés, jusqu'au mat : tu les vois avant de jouer le premier. »
1. **Trois échecs, un mat** : mats en trois coups.
2. **La dame et le fou** : mats en quatre coups.
3. **Le roi chassé** : mats en quatre coups.
4. **Prendre en chemin** : une prise au milieu de la ligne, et ce n'est pas fini.
5. **Jusqu'au mat** : mats en quatre et en cinq coups.

Boss : l'ordinateur au niveau 3, avec un pion de moins (réponse au QCM 5).

Partout où il y a une suite, le joueur joue chaque coup de la ligne, l'ordinateur joue les réponses, comme dans les sections déjà en ligne. Le site n'accepte que le coup de la suite, sauf le tout dernier quand il fait mat : tout mat est bon (QCM 3).

## Pas de doublon
- **Chapitre 9 (mat en deux)** : sacrifice sur la dernière rangée, mat étouffé, coup tranquille. Ici, les mats vont de trois à cinq coups, et ne refont aucun de ces motifs.
- **Chapitres 10 à 13 (Tactique)** : échec à la découverte, détourner (« Détourner la dame », « Détourner pour aller à dame »), surcharge, mats de motif. Le chapitre 36 fait l'inverse du détournement : **attirer** une pièce sur une case, pas l'en chasser. J'ai retiré deux positions trop proches de « Détourner ».
- **Chapitres 5 et 6** : attaque à la découverte, clouage, enfilade. Le moulin du chapitre 37 se sert de la découverte, mais avec une tour qui revient et un mat au bout.
- **Chapitres 17 à 19 (Finales)** : aucune finale de pions, pas de règle du carré. La promotion en cavalier n'y est pas.
- **Chapitres 25 à 35 et 39 à 41 (autres sessions)** : je n'ai rien pris dans leurs plans. La promotion en tour est dans les Finales avancées (leçon 35.4, même position que mon ancienne 37.2.2) : elle n'est plus ici (QCM 6).

## Comment les positions sont prouvées
- 31 exercices, aucune solution n'est une prise.
- Quatorze positions viennent de parties jouées par Stockfish contre lui-même (`chercheur.js`), parfois retouchées (un droit de roque retiré). Dix-sept sont faites à la main (`pose.js`). Toutes sont à nous.
- Stockfish, profondeur 20, sur tous les coups de chaque position (`profond.js`, `releve.json`). Un seul coup est accepté partout.
- Le contrôle que fera le site (profondeur 12) est refait pour le premier coup et pour chaque coup de la suite : la défense est la plus tenace, le coup du joueur est le meilleur.
- Au milieu de huit suites, un autre coup fait mat aussi vite (`suite-aussi.js`, Stockfish profondeur 16, liste dans `suite-aussi.json` et dans `relecture.md`). C'est forcé pour le moulin : chaque coup de la tour sur la colonne g donne échec à la découverte. D'où le QCM 3.
- Chaque phrase (« le roi doit prendre », « la tour coupe la route », « Mat en quatre coups », « tous avec échec »…) est vérifiée par programme (`verifie.js`).
- Ce contrôle a fait changer quatre positions : 38.2.2 (trois mats en trois coups au lieu d'un, puis une défense plus tenace), 36.5.1 (le bon coup n'avait que 0,5 pion d'avance), 36.4.1 et 37.5.2 (à la profondeur 12, le site ne voyait pas le bon coup comme le seul).
- 37.5.2 est passée par trois positions : dans la première, la défense de l'ordinateur n'était pas la plus tenace ; dans la deuxième, le site aurait préféré un autre coup.
- Contrôle complet avec le moteur : 787 points, aucun échec (`verifie.js`, qui écrit `relecture.md`).
- En 37.4.2, pour le dernier coup, Stockfish (profondeur 16) trouve que continuer le moulin (Te7 ou Tf7, avec échec du fou) vaut autant que prendre le fou d7. Ce ne sont pas des mats. Décision d'Alexandre (05/12) : acceptés aussi, avec le même ajout au site.

## Les boss
Parties jouées par l'ordinateur du site contre lui-même (`boss-joues.js`), le boss au niveau 4, quatre parties par essai :

| Boss | Contre un joueur de niveau 2 | Contre un joueur de niveau 3 |
|---|---|---|
| 36, sans un cavalier | le boss gagne 4 fois sur 4 | le joueur gagne 4 fois sur 4 |
| 37, sans un fou | le boss gagne 4 fois sur 4 | le joueur gagne 3 fois, 1 partie trop longue |
| 38, sans un pion | le boss gagne 4 fois sur 4 | le boss gagne 4 fois sur 4 |
| 38, sans deux pions | le boss gagne 4 fois sur 4 | le boss gagne 4 fois sur 4 |
| 38 au niveau 3, sans un pion | | le joueur gagne 1 fois, le boss 2 fois, 1 nulle |

Au niveau 4, le boss 38 était nettement le plus dur. Réponse d'Alexandre au QCM 5 : niveau 3, avec un pion de moins.

Rejoués le 05/12 depuis les fichiers codés (`src/chemin/<id>.json`), quatre parties par essai :

| Boss codé | Contre un joueur de niveau 2 | Contre un joueur de niveau 3 |
|---|---|---|
| 36 (attirer), niveau 4, sans un cavalier | | le joueur gagne 2 fois, le boss 2 fois |
| 37 (tourner), niveau 4, sans un fou | | le joueur gagne 4 fois sur 4 |
| 38 (bout), niveau 3, sans un pion | le boss gagne 4 fois sur 4 | 2 nulles, le boss gagne 2 fois |

Le 38 reste le plus dur des trois, comme voulu pour la fin de la section.

## Maquette (360 et 1280 de large, vrai site construit, rien ne déborde)
Captures dans `design/apprendre/combinaisons/captures/` et dans `apprendre-combinaisons-captures` (dossier de notes). Aucun élément visuel nouveau.
Dans la maquette, les chapitres portent les numéros 25 à 27, et la section le numéro 7 : les chapitres 25 à 35 ne sont pas encore là. Une fois tout réuni, ils seront 36 à 38.

| Capture | Ce qu'elle montre |
|---|---|
| 1-chemin | La section dans le chemin |
| 2-lecon | Chapitre 36, leçon 1, exercice 1 |
| 3-reussi | La ligne jouée jusqu'au bout : tour donnée, fourchette, dame prise |
| 4-faute | La fourchette jouée trop tôt |
| 5-couper et 6-couper-reussi | Chapitre 36, leçon 4 : couper la route |
| 7-cavalier-reussi | Chapitre 37, leçon 1 : promotion en cavalier |
| 8-moulin-qui-mange et 9-moulin-qui-mange-reussi | Chapitre 37, leçon 4, exercice 2 : la tour prend f7, revient, prend le fou |
| 10-moulin | Chapitre 37, leçon 3, après le deuxième coup de la tour |
| 11-mat-en-cinq et 12-mat-en-cinq-reussi | Chapitre 38, leçon 5, le mat en cinq coups |
| 13-boss-36, 14-boss-37, 15-boss-38 | Les trois boss |

Les médailles : `design/badges/apprendre/planche-combinaisons-360.png`. Dessins faits avec des pièces et des pictos déjà au catalogue, dans des paires qui n'existent nulle part (rien téléchargé).

## Réponses d'Alexandre (05/12)
A pour 1, 2, 4, 7 et 8. QCM 3 : A (les autres mats relevés par Stockfish sont acceptés ; petit ajout au site, rien de visuel, code à part si possible, sans envelopper de fonction). QCM 5 : boss 38 au niveau 3, avec un pion de moins. QCM 6 : la promotion en tour reste aux Finales avancées (leçon 35.4) ; la leçon 37.2 est remplacée par « Le moulin qui mange », placée après le premier moulin. Titre gardé : « Promouvoir et tourner ». Ensuite : relecture du français chapitre par chapitre (36, puis 37, puis 38), sans traduire avant son accord. Chapitres 36 et 37 validés le 05/12, et les coups qui continuent le moulin en 37.4.2 acceptés aussi.

## Codé le 05/12 (rien de publié)
Chapitre 38 et médailles validés. `fabrique.js` écrit `src/chemin/attirer.json`, `tourner.json`, `bout.json` depuis `textes.js` et `langues/<code>.txt` (10 langues, mêmes cases citées que le français). Section ajoutée à `plan.json`, « À venir : autour de l'échiquier ».
- Les autres coups relevés (QCM 3) : champ `suiteAussi` dans le fichier du chapitre, recopié dans la page par `chemin_build.js`, lu par `src/chemin_aussi.js`, abonné au nouveau point « lecon:essai » (`debutEssai`, ui3.js ; rang dans `AIG_ORDRE`). Aucune fonction enveloppée. Joué l'un d'eux, l'exercice est réussi tout de suite, avec la phrase de fin.
- À savoir pour la suite : `suiteMat` n'est pas recopié dans la page (déjà vrai avant moi) : au dernier coup d'une suite, un autre mat serait refusé. Ici, les 4 autres mats du dernier coup (37.5.2, 38.1.2, 38.5.1) sont dans `suiteAussi`, et `check_chemin_combinaisons` vérifie qu'aucun ne manque.
- Médailles au catalogue (4), symboles dans `symboles.js`, textes en 10 langues, nouveauté du 05/12 en tête de `nouveautes.json`, `CHAPITRES_CONNUS`, test `check_chemin_combinaisons.js`.
- Réunis le 05/12 aux chapitres 25 à 35 (claude/apprendre-finales2-6527a7, d0ed136a7) : chapitres 36 à 38 après le 35, « Magicien » au rang 9 de `CHEMIN_SECTION_BADGE`, 52 badges dans la famille « apprendre », 328 visibles, `aVenir` « À venir : autour de l'échiquier ».
- 37.1.2 : la défense des Noirs devient b6c5 au lieu de b6c7. Avec la table de Stockfish vidée avant chaque exercice (d0ed136a7), b6c7 tombait à 62 centipions du meilleur coup (seuil 60). Aucun texte ne nomme la case du roi, le cavalier prend la dame e7 pareil.

## QCM (conseil en premier)

1. **Le plan des trois chapitres**
   - A. Accepté tel quel. (Conseillé)
   - B. Remarques.
2. **Comment noter les coups**
   - A. Partout, un seul bon coup : tout autre coup est une faute, avec la raison quand elle est connue. Dans une combinaison, un coup « presque bon » laisse l'adversaire s'en sortir. (Conseillé)
   - B. Comme en Stratégie : « il y a mieux », sans rouge, pour les coups corrects mais moins bons.
3. **Un autre coup qui fait mat aussi vite, au milieu d'une suite.** Huit exercices sont concernés, dont les deux du moulin (liste dans `relecture.md`). Aujourd'hui, le site refuse ce coup : le joueur voit « Raté » alors qu'il a trouvé un mat aussi rapide.
   - A. Petit ajout au site : ces coups, relevés par Stockfish et écrits dans le fichier du chapitre, sont acceptés. L'exercice est réussi tout de suite, avec la phrase de fin. (Conseillé)
   - B. Pas d'ajout : je change les positions pour qu'un seul coup marche à chaque fois. Le moulin ne le permet pas : il faudrait remplacer cette leçon.
4. **La promotion en cavalier ou en tour.** Aujourd'hui, le site demande la pièce au joueur quand un pion arrive au bout.
   - A. On garde ce choix tel quel : c'est le sujet de la leçon. (Conseillé)
   - B. Un rappel en plus dans la consigne : « Choisis la pièce dans la fenêtre. »
5. **La force des boss**
   - A. Niveau 4 partout : un cavalier de moins (36), un fou de moins (37), un pion de moins (38). Le dernier boss du chemin est le plus dur. (Conseillé)
   - B. Pareil, mais le boss 38 au niveau 3 (voir le tableau des boss).
6. **Si une autre session prend aussi la promotion en tour**
   - A. On la garde ici (c'est une combinaison, pas une finale), et l'autre session la retire. (Conseillé)
   - B. On la laisse aux finales, et on met ici une deuxième leçon de moulin.
7. **Les badges**
   - A. « Cadeau empoisonné » (36), « Moulin à vent » (37), « Longue vue » (38) et « Magicien » pour la section, avec les dessins de la planche. (Conseillé)
   - B. Seulement « Magicien ».
   - C. D'autres noms ou d'autres dessins.
8. **La suite**
   - A. Comme pour les autres sections : relecture du français, puis 10 langues, puis les trois chapitres publiés ensemble, après les chapitres 25 à 35. Test de placement inchangé. (Conseillé)
   - B. Publier chapitre par chapitre.
