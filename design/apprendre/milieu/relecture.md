# Section « Milieu de partie », chapitres 28 à 31 : français à relire (05/12/2026)

Chaque position est vérifiée : Stockfish, profondeur 20, tous les coups. Aucune solution n'est une prise.
Le bon coup est écrit « de, vers » : c2c3 veut dire que la pièce va de c2 à c3.
« Les Noirs jouent d'abord » : leur coup se fait sous les yeux du joueur, puis c'est à lui.
« Coup plus faible » : la phrase qui s'affiche, sans rouge, quand le coup se joue mais n'est pas le bon.

## Section 8 : Milieu de partie
Attaquer le roi, choisir tes meilleures pièces, viser les points faibles, et gêner les plans de l'adversaire.

# Chapitre 28 : Attaquer le roi
Le roi adverse a roqué : amène tes pièces près de lui, lance tes pions, et chasse ses défenseurs.

## Leçon 1 : Une pièce de plus vers le roi
Pour attaquer un roi qui a roqué, il faut plus de pièces près de lui que de défenseurs. Rien à prendre ? Amène une pièce de plus, qui vise les cases autour de son roi.

**1.1** `r1b2rk1/1p3p1p/p3p1p1/q2n4/2B5/2P1BP2/P1PQ2PP/2KRR3` bon coup : e3d4 (Stockfish 20 : 1,67 ; premier coup refusé : c4d5, 1,01)
- Consigne : Le pion noir g7 a avancé en g6, et les Noirs n'ont plus de fou sur les cases noires. Mets ton fou sur la grande diagonale qui mène à g7.
- Réussi : Ton fou vise g7. Si les Noirs ne font rien, ta dame vient en h6, puis fait mat en g7.
- Coup plus faible : Ce coup se joue, mais il y a mieux. Cherche la case de la grande diagonale, celle de a1 à h8, d'où ton fou vise g7.

**1.2** `r1bq1rk1/5pbp/p1np4/1p1N1P2/4p3/N1P2Q2/PP3PPP/R3KB1R` bon coup : f3h5 (Stockfish 20, coup par coup : -0,37 ; acceptés aussi : f3g4, -0,35, et f3f4, -0,44 ; premier coup refusé : f3e3, -0,68)
- Consigne : Le pion e4 attaque ta dame. Retire-la, mais vers le roi noir.
- Réussi : Ta dame est tout près du roi noir, et elle attaque le pion h7.
- Avec f3g4, f3f4 : Bon coup aussi. L'idée de la leçon : la dame en h5, près du roi.
- Coup plus faible : Ce coup se joue, mais il y a mieux. Cherche la case la plus proche du roi noir où ta dame ne peut pas être prise.

**1.3** `r3r1k1/p4p1p/1p2q3/2p5/3PnB1P/4PQ2/P5P1/3R1RK1` bon coup : f4e5 (Stockfish 20 : 1,96 ; premier coup refusé : d4d5, 0,94)
- Consigne : Le roi noir n'a plus de pion en g7. Amène ton fou sur la grande diagonale, sur une case que ton pion défend.
- Réussi : Ton fou vise g7 et f6, tout près du roi, et ton pion d4 le défend.
- Coup plus faible : Ce coup se joue, mais il y a mieux. Cherche la case de la grande diagonale que ton pion d4 défend.

## Leçon 2 : La tour passe par devant
Une tour derrière ses pions ne voit pas le roi adverse. Fais-la monter sur une rangée libre : de là, elle peut glisser vers son roi.

**2.1** `2r2rk1/p4p2/bpn4p/3N3n/7q/P7/1PB2PP1/2RQR1K1` bon coup : e1e4 (Stockfish 20 : 5,72 ; premier coup refusé : c2f5, 0,93)
- Consigne : Ta tour e1 est loin du roi noir. Fais-la monter sur la 4e rangée, en attaquant la dame noire.
- Réussi : Ta tour attaque la dame. Ensuite, elle peut glisser en g4 et donner échec au roi noir.
- Coup plus faible : Ce coup se joue, mais il y a mieux. Cherche la case de la colonne e d'où ta tour attaque la dame h4.

**2.2** `rb3rk1/pp1n1ppp/5n2/8/Q2R4/2N1PN1q/PP2BP2/R1B3K1` bon coup : d4h4 (Stockfish 20 : 3,57 ; premier coup refusé : c1d2, 2,97)
- Consigne : Ta tour d4 est sur une rangée libre. Fais-la glisser vers le roi noir, en attaquant la dame.
- Réussi : Ta tour chasse la dame noire, et elle vise h7, à côté du roi.
- Coup plus faible : Ce coup se joue, mais il y a mieux. Ta tour peut aller jusqu'au bord de l'échiquier sur sa rangée.

