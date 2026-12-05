# Section « Combinaisons », chapitres 36 à 38 : français à relire (05/12/2026)

Chaque position est vérifiée : Stockfish, profondeur 20, tous les coups. Aucune solution n'est une prise.
Le bon coup est écrit « de, vers » : f1f8 veut dire que la pièce va de f1 à f8. Une lettre de plus dit la pièce choisie au bout : e7e8n fait un cavalier, c7c8r une tour.
« Puis » : la suite, coup après coup. Le joueur joue ses coups, l'ordinateur joue les réponses. Un seul coup est accepté à chaque fois, sauf le dernier d'une suite finie par un mat (tout mat est bon) et les autres mats aussi rapides relevés par Stockfish (réponse au QCM 3).

## Section : Combinaisons
Donner une pièce pour attirer ou couper, choisir la bonne promotion, et calculer jusqu'au mat.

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

# Chapitre 37 : Promouvoir et tourner
Faire un cavalier au lieu d'une dame, mater avec la dame neuve, et le moulin.

## Leçon 1 : Le cavalier qui fait dame
Ton pion arrive au bout. Une dame ne sert à rien ici : un cavalier, lui, donne échec et attaque la dame en même temps.

**1.1** `8/pp2P1kp/3q4/8/8/P7/1P5P/7K` bon coup : e7e8n, puis g7f7, e8d6 (Stockfish 20 : 5,25 ; premier coup refusé : e7e8q, 0,00)
- Consigne : Ton pion e7 peut aller en e8. Choisis la pièce qui donne échec et attaque la dame.
- Réussi : Ton cavalier donne échec en e8 et attaque la dame d6 : tu la prends.
- Raté avec e7e8q : Ta dame ne donne pas échec, et la dame noire commence ses échecs. Prends un cavalier.

**1.2** `8/2P1q1pp/1k6/p7/P6P/6P1/7K/8` bon coup : c7c8n, puis b6c7, c8e7 (Stockfish 20 : 5,33 ; premier coup refusé : c7c8q, 0,00)
- Consigne : Même idée : la dame noire e7 et le roi b6 sont à un saut de cavalier de c8.
- Réussi : Ton cavalier donne échec en c8 et attaque la dame e7 : tu la prends.
- Raté avec c7c8q : Ta dame ne donne pas échec, et la dame noire commence ses échecs. Prends un cavalier.

## Leçon 2 : La dame neuve fait mat
Ton pion fait dame avec échec. Ne t'arrête pas là : avec ta nouvelle dame et tes autres pièces, continue les échecs jusqu'au mat.

**2.1** `7k/2P4p/1b6/p3r3/P6P/7R/6P1/5R1K` bon coup : c7c8q, puis b6d8, c8d8, e5e8, f1f8, e8f8, d8f8 (Stockfish 20 : mat en 4 coups ; premier coup refusé : c7c8r, mat en 6 coups)
- Consigne : Fais dame avec échec, puis cherche le mat sur la dernière rangée. Une tour se donne en chemin.
- Réussi : Ta dame prend le fou d8. La tour noire se met devant, ta tour se donne en f8, et quand la tour noire la prend, ta dame fait mat en f8.
- Dans la suite, à la place de f1f8, d8f6 fait aussi bien (accepté aussi, réponse au QCM 3)

**2.2** `8/5Pk1/r6p/p2p4/3N2n1/R3P3/4P1B1/5R1K` bon coup : f7f8q, puis g7h7, f8e7, h7g6, e7f7, g6g5, d4f3 (Stockfish 20 : mat en 4 coups ; premier coup refusé : d4e6, mat en 7 coups)
- Consigne : Fais dame avec échec, puis pousse le roi noir avec ta dame. Ton cavalier donne le dernier coup.
- Réussi : Ta dame chasse le roi de h7 à g5, et ton cavalier fait mat en f3.

## Leçon 3 : Le moulin
Ta tour donne échec en se mettant devant ton fou, sur la diagonale du roi. Dès qu'elle repart, c'est ton fou qui donne échec : ta tour peut aller où elle veut. C'est l'idée du moulin.

