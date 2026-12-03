# Section « Défendre et sauver », chapitres 22 à 24 : français à relire (03/12/2026)

Chaque position est vérifiée : Stockfish, profondeur 20, tous les coups. Aucune solution n'est une prise.
Le bon coup est écrit « de, vers » : c2c3 veut dire que la pièce va de c2 à c3.
« Les Noirs jouent d'abord » : leur coup se fait sous les yeux du joueur, puis c'est à lui.
« Coup plus faible » : la phrase qui s'affiche, sans rouge, quand le coup se joue mais n'est pas le bon.

## Section 6 : Défendre et sauver
Parer une menace, sauver une partie perdue, et jouer un coup que l'adversaire n'attend pas.

# Chapitre 22 : Répondre à une menace
Voir ce que l'adversaire menace, le parer, et en profiter pour attaquer à ton tour.

## Leçon 1 : Parer un mat
L'adversaire menace mat au prochain coup. Regarde quelles pièces visent la même case, près de ton roi. Puis ferme la ligne de l'une d'elles, ou fais garder cette case.

**1.1** `6k1/1b3ppp/p7/1p6/3N2q1/4P3/PP3PPP/R4RK1` bon coup : f2f3 (Stockfish 20 : 1,16 ; premier coup refusé : e3e4, -0,06)
- Les Noirs jouent d'abord : c8b7
- Consigne : Le fou noir vient en b7. Avec la dame, il menace mat en g2. Ferme sa diagonale avec un pion, en attaquant la dame.
- Réussi : Ton pion ferme la diagonale du fou, et il attaque la dame noire.
- Coup plus faible : Ce coup se joue, mais il y a mieux. Cherche le pion qui ferme la diagonale et attaque la dame g4.
- Raté avec d4f3 : Le fou prend ton cavalier, et la menace de mat est toujours là.

**1.2** `6r1/2pbkpqp/4p3/3pN3/3P4/1P1QP3/2P2PPP/rN3RK1` bon coup : g2g3 (Stockfish 20 : 0,52 ; premier coup refusé : e5c6, -3,51)
- Les Noirs jouent d'abord : f6g7
- Consigne : La dame noire se met devant sa tour : elle menace mat en g2. Ferme la colonne g avec un pion bien défendu.
- Réussi : La colonne g est fermée, et les pions f2 et h2 défendent ton pion g3.
- Coup plus faible : Ce coup se joue, mais il y a mieux. Cherche la case où ton pion est défendu par deux autres pions.

**1.3** `r4r1k/p1P3bp/2R4p/3N4/8/1Q3pPq/1P3P1P/3R2K1` bon coup : d5e3 (Stockfish 20 : 4,02 ; premier coup refusé : d5f4, 0,00)
- Les Noirs jouent d'abord : g4h3
- Consigne : Le pion f3 et la dame noire menacent mat en g2. Fais garder g2 par ton cavalier, sur une case où rien ne peut le prendre.
- Réussi : Ton cavalier garde g2, et aucune pièce noire ne peut le prendre.
- Coup plus faible : Ce coup se joue, mais il y a mieux. Deux cases gardent g2. Choisis celle que la tour f8 ne vise pas.
- Raté avec d5f4 : La tour f8 peut prendre ton cavalier. Cherche l'autre case qui garde g2.

## Leçon 2 : Deux pièces attaquées
L'adversaire attaque deux de tes pièces à la fois, et tu ne peux pas les retirer toutes les deux. Joue un coup qui menace plus gros : il devra y répondre, et tu garderas tes deux pièces.

**2.1** `r2q1rk1/pp3pp1/2pb4/1B1N3p/P2PQ3/7P/1P3PP1/2B2RK1` bon coup : b5d3 (Stockfish 20 : 3,14 ; premier coup refusé : b5c4, -0,26)
- Les Noirs jouent d'abord : c7c6
- Consigne : Le pion c6 attaque ton fou et ton cavalier. Retire le fou sur la case d'où il menace mat avec ta dame.
- Réussi : Ta dame et ton fou menacent mat en h7. Si le pion prend ton cavalier, c'est mat.
- Coup plus faible : Ce coup se joue, mais il y a mieux. Cherche la case d'où ton fou vise h7, derrière ta dame.