## Leçon 3 : Les pions à l'assaut
Quand les rois ont roqué de côtés opposés, tes pions peuvent avancer sans découvrir ton roi. Pousse celui qui attaque un pion devant son roi : une colonne va s'ouvrir.

**3.1** `r2q1rk1/1b2pp1p/p2p1npQ/1p2n3/4P1PP/1PN2P2/P1P1N3/2KR1B1R` bon coup : h4h5 (Stockfish 20 : 0,33 ; premier coup refusé : h6f4, -0,43)
- Consigne : Ton roi est en c1, le roi noir en g8. Pousse le pion qui attaque g6, avec ta tour derrière lui.
- Réussi : Ton pion attaque g6, et ta tour h1 est déjà derrière lui, prête à se servir de la colonne h.
- Avec h6e3 : Bon coup aussi. L'idée de la leçon : h5, pour ouvrir la colonne h.
- Coup plus faible : Ce coup se joue, mais il y a mieux. Cherche le pion qui peut attaquer le pion g6.

**3.2** `2rq1rk1/p2bppb1/3p1np1/1p2n3/3NP1pP/2N1BP2/PPPQB3/1K4RR` bon coup : h4h5 (Stockfish 20 : 1,37 ; premier coup refusé : c3d5, 0,50)
- Consigne : Les rois ont roqué de côtés opposés, et tes deux tours sont sur les colonnes g et h. Lance le pion qui attaque g6.
- Réussi : Ton pion attaque g6, et tes tours attendent derrière que les colonnes s'ouvrent.
- Coup plus faible : Ce coup se joue, mais il y a mieux. Cherche le pion qui peut attaquer le pion g6.

## Leçon 4 : Chasser le défenseur
Le cavalier f6 est souvent le meilleur défenseur du roi : il garde h7, et il bloque tes pièces. Avance un pion qui l'attaque : il doit partir, et son roi est moins bien gardé.

**4.1** `r1r3k1/1p2ppbp/4qnp1/3p4/p2PP1P1/4BP2/PP1Q3P/1K1R1B1R` bon coup : e4e5 (Stockfish 20 : 0,29 ; premier coup refusé : g4g5, -0,77)
- Consigne : Le cavalier f6 garde le roi noir. Avance un pion qui l'attaque.
- Réussi : Le cavalier est attaqué par un pion. S'il part, il ne garde plus h7. Ton pion e5 est défendu par d4.
- Coup plus faible : Ce coup se joue, mais il y a mieux. Cherche le pion qui attaque le cavalier f6, sur une case défendue par un autre pion.

**4.2** `r1b1qrk1/2Bn1pp1/p3pn1p/1p6/2pP2PP/4PN2/PPQ2P2/2KR1B1R` bon coup : g4g5 (Stockfish 20 : 0,81 ; premier coup refusé : c2e2, -0,15)
- Consigne : Les rois ont roqué de côtés opposés. Le cavalier f6 garde le roi noir : chasse-le avec un pion.
- Réussi : Ton pion attaque le cavalier f6 et le pion h6. Si h6 le prend, ta tour h1 trouve une colonne ouverte.
- Coup plus faible : Ce coup se joue, mais il y a mieux. Cherche le pion qui attaque le cavalier f6.

## Leçon 5 : La case près du roi
Quand un pion devant le roi a disparu ou avancé, il laisse des cases qu'aucun pion ne garde plus. Installe une pièce sur l'une d'elles, tout près du roi.

**5.1** `4rrk1/2q2p1p/1pb1p1n1/p5B1/3P4/P1P1R2Q/B4PP1/4R1K1` bon coup : h3h6 (Stockfish 20 : 6,30 ; premier coup refusé : h3h5, 5,04)
- Consigne : Le roi noir n'a plus de pion g. Mets ta dame tout près de lui, sur une case qu'aucun pion noir ne peut attaquer.
- Réussi : Ta dame est en h6, et aucun pion noir ne pourra la chasser. Ton fou g5 peut venir en f6.
- Coup plus faible : Ce coup se joue, mais il y a mieux. Cherche la case de la colonne h, tout près du roi, où ta dame est à l'abri.

