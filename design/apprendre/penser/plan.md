# Section « Penser avant de jouer » d'Apprendre (chapitres 25 à 27) : plan, maquette, QCM (05/12/2026)

Branche `claude/apprendre-penser-c677f5`. Aucun code du site touché. J'attends tes réponses avant de coder.
Les textes français et toutes les positions sont dans `relecture.md`.

## Le plan, du plus simple au plus dur

Section 7, « Penser avant de jouer » : « Passer en revue les échecs, les prises et les menaces, calculer juste, et gagner les parties gagnées. »
Cinq leçons par chapitre (trois exercices pour la première, deux pour les autres), puis un boss.

### Chapitre 25. Échecs, prises, menaces
« Avant chaque coup, regarde tes échecs, tes prises et tes menaces, puis ceux de l'adversaire. »
1. **Tous tes échecs** : même ceux qui semblent donner une pièce ; compter les réponses. (leçon de la maquette)
2. **Tes menaces** : une menace de mat, une pièce que rien ne garde.
3. **Un échec pour rien** : tous les échecs perdent, un coup calme gagne.
4. **Une prise qui perd** : regarder la réponse avant de prendre.
5. **Ses échecs, ses prises, ses menaces** : ce que cache son dernier coup.

Boss : l'ordinateur au niveau 3, avec un fou de moins.

### Chapitre 26. Calculer
« Voir la position deux ou trois coups plus loin, sans toucher les pièces. Les coups forcés d'abord. »
1. **La réponse forcée** : un échec qui ne laisse qu'une réponse.
2. **Deux coups plus loin** : ce que gagne le coup d'après.
3. **Compter au bout** : prise après prise, ce qui reste à la fin.
4. **Toutes ses réponses** : chacune perd, pas seulement celle qu'on attend.
5. **Choisir entre deux coups** : une prise, ou mieux.

Boss : l'ordinateur au niveau 4, avec un cavalier de moins.

### Chapitre 27. Gagner une partie gagnée
« Tu as l'avantage : ne laisse plus rien à l'adversaire, ni échecs sans fin, ni coup sur ta dernière rangée, ni pièce en prise. »
1. **Ne prends pas trop vite** : la prise qui rend l'avantage.
2. **Son dernier pion** : l'arrêter d'abord.
3. **Un mat caché** : son échec qui ferait mat.
4. **Ses échecs à lui** : ne pas lui laisser d'échecs sans fin.
5. **Tout garder** : aucune pièce laissée seule.

Boss : l'ordinateur au niveau 3, avec une tour de moins. Ta partie est gagnée d'avance.

