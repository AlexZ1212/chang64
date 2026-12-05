/* Section « Combinaisons » d'Apprendre, chapitres 36 a 38 (2026-12-05) :
   proposition a relire par Alexandre, en francais seulement. Rien ici n'est dans
   le site : apres son accord, chaque chapitre devient un fichier de src/chemin/.
   Meme forme que les chapitres publies (src/chemin/LISEZ-MOI.md). Positions de
   nous : chercheur.js (Stockfish contre lui-meme, « partie ») ou composees a la
   main (« main »). Un seul coup accepte partout ; la suite est jouee par le
   joueur, coup apres coup, l'ordinateur jouant les reponses. */
const section = { id: "combinaisons", de: "attirer", titre: "Combinaisons", desc: "Donner une pièce pour attirer ou couper, choisir la bonne promotion, et calculer jusqu'au mat." };
const chapitres = [
  {
    id: "attirer", num: 36, titre: "Attirer et couper",
    desc: "Une pièce donnée attire le roi ou la dame sur la mauvaise case, ou coupe la ligne qui garde une case.",
    etapes: [
      { titre: "Attirer le roi",
        intro: "Ton cavalier pourrait attaquer le roi et la dame en même temps, mais le roi n'est pas sur la bonne case. Donne ta tour avec échec : le roi doit la prendre, et il arrive là où ton cavalier l'attend.",
        exos: [
          { ref: "36.1.1", origine: "main", fen: "6k1/pp4pp/8/6N1/3q4/8/PP4PP/5R1K w - - 0 1", sol: ["f1f8"], suite: ["g8f8", "g5e6", "f8e7", "e6d4"],
            consigne: "Ton cavalier peut aller en e6, mais le roi noir n'est pas en f8. Donne ta tour pour l'y amener.",
            apres: "Le roi a dû prendre ta tour en f8. Ton cavalier donne échec en e6 et attaque la dame d4 : tu la prends.",
            faux: { "g5e6": "Ton cavalier attaque la dame, mais sans échec : elle s'en va. Amène d'abord le roi en f8." } },
          { ref: "36.1.2", origine: "main", fen: "5k2/p4ppp/qp6/3N4/8/2P5/PP3PPP/4R1K1 w - - 0 1", sol: ["e1e8"], suite: ["f8e8", "d5c7", "e8e7", "c7a6"],
            consigne: "En c7, ton cavalier attaquerait la case e8 et la dame a6. Donne ta tour pour amener le roi en e8.",
            apres: "Le roi a pris ta tour en e8. Ton cavalier donne échec en c7 et attaque la dame a6 : tu la prends.",
            faux: { "d5c7": "Ton cavalier attaque la dame, mais sans échec : elle s'en va. Amène d'abord le roi en e8." } },
          { ref: "36.1.3", origine: "main", fen: "3q2k1/pp3pp1/8/2b3N1/4P3/6P1/PPP2P2/1K5R w - - 0 1", sol: ["h1h8"], suite: ["g8h8", "g5f7", "h8h7", "f7d8"],
            consigne: "Cette fois, la bonne case pour le roi est h8. Donne ta tour : ensuite, ton cavalier prend un pion avec échec.",
            apres: "Le roi a pris ta tour en h8. Ton cavalier prend f7 avec échec et attaque la dame d8 : tu la prends.",
            faux: { "g5f7": "Le roi reprend ton cavalier. Amène d'abord le roi en h8." } }
        ] },
      { titre: "Attirer la dame",
        intro: "Même idée avec la dame. Ta tour donne échec sur la dernière rangée, la dame noire est la seule à pouvoir la prendre, et ton cavalier la gagne par une fourchette.",
        exos: [
          { ref: "36.2.1", origine: "main", fen: "7k/pp2q1pp/8/6N1/2n5/8/PP3PPP/2BR2K1 w - - 0 1", sol: ["d1d8"], suite: ["e7d8", "g5f7", "h8g8", "f7d8"],
            consigne: "En f7, ton cavalier attaquerait le roi h8 et la case d8. Donne ta tour en d8 : seule la dame peut la prendre.",
            apres: "La dame a pris ta tour en d8. Ton cavalier donne échec en f7 et attaque la dame : tu la prends.",
            faux: { "g5f7": "La dame prend ton cavalier. Attire-la d'abord en d8." } },
          { ref: "36.2.2", origine: "main", fen: "7k/2q3pp/p7/1p4N1/1P6/P6P/3R2P1/5K2 w - - 0 1", sol: ["d2d8"], suite: ["c7d8", "g5f7", "h8g8", "f7d8"],
            consigne: "Même idée, avec la dame noire en c7. Trouve la case où ta tour l'attire.",
            apres: "La dame a pris ta tour en d8. Ton cavalier donne échec en f7 et attaque la dame : tu la prends.",
            faux: { "g5f7": "La dame prend ton cavalier. Attire-la d'abord en d8." } }
        ] },
      { titre: "Attirer le roi vers le mat",
        intro: "Ta tour se donne sur la colonne h. Le roi la prend, et le voilà dans le coin. Ta dame arrive sur la colonne h avec échec, et le mat suit en h7.",
        exos: [
          { ref: "36.3.1", origine: "main", fen: "5rk1/pp3pp1/8/2q3N1/8/8/PPP4R/1K1Q4 w - - 0 1", sol: ["h2h8"], suite: ["g8h8", "d1h1", "h8g8", "h1h7"], suiteMat: true,
            consigne: "Ton cavalier garde h7. Donne ta tour en h8, puis amène ta dame sur la colonne h.",
            apres: "Le roi a pris ta tour. Ta dame donne échec en h1, le roi revient en g8, et ta dame fait mat en h7, gardée par le cavalier." },
          { ref: "36.3.2", origine: "main", fen: "5rk1/pp3pp1/8/q7/8/3B3R/PPP1Q3/2K5 w - - 0 1", sol: ["h3h8"], suite: ["g8h8", "e2h2", "a5h5", "h2h5", "h8g8", "h5h7"], suiteMat: true,
            consigne: "Ici, c'est ton fou qui garde h7. Donne ta tour en h8, puis ta dame vient sur la colonne h.",
            apres: "La dame noire se met devant la tienne en h5. Tu la prends avec échec, et ta dame fait mat en h7, gardée par le fou." }
        ] },
      { titre: "Couper la route du pion",
        intro: "Ton pion va à dame, mais une tour noire garde la case, de loin, sur la dernière rangée. Mets une pièce entre les deux. Si la tour la prend, ton pion la prend à son tour en faisant dame.",
        exos: [
          { ref: "36.4.1", origine: "main", fen: "r7/4P2p/8/p7/1p6/1kp3P1/6KP/3R4 w - - 0 1", sol: ["d1d8"],
            consigne: "La tour a8 garde e8. Coupe sa route avec ta tour d1.",
            apres: "Ta tour coupe la route de la tour a8. Si elle la prend, ton pion e7 la prend et fait dame.",
            faux: { "e7e8q": "La tour a8 prend ta nouvelle dame. Coupe d'abord sa route." } },
          { ref: "36.4.2", origine: "main", fen: "7r/p1P4p/8/6pk/8/6P1/PK5P/3R4 w - - 0 1", sol: ["d1d8"],
            consigne: "La tour h8 garde c8. Coupe sa route.",
            apres: "Ta tour coupe la route de la tour h8. Si elle la prend, ton pion c7 la prend et fait dame.",
            faux: { "c7c8q": "La tour h8 prend ta nouvelle dame. Coupe d'abord sa route." } }
        ] },
      { titre: "Le fou qui coupe",
        intro: "Même idée avec ton fou. Il se pose sur la dernière rangée, juste à côté de la case de promotion : la tour ne passe plus.",
        exos: [
          { ref: "36.5.1", origine: "main", fen: "1r6/5P2/8/pB4p1/2p5/P6P/1k4K1/8 w - - 0 1", sol: ["b5e8"],
            consigne: "La tour b8 garde f8. Pose ton fou sur sa route.",
            apres: "Ton fou coupe la route de la tour. Si elle le prend, ton pion f7 la prend et fait dame.",
            faux: { "f7f8q": "La tour b8 prend ta nouvelle dame. Coupe d'abord sa route." } },
          { ref: "36.5.2", origine: "main", fen: "6r1/2P5/8/p5B1/1p6/k6P/6PK/8 w - - 0 1", sol: ["g5d8"],
            consigne: "La tour g8 garde c8, et elle attaque ton fou. Pose ton fou sur sa route.",
            apres: "Ton fou coupe la route de la tour. Si elle le prend, ton pion c7 la prend et fait dame.",
            faux: { "c7c8q": "La tour g8 prend ta nouvelle dame. Coupe d'abord sa route." } }
        ] }
    ],
    boss: { fen: "rnbqkb1r/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1", niveau: 4, titre: "Le boss : un cadeau empoisonné",
      intro: "L'ordinateur joue au niveau 4, mais il lui manque un cavalier. Cherche les cases où une pièce donnée attire son roi ou sa dame. Pas de pendule, et tu peux reprendre un coup.",
      gagne: "Boss battu. Tu sais attirer et couper." }
  },
  {
    id: "tourner", num: 37, titre: "Promouvoir et tourner",
    desc: "Faire un cavalier ou une tour au lieu d'une dame, mater avec la dame neuve, et le moulin.",
    etapes: [
      { titre: "Le cavalier qui fait dame",
        intro: "Ton pion arrive au bout. Une dame ne sert à rien ici : un cavalier, lui, donne échec et attaque la dame en même temps.",
        exos: [
          { ref: "37.1.1", origine: "main", fen: "8/pp2P1kp/3q4/8/8/P7/1P5P/7K w - - 0 1", sol: ["e7e8n"], suite: ["g7f7", "e8d6"],
            consigne: "Ton pion e7 peut aller en e8. Choisis la pièce qui donne échec et attaque la dame.",
            apres: "Ton cavalier donne échec en e8 et attaque la dame d6 : tu la prends.",
            faux: { "e7e8q": "Ta dame ne donne pas échec, et la dame noire commence ses échecs. Prends un cavalier." } },
          { ref: "37.1.2", origine: "main", fen: "8/2P1q1pp/1k6/p7/P6P/6P1/7K/8 w - - 0 1", sol: ["c7c8n"], suite: ["b6c7", "c8e7"],
            consigne: "Même idée : la dame noire e7 et le roi b6 sont à un saut de cavalier de c8.",
            apres: "Ton cavalier donne échec en c8 et attaque la dame e7 : tu la prends.",
            faux: { "c7c8q": "Ta dame ne donne pas échec, et la dame noire commence ses échecs. Prends un cavalier." } }
        ] },
      { titre: "La tour plutôt que la dame",
        intro: "Les pions noirs sont bloqués, et le roi noir n'a presque plus de cases. Une dame lui prendrait la dernière : il n'aurait plus aucun coup sans être en échec. C'est pat, et nulle. Une tour lui laisse une case, et le mat suit.",
        exos: [
          { ref: "37.2.1", origine: "main", fen: "8/k1P5/2K5/7p/7P/1p6/1P6/8 w - - 0 1", sol: ["c7c8r"], suite: ["a7a6", "c8a8"], suiteMat: true, pat: ["c7c8q"],
            consigne: "Fais une nouvelle pièce en c8, mais pas une dame : avec elle, c'est pat.",
            apres: "Avec une tour, le roi noir a encore la case a6. Il y va, et ta tour fait mat en a8.",
            faux: { "c7c8q": "Pat : le roi noir n'a plus aucun coup, et il n'est pas en échec. C'est nulle. Prends une tour." } },
          { ref: "37.2.2", origine: "main", fen: "8/5P1k/5K2/p7/P1p5/2P5/8/8 w - - 0 1", sol: ["f7f8r"], suite: ["h7h6", "f8h8"], suiteMat: true, pat: ["f7f8q"],
            consigne: "Même piège dans l'autre coin. Choisis bien ta nouvelle pièce.",
            apres: "Avec une tour, le roi noir a encore la case h6. Il y va, et ta tour fait mat en h8.",
            faux: { "f7f8q": "Pat : le roi noir n'a plus aucun coup, et il n'est pas en échec. C'est nulle. Prends une tour." } }
        ] },
      { titre: "La dame neuve fait mat",
        intro: "Ton pion fait dame avec échec. Ne t'arrête pas là : avec ta nouvelle dame et tes autres pièces, continue les échecs jusqu'au mat.",
        exos: [
          { ref: "37.3.1", origine: "partie", fen: "7k/2P4p/1b6/p3r3/P6P/7R/6P1/5R1K w - - 0 1", sol: ["c7c8q"], suite: ["b6d8", "c8d8", "e5e8", "f1f8", "e8f8", "d8f8"], suiteMat: true,
            consigne: "Fais dame avec échec, puis cherche le mat sur la dernière rangée. Une tour se donne en chemin.",
            apres: "Ta dame prend le fou d8. La tour noire se met devant, ta tour se donne en f8, et quand la tour noire la prend, ta dame fait mat en f8." },
          { ref: "37.3.2", origine: "partie", fen: "8/5Pk1/r6p/p2p4/3N2n1/R3P3/4P1B1/5R1K w - - 0 1", sol: ["f7f8q"], suite: ["g7h7", "f8e7", "h7g6", "e7f7", "g6g5", "d4f3"], suiteMat: true,
            consigne: "Fais dame avec échec, puis pousse le roi noir avec ta dame. Ton cavalier donne le dernier coup.",
            apres: "Ta dame chasse le roi de h7 à g5, et ton cavalier fait mat en f3." }
        ] },
      { titre: "Le moulin",
        intro: "Ta tour donne échec en se mettant devant ton fou, sur la diagonale du roi. Dès qu'elle repart, c'est ton fou qui donne échec : ta tour peut aller où elle veut. C'est l'idée du moulin.",
        exos: [
          { ref: "37.4.1", origine: "main", fen: "5rk1/qpR4p/8/8/8/1P6/PB4PP/7K w - - 0 1", sol: ["c7g7"], suite: ["g8h8", "g7g5", "a7d4", "b2d4", "f8f6", "d4f6"], suiteMat: true,
            consigne: "Mets ta tour devant ton fou, avec échec. Puis fais-la repartir : ton fou donnera échec.",
            apres: "Le roi va en h8. Ta tour repart, ton fou donne échec. La dame noire se met devant, ton fou la prend, la tour noire se met devant à son tour, et ton fou fait mat en f6." },
          { ref: "37.4.2", origine: "main", fen: "q4rk1/1pR4p/8/8/3B4/8/PP4PP/6K1 w - - 0 1", sol: ["c7g7"], suite: ["g8h8", "g7g4", "f8f6", "d4f6"], suiteMat: true,
            consigne: "Même idée, avec ton fou en d4.",
            apres: "Le roi va en h8. Ta tour repart, ton fou donne échec, la tour noire se met devant, et ton fou fait mat en f6." }
        ] },
      { titre: "Un échec, puis la dame",
        intro: "Ton pion est presque au bout, mais une pièce noire le surveille. Un échec d'abord : il gagne le temps qu'il faut, ou il fait partir la pièce qui gêne.",
        exos: [
          { ref: "37.5.1", origine: "partie", fen: "3r4/7p/P2k2p1/5p2/8/8/5PPP/R5K1 w - - 0 1", sol: ["a1d1"], suite: ["d6c7", "d1d8"],
            consigne: "La tour d8 peut revenir arrêter ton pion a6. Donne échec avec ta tour, pour l'échanger.",
            apres: "Le roi s'écarte, et tu prends la tour d8. Si le roi reprend en d8, il est trop loin pour arrêter ton pion a6.",
            faux: { "a6a7": "La tour d8 revient en a8, et ton pion est arrêté. Échange d'abord les tours." } },
          { ref: "37.5.2", origine: "partie", fen: "5k2/2R5/4P1Pp/2p2K2/r3PP2/8/8/8 w - - 0 1", sol: ["e6e7"], suite: ["f8e8", "g6g7", "e8f7", "e7e8q", "f7e8", "g7g8q"], suiteMat: true,
            consigne: "Un échec de ton pion e6 d'abord. Ensuite, tes deux pions vont à dame.",
            apres: "Ton pion donne échec en e7, l'autre avance en g7. Une dame neuve se donne en e8, le roi la prend, et l'autre fait mat en g8." }
        ] }
    ],
    boss: { fen: "rn1qkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1", niveau: 4, titre: "Le boss : le moulin",
      intro: "L'ordinateur joue au niveau 4, mais il lui manque un fou. Quand un pion arrive au bout, choisis bien ta nouvelle pièce. Pas de pendule, et tu peux reprendre un coup.",
      gagne: "Boss battu. Tu sais promouvoir et faire tourner tes pièces." }
  },
  {
    id: "bout", num: 38, titre: "Calculer jusqu'au bout",
    desc: "Trois, quatre, cinq coups de suite, tous forcés, jusqu'au mat : tu les vois avant de jouer le premier.",
    etapes: [
      { titre: "Trois échecs, un mat",
        intro: "Chaque coup est un échec, et le roi noir n'a qu'une ou deux réponses. Avant de jouer, suis la ligne dans ta tête jusqu'au mat.",
        exos: [
          { ref: "38.1.1", origine: "partie", fen: "5Q2/8/np1p2k1/p1p1P3/2P2P2/PK2N3/1P6/8 w - - 0 1", sol: ["f8g8"], suite: ["g6h6", "e3f5", "h6h5", "g8g5"], suiteMat: true,
            consigne: "Mat en trois coups, tous avec échec. Ta dame commence.",
            apres: "Ta dame chasse le roi en h6, ton cavalier le pousse en h5, et ta dame fait mat en g5." },
          { ref: "38.1.2", origine: "partie", fen: "6k1/pp6/2p2p2/3b1Q2/P6p/1P6/6PP/4R2K w - - 0 1", sol: ["f5g6"], suite: ["g8h8", "e1e8", "d5g8", "g6g8"], suiteMat: true,
            consigne: "Mat en trois coups. Ta dame et ta tour travaillent ensemble.",
            apres: "Ta dame pousse le roi en h8, ta tour donne échec en e8, le fou se met devant, et tu fais mat en g8." }
        ] },
      { titre: "La dame et le fou",
        intro: "Ta dame et ton fou chassent le roi ensemble. Quatre coups, tous avec échec.",
        exos: [
          { ref: "38.2.1", origine: "partie", fen: "8/p5kp/2P5/5pPQ/3P3P/2N5/PP5q/R3KBN1 w - - 0 1", sol: ["h5h6"], suite: ["g7f7", "f1c4", "f7e8", "h6e6", "e8f8", "e6f7"], suiteMat: true,
            consigne: "Mat en quatre coups. Ta dame commence, ton fou suit.",
            apres: "Dame en h6, fou en c4, dame en e6, et le mat en f7." },
          { ref: "38.2.2", origine: "partie", fen: "3r2kr/pp6/8/2p5/3B4/P1N3Pp/1P1Qb2P/1B1R2K1 w - - 0 1", sol: ["d2g5"], suite: ["g8f7", "g5g6", "f7e7", "d4f6", "e7f8", "d1d8"], suiteMat: true,
            consigne: "Mat en quatre coups. Ta dame donne deux échecs, puis ton fou. Ta tour finit.",
            apres: "Dame en g5 puis en g6, ton fou donne échec en f6, et ta tour prend la tour d8 : mat." }
        ] },
      { titre: "Le roi chassé",
        intro: "Le roi noir croit s'échapper vers le bord. Chaque échec lui prend une case, jusqu'à ce qu'il n'en reste plus.",
        exos: [
          { ref: "38.3.1", origine: "partie", fen: "4k1r1/1p5R/pn4p1/8/2b1PQBq/1P6/P4P1P/6K1 w - - 0 1", sol: ["f4e5"], suite: ["e8f8", "e5b8", "b6c8", "b8c8", "h4d8", "c8d8"], suiteMat: true,
            consigne: "Mat en quatre coups avec ta dame. Ta tour h7 garde la septième rangée.",
            apres: "Ta dame donne échec en e5 puis en b8, prend le cavalier c8, puis la dame d8 : mat." },
          { ref: "38.3.2", origine: "partie", fen: "6R1/p2k4/8/1p3p1p/1N1P4/rB6/P4P1P/2R2K2 w - - 0 1", sol: ["g8g7"], suite: ["d7d8", "b4c6", "d8e8", "c1e1", "e8f8", "g7g8"], suiteMat: true,
            consigne: "Mat en quatre coups. Tes deux tours et ton cavalier donnent chacun un échec.",
            apres: "Tour en g7, cavalier en c6, l'autre tour en e1, et la tour g7 fait mat en g8." }
        ] },
      { titre: "Prendre en chemin",
        intro: "Au milieu de la ligne, un coup prend une pièce, avec échec. Une prise ne veut pas dire que c'est fini : compte bien jusqu'au mat.",
        exos: [
          { ref: "38.4.1", origine: "partie", fen: "3r1k2/qpnr4/8/3p2R1/Pp3p2/1P3P2/2P5/1K5Q w - - 0 1", sol: ["h1h6"], suite: ["d7g7", "h6g7", "f8e8", "g5e5", "c7e6", "e5e6"], suiteMat: true,
            consigne: "Mat en quatre coups. Ta dame commence par un échec en h6.",
            apres: "La tour noire se met devant en g7, ta dame la prend avec échec. Ta tour donne échec en e5, le cavalier se met devant, et ta tour le prend : mat." },
          { ref: "38.4.2", origine: "partie", fen: "r3kr2/p1n5/1p2p3/6B1/q6P/P2Q3N/1PP2P2/2KRR3 w - - 0 1", sol: ["d3g6"], suite: ["f8f7", "g6g8", "f7f8", "e1e6", "c7e6", "g8e6"], suiteMat: true,
            consigne: "Mat en quatre coups. Ta dame donne deux échecs, puis ta tour se donne en e6.",
            apres: "La tour noire se met deux fois devant ta dame. Ta tour prend e6, le cavalier la reprend, et ta dame fait mat en e6." }
        ] },
      { titre: "Jusqu'au mat",
        intro: "Les plus longues : quatre et cinq coups. Si un coup ne fait pas échec, l'adversaire a le temps de se défendre. Cherche toujours l'échec d'abord.",
        exos: [
          { ref: "38.5.1", origine: "partie", fen: "5R2/8/4N2k/pr4p1/3p4/P1nPb2P/6P1/5R1K w - - 0 1", sol: ["f1f6"], suite: ["h6h7", "f8f7", "h7h8", "f6h6", "h8g8", "f7f8"], suiteMat: true,
            consigne: "Mat en quatre coups avec tes deux tours. Ton cavalier e6 garde des cases autour du roi.",
            apres: "Tes tours donnent échec l'une après l'autre, en f6, f7 et h6, puis la tour f7 fait mat en f8." },
          { ref: "38.5.2", origine: "partie", fen: "1k2b3/8/1p2r3/2p2p1p/P2Q1P2/1P1K3p/7P/6R1 w - - 0 1", sol: ["d4d8"], suite: ["b8a7", "g1g7", "e6e7", "g7e7", "e8d7", "e7d7", "a7a6", "d8a8"], suiteMat: true,
            consigne: "Mat en cinq coups. Ta dame commence, ta tour la rejoint sur la septième rangée.",
            apres: "Dame en d8, tour en g7, puis ta tour prend tout ce qui se met devant, et ta dame fait mat en a8." }
        ] }
    ],
    boss: { fen: "rnbqkbnr/ppppppp1/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1", niveau: 4, titre: "Le boss : jusqu'au bout",
      intro: "L'ordinateur joue au niveau 4, avec un pion de moins. Avant chaque échec, regarde où le roi peut aller. Pas de pendule, et tu peux reprendre un coup.",
      gagne: "Boss battu. Tu calcules jusqu'au bout." }
  }
];
const badges = [
  { id: "ch_attirer", titre: "Cadeau empoisonné", cond: "Finir les leçons du chapitre 36 : Attirer et couper", dessin: "une tour et un cadeau", metal: "argent" },
  { id: "ch_tourner", titre: "Moulin à vent", cond: "Finir les leçons du chapitre 37 : Promouvoir et tourner", dessin: "une tour et des pales", metal: "or" },
  { id: "ch_bout", titre: "Longue vue", cond: "Finir les leçons du chapitre 38 : Calculer jusqu'au bout", dessin: "un fou et des jumelles", metal: "or" },
  { id: "combinaisons_fini", titre: "Magicien", cond: "Finir les leçons des trois chapitres de Combinaisons", dessin: "un cavalier et une baguette", metal: "or" }
];
module.exports = { section, chapitres, badges };