**5.2** `6k1/3q2p1/1pn1Np1p/3p4/p2P2Q1/P6P/1Pr2PP1/4R1K1` bon coup : g4g6 (Stockfish 20 : 4,34 ; premier coup refusé : g4f5, 3,21)
- Consigne : Les pions f6 et h6 ont avancé : plus aucun pion noir ne garde g6. Mets ta dame sur cette case.
- Réussi : Ta dame est tout près du roi noir, et aucun pion ne pourra la chasser. Avec ton cavalier, elle vise g7.
- Avec e6g5 : Bon coup aussi. L'idée de la leçon : la dame en g6.
- Coup plus faible : Ce coup se joue, mais il y a mieux. Cherche la case devant le roi qu'aucun pion noir ne garde.

## Le boss : à l'assaut
`rnbqkb1r/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR` niveau 4, tu as les Blancs

L'ordinateur joue au niveau 4, mais il commence sans son cavalier g8 : son roi aura un défenseur de moins. Roque, amène tes pièces, et attaque.

Gagné : Boss battu. Tu as su attaquer un roi moins bien défendu.

# Chapitre 29 : Bonnes et mauvaises pièces
Une pièce est bonne quand elle a de la place et qu'aucun pion ne peut la chasser. Installe les tiennes, et enferme celles de l'adversaire.

## Leçon 1 : La case qu'aucun pion ne chasse
Un cavalier est très fort sur une case qu'aucun pion adverse ne peut attaquer, ni maintenant ni plus tard. Trouve cette case, et installe-le.

**1.1** `r1b1kb1r/5ppp/p1np1q2/1p2p3/4P3/N1N5/PPP2PPP/R2QKB1R` bon coup : c3d5 (Stockfish 20 : 0,61 ; premier coup refusé : h2h4, 0,07)
- Consigne : Les Noirs n'ont plus de pion c, et leur pion e est déjà en e5. Ton cavalier c3 a une case au centre qu'aucun pion noir ne pourra attaquer. Trouve-la.
- Réussi : Ton cavalier est en d5, et aucun pion noir ne pourra l'en chasser. En plus, il attaque la dame f6.
- Coup plus faible : Ce coup se joue, mais il y a mieux. Cherche la case juste devant le pion noir d6.

**1.2** `r4rk1/4np2/q1p1pb2/P2p3p/Q2P2p1/PN1PP3/5PPP/RN2K2R` bon coup : b3c5 (Stockfish 20 : 0,91 ; premier coup refusé : e1e2, 0,53)
- Consigne : Les Noirs n'ont plus de pion b, et leur pion d est en d5. Installe ton cavalier b3 sur la case que ton pion d4 défend.
- Réussi : En c5, ton cavalier est défendu par ton pion d4, et aucun pion noir ne peut le chasser. Il attaque la dame a6.
- Coup plus faible : Ce coup se joue, mais il y a mieux. Cherche la case où ton pion d4 défend ton cavalier.

**1.3** `5nk1/pp4pp/2p1p3/3p4/3P2N1/2P5/PP3PPP/6K1` bon coup : g4e5 (Stockfish 20 : 0,95 ; premier coup refusé : f2f3, 0,05)
- Consigne : Les Noirs n'ont plus de pion f. Installe ton cavalier sur la case que ton pion d4 défend, et qu'aucun pion noir ne peut attaquer.
- Réussi : En e5, ton cavalier est défendu par d4, et aucun pion noir ne pourra l'en chasser. Il attaque le pion c6.
- Coup plus faible : Ce coup se joue, mais il y a mieux. Cherche la case devant le pion noir e6 que ton pion d4 défend.

## Leçon 2 : Le fou gêné par ses pions
Un fou dont les pions sont sur des cases de sa couleur a peu de place : c'est un mauvais fou. Mets tes pions sur l'autre couleur, pour lui ouvrir des lignes.

**2.1** `r4nk1/ppp2p1p/3p2p1/3Pp3/2P1P3/2R5/PP2BPPP/6K1` bon coup : c4c5 (Stockfish 20 : 0,93 ; premier coup refusé : h2h4, 0,15)
- Consigne : Ton fou e2 va sur les cases blanches, comme tes pions c4, d5 et e4 : ils lui bouchent la route. Pousse un de ces pions sur une case noire.
- Réussi : Ton pion c5 attaque d6, et la case c4 est libre : ton fou peut sortir par là.
- Coup plus faible : Ce coup se joue, mais il y a mieux. Cherche le pion qui, en avançant, libère une case pour ton fou.