## Pas de doublon
- **Chapitre 4, leçon 5** (« Regarde les échecs d'abord ») : un échec qui fait mat tout de suite. Ici, l'échec ne fait jamais mat en un coup : il gagne quelque chose un ou deux coups plus loin.
- **Chapitre 3** : ce qui est en prise, compter attaquants et défenseurs. Le chapitre 25 ne le refait pas : il apprend un ordre pour tout regarder, et à refuser une prise qui perd.
- **Chapitres 9 et 13** : le mat en deux et en trois. Aucun exercice des chapitres 25 à 27 ne demande de trouver un mat (Stockfish en voit parfois un au bout, mais la leçon parle d'autre chose).
- **Chapitre 15** : échanger quand on a plus de pièces. Le chapitre 27 ne propose aucun échange : il apprend à ne rien rendre.
- **Chapitre 22** : parer une menace qui est déjà là. Les chapitres 25 et 27 apprennent à regarder ce que l'adversaire pourrait faire APRÈS ton coup.
- **Chapitre 23** : les échecs sans fin vus du côté qui se sauve. Le chapitre 27 les voit du côté qui gagne : les empêcher.
- **Chapitre 24** : le coup intermédiaire. Pas repris.
- **Chapitres 28 à 38** : rien n'est pris sur eux. Pas de plan de milieu de partie, pas de finale avancée, pas de sacrifice : les combinaisons restent pour les chapitres 36 à 38.

## Comment les positions sont prouvées
- 33 exercices, aucune solution n'est une prise. Les 33 positions viennent de parties jouées par Stockfish contre lui-même (`chercheur.js`, `chercheur27.js`) : elles sont à nous. Dans 4 d'entre elles, le coup noir d'avant était une prise : on part sans lui.
- Stockfish, profondeur 20, sur tous les coups de chaque position (`releve.json`). Un seul coup est accepté partout, et il est le meilleur.
- Le site rejoue le contrôle à la profondeur 14 : même réponse partout.
- Chaque phrase (« ta tour attaque… », « le roi n'a que g8… », « la tour fait mat en d1 ») est vérifiée par programme (`affirmations.js`, 153 phrases).
- Contrôle complet : 790 points, aucun échec (`verifie.js`).
- Notation du site, comme en Stratégie (règle de `fabrique.js`) : un coup est une faute s'il perd au moins 1,6 pion et qu'il est vraiment mauvais (sous -1, ou 1 pion sous le meilleur coup refusé), ou s'il a sa propre raison. Sinon, « il y a mieux », sans rouge. Résultat : 957 fautes et 117 coups « il y a mieux », dans 26 exercices sur 33.

### La force des boss
Parties jouées par l'ordinateur du site contre lui-même, 8 parties par essai (`boss-joues.js`, résultats dans `boss/`). Tu as les Blancs.

| Boss | Réglage | Joueur de niveau 2 | Joueur de niveau 3 |
|---|---|---|---|
| 25 | niveau 3, sans un fou | 1 gagnée, 7 perdues | 7 gagnées, 1 non finie |
| 26 | niveau 4, sans un cavalier | 1 gagnée, 7 perdues | 5 gagnées, 2 nulles, 1 perdue |
| 27 (conseillé) | niveau 3, sans une tour | 4 gagnées, 1 nulle, 3 perdues | |
| 27 (autre) | niveau 4, sans une tour | 2 gagnées, 1 nulle, 5 perdues | 3 gagnées, 3 nulles, 2 perdues |
| 22 (en ligne) | niveau 3, sans un cavalier | 3 gagnées sur 8 | 8 gagnées sur 8 |

Le 26 est le plus dur des trois : c'est le chapitre du calcul. Le 27 est plus doux : la partie est gagnée d'avance, il faut seulement ne rien rendre.

## Maquette (360 et 1280 de large, vrai site construit, rien ne déborde)
Captures dans `design/apprendre/penser/captures/` et dans `apprendre-penser-captures` (dossier de notes). Aucun élément visuel nouveau.

| Capture | Ce qu'elle montre |
|---|---|
| 1-chemin | La section 7 dans le chemin, avec « À venir : le milieu de partie. » |
| 2-lecon | Chapitre 25, leçon 1, exercice 1 : le coup noir vient d'être joué |
| 3-reussi | Le bon coup est joué |
| 4-il-y-a-mieux | Chapitre 27, leçon 2, exercice 2 : un coup correct mais moins bon, sans rouge |
| 5-faute | L'échec qui ne gagne rien, avec sa raison |
| 6-calculer et 7-calculer-reussi | Chapitre 26, leçon 1, exercice 1 |
| 8-conclure, 9-conclure-faute, 10-conclure-reussi | Chapitre 27, leçon 1, exercice 1 |
| 11-boss-25, 12-boss-26, 13-boss-27 | Les trois boss |

Les médailles : `design/badges/apprendre/planche-penser-360.png`.

## QCM (conseil en premier)

1. **Le plan des trois chapitres**
   - A. Accepté tel quel. (Conseillé)
   - B. Remarques.
2. **Les Noirs jouent d'abord.** Dans 29 exercices sur 33, les Noirs jouent leur coup sous tes yeux, puis c'est à toi. Les 4 autres partent sans coup noir (le coup d'avant était une prise, qui ferait doublon avec le chapitre 24).
   - A. Oui : on voit arriver la menace. (Conseillé)
   - B. Non : montrer la position directement partout.
3. **Comment noter les coups**
   - A. Comme en Stratégie, partout : un coup correct mais moins bon donne « il y a mieux », sans rouge ; une vraie faute (1,5 pion de moins ou plus) est en rouge, avec sa raison quand elle est tentante. Dans ces positions, cela fait presque toujours une faute. (Conseillé)
   - B. Partout, tout autre coup est une faute.
4. **Le mot « échec » dans les consignes.** Au chapitre 25, la consigne dit souvent « regarde tous tes échecs » : c'est la leçon, et le joueur doit encore trouver lequel.
   - A. Garder ces consignes. (Conseillé)
   - B. Des consignes plus vagues (« trouve le meilleur coup »).
5. **La force des boss.** Parties jouées par l'ordinateur du site contre lui-même, 8 par essai (tableau plus haut).
   - A. 25 : niveau 3, un fou de moins chez les Noirs. 26 : niveau 4, un cavalier de moins. 27 : niveau 3, une tour de moins. (Conseillé)
   - B. Niveau 3 partout, sans un cavalier.
   - C. Le 27 au niveau 4 (plus dur : un joueur de niveau 3 n'y gagne que 3 parties sur 8).
6. **Les badges**
   - A. « Rien ne m'échappe » (25), « Tout calculé » (26), « Sans trembler » (27) et « Tête froide » pour la section, avec les dessins de la planche. (Conseillé)
   - B. Seulement « Tête froide ».
   - C. D'autres noms ou d'autres dessins.
7. **La ligne sous la section dans le chemin**
   - A. « À venir : le milieu de partie. » (Conseillé)
   - B. Rien.
8. **La suite**
   - A. Comme pour les sections d'avant : relecture du français, puis 10 langues, puis les trois chapitres publiés ensemble. Test de placement inchangé. (Conseillé)
   - B. Publier chapitre par chapitre.
