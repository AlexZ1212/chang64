# Section « Penser avant de jouer », chapitres 25 à 27 : français à relire (05/12/2026)

Chaque position est vérifiée : Stockfish, profondeur 20, tous les coups. Aucune solution n'est une prise.
Le bon coup est écrit « de, vers » : c2c3 veut dire que la pièce va de c2 à c3.
« Les Noirs jouent d'abord » : leur coup se fait sous les yeux du joueur, puis c'est à lui.
« Coup plus faible » : la phrase qui s'affiche, sans rouge, quand le coup se joue mais n'est pas le bon.

## Section 7 : Penser avant de jouer
Passer en revue les échecs, les prises et les menaces, calculer juste, et gagner les parties gagnées.

# Chapitre 25 : Échecs, prises, menaces
Avant chaque coup, regarde tes échecs, tes prises et tes menaces, puis ceux de l'adversaire.

## Leçon 1 : Tous tes échecs
Avant chaque coup, passe tout en revue, dans cet ordre : tes échecs, tes prises, tes menaces. Commence par les échecs, même ceux qui semblent donner une pièce. Pour chacun, compte les réponses de l'adversaire : s'il n'en a qu'une ou deux, regarde si elles perdent.

**1.1** `1q5k/5Qp1/3r3p/6n1/1P6/2P3P1/4R2P/R6K` bon coup : e2e8 (Stockfish 20 : 8,22 ; premier coup refusé : f7e8, 5,18)
- Les Noirs jouent d'abord : f3g5
- Consigne : Le cavalier noir attaque ta dame. Avant de la sauver, regarde tous tes échecs : l'un d'eux gagne la dame noire.
- Réussi : La dame noire doit prendre ta tour, et ta dame la reprend avec échec. Si le roi va en h7, ta tour prend la dame.
- Coup plus faible : Ce coup se joue, mais il y a mieux. Regarde aussi les échecs de ta tour : l'un d'eux ne laisse que deux réponses aux Noirs.
- Raté avec f7g7 : Le roi prend ta dame : cet échec ne gagne rien.

**1.2** `7r/p1P1kpb1/p4n1p/B4p2/7P/3R4/4KPB1/8` bon coup : a5b4 (Stockfish 20 : 13,80 ; premier coup refusé : d3d8, 9,77)
- Les Noirs jouent d'abord : f8e7
- Consigne : Le roi noir vient en e7 pour arrêter ton pion c7. Regarde tous tes échecs : l'un d'eux ne lui laisse que deux cases, et les deux perdent.
- Réussi : Si le roi va en e8, ta tour fait mat en d8. S'il va en e6, ta tour vient en d8 et garde la case c8 de ton pion.
- Coup plus faible : Ce coup se joue, mais il y a mieux. Regarde l'échec de ton fou, et compte les cases qui restent au roi.
- Raté avec d3e3 : Le roi va en d7, tout près de c8, et il arrête ton pion.

**1.3** `4rk2/p6p/1pQ5/7P/4ppP1/5q2/P4P1R/4R1K1` bon coup : c6f6 (Stockfish 20 : 191,00 ; premier coup refusé : h5h6, 6,62)
- Les Noirs jouent d'abord : g7f8
- Consigne : Le pion e4 est à prendre, mais regarde d'abord tous tes échecs. L'un d'eux ne laisse qu'une case au roi noir, et ton pion h5 fait le reste.
- Réussi : Le roi n'a que g8. Ton pion vient ensuite en h6, et ta dame menace mat en g7.
- Coup plus faible : Ce coup se joue, mais il y a mieux. Cherche l'échec de ta dame qui ne laisse qu'une case au roi.
- Raté avec e1e4 : La dame noire fait échec en d1, et ses échecs ne s'arrêtent plus.

## Leçon 2 : Tes menaces
Une menace, c'est un coup qui attaque quelque chose : une pièce sans défense, ou le roi pour faire mat. Après tes échecs et tes prises, cherche tes menaces. La meilleure oblige l'adversaire à tout arrêter pour y répondre.