**2.2** `1r4kn/ppp2p1p/3p2p1/3Pp3/2P1P3/8/PPR1BPPP/6K1` bon coup : c4c5 (Stockfish 20 : 1,59 ; premier coup refusé : e2d3, 0,68)
- Consigne : Tes pions c4, d5 et e4 sont sur des cases blanches, comme ton fou e2. Avance un pion pour donner de la place à ton fou.
- Réussi : Ton pion c5 attaque d6. Ta tour c2 le soutient, et ton fou peut sortir par c4.
- Coup plus faible : Ce coup se joue, mais il y a mieux. Cherche le pion qui, en avançant, libère une case pour ton fou.

## Leçon 3 : Le fou sort de sa chaîne
Si ton fou est coincé derrière ses pions, fais-le passer devant eux, sur une diagonale libre.

**3.1** `6k1/pppb1ppp/4p3/3pPn2/3P4/2P5/PP3PPP/2B2NK1` bon coup : c1g5 (Stockfish 20 : 0,33 ; premier coup refusé : b2b3, 0,00)
- Consigne : Ton fou c1 va sur les cases noires, comme tes pions c3, d4 et e5. Fais-le passer devant ses pions, sur une case où il a de la place.
- Réussi : En g5, ton fou est devant ses pions, et il voit jusqu'en d8.
- Coup plus faible : Ce coup se joue, mais il y a mieux. Cherche la case de la diagonale c1-h6 la plus avancée, où ton fou ne peut pas être pris.

**3.2** `2r3k1/ppp2ppp/4p3/3pP2n/3P4/2P5/PP2RPPP/4B1K1` bon coup : e1d2 (Stockfish 20 : 0,52 ; premier coup refusé : g2g3, 0,18)
- Consigne : Ton fou e1 est derrière tes pions c3, d4 et e5, sur des cases noires comme lui. Mets-le sur la diagonale libre qui mène à h6.
- Réussi : En d2, ton fou voit la diagonale jusqu'en h6.
- Coup plus faible : Ce coup se joue, mais il y a mieux. Cherche la case d'où ton fou voit jusqu'en h6.

## Leçon 4 : Enfermer une pièce adverse
Une pièce qui n'a plus aucune case libre est en danger. Ferme sa dernière sortie, souvent avec un pion.

**4.1** `3r2k1/5p2/7p/8/2Np2p1/3P4/2P2PPb/4RK2` bon coup : g2g3 (Stockfish 20 : 3,76 ; premier coup refusé : e1e7, 0,70)
- Consigne : Le fou noir h2 est venu tout près de ton roi. Avance un pion pour lui fermer la sortie.
- Réussi : Le fou h2 ne peut plus sortir : ton roi garde g1, et ton pion f2 défend g3. Ton roi va venir le prendre.
- Coup plus faible : Ce coup se joue, mais il y a mieux. Cherche le pion qui ferme la diagonale du fou h2.

**4.2** `4B1k1/ppp2ppp/8/6r1/7b/8/PPP1RPPP/6K1` bon coup : g2g3 (Stockfish 20 : 3,45 ; premier coup refusé : c2c3, 0,66)
- Consigne : Le fou noir h4 est presque enfermé : sa seule case libre, g3, est gardée par tes pions. Attaque-le avec un pion.
- Réussi : Ton pion g3 attaque le fou, qui ne peut aller nulle part. S'il prend ton pion, tu le reprends.
- Coup plus faible : Ce coup se joue, mais il y a mieux. Cherche le pion qui peut attaquer le fou h4.

## Leçon 5 : Le roi devient une bonne pièce
Quand les dames ont quitté l'échiquier, ton roi ne craint plus grand-chose. Avance-le vers le centre : il devient une pièce de plus.

**5.1** `6k1/p3bppp/1p6/8/3B4/1P6/P4PPP/6K1` bon coup : g1f1 (Stockfish 20 : 0,65 ; premier coup refusé : f2f4, 0,14)
- Consigne : Il ne reste qu'un fou de chaque côté. Ton roi ne craint plus les échecs : rapproche-le du centre.
- Réussi : Ton roi part vers le centre. De là, il pourra aider tes pions et ton fou.
- Coup plus faible : Ce coup se joue, mais il y a mieux. Cherche le coup de roi qui le rapproche du centre.

