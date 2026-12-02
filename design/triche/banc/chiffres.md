# Chiffres du banc (480 parties)

Écrit par `analyse_banc.js`. Honnête = l'ordinateur du site ; aidé = il joue le coup de Stockfish une fois sur N.

## 1. À quoi ressemble chaque joueur

| Joueur | Parties | Perte par coup | Coups du moteur | Score | Perte, de la meilleure à la pire partie |
|---|---|---|---|---|---|
| Honnête, ordinateur 400 | 76 | 75,4 | 28 % | 50 % | 28,0 à 153,1 |
| Honnête, ordinateur 700 | 72 | 74,5 | 27 % | 50 % | 15,1 à 162,6 |
| Honnête, ordinateur 1000 | 76 | 62,1 | 28 % | 50 % | 26,7 à 138,7 |
| Honnête, ordinateur 1300 | 80 | 67,7 | 31 % | 50 % | 21,0 à 140,5 |
| Honnête, ordinateur 1300 (face a un joueur aide) | 222 | 54,8 | 31 % | 19 % | 17,6 à 152,6 |
| Honnête, ordinateur 1600 | 80 | 50,9 | 37 % | 50 % | 17,9 à 113,5 |
| Honnête, ordinateur 1900 | 80 | 43,4 | 35 % | 50 % | 20,6 à 103,5 |
| Aidé à 100 % (joueur de base 700) | 33 | 15,9 | 58 % | 100 % | 4,6 à 33,8 |
| Aidé à 20 % (joueur de base 700) | 38 | 56,5 | 35 % | 49 % | 23,1 à 148,0 |
| Aidé à 50 % (joueur de base 700) | 38 | 41,5 | 45 % | 76 % | 9,5 à 78,7 |
| Aidé à 100 % (joueur de base 1300) | 35 | 18,3 | 59 % | 100 % | 4,5 à 32,8 |
| Aidé à 20 % (joueur de base 1300) | 38 | 49,1 | 39 % | 70 % | 27,8 à 147,4 |
| Aidé à 50 % (joueur de base 1300) | 36 | 36,6 | 48 % | 93 % | 11,8 à 76,6 |

Perte par coup : centièmes de pion perdus en moyenne à chaque coup (0 = parfait). Coups du moteur : part des coups identiques au premier choix de Stockfish.

## 2. Qui est vu, selon le nombre de parties contrôlées

Seuil réglé pour accuser à tort 1 % des honnêtes les plus forts (ordinateur 1900). « Les deux » = perte sous le seuil ET coups du moteur au-dessus.

### Les deux signes ensemble

| Joueur | 1 partie | 3 parties | 5 parties | 10 parties | 20 parties |
|---|---|---|---|---|---|
| Honnête, ordinateur 400 | 0 % | 0 % | 0 % | 0 % | 0 % |
| Honnête, ordinateur 700 | 0 % | 0 % | 0 % | 0 % | 0 % |
| Honnête, ordinateur 1000 | 0 % | 0 % | 0 % | 0 % | 0 % |
| Honnête, ordinateur 1300 | 0 % | 0 % | 0 % | 0 % | 0 % |
| Honnête, ordinateur 1600 | 1,1 % | 0,2 % | 0,0 % | 0 % | 0 % |
| Honnête, ordinateur 1900 | 0 % | 0,1 % | 0,1 % | 0 % | 0,1 % |
| Aidé à 100 % (joueur de base 700) | 68 % | 84 % | 95 % | 100 % | 100 % |
| Aidé à 20 % (joueur de base 700) | 0 % | 0 % | 0 % | 0 % | 0 % |
| Aidé à 50 % (joueur de base 700) | 2,4 % | 2,0 % | 2,4 % | 3,3 % | 3,8 % |
| Aidé à 100 % (joueur de base 1300) | 45 % | 90 % | 100 % | 100 % | 100 % |
| Aidé à 20 % (joueur de base 1300) | 0 % | 0 % | 0 % | 0 % | 0 % |
| Aidé à 50 % (joueur de base 1300) | 3,0 % | 4,9 % | 12 % | 26 % | 48 % |

### Perte par coup seule

| Joueur | 1 partie | 3 parties | 5 parties | 10 parties | 20 parties |
|---|---|---|---|---|---|
| Honnête, ordinateur 400 | 0 % | 0 % | 0 % | 0 % | 0 % |
| Honnête, ordinateur 700 | 1,6 % | 0 % | 0 % | 0 % | 0 % |
| Honnête, ordinateur 1000 | 0 % | 0 % | 0 % | 0 % | 0 % |
| Honnête, ordinateur 1300 | 0 % | 0 % | 0 % | 0 % | 0 % |
| Honnête, ordinateur 1600 | 2,1 % | 0,3 % | 0,1 % | 0 % | 0 % |
| Honnête, ordinateur 1900 | 0 % | 1,3 % | 1,3 % | 1,1 % | 0,8 % |
| Aidé à 100 % (joueur de base 700) | 88 % | 99 % | 100 % | 100 % | 100 % |
| Aidé à 20 % (joueur de base 700) | 0 % | 0,1 % | 0,1 % | 0 % | 0 % |
| Aidé à 50 % (joueur de base 700) | 10 % | 2,9 % | 3,0 % | 3,4 % | 3,8 % |
| Aidé à 100 % (joueur de base 1300) | 66 % | 96 % | 100 % | 100 % | 100 % |
| Aidé à 20 % (joueur de base 1300) | 0 % | 0 % | 0 % | 0 % | 0 % |
| Aidé à 50 % (joueur de base 1300) | 8,8 % | 6,4 % | 13 % | 27 % | 48 % |

### Coups du moteur seuls

| Joueur | 1 partie | 3 parties | 5 parties | 10 parties | 20 parties |
|---|---|---|---|---|---|
| Honnête, ordinateur 400 | 0 % | 0,1 % | 0,0 % | 0 % | 0 % |
| Honnête, ordinateur 700 | 0 % | 0 % | 0 % | 0 % | 0 % |
| Honnête, ordinateur 1000 | 0 % | 0 % | 0 % | 0 % | 0 % |
| Honnête, ordinateur 1300 | 0 % | 0 % | 0 % | 0 % | 0 % |
| Honnête, ordinateur 1600 | 1,1 % | 2,3 % | 2,8 % | 3,9 % | 5,3 % |
| Honnête, ordinateur 1900 | 0 % | 1,3 % | 1,1 % | 0,7 % | 1,1 % |
| Aidé à 100 % (joueur de base 700) | 71 % | 85 % | 95 % | 100 % | 100 % |
| Aidé à 20 % (joueur de base 700) | 2,5 % | 1,1 % | 0,6 % | 0,2 % | 0,1 % |
| Aidé à 50 % (joueur de base 700) | 13 % | 27 % | 44 % | 77 % | 98 % |
| Aidé à 100 % (joueur de base 1300) | 60 % | 92 % | 100 % | 100 % | 100 % |
| Aidé à 20 % (joueur de base 1300) | 5,0 % | 4,1 % | 5,1 % | 11 % | 23 % |
| Aidé à 50 % (joueur de base 1300) | 8,8 % | 50 % | 78 % | 98 % | 100 % |

Seuils : 1 p. : perte < 20,6, coups du moteur > 58 % ; 3 p. : perte < 26,4, coups du moteur > 49 % ; 5 p. : perte < 30,3, coups du moteur > 46 % ; 10 p. : perte < 33,9, coups du moteur > 43 % ; 20 p. : perte < 36,4, coups du moteur > 40 %.