**3.1** `5rk1/qpR4p/8/8/8/1P6/PB4PP/7K` bon coup : c7g7, puis g8h8, g7g5, a7d4, b2d4, f8f6, d4f6 (Stockfish 20 : mat en 4 coups ; premier coup refusé : c7c1, -6,26)
- Consigne : Mets ta tour devant ton fou, avec échec. Puis fais-la repartir : ton fou donnera échec.
- Réussi : Le roi va en h8. Ta tour repart, ton fou donne échec. La dame noire se met devant, ton fou la prend, la tour noire se met devant à son tour, et ton fou fait mat en f6.
- Dans la suite, à la place de g7g5, g7g6, g7g4, g7g3 font aussi bien (accepté aussi, réponse au QCM 3)

**3.2** `q4rk1/1pR4p/8/8/3B4/8/PP4PP/6K1` bon coup : c7g7, puis g8h8, g7g4, f8f6, d4f6 (Stockfish 20 : mat en 3 coups ; premier coup refusé : h2h3, -5,37)
- Consigne : Même idée, avec ton fou en d4.
- Réussi : Le roi va en h8. Ta tour repart, ton fou donne échec, la tour noire se met devant, et ton fou fait mat en f6.
- Dans la suite, à la place de g7g4, g7g6, g7g5, g7g3 font aussi bien (accepté aussi, réponse au QCM 3)

## Leçon 4 : Le moulin qui mange
Même moulin, mais cette fois ta tour prend une pièce chaque fois qu'elle repart. À chaque départ, ton fou donne échec : les Noirs doivent s'occuper de leur roi, et ta tour mange ce qu'elle veut.

**4.1** `5rk1/pp1n1p2/8/8/8/1P4R1/PB5P/7K` bon coup : g3g7, puis g8h8, g7f7 (Stockfish 20 : 7,73 ; premier coup refusé : b2g7, 1,26)
- Consigne : Mets ta tour en g7 avec échec, puis prends le pion f7 : ton fou donnera échec.
- Réussi : Le roi va en h8. Ta tour prend f7, et ton fou donne échec. Ta tour attaque aussi la tour f8, et les Noirs doivent d'abord parer l'échec.

**4.2** `5rk1/3b1p2/8/p7/8/1P4R1/PB5P/7K` bon coup : g3g7, puis g8h8, g7f7, h8g8, f7g7, g8h8, g7d7 (Stockfish 20 : 17,99 ; premier coup refusé : g3g5, 1,15)
- Consigne : Le moulin tourne deux fois : ta tour prend f7, revient en g7, puis va chercher le fou.
- Réussi : Ta tour prend f7, revient en g7 avec échec, puis prend le fou d7, toujours avec l'échec de ton fou b2.
- Dans la suite, à la place de g7d7, g7e7, g7f7 font aussi bien d'après Stockfish, sans être des mats (accepté aussi, décision d'Alexandre du 05/12)

## Leçon 5 : Un échec, puis la dame
Ton pion est presque au bout, mais une pièce noire le surveille. Un échec d'abord : il gagne le temps qu'il faut, ou il fait partir la pièce qui gêne.

**5.1** `3r4/7p/P2k2p1/5p2/8/8/5PPP/R5K1` bon coup : a1d1, puis d6c7, d1d8 (Stockfish 20 : 7,51 ; premier coup refusé : g1f1, 5,40)
- Consigne : La tour d8 peut revenir arrêter ton pion a6. Donne échec avec ta tour, pour l'échanger.
- Réussi : Le roi s'écarte, et tu prends la tour d8. Si le roi reprend en d8, il est trop loin pour arrêter ton pion a6.
- Raté avec a6a7 : La tour d8 revient en a8, et ton pion est arrêté. Échange d'abord les tours.

**5.2** `5k2/2R5/4P1Pp/2p2K2/r3PP2/8/8/8` bon coup : e6e7, puis f8e8, g6g7, e8f7, e7e8q, f7e8, g7g8q (Stockfish 20 : mat en 4 coups ; premier coup refusé : g6g7, mat en 6 coups)
- Consigne : Un échec de ton pion e6 d'abord. Ensuite, tes deux pions vont à dame.
- Réussi : Ton pion donne échec en e7, l'autre avance en g7. Une dame neuve se donne en e8, le roi la prend, et l'autre fait mat en g8.
- Dans la suite, à la place de e7e8q, e7e8r, e7e8n, g7g8q, g7g8r font aussi bien (accepté aussi, réponse au QCM 3)