**2.2** `5k2/p2q1pbp/6p1/2R5/3Pn3/2P1PNP1/3R1PBP/6K1` bon coup : f3e5 (Stockfish 20 : 3,32 ; premier coup refusé : c5a5, 2,37)
- Les Noirs jouent d'abord : d6e4
- Consigne : Le cavalier noir attaque tes deux tours. Avec ton cavalier, attaque la dame noire et découvre ton fou.
- Réussi : Ton cavalier attaque la dame, et ton fou attaque le cavalier e4. Les Noirs n'ont pas le temps de prendre une tour sans perdre plus.
- Coup plus faible : Ce coup se joue, mais il y a mieux. Ton cavalier cache ton fou g2. Cherche la case d'où il attaque la dame d7.

## Leçon 3 : Contre-attaquer
Une de tes pièces est attaquée ? Avant de la retirer, regarde si tu peux attaquer une pièce aussi forte, ou menacer mat. C'est parfois la meilleure défense.

**3.1** `8/4Nkp1/4bp2/p7/Pp1P3P/1P6/6P1/6K1` bon coup : d4d5, puis f7e7, d5e6 (Stockfish 20 : -0,14 ; premier coup refusé : e7c6, -1,72)
- Les Noirs jouent d'abord : g8f7
- Consigne : Le roi noir attaque ton cavalier. Laisse-le où il est : attaque le fou noir avec un pion.
- Réussi : Le roi a pris ton cavalier, ton pion a pris le fou : trois points partout.
- Coup plus faible : Ce coup se joue, mais il y a mieux. Cherche le pion qui attaque le fou e6.

**3.2** `6k1/5ppp/2p1p3/4P3/7R/1n2PPK1/3r2PP/B7` bon coup : h4b4 (Stockfish 20 : 3,54 ; premier coup refusé : h4c4, -0,17)
- Les Noirs jouent d'abord : c5b3
- Consigne : Le cavalier noir attaque ton fou a1. Laisse ton fou : avec ta tour, attaque ce cavalier et vise la dernière rangée.
- Réussi : Si le cavalier prend ton fou, ta tour donne échec en b8, et le mat suit.
- Coup plus faible : Ce coup se joue, mais il y a mieux. Cherche la colonne d'où ta tour attaque le cavalier et voit la dernière rangée.

## Leçon 4 : Quand ta pièce est clouée
Une de tes pièces est clouée, et l'adversaire l'attaque. Elle ne peut plus s'enfuir. Défends-la, ou mets une autre pièce entre elle et l'attaquant.

**4.1** `7R/3k4/5p2/6p1/4b2p/B1PNP1n1/8/1K6` bon coup : b1c2 (Stockfish 20 : 2,56 ; premier coup refusé : b1c1, -1,25)
- Les Noirs jouent d'abord : g2e4
- Consigne : Le fou noir attaque ton cavalier, cloué devant ton roi. Défends-le avec ton roi.
- Réussi : Ton roi défend le cavalier : si le fou le prend, tu reprends.
- Coup plus faible : Ce coup se joue, mais il y a mieux. Cherche la case d'où ton roi touche le cavalier.

**4.2** `r4rk1/pp1n1ppp/8/2b1p3/2P1P3/1q1p1PPN/1P3QBP/R1B2RK1` bon coup : c1e3 (Stockfish 20 : 1,96 ; premier coup refusé : a1a3, -4,16)
- Les Noirs jouent d'abord : f6d7
- Consigne : Le fou c5 attaque ta dame, clouée devant ton roi. Mets une pièce entre les deux.
- Réussi : Ton fou ferme la diagonale, et ta dame le défend.
- Coup plus faible : Ce coup se joue, mais il y a mieux. Cherche la pièce qui peut venir entre le fou c5 et ta dame.

## Leçon 5 : Un coup qui sauve tout
Deux pièces attaquées, et rien de plus gros à menacer ? Cherche un seul coup qui répond aux deux : une pièce qui se sauve et ferme une ligne, ou qui cloue l'attaquant.