**2.1** `4q1k1/4Pp1p/6pb/8/p7/1p4P1/1B1N3P/4Q1K1` bon coup : e1e5 (Stockfish 20 : 19,50 ; premier coup refusé : d2c4, 6,17)
- Les Noirs jouent d'abord : a5a4
- Consigne : Tu n'as aucun échec ici. Cherche une menace : ta dame et ton fou b2 peuvent viser la même case, tout près du roi noir.
- Réussi : Ta dame et ton fou visent h8 : tu menaces mat en h8.
- Coup plus faible : Ce coup se joue, mais il y a mieux. Cherche la case où ta dame, aidée du fou b2, menace mat.

**2.2** `8/prp1n2k/8/4B2p/1P6/P4P2/6P1/3R2K1` bon coup : d1d7 (Stockfish 20 : 5,95 ; premier coup refusé : d1c1, 3,68)
- Consigne : Tu n'as aucun échec ici. Cherche une menace : une pièce noire n'est gardée par rien.
- Réussi : Ta tour attaque le cavalier e7, que rien ne garde. S'il ne bouge pas, tu le prends avec échec.
- Coup plus faible : Ce coup se joue, mais il y a mieux. Cherche une pièce noire que rien ne garde, et menace-la.
- Raté avec e5c7 : La tour b7 reprend ton fou.

## Leçon 3 : Un échec pour rien
Un échec n'est pas toujours bon. Avant de le jouer, regarde ce que l'adversaire peut répondre : s'il prend ta pièce, ou si son roi se met à l'abri, ton échec n'a servi à rien. Alors cherche plutôt un coup calme.

**3.1** `5k2/4n2Q/2pq3r/4R1p1/p6p/3N4/K1P3PP/8` bon coup : h7e4 (Stockfish 20 : 0,28 ; premier coup refusé : e5f5, -3,31)
- Les Noirs jouent d'abord : f6h6
- Consigne : La tour noire attaque ta dame. Tu as huit échecs, et aucun n'est bon. Sauve ta dame sur une case où elle garde ta tour e5.
- Réussi : Ta dame est à l'abri, et elle garde ta tour e5, que la dame noire attaque.
- Coup plus faible : Ce coup se joue, mais il y a mieux. Pas d'échec ici. Cherche une case où ta dame garde la tour e5.
- Raté avec h7h6 : La dame noire reprend en h6 : tu as donné ta dame pour une tour.
- Raté avec e5f5 : Le cavalier prend ta tour.

**3.2** `r5k1/5pp1/8/p3Q2p/4p1P1/2P1P3/2K1Bq1P/3R4` bon coup : d1d2 (Stockfish 20 : 3,51 ; premier coup refusé : e5b5, 1,77)
- Les Noirs jouent d'abord : g2f2
- Consigne : La dame noire attaque ton fou e2. Tu as quatre échecs, mais regarde ce que les Noirs répondent. Garde plutôt ton fou.
- Réussi : Ta tour garde ton fou. Chacun de tes quatre échecs se faisait prendre.
- Coup plus faible : Ce coup se joue, mais il y a mieux. Cherche le coup de tour qui garde ton fou e2.
- Raté avec d1d8 : La tour a8 prend ta tour.
- Raté avec e5h5 : La dame noire prend ton fou avec échec.

## Leçon 4 : Une prise qui perd
Une pièce à prendre, c'est tentant. Avant de prendre, regarde la réponse de l'adversaire : un échec, une fourchette, une de tes pièces qui tombe. Si ta prise perd plus qu'elle ne gagne, joue autre chose.

**4.1** `3r1k2/p1R2p1p/8/4n3/3rB3/K5P1/P6P/5R2` bon coup : f1f4 (Stockfish 20 : 0,00 ; premier coup refusé : e4h7, -1,82)
- Les Noirs jouent d'abord : f3e5
- Consigne : Ton fou peut prendre le pion h7. Avant, regarde où le cavalier noir peut sauter. Garde plutôt ton fou e4, attaqué par la tour d4.
- Réussi : Ton fou est gardé. Si tu prenais h7, le cavalier faisait échec en c4 : ta tour c7 le prenait, et la tour d4 la reprenait.
- Coup plus faible : Ce coup se joue, mais il y a mieux. Cherche le coup de tour qui garde ton fou e4.
- Raté avec e4h7 : Le cavalier fait échec en c4 : ta tour c7 le prend, et la tour d4 la reprend.

