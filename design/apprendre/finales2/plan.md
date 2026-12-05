# Section « Finales avancées » d'Apprendre (chapitres 32 à 35) : plan, maquette, QCM (05/12/2026)

**Réponses d'Alexandre (05/12)** : A partout, sauf la question 4 : boss au niveau 3 (et non 4) pour les quatre chapitres, une nulle compte comme une défaite. Les chapitres sont codés en français et en anglais ; les 8 autres langues attendent son accord sur le français. Ce qui reste : `a-coder.md`.

Branche `claude/apprendre-finales2-6527a7`. Aucun code du site touché. J'attends tes réponses avant de coder.
Les textes français et toutes les positions sont dans `relecture.md`.

## Le plan, du plus simple au plus dur

Section « Finales avancées » : « Les finales qu'on rencontre le plus, et celles qu'on voit rarement : tours, pions passés, dame contre pion, mats rares. »
Cinq leçons par chapitre (trois exercices pour la première, sauf au chapitre 32, deux pour les autres), puis un boss. 43 exercices en tout.

### Chapitre 32. Les finales de tours
« La finale la plus fréquente : ta tour derrière ton pion, le roi adverse coupé, et la défense par derrière. »
1. **Ta tour derrière ton pion** : elle le défend tout le long de la colonne.
2. **Couper le roi** : ta tour entre le roi adverse et ton pion. (leçon de la maquette)
3. **Le roi reste près de son pion** : il le protège des échecs.
4. **Le piège de la septième rangée** : si la tour noire prend le pion, ta tour la prend par un échec.
5. **Les échecs par derrière** : avec un pion de moins, tu fais nulle en donnant échec de loin.

Boss : niveau 3, roi et tour contre roi et tour, avec deux pions de plus pour toi.

### Chapitre 33. Le pion passé
« Ouvrir la route à un pion, gagner la course à la dame, battre une tour avec deux pions, et prendre l'opposition de loin. »
1. **La percée** : trois pions contre trois, tu pousses celui du milieu, un des tiens passe.
2. **Pousser ou courir** : compter les coups, puis pousser ton pion ou arrêter le sien.
3. **Faire dame avec échec** : dans une course, la dame qui arrive avec échec gagne.
4. **Deux pions contre une tour** : deux pions côte à côte sur la septième rangée battent une tour.
5. **L'opposition de loin** : le face-à-face à trois cases.

Boss : niveau 3, rois et pions seulement, trois pions contre deux sur une aile.

### Chapitre 34. La dame contre un pion
« Arrêter un pion avec ta dame : garder sa case, donner échec, faire venir ton roi, et voir quand c'est nulle. »
1. **Garder la case de la dame** : ta dame garde la case où le pion veut aller.
2. **L'échec qui gagne du temps** : chaque échec oblige le roi à se mettre devant son pion.
3. **Le roi devant son pion** : c'est le moment d'approcher ton roi.
4. **Le pion du fou** : prendre le pion ferait pat, mais avec ton roi tout près, il y a un mat.
5. **Le pion de la tour** : le mat existe si ton roi est tout près ; sinon, c'est nulle, et tu apprends aussi à la tenir de l'autre côté.

Boss : niveau 3, ta dame contre un pion à un pas de la dame. Le boss fait tout pour la nulle.

### Chapitre 35. Les mats rares
« Mater avec deux fous, avec un pion, avec une promotion bien choisie, avec un cavalier dans le coin. »
1. **Deux fous côte à côte** : ils font un mur que le roi ne traverse pas.
2. **Le mat des deux fous** : dans le coin.
3. **Le pion qui fait mat** : un simple pas de pion, quand le roi est coincé derrière son propre pion.
4. **La bonne promotion** : une dame ferait pat, une tour ou un cavalier fait mat.
5. **Le cavalier dans le coin** : un cavalier seul mate un roi coincé par son propre pion.

Boss : niveau 3, deux fous contre un roi seul, 50 coups pour mater.

## Pas de doublon
- **Chapitre 8** (mat avec la dame et la tour, carré du pion, opposition, roi devant son pion) : on ne le refait pas. La leçon 33.5 est l'opposition **de loin** (trois cases), le chapitre 8 l'opposition directe. La leçon 33.2 compare deux pions qui courent ; le chapitre 8 n'a qu'un pion.
- **Chapitre 17** (mat avec une tour), **18** (roi et pions), **19** (une pièce contre un pion, dont la tour contre un pion) : rien n'est repris. La dame contre un pion n'y est pas.
- **Chapitre 23** (pat qui sauve) : ici le pat est un piège à éviter (34.4, 35.4), pas une façon de se sauver.
- **Finales jouables d'Explorer** (dame, tour, deux tours, fou et cavalier, roi et pion) : aucune n'est reprise. Deux fous contre roi n'y est pas.
- **Chapitres 25 à 31 et 36 à 41** (autres sessions) : rien n'est pris. La sous-promotion (35.4) est vue ici seulement pour le mat de fin de partie, pas comme combinaison.