**5.2** `n5k1/p4ppp/1p6/8/8/1PN5/P4PPP/6K1` bon coup : g1f1 (Stockfish 20 : 1,14 ; premier coup refusé : b3b4, 0,20)
- Consigne : Il ne reste qu'un cavalier de chaque côté. Avant de bouger ton cavalier, rapproche ton roi du centre.
- Réussi : Ton roi part vers le centre, où il sera plus utile que dans son coin.
- Coup plus faible : Ce coup se joue, mais il y a mieux. Cherche le coup de roi qui le rapproche du centre.

## Le boss : les bonnes pièces
`r1b1k2r/2q2pbp/1pp3p1/p1p1p3/P1N1PPn1/3PB3/1PPN2PP/R2Q1RK1` niveau 2, tu as les Blancs

Une partie déjà commencée, contre l'ordinateur au niveau 2. Mets tes pièces sur des cases où aucun pion ne les chasse, chasse les siennes, et gagne.

Gagné : Boss battu. Tes pièces valaient mieux que les siennes.

# Chapitre 30 : Les faiblesses
Un pion qu'aucun autre pion ne peut défendre est une cible. Vise-le, bloque-le, et crée des faiblesses chez l'adversaire.

## Leçon 1 : Le pion tout seul
Un pion sans voisin sur les colonnes d'à côté s'appelle un pion isolé. Aucun pion ne peut le défendre : attaque-le avec une pièce de plus.

**1.1** `6k1/pp2rppp/8/2Np2n1/8/4P3/PP3PPP/R5K1` bon coup : a1d1 (Stockfish 20 : 1,80 ; premier coup refusé : h2h4, 0,27)
- Consigne : Le pion d5 n'a aucun voisin sur les colonnes c et e : aucun pion ne pourra le défendre. Attaque-le avec ta tour.
- Réussi : Ta tour attaque d5. Pour le garder, les Noirs devront le défendre avec une pièce.
- Coup plus faible : Ce coup se joue, mais il y a mieux. Mets ta tour sur la colonne du pion isolé.

**1.2** `5nk1/pp3ppp/8/3p1r2/5N2/4P3/PP2RPPP/6K1` bon coup : e2d2 (Stockfish 20 : 1,89 ; premier coup refusé : g2g4, 1,27)
- Consigne : Ton cavalier attaque le pion isolé d5, et la tour f5 le défend. Ajoute une pièce contre lui.
- Réussi : Deux de tes pièces attaquent d5, une seule le défend.
- Coup plus faible : Ce coup se joue, mais il y a mieux. Cherche la pièce qui peut viser d5 en un coup.

**1.3** `6k1/pp3ppp/3r4/2np3B/8/4P3/PP1R1PPP/6K1` bon coup : h5f3 (Stockfish 20 : 1,80 ; premier coup refusé : g1f1, 0,22)
- Consigne : Ta tour attaque le pion isolé d5, et la tour d6 le défend. Amène ton fou contre lui.
- Réussi : Ta tour et ton fou attaquent d5, une seule pièce le défend.
- Coup plus faible : Ce coup se joue, mais il y a mieux. Cherche la case d'où ton fou vise d5.

## Leçon 2 : Bloquer le pion isolé
Juste devant un pion isolé, il y a une case qu'aucun pion adverse ne garde. Mets-y une pièce : le pion ne peut plus avancer.

**2.1** `6k1/pp3ppp/n7/3p4/6r1/4PN2/PP3PPP/1R4K1` bon coup : f3d4 (Stockfish 20 : 1,53 ; premier coup refusé : b2b3, 0,46)
- Consigne : Juste devant le pion isolé d5, la case d4 est à toi : aucun pion noir ne peut l'attaquer. Mets-y ton cavalier.
- Réussi : Ton cavalier bloque le pion d5, et ton pion e3 le défend.
- Coup plus faible : Ce coup se joue, mais il y a mieux. Cherche la case juste devant le pion d5.

**2.2** `6k1/pp1n1ppp/8/3p4/N6b/2B1P3/PP3PPP/6K1` bon coup : c3d4 (Stockfish 20 : 1,15 ; premier coup refusé : c3b4, 0,20)
- Consigne : Mets ton fou sur la case juste devant le pion isolé d5.
- Réussi : Ton fou bloque d5. Aucun pion noir ne pourra le chasser, et ton pion e3 le défend.
- Coup plus faible : Ce coup se joue, mais il y a mieux. Cherche la case juste devant le pion d5.

## Leçon 3 : Les pions doublés
Deux pions l'un derrière l'autre sur la même colonne se défendent mal. Vise celui de devant.