**4.2** `Q3R3/5qk1/2p3r1/3n2p1/p7/3N2P1/K1P5/8` bon coup : d3e5 (Stockfish 20 : 0,00 ; premier coup refusé : a2b2, -5,14)
- Les Noirs jouent d'abord : d7f7
- Consigne : Ta dame peut prendre le pion a4. Avant, regarde où le cavalier d5 peut sauter. Cherche plutôt un coup qui attaque deux pièces noires.
- Réussi : Ton cavalier attaque la dame et la tour g6. Si ta dame avait pris a4, le cavalier faisait échec en c3 en attaquant ta dame.
- Coup plus faible : Ce coup se joue, mais il y a mieux. Cherche le saut de cavalier qui attaque deux pièces noires.
- Raté avec a8a4 : Le cavalier fait échec en c3 et attaque ta dame : tu la perds.
- Raté avec a8c6 : La tour g6 reprend ta dame.

## Leçon 5 : Ses échecs, ses prises, ses menaces
Après tes coups, regarde ceux de l'adversaire, dans le même ordre : ses échecs, ses prises, ses menaces. Son dernier coup cache souvent une attaque. Trouve-la avant de jouer.

**5.1** `4k3/p5p1/b3p1P1/p1Bpn3/8/8/P5P1/5RK1` bon coup : f1e1 (Stockfish 20 : 4,12 ; premier coup refusé : f1f8, 1,44)
- Les Noirs jouent d'abord : c4e5
- Consigne : Le cavalier noir vient de bouger. Regarde ce que le fou a6 voit maintenant. Sauve ta tour sur une case d'où elle attaque.
- Réussi : Le fou a6 attaquait ta tour f1. Ta tour s'en va en e1, et elle attaque le cavalier e5.
- Coup plus faible : Ce coup se joue, mais il y a mieux. Ta tour est attaquée : cherche la case où elle attaque à son tour.
- Raté avec c5a7 : Le fou a6 prend ta tour f1.

**5.2** `2r5/3n2k1/1Q1Rb2p/8/2P3p1/2q5/P5PP/5R1K` bon coup : b6b5 (Stockfish 20 : 3,80 ; premier coup refusé : b6b7, 1,14)
- Les Noirs jouent d'abord : f6d7
- Consigne : Le cavalier noir vient en d7. Que fait-il ? Sauve ta dame, en gardant ton pion c4.
- Réussi : Ta dame est à l'abri en b5, et elle garde ton pion c4. Ta tour attaque toujours le fou e6.
- Coup plus faible : Ce coup se joue, mais il y a mieux. Cherche une case sûre pour ta dame, d'où elle garde aussi ton pion c4.
- Raté avec d6e6 : Le cavalier prend ta dame en b6.

## Le boss : rien ne t'échappe
`rn1qkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR` niveau 3, tu as les Blancs

L'ordinateur joue au niveau 3, sans un fou. Avant chaque coup, regarde les échecs, les prises et les menaces, les tiens et les siens. Pas de pendule, et tu peux reprendre un coup.

Gagné : Boss battu. Tu regardes tout avant de jouer.

# Chapitre 26 : Calculer
Voir la position deux ou trois coups plus loin, sans toucher les pièces. Les coups forcés d'abord.

## Leçon 1 : La réponse forcée
Calculer, c'est voir la suite sans toucher les pièces. Commence par les coups forcés : un échec qui ne laisse qu'une réponse à l'adversaire. Tu sais alors ce qu'il va jouer, et tu peux voir un coup plus loin.

