# Section « Stratégie » d'Apprendre (chapitres 14 à 16) : plan, maquette, QCM (02/12/2026)

Branche `claude/apprendre-strategie-2e049a`. Aucun code du site touché. J'attends la réponse avant de coder.

## Le plan, du plus simple au plus dur

Section 3, « Stratégie » : « Quand rien n'est à prendre : bien placer, bien échanger, avoir un plan. »
Cinq leçons de deux exercices par chapitre (trois pour la première), puis un boss.

### Chapitre 14. Des pièces qui travaillent
« Réveiller la pièce qui ne fait rien, et donner à chacune sa meilleure place. »
1. **La pièce endormie** : trouve ta pièce qui ne fait rien, et sors-la.
2. **Le cavalier en deux bonds** : un cavalier mal placé rejoint sa bonne case en deux coups ; tu joues les deux.
3. **Une longue diagonale pour le fou** : pose ton fou là où il voit loin.
4. **La tour sur la colonne ouverte** : mets ta tour sur la colonne sans pion, avant l'adversaire. (leçon de la maquette)
5. **Deux tours sur la même colonne** : la deuxième tour aide la première.

Boss : voir QCM 5.

### Chapitre 15. Échanger au bon moment
« À points égaux, un échange peut t'aider ou te nuire. Choisis lequel proposer, et lequel éviter. »
1. **Tu as plus de pièces : propose l'échange** : avec une pièce de plus, échange les dames ; le danger disparaît.
2. **Tu as moins : garde tes pièces** : l'adversaire propose un échange qui l'arrange ; tu l'évites.
3. **Ta pièce endormie contre sa bonne pièce** : même valeur, mais la sienne travaille plus.
4. **Échanger la pièce qui attaque ton roi** : l'attaquant parti, ton roi respire.
5. **Vers la finale gagnée** : un échange qui mène à une finale de pions gagnée (elle annonce les chapitres 17 à 19).

### Chapitre 16. Avoir un plan
« Mettre ton roi à l'abri, gagner de la place, ouvrir une ligne, puis jouer plusieurs coups dans la même idée. »
1. **De quel côté roquer ?** : choisis le côté où ton roi sera caché.
2. **Gagner de la place** : un pion avance et chasse une pièce adverse.
3. **Ouvrir une ligne pour tes tours** : un pion avance pour ouvrir la colonne où tes tours attendent.
4. **Le roi resté au milieu** : l'adversaire n'a pas roqué ; ouvre le centre.
5. **Un plan en trois coups** : trois coups de suite pour la même idée ; tu les joues tous.

## Pas de doublon
- Chapitre 3 : les échanges s'y comptent en points. Ici les points sont égaux (15).
- Chapitre 6 : on chasse un défenseur. Ici on propose un échange (15).
- Chapitre 7 : centre, sortie des pièces, roque côté roi. Ici on choisit le côté du roque (16.1), et on ouvre le centre contre un roi resté là (16.4).
- Chapitre 8 : le roi et son pion. La leçon 15.5 s'en sert sans le réapprendre.
- Aucune notion réservée aux chapitres 24, 28 à 31, 36 et 37. La leçon 16.4 vise un roi qui n'a pas roqué (le roi roqué est au 28). Mauvais fou, avant-poste, tour en 7e et pions faibles ne sont ni nommés ni enseignés.

## Comment je fabrique les positions
En stratégie, beaucoup de coups se valent. Je construis donc des positions où l'idée de la leçon se détache nettement.

Essais faits avec Stockfish :
- positions nettes trouvées pour 14.2 à 14.4, 15.5, 16.1, 16.2 et 16.4 (le bon coup a au moins 0,4 pion d'avance, jusqu'à 3) ; pour 15.3 et 16.3, les positions trouvées sont à retoucher (Blancs un peu moins bien) ;
- à trouver encore : 14.1, 14.5, 15.1, 15.2, 15.4, 16.5. Pour 14.5, 15.1 et 15.2, mes premiers essais ne suffisent pas.

Si une leçon résiste, j'en propose une autre avant de l'écrire. Aucune solution n'est une prise.

