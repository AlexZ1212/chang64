# Section « Milieu de partie » d'Apprendre (chapitres 28 à 31) : plan, maquette, QCM (05/12/2026)

Branche `claude/apprendre-milieu-fe6d99`. Rien de publié ni poussé.
Tous les textes français et toutes les positions sont dans `relecture.md` (fabriqué par `verifie.js`).

**Tes réponses du 05/12** : A aux 7 questions. Donc : plan tel quel, positions de 29 à 31 composées à la main et simples, notation comme en Stratégie, boss réglés un par un, titre « Gêner ses plans », les 5 médailles, relecture du 28 d'abord, puis 29 à 31, puis le code, puis les 8 autres langues.

**Où on en est** : les quatre chapitres sont complets en français (44 exercices et 4 boss), et codés dans le site en dix langues, après ta relecture (voir `a-coder.md`). Il reste la fusion avec les autres sections et la suite complète.

## Le plan, du plus simple au plus dur

Section 8, « Milieu de partie » : « Attaquer le roi, choisir tes meilleures pièces, viser les points faibles, et gêner les plans de l'adversaire. »
Cinq leçons par chapitre (trois exercices pour la première, deux pour les autres), puis un boss. Comme en Stratégie : un coup presque aussi bon est accepté, un coup moins bon qui se joue donne « Ce coup se joue, mais il y a mieux. », sans rouge.

### Chapitre 28. Attaquer le roi
« Le roi adverse a roqué : amène tes pièces près de lui, lance tes pions, et chasse ses défenseurs. »
1. **Une pièce de plus vers le roi** : le fou sur la diagonale de g7, la dame en h5.
2. **La tour passe par devant** : la tour monte sur une rangée libre, puis glisse vers le roi.
3. **Les pions à l'assaut** : roques opposés, h4-h5 contre le pion g6.
4. **Chasser le défenseur** : un pion chasse le cavalier f6.
5. **La case près du roi** : la dame en h6 ou g6, là où aucun pion ne la chasse.

Boss : l'ordinateur au niveau 4, sans son cavalier g8.

### Chapitre 29. Bonnes et mauvaises pièces
« Une pièce est bonne quand elle a de la place et qu'aucun pion ne peut la chasser. Installe les tiennes, et enferme celles de l'adversaire. »
1. **La case qu'aucun pion ne chasse** : le cavalier en d5, c5 ou e5.
2. **Le fou gêné par ses pions** : c4-c5 libère le fou e2.
3. **Le fou sort de sa chaîne** : le fou passe devant ses pions, ou va sur la diagonale libre.
4. **Enfermer une pièce adverse** : g3 enferme le fou h2, puis attaque le fou h4.
5. **Le roi devient une bonne pièce** : sans les dames, le roi va vers le centre.