**1.1** `3k3r/p5p1/1pR2n2/7p/3P4/P5PB/1P3P1P/3K4` bon coup : c6c8 (Stockfish 20 : 6,49 ; premier coup refusé : h3f5, 4,24)
- Les Noirs jouent d'abord : d5f6
- Consigne : Cherche l'échec qui ne laisse qu'une réponse au roi noir, puis regarde ce que ta tour peut prendre.
- Réussi : Le roi n'a que e7, car ton fou h3 garde d7. Ta tour prend ensuite la tour h8.
- Coup plus faible : Ce coup se joue, mais il y a mieux. Cherche l'échec qui ne laisse qu'une case au roi.
- Raté avec c6f6 : Le pion g7 reprend ta tour.

**1.2** `8/p5b1/6k1/5N2/1PP3P1/P7/6KQ/4r3` bon coup : h2h5 (Stockfish 20 : 189,00 ; premier coup refusé : g2f3, 9,49)
- Les Noirs jouent d'abord : h7g6
- Consigne : Cherche l'échec qui ne laisse qu'une case au roi noir. Puis regarde l'échec suivant de ta dame : que vise-t-elle ?
- Réussi : Le roi n'a que f6. Ta dame refait échec en h4, et elle prend ensuite la tour e1.
- Coup plus faible : Ce coup se joue, mais il y a mieux. Cherche l'échec de ta dame qui ne laisse qu'une case au roi.
- Raté avec h2h7 : Le roi prend ta dame.
- Raté avec h2h6 : Le fou prend ta dame.

**1.3** `2k5/1r6/3Q3p/7r/7N/1B2P3/6PK/8` bon coup : b3e6 (Stockfish 20 : 15,24 ; premier coup refusé : d6c6, 9,93)
- Les Noirs jouent d'abord : b8c8
- Consigne : Cherche l'échec qui ne laisse qu'une réponse aux Noirs. Puis regarde ton coup suivant : il ne leur laisse encore qu'une réponse.
- Réussi : Les Noirs doivent mettre leur tour en d7. Ta dame la prend avec échec, et le roi n'a plus que b8.
- Coup plus faible : Ce coup se joue, mais il y a mieux. Cherche l'échec qui ne laisse qu'une seule réponse aux Noirs.
- Raté avec d6h6 : La tour h5 reprend ta dame.

## Leçon 2 : Deux coups plus loin
Un bon coup ne gagne pas toujours tout de suite. Regarde ce que l'adversaire peut répondre, puis ton coup d'après. Si chaque réponse te laisse un coup qui gagne, ton premier coup est bon.

**2.1** `4r1k1/p7/p6p/8/PPR2P1n/2KP4/2P3b1/2B5` bon coup : f4f5 (Stockfish 20 : 2,24 ; premier coup refusé : c4c5, -1,27)
- Les Noirs jouent d'abord : f3h4
- Consigne : Le cavalier noir est au bord, en h4. Un coup de pion le fait attaquer par ta tour. Regarde deux coups plus loin : que se passe-t-il s'il prend ton pion ?
- Réussi : Ton pion libère la rangée : ta tour attaque le cavalier. S'il prend en f5, ta tour fait échec en g4 et attaque le fou g2.
- Coup plus faible : Ce coup se joue, mais il y a mieux. Avance un pion pour que ta tour attaque le cavalier, puis regarde deux coups plus loin.

**2.2** `8/5p1k/3b2p1/3b4/8/4P1P1/P4P1P/2R3K1` bon coup : c1d1 (Stockfish 20 : 5,82 ; premier coup refusé : a2a4, 3,49)
- Consigne : Les deux fous noirs sont sur la colonne d. Attaque celui de devant, puis regarde ce qui se passe s'il s'en va.
- Réussi : Le fou d5 est attaqué. S'il s'en va, ta tour prend le fou d6, que rien ne garde.
- Coup plus faible : Ce coup se joue, mais il y a mieux. Mets ta tour sur la colonne des deux fous, et regarde un coup plus loin.

## Leçon 3 : Compter au bout
Quand les pièces se prennent l'une après l'autre, compte jusqu'à la dernière prise. Ce qui compte, c'est ce qui reste à la fin, pas le premier coup.

