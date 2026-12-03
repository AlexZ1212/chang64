# Section « Défendre et sauver » d'Apprendre (chapitres 22 à 24) : plan, maquette, QCM (03/12/2026)

Branche `claude/apprendre-defendre-3a1498`. Aucun code du site touché. J'attends les réponses avant de coder.
Les textes français et toutes les positions sont dans `relecture.md`.

## Le plan, du plus simple au plus dur

Section 6, « Défendre et sauver » : « Parer une menace, sauver une partie perdue, et jouer un coup que l'adversaire n'attend pas. »
Cinq leçons par chapitre (trois exercices pour la première, deux pour les autres), puis un boss.

### Chapitre 22. Répondre à une menace
« Voir ce que l'adversaire menace, le parer, et en profiter pour attaquer à ton tour. »
1. **Parer un mat** : fermer la ligne, ou faire garder la case. (leçon de la maquette)
2. **Deux pièces attaquées** : jouer un coup qui menace plus gros.
3. **Contre-attaquer** : laisser sa pièce, et attaquer une pièce aussi forte.
4. **Quand ta pièce est clouée** : la défendre, ou mettre une pièce entre les deux.
5. **Un coup qui sauve tout** : un seul coup répond à deux attaques.

Boss : l'ordinateur au niveau 4, avec un cavalier de moins.

### Chapitre 23. Sauver une partie perdue
« Quand tout va mal, il reste la nulle : le pat, les échecs sans fin, et le dernier pion. »
1. **Le pat qui sauve** : donner sa dernière pièce quand le roi est bloqué.
2. **Les échecs sans fin** : l'échec perpétuel.
3. **La tour qui ne lâche pas le roi** : si le roi la prend, c'est pat.
4. **Plus rien pour mater** : gagner le dernier pion, même en donnant sa dernière pièce.
5. **Un seul échec te sauve** : choisir entre plusieurs échecs.

Boss : tu as deux pions de moins, au niveau 2. Une nulle suffit (QCM 4).

### Chapitre 24. Le coup intermédiaire
« Avant de reprendre ou de fuir, un coup qui passe d'abord : un échec, ou une menace plus forte. »
1. **Un échec avant de reprendre**.
2. **Une menace avant de reprendre**.
3. **Un échec avant de fuir**.
4. **Celui de l'adversaire** : le voir venir avant de prendre.
5. **Choisir le bon échec**.

Boss : l'ordinateur au niveau 4, avec deux pions de moins.

## Pas de doublon
- **Chapitres 2 et 3** : parer un échec, déplacer ou défendre une pièce attaquée y sont déjà. Le chapitre 22 commence après : menace de mat, deux attaques à la fois, contre-attaque.
- **Chapitre 2** : il explique le pat pour l'éviter. Le chapitre 23 s'en sert pour se sauver.
- **Chapitre 6** : il apprend à clouer. Le chapitre 22 apprend à défendre une pièce clouée.
- **Chapitres 8, 18 et 19** : les nulles de finales (pion du bord, mauvais coin) ne sont pas refaites.
- **Chapitres 25 à 38** : rien n'est pris sur eux. Pas de dame contre pion, pas de tour derrière le pion, pas de rayons X, pas d'attaque du roi roqué.

## Comment les positions sont prouvées
- 33 exercices, aucune solution n'est une prise.
- Dix-neuf positions viennent de parties jouées par Stockfish contre lui-même (`chercheur.js`). Deux autres sont retouchées à partir de ces parties. Douze sont faites à la main, dont les onze du chapitre 23. Toutes sont donc à nous. Celles tirées de parties ont parfois beaucoup de pièces sur l'échiquier.
- Stockfish, profondeur 20, sur tous les coups de chaque position. Un seul coup est accepté partout.
- Ce contrôle a fait changer une position (23.3.2) : un deuxième coup y sauvait aussi la partie.
- Contrôle complet avec le moteur : 799 points, aucun échec (`verifie.js`). Ensuite, seuls les textes et les départs des boss ont changé : contrôle sans moteur refait, 666 points, aucun échec.
- Chaque phrase (« ton fou attaque… », « la tour doit prendre… ») est vérifiée par programme.
- Avant le premier coup, Stockfish (profondeur 12) donne au joueur 5 pions d'avance au chapitre 22 et 1,7 au chapitre 24, et 0,9 pion de retard au chapitre 23. Parties jouées ensuite par l'ordinateur du site contre lui-même : le boss 22 gagne 8 fois sur 8 contre un joueur de niveau 2. Il n'est pas facile (voir `a-coder.md`).