## Le boss : le moulin
`rn1qkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR` niveau 4, tu as les Blancs

L'ordinateur joue au niveau 4, mais il lui manque un fou. Quand un pion arrive au bout, choisis bien ta nouvelle pièce. Pas de pendule, et tu peux reprendre un coup.

Gagné : Boss battu. Tu sais promouvoir et faire tourner tes pièces.

# Chapitre 38 : Calculer jusqu'au bout
Trois, quatre, cinq coups de suite, tous forcés, jusqu'au mat : tu les vois avant de jouer le premier.

## Leçon 1 : Trois échecs, un mat
Chaque coup est un échec, et le roi noir n'a qu'une ou deux réponses. Avant de jouer, suis la ligne dans ta tête jusqu'au mat.

**1.1** `5Q2/8/np1p2k1/p1p1P3/2P2P2/PK2N3/1P6/8` bon coup : f8g8, puis g6h6, e3f5, h6h5, g8g5 (Stockfish 20 : mat en 3 coups ; premier coup refusé : f8f6, mat en 4 coups)
- Consigne : Mat en trois coups, tous avec échec. Ta dame commence.
- Réussi : Ta dame chasse le roi en h6, ton cavalier le pousse en h5, et ta dame fait mat en g5.
- Dans la suite, à la place de e3f5, e3g4 fait aussi bien (accepté aussi, réponse au QCM 3)

**1.2** `6k1/pp6/2p2p2/3b1Q2/P6p/1P6/6PP/4R2K` bon coup : f5g6, puis g8h8, e1e8, d5g8, g6g8 (Stockfish 20 : mat en 3 coups ; premier coup refusé : e1e7, mat en 4 coups)
- Consigne : Mat en trois coups. Ta dame et ta tour travaillent ensemble.
- Réussi : Ta dame pousse le roi en h8, ta tour donne échec en e8, le fou se met devant, et tu fais mat en g8.

## Leçon 2 : La dame et le fou
Ta dame et ton fou chassent le roi ensemble. Quatre coups, tous avec échec.

**2.1** `8/p5kp/2P5/5pPQ/3P3P/2N5/PP5q/R3KBN1` bon coup : h5h6, puis g7f7, f1c4, f7e8, h6e6, e8f8, e6f7 (Stockfish 20 : mat en 4 coups ; premier coup refusé : c3e4, mat en 7 coups)
- Consigne : Mat en quatre coups. Ta dame commence, ton fou suit.
- Réussi : Dame en h6, fou en c4, dame en e6, et ta dame fait mat en f7.

**2.2** `3r2kr/pp6/8/2p5/3B4/P1N3Pp/1P1Qb2P/1B1R2K1` bon coup : d2g5, puis g8f7, g5g6, f7e7, d4f6, e7f8, d1d8 (Stockfish 20 : mat en 4 coups ; premier coup refusé : d2e2, mat en 6 coups)
- Consigne : Mat en quatre coups. Ta dame donne deux échecs, puis ton fou. Ta tour finit.
- Réussi : Dame en g5 puis en g6, ton fou donne échec en f6, et ta tour prend la tour d8 : mat.

## Leçon 3 : Le roi chassé
Le roi noir croit s'échapper vers le bord. Chaque échec lui prend une case, jusqu'à ce qu'il n'en reste plus.

**3.1** `4k1r1/1p5R/pn4p1/8/2b1PQBq/1P6/P4P1P/6K1` bon coup : f4e5, puis e8f8, e5b8, b6c8, b8c8, h4d8, c8d8 (Stockfish 20 : mat en 4 coups ; premier coup refusé : f4b8, mat en 7 coups)
- Consigne : Mat en quatre coups avec ta dame. Ta tour h7 garde la septième rangée.
- Réussi : Ta dame donne échec en e5 puis en b8, prend le cavalier c8, puis la dame d8 : mat.

**3.2** `6R1/p2k4/8/1p3p1p/1N1P4/rB6/P4P1P/2R2K2` bon coup : g8g7, puis d7d8, b4c6, d8e8, c1e1, e8f8, g7g8 (Stockfish 20 : mat en 4 coups ; premier coup refusé : b3d5, mat en 5 coups)
- Consigne : Mat en quatre coups. Tes deux tours et ton cavalier donnent chacun un échec.
- Réussi : Tour en g7, cavalier en c6, l'autre tour en e1, et la tour g7 fait mat en g8.
- Dans la suite, à la place de b4c6, b3e6, c1c7 font aussi bien (accepté aussi, réponse au QCM 3)