**3.1** `6k1/6p1/1p4Qq/8/R3P3/P7/1PP2r1P/1K6` bon coup : a4a8 (Stockfish 20 : 6,57 ; premier coup refusé : g6h6, 4,89)
- Les Noirs jouent d'abord : h3h6
- Consigne : La dame noire vient en h6 pour échanger. Avant, cherche l'échec qui ne laisse qu'une réponse, et compte jusqu'au bout ce qui reste.
- Réussi : La tour noire doit venir en f8. Tu prends la dame, le pion reprend, tu prends la tour, le roi reprend : il reste cinq pions contre deux.
- Coup plus faible : Ce coup se joue, mais il y a mieux. Compare l'échange des dames tout de suite et l'échec de ta tour d'abord.
- Raté avec g6g7 : Le roi prend ta dame.
- Raté avec g6h6 : Les dames partent, mais la tour noire f2 reste en jeu : tu gagnes bien moins qu'avec l'échec d'abord.

**3.2** `8/3r4/4RP1p/p5p1/P1P2kB1/7K/P6P/8` bon coup : e6e4 (Stockfish 20 : 18,92 ; premier coup refusé : g4h5, 9,31)
- Les Noirs jouent d'abord : c7d7
- Consigne : Ta tour peut se donner avec échec. Compte jusqu'au bout : qui prend quoi, et que devient ton pion f6 ?
- Réussi : Le roi doit prendre ta tour, et ton fou prend la tour d7. Les tours sont parties, ton fou reste, et ton pion f6 n'est plus qu'à deux cases de devenir dame.
- Coup plus faible : Ce coup se joue, mais il y a mieux. Un de tes échecs donne ta tour, mais le roi n'a pas le choix. Compte la suite.

## Leçon 4 : Toutes ses réponses
Un coup est bon si toutes les réponses de l'adversaire perdent, pas seulement celle que tu attends. Après ton coup, fais la liste de ses réponses, une par une, et trouve ta suite contre chacune.

**4.1** `5rk1/3q3p/p1R5/3Nb1p1/8/3Q2P1/1PP2B2/6K1` bon coup : d5f6 (Stockfish 20 : 9,59 ; premier coup refusé : c6g6, 5,70)
- Les Noirs jouent d'abord : g4d7
- Consigne : Ton cavalier d5 cache ta dame. Cherche le saut qui fait échec, puis regarde toutes les réponses des Noirs.
- Réussi : Ton cavalier fait échec, et ta dame attaque la dame d7. Quoi que les Noirs répondent, tu prends leur dame.
- Coup plus faible : Ce coup se joue, mais il y a mieux. Fais sauter ton cavalier avec échec : ta dame d3 attaque alors d7.

**4.2** `q5k1/3RP3/8/2p2P2/8/1Pn3P1/1KP4P/8` bon coup : d7d8 (Stockfish 20 : 189,00 ; premier coup refusé : f5f6, 0,00)
- Consigne : Le cavalier c3 est à prendre, mais regarde d'abord tes échecs. Pour l'un d'eux, compte toutes les réponses des Noirs : aucune ne les sauve.
- Réussi : Si le roi bouge, ta tour prend la dame a8. Si la dame prend ta tour, ton pion la reprend et devient dame avec échec.
- Coup plus faible : Ce coup se joue, mais il y a mieux. Compte toutes les réponses à tes échecs : l'un d'eux gagne la dame noire.
- Raté avec b2c3 : La dame noire fait échec en a1, puis encore et encore : la partie devient nulle.

## Leçon 5 : Choisir entre deux coups
Souvent, deux coups semblent bons. Calcule les deux un peu plus loin, et compare ce qui reste. Une prise n'est pas toujours le meilleur choix.

**5.1** `1k4r1/pr1R2Bp/8/8/6P1/2PNP3/7P/4K3` bon coup : g7e5 (Stockfish 20 : 4,56 ; premier coup refusé : d7b7, 1,92)
- Les Noirs jouent d'abord : b3b7
- Consigne : Ton fou g7 est attaqué par la tour g8, et ta tour d7 par la tour b7. Compare deux coups : prendre la tour b7, ou faire échec avec le fou.
- Réussi : Ton fou se sauve en faisant échec. En prenant la tour b7, tu laissais ton fou g7 attaqué par la tour g8.
- Coup plus faible : Ce coup se joue, mais il y a mieux. Compare l'échange en b7 et l'échec de ton fou.
- Raté avec d7b7 : Le roi reprend en b7, et ton fou g7 est toujours attaqué.

