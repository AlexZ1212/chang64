# Section « Finales » d'Apprendre (chapitres 17 à 19) : plan, maquette, QCM (02/12/2026)

Branche `claude/apprendre-finales-f1d0ca`. Aucun code du site touché. J'attends les réponses avant de coder.
Les textes français et toutes les positions sont dans `relecture.md`.

## Le plan, du plus simple au plus dur

Section 4, « Finales » : « Quand il reste peu de pièces : mater avec une tour, mener un pion à dame, arrêter celui de l'autre. »
Cinq leçons par chapitre (trois exercices pour la première, deux pour les autres), puis un boss.

### Chapitre 17. Mater avec une tour
« Enfermer le roi adverse avec ta tour, approcher ton roi, puis faire mat. »
1. **Fermer la cage** : la ligne de ta tour enferme le roi adverse. (leçon de la maquette)
2. **La tour attaquée** : la sauver sans ouvrir la cage.
3. **Ton roi vient aider** : la tour reste, le roi s'approche.
4. **Le coup d'attente** : un coup de tour qui ne change rien, et l'adversaire doit bouger.
5. **L'échec au bon moment** : pousser le roi vers le bord, puis un mat en trois coups.

Boss : roi et tour contre roi et un pion.

### Chapitre 18. Le roi et ses pions
« Mener un pion à dame, arrêter celui de l'autre, et choisir le bon chemin pour ton roi. »
1. **Les trois cases à viser** : où poser ton roi pour que le pion passe.
2. **Le pion du bord** : fermer le coin quand tu attaques, y courir quand tu défends.
3. **Deux pions qui se gardent** : ils t'attendent pendant que ton roi travaille ailleurs.
4. **Le pion loin du roi** : il attire le roi adverse, qui laisse ses autres pions.
5. **Un chemin, deux buts** : le chemin en diagonale qui sert deux fois.

Boss : quatre pions contre trois.

### Chapitre 19. Une pièce contre un pion
« Arrêter un pion avec un fou, un cavalier ou une tour : trouver la bonne case, au bon moment. »
1. **Le fou garde la route** : garder de loin une case devant le pion.
2. **Le cavalier gagne un coup** : un échec pour se rapprocher du pion.
3. **La tour sépare le roi de son pion** : la tour sur une rangée entre les deux.
4. **Ton roi arrive à temps** : choisir le côté par où passer.
5. **Le fou et le bon coin** : avec un pion du bord, tout dépend de la couleur du coin.

Boss : roi et tour contre roi et deux pions.

## Pas de doublon
- **Chapitre 8** : mat avec la dame, mat à la tour en un coup, carré du pion, opposition, roi devant son pion. Le chapitre 17 apprend comment arriver au mat de tour ; le 18 part de là où le 8 s'arrête.
- **Chapitre 15, leçon 5** : on y échange pour arriver à une finale gagnée. Ici on la gagne.
- **Explorer** : ses cinq finales jouables ne sont pas refaites. Sous le boss, un lien y mène (QCM 6).
- **Chapitres 22 à 24 et 31 à 35** : rien n'est pris sur eux (pat qui sauve, coups forcés, tour derrière le pion, percée, dame contre pion, deux fous).

## Comment les positions sont prouvées
- Toutes sont de nous. Aucune solution n'est une prise.
- Pour les exercices avec roi et tour contre roi, roi et pion contre roi, roi et tour contre roi et pion, ou fou et pion du bord : calcul complet de toutes les positions, donc certain. Ce calcul a fait remplacer deux positions, dont une avec deux bons coups que Stockfish n'avait pas vus.
- Les autres : Stockfish, profondeur 20. Un seul coup garde le gain ou la nulle.
- Les trois boss : Stockfish, profondeur 24.
- Contrôle final : 392 points vérifiés, aucun échec (`verifie.js`).
- Chaque phrase des textes (« ta tour garde… », « le roi noir ne peut plus… ») est vérifiée par programme.

## Maquette (360 et 1280 de large, vrai site construit, rien ne déborde)
Captures dans `design/apprendre/finales/captures/` et dans `apprendre-finales-captures` (dossier de notes). Aucun élément visuel nouveau.

| Capture | Ce qu'elle montre |
|---|---|
| 1-chemin | La section 4 dans le chemin |
| 2-lecon | Chapitre 17, leçon 1, exercice 1 |
| 3-reussi | Le bon coup est joué |
| 4-il-y-a-mieux | Un coup plus lent : « Ce coup se joue, mais il y a mieux. », sans rouge |
| 5-faute | Le coup qui donne la tour |
| 6-pions | Chapitre 18, leçon 5, réussie |
| 7-piece | Chapitre 19, leçon 3 |
| 8-boss | Le boss du chapitre 17 et le lien « S'entraîner : Tour contre Roi » |
| 9-boss-nulle | Le boss du chapitre 18 après une nulle (QCM 5) |

## QCM (conseil en premier)

1. **Le plan des trois chapitres**
   - A. Accepté tel quel. (Conseillé)
   - B. Remarques.
2. **L'ordre.** La liste du 23/11 disait « Roi et pion », « Mater avec une tour », « Finales de tours ». Les finales de tours sont maintenant au chapitre 32.
   - A. 17 tour, 18 pions, 19 une pièce contre un pion. Le mat de tour est le plus simple, et le boss du 18 demande de bien connaître le roi. (Conseillé)
   - B. 17 pions, 18 tour, 19 une pièce contre un pion, plus près de la liste.
3. **Comment noter les coups**
   - A. Chapitre 17 : beaucoup de coups gagnent, donc un coup plus lent donne « il y a mieux », sans rouge. Seuls perdre la tour ou faire pat sont des fautes. Chapitres 18 et 19 : un seul coup marche, un autre coup est une faute, avec sa raison. (Conseillé)
   - B. Partout, un seul coup passe, et tout autre coup est une faute.
4. **Les boss**
   - A. Les trois finales du plan, toutes gagnantes, contre l'ordinateur au niveau 4, le plus fort. Il reste peu de pièces, et tu peux reprendre un coup. (Conseillé)
   - B. Les mêmes, au niveau 3.
5. **La nulle contre un boss de finale.** Aujourd'hui elle ne compte pas : celui qui fait nulle à chaque fois n'ouvre jamais la suite. C'est déjà le cas au chapitre 8.
   - A. Une nulle compte comme une défaite : à la troisième, la suite s'ouvre. Pour les boss 17 à 19 et celui du chapitre 8. (Conseillé)
   - B. Pour les boss 17 à 19 seulement.
   - C. Rien ne change.
6. **Le lien vers Explorer, sous le boss**
   - A. « S'entraîner : Tour contre Roi » au 17, « S'entraîner : Roi et pion » au 18, rien au 19 (Explorer n'a pas cette finale). Même lien que celui des thèmes ailleurs. (Conseillé)
   - B. Aucun lien.
7. **Les badges**
   - A. Un par chapitre : « La bonne distance » (17), « Pion d'avenir » (18), « Fin de course » (19), et « Finaliste » pour la section. Planche de médailles à valider avant de les poser. (Conseillé)
   - B. Seulement « Finaliste ».
   - C. D'autres noms.
8. **La suite**
   - A. Comme pour Stratégie : mêmes règles pour ouvrir un chapitre, test de placement inchangé, relecture du français chapitre par chapitre, puis 10 langues, puis les trois chapitres publiés ensemble. (Conseillé)
   - B. Publier chapitre par chapitre.