Boss : une partie déjà commencée (tirée d'une partie de Stockfish, les Blancs un peu mieux), contre l'ordinateur au niveau 2.

### Chapitre 30. Les faiblesses
« Un pion qu'aucun autre pion ne peut défendre est une cible. Vise-le, bloque-le, et crée des faiblesses chez l'adversaire. »
1. **Le pion tout seul** : une pièce de plus contre le pion isolé d5.
2. **Bloquer le pion isolé** : un cavalier ou un fou en d4.
3. **Les pions doublés** : viser c6, celui de devant.
4. **Le pion resté en arrière** : le cavalier contre d6.
5. **Créer une faiblesse** : b4-b5 contre c6 ; s'il prend, d5 devient isolé.

Boss : une partie déjà commencée, contre l'ordinateur au niveau 3. Ses pions f7 et f5 sont doublés, d6 et h5 sont isolés.

### Chapitre 31. Gêner ses plans
« Avant de jouer, demande-toi ce que l'adversaire veut faire, et empêche-le. Parfois, c'est lui qui n'a plus aucun bon coup. »
1. **Que veut-il jouer ?** : garder g4, d6, prendre la colonne d avant la tour noire.
2. **Arrêter la poussée** : bloquer le pion h5, garder f6.
3. **Garder la case d'entrée** : un cavalier garde d2, où la tour noire veut entrer.
4. **Le zugzwang** : le roi blanc enlève les dernières cases ; le cavalier noir doit bouger et se perdre.
5. **Le coup d'attente** : un seul petit coup de pion laisse tout en place.

Boss : une partie déjà commencée, contre l'ordinateur au niveau 3.

## Pas de doublon
- **Chapitres 14 à 16 (Stratégie)** : pièces actives, échanges et plan y sont déjà. Le chapitre 29 ne refait pas « la pièce la moins active » : il parle des cases qu'aucun pion ne chasse, du mauvais fou et des pièces enfermées.
- **Chapitres 4 à 9 et 10 à 13** : le mat et les coups tactiques ne sont pas refaits. Aucune solution n'est une prise ni un échec.
- **Chapitre 22** : il apprend à parer une menace déjà là. Le chapitre 31 apprend à empêcher un plan avant qu'il devienne une menace.
- **Chapitres 17 à 19 et 32 à 35 (finales)** : pas de finale de tours, ni de pions seuls. Les leçons 29.5, 31.4 et 31.5 ont peu de pièces (un fou ou un cavalier de chaque côté, ou un cavalier contre des pions) : à toi de dire si ça empiète sur les finales avancées.
- **Chapitres 25 à 27, 36 à 38, 39 à 41** : rien n'est pris sur eux.

## Comment les positions sont prouvées
- 44 exercices, aucune solution n'est une prise ni un échec.
- **Chapitre 28 et six exercices de 29 et 31** : tirés de parties jouées par Stockfish contre lui-même, depuis des débuts connus (`chercheur.js`). Une est retouchée (28.2.2 : le cavalier noir mis en d7, car le prendre en b4 valait presque le bon coup).
- **Le reste de 29 à 31 (ton choix A du QCM 2)** : composé. Pour chaque leçon, je pose la structure de pions et les rois à la main, le programme ajoute deux à quatre pièces (`compose.js`), et ne garde que les positions où le bon coup montre l'idée, sans prise ni échec, avec un écart net. J'ai ensuite choisi les plus naturelles. Les quatre positions de zugzwang (31.4 et 31.5) sont faites à la main : la recherche automatique n'en trouvait pas de nettes.
- `essai.js` : tous les coups à la profondeur 12 ou 14.
- `profond.js` : tous les coups à la profondeur 12, puis les 6 meilleurs refaits à la profondeur 20. Le PC porte cinq sessions : la profondeur 20 sur tous les coups prenait plus de 20 minutes par position.
- `aff.js` : chaque phrase qui dit un fait sur l'échiquier (« le pion d4 défend c5 », « aucun pion noir ne peut l'attaquer », « seule case qui... ») est vérifiée par programme. 175 vraies, 0 fausse.
- `recoup.js` : deux coups où les profondeurs 12 et 14 n'étaient pas d'accord, refaits à la profondeur 20 (28.1.3 Fc7 : 1,3 pion de moins, « il y a mieux » ; 28.3.1 Cg3 : 2,1 pions de moins, une faute).
- Ce que la profondeur 20 a changé : 28.3.1 accepte aussi Dame e3, 28.5.2 accepte aussi Cavalier g5 (la leçon reste Dame g6) ; 29.1.2 de la première version écartée (quatre coups s'y valaient).
- `verifie.js` : tout ensemble, puis il écrit `relecture.md`. Résultat : 933 OK, 1 FAIL. Le seul FAIL : en 28.1.3, Fc7 paraît aussi bon que Fe5 à la profondeur 14 du contrôle « site », mais la profondeur 20 le met 1,3 pion derrière. Le site lit les listes enregistrées, donc pas de souci.
- `boss-joues.js` : chaque boss joué par l'ordinateur du site contre lui-même, à d'autres niveaux. Le but, comme au boss 22 : un joueur de niveau 3 (1600 environ) gagne presque toujours, un joueur de niveau 2 perd le plus souvent.

| Boss | Niveau | Joueur de niveau 3 | Joueur de niveau 2 |
|---|---|---|---|
| 28 | 4, sans cavalier g8 | 5 gagnées sur 6 | 4 perdues sur 4 |
| 29 | 2 | 5 gagnées sur 6 (au niveau 3 : 1 sur 4) | 3 perdues, 1 nulle sur 4 |
| 30 | 3 | 6 gagnées sur 6 | 2 perdues, 1 nulle, 1 gagnée sur 4 |
| 31 | 3 | 6 gagnées sur 6 | 4 perdues sur 4 |

Le premier boss 30 était mal réglé : au niveau 3 il gagnait tout, au niveau 2 il perdait tout. J'ai changé sa position de départ.
- Positions écartées à la profondeur 20, et remplacées : 29.2.2 (h4 valait presque c5), 31.3.2 (trois coups se valaient), 31.5.1 et 31.5.2 (pousser le pion gagnait plus vite que le coup d'attente ; un pion noir le bloque maintenant).

## Maquette (360 et 1280 de large, vrai site construit)
Captures dans `captures/` (fabriquées par `captures.js`, rien n'est mis dans le site) :

| Capture | Ce qu'on voit |
|---|---|
| 1-chemin | La section 8 sur le chemin, avec ses quatre chapitres |
| 2-lecon | La leçon 1 du chapitre 28 |
| 3-reussi | Le bon coup e3d4 |
| 4-il-y-a-mieux | Un coup qui se joue, mais il y a mieux |
| 5-faute | Un coup qui perd |
| 6-tour, 7-tour-reussi | La leçon de la tour |
| 8-pions-reussi | h4-h5 |
| 9-chasser-reussi | e4-e5 contre le cavalier f6 |
| 10-case-reussi | La dame en g6 |
| 11-boss-28 | La page du boss |
| 12-fou-29, 13-fou-29-reussi | Le fou gêné par ses pions, puis c4-c5 |
| 14-isole-30-reussi | La tour contre le pion isolé |
| 15-doubles-30 | Les pions doublés |
| 16-zugzwang-31-reussi | Le zugzwang réussi |
| 17-entree-31-reussi | Le cavalier garde d2 |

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