**5.2** `5k1r/5ppp/1q2pn2/3p4/3n1P2/1PQ5/NBPP2PP/4K2R` bon coup : c3c8 (Stockfish 20 : 9,36 ; premier coup refusé : c3d4, 5,28)
- Les Noirs jouent d'abord : e8f8
- Consigne : Le cavalier d4 est à prendre. Compare avec un échec de ta dame, et regarde ce que ton fou b2 peut faire ensuite.
- Réussi : Si la dame noire se met en d8, ta dame la prend. Si le roi va en e7, ou si le cavalier se met en e8, ton fou fait échec en a3 : la dame noire doit se mettre devant, et ton fou la prend. Si le roi fuit en g8, ta dame prend le cavalier e8 et fait mat.
- Coup plus faible : Ce coup se joue, mais il y a mieux. Compare la prise en d4 et l'échec de ta dame, deux coups plus loin.
- Raté avec c3d4 : Tu gagnes un cavalier, mais l'échec en c8 gagnait bien plus.

## Le boss : un coup d'avance
`r1bqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR` niveau 4, tu as les Blancs

L'ordinateur joue au niveau 4, sans un cavalier. Avant un échange ou une attaque, compte jusqu'au bout. Pas de pendule, et tu peux reprendre un coup.

Gagné : Boss battu. Tu calcules avant de jouer.

# Chapitre 27 : Gagner une partie gagnée
Tu as l'avantage : ne laisse plus rien à l'adversaire, ni échecs sans fin, ni coup sur ta dernière rangée, ni pièce en prise.

## Leçon 1 : Ne prends pas trop vite
Tu as l'avantage. Une prise te tente ? Regarde d'abord ce qu'elle rend à l'adversaire : un échec, une pièce, un pion qui passe. Un coup calme garde souvent ton avantage mieux qu'une prise.

**1.1** `6k1/5p1b/4pB2/4P3/7P/5B2/2p2PK1/1rR5` bon coup : f6g5 (Stockfish 20 : 2,89 ; premier coup refusé : c1c2, -0,15)
- Les Noirs jouent d'abord : h8g8
- Consigne : Ta tour peut prendre le pion c2, mais quelle pièce noire le garde ? Garde plutôt ta tour c1, attaquée par la tour b1.
- Réussi : Ton fou garde ta tour c1. Si elle avait pris le pion c2, le fou h7 la reprenait.
- Coup plus faible : Ce coup se joue, mais il y a mieux. Cherche un coup de fou qui garde ta tour c1.
- Raté avec c1c2 : Le fou h7 reprend ta tour.

**1.2** `7R/2k1q3/p4R2/3B4/P2n3P/8/6PK/8` bon coup : f6f7 (Stockfish 20 : 6,84 ; premier coup refusé : h8h7, 5,15)
- Les Noirs jouent d'abord : b8c7
- Consigne : Ta tour peut prendre le pion a6. Avant, regarde où la dame noire pourrait faire échec. Cherche plutôt à attaquer la dame.
- Réussi : Ta tour attaque la dame, et ton fou la garde. En prenant a6, tu laissais la dame faire échec en e5 en attaquant ta tour h8.
- Coup plus faible : Ce coup se joue, mais il y a mieux. Cherche le coup de tour qui attaque la dame, sous la garde de ton fou.
- Raté avec f6a6 : La dame fait échec en e5 et attaque ta tour h8.

**1.3** `3R4/p7/p7/B7/4k3/6p1/2R3Kp/5r2` bon coup : c2e2 (Stockfish 20 : 190,00 ; premier coup refusé : c2c4, 4,84)
- Les Noirs jouent d'abord : f8f1
- Consigne : La tour noire se donne en f1. Si ton roi la prend, que fait le pion h2 ? Cherche plutôt un échec avec une de tes tours.
- Réussi : Le roi noir ne peut aller qu'en f4 ou en f5. Ta tour d8 fera échec en f8, puis prendra la tour f1.
- Coup plus faible : Ce coup se joue, mais il y a mieux. Ne prends pas la tour f1 avec ton roi : cherche un échec de tes tours.
- Raté avec g2f1 : Le pion h2 devient dame avec échec.

