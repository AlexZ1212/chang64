/* Section « Défendre et sauver » d'Apprendre, chapitres 22 a 24 (2026-12-03) :
   proposition a relire par Alexandre, en francais seulement. Rien ici n'est dans
   le site : apres son accord, chaque chapitre devient un fichier de src/chemin/.
   Meme forme que les chapitres publies (src/chemin/LISEZ-MOI.md). Positions de
   nous : chercheur.js (Stockfish contre lui-meme) ou composees a la main.
   « aussi » : note comme en Strategie ; « controle » : un seul coup sauve. */
const FAUX_MIEUX = "Ce coup se joue, mais il y a mieux.";
const section = { id: "defendre", de: "parer", titre: "Défendre et sauver", desc: "Parer une menace, sauver une partie perdue, et jouer un coup que l'adversaire n'attend pas." };
const chapitres = [
  {
    id: "parer", num: 22, titre: "Répondre à une menace",
    desc: "Voir ce que l'adversaire menace, le parer, et en profiter pour attaquer à ton tour.",
    etapes: [
      { titre: "Parer un mat",
        intro: "L'adversaire menace mat au prochain coup. Regarde quelles pièces visent la même case, près de ton roi. Puis ferme la ligne de l'une d'elles, ou fais garder cette case.",
        exos: [
          { ref: "22.1.1", fen: "2b3k1/5ppp/p7/1p6/3N2q1/4P3/PP3PPP/R4RK1 b - - 0 1", avant: "c8b7", sol: ["f2f3"], aussi: [],
            consigne: "Le fou noir vient en b7. Avec la dame, il menace mat en g2. Ferme sa diagonale avec un pion, en attaquant la dame.",
            apres: "Ton pion ferme la diagonale du fou, et il attaque la dame noire.",
            idee: "L'idée de la leçon : f3, pour fermer la diagonale du fou.",
            mieux: "Cherche le pion qui ferme la diagonale et attaque la dame g4.",
            faux: { "d4f3": "Le fou prend ton cavalier, et la menace de mat est toujours là." } },
          { ref: "22.1.2", fen: "6r1/2pbkp1p/4pq2/3pN3/3P4/1P1QP3/2P2PPP/rN3RK1 b - - 1 16", avant: "f6g7", sol: ["g2g3"], aussi: [],
            consigne: "La dame noire se met devant sa tour : elle menace mat en g2. Ferme la colonne g avec un pion bien défendu.",
            apres: "La colonne g est fermée, et les pions f2 et h2 défendent ton pion g3.",
            idee: "L'idée de la leçon : g3, pour fermer la colonne g.",
            mieux: "Cherche la case où ton pion est défendu par deux autres pions." },
          { ref: "22.1.3", fen: "r4r1k/p1P3bp/2R4p/3N4/6q1/1Q3pP1/1P3P1P/3R2K1 b - - 2 25", avant: "g4h3", sol: ["d5e3"], aussi: [],
            consigne: "Le pion f3 et la dame noire menacent mat en g2. Fais garder g2 par ton cavalier, sur une case où rien ne peut le prendre.",
            apres: "Ton cavalier garde g2, et aucune pièce noire ne peut le prendre.",
            idee: "L'idée de la leçon : le cavalier en e3, pour garder g2.",
            mieux: "Deux cases gardent g2. Choisis celle que la tour f8 ne vise pas.",
            faux: { "d5f4": "La tour f8 peut prendre ton cavalier. Cherche l'autre case qui garde g2." } }
        ] },
      { titre: "Deux pièces attaquées",
        intro: "L'adversaire attaque deux de tes pièces à la fois, et tu ne peux pas les retirer toutes les deux. Joue un coup qui menace plus gros : il devra y répondre, et tu garderas tes deux pièces.",
        exos: [
          { ref: "22.2.1", fen: "r2q1rk1/ppp2pp1/3b4/1B1N3p/P2PQ3/7P/1P3PP1/2B2RK1 b - - 0 1", avant: "c7c6", sol: ["b5d3"], aussi: [],
            consigne: "Le pion c6 attaque ton fou et ton cavalier. Retire le fou sur la case d'où il menace mat avec ta dame.",
            apres: "Ta dame et ton fou menacent mat en h7. Si le pion prend ton cavalier, c'est mat.",
            idee: "L'idée de la leçon : le fou en d3, pour menacer mat en h7.",
            mieux: "Cherche la case d'où ton fou vise h7, derrière ta dame." },
          { ref: "22.2.2", fen: "5k2/p2q1pbp/3n2p1/2R5/3P4/2P1PNP1/3R1PBP/6K1 b - - 0 23", avant: "d6e4", sol: ["f3e5"], aussi: [],
            consigne: "Le cavalier noir attaque tes deux tours. Avec ton cavalier, attaque la dame noire et découvre ton fou.",
            apres: "Ton cavalier attaque la dame, et ton fou attaque le cavalier e4. Les Noirs n'ont pas le temps de prendre une tour sans perdre plus.",
            idee: "L'idée de la leçon : le cavalier en e5, pour attaquer la dame et découvrir le fou.",
            mieux: "Ton cavalier cache ton fou g2. Cherche la case d'où il attaque la dame d7." }
        ] },
      { titre: "Contre-attaquer",
        intro: "Une de tes pièces est attaquée ? Avant de la retirer, regarde si tu peux attaquer une pièce aussi forte, ou menacer mat. C'est parfois la meilleure défense.",
        exos: [
          { ref: "22.3.1", fen: "6k1/4N1p1/4bp2/p7/Pp1P3P/1P6/6P1/6K1 b - - 0 1", avant: "g8f7", sol: ["d4d5"], aussi: [], suite: ["f7e7", "d5e6"],
            consigne: "Le roi noir attaque ton cavalier. Laisse-le où il est : attaque le fou noir avec un pion.",
            apres: "Le roi a pris ton cavalier, ton pion a pris le fou : trois points partout.",
            idee: "L'idée de la leçon : d5, pour attaquer le fou.",
            mieux: "Cherche le pion qui attaque le fou e6." },
          { ref: "22.3.2", fen: "6k1/5ppp/2p1p3/2n1P3/7R/4PPK1/3r2PP/B7 b - - 1 27", avant: "c5b3", sol: ["h4b4"], aussi: [],
            consigne: "Le cavalier noir attaque ton fou a1. Laisse ton fou : avec ta tour, attaque ce cavalier et vise la dernière rangée.",
            apres: "Si le cavalier prend ton fou, ta tour donne échec en b8, et le mat suit.",
            idee: "L'idée de la leçon : la tour en b4, qui attaque le cavalier et vise b8.",
            mieux: "Cherche la colonne d'où ta tour attaque le cavalier et voit la dernière rangée." }
        ] },
      { titre: "Quand ta pièce est clouée",
        intro: "Une de tes pièces est clouée, et l'adversaire l'attaque. Elle ne peut plus s'enfuir. Défends-la, ou mets une autre pièce entre elle et l'attaquant.",
        exos: [
          { ref: "22.4.1", fen: "7R/3k4/5p2/6p1/7p/B1PNP1n1/6b1/1K6 b - - 0 1", avant: "g2e4", sol: ["b1c2"], aussi: [],
            consigne: "Le fou noir attaque ton cavalier, cloué devant ton roi. Défends-le avec ton roi.",
            apres: "Ton roi défend le cavalier : si le fou le prend, tu reprends.",
            idee: "L'idée de la leçon : le roi en c2, pour défendre la pièce clouée.",
            mieux: "Cherche la case d'où ton roi touche le cavalier." },
          { ref: "22.4.2", fen: "r4rk1/pp3ppp/5n2/2b1p3/2P1P3/1q1p1PPN/1P3QBP/R1B2RK1 b - - 0 1", avant: "f6d7", sol: ["c1e3"], aussi: [],
            consigne: "Le fou c5 attaque ta dame, clouée devant ton roi. Mets une pièce entre les deux.",
            apres: "Ton fou ferme la diagonale, et ta dame le défend.",
            idee: "L'idée de la leçon : le fou en e3, entre le fou noir et ta dame.",
            mieux: "Cherche la pièce qui peut venir entre le fou c5 et ta dame." }
        ] },
      { titre: "Un coup qui sauve tout",
        intro: "Deux pièces attaquées, et rien de plus gros à menacer ? Cherche un seul coup qui répond aux deux : une pièce qui se sauve et ferme une ligne, ou qui cloue l'attaquant.",
        exos: [
          { ref: "22.5.1", fen: "1r1r2k1/q4pp1/4pb1p/pp6/N7/P5P1/1PQ2PBP/R2R2K1 b - - 0 1", avant: "d8c8", sol: ["a4c3"], aussi: [],
            consigne: "La tour c8 attaque ta dame, et le pion b5 attaque ton cavalier. Un seul coup sauve les deux.",
            apres: "Ton cavalier s'est sauvé, et il ferme la colonne devant ta dame. Le pion b2 le défend.",
            idee: "L'idée de la leçon : le cavalier en c3, devant ta dame.",
            mieux: "Cherche la case où ton cavalier ferme la colonne c, défendu par un pion." },
          { ref: "22.5.2", fen: "5rk1/2B2Pp1/8/3P2b1/1p6/3r3B/7P/5R1K b - - 0 44", avant: "f8f7", sol: ["h3e6"], aussi: [],
            consigne: "La tour f7 attaque ton fou c7, et la tour d3 attaque ton fou h3. Un seul coup sauve les deux.",
            apres: "Ton fou s'est sauvé, et il cloue la tour f7 devant son roi : elle ne peut plus prendre en c7.",
            idee: "L'idée de la leçon : le fou en e6, pour clouer la tour f7.",
            mieux: "Cherche la case défendue d'où ton fou h3 cloue la tour f7." }
        ] }
    ],
    boss: { fen: "r1bqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1", niveau: 4, titre: "Le boss : il attaque sans arrêt",
      intro: "L'ordinateur joue au niveau 4, mais il lui manque un cavalier. À chaque coup, demande-toi ce qu'il menace. Pas de pendule, et tu peux reprendre un coup.",
      gagne: "Boss battu. Tu sais répondre à une menace." }
  },
  {
    id: "sauver", num: 23, titre: "Sauver une partie perdue",
    desc: "Quand tout va mal, il reste la nulle : le pat, les échecs sans fin, et le dernier pion.",
    etapes: [
      { titre: "Le pat qui sauve",
        intro: "Au pat, la partie est nulle, même si l'adversaire a une dame de plus. Ton roi n'a plus aucun coup ? Donne ta dernière pièce avec échec : si l'adversaire doit la prendre, c'est pat.",
        exos: [
          { ref: "23.1.1", fen: "r5k1/p4ppp/8/8/8/6q1/8/3R3K w - - 0 1", sol: ["d1d8"], controle: "meilleur", suite: ["a8d8"], pat: true,
            consigne: "Ton roi ne peut plus bouger. Donne ta tour avec échec.",
            apres: "La tour noire devait prendre : tu n'as plus aucun coup, c'est pat.",
            faux: { "*": "Ton roi est bloqué : cherche l'échec qui oblige les Noirs à prendre ta tour." } },
          { ref: "23.1.2", fen: "7k/3p2p1/7p/3Q4/8/6q1/1r6/7K w - - 0 1", sol: ["d5g8"], controle: "meilleur", suite: ["h8g8"], pat: true,
            consigne: "Ton roi ne peut plus bouger. Donne ta dame là où le roi noir doit la prendre.",
            apres: "Le roi noir devait prendre ta dame, et c'est pat.",
            faux: { "d5a8": "Le roi noir s'échappe, et ta dame n'a pas été prise.", "*": "Cherche l'échec qui oblige le roi noir à prendre ta dame." } },
          { ref: "23.1.3", fen: "2r3k1/5p2/6p1/8/1Q6/6q1/8/7K w - - 0 1", sol: ["b4f8"], controle: "meilleur", suite: ["c8f8"], pat: true,
            consigne: "Trouve la case où le roi comme la tour peuvent prendre ta dame.",
            apres: "Que le roi ou la tour prenne ta dame, c'est pat.",
            faux: { "*": "Cherche l'échec juste à côté du roi noir." } }
        ] },
      { titre: "Les échecs sans fin",
        intro: "Si tu donnes échec à chaque coup et que le roi ne peut pas s'échapper, l'adversaire n'a jamais le temps de gagner. La même position revient trois fois : c'est nulle. On l'appelle l'échec perpétuel.",
        exos: [
          { ref: "23.2.1", fen: "6k1/pp4p1/8/4Q3/8/7P/2q2PPK/1r6 w - - 0 1", sol: ["e5e8"], controle: "meilleur", suite: ["g8h7", "e8h5", "h7g8", "h5e8"],
            consigne: "Tu as une tour de moins. Donne un échec, puis un autre, sans laisser le roi noir s'échapper.",
            apres: "Ta dame va de e8 à h5, le roi noir de g8 à h7, et la partie est nulle.",
            faux: { "*": "Cherche l'échec sur la dernière rangée d'où ta dame pourra revenir en h5." } },
          { ref: "23.2.2", fen: "2r2rk1/1p3p1p/p3p3/8/5Q2/1n6/q4PPP/6K1 w - - 0 1", sol: ["f4g5"], controle: "meilleur", suite: ["g8h8", "g5f6", "h8g8", "f6g5"],
            consigne: "Trois échecs sont possibles sur la colonne g. Un seul te permet de continuer en f6.",
            apres: "g5, f6, g5, f6 : le roi noir ne peut pas s'échapper.",
            faux: { "f4g4": "De g4, ta dame ne peut pas aller en f6.", "f4g3": "De g3, ta dame ne peut pas aller en f6.", "*": "Cherche un échec sur la colonne g." } }
        ] },
      { titre: "La tour qui ne lâche pas le roi",
        intro: "Ton roi est bloqué, et seule ta tour peut encore jouer. Donne échec juste à côté du roi adverse, encore et encore : s'il prend ta tour, c'est pat.",
        exos: [
          { ref: "23.3.1", fen: "3r2k1/1R6/8/8/8/7p/5p1P/7K w - - 0 1", sol: ["b7g7"], controle: "meilleur", suite: ["g8g7"], pat: true,
            consigne: "Les Noirs menacent mat en d1. Donne échec avec ta tour, juste à côté du roi.",
            apres: "Le roi a pris, c'est pat. S'il n'avait pas pris, ta tour aurait continué.",
            faux: { "*": "Ton roi est bloqué. Donne échec à côté du roi noir." } },
          { ref: "23.3.2", fen: "8/8/8/7k/8/p2q4/P1p4p/K5R1 w - - 0 1", sol: ["g1g5"], controle: "meilleur", suite: ["h5g5"], pat: true,
            consigne: "Un pion noir attaque ta tour, et va faire une dame de plus. Donne échec juste à côté du roi noir.",
            apres: "Le roi a pris, c'est pat. S'il change de rangée, ta tour le suit sur la colonne g.",
            faux: { "*": "Ton roi est bloqué. Donne échec à côté du roi noir." } }
        ] },
      { titre: "Plus rien pour mater",
        intro: "Un roi aidé d'un seul fou, ou d'un seul cavalier, ne peut pas faire mat. Si l'adversaire n'a plus qu'un pion, gagne ce pion, même en donnant ta dernière pièce : c'est nulle.",
        exos: [
          { ref: "23.4.1", fen: "8/8/1b6/4p1k1/7N/8/8/K7 w - - 0 1", sol: ["h4f3"], controle: "meilleur",
            consigne: "Le roi noir attaque ton cavalier. Sauve-le avec un échec qui attaque aussi le dernier pion.",
            apres: "Ton cavalier va prendre le pion e5. Même si les Noirs le reprennent, il ne leur restera qu'un fou : c'est nulle.",
            faux: { "*": "Cherche l'échec d'où ton cavalier attaque aussi le pion e5." } },
          { ref: "23.4.2", fen: "8/8/8/3n4/1B5p/6k1/8/K7 w - - 0 1", sol: ["b4e1"], controle: "meilleur", suite: ["g3f4", "e1h4"],
            consigne: "Le roi noir est devant son dernier pion, sur la même diagonale. Profites-en.",
            apres: "Le dernier pion est tombé. Un cavalier seul ne fait pas mat : c'est nulle.",
            faux: { "*": "Le roi est en g3, le pion en h4 : trouve l'échec sur cette diagonale." } }
        ] },
      { titre: "Un seul échec te sauve",
        intro: "Plusieurs échecs sont possibles, un seul sauve la partie. Avant de jouer, imagine la réponse : qui peut prendre ta pièce, et où le roi peut-il aller ?",
        exos: [
          { ref: "23.5.1", fen: "kr6/p1p5/8/1Q6/8/q1n5/5PPP/6K1 w - - 0 1", sol: ["b5c6"], controle: "meilleur", suite: ["b8b7", "c6e8", "b7b8", "e8c6"],
            consigne: "Ta dame a plusieurs échecs. Trouve celui que les Noirs ne pourront jamais arrêter.",
            apres: "La tour noire va et vient, ta dame aussi : c'est l'échec perpétuel.",
            faux: { "b5d5": "Le cavalier noir prend ta dame.", "*": "Cherche l'échec où rien ne peut prendre ta dame." } },
          { ref: "23.5.2", fen: "5rrk/6pp/8/4N3/8/6q1/8/7K w - - 0 1", sol: ["e5f7"], controle: "meilleur", suite: ["f8f7"], pat: true,
            consigne: "Ton cavalier a deux échecs. Choisis celui que la dame noire ne peut pas prendre.",
            apres: "Seule la tour pouvait prendre ton cavalier, et c'est pat.",
            faux: { "e5g6": "La dame noire prend ton cavalier : ton roi retrouve des cases, et ce n'est plus pat.", "*": "Cherche un échec avec ton cavalier." } }
        ] }
    ],
    boss: { fen: "rnbqkbnr/pppppppp/8/8/8/8/1PPPPPP1/RNBQKBNR w KQkq - 0 1", niveau: 2, nulle: true, titre: "Le boss : sauve la partie",
      intro: "Tu as deux pions de moins, et l'ordinateur joue au niveau 2. Gagne ou fais nulle : les deux comptent. Pas de pendule, et tu peux reprendre un coup.",
      gagne: "Boss battu. Tu sais sauver une partie." }
  },
  {
    id: "intermediaire", num: 24, titre: "Le coup intermédiaire",
    desc: "Avant de reprendre ou de fuir, un coup qui passe d'abord : un échec, ou une menace plus forte.",
    etapes: [
      { titre: "Un échec avant de reprendre",
        intro: "L'adversaire vient de prendre, et tu peux reprendre. Regarde d'abord tes échecs : le roi doit répondre, et tu y gagnes parfois plus qu'en reprenant. C'est le coup intermédiaire.",
        exos: [
          { ref: "24.1.1", fen: "2r3k1/1p4b1/2n2p1p/3N3p/1B3P2/7P/r5P1/1R3RK1 b - - 3 32", avant: "c6b4", sol: ["d5e7"], aussi: [], suite: ["g8f7", "e7c8"],
            consigne: "Le cavalier noir vient de prendre ton fou. Avant de reprendre, donne un échec qui attaque aussi une tour.",
            apres: "Tu as pris une tour, qui vaut plus que le cavalier à reprendre.",
            idee: "L'idée de la leçon : l'échec en e7, qui attaque aussi la tour c8.",
            mieux: "Cherche l'échec de ton cavalier qui attaque la tour c8.",
            faux: { "b1b4": "Regarde d'abord les échecs de ton cavalier.", "d5b4": "Regarde d'abord les échecs de ton cavalier." } },
          { ref: "24.1.2", fen: "1k1r4/p1p1b2p/b3p3/N2n4/1p3p2/3rBQ2/PP3PPP/2R1K2R b - - 0 1", avant: "f4e3", sol: ["a5c6"], aussi: [], suite: ["b8a8", "c6d8"],
            consigne: "Un pion noir vient de prendre ton fou. Avant de reprendre, donne un échec qui attaque aussi la tour d8.",
            apres: "Tu as pris une tour : c'est bien plus qu'un pion.",
            idee: "L'idée de la leçon : l'échec en c6, qui attaque aussi la tour d8.",
            mieux: "Cherche l'échec de ton cavalier a5.",
            faux: { "f3e3": "Regarde d'abord l'échec de ton cavalier.", "f2e3": "Regarde d'abord l'échec de ton cavalier." } },
          { ref: "24.1.3", fen: "3rr1k1/pp3pb1/2n3pn/2PB1b1p/4NB1P/2P5/PP3PP1/2KRR3 b - - 0 19", avant: "d8d5", sol: ["e4f6"], aussi: [], suite: ["g7f6", "e1e8", "g8g7", "d1d5"],
            consigne: "La tour noire vient de prendre ton fou. Avant de reprendre, donne un échec avec ton cavalier : il ouvre la colonne e pour ta tour.",
            apres: "Ton cavalier a ouvert la colonne e : tu as pris les deux tours noires.",
            idee: "L'idée de la leçon : l'échec en f6, qui ouvre la colonne e.",
            mieux: "Cherche l'échec de ton cavalier e4.",
            faux: { "d1d5": "Regarde d'abord l'échec de ton cavalier." } }
        ] },
      { titre: "Une menace avant de reprendre",
        intro: "Le coup intermédiaire n'est pas toujours un échec. Une menace suffit, si l'adversaire n'a rien de plus fort à jouer. Ta prise, elle, attend.",
        exos: [
          { ref: "24.2.1", fen: "2r1r1k1/1p1p1ppp/8/2pnb3/8/2P5/PP2BPPP/R1BK3R b - - 0 1", avant: "e5c3", sol: ["e2f3"], aussi: [],
            consigne: "Le fou noir vient de prendre en c3. Si tu reprends, le cavalier d5 prend avec échec. Attaque plutôt ce cavalier.",
            apres: "Ton fou attaque le cavalier d5, et ton pion b2 attaque toujours le fou c3.",
            idee: "L'idée de la leçon : le fou en f3, pour attaquer le cavalier d'abord.",
            mieux: "Cherche le fou qui peut attaquer le cavalier d5.",
            faux: { "b2c3": "Le cavalier prend en c3 avec échec, puis il prend ton fou e2." } },
          { ref: "24.2.2", fen: "r2q1k2/3p1p2/1p1P4/p7/2P5/4KNQ1/PP4bP/1B6 b - - 0 27", avant: "g2f3", sol: ["b1h7"], aussi: [],
            consigne: "Le fou noir vient de prendre ton cavalier. Ne reprends pas tout de suite : menace mat en g8.",
            apres: "Ton fou et ta dame menacent mat en g8, et la prise en f3 attend.",
            idee: "L'idée de la leçon : le fou en h7, pour menacer mat en g8.",
            mieux: "Cherche le fou qui peut garder g8 pour ta dame.",
            faux: { "e3f3": "Regarde d'abord si tu peux menacer mat en g8.", "g3f3": "Regarde d'abord si tu peux menacer mat en g8." } }
        ] },
      { titre: "Un échec avant de fuir",
        intro: "Ta pièce est attaquée ? Avant de la retirer, cherche un échec. Le roi adverse doit répondre, et tu gagnes le temps de tout sauver.",
        exos: [
          { ref: "24.3.1", fen: "2r5/3R4/2n2ppp/1k6/1p4PP/6K1/8/2R5 b - - 0 1", avant: "c6e5", sol: ["d7d5"], aussi: [], suite: ["b5b6", "c1c8"],
            consigne: "Le cavalier noir attaque ta tour d7, et les deux autres tours s'attaquent. Sors ta tour d7 avec un échec.",
            apres: "Ta tour attaquée est partie avec échec, et l'autre a pris la tour noire.",
            idee: "L'idée de la leçon : sortir la tour attaquée avec échec, en d5.",
            mieux: "Cherche l'échec de ta tour d7, sur la rangée du roi noir.",
            faux: { "c1c8": "Le cavalier prend ta tour d7. Sors-la d'abord, avec échec." } },
          { ref: "24.3.2", fen: "2k1R3/ppp5/6pb/8/6np/1P6/P1K2PPP/r4B1R b - - 6 22", avant: "c8d7", sol: ["f1b5"], aussi: [], suite: ["c7c6", "h1a1"],
            consigne: "Le roi noir attaque ta tour e8. Avant de la retirer, donne un échec qui ouvre la première rangée à ta tour h1.",
            apres: "Ton fou est parti avec échec, et ta tour h1 a pris la tour a1.",
            idee: "L'idée de la leçon : l'échec en b5, qui ouvre la première rangée.",
            mieux: "Cherche l'échec de ton fou : il est entre ta tour h1 et la tour a1." }
        ] },
      { titre: "Celui de l'adversaire",
        intro: "L'adversaire a aussi ses coups intermédiaires. Avant de prendre, demande-toi : au lieu de répondre tout de suite, peut-il donner un échec ?",
        exos: [
          { ref: "24.4.1", fen: "4rk1r/ppp2ppp/3q4/5b2/8/2N1Q3/PP3PPP/2K2BNR w - - 0 1", sol: ["e3d2"], aussi: [],
            consigne: "La tour e8 attaque ta dame. Si elle prend en a7, les Noirs donnent échec en e1 et font mat. Mets-la où elle garde e1.",
            apres: "Ta dame garde e1, et elle propose l'échange des dames.",
            idee: "L'idée de la leçon : la dame en d2, pour garder e1.",
            mieux: "Cherche la case d'où ta dame garde e1 et d1, face à la dame noire.",
            faux: { "e3a7": "La tour noire donne échec en e1, et le mat suit." } },
          { ref: "24.4.2", fen: "r2r1k2/np1q2p1/2p5/4R2p/4N2P/1Q6/P1P2PP1/6K1 w - - 0 1", sol: ["e4g5"], aussi: [],
            consigne: "Si ta tour prend h5, la dame noire donne échec en d1, puis prend ta tour. Joue plutôt ton cavalier, sur une case près du roi noir.",
            apres: "Ton cavalier menace mat en f7 ou en h7.",
            idee: "L'idée de la leçon : le cavalier en g5, près du roi noir.",
            mieux: "Cherche la case d'où ton cavalier vise f7 et e6.",
            faux: { "e5h5": "La dame noire donne échec en d1, puis elle prend ta tour." } }
        ] },
      { titre: "Choisir le bon échec",
        intro: "Parfois, plusieurs échecs sont possibles avant de reprendre. Compare-les : lequel oblige l'adversaire à lâcher sa meilleure pièce ?",
        exos: [
          { ref: "24.5.1", fen: "r1b2rk1/1p2q1bp/1Q1p1ppn/2BPp3/2B1P3/5N2/PP3PPP/R4RK1 b - - 0 16", avant: "d6c5", sol: ["d5d6"], aussi: [],
            consigne: "Un pion noir vient de prendre ton fou c5. Ne reprends pas : avance un pion qui découvre un échec et attaque la dame.",
            apres: "Ton fou donne échec, ton pion attaque la dame : quoi que jouent les Noirs, tu la prends.",
            idee: "L'idée de la leçon : d6, échec à la découverte et attaque de la dame.",
            mieux: "Ton fou c4 vise le roi noir, derrière ton pion d5.",
            faux: { "b6c5": "La dame noire prend la tienne. Cherche plutôt un échec." } },
          { ref: "24.5.2", fen: "3r3k/R5p1/1P5p/6b1/3BQ3/4P3/4q1P1/6K1 b - - 0 1", avant: "d8d4", sol: ["a7a8"], aussi: [],
            consigne: "La tour noire vient de prendre ton fou, et elle attaque ta dame. Plusieurs échecs sont possibles : trouve le bon.",
            apres: "Les Noirs doivent venir en d8. Si c'est la tour, tu la prends. Si c'est le fou, tu prends la tour d4.",
            idee: "L'idée de la leçon : l'échec en a8, avec ta tour.",
            mieux: "Compare l'échec de ta tour et ceux de ta dame.",
            faux: { "e4a8": "La tour noire revient en d8, et elle attaque ta dame. Donne échec avec une pièce moins chère.", "e3d4": "La dame noire prend la tienne. Cherche plutôt un échec." } }
        ] }
    ],
    boss: { fen: "rnbqkbnr/1pppppp1/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1", niveau: 4, titre: "Le boss : pas si vite",
      intro: "L'ordinateur joue au niveau 4, avec deux pions de moins. Avant de reprendre, regarde tes échecs, et les siens. Pas de pendule, et tu peux reprendre un coup.",
      gagne: "Boss battu. Tu sais jouer le coup intermédiaire." }
  }
];
const badges = [
  { id: "ch_parer", titre: "Bon réflexe", cond: "Finir les leçons du chapitre 22 : Répondre à une menace", dessin: "une tour et un parapluie", metal: "argent" },
  { id: "ch_sauver", titre: "Sain et sauf", cond: "Finir les leçons du chapitre 23 : Sauver une partie perdue", dessin: "un roi et une bouée", metal: "argent" },
  { id: "ch_intermediaire", titre: "Pas si vite", cond: "Finir les leçons du chapitre 24 : Le coup intermédiaire", dessin: "une dame et le signe pause", metal: "or" },
  { id: "defendre_fini", titre: "Dur à cuire", cond: "Finir les leçons des trois chapitres de Défendre et sauver", dessin: "une marmite", metal: "or" }
];
module.exports = { section, chapitres, badges, FAUX_MIEUX };