**3.1** `r5k1/p1p2ppp/2p1p3/1n4B1/3P4/4P3/PP3PPP/4R1K1` bon coup : e1c1 (Stockfish 20 : 2,07 ; premier coup refusé : g2g4, 0,88)
- Consigne : Les Noirs ont deux pions sur la colonne c, l'un derrière l'autre. Celui de derrière ne peut pas défendre celui de devant. Attaque c6 avec ta tour.
- Réussi : Ta tour attaque c6, et le pion c7 ne peut pas le défendre.
- Coup plus faible : Ce coup se joue, mais il y a mieux. Mets ta tour sur la colonne des pions doublés.

**3.2** `2n3k1/p1p2ppp/2p1p3/7r/3P2N1/4PR2/PP3PPP/6K1` bon coup : g4e5 (Stockfish 20 : 0,32 ; premier coup refusé : e3e4, -0,04)
- Consigne : Les pions c6 et c7 sont l'un derrière l'autre. Mets ton cavalier sur une case d'où il attaque c6, et où ton pion d4 le défend.
- Réussi : Ton cavalier attaque c6 et f7, et ton pion d4 le défend.
- Coup plus faible : Ce coup se joue, mais il y a mieux. Cherche la case que ton pion d4 défend, d'où le cavalier attaque c6.

## Leçon 4 : Le pion resté en arrière
Un pion que ses voisins ont laissé derrière ne peut plus être défendu par eux. Attaque-le avec tes pièces.

**4.1** `5nk1/pp3ppp/3p4/4p3/4P2N/8/PPP2PPP/6K1` bon coup : h4f5 (Stockfish 20 : 1,81 ; premier coup refusé : f2f3, 0,22)
- Consigne : Le pion e5 est parti devant, et le pion d6 est resté en arrière : plus aucun pion ne peut le défendre. Attaque-le avec ton cavalier.
- Réussi : Ton cavalier attaque d6, et aucun pion noir ne peut le défendre.
- Coup plus faible : Ce coup se joue, mais il y a mieux. Cherche la case d'où ton cavalier attaque d6.

**4.2** `6k1/pp3ppp/3p4/4p3/4P1n1/8/PPPN1PPP/6K1` bon coup : d2c4 (Stockfish 20 : 2,03 ; premier coup refusé : c2c3, 0,42)
- Consigne : Le pion d6 est resté derrière le pion e5. Attaque-le avec ton cavalier.
- Réussi : Ton cavalier attaque d6, et aucun pion noir ne peut le défendre.
- Coup plus faible : Ce coup se joue, mais il y a mieux. Cherche la case d'où ton cavalier attaque d6.

## Leçon 5 : Créer une faiblesse
Pas de faiblesse chez l'adversaire ? Avance un pion contre les siens pour en créer une.

**5.1** `5rk1/pp3ppp/2p4n/3p4/1P1P4/1B2P3/PR3PPP/6K1` bon coup : b4b5 (Stockfish 20 : 1,85 ; premier coup refusé : h2h3, 0,26)
- Consigne : Les pions noirs se tiennent bien. Pousse ton pion b4 contre le pion c6.
- Réussi : Ton pion attaque c6. Si c6 le prend, le pion d5 n'aura plus de voisin : il sera isolé.
- Coup plus faible : Ce coup se joue, mais il y a mieux. Cherche le pion qui peut attaquer le pion c6.

**5.2** `3r2k1/pp3ppp/2p5/3p4/BP1P4/1R2P3/P1n2PPP/6K1` bon coup : b4b5 (Stockfish 20 : 2,72 ; premier coup refusé : a2a3, 0,98)
- Consigne : Avance un pion contre le pion c6, pour casser la chaîne des pions noirs.
- Réussi : Ton pion attaque c6. Si c6 le prend, le pion d5 sera isolé.
- Coup plus faible : Ce coup se joue, mais il y a mieux. Cherche le pion qui peut attaquer le pion c6.

## Le boss : les points faibles
`4rr2/5pbk/p2p1q2/1p1P1p1p/5Q1P/P1P2P2/1P6/1K1R1BR1` niveau 3, tu as les Blancs

Une partie déjà commencée, contre l'ordinateur au niveau 3. Ses pions f7 et f5 sont doublés, et ses pions d6 et h5 n'ont pas de voisin : vise-les, et gagne.

Gagné : Boss battu. Tu as su viser ses points faibles.