**5.1** `1rr3k1/q4pp1/4pb1p/pp6/N7/P5P1/1PQ2PBP/R2R2K1` bon coup : a4c3 (Stockfish 20 : 2,53 ; premier coup refusé : c2e4, -1,46)
- Les Noirs jouent d'abord : d8c8
- Consigne : La tour c8 attaque ta dame, et le pion b5 attaque ton cavalier. Un seul coup sauve les deux.
- Réussi : Ton cavalier s'est sauvé, et il ferme la colonne devant ta dame. Le pion b2 le défend.
- Coup plus faible : Ce coup se joue, mais il y a mieux. Cherche la case où ton cavalier ferme la colonne c, défendu par un pion.

**5.2** `6k1/2B2rp1/8/3P2b1/1p6/3r3B/7P/5R1K` bon coup : h3e6 (Stockfish 20 : -0,43 ; premier coup refusé : h3f5, -4,31)
- Les Noirs jouent d'abord : f8f7
- Consigne : La tour f7 attaque ton fou c7, et la tour d3 attaque ton fou h3. Un seul coup sauve les deux.
- Réussi : Ton fou s'est sauvé, et il cloue la tour f7 devant son roi : elle ne peut plus prendre en c7.
- Coup plus faible : Ce coup se joue, mais il y a mieux. Cherche la case défendue d'où ton fou h3 cloue la tour f7.

## Le boss : il attaque sans arrêt
`r1bqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR` niveau 4, tu as les Blancs

L'ordinateur joue au niveau 4, mais il lui manque un cavalier. À chaque coup, demande-toi ce qu'il menace. Pas de pendule, et tu peux reprendre un coup.

Gagné : Boss battu. Tu sais répondre à une menace.

# Chapitre 23 : Sauver une partie perdue
Quand tout va mal, il reste la nulle : le pat, les échecs sans fin, et le dernier pion.

## Leçon 1 : Le pat qui sauve
Au pat, la partie est nulle, même si l'adversaire a une dame de plus. Ton roi n'a plus aucun coup ? Donne ta dernière pièce avec échec : si l'adversaire doit la prendre, c'est pat.

**1.1** `r5k1/p4ppp/8/8/8/6q1/8/3R3K` bon coup : d1d8, puis a8d8 (Stockfish 20 : 0,00 ; premier coup refusé : d1c1, -189,00)
- Consigne : Ton roi ne peut plus bouger. Donne ta tour avec échec.
- Réussi : La tour noire devait prendre : tu n'as plus aucun coup, c'est pat.
- Raté : Ton roi est bloqué : cherche l'échec qui oblige les Noirs à prendre ta tour.

**1.2** `7k/3p2p1/7p/3Q4/8/6q1/1r6/7K` bon coup : d5g8, puis h8g8 (Stockfish 20 : 0,00 ; premier coup refusé : d5a8, -13,95)
- Consigne : Ton roi ne peut plus bouger. Donne ta dame là où le roi noir doit la prendre.
- Réussi : Le roi noir devait prendre ta dame, et c'est pat.
- Raté avec d5a8 : Le roi noir s'échappe, et ta dame n'a pas été prise.
- Raté : Cherche l'échec qui oblige le roi noir à prendre ta dame.

**1.3** `2r3k1/5p2/6p1/8/1Q6/6q1/8/7K` bon coup : b4f8, puis c8f8 (Stockfish 20 : 0,00 ; premier coup refusé : b4b2, -17,90)
- Consigne : Trouve la case où le roi comme la tour peuvent prendre ta dame.
- Réussi : Que le roi ou la tour prenne ta dame, c'est pat.
- Raté : Cherche l'échec juste à côté du roi noir.

## Leçon 2 : Les échecs sans fin
Si tu donnes échec à chaque coup et que le roi ne peut pas s'échapper, l'adversaire n'a jamais le temps de gagner. La même position revient trois fois : c'est nulle. On l'appelle l'échec perpétuel.

