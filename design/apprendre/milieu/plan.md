# Section « Milieu de partie » d'Apprendre (chapitres 28 à 31) : plan, maquette, QCM (05/12/2026)

Branche `claude/apprendre-milieu-fe6d99`. Aucun code du site touché, rien de publié ni poussé. J'attends tes réponses avant de coder.
Tous les textes français et toutes les positions sont dans `relecture.md` (fabriqué par `verifie.js`).

**Où on en est** : le chapitre 28 est complet (11 exercices, textes vérifiés, maquette). Les chapitres 29 et 31 ont leur plan et 6 exercices trouvés et vérifiés. Le chapitre 30 n'a que son plan. Le reste des positions est à composer après tes réponses (QCM 2), parce que les parties de Stockfish donnent surtout des finales et des coups tactiques, rarement ces idées calmes.

## Le plan, du plus simple au plus dur

Section 8, « Milieu de partie » : « Attaquer le roi, choisir tes meilleures pièces, viser les points faibles, et gêner les plans de l'adversaire. »
Cinq leçons par chapitre (trois exercices pour la première, deux pour les autres), puis un boss. Comme en Stratégie : un coup presque aussi bon est accepté, un coup moins bon qui se joue donne « Ce coup se joue, mais il y a mieux. », sans rouge.

### Chapitre 28. Attaquer le roi (complet)
« Le roi adverse a roqué : amène tes pièces près de lui, lance tes pions, et chasse ses défenseurs. »
1. **Une pièce de plus vers le roi** : le fou sur la diagonale de g7, la dame en h5. (3 exercices)
2. **La tour passe par devant** : la tour monte sur une rangée libre, puis glisse vers le roi. (2)
3. **Les pions à l'assaut** : roques opposés, h4-h5 contre le pion g6. (2)
4. **Chasser le défenseur** : un pion chasse le cavalier f6. (2)
5. **La case près du roi** : la dame en h6 ou g6, là où aucun pion ne la chasse. (2)

Boss : l'ordinateur au niveau 4, sans son cavalier g8. Tu as les Blancs.

### Chapitre 29. Bonnes et mauvaises pièces (3 exercices sur 11)
« Une pièce est bonne quand elle a de la place et qu'aucun pion ne peut la chasser. Installe les tiennes, et enferme celles de l'adversaire. »
1. **La case qu'aucun pion ne chasse** : le cavalier en d5 ou c5. (2 trouvés ; un 3e écarté à la profondeur 20 : quatre coups s'y valaient)
2. **Le fou gêné par ses pions** : mettre ses pions sur l'autre couleur. (à composer)
3. **Le fou sort de sa chaîne** : le fou passe devant ses pions. (à composer)
4. **Enfermer une pièce adverse** : g3 enferme le fou h2. (1 trouvé)
5. **Le roi devient une bonne pièce** : sans les dames, le roi va au centre. (à composer, les deux trouvées ont un écart trop petit)

### Chapitre 30. Les faiblesses (plan seulement)
« Un pion qu'aucun autre pion ne peut défendre est une cible. Vise-le, bloque-le, et crée des faiblesses chez l'adversaire. »
1. **Le pion tout seul** : attaquer un pion isolé avec une pièce de plus.
2. **Bloquer le pion isolé** : une pièce sur la case devant lui.
3. **Les pions doublés** : viser celui de devant.
4. **Le pion resté en arrière** : la case devant lui, puis l'attaque.
5. **Créer une faiblesse** : avancer un pion contre les siens (attaque des pions de l'aile dame).

### Chapitre 31. Gêner ses plans (3 exercices sur 11 ; titre à choisir, QCM 5)
« Avant de jouer, demande-toi ce que l'adversaire veut faire, et empêche-le. Parfois, c'est lui qui n'a plus aucun bon coup. »
1. **Que veut-il jouer ?** : la dame en f3 garde g4, la tour en e6 garde d6. (2 trouvés)
2. **Arrêter la poussée** : h4 bloque le pion h5. (1 trouvé)
3. **Garder la case d'entrée** : garder la case où une tour veut entrer. (à composer)
4. **Le zugzwang** : chaque coup de l'adversaire abîme sa position. (à composer, une position trouvée à revoir)
5. **Le coup d'attente** : ne rien gâcher, et laisser l'adversaire céder. (à composer)

Boss des chapitres 29 à 31 : à régler (QCM 4).

## Pas de doublon
- **Chapitres 14 à 16 (Stratégie)** : pièces actives, échanges et plan y sont déjà. Le chapitre 29 ne refait pas « la pièce la moins active » : il parle des cases qu'aucun pion ne chasse, du mauvais fou et des pièces enfermées.
- **Chapitres 4 à 9 et 10 à 13** : le mat et les coups tactiques ne sont pas refaits. Au chapitre 28, aucun exercice ne gagne une pièce ou ne fait mat en un coup : on prépare l'attaque.
- **Chapitre 22** : il apprend à parer une menace déjà là. Le chapitre 31 apprend à empêcher un plan avant qu'il devienne une menace.
- **Chapitres 25 à 27, 32 à 35, 36 à 38, 39 à 41** : rien n'est pris sur eux. Pas de finale de tours ni de pions (d'où le roi actif à revoir au 29.5).