## Leçon 2 : Son dernier pion
Quand tu gagnes, il reste souvent à l'adversaire un pion tout près de devenir dame. C'est sa dernière chance : regarde-le avant chaque coup, et arrête-le d'abord.

**2.1** `1R1R4/7p/6pk/1p6/8/7P/6p1/4K3` bon coup : e1f2 (Stockfish 20 : 13,53 ; premier coup refusé : b8b5, -0,75)
- Les Noirs jouent d'abord : f3g2
- Consigne : Le pion noir g2 va devenir dame. Le pion b5 est à prendre, mais arrête d'abord le pion g2.
- Réussi : Ton roi garde g1. Si le pion devient dame, ton roi la prend.
- Coup plus faible : Ce coup se joue, mais il y a mieux. Approche ton roi de la case où le pion devient dame.
- Raté avec b8b5 : Le pion devient dame avec échec.

**2.2** `8/4r3/8/2p5/p1P3P1/P2k2K1/4pR2/6R1` bon coup : g1e1 (Stockfish 20 : 5,51 ; premier coup refusé : f2f3, 4,80)
- Les Noirs jouent d'abord : d2d3
- Consigne : Le pion e2 est à un pas de devenir dame. Prendre ce pion te tente, mais compte qui le garde. Arrête-le plutôt sur sa case.
- Réussi : Ta tour se met devant le pion : il ne peut plus avancer.
- Coup plus faible : Ce coup se joue, mais il y a mieux. Mets une tour devant le pion e2.
- Raté avec f2e2 : La tour e7 reprend : tu as donné ta tour pour un pion.

## Leçon 3 : Un mat caché
Même quand tu gagnes, ton roi peut se faire mater. Avant un coup tentant, regarde les échecs de l'adversaire : si l'un d'eux fait mat, ne lui laisse pas.

**3.1** `Q7/4k3/B1p3p1/2N1P3/P2r4/8/6rP/1K6` bon coup : a8b7 (Stockfish 20 : 15,63 ; premier coup refusé : a8a7, 10,91)
- Les Noirs jouent d'abord : d8e7
- Consigne : Le pion c6 est à prendre. Avant, regarde les échecs des Noirs : l'un d'eux ferait mat. Cherche un coup qui ne lui laisse pas ce mat.
- Réussi : Ta dame fait échec en b7, et elle garde le pion c6 dans sa ligne de mire. Prendre c6 tout de suite laissait la tour d4 faire mat en d1.
- Coup plus faible : Ce coup se joue, mais il y a mieux. Avant de prendre c6, regarde l'échec de la tour d4 sur ta première rangée.
- Raté avec a8c6 : La tour d4 fait mat en d1.

**3.2** `6r1/r4k2/4Rp2/3q4/3P2Qp/7P/5PP1/4R1K1` bon coup : g4e4 (Stockfish 20 : 2,89 ; premier coup refusé : e6e5, -0,49)
- Les Noirs jouent d'abord : h8g8
- Consigne : La tour noire g8 attaque ta dame. Le pion h4 est à prendre, mais regarde ce que la dame d5 vise derrière.
- Réussi : Ta dame se met entre la dame noire et g2, et elle propose l'échange. Le mat en g2 n'est plus possible.
- Coup plus faible : Ce coup se joue, mais il y a mieux. Sauve ta dame sur une case qui ferme la route de la dame noire vers g2.
- Raté avec g4h4 : La dame noire fait mat en g2.

## Leçon 4 : Ses échecs à lui
Les échecs de l'adversaire sont sa dernière arme : un échec qui prend une pièce, ou des échecs sans fin. Avant chaque coup, regarde où sa dame et ses tours peuvent faire échec, et ne leur laisse rien.

