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
          { ref: "28.1.2", fen: "r1bq1rk1/5pbp/p1np4/1p1N1P2/4p3/N1P2Q2/PP3PPP/R3KB1R w - - 0 1", sol: ["f3h5"], aussi: [],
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
      gagne: "Gagné. Tu as su attaquer un roi moins bien défendu." }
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
            mieux: "Cherche la case où ton pion d4 défend ton cavalier." }
        ] },
      { titre: "Le fou gêné par ses pions",
        intro: "Un fou dont les pions sont sur des cases de sa couleur a peu de place : c'est un mauvais fou. Mets tes pions sur l'autre couleur, pour lui ouvrir des lignes.",
        exos: [] },
      { titre: "Le fou sort de sa chaîne",
        intro: "Si ton fou est coincé derrière ses pions, fais-le passer devant eux, sur une diagonale libre.",
        exos: [] },
      { titre: "Enfermer une pièce adverse",
        intro: "Une pièce qui n'a plus aucune case libre est en danger. Ferme sa dernière sortie, souvent avec un pion.",
        exos: [
          { ref: "29.4.1", fen: "3r2k1/5p2/7p/8/2Np2p1/3P4/2P2PPb/4RK2 w - - 0 1", sol: ["g2g3"], aussi: [],
            consigne: "Le fou noir h2 est venu tout près de ton roi. Avance un pion pour lui fermer la sortie.",
            apres: "Le fou h2 ne peut plus sortir : ton roi garde g1, et ton pion f2 défend g3. Ton roi va venir le prendre.",
            idee: "L'idée de la leçon : g3, pour enfermer le fou.",
            mieux: "Cherche le pion qui ferme la diagonale du fou h2." }
        ] },
      { titre: "Le roi devient une bonne pièce",
        intro: "Quand les dames ont quitté l'échiquier, ton roi ne craint plus grand-chose. Avance-le vers le centre : il devient une pièce de plus.",
        exos: [] }
    ],
    boss: null
  },
  {
    id: "faiblesses", num: 30, titre: "Les faiblesses",
    desc: "Un pion qu'aucun autre pion ne peut défendre est une cible. Vise-le, bloque-le, et crée des faiblesses chez l'adversaire.",
    etapes: [
      { titre: "Le pion tout seul", intro: "Un pion sans voisin sur les colonnes d'à côté s'appelle un pion isolé. Aucun pion ne peut le défendre : attaque-le avec une pièce de plus.", exos: [] },
      { titre: "Bloquer le pion isolé", intro: "Juste devant un pion isolé, il y a une case qu'aucun pion adverse ne garde. Mets-y une pièce : le pion ne peut plus avancer.", exos: [] },
      { titre: "Les pions doublés", intro: "Deux pions l'un derrière l'autre sur la même colonne se défendent mal. Vise celui de devant.", exos: [] },
      { titre: "Le pion resté en arrière", intro: "Un pion que ses voisins ont laissé derrière ne peut plus être défendu par eux. Mets une pièce sur la case devant lui, puis attaque-le.", exos: [] },
      { titre: "Créer une faiblesse", intro: "Pas de faiblesse chez l'adversaire ? Avance un pion contre les siens pour en créer une.", exos: [] }
    ],
    boss: null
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
            mieux: "Cherche la case de la colonne e d'où ta tour garde d6." }
        ] },
      { titre: "Arrêter la poussée",
        intro: "Un pion adverse veut avancer pour chasser ta pièce ? Mets un pion juste devant lui : il ne peut plus avancer.",
        exos: [
          { ref: "31.2.1", fen: "r1bq1rk1/pp2b3/n1pp1n2/3P1ppp/2P1p3/1PN1P1N1/P4PPP/R1BQKB1R w - - 0 1", sol: ["h2h4"], aussi: [],
            consigne: "Si c'était aux Noirs, leur pion h5 avancerait en h4 pour chasser ton cavalier g3. Bloque-le.",
            apres: "Ton pion h4 bloque le pion h5, et il attaque le pion g5.",
            idee: "L'idée de la leçon : h4, devant le pion h5.",
            mieux: "Cherche le pion qui peut se mettre juste devant le pion h5." }
        ] },
      { titre: "Garder la case d'entrée",
        intro: "Une tour adverse veut entrer chez toi par une colonne ouverte ? Garde la case où elle entrerait, avant qu'elle y arrive.",
        exos: [] },
      { titre: "Le zugzwang",
        intro: "Parfois, l'adversaire voudrait passer son tour : chacun de ses coups abîme sa position. Ça s'appelle le zugzwang. Joue un coup qui le laisse dans cet embarras.",
        exos: [] },
      { titre: "Le coup d'attente",
        intro: "Quand l'adversaire est bloqué, ne change rien : joue un petit coup qui ne gâche rien, et c'est lui qui doit céder.",
        exos: [] }
    ],
    boss: null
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
