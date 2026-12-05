# Section « Combinaisons », chapitres 36 à 38 : français à relire (05/12/2026)

Chaque position est vérifiée : Stockfish, profondeur 20, tous les coups. Aucune solution n'est une prise.
Le bon coup est écrit « de, vers » : f1f8 veut dire que la pièce va de f1 à f8. Une lettre de plus dit la pièce choisie au bout : e7e8n fait un cavalier, c7c8r une tour.
« Puis » : la suite, coup après coup. Le joueur joue ses coups, l'ordinateur joue les réponses. Un seul coup est accepté à chaque fois, sauf le dernier d'une suite finie par un mat (tout mat est bon) et les autres mats aussi rapides relevés par Stockfish (réponse au QCM 3).

## Section : Combinaisons
# Chapitre 36 : Attirer et couper
Une pièce donnée attire le roi ou la dame sur la mauvaise case, ou coupe la ligne qui garde une case.

## Leçon 1 : Attirer le roi
Ton cavalier pourrait attaquer le roi et la dame en même temps, mais le roi n'est pas sur la bonne case. Donne ta tour avec échec : le roi doit la prendre, et il arrive là où ton cavalier l'attend.

**1.1** `6k1/pp4pp/8/6N1/3q4/8/PP4PP/5R1K` bon coup : f1f8, puis g8f8, g5e6, f8e7, e6d4 (Stockfish 20 : 5,25 ; premier coup refusé : g5e6, -0,49)
- Consigne : Ton cavalier peut aller en e6, mais le roi noir n'est pas en f8. Donne ta tour pour l'y amener.
- Réussi : Le roi a dû prendre ta tour en f8. Ton cavalier donne échec en e6 et attaque la dame d4 : tu la prends.
- Raté avec g5e6 : Ton cavalier attaque la dame, mais sans échec : elle s'en va. Amène d'abord le roi en f8.

**1.2** `5k2/p4ppp/qp6/3N4/8/2P5/PP3PPP/4R1K1` bon coup : e1e8, puis f8e8, d5c7, e8e7, c7a6 (Stockfish 20 : 5,17 ; premier coup refusé : d5c7, 3,53)
- Consigne : En c7, ton cavalier attaquerait la case e8 et la dame a6. Donne ta tour pour amener le roi en e8.
- Réussi : Le roi a pris ta tour en e8. Ton cavalier donne échec en c7 et attaque la dame a6 : tu la prends.
- Raté avec d5c7 : Ton cavalier attaque la dame, mais sans échec : elle s'en va. Amène d'abord le roi en e8.

**1.3** `3q2k1/pp3pp1/8/2b3N1/4P3/6P1/PPP2P2/1K5R` bon coup : h1h8, puis g8h8, g5f7, h8h7, f7d8 (Stockfish 20 : 2,71 ; premier coup refusé : g5h3, -5,60)
- Consigne : Cette fois, la bonne case pour le roi est h8. Donne ta tour : ensuite, ton cavalier prend un pion avec échec.
- Réussi : Le roi a pris ta tour en h8. Ton cavalier prend f7 avec échec et attaque la dame d8 : tu la prends.
- Raté avec g5f7 : Le roi reprend ton cavalier. Amène d'abord le roi en h8.

## Leçon 2 : Attirer la dame
Même idée avec la dame. Ta tour donne échec sur la dernière rangée, la dame noire est la seule à pouvoir la prendre, et ton cavalier la gagne par une fourchette.

**2.1** `7k/pp2q1pp/8/6N1/2n5/8/PP3PPP/2BR2K1` bon coup : d1d8, puis e7d8, g5f7, h8g8, f7d8 (Stockfish 20 : 6,15 ; premier coup refusé : h2h3, -0,52)
- Consigne : En f7, ton cavalier attaquerait le roi h8 et la case d8. Donne ta tour en d8 : seule la dame peut la prendre.
- Réussi : La dame a pris ta tour en d8. Ton cavalier donne échec en f7 et attaque la dame : tu la prends.
- Raté avec g5f7 : La dame prend ton cavalier. Attire-la d'abord en d8.

**2.2** `7k/2q3pp/p7/1p4N1/1P6/P6P/3R2P1/5K2` bon coup : d2d8, puis c7d8, g5f7, h8g8, f7d8 (Stockfish 20 : 6,63 ; premier coup refusé : d2e2, -0,82)
- Consigne : Même idée, avec la dame noire en c7. Trouve la case où ta tour l'attire.
- Réussi : La dame a pris ta tour en d8. Ton cavalier donne échec en f7 et attaque la dame : tu la prends.
- Raté avec g5f7 : La dame prend ton cavalier. Attire-la d'abord en d8.