**2.1** `6k1/pp4p1/8/4Q3/8/7P/2q2PPK/1r6` bon coup : e5e8, puis g8h7, e8h5, h7g8, h5e8 (Stockfish 20 : 0,00 ; premier coup refusé : e5d5, -4,25)
- Consigne : Tu as une tour de moins. Donne un échec, puis un autre, sans laisser le roi noir s'échapper.
- Réussi : Ta dame va de e8 à h5, le roi noir de g8 à h7, et la partie est nulle.
- Raté : Cherche l'échec sur la dernière rangée d'où ta dame pourra revenir en h5.

**2.2** `2r2rk1/1p3p1p/p3p3/8/5Q2/1n6/q4PPP/6K1` bon coup : f4g5, puis g8h8, g5f6, h8g8, f6g5 (Stockfish 20 : 0,00 ; premier coup refusé : f4g4, -10,52)
- Consigne : Trois échecs sont possibles sur la colonne g. Un seul te permet de continuer en f6.
- Réussi : g5, f6, g5, f6 : le roi noir ne peut pas s'échapper.
- Raté avec f4g4 : De g4, ta dame ne peut pas aller en f6.
- Raté avec f4g3 : De g3, ta dame ne peut pas aller en f6.
- Raté : Cherche un échec sur la colonne g.

## Leçon 3 : La tour qui ne lâche pas le roi
Ton roi est bloqué, et seule ta tour peut encore jouer. Donne échec juste à côté du roi adverse, encore et encore : s'il prend ta tour, c'est pat.

**3.1** `3r2k1/1R6/8/8/8/7p/5p1P/7K` bon coup : b7g7, puis g8g7 (Stockfish 20 : 0,00 ; premier coup refusé : b7b1, -183,00)
- Consigne : Les Noirs menacent mat en d1. Donne échec avec ta tour, juste à côté du roi.
- Réussi : Le roi a pris, c'est pat. S'il n'avait pas pris, ta tour aurait continué.
- Raté : Ton roi est bloqué. Donne échec à côté du roi noir.

**3.2** `8/8/8/7k/8/p2q4/P1p4p/K5R1` bon coup : g1g5, puis h5g5 (Stockfish 20 : 0,00 ; premier coup refusé : g1g2, -199,00)
- Consigne : Un pion noir attaque ta tour, et va faire une dame de plus. Donne échec juste à côté du roi noir.
- Réussi : Le roi a pris, c'est pat. S'il change de rangée, ta tour le suit sur la colonne g.
- Raté : Ton roi est bloqué. Donne échec à côté du roi noir.

## Leçon 4 : Plus rien pour mater
Un roi aidé d'un seul fou, ou d'un seul cavalier, ne peut pas faire mat. Si l'adversaire n'a plus qu'un pion, gagne ce pion, même en donnant ta dernière pièce : c'est nulle.

**4.1** `8/8/1b6/4p1k1/7N/8/8/K7` bon coup : h4f3 (Stockfish 20 : -0,16 ; premier coup refusé : h4g6, -13,79)
- Consigne : Le roi noir attaque ton cavalier. Sauve-le avec un échec qui attaque aussi le dernier pion.
- Réussi : Ton cavalier va prendre le pion e5. Même si les Noirs le reprennent, il ne leur restera qu'un fou : c'est nulle.
- Raté : Cherche l'échec d'où ton cavalier attaque aussi le pion e5.

**4.2** `8/8/8/3n4/1B5p/6k1/8/K7` bon coup : b4e1, puis g3f4, e1h4 (Stockfish 20 : -0,33 ; premier coup refusé : b4a5, -9,68)
- Consigne : Le roi noir est devant son dernier pion, sur la même diagonale. Profites-en.
- Réussi : Le dernier pion est tombé. Un cavalier seul ne fait pas mat : c'est nulle.
- Raté : Le roi est en g3, le pion en h4 : trouve l'échec sur cette diagonale.

## Leçon 5 : Un seul échec te sauve
Plusieurs échecs sont possibles, un seul sauve la partie. Avant de jouer, imagine la réponse : qui peut prendre ta pièce, et où le roi peut-il aller ?