**4.1** `6Q1/5p1p/5k2/8/2P5/4qP2/1p1N2PK/8` bon coup : g8h8 (Stockfish 20 : 5,20 ; premier coup refusé : g8d8, 2,30)
- Consigne : Le pion b2 va devenir dame, et le pion h7 est à prendre. Regarde d'abord où la dame noire peut faire échec. Cherche un échec à toi qui règle tout.
- Réussi : Le roi noir doit bouger, et ta dame prend le pion b2. En prenant h7, tu laissais la dame noire faire échec en f4 en attaquant ton cavalier.
- Coup plus faible : Ce coup se joue, mais il y a mieux. Cherche l'échec de ta dame qui vise aussi le pion b2.
- Raté avec g8h7 : La dame noire fait échec en f4 et attaque ton cavalier d2.
- Raté avec g8g7 : Le roi prend ta dame.

**4.2** `1Q6/5pk1/2p3p1/5PR1/3P1n2/5K2/1P1r3b/8` bon coup : f5f6 (Stockfish 20 : 6,67 ; premier coup refusé : b8e8, 4,71)
- Les Noirs jouent d'abord : g8g7
- Consigne : Le pion g6 est à prendre. Avant, regarde les échecs de la tour d2 sur ton roi. Cherche plutôt un échec à toi.
- Réussi : Ton pion fait échec. Si le roi le prend, ta dame fait mat en e5. En prenant g6, tu laissais la tour noire commencer ses échecs en d3.
- Coup plus faible : Ce coup se joue, mais il y a mieux. Ne prends pas g6 : cherche un échec de ton pion.
- Raté avec f5g6 : La tour noire fait échec en d3, et ses échecs ne s'arrêtent plus.

## Leçon 5 : Tout garder
Avant de jouer, vérifie que chacune de tes pièces reste gardée ou hors d'atteinte. Une pièce laissée seule, c'est la chance qu'attend l'adversaire.

**5.1** `8/8/8/p4R2/6k1/P1PBp3/KP1r4/8` bon coup : f5d5 (Stockfish 20 : 5,22 ; premier coup refusé : d3b1, 0,72)
- Les Noirs jouent d'abord : f4g4
- Consigne : Le pion a5 est à prendre. Mais regarde tes pièces : laquelle la tour noire attaque-t-elle ? Garde-la.
- Réussi : Ta tour garde ton fou d3. Si tu avais pris a5, la tour noire prenait ton fou.
- Coup plus faible : Ce coup se joue, mais il y a mieux. Cherche la case où ta tour garde le fou d3.
- Raté avec f5a5 : La tour noire prend ton fou d3.

**5.2** `Q7/5p1k/7p/3p4/3b1qB1/3P4/2R3KP/8` bon coup : a8c8 (Stockfish 20 : 4,90 ; premier coup refusé : g4d7, 0,00)
- Les Noirs jouent d'abord : d6f4
- Consigne : La dame noire vient attaquer ton fou g4, que rien ne garde. Le pion d5 te tente : garde d'abord ton fou.
- Réussi : Ta dame garde le fou. En prenant d5, tu laissais la dame noire prendre ton fou avec échec.
- Coup plus faible : Ce coup se joue, mais il y a mieux. Cherche une case d'où ta dame garde le fou g4.
- Raté avec a8d5 : La dame noire prend ton fou avec échec.

## Le boss : sans trembler
`1nbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR` niveau 3, tu as les Blancs

L'ordinateur joue au niveau 3, sans une tour. Ta partie est gagnée d'avance : à toi de ne rien lui rendre. Pas de pendule, et tu peux reprendre un coup.

Gagné : Boss battu. Tu sais gagner une partie gagnée.

# Badges proposés
- **Rien ne m'échappe** : Finir les leçons du chapitre 25 : Échecs, prises, menaces (médaille argent : un fou et une liste cochée)
- **Tout calculé** : Finir les leçons du chapitre 26 : Calculer (médaille argent : un cavalier et des branches)
- **Sans trembler** : Finir les leçons du chapitre 27 : Gagner une partie gagnée (médaille or : une dame et une ancre)
- **Tête froide** : Finir les leçons des trois chapitres de Penser avant de jouer (médaille or : une tête et des circuits)
