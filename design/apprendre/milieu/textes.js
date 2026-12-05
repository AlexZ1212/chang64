/* Section « Milieu de partie » d'Apprendre, chapitres 28 a 31 (2026-12-05) :
   proposition a relire par Alexandre, en francais seulement. Rien ici n'est dans
   le site : apres son accord, chaque chapitre devient un fichier de src/chemin/.
   Meme forme que les chapitres publies (src/chemin/LISEZ-MOI.md). Positions de
   nous : chercheur.js (Stockfish contre lui-meme, depuis des debuts connus) ou
   composees a la main. Notees comme en Strategie : « aussi » = les coups a 0,3 pion
   du meilleur, acceptes ; tout autre coup qui se joue donne « il y a mieux ». */
const FAUX_MIEUX = "Ce coup se joue, mais il y a mieux.";
const section = { id: "milieu", de: "attaque", titre: "Milieu de partie", desc: "Attaquer le roi, choisir tes meilleures pièces, viser les points faibles, et gêner les plans de l'adversaire." };
const chapitres = [
  {
    id: "attaque", num: 28, titre: "Attaquer le roi",
    desc: "Le roi adverse a roqué : amène tes pièces près de lui, lance tes pions, et chasse ses défenseurs.",
    etapes: [
      { titre: "Une pièce de plus vers le roi",
        intro: "Pour attaquer un roi qui a roqué, il faut plus de pièces près de lui que de défenseurs. Rien à prendre ? Amène une pièce de plus, qui vise les cases autour de son roi.",
        exos: [
          { ref: "28.1.1", fen: "r1b2rk1/1p3p1p/p3p1p1/q2n4/2B5/2P1BP2/P1PQ2PP/2KRR3 w - - 0 1", sol: ["e3d4"], aussi: [],
            consigne: "Le pion noir g7 a avancé en g6, et les Noirs n'ont plus de fou sur les cases noires. Mets ton fou sur la grande diagonale qui mène à g7.",
            apres: "Ton fou vise g7. Si les Noirs ne font rien, ta dame vient en h6, puis fait mat en g7.",
            idee: "L'idée de la leçon : le fou en d4, sur la diagonale de g7.",
            mieux: "Cherche la case de la grande diagonale, celle de a1 à h8, d'où ton fou vise g7." },
          { ref: "28.1.2", fen: "r1bq1rk1/5pbp/p1np4/1p1N1P2/4p3/N1P2Q2/PP3PPP/R3KB1R w - - 0 1", sol: ["f3h5"], aussi: ["f3g4", "f3f4"],
            consigne: "Le pion e4 attaque ta dame. Retire-la, mais vers le roi noir.",
            apres: "Ta dame est tout près du roi noir, et elle attaque le pion h7.",
            idee: "L'idée de la leçon : la dame en h5, près du roi.",
            mieux: "Cherche la case la plus proche du roi noir où ta dame ne peut pas être prise." },
          { ref: "28.1.3", fen: "r3r1k1/p4p1p/1p2q3/2p5/3PnB1P/4PQ2/P5P1/3R1RK1 w - - 0 1", sol: ["f4e5"], aussi: [],
            consigne: "Le roi noir n'a plus de pion en g7. Amène ton fou sur la grande diagonale, sur une case que ton pion défend.",
            apres: "Ton fou vise g7 et f6, tout près du roi, et ton pion d4 le défend.",
            idee: "L'idée de la leçon : le fou en e5, sur la diagonale de g7.",
            mieux: "Cherche la case de la grande diagonale que ton pion d4 défend." }
        ] },
      { titre: "La tour passe par devant",
        intro: "Une tour derrière ses pions ne voit pas le roi adverse. Fais-la monter sur une rangée libre : de là, elle peut glisser vers son roi.",
        exos: [
          { ref: "28.2.1", fen: "2r2rk1/p4p2/bpn4p/3N3n/7q/P7/1PB2PP1/2RQR1K1 w - - 0 1", sol: ["e1e4"], aussi: [],
            consigne: "Ta tour e1 est loin du roi noir. Fais-la monter sur la 4e rangée, en attaquant la dame noire.",
            apres: "Ta tour attaque la dame. Ensuite, elle peut glisser en g4 et donner échec au roi noir.",
            idee: "L'idée de la leçon : la tour en e4, sur la 4e rangée.",
            mieux: "Cherche la case de la colonne e d'où ta tour attaque la dame h4." },
          { ref: "28.2.2", fen: "rb3rk1/pp1n1ppp/5n2/8/Q2R4/2N1PN1q/PP2BP2/R1B3K1 w - - 0 1", sol: ["d4h4"], aussi: [],
            consigne: "Ta tour d4 est sur une rangée libre. Fais-la glisser vers le roi noir, en attaquant la dame.",
            apres: "Ta tour chasse la dame noire, et elle vise h7, à côté du roi.",
            idee: "L'idée de la leçon : la tour glisse en h4.",
            mieux: "Ta tour peut aller jusqu'au bord de l'échiquier sur sa rangée." }
        ] },
      { titre: "Les pions à l'assaut",
        intro: "Quand les rois ont roqué de côtés opposés, tes pions peuvent avancer sans découvrir ton roi. Pousse celui qui attaque un pion devant son roi : une colonne va s'ouvrir.",
        exos: [
          { ref: "28.3.1", fen: "r2q1rk1/1b2pp1p/p2p1npQ/1p2n3/4P1PP/1PN2P2/P1P1N3/2KR1B1R w - - 0 1", sol: ["h4h5"], aussi: ["h6e3"],
            consigne: "Ton roi est en c1, le roi noir en g8. Pousse le pion qui attaque g6, avec ta tour derrière lui.",
            apres: "Ton pion attaque g6, et ta tour h1 est déjà derrière lui, prête à se servir de la colonne h.",
            idee: "L'idée de la leçon : h5, pour ouvrir la colonne h.",
            mieux: "Cherche le pion qui peut attaquer le pion g6." },
          { ref: "28.3.2", fen: "2rq1rk1/p2bppb1/3p1np1/1p2n3/3NP1pP/2N1BP2/PPPQB3/1K4RR w - - 0 1", sol: ["h4h5"], aussi: [],
            consigne: "Les rois ont roqué de côtés opposés, et tes deux tours sont sur les colonnes g et h. Lance le pion qui attaque g6.",
            apres: "Ton pion attaque g6, et tes tours attendent derrière que les colonnes s'ouvrent.",
            idee: "L'idée de la leçon : h5, contre le pion g6.",
            mieux: "Cherche le pion qui peut attaquer le pion g6." }
        ] },
      { titre: "Chasser le défenseur",
        intro: "Le cavalier f6 est souvent le meilleur défenseur du roi : il garde h7, et il bloque tes pièces. Avance un pion qui l'attaque : il doit partir, et son roi est moins bien gardé.",
        exos: [
          { ref: "28.4.1", fen: "r1r3k1/1p2ppbp/4qnp1/3p4/p2PP1P1/4BP2/PP1Q3P/1K1R1B1R w - - 0 1", sol: ["e4e5"], aussi: [],
            consigne: "Le cavalier f6 garde le roi noir. Avance un pion qui l'attaque.",
            apres: "Le cavalier est attaqué par un pion. S'il part, il ne garde plus h7. Ton pion e5 est défendu par d4.",
            idee: "L'idée de la leçon : e5, pour chasser le cavalier f6.",
            mieux: "Cherche le pion qui attaque le cavalier f6, sur une case défendue par un autre pion." },
          { ref: "28.4.2", fen: "r1b1qrk1/2Bn1pp1/p3pn1p/1p6/2pP2PP/4PN2/PPQ2P2/2KR1B1R w - - 0 1", sol: ["g4g5"], aussi: [],
            consigne: "Les rois ont roqué de côtés opposés. Le cavalier f6 garde le roi noir : chasse-le avec un pion.",
            apres: "Ton pion attaque le cavalier f6 et le pion h6. Si h6 le prend, ta tour h1 trouve une colonne ouverte.",
            idee: "L'idée de la leçon : g5, pour chasser le cavalier f6.",
            mieux: "Cherche le pion qui attaque le cavalier f6." }
        ] },
      { titre: "La case près du roi",
        intro: "Quand un pion devant le roi a disparu ou avancé, il laisse des cases qu'aucun pion ne garde plus. Installe une pièce sur l'une d'elles, tout près du roi.",
        exos: [
          { ref: "28.5.1", fen: "4rrk1/2q2p1p/1pb1p1n1/p5B1/3P4/P1P1R2Q/B4PP1/4R1K1 w - - 0 1", sol: ["h3h6"], aussi: [],
            consigne: "Le roi noir n'a plus de pion g. Mets ta dame tout près de lui, sur une case qu'aucun pion noir ne peut attaquer.",
            apres: "Ta dame est en h6, et aucun pion noir ne pourra la chasser. Ton fou g5 peut venir en f6.",
            idee: "L'idée de la leçon : la dame en h6.",
            mieux: "Cherche la case de la colonne h, tout près du roi, où ta dame est à l'abri." },
          { ref: "28.5.2", fen: "6k1/3q2p1/1pn1Np1p/3p4/p2P2Q1/P6P/1Pr2PP1/4R1K1 w - - 0 1", sol: ["g4g6"], aussi: ["e6g5"],
            consigne: "Les pions f6 et h6 ont avancé : plus aucun pion noir ne garde g6. Mets ta dame sur cette case.",
            apres: "Ta dame est tout près du roi noir, et aucun pion ne pourra la chasser. Avec ton cavalier, elle vise g7.",
            idee: "L'idée de la leçon : la dame en g6.",
            mieux: "Cherche la case devant le roi qu'aucun pion noir ne garde." }
        ] }
    ],
    boss: { fen: "rnbqkb1r/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1", niveau: 4, titre: "Le boss : à l'assaut",
      intro: "L'ordinateur joue au niveau 4, mais il commence sans son cavalier g8 : son roi aura un défenseur de moins. Roque, amène tes pièces, et attaque.",
      gagne: "Boss battu. Tu as su attaquer un roi moins bien défendu." }
  },
  /* Chapitres 29 a 31 : plan complet, mais seulement les positions deja trouvees.
     Les lecons sans exercice sont a composer apres les reponses d'Alexandre (QCM 2). */
  {
    id: "bonnespieces", num: 29, titre: "Bonnes et mauvaises pièces",
    desc: "Une pièce est bonne quand elle a de la place et qu'aucun pion ne peut la chasser. Installe les tiennes, et enferme celles de l'adversaire.",
    etapes: [
      { titre: "La case qu'aucun pion ne chasse",
        intro: "Un cavalier est très fort sur une case qu'aucun pion adverse ne peut attaquer, ni maintenant ni plus tard. Trouve cette case, et installe-le.",
        exos: [
          { ref: "29.1.1", fen: "r1b1kb1r/5ppp/p1np1q2/1p2p3/4P3/N1N5/PPP2PPP/R2QKB1R w - - 0 1", sol: ["c3d5"], aussi: [],
            consigne: "Les Noirs n'ont plus de pion c, et leur pion e est déjà en e5. Ton cavalier c3 a une case au centre qu'aucun pion noir ne pourra attaquer. Trouve-la.",
            apres: "Ton cavalier est en d5, et aucun pion noir ne pourra l'en chasser. En plus, il attaque la dame f6.",
            idee: "L'idée de la leçon : le cavalier en d5.",
            mieux: "Cherche la case juste devant le pion noir d6." },
          { ref: "29.1.2", fen: "r4rk1/4np2/q1p1pb2/P2p3p/Q2P2p1/PN1PP3/5PPP/RN2K2R w - - 0 1", sol: ["b3c5"], aussi: [],
            consigne: "Les Noirs n'ont plus de pion b, et leur pion d est en d5. Installe ton cavalier b3 sur la case que ton pion d4 défend.",
            apres: "En c5, ton cavalier est défendu par ton pion d4, et aucun pion noir ne peut le chasser. Il attaque la dame a6.",
            idee: "L'idée de la leçon : le cavalier en c5.",
            mieux: "Cherche la case où ton pion d4 défend ton cavalier." },
          { ref: "29.1.3", fen: "5nk1/pp4pp/2p1p3/3p4/3P2N1/2P5/PP3PPP/6K1 w - - 0 1", sol: ["g4e5"], aussi: [],
            consigne: "Les Noirs n'ont plus de pion f. Installe ton cavalier sur la case que ton pion d4 défend, et qu'aucun pion noir ne peut attaquer.",
            apres: "En e5, ton cavalier est défendu par d4, et aucun pion noir ne pourra l'en chasser. Il attaque le pion c6.",
            idee: "L'idée de la leçon : le cavalier en e5.",
            mieux: "Cherche la case devant le pion noir e6 que ton pion d4 défend." }
        ] },
      { titre: "Le fou gêné par ses pions",
        intro: "Un fou dont les pions sont sur des cases de sa couleur a peu de place : c'est un mauvais fou. Mets tes pions sur l'autre couleur, pour lui ouvrir des lignes.",
        exos: [
          { ref: "29.2.1", fen: "r4nk1/ppp2p1p/3p2p1/3Pp3/2P1P3/2R5/PP2BPPP/6K1 w - - 0 1", sol: ["c4c5"], aussi: [],
            consigne: "Ton fou e2 va sur les cases blanches, comme tes pions c4, d5 et e4 : ils lui bouchent la route. Pousse un de ces pions sur une case noire.",
            apres: "Ton pion c5 attaque d6, et la case c4 est libre : ton fou peut sortir par là.",
            idee: "L'idée de la leçon : c5, pour libérer ton fou.",
            mieux: "Cherche le pion qui, en avançant, libère une case pour ton fou." },
          { ref: "29.2.2", fen: "1r4kn/ppp2p1p/3p2p1/3Pp3/2P1P3/8/PPR1BPPP/6K1 w - - 0 1", sol: ["c4c5"], aussi: [],
            consigne: "Tes pions c4, d5 et e4 sont sur des cases blanches, comme ton fou e2. Avance un pion pour donner de la place à ton fou.",
            apres: "Ton pion c5 attaque d6. Ta tour c2 le soutient, et ton fou peut sortir par c4.",
            idee: "L'idée de la leçon : c5, pour libérer ton fou.",
            mieux: "Cherche le pion qui, en avançant, libère une case pour ton fou." }
        ] },
      { titre: "Le fou sort de sa chaîne",
        intro: "Si ton fou est coincé derrière ses pions, fais-le passer devant eux, sur une diagonale libre.",
        exos: [
          { ref: "29.3.1", fen: "6k1/pppb1ppp/4p3/3pPn2/3P4/2P5/PP3PPP/2B2NK1 w - - 0 1", sol: ["c1g5"], aussi: [],
            consigne: "Ton fou c1 va sur les cases noires, comme tes pions c3, d4 et e5. Fais-le passer devant ses pions, sur une case où il a de la place.",
            apres: "En g5, ton fou est devant ses pions, et il voit jusqu'en d8.",
            idee: "L'idée de la leçon : le fou en g5, devant ses pions.",
            mieux: "Cherche la case de la diagonale c1-h6 la plus avancée, où ton fou ne peut pas être pris." },
          { ref: "29.3.2", fen: "2r3k1/ppp2ppp/4p3/3pP2n/3P4/2P5/PP2RPPP/4B1K1 w - - 0 1", sol: ["e1d2"], aussi: [],
            consigne: "Ton fou e1 est derrière tes pions c3, d4 et e5, sur des cases noires comme lui. Mets-le sur la diagonale libre qui mène à h6.",
            apres: "En d2, ton fou voit la diagonale jusqu'en h6.",
            idee: "L'idée de la leçon : le fou sur la diagonale c1-h6.",
            mieux: "Cherche la case d'où ton fou voit jusqu'en h6." }
        ] },
      { titre: "Enfermer une pièce adverse",
        intro: "Une pièce qui n'a plus aucune case libre est en danger. Ferme sa dernière sortie, souvent avec un pion.",
        exos: [
          { ref: "29.4.1", fen: "3r2k1/5p2/7p/8/2Np2p1/3P4/2P2PPb/4RK2 w - - 0 1", sol: ["g2g3"], aussi: [],
            consigne: "Le fou noir h2 est venu tout près de ton roi. Avance un pion pour lui fermer la sortie.",
            apres: "Le fou h2 ne peut plus sortir : ton roi garde g1, et ton pion f2 défend g3. Ton roi va venir le prendre.",
            idee: "L'idée de la leçon : g3, pour enfermer le fou.",
            mieux: "Cherche le pion qui ferme la diagonale du fou h2." },
          { ref: "29.4.2", fen: "4B1k1/ppp2ppp/8/6r1/7b/8/PPP1RPPP/6K1 w - - 0 1", sol: ["g2g3"], aussi: [],
            consigne: "Le fou noir h4 est presque enfermé : sa seule case libre, g3, est gardée par tes pions. Attaque-le avec un pion.",
            apres: "Ton pion g3 attaque le fou, qui ne peut aller nulle part. S'il prend ton pion, tu le reprends.",
            idee: "L'idée de la leçon : g3, contre le fou enfermé.",
            mieux: "Cherche le pion qui peut attaquer le fou h4." }
        ] },
      { titre: "Le roi devient une bonne pièce",
        intro: "Quand les dames ont quitté l'échiquier, ton roi ne craint plus grand-chose. Avance-le vers le centre : il devient une pièce de plus.",
        exos: [
          { ref: "29.5.1", fen: "6k1/p3bppp/1p6/8/3B4/1P6/P4PPP/6K1 w - - 0 1", sol: ["g1f1"], aussi: [],
            consigne: "Il ne reste qu'un fou de chaque côté. Ton roi ne craint plus les échecs : rapproche-le du centre.",
            apres: "Ton roi part vers le centre. De là, il pourra aider tes pions et ton fou.",
            idee: "L'idée de la leçon : le roi vers le centre.",
            mieux: "Cherche le coup de roi qui le rapproche du centre." },
          { ref: "29.5.2", fen: "n5k1/p4ppp/1p6/8/8/1PN5/P4PPP/6K1 w - - 0 1", sol: ["g1f1"], aussi: [],
            consigne: "Il ne reste qu'un cavalier de chaque côté. Avant de bouger ton cavalier, rapproche ton roi du centre.",
            apres: "Ton roi part vers le centre, où il sera plus utile que dans son coin.",
            idee: "L'idée de la leçon : le roi vers le centre.",
            mieux: "Cherche le coup de roi qui le rapproche du centre." }
        ] }
    ],
    boss: { fen: "r1b1k2r/2q2pbp/1pp3p1/p1p1p3/P1N1PPn1/3PB3/1PPN2PP/R2Q1RK1 w - - 0 1", niveau: 2, titre: "Le boss : les bonnes pièces",
      intro: "Une partie déjà commencée, contre l'ordinateur au niveau 2. Mets tes pièces sur des cases où aucun pion ne les chasse, chasse les siennes, et gagne.",
      gagne: "Boss battu. Tes pièces valaient mieux que les siennes." }
  },
  {
    id: "faiblesses", num: 30, titre: "Les faiblesses",
    desc: "Un pion qu'aucun autre pion ne peut défendre est une cible. Vise-le, bloque-le, et crée des faiblesses chez l'adversaire.",
    etapes: [
      { titre: "Le pion tout seul", intro: "Un pion sans voisin sur les colonnes d'à côté s'appelle un pion isolé. Aucun pion ne peut le défendre : attaque-le avec une pièce de plus.",
        exos: [
          { ref: "30.1.1", fen: "6k1/pp2rppp/8/2Np2n1/8/4P3/PP3PPP/R5K1 w - - 0 1", sol: ["a1d1"], aussi: [],
            consigne: "Le pion d5 n'a aucun voisin sur les colonnes c et e : aucun pion ne pourra le défendre. Attaque-le avec ta tour.",
            apres: "Ta tour attaque d5. Pour le garder, les Noirs devront le défendre avec une pièce.",
            idee: "L'idée de la leçon : la tour contre le pion isolé.",
            mieux: "Mets ta tour sur la colonne du pion isolé." },
          { ref: "30.1.2", fen: "5nk1/pp3ppp/8/3p1r2/5N2/4P3/PP2RPPP/6K1 w - - 0 1", sol: ["e2d2"], aussi: [],
            consigne: "Ton cavalier attaque le pion isolé d5, et la tour f5 le défend. Ajoute une pièce contre lui.",
            apres: "Deux de tes pièces attaquent d5, une seule le défend.",
            idee: "L'idée de la leçon : une pièce de plus contre d5.",
            mieux: "Cherche la pièce qui peut viser d5 en un coup." },
          { ref: "30.1.3", fen: "6k1/pp3ppp/3r4/2np3B/8/4P3/PP1R1PPP/6K1 w - - 0 1", sol: ["h5f3"], aussi: [],
            consigne: "Ta tour attaque le pion isolé d5, et la tour d6 le défend. Amène ton fou contre lui.",
            apres: "Ta tour et ton fou attaquent d5, une seule pièce le défend.",
            idee: "L'idée de la leçon : une pièce de plus contre d5.",
            mieux: "Cherche la case d'où ton fou vise d5." }
        ] },
      { titre: "Bloquer le pion isolé", intro: "Juste devant un pion isolé, il y a une case qu'aucun pion adverse ne garde. Mets-y une pièce : le pion ne peut plus avancer.",
        exos: [
          { ref: "30.2.1", fen: "6k1/pp3ppp/n7/3p4/6r1/4PN2/PP3PPP/1R4K1 w - - 0 1", sol: ["f3d4"], aussi: [],
            consigne: "Juste devant le pion isolé d5, la case d4 est à toi : aucun pion noir ne peut l'attaquer. Mets-y ton cavalier.",
            apres: "Ton cavalier bloque le pion d5, et ton pion e3 le défend.",
            idee: "L'idée de la leçon : une pièce en d4, devant le pion isolé.",
            mieux: "Cherche la case juste devant le pion d5." },
          { ref: "30.2.2", fen: "6k1/pp1n1ppp/8/3p4/N6b/2B1P3/PP3PPP/6K1 w - - 0 1", sol: ["c3d4"], aussi: [],
            consigne: "Mets ton fou sur la case juste devant le pion isolé d5.",
            apres: "Ton fou bloque d5. Aucun pion noir ne pourra le chasser, et ton pion e3 le défend.",
            idee: "L'idée de la leçon : une pièce en d4, devant le pion isolé.",
            mieux: "Cherche la case juste devant le pion d5." }
        ] },
      { titre: "Les pions doublés", intro: "Deux pions l'un derrière l'autre sur la même colonne se défendent mal. Vise celui de devant.",
        exos: [
          { ref: "30.3.1", fen: "r5k1/p1p2ppp/2p1p3/1n4B1/3P4/4P3/PP3PPP/4R1K1 w - - 0 1", sol: ["e1c1"], aussi: [],
            consigne: "Les Noirs ont deux pions sur la colonne c, l'un derrière l'autre. Celui de derrière ne peut pas défendre celui de devant. Attaque c6 avec ta tour.",
            apres: "Ta tour attaque c6, et le pion c7 ne peut pas le défendre.",
            idee: "L'idée de la leçon : la tour contre le pion c6.",
            mieux: "Mets ta tour sur la colonne des pions doublés." },
          { ref: "30.3.2", fen: "2n3k1/p1p2ppp/2p1p3/7r/3P2N1/4PR2/PP3PPP/6K1 w - - 0 1", sol: ["g4e5"], aussi: [],
            consigne: "Les pions c6 et c7 sont l'un derrière l'autre. Mets ton cavalier sur une case d'où il attaque c6, et où ton pion d4 le défend.",
            apres: "Ton cavalier attaque c6 et f7, et ton pion d4 le défend.",
            idee: "L'idée de la leçon : le cavalier contre le pion c6.",
            mieux: "Cherche la case que ton pion d4 défend, d'où le cavalier attaque c6." }
        ] },
      { titre: "Le pion resté en arrière", intro: "Un pion que ses voisins ont laissé derrière ne peut plus être défendu par eux. Attaque-le avec tes pièces.",
        exos: [
          { ref: "30.4.1", fen: "5nk1/pp3ppp/3p4/4p3/4P2N/8/PPP2PPP/6K1 w - - 0 1", sol: ["h4f5"], aussi: [],
            consigne: "Le pion e5 est parti devant, et le pion d6 est resté en arrière : plus aucun pion ne peut le défendre. Attaque-le avec ton cavalier.",
            apres: "Ton cavalier attaque d6, et aucun pion noir ne peut le défendre.",
            idee: "L'idée de la leçon : le cavalier contre le pion d6.",
            mieux: "Cherche la case d'où ton cavalier attaque d6." },
          { ref: "30.4.2", fen: "6k1/pp3ppp/3p4/4p3/4P1n1/8/PPPN1PPP/6K1 w - - 0 1", sol: ["d2c4"], aussi: [],
            consigne: "Le pion d6 est resté derrière le pion e5. Attaque-le avec ton cavalier.",
            apres: "Ton cavalier attaque d6, et aucun pion noir ne peut le défendre.",
            idee: "L'idée de la leçon : le cavalier contre le pion d6.",
            mieux: "Cherche la case d'où ton cavalier attaque d6." }
        ] },
      { titre: "Créer une faiblesse", intro: "Pas de faiblesse chez l'adversaire ? Avance un pion contre les siens pour en créer une.",
        exos: [
          { ref: "30.5.1", fen: "5rk1/pp3ppp/2p4n/3p4/1P1P4/1B2P3/PR3PPP/6K1 w - - 0 1", sol: ["b4b5"], aussi: [],
            consigne: "Les pions noirs se tiennent bien. Pousse ton pion b4 contre le pion c6.",
            apres: "Ton pion attaque c6. Si c6 le prend, le pion d5 n'aura plus de voisin : il sera isolé.",
            idee: "L'idée de la leçon : b5, contre le pion c6.",
            mieux: "Cherche le pion qui peut attaquer le pion c6." },
          { ref: "30.5.2", fen: "3r2k1/pp3ppp/2p5/3p4/BP1P4/1R2P3/P1n2PPP/6K1 w - - 0 1", sol: ["b4b5"], aussi: [],
            consigne: "Avance un pion contre le pion c6, pour casser la chaîne des pions noirs.",
            apres: "Ton pion attaque c6. Si c6 le prend, le pion d5 sera isolé.",
            idee: "L'idée de la leçon : b5, contre le pion c6.",
            mieux: "Cherche le pion qui peut attaquer le pion c6." }
        ] }
    ],
    boss: { fen: "4rr2/5pbk/p2p1q2/1p1P1p1p/5Q1P/P1P2P2/1P6/1K1R1BR1 w - - 0 1", niveau: 3, titre: "Le boss : les points faibles",
      intro: "Une partie déjà commencée, contre l'ordinateur au niveau 3. Ses pions f7 et f5 sont doublés, et ses pions d6 et h5 n'ont pas de voisin : vise-les, et gagne.",
      gagne: "Boss battu. Tu as su viser ses points faibles." }
  },
  {
    id: "prophylaxie", num: 31, titre: "Gêner ses plans",
    desc: "Avant de jouer, demande-toi ce que l'adversaire veut faire, et empêche-le. Parfois, c'est lui qui n'a plus aucun bon coup.",
    etapes: [
      { titre: "Que veut-il jouer ?",
        intro: "Avant de jouer, imagine que c'est à l'adversaire. Quel coup ferait-il ? Si ce coup est dangereux, empêche-le d'abord.",
        exos: [
          { ref: "31.1.1", fen: "r1b2k1r/p1p2p2/5n1p/1B1pq1p1/8/2N5/PPP3PP/R2Q1RK1 w - - 0 1", sol: ["d1f3"], aussi: [],
            consigne: "Si c'était aux Noirs, leur cavalier sauterait en g4, et leur dame ferait mat en h2. Empêche ce saut avec ta dame.",
            apres: "Ta dame garde g4 : le cavalier ne peut plus y aller. Elle attaque aussi le cavalier f6 et le pion d5.",
            idee: "L'idée de la leçon : la dame en f3, qui garde g4.",
            mieux: "Cherche la case d'où ta dame garde g4 et attaque aussi le cavalier f6." },
          { ref: "31.1.2", fen: "4r2k/p3Nnr1/Pp4pp/2pP4/2P2P1P/8/8/4RRK1 w - - 0 1", sol: ["e1e6"], aussi: [],
            consigne: "Si c'était aux Noirs, leur cavalier f7 viendrait en d6, juste devant ton pion d5. Mets ta tour sur une case d'où elle garde d6.",
            apres: "Ta tour garde d6 : si le cavalier y vient, tu le prends. Elle attaque aussi les pions b6 et g6.",
            idee: "L'idée de la leçon : la tour en e6, qui garde d6.",
            mieux: "Cherche la case de la colonne e d'où ta tour garde d6." },
          { ref: "31.1.3", fen: "6k1/pp2nppp/2p4r/8/5R2/2P2N2/PP3PPP/6K1 w - - 0 1", sol: ["f4d4"], aussi: [],
            consigne: "Si c'était aux Noirs, leur tour viendrait en d6, sur la colonne ouverte. Prends cette colonne avant elle.",
            apres: "Ta tour tient la colonne d : si la tour noire vient en d6, tu la prends.",
            idee: "L'idée de la leçon : la tour en d4, sur la colonne ouverte.",
            mieux: "Cherche la case de la colonne d où ta tour arrive en un coup." }
        ] },
      { titre: "Arrêter la poussée",
        intro: "Un pion adverse veut avancer pour chasser ta pièce ? Empêche-le : bloque-le avec un pion, ou garde la case où il veut aller.",
        exos: [
          { ref: "31.2.1", fen: "r1bq1rk1/pp2b3/n1pp1n2/3P1ppp/2P1p3/1PN1P1N1/P4PPP/R1BQKB1R w - - 0 1", sol: ["h2h4"], aussi: [],
            consigne: "Si c'était aux Noirs, leur pion h5 avancerait en h4 pour chasser ton cavalier g3. Bloque-le.",
            apres: "Ton pion h4 bloque le pion h5, et il attaque le pion g5.",
            idee: "L'idée de la leçon : h4, devant le pion h5.",
            mieux: "Cherche le pion qui peut se mettre juste devant le pion h5." },
          { ref: "31.2.2", fen: "6k1/pp1r1ppp/2p5/3p2R1/b2P4/2P3NP/PP3PP1/6K1 w - - 0 1", sol: ["g3h5"], aussi: [],
            consigne: "Si c'était aux Noirs, leur pion f7 avancerait en f6 pour chasser ta tour g5. Garde la case f6 avec ton cavalier.",
            apres: "Ton cavalier garde f6 : si le pion f7 y vient, ton cavalier peut le prendre.",
            idee: "L'idée de la leçon : le cavalier garde f6.",
            mieux: "Cherche la case d'où ton cavalier garde f6, sans pouvoir être pris par un pion." }
        ] },
      { titre: "Garder la case d'entrée",
        intro: "Une tour adverse veut entrer chez toi par une colonne ouverte ? Garde la case où elle entrerait, avant qu'elle y arrive.",
        exos: [
          { ref: "31.3.1", fen: "3r2k1/pp3ppp/4p3/8/6B1/4P3/PP3PPP/N5K1 w - - 0 1", sol: ["a1b3"], aussi: [],
            consigne: "Si c'était aux Noirs, leur tour descendrait en d2, sur ta deuxième rangée, pour attaquer tes pions. Garde la case d2 avec ton cavalier.",
            apres: "Ton cavalier garde d2 : si la tour y vient, tu la prends.",
            idee: "L'idée de la leçon : le cavalier garde d2.",
            mieux: "Cherche la case d'où ton cavalier garde d2." },
          { ref: "31.3.2", fen: "3r2k1/pp3ppp/4p3/8/7N/4P3/PPB2PPP/6K1 w - - 0 1", sol: ["h4f3"], aussi: [],
            consigne: "La tour noire veut entrer en d2 par la colonne ouverte. Garde cette case avec ton cavalier.",
            apres: "Ton cavalier garde d2 : si la tour y vient, tu la prends.",
            idee: "L'idée de la leçon : le cavalier garde d2.",
            mieux: "Cherche la case d'où ton cavalier garde d2." }
        ] },
      { titre: "Le zugzwang",
        intro: "Parfois, l'adversaire voudrait passer son tour : chacun de ses coups abîme sa position. Ça s'appelle le zugzwang. Joue un coup qui le laisse dans cet embarras.",
        exos: [
          { ref: "31.4.1", fen: "kn2B3/8/2K5/6p1/6P1/8/8/8 w - - 0 1", sol: ["c6b6"], aussi: [],
            consigne: "Le roi noir est coincé en a8, à côté de son cavalier. Avance ton roi pour que ni le roi noir ni le cavalier n'aient une case sûre.",
            apres: "Zugzwang : les Noirs doivent jouer, et chaque coup de cavalier le perd.",
            idee: "L'idée de la leçon : le roi en b6.",
            mieux: "Cherche la case de ton roi qui garde a7, b7, a6 et c6." },
          { ref: "31.4.2", fen: "8/8/8/6p1/6P1/2K5/8/kn2B3 w - - 0 1", sol: ["c3b3"], aussi: [],
            consigne: "Le roi noir est dans le coin a1. Mets ton roi sur la case qui lui enlève a2 et b2 : son cavalier devra bouger.",
            apres: "Zugzwang : les Noirs n'ont que des coups de cavalier, et chacun le perd.",
            idee: "L'idée de la leçon : le roi en b3.",
            mieux: "Cherche la case de ton roi qui garde a2, b2, a3 et c3." }
        ] },
      { titre: "Le coup d'attente",
        intro: "Quand l'adversaire est bloqué, ne change rien : joue un petit coup qui ne gâche rien, et c'est lui qui doit céder.",
        exos: [
          { ref: "31.5.1", fen: "kn6/4p3/1K2P3/8/8/6P1/8/8 w - - 0 1", sol: ["g3g4"], aussi: [],
            consigne: "Le cavalier b8 n'a aucune case sûre, et le roi noir ne peut pas bouger. Joue un coup qui ne change rien à cela.",
            apres: "Les Noirs doivent jouer, et chaque coup de cavalier le perd.",
            idee: "L'idée de la leçon : un coup d'attente.",
            mieux: "Ton roi et ton pion e6 tiennent le cavalier. Cherche un coup avec ton autre pion." },
          { ref: "31.5.2", fen: "6nk/3p4/3P2K1/8/8/1P6/8/8 w - - 0 1", sol: ["b3b4"], aussi: [],
            consigne: "Ton roi et ton pion d6 enferment le roi noir et son cavalier. Joue un coup qui laisse tout en place.",
            apres: "Les Noirs doivent jouer, et chaque coup de cavalier le perd.",
            idee: "L'idée de la leçon : un coup d'attente.",
            mieux: "Ton roi et ton pion d6 tiennent le cavalier. Cherche un coup avec ton autre pion." }
        ] }
    ],
    boss: { fen: "r3kb1r/1p1qn1p1/2b1p2p/3pPp2/2P5/P4N1P/Q2BBPP1/2R2RK1 w - - 0 1", niveau: 3, titre: "Le boss : un coup d'avance",
      intro: "Une partie déjà commencée, contre l'ordinateur au niveau 3. Avant chaque coup, demande-toi ce qu'il veut jouer. Empêche ses plans, et gagne.",
      gagne: "Boss battu. Tu avais toujours un coup d'avance." }
  }
];
const badges = [
  { titre: "À l'assaut", cond: "Finir les leçons du chapitre 28", metal: "argent", dessin: "un roi et une cible" },
  { titre: "Bien outillé", cond: "Finir les leçons du chapitre 29", metal: "argent", dessin: "un fou et une clé à molette" },
  { titre: "Point faible", cond: "Finir les leçons du chapitre 30", metal: "argent", dessin: "un pion et un pansement" },
  { titre: "Pas par là", cond: "Finir les leçons du chapitre 31", metal: "or", dessin: "un cavalier et un sens interdit" },
  { titre: "Bâtisseur", cond: "Finir les leçons des quatre chapitres de la section", metal: "or", dessin: "un marteau" }
];
module.exports = { FAUX_MIEUX, section, chapitres, badges };