**5.1** `kr6/p1p5/8/1Q6/8/q1n5/5PPP/6K1` bon coup : b5c6, puis b8b7, c6e8, b7b8, e8c6 (Stockfish 20 : 0,00 ; premier coup refusé : b5b8, -11,59)
- Consigne : Ta dame a plusieurs échecs. Trouve celui que les Noirs ne pourront jamais arrêter.
- Réussi : La tour noire va et vient, ta dame aussi : c'est l'échec perpétuel.
- Raté avec b5d5 : Le cavalier noir prend ta dame.
- Raté : Cherche l'échec où rien ne peut prendre ta dame.

**5.2** `5rrk/6pp/8/4N3/8/6q1/8/7K` bon coup : e5f7, puis f8f7 (Stockfish 20 : 0,00 ; premier coup refusé : e5f3, -196,00)
- Consigne : Ton cavalier a deux échecs. Choisis celui que la dame noire ne peut pas prendre.
- Réussi : Seule la tour pouvait prendre ton cavalier, et c'est pat.
- Raté avec e5g6 : La dame noire prend ton cavalier : ton roi retrouve des cases, et ce n'est plus pat.
- Raté : Cherche un échec avec ton cavalier.

## Le boss : sauve la partie
`rnbqkbnr/pppppppp/8/8/8/8/1PPPPPP1/RNBQKBNR` niveau 2, tu as les Blancs

Tu as deux pions de moins, et l'ordinateur joue au niveau 2. Gagne ou fais nulle : les deux comptent. Pas de pendule, et tu peux reprendre un coup.

Gagné : Boss battu. Tu sais sauver une partie.

# Chapitre 24 : Le coup intermédiaire
Avant de reprendre ou de fuir, un coup qui passe d'abord : un échec, ou une menace plus forte.

## Leçon 1 : Un échec avant de reprendre
L'adversaire vient de prendre, et tu peux reprendre. Regarde d'abord tes échecs : le roi doit répondre, et tu y gagnes parfois plus qu'en reprenant. C'est le coup intermédiaire.

**1.1** `2r3k1/1p4b1/5p1p/3N3p/1n3P2/7P/r5P1/1R3RK1` bon coup : d5e7, puis g8f7, e7c8 (Stockfish 20 : 1,46 ; premier coup refusé : d5b4, -0,79)
- Les Noirs jouent d'abord : c6b4
- Consigne : Le cavalier noir vient de prendre ton fou. Avant de reprendre, donne un échec qui attaque aussi une tour.
- Réussi : Tu as pris une tour, qui vaut plus que le cavalier à reprendre.
- Coup plus faible : Ce coup se joue, mais il y a mieux. Cherche l'échec de ton cavalier qui attaque la tour c8.
- Raté avec b1b4 : Regarde d'abord les échecs de ton cavalier.
- Raté avec d5b4 : Regarde d'abord les échecs de ton cavalier.

**1.2** `1k1r4/p1p1b2p/b3p3/N2n4/1p6/3rpQ2/PP3PPP/2R1K2R` bon coup : a5c6, puis b8a8, c6d8 (Stockfish 20 : 2,86 ; premier coup refusé : h1f1, -3,39)
- Les Noirs jouent d'abord : f4e3
- Consigne : Un pion noir vient de prendre ton fou. Avant de reprendre, donne un échec qui attaque aussi la tour d8.
- Réussi : Tu as pris une tour : c'est bien plus qu'un pion.
- Coup plus faible : Ce coup se joue, mais il y a mieux. Cherche l'échec de ton cavalier a5.
- Raté avec f3e3 : Regarde d'abord l'échec de ton cavalier.
- Raté avec f2e3 : Regarde d'abord l'échec de ton cavalier.

**1.3** `4r1k1/pp3pb1/2n3pn/2Pr1b1p/4NB1P/2P5/PP3PP1/2KRR3` bon coup : e4f6, puis g7f6, e1e8, g8g7, d1d5 (Stockfish 20 : 1,11 ; premier coup refusé : d1d5, -4,90)
- Les Noirs jouent d'abord : d8d5
- Consigne : La tour noire vient de prendre ton fou. Avant de reprendre, donne un échec avec ton cavalier : il ouvre la colonne e pour ta tour.
- Réussi : Ton cavalier a ouvert la colonne e : tu as pris les deux tours noires.
- Coup plus faible : Ce coup se joue, mais il y a mieux. Cherche l'échec de ton cavalier e4.
- Raté avec d1d5 : Regarde d'abord l'échec de ton cavalier.

