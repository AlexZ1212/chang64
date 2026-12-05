# Section « Combinaisons », chapitres 36 à 38 : français à relire (05/12/2026)

Chaque position est vérifiée : Stockfish, profondeur 20, tous les coups. Aucune solution n'est une prise.
Le bon coup est écrit « de, vers » : f1f8 veut dire que la pièce va de f1 à f8. Une lettre de plus dit la pièce choisie au bout : e7e8n fait un cavalier, c7c8r une tour.
« Puis » : la suite, coup après coup. Le joueur joue ses coups, l'ordinateur joue les réponses. Un seul coup est accepté à chaque fois, sauf le dernier d'une suite finie par un mat (tout mat est bon) et les autres mats aussi rapides relevés par Stockfish (réponse au QCM 3).

## Section : Combinaisons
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