## Leçon 4 : Prendre en chemin
Au milieu de la ligne, un coup prend une pièce, avec échec. Une prise ne veut pas dire que c'est fini : compte bien jusqu'au mat.

**4.1** `3r1k2/qpnr4/8/3p2R1/Pp3p2/1P3P2/2P5/1K5Q` bon coup : h1h6, puis d7g7, h6g7, f8e8, g5e5, c7e6, e5e6 (Stockfish 20 : mat en 4 coups ; premier coup refusé : h1h8, 7,80)
- Consigne : Mat en quatre coups. Ta dame commence par un échec en h6.
- Réussi : La tour noire se met devant en g7, ta dame la prend avec échec. Ta tour donne échec en e5, le cavalier se met devant, et ta tour le prend : mat.

**4.2** `r3kr2/p1n5/1p2p3/6B1/q6P/P2Q3N/1PP2P2/2KRR3` bon coup : d3g6, puis f8f7, g6g8, f7f8, e1e6, c7e6, g8e6 (Stockfish 20 : mat en 4 coups ; premier coup refusé : d3h7, mat en 5 coups)
- Consigne : Mat en quatre coups. Ta dame donne deux échecs, puis ta tour se donne en e6.
- Réussi : La tour noire se met deux fois devant ta dame. Ta tour prend e6, le cavalier la reprend, et ta dame fait mat en e6.

## Leçon 5 : Jusqu'au mat
Les plus longues : quatre et cinq coups. Si un coup ne fait pas échec, l'adversaire a le temps de se défendre. Cherche toujours l'échec d'abord.

**5.1** `5R2/8/4N2k/pr4p1/3p4/P1nPb2P/6P1/5R1K` bon coup : f1f6, puis h6h7, f8f7, h7h8, f6h6, h8g8, f7f8 (Stockfish 20 : mat en 4 coups ; premier coup refusé : f8h8, mat en 7 coups)
- Consigne : Mat en quatre coups avec tes deux tours. Ton cavalier e6 garde des cases autour du roi.
- Réussi : Tes tours donnent échec l'une après l'autre, en f6, f7 et h6, puis la tour f7 fait mat en f8.

**5.2** `1k2b3/8/1p2r3/2p2p1p/P2Q1P2/1P1K3p/7P/6R1` bon coup : d4d8, puis b8a7, g1g7, e6e7, g7e7, e8d7, e7d7, a7a6, d8a8 (Stockfish 20 : mat en 5 coups ; premier coup refusé : d4d5, 10,73)
- Consigne : Mat en cinq coups. Ta dame commence, ta tour la rejoint sur la septième rangée.
- Réussi : Dame en d8, tour en g7, puis ta tour prend tout ce qui se met devant, et ta dame fait mat en a8.
- Dans la suite, à la place de g7e7, d8e7 fait aussi bien (accepté aussi, réponse au QCM 3)
- Dans la suite, à la place de e7d7, d8d7 fait aussi bien (accepté aussi, réponse au QCM 3)

## Le boss : jusqu'au bout
`rnbqkbnr/ppppppp1/8/8/8/8/PPPPPPPP/RNBQKBNR` niveau 3, tu as les Blancs

L'ordinateur joue au niveau 3, avec un pion de moins. Avant chaque échec, regarde où le roi peut aller. Pas de pendule, et tu peux reprendre un coup.

Gagné : Boss battu. Tu calcules jusqu'au bout.

# Badges proposés
- **Cadeau empoisonné** : Finir les leçons du chapitre 36 : Attirer et couper (médaille argent : une tour et un cadeau)
- **Moulin à vent** : Finir les leçons du chapitre 37 : Promouvoir et tourner (médaille or : une tour et des pales)
- **Longue vue** : Finir les leçons du chapitre 38 : Calculer jusqu'au bout (médaille or : un fou et des jumelles)
- **Magicien** : Finir les leçons des trois chapitres de Combinaisons (médaille or : un cavalier et une baguette)