## Leçon 2 : Une menace avant de reprendre
Le coup intermédiaire n'est pas toujours un échec. Une menace suffit, si l'adversaire n'a rien de plus fort à jouer. Ta prise, elle, attend.

**2.1** `2r1r1k1/1p1p1ppp/8/2pn4/8/2b5/PP2BPPP/R1BK3R` bon coup : e2f3 (Stockfish 20 : 2,68 ; premier coup refusé : e2g4, -0,76)
- Les Noirs jouent d'abord : e5c3
- Consigne : Le fou noir vient de prendre en c3. Si tu reprends, le cavalier d5 prend avec échec. Attaque plutôt ce cavalier.
- Réussi : Ton fou attaque le cavalier d5, et ton pion b2 attaque toujours le fou c3.
- Coup plus faible : Ce coup se joue, mais il y a mieux. Cherche le fou qui peut attaquer le cavalier d5.
- Raté avec b2c3 : Le cavalier prend en c3 avec échec, puis il prend ton fou e2.

**2.2** `r2q1k2/3p1p2/1p1P4/p7/2P5/4KbQ1/PP5P/1B6` bon coup : b1h7 (Stockfish 20 : 7,68 ; premier coup refusé : e3f3, -3,31)
- Les Noirs jouent d'abord : g2f3
- Consigne : Le fou noir vient de prendre ton cavalier. Ne reprends pas tout de suite : menace mat en g8.
- Réussi : Ton fou et ta dame menacent mat en g8, et la prise en f3 attend.
- Coup plus faible : Ce coup se joue, mais il y a mieux. Cherche le fou qui peut garder g8 pour ta dame.
- Raté avec e3f3 : Regarde d'abord si tu peux menacer mat en g8.
- Raté avec g3f3 : Regarde d'abord si tu peux menacer mat en g8.

## Leçon 3 : Un échec avant de fuir
Ta pièce est attaquée ? Avant de la retirer, cherche un échec. Le roi adverse doit répondre, et tu gagnes le temps de tout sauver.

**3.1** `2r5/3R4/5ppp/1k2n3/1p4PP/6K1/8/2R5` bon coup : d7d5, puis b5b6, c1c8 (Stockfish 20 : 5,14 ; premier coup refusé : d7b7, -0,39)
- Les Noirs jouent d'abord : c6e5
- Consigne : Le cavalier noir attaque ta tour d7, et les deux autres tours s'attaquent. Sors ta tour d7 avec un échec.
- Réussi : Ta tour attaquée est partie avec échec, et l'autre a pris la tour noire.
- Coup plus faible : Ce coup se joue, mais il y a mieux. Cherche l'échec de ta tour d7, sur la rangée du roi noir.
- Raté avec c1c8 : Le cavalier prend ta tour d7. Sors-la d'abord, avec échec.

**3.2** `4R3/pppk4/6pb/8/6np/1P6/P1K2PPP/r4B1R` bon coup : f1b5, puis c7c6, h1a1 (Stockfish 20 : 4,03 ; premier coup refusé : e8g8, 0,00)
- Les Noirs jouent d'abord : c8d7
- Consigne : Le roi noir attaque ta tour e8. Avant de la retirer, donne un échec qui ouvre la première rangée à ta tour h1.
- Réussi : Ton fou est parti avec échec, et ta tour h1 a pris la tour a1.
- Coup plus faible : Ce coup se joue, mais il y a mieux. Cherche l'échec de ton fou : il est entre ta tour h1 et la tour a1.

## Leçon 4 : Celui de l'adversaire
L'adversaire a aussi ses coups intermédiaires. Avant de prendre, demande-toi : au lieu de répondre tout de suite, peut-il donner un échec ?