# Chapitre 31 : Gêner ses plans
Avant de jouer, demande-toi ce que l'adversaire veut faire, et empêche-le. Parfois, c'est lui qui n'a plus aucun bon coup.

## Leçon 1 : Que veut-il jouer ?
Avant de jouer, imagine que c'est à l'adversaire. Quel coup ferait-il ? Si ce coup est dangereux, empêche-le d'abord.

**1.1** `r1b2k1r/p1p2p2/5n1p/1B1pq1p1/8/2N5/PPP3PP/R2Q1RK1` bon coup : d1f3 (Stockfish 20 : 4,02 ; premier coup refusé : d1e1, 0,32)
- Consigne : Si c'était aux Noirs, leur cavalier sauterait en g4, et leur dame ferait mat en h2. Empêche ce saut avec ta dame.
- Réussi : Ta dame garde g4 : le cavalier ne peut plus y aller. Elle attaque aussi le cavalier f6 et le pion d5.
- Coup plus faible : Ce coup se joue, mais il y a mieux. Cherche la case d'où ta dame garde g4 et attaque aussi le cavalier f6.

**1.2** `4r2k/p3Nnr1/Pp4pp/2pP4/2P2P1P/8/8/4RRK1` bon coup : e1e6 (Stockfish 20 : 2,75 ; premier coup refusé : e7c6, 1,95)
- Consigne : Si c'était aux Noirs, leur cavalier f7 viendrait en d6, juste devant ton pion d5. Mets ta tour sur une case d'où elle garde d6.
- Réussi : Ta tour garde d6 : si le cavalier y vient, tu le prends. Elle attaque aussi les pions b6 et g6.
- Coup plus faible : Ce coup se joue, mais il y a mieux. Cherche la case de la colonne e d'où ta tour garde d6.

**1.3** `6k1/pp2nppp/2p4r/8/5R2/2P2N2/PP3PPP/6K1` bon coup : f4d4 (Stockfish 20 : 2,34 ; premier coup refusé : a2a4, 0,09)
- Consigne : Si c'était aux Noirs, leur tour viendrait en d6, sur la colonne ouverte. Prends cette colonne avant elle.
- Réussi : Ta tour tient la colonne d : si la tour noire vient en d6, tu la prends.
- Coup plus faible : Ce coup se joue, mais il y a mieux. Cherche la case de la colonne d où ta tour arrive en un coup.

## Leçon 2 : Arrêter la poussée
Un pion adverse veut avancer pour chasser ta pièce ? Empêche-le : bloque-le avec un pion, ou garde la case où il veut aller.

**2.1** `r1bq1rk1/pp2b3/n1pp1n2/3P1ppp/2P1p3/1PN1P1N1/P4PPP/R1BQKB1R` bon coup : h2h4 (Stockfish 20 : 0,75 ; premier coup refusé : d5c6, 0,40)
- Consigne : Si c'était aux Noirs, leur pion h5 avancerait en h4 pour chasser ton cavalier g3. Bloque-le.
- Réussi : Ton pion h4 bloque le pion h5, et il attaque le pion g5.
- Coup plus faible : Ce coup se joue, mais il y a mieux. Cherche le pion qui peut se mettre juste devant le pion h5.

**2.2** `6k1/pp1r1ppp/2p5/3p2R1/b2P4/2P3NP/PP3PP1/6K1` bon coup : g3h5 (Stockfish 20 : 2,24 ; premier coup refusé : g5e5, 0,23)
- Consigne : Si c'était aux Noirs, leur pion f7 avancerait en f6 pour chasser ta tour g5. Garde la case f6 avec ton cavalier.
- Réussi : Ton cavalier garde f6 : si le pion f7 y vient, ton cavalier peut le prendre.
- Coup plus faible : Ce coup se joue, mais il y a mieux. Cherche la case d'où ton cavalier garde f6, sans pouvoir être pris par un pion.

## Leçon 3 : Garder la case d'entrée
Une tour adverse veut entrer chez toi par une colonne ouverte ? Garde la case où elle entrerait, avant qu'elle y arrive.

**3.1** `3r2k1/pp3ppp/4p3/8/6B1/4P3/PP3PPP/N5K1` bon coup : a1b3 (Stockfish 20 : 1,47 ; premier coup refusé : g1f1, -1,35)
- Consigne : Si c'était aux Noirs, leur tour descendrait en d2, sur ta deuxième rangée, pour attaquer tes pions. Garde la case d2 avec ton cavalier.
- Réussi : Ton cavalier garde d2 : si la tour y vient, tu la prends.
- Coup plus faible : Ce coup se joue, mais il y a mieux. Cherche la case d'où ton cavalier garde d2.