## Maquette (360 et 1280 de large, vrai site construit, rien ne déborde)
Captures dans `design/apprendre/defendre/captures/` et dans `apprendre-defendre-captures` (dossier de notes). Aucun élément visuel nouveau. Les 33 exercices, posés puis réussis, sont dans `apprendre-defendre-captures/ex/` (dossier de notes).

| Capture | Ce qu'elle montre |
|---|---|
| 1-chemin | La section 6 dans le chemin |
| 2-lecon | Chapitre 22, leçon 1, exercice 1 : le coup noir vient d'être joué |
| 3-reussi | Le bon coup est joué |
| 4-il-y-a-mieux | Un coup correct mais moins bon, sans rouge |
| 5-faute | Le coup qui ne pare pas le mat |
| 6-pat et 7-pat-reussi | Chapitre 23, leçon 1, exercice 2 |
| 8-echecs-sans-fin | Chapitre 23, leçon 2, réussie |
| 9-intermediaire et 10-intermediaire-reussi | Chapitre 24, leçon 1, exercice 1 |
| 11-boss-22, 12-boss-23, 13-boss-24 | Les trois boss |

Les médailles : `design/badges/apprendre/planche-defendre-360.png`.

## QCM (conseil en premier)

1. **Le plan des trois chapitres**
   - A. Accepté tel quel. (Conseillé)
   - B. Remarques.
2. **Les Noirs jouent d'abord.** Dans 20 exercices sur 33, les Noirs jouent leur coup sous les yeux du joueur, puis c'est à lui. Cela existe déjà sur le site.
   - A. Oui : on voit la menace arriver. (Conseillé)
   - B. Non : montrer la position directement.
3. **Comment noter les coups**
   - A. Chapitres 22 et 24 comme en Stratégie : un coup correct mais moins bon donne « il y a mieux », sans rouge. Chapitre 23 : un seul coup sauve la partie, donc tout autre coup est une faute. (Conseillé)
   - B. Partout, tout autre coup est une faute.
4. **Le boss du chapitre 23.** Aujourd'hui, une nulle ne bat jamais un boss. Ici, le but est de sauver la partie.
   - A. Une nulle suffit pour battre ce boss, et lui seul. Petit changement à coder. (Conseillé)
   - B. Il faut gagner, comme ailleurs.
5. **La force des boss**
   - A. Chapitre 22 : niveau 4, un cavalier de moins chez les Noirs. Chapitre 23 : niveau 2, deux pions de moins chez toi. Chapitre 24 : niveau 4, deux pions de moins chez les Noirs. (Conseillé)
   - B. Niveau 3 partout, sauf le 23 au niveau 2.
6. **L'exercice qui finit par un pat.** Six exercices finissent ainsi : les Noirs prennent la dernière pièce, et l'explication s'affiche.
   - A. Comme dans la maquette (capture 7). (Conseillé)
   - B. Autre chose (dis quoi).
7. **Les badges**
   - A. « Bon réflexe » (22), « Sain et sauf » (23), « Pas si vite » (24) et « Dur à cuire » pour la section, avec les dessins de la planche. (Conseillé)
   - B. Seulement « Dur à cuire ».
   - C. D'autres noms ou d'autres dessins.
8. **La suite**
   - A. Comme pour les Finales : relecture du français, puis 10 langues, puis les trois chapitres publiés ensemble, après les Ouvertures. Test de placement inchangé. La ligne du chemin devient « À venir : penser avant de jouer. » (Conseillé)
   - B. Publier chapitre par chapitre.