## Maquette (360 x 740, vrai site construit, données en mémoire ; rien ne déborde en largeur)
Captures dans `apprendre-strategie-captures\` (dossier de notes partagé) et `design/apprendre/strategie/captures/`.

| Capture | Ce qu'elle montre |
|---|---|
| 1-chemin | La section 3 dans le chemin, chapitres 15 et 16 fermés |
| 2-lecon | Chapitre 14, leçon 4, exercice 1 : Td1 (Stockfish +2,14 ; le deuxième coup +1,03) |
| 3-lecon-idee | Le coup de l'idée est joué |
| 4-lecon-aussi-bon | Un autre bon coup, f4 (+0,69 contre +0,92) : accepté |
| 5-lecon-mieux | Un coup jouable mais moins bon (Cc4) : « il y a mieux », sans rouge |
| 6-boss | Le boss du chapitre 14 |

## QCM (recommandation en premier)

1. **Le plan des 3 chapitres**
   - A. Accepté tel quel. (Recommandé)
   - B. Remarques.
2. **Plusieurs bons coups : comment noter ?**
   - A. Trois réponses, jamais le mot « faux ». Le coup de l'idée : réussi. Un coup presque aussi bon : réussi aussi, avec « Bon coup aussi » et l'idée de la leçon. Un coup moins bon : « Ce coup se joue, mais il y a mieux », on réessaie, sans rouge ni son d'erreur. Seule une vraie faute (1,5 pion perdu) garde le message d'erreur avec sa raison. (Recommandé)
   - B. Seul le coup de l'idée fait passer. Un autre bon coup reçoit « Bon coup, mais cherche l'idée de la leçon ».
   - C. Des étoiles : 3 pour l'idée, 2 pour un bon coup, 1 pour un coup jouable.
3. **« Presque aussi bon », c'est combien ?**
   - A. À 0,3 pion du meilleur coup (Stockfish, profondeur 18). Je garde seulement les positions avec 4 bons coups au plus, pour que l'exercice ait un sens. (Recommandé)
   - B. À 0,5 pion : plus large, mais certains exercices acceptent presque tout.
4. **Après un coup « aussi bon »**
   - A. La page dit l'idée en une phrase, puis « Suivant ». (Recommandé)
   - B. La page reprend le coup et montre celui de l'idée sur l'échiquier.
5. **Les boss**
   - A. L'échelle continue : niveau 3 avec deux pions de moins (14), avec un pion de moins (15), à égalité (16). Le niveau 4 reste pour plus tard. (Recommandé)
   - B. Plus doux : niveau 2 à égalité (14), niveau 3 avec deux pions de moins (15), niveau 3 avec un pion de moins (16).
   - C. Une position de milieu de partie, au niveau 3, à égalité.
6. **Les badges**
   - A. Un par chapitre : « Tout le monde au travail » (14), « Donnant, donnant » (15), « Plan de route » (16), et « Stratège » pour la section. Planche à valider avant de les poser. (Recommandé)
   - B. Seulement « Stratège ».
7. **Ouvrir le chapitre suivant** (message reçu dans ma session le 2/12 : « un nouveau chapitre ne dois pas être accessible tant que le précédent n'est pas finalisé »)
   C'est déjà la règle : leçons finies et boss battu. Trois exceptions : trois défaites contre le boss ouvrent la suite, le test de placement fait sauter des chapitres, et ce qui était déjà ouvert le reste.
   - A. Garder la règle et ses exceptions ; un test prouve que 14 à 16 la suivent. (Recommandé)
   - B. Retirer les trois défaites : il faut battre le boss. Un débutant peut alors rester bloqué.
   - C. Retirer les trois défaites et le saut par le test de placement.
8. **Le thème proposé après le boss, dans Résoudre**
   - A. « Quiet move » (coup tranquille), le plus proche, pour les trois chapitres. (Recommandé)
   - B. Aucun thème.
9. **Test de placement et relecture**
   - A. Test inchangé ; relecture du français chapitre par chapitre, traduction ensuite, puis les 3 chapitres publiés ensemble. (Recommandé)
   - B. Publier chapitre par chapitre.
