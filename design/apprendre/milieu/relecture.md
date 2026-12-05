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

**1.2** `r1bq1rk1/5pbp/p1np4/1p1N1P2/4p3/N1P2Q2/PP3PPP/R3KB1R` bon coup : f3h5 (Stockfish 20 : 0,52 ; premier coup refusé : f3g4, -0,37)
- Consigne : Le pion e4 attaque ta dame. Retire-la, mais vers le roi noir.
- Réussi : Ta dame est tout près du roi noir, et elle attaque le pion h7.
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

Gagné : Gagné. Tu as su attaquer un roi moins bien défendu.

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

## Leçon 2 : Le fou gêné par ses pions
Un fou dont les pions sont sur des cases de sa couleur a peu de place : c'est un mauvais fou. Mets tes pions sur l'autre couleur, pour lui ouvrir des lignes.

*Exercices à composer après tes réponses.*

## Leçon 3 : Le fou sort de sa chaîne
Si ton fou est coincé derrière ses pions, fais-le passer devant eux, sur une diagonale libre.

*Exercices à composer après tes réponses.*

## Leçon 4 : Enfermer une pièce adverse
Une pièce qui n'a plus aucune case libre est en danger. Ferme sa dernière sortie, souvent avec un pion.

**4.1** `3r2k1/5p2/7p/8/2Np2p1/3P4/2P2PPb/4RK2` bon coup : g2g3 (Stockfish 20 : 3,76 ; premier coup refusé : e1e7, 0,70)
- Consigne : Le fou noir h2 est venu tout près de ton roi. Avance un pion pour lui fermer la sortie.
- Réussi : Le fou h2 ne peut plus sortir : ton roi garde g1, et ton pion f2 défend g3. Ton roi va venir le prendre.
- Coup plus faible : Ce coup se joue, mais il y a mieux. Cherche le pion qui ferme la diagonale du fou h2.

## Leçon 5 : Le roi devient une bonne pièce
Quand les dames ont quitté l'échiquier, ton roi ne craint plus grand-chose. Avance-le vers le centre : il devient une pièce de plus.

*Exercices à composer après tes réponses.*

## Le boss
*À régler après tes réponses (QCM 4).*

# Chapitre 30 : Les faiblesses
Un pion qu'aucun autre pion ne peut défendre est une cible. Vise-le, bloque-le, et crée des faiblesses chez l'adversaire.

## Leçon 1 : Le pion tout seul
Un pion sans voisin sur les colonnes d'à côté s'appelle un pion isolé. Aucun pion ne peut le défendre : attaque-le avec une pièce de plus.

*Exercices à composer après tes réponses.*

## Leçon 2 : Bloquer le pion isolé
Juste devant un pion isolé, il y a une case qu'aucun pion adverse ne garde. Mets-y une pièce : le pion ne peut plus avancer.

*Exercices à composer après tes réponses.*

## Leçon 3 : Les pions doublés
Deux pions l'un derrière l'autre sur la même colonne se défendent mal. Vise celui de devant.

*Exercices à composer après tes réponses.*

## Leçon 4 : Le pion resté en arrière
Un pion que ses voisins ont laissé derrière ne peut plus être défendu par eux. Mets une pièce sur la case devant lui, puis attaque-le.

*Exercices à composer après tes réponses.*

## Leçon 5 : Créer une faiblesse
Pas de faiblesse chez l'adversaire ? Avance un pion contre les siens pour en créer une.

*Exercices à composer après tes réponses.*

## Le boss
*À régler après tes réponses (QCM 4).*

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

## Leçon 2 : Arrêter la poussée
Un pion adverse veut avancer pour chasser ta pièce ? Mets un pion juste devant lui : il ne peut plus avancer.

**2.1** `r1bq1rk1/pp2b3/n1pp1n2/3P1ppp/2P1p3/1PN1P1N1/P4PPP/R1BQKB1R` bon coup : h2h4 (Stockfish 20 : 0,75 ; premier coup refusé : d5c6, 0,40)
- Consigne : Si c'était aux Noirs, leur pion h5 avancerait en h4 pour chasser ton cavalier g3. Bloque-le.
- Réussi : Ton pion h4 bloque le pion h5, et il attaque le pion g5.
- Coup plus faible : Ce coup se joue, mais il y a mieux. Cherche le pion qui peut se mettre juste devant le pion h5.

## Leçon 3 : Garder la case d'entrée
Une tour adverse veut entrer chez toi par une colonne ouverte ? Garde la case où elle entrerait, avant qu'elle y arrive.

*Exercices à composer après tes réponses.*

## Leçon 4 : Le zugzwang
Parfois, l'adversaire voudrait passer son tour : chacun de ses coups abîme sa position. Ça s'appelle le zugzwang. Joue un coup qui le laisse dans cet embarras.

*Exercices à composer après tes réponses.*

## Leçon 5 : Le coup d'attente
Quand l'adversaire est bloqué, ne change rien : joue un petit coup qui ne gâche rien, et c'est lui qui doit céder.

*Exercices à composer après tes réponses.*

## Le boss
*À régler après tes réponses (QCM 4).*

# Badges proposés
- **À l'assaut** : Finir les leçons du chapitre 28 (médaille argent : un roi et une cible)
- **Bien outillé** : Finir les leçons du chapitre 29 (médaille argent : un fou et une clé à molette)
- **Point faible** : Finir les leçons du chapitre 30 (médaille argent : un pion et un pansement)
- **Pas par là** : Finir les leçons du chapitre 31 (médaille or : un cavalier et un sens interdit)
- **Bâtisseur** : Finir les leçons des quatre chapitres de la section (médaille or : un marteau)
