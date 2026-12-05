# Section « Combinaisons », chapitres 36 à 38 : français à relire (05/12/2026)

Chaque position est vérifiée : Stockfish, profondeur 20, tous les coups. Aucune solution n'est une prise.
Le bon coup est écrit « de, vers » : f1f8 veut dire que la pièce va de f1 à f8. Une lettre de plus dit la pièce choisie au bout : e7e8n fait un cavalier, c7c8r une tour.
« Puis » : la suite, coup après coup. Le joueur joue ses coups, l'ordinateur joue les réponses. Un seul coup est accepté à chaque fois, sauf le dernier d'une suite finie par un mat (tout mat est bon) et les autres mats aussi rapides relevés par Stockfish (réponse au QCM 3).

## Section : Combinaisons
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

# Phrases des médailles (comme sur la planche)
- **Cadeau empoisonné** : Tu donnes une pièce pour attirer le roi ou la dame sur la mauvaise case, ou pour couper une ligne.
- **Moulin à vent** : Ta tour tourne devant ton fou, et ton pion devient la pièce qu'il faut, même un cavalier.
- **Longue vue** : Tu vois la combinaison jusqu'au mat, coup après coup, avant de jouer le premier.
- **Magicien** : Toute la section Combinaisons est faite, la plus difficile du chemin.