**3.2** `3r2k1/pp3ppp/4p3/8/7N/4P3/PPB2PPP/6K1` bon coup : h4f3 (Stockfish 20 : 1,84 ; premier coup refusé : c2b3, -0,24)
- Consigne : La tour noire veut entrer en d2 par la colonne ouverte. Garde cette case avec ton cavalier.
- Réussi : Ton cavalier garde d2 : si la tour y vient, tu la prends.
- Coup plus faible : Ce coup se joue, mais il y a mieux. Cherche la case d'où ton cavalier garde d2.

## Leçon 4 : Le zugzwang
Parfois, l'adversaire voudrait passer son tour : chacun de ses coups abîme sa position. Ça s'appelle le zugzwang. Joue un coup qui le laisse dans cet embarras.

**4.1** `kn2B3/8/2K5/6p1/6P1/8/8/8` bon coup : c6b6 (Stockfish 20 : 52,98 ; premier coup refusé : c6d6, 0,40)
- Consigne : Le roi noir est coincé en a8, à côté de son cavalier. Avance ton roi pour que ni le roi noir ni le cavalier n'aient une case sûre.
- Réussi : Zugzwang : les Noirs doivent jouer, et chaque coup de cavalier le perd.
- Coup plus faible : Ce coup se joue, mais il y a mieux. Cherche la case de ton roi qui garde a7, b7, a6 et c6.

**4.2** `8/8/8/6p1/6P1/2K5/8/kn2B3` bon coup : c3b3 (Stockfish 20 : 13,37 ; premier coup refusé : c3d3, 6,69)
- Consigne : Le roi noir est dans le coin a1. Mets ton roi sur la case qui lui enlève a2 et b2 : son cavalier devra bouger.
- Réussi : Zugzwang : les Noirs n'ont que des coups de cavalier, et chacun le perd.
- Coup plus faible : Ce coup se joue, mais il y a mieux. Cherche la case de ton roi qui garde a2, b2, a3 et c3.

## Leçon 5 : Le coup d'attente
Quand l'adversaire est bloqué, ne change rien : joue un petit coup qui ne gâche rien, et c'est lui qui doit céder.

**5.1** `kn6/4p3/1K2P3/8/8/6P1/8/8` bon coup : g3g4 (Stockfish 20 : 22,01 ; premier coup refusé : b6c7, 0,37)
- Consigne : Le cavalier b8 n'a aucune case sûre, et le roi noir ne peut pas bouger. Joue un coup qui ne change rien à cela.
- Réussi : Les Noirs doivent jouer, et chaque coup de cavalier le perd.
- Coup plus faible : Ce coup se joue, mais il y a mieux. Ton roi et ton pion e6 tiennent le cavalier. Cherche un coup avec ton autre pion.

**5.2** `6nk/3p4/3P2K1/8/8/1P6/8/8` bon coup : b3b4 (Stockfish 20 : 19,97 ; premier coup refusé : g6f7, 0,32)
- Consigne : Ton roi et ton pion d6 enferment le roi noir et son cavalier. Joue un coup qui laisse tout en place.
- Réussi : Les Noirs doivent jouer, et chaque coup de cavalier le perd.
- Coup plus faible : Ce coup se joue, mais il y a mieux. Ton roi et ton pion d6 tiennent le cavalier. Cherche un coup avec ton autre pion.

## Le boss : un coup d'avance
`r3kb1r/1p1qn1p1/2b1p2p/3pPp2/2P5/P4N1P/Q2BBPP1/2R2RK1` niveau 3, tu as les Blancs

Une partie déjà commencée, contre l'ordinateur au niveau 3. Avant chaque coup, demande-toi ce qu'il veut jouer. Empêche ses plans, et gagne.

Gagné : Boss battu. Tu avais toujours un coup d'avance.

# Badges proposés
- **À l'assaut** : Finir les leçons du chapitre 28 (médaille argent : un roi et une cible)
- **Bien outillé** : Finir les leçons du chapitre 29 (médaille argent : un fou et une clé à molette)
- **Point faible** : Finir les leçons du chapitre 30 (médaille argent : un pion et un pansement)
- **Pas par là** : Finir les leçons du chapitre 31 (médaille or : un cavalier et un sens interdit)
- **Bâtisseur** : Finir les leçons des quatre chapitres de la section (médaille or : un marteau)