## Leçon 3 : Attirer le roi vers le mat
Ta tour se donne sur la colonne h. Le roi la prend, et le voilà dans le coin. Ta dame arrive sur la colonne h avec échec, et le mat suit en h7.

**3.1** `5rk1/pp3pp1/8/2q3N1/8/8/PPP4R/1K1Q4` bon coup : h2h8, puis g8h8, d1h1, h8g8, h1h7 (Stockfish 20 : mat en 3 coups ; premier coup refusé : d1h1, 9,06)
- Consigne : Ton cavalier garde h7. Donne ta tour en h8, puis amène ta dame sur la colonne h.
- Réussi : Le roi a pris ta tour. Ta dame donne échec en h1, le roi revient en g8, et ta dame fait mat en h7, gardée par le cavalier.
- Dans la suite, à la place de d1h1, d1h5 fait aussi bien (accepté aussi, réponse au QCM 3)

**3.2** `5rk1/pp3pp1/8/q7/8/3B3R/PPP1Q3/2K5` bon coup : h3h8, puis g8h8, e2h2, a5h5, h2h5, h8g8, h5h7 (Stockfish 20 : mat en 4 coups ; premier coup refusé : d3h7, mat en 10 coups)
- Consigne : Ici, c'est ton fou qui garde h7. Donne ta tour en h8, puis ta dame vient sur la colonne h.
- Réussi : La dame noire se met devant la tienne en h5. Tu la prends avec échec, et ta dame fait mat en h7, gardée par le fou.

## Leçon 4 : Couper la route du pion
Ton pion va à dame, mais une tour noire garde la case, de loin, sur la dernière rangée. Mets une pièce entre les deux. Si la tour la prend, ton pion la prend à son tour en faisant dame.

**4.1** `r7/4P2p/8/p7/1p6/1kp3P1/6KP/3R4` bon coup : d1d8 (Stockfish 20 : 2,03 ; premier coup refusé : g2f3, -7,02)
- Consigne : La tour a8 garde e8. Coupe sa route avec ta tour d1.
- Réussi : Ta tour coupe la route de la tour a8. Si elle la prend, ton pion e7 la prend et fait dame.
- Raté avec e7e8q : La tour a8 prend ta nouvelle dame. Coupe d'abord sa route.

**4.2** `7r/p1P4p/8/6pk/8/6P1/PK5P/3R4` bon coup : d1d8 (Stockfish 20 : 10,71 ; premier coup refusé : g3g4, 8,36)
- Consigne : La tour h8 garde c8. Coupe sa route.
- Réussi : Ta tour coupe la route de la tour h8. Si elle la prend, ton pion c7 la prend et fait dame.
- Raté avec c7c8q : La tour h8 prend ta nouvelle dame. Coupe d'abord sa route.

## Leçon 5 : Le fou qui coupe
Même idée avec ton fou. Il se pose sur la dernière rangée, juste à côté de la case de promotion : la tour ne passe plus.

**5.1** `1r6/5P2/8/pB4p1/2p5/P6P/1k4K1/8` bon coup : b5e8 (Stockfish 20 : 5,25 ; premier coup refusé : b5c4, -4,55)
- Consigne : La tour b8 garde f8. Pose ton fou sur sa route.
- Réussi : Ton fou coupe la route de la tour. Si elle le prend, ton pion f7 la prend et fait dame.
- Raté avec f7f8q : La tour b8 prend ta nouvelle dame. Coupe d'abord sa route.

**5.2** `6r1/2P5/8/p5B1/1p6/k6P/6PK/8` bon coup : g5d8 (Stockfish 20 : 6,93 ; premier coup refusé : g5f6, -6,50)
- Consigne : La tour g8 garde c8, et elle attaque ton fou. Pose ton fou sur sa route.
- Réussi : Ton fou coupe la route de la tour. Si elle le prend, ton pion c7 la prend et fait dame.
- Raté avec c7c8q : La tour g8 prend ta nouvelle dame. Coupe d'abord sa route.

## Le boss : un cadeau empoisonné
`rnbqkb1r/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR` niveau 4, tu as les Blancs

L'ordinateur joue au niveau 4, mais il lui manque un cavalier. Cherche les cases où une pièce donnée attire son roi ou sa dame. Pas de pendule, et tu peux reprendre un coup.

Gagné : Boss battu. Tu sais attirer et couper.