## Comment les positions sont prouvées
- 43 exercices, toutes les positions faites à la main pour ce chapitre. Aucune solution n'est une prise.
- **Tables exactes** quand elles existent : roi et pion contre roi (33.5, toutes les cases), et recherche complète des mats pour les mats rares (35.2 à 35.5) et le pat (34.4, 34.5, 35.4).
- **Deux fous** (35.1) : calcul exact, pour chaque coup, du nombre de cases laissées au roi noir, et des coups qui perdent un fou ou font pat (`fous.js`).
- **Le reste** : Stockfish à la profondeur 20, sur tous les coups de chaque position (`releve.js`). Un coup ne compte comme bon que s'il est à 0,3 pion du meilleur (ou à trois coups du mat le plus court).
- **Limite des finales de tours** : le projet n'a pas de table exacte pour tour et pion contre tour. Je n'ai gardé que des positions où Stockfish voit un écart net (au moins 1,5 pion) entre les bons coups et les autres. Ce contrôle a écarté une dizaine de positions classiques (défense de la troisième rangée, pont), où Stockfish n'était pas assez net.
- Ce contrôle a aussi fait changer des positions et des phrases : en 33.2.2, pousser le pion gagnait aussi (sa dame arrivait avec une enfilade), donc nouvelle position où le pion noir va vraiment plus vite ; en 34.2.1, un clouage gagnait mieux que l'échec (il est devenu l'exercice 34.1.3) ; 33.1.2 était nulle ; une phrase disait « le roi noir ne peut pas bouger » à tort (35.5.2), une autre « mat au coup suivant » alors qu'il en faut parfois deux (34.4 : les Noirs font dame avec échec).
- Contrôle complet : 936 points, aucun échec (`verifie.js`). Chaque phrase (« ta tour défend ton pion », « c'est pat », « le roi noir n'a que 9 cases »…) est vérifiée par programme.
- Les boss (premier essai, au niveau 4, avant ta réponse ; au niveau 3, voir `a-coder.md`) : avant le premier coup, Stockfish te donne 4,9 pions d'avance (32), 4,3 (33) et un mat en 21 (34) ; deux fous contre un roi seul se gagnent toujours (35). Parties jouées par l'ordinateur du site contre lui-même, trois par cas (`boss-joues.js`) : un joueur de niveau 4 bat le boss 3 fois sur 3 aux chapitres 32 et 33, 2 fois sur 3 au 34, 1 fois sur 3 au 35 (deux nulles par la règle des 50 coups : l'ordinateur ne connaît pas la méthode du mur, toi si). Un joueur de niveau 2 ne gagne qu'une partie sur 12.

## Maquette (360 et 1280 de large, vrai site construit, rien ne déborde)
Captures dans `design/apprendre/finales2/captures/` et dans `apprendre-finales2-captures` (dossier de notes). Les 43 exercices, posés puis réussis à 360 px, sont dans `apprendre-finales2-captures/ex/` (dossier de notes seulement). Aucun élément visuel nouveau : mêmes écrans que les Finales et Défendre et sauver. Dans la maquette, la section suit le chapitre 24 : les numéros affichés (25 à 28) deviendront 32 à 35.

| Capture | Ce qu'elle montre |
|---|---|
| 1-chemin | La section dans le chemin |
| 2-lecon | Chapitre 32, leçon 2, exercice 1 |
| 3-reussi | Le coup de la leçon (couper le roi) |
| 4-bon-coup-aussi | Un autre coup aussi bon : « Bon coup aussi. » |
| 5-faute | Un coup qui ne gagne plus |
| 6-il-y-a-mieux | Deux fous : un coup correct mais moins bon, sans rouge |
| 7-mur-reussi | Deux fous : le mur est fait |
| 8-percee | Chapitre 33, la percée rejouée jusqu'au bout |
| 9-pat | Chapitre 34 : prendre le pion fait pat |
| 10-sous-promotion | Chapitre 35 : la tour au lieu de la dame, puis « Fais mat » |
| 11-opposition | Chapitre 33, l'opposition de loin |
| 12 à 15 | Les quatre boss |

Les médailles : `design/badges/apprendre/planche-finales2-360.png` (dessins absents du catalogue et des autres sessions, aucun contact entre les formes).

## QCM (conseil en premier)

1. **Le plan des quatre chapitres**
   - A. Accepté tel quel. (Conseillé)
   - B. Remarques.
2. **Comment noter les coups**
   - A. Comme aux chapitres 17 et 22 : quand plusieurs coups gagnent, un coup correct mais moins bon donne « Ce coup se joue, mais il y a mieux. », sans rouge ; seul un coup qui ne gagne plus (ou qui fait pat) est une faute. Quand un seul coup gagne, tout autre coup est une faute. Pour les mats, tout mat est accepté. (Conseillé)
   - B. Partout, tout autre coup que la solution est une faute.
3. **Les deux fous (leçon 35.1)** : on demande de faire le mur qui laisse le moins de place au roi noir.
   - A. Le mur le plus serré est la solution ; les autres coups sans danger donnent « il y a mieux » ; perdre un fou ou faire pat est une faute. Rien de nouveau à coder. (Conseillé)
   - B. Accepter tout mur, même moins serré.
4. **Les boss**
   - A. Niveau 4 partout, comme les Finales : une nulle compte comme une défaite. Le boss 35 est le plus dur (50 coups pour mater avec deux fous). (Conseillé)
   - B. Niveau 3 pour les chapitres 32 et 33 (plus longs).
5. **La leçon 34.5, exercice 2** : tu as les Blancs, un pion en septième contre une dame ; la dame noire donne échec, et le seul coup qui garde la nulle est de mettre ton roi en b8, devant ton pion, près du coin.
   - A. La garder : on apprend aussi à défendre. (Conseillé)
   - B. La remplacer par une deuxième position où les Blancs gagnent.
6. **Les badges**
   - A. « Tour de force » (32), « Passe-muraille » (33), « Halte-là » (34), « Oiseau rare » (35) et « Fin connaisseur » pour la section, avec les dessins de la planche. (Conseillé)
   - B. Seulement « Fin connaisseur ».
   - C. D'autres noms ou d'autres dessins.
7. **La suite**
   - A. Comme les sections d'avant : relecture du français, puis 10 langues, puis les quatre chapitres publiés ensemble, après les chapitres 25 à 31 (sinon leurs numéros changeraient). (Conseillé)
   - B. Publier dès que c'est prêt, avant 25 à 31.