**4.1** `4rk1r/ppp2ppp/3q4/5b2/8/2N1Q3/PP3PPP/2K2BNR` bon coup : e3d2 (Stockfish 20 : -0,04 ; premier coup refusé : c3b5, -5,55)
- Consigne : La tour e8 attaque ta dame. Si elle prend en a7, les Noirs donnent échec en e1 et font mat. Mets-la où elle garde e1.
- Réussi : Ta dame garde e1, et elle propose l'échange des dames.
- Coup plus faible : Ce coup se joue, mais il y a mieux. Cherche la case d'où ta dame garde e1 et d1, face à la dame noire.
- Raté avec e3a7 : La tour noire donne échec en e1, et le mat suit.

**4.2** `r2r1k2/np1q2p1/2p5/4R2p/4N2P/1Q6/P1P2PP1/6K1` bon coup : e4g5 (Stockfish 20 : 5,35 ; premier coup refusé : e4d6, -0,21)
- Consigne : Si ta tour prend h5, la dame noire donne échec en d1, puis prend ta tour. Joue plutôt ton cavalier, sur une case près du roi noir.
- Réussi : Ton cavalier menace mat en f7 ou en h7.
- Coup plus faible : Ce coup se joue, mais il y a mieux. Cherche la case d'où ton cavalier vise f7 et e6.
- Raté avec e5h5 : La dame noire donne échec en d1, puis elle prend ta tour.

## Leçon 5 : Choisir le bon échec
Parfois, plusieurs échecs sont possibles avant de reprendre. Compare-les : lequel oblige l'adversaire à lâcher sa meilleure pièce ?

**5.1** `r1b2rk1/1p2q1bp/1Q3ppn/2pPp3/2B1P3/5N2/PP3PPP/R4RK1` bon coup : d5d6 (Stockfish 20 : 4,00 ; premier coup refusé : a2a4, -2,09)
- Les Noirs jouent d'abord : d6c5
- Consigne : Un pion noir vient de prendre ton fou c5. Ne reprends pas : avance un pion qui découvre un échec et attaque la dame.
- Réussi : Ton fou donne échec, ton pion attaque la dame : quoi que jouent les Noirs, tu la prends.
- Coup plus faible : Ce coup se joue, mais il y a mieux. Ton fou c4 vise le roi noir, derrière ton pion d5.
- Raté avec b6c5 : La dame noire prend la tienne. Cherche plutôt un échec.

**5.2** `7k/R5p1/1P5p/6b1/3rQ3/4P3/4q1P1/6K1` bon coup : a7a8 (Stockfish 20 : 0,00 ; premier coup refusé : e4d4, -4,65)
- Les Noirs jouent d'abord : d8d4
- Consigne : La tour noire vient de prendre ton fou, et elle attaque ta dame. Plusieurs échecs sont possibles : trouve le bon.
- Réussi : Les Noirs doivent venir en d8. Si c'est la tour, tu la prends. Si c'est le fou, tu prends la tour d4.
- Coup plus faible : Ce coup se joue, mais il y a mieux. Compare l'échec de ta tour et ceux de ta dame.
- Raté avec e4a8 : La tour noire revient en d8, et elle attaque ta dame. Donne échec avec une pièce moins chère.
- Raté avec e3d4 : La dame noire prend la tienne. Cherche plutôt un échec.

## Le boss : pas si vite
`rnbqkbnr/1pppppp1/8/8/8/8/PPPPPPPP/RNBQKBNR` niveau 4, tu as les Blancs

L'ordinateur joue au niveau 4, avec deux pions de moins. Avant de reprendre, regarde tes échecs, et les siens. Pas de pendule, et tu peux reprendre un coup.

Gagné : Boss battu. Tu sais jouer le coup intermédiaire.

# Badges proposés
- **Bon réflexe** : Finir les leçons du chapitre 22 : Répondre à une menace (médaille argent : une tour et un parapluie)
- **Sain et sauf** : Finir les leçons du chapitre 23 : Sauver une partie perdue (médaille argent : un roi et une bouée)
- **Pas si vite** : Finir les leçons du chapitre 24 : Le coup intermédiaire (médaille or : une dame et le signe pause)
- **Dur à cuire** : Finir les leçons des trois chapitres de Défendre et sauver (médaille or : une marmite)