## Comment les positions sont prouvées
- 17 exercices écrits, aucune solution n'est une prise ni un échec.
- Toutes viennent de parties jouées par Stockfish contre lui-même, depuis des débuts connus (`chercheur.js`). Elles sont donc à nous. Une est retouchée (28.2.2 : le cavalier noir mis en d7, car le prendre en b4 valait presque le bon coup).
- `essai.js` : tous les coups à la profondeur 12, la solution est la meilleure, avec un écart net.
- `profond.js` : tous les coups à la profondeur 12, puis les 6 meilleurs refaits à la profondeur 20. Le PC porte cinq sessions : la profondeur 20 sur tous les coups prenait plus de 20 minutes par position. Les coups de la profondeur 12 sont loin derrière, ce raccourci ne change pas le classement.
- `aff.js` : chaque phrase qui dit un fait sur l'échiquier (« le pion d4 défend c5 », « aucun pion noir ne peut l'attaquer », « seule case qui... ») est vérifiée par programme. 81 vraies, 0 fausse.
- `recoup.js` : deux coups où les profondeurs 12 et 14 n'étaient pas d'accord, refaits à la profondeur 20 (28.1.3 Fc7 : 1,3 pion de moins, « il y a mieux » ; 28.3.1 Cg3 : 2,1 pions de moins, une faute).
- Ce que la profondeur 20 a changé : 28.3.1 accepte aussi Dame e3 (0,13 pion de moins que h5), 28.5.2 accepte aussi Cavalier g5 (0,28 pion de plus que Dame g6 ; la leçon reste Dame g6).
- `verifie.js` : tout ensemble, puis il écrit `relecture.md`. Résultat : 385 OK, 5 FAIL. Quatre sont les leçons encore incomplètes (29.1, 29.4, 31.1, 31.2). Le cinquième : en 28.1.3, Fc7 paraît aussi bon que Fe5 à la profondeur 14 du contrôle « site », mais la profondeur 20 le met 1,3 pion derrière. Le site lit les listes enregistrées, donc pas de souci.
- `boss-joues.js` : le boss 28 (niveau 4 sans le cavalier g8) joué par l'ordinateur du site contre lui-même. Un joueur de niveau 3 gagne 5 parties sur 6 ; un joueur de niveau 2 perd 4 parties sur 4. Il faut donc le niveau d'un joueur de 1600 environ, comme le boss 22.

## Maquette (360 et 1280 de large, vrai site construit)
Captures dans `captures/` (fabriquées par `captures.js`, rien n'est mis dans le site) :

| Capture | Ce qu'on voit |
|---|---|
| 1-chemin | La section 8 sur le chemin, chapitre 28 ouvert |
| 2-lecon | La leçon 1 du chapitre 28 |
| 3-reussi | Le bon coup e3d4 |
| 4-il-y-a-mieux | Un coup qui se joue, mais il y a mieux |
| 5-faute | Un coup qui perd |
| 6-tour, 7-tour-reussi | La leçon de la tour |
| 8-pions-reussi | h4-h5 |
| 9-chasser-reussi | e4-e5 contre le cavalier f6 |
| 10-case-reussi | La dame en g6 |
| 11-boss-28 | La page du boss |

## Médailles
Planche : `design/badges/apprendre/planche-milieu.html` et `planche-milieu-360.png`. Dessins absents du catalogue et des autres sessions :
- **À l'assaut** (chapitre 28, argent) : un roi et une cible.
- **Bien outillé** (chapitre 29, argent) : un fou et une clé à molette.
- **Point faible** (chapitre 30, argent) : un pion et un pansement.
- **Pas par là** (chapitre 31, or) : un cavalier et un sens interdit.
- **Bâtisseur** (la section, or) : un marteau.

## QCM (mon conseil en premier)

**1. Le plan des quatre chapitres te va ?**
- A. Oui, tel quel.
- B. Oui, mais je change des leçons (dis lesquelles).
- C. Non, je veux d'autres sujets.

**2. Les positions qui manquent (29, 30, 31)**
- A. Je les compose à la main, simples (peu de pièces, une idée claire), vérifiées pareil. Une session par chapitre, après le tournoi.
- B. Je continue à les chercher dans les parties de Stockfish, plus longtemps : positions plus « vraies », mais plus chargées.
- C. On garde 28 seul pour l'instant, 29 à 31 plus tard.

**3. Comment noter les coups**
- A. Comme en Stratégie : les coups presque aussi bons sont acceptés, les autres donnent « il y a mieux », sans rouge.
- B. Un seul bon coup, comme en Tactique.

**4. Les boss**
- A. 28 : niveau 4 sans le cavalier g8. 29 à 31 : réglés plus tard avec le même programme, une position de milieu de partie où l'idée du chapitre gagne.
- B. Tous depuis le début de partie, avec une pièce en moins pour l'ordinateur.

**5. Titre du chapitre 31**
- A. « Gêner ses plans » (simple, parle aux débutants).
- B. « Zugzwang et prophylaxie » (le titre de la feuille de route).

**6. Médailles**
- A. Les cinq de la planche, telles quelles.
- B. Je veux en changer (dis lesquelles).

**7. L'ordre du travail**
- A. Tu relis le chapitre 28 en premier. Puis je finis 29 à 31, puis les 10 langues. On publie la section entière après 25 à 27.
- B. On publie le chapitre 28 seul dès qu'il est traduit.
