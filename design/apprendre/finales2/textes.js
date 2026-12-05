/* Section « Finales avancées » d'Apprendre, chapitres 32 a 35 (2026-12-05) :
   proposition a relire par Alexandre, en francais seulement. Rien ici n'est
   dans le site : apres son accord, chaque chapitre devient un fichier de
   src/chemin/. Meme forme que les chapitres publies (src/chemin/LISEZ-MOI.md).
   « note » dit comment l'exercice est note :
   - "seul" : un seul coup (ou une petite liste) garde le gain ou la nulle,
     tout autre coup est une faute (controle "meilleur") ;
   - "mieux" : comme au chapitre 17, plusieurs coups gagnent ; « sol » est
     l'idee de la lecon, « aussi » les coups a 0,3 pion au plus, les autres
     coups qui gagnent donnent « Ce coup se joue, mais il y a mieux. », sans
     rouge ; seuls les coups qui ne gagnent plus sont des fautes ;
   - "mat" : tout coup qui fait mat est accepte, « sol » les liste tous ;
   - "mat2" : mat en deux coups, avec la reponse noire (« reponse »).
   Verification : verifie.js (tables exactes, recherche complete des mats,
   Stockfish a la profondeur 20, et chaque phrase des textes). */
const FAUX_MIEUX = "Ce coup se joue, mais il y a mieux.";
const PLUS = "Tu ne gagnerais plus.";
const section = { id: "finales5", de: "tours", titre: "Finales avancées", desc: "Les finales qu'on rencontre le plus, et celles qu'on voit rarement : tours, pions passés, dame contre pion, mats rares." };
const chapitres = [
  {
    id: "tours", num: 32, titre: "Les finales de tours",
    desc: "La finale la plus fréquente : ta tour derrière ton pion, le roi adverse coupé, et la défense par derrière.",
    etapes: [
      { titre: "Ta tour derrière ton pion",
        intro: "Un pion passé avance mieux avec une tour derrière lui : plus il monte, plus ta tour a de place pour le défendre.",
        exos: [
          { ref: "32.1.1", note: "seul", fen: "2r5/5pk1/2P3p1/7p/7P/6P1/4RPK1/8 w - - 0 1", sol: ["e2c2"],
            consigne: "Ton pion c6 est passé, et la tour noire l'attend en c8. Place ta tour derrière lui.",
            apres: "De c2, ta tour défend ton pion sur toute la colonne : en c6, puis en c7 s'il avance.",
            faux: { "*": PLUS } },
          { ref: "32.1.2", note: "seul", fen: "5r2/1kp5/1p3P2/p7/P7/1P6/K1PR4/8 w - - 0 1", sol: ["d2f2"],
            consigne: "Même idée de l'autre côté : ton pion f6 est passé. Place ta tour derrière lui.",
            apres: "De f2, ta tour défend ton pion sur toute la colonne : en f6, puis en f7 s'il avance.",
            faux: { "*": PLUS } }
        ] },
      { titre: "Couper le roi",
        intro: "Le roi adverse veut se mettre devant ton pion. Place ta tour sur une colonne entre lui et ton pion : il ne peut plus passer.",
        exos: [
          { ref: "32.2.1", note: "mieux", fen: "r7/8/4k3/2P5/2K5/8/8/7R w - - 0 1", sol: ["h1d1"], aussi: ["c4b5"],
            consigne: "Le roi noir veut revenir devant ton pion c5. Coupe-lui la route avec ta tour.",
            apres: "Ta tour tient la colonne d : le roi noir ne peut plus passer du côté de ton pion.",
            idee: "L'idée de la leçon : ta tour en d1, entre le roi noir et ton pion.",
            mieux: "Cherche une colonne entre le roi noir et ton pion.",
            faux: { "*": PLUS } },
          { ref: "32.2.2", note: "mieux", fen: "6r1/8/5k2/3P4/3K4/8/8/R7 w - - 0 1", sol: ["a1e1"], aussi: ["d4c5"],
            consigne: "Le roi noir veut revenir devant ton pion d5. Coupe-lui la route.",
            apres: "Ta tour tient la colonne e : le roi noir ne peut plus passer du côté de ton pion.",
            idee: "L'idée de la leçon : ta tour en e1, entre le roi noir et ton pion.",
            mieux: "Cherche une colonne entre le roi noir et ton pion.",
            faux: { "*": PLUS } }
        ] },
      { titre: "Le roi reste près de son pion",
        intro: "Ton pion est à un pas de la dame, et la tour adverse donne échec. Ton roi doit fuir, mais en restant à côté de son pion : sinon, le roi adverse vient le prendre.",
        exos: [
          { ref: "32.3.1", note: "mieux", fen: "8/2P1k3/2K5/8/3R4/8/8/2r5 w - - 0 1", sol: ["c6b7"], aussi: ["c6b6"],
            consigne: "La tour noire donne échec. Où va ton roi ?",
            apres: "Ton roi défend ton pion c7 : le roi noir ne pourra pas le prendre.",
            idee: "L'idée de la leçon : ton roi reste à côté de ton pion.",
            mieux: "Garde ton roi à côté de ton pion.",
            faux: { "d4c4": "La tour noire prendrait ta tour.", "*": "Ton roi s'éloignerait de son pion : tu ne gagnerais plus." } },
          { ref: "32.3.2", note: "mieux", fen: "8/4k1P1/6K1/5R2/8/8/8/6r1 w - - 0 1", sol: ["g6h6"], aussi: ["g6h7"],
            consigne: "Encore un échec. Où va ton roi, cette fois ?",
            apres: "Ton roi défend ton pion g7 : le roi noir ne pourra pas le prendre.",
            idee: "L'idée de la leçon : ton roi reste à côté de ton pion.",
            mieux: "Garde ton roi à côté de ton pion.",
            faux: { "g6h5": "Ton roi s'éloignerait de son pion : tu ne gagnerais plus.", "*": PLUS } }
        ] },
      { titre: "Le piège de la septième rangée",
        intro: "Ton pion est sur la septième rangée, ta tour devant lui, la tour adverse derrière. Si le roi adverse est sur la septième rangée lui aussi, écarte ta tour : si la tour adverse prend ton pion, un échec la gagne.",
        exos: [
          { ref: "32.4.1", note: "mieux", fen: "R7/P2k4/8/8/8/6K1/8/r7 w - - 0 1", sol: ["a8h8"], aussi: [],
            suite: ["a1a7", "h8h7", "d7c6", "h7a7"],
            consigne: "Le roi noir est en d7, sur la septième rangée. Prépare le piège avec ta tour.",
            apres: "Si la tour noire prend ton pion, ta tour donne échec en h7, et elle prend la tour noire au coup suivant.",
            idee: "L'idée de la leçon : ta tour quitte la colonne a, loin du roi noir, sur la huitième rangée.",
            mieux: "Garde ta tour sur la huitième rangée, loin du roi noir.",
            faux: { "*": PLUS } },
          { ref: "32.4.2", note: "mieux", fen: "7R/4k2P/8/8/8/1K6/8/7r w - - 0 1", sol: ["h8a8"], aussi: [],
            suite: ["h1h7", "a8a7", "e7f6", "a7h7"],
            consigne: "Même piège, de l'autre côté : le roi noir est en e7.",
            apres: "Si la tour noire prend ton pion, ta tour donne échec en a7, et elle prend la tour noire au coup suivant.",
            idee: "L'idée de la leçon : ta tour quitte la colonne h, loin du roi noir, sur la huitième rangée.",
            mieux: "Garde ta tour sur la huitième rangée, loin du roi noir.",
            faux: { "*": PLUS } }
        ] },
      { titre: "Les échecs par derrière",
        intro: "Tu défends contre un roi et un pion. Quand le pion avance, il n'abrite plus son roi : envoie ta tour loin derrière, pour donner échec.",
        exos: [
          { ref: "32.5.1", note: "mieux", fen: "8/8/8/8/4pk2/1R6/7r/4K3 b - - 0 1", avant: "e4e3", sol: ["b3b8"], aussi: ["b3b7", "b3b6", "b3b5"],
            consigne: "Le pion noir vient d'avancer en e3. Envoie ta tour loin derrière le roi noir.",
            apres: "De b8, ta tour peut donner échec en f8, par derrière : le pion e3 n'abrite pas le roi noir.",
            idee: "L'idée de la leçon : ta tour loin derrière le roi noir, sur la colonne b.",
            mieux: "Monte ta tour plus loin sur la colonne b.",
            faux: { "*": "Tu perdrais." } },
          { ref: "32.5.2", note: "mieux", fen: "8/8/8/8/2kp4/5R2/6r1/3K4 b - - 0 1", avant: "d4d3", sol: ["f3f8"], aussi: ["f3f7", "f3f6", "f3f5"],
            consigne: "Le pion noir vient d'avancer en d3. À toi : la même défense.",
            apres: "De f8, ta tour peut donner échec en c8, par derrière : le pion d3 n'abrite pas le roi noir.",
            idee: "L'idée de la leçon : ta tour loin derrière le roi noir, sur la colonne f.",
            mieux: "Monte ta tour plus loin sur la colonne f.",
            faux: { "*": "Tu perdrais." } }
        ] }
    ],
    boss: { fen: "1r6/6k1/8/8/5KPP/8/8/3R4 w - - 0 1", niveau: 4, finale: true, titre: "Le boss : deux pions de plus",
      intro: "L'ordinateur joue à son meilleur niveau, avec un roi et une tour. Tu as deux pions de plus. Garde ta tour active, avance avec ton roi, et fais une dame. Tu peux reprendre un coup.",
      gagne: "Boss battu. Les finales de tours ne te font plus peur." }
  },
  {
    id: "pionpasse", num: 33, titre: "Le pion passé",
    desc: "Ouvrir la route à un pion, gagner la course à la dame, battre une tour avec deux pions, et prendre l'opposition de loin.",
    etapes: [
      { titre: "La percée",
        intro: "Trois pions face à trois pions, et le roi adverse loin : pousse celui du milieu. Quoi que prennent les Noirs, un de tes pions passe.",
        exos: [
          { ref: "33.1.1", note: "seul", fen: "1k6/5ppp/8/5PPP/8/8/8/K7 w - - 0 1", sol: ["g5g6"], suite: ["h7g6", "f5f6", "g7f6", "h5h6"],
            consigne: "Tes pions f5, g5 et h5 font face aux pions noirs, et le roi noir est loin. Ouvre la route.",
            apres: "Si h7 prend en g6, pousse f6 : après la prise, ton pion h ira à dame. Le roi noir est trop loin pour l'arrêter.",
            faux: { "*": PLUS } },
          { ref: "33.1.2", note: "seul", fen: "6k1/ppp5/8/PPP5/8/8/8/7K w - - 0 1", sol: ["b5b6"], suite: ["a7b6", "c5c6", "b7c6", "a5a6"],
            consigne: "Même idée sur l'autre aile. Le roi noir est loin : ouvre la route.",
            apres: "Si a7 prend en b6, pousse c6 : après la prise, ton pion a ira à dame. Le roi noir est trop loin pour l'arrêter.",
            faux: { "*": PLUS } },
          { ref: "33.1.3", note: "seul", fen: "8/2ppp3/8/2PPP3/8/8/7k/K7 w - - 0 1", sol: ["d5d6"], suite: ["c7d6", "e5e6", "d7e6", "c5c6"],
            consigne: "Cette fois au centre. Quel pion pousses-tu ?",
            apres: "Si c7 prend en d6, pousse e6 : après la prise, ton pion c ira à dame. Le roi noir est trop loin pour l'arrêter.",
            faux: { "*": PLUS } }
        ] },
      { titre: "Pousser ou courir",
        intro: "Ton pion et celui de l'adversaire courent vers la dame. Compte les coups avant de jouer : faut-il pousser ton pion, ou courir avec ton roi ?",
        exos: [
          { ref: "33.2.1", note: "seul", fen: "8/8/8/2k5/2p4P/8/8/3K4 w - - 0 1", sol: ["h4h5"],
            consigne: "Le roi noir est loin de ton pion h4, et ton roi est près du pion c4. Que fais-tu ?",
            apres: "Le roi noir ne rattrapera pas ton pion h. Et si le pion c4 avance, ton roi l'arrête.",
            faux: { "*": PLUS } },
          { ref: "33.2.2", note: "mieux", fen: "8/8/8/7k/P5p1/3K4/8/8 w - - 0 1", sol: ["d3e2"], aussi: [],
            consigne: "Cette fois, le pion noir g4 va plus vite que ton pion a4. Cours d'abord l'arrêter avec ton roi.",
            apres: "Ton roi arrêtera le pion g4. Le roi noir, lui, est trop loin pour arrêter ton pion a4.",
            idee: "L'idée de la leçon : ton roi part tout de suite vers le pion g4.",
            mieux: "Arrête d'abord le pion noir avec ton roi.",
            faux: { "*": PLUS } }
        ] },
      { titre: "Faire dame avec échec",
        intro: "Dans une course, chacun va faire dame. Si ta dame arrive avec échec, l'adversaire perd un coup : souvent, il n'a plus le temps de faire la sienne.",
        exos: [
          { ref: "33.3.1", note: "mieux", fen: "k7/6P1/8/8/7K/8/1p6/8 w - - 0 1", sol: ["g7g8q"], aussi: [],
            consigne: "Les deux pions vont faire dame. Fais la tienne en premier, avec échec.",
            apres: "Échec : le roi noir doit bouger, et ta dame a le temps d'arrêter le pion b2.",
            idee: "L'idée de la leçon : une dame en g8, avec échec.",
            mieux: "Cherche la dame qui donne échec.",
            faux: { "*": PLUS } },
          { ref: "33.3.2", note: "seul", fen: "8/1P6/8/8/8/K7/6pk/8 w - - 0 1", sol: ["b7b8q"],
            consigne: "Ton pion b7 et le pion noir g2 vont faire dame. Fais la tienne avec échec.",
            apres: "Échec sur la diagonale : le roi noir doit bouger, et ta dame a le temps d'arrêter le pion g2.",
            faux: { "*": PLUS } }
        ] },
      { titre: "Deux pions contre une tour",
        intro: "Deux pions côte à côte, tout près de la dame, peuvent battre une tour. Pousse celui que l'autre défend, et qui menace de faire dame.",
        exos: [
          { ref: "33.4.1", note: "seul", fen: "8/8/5PP1/8/5k2/7K/r7/8 w - - 0 1", sol: ["f6f7"],
            consigne: "Tes pions f6 et g6 sont à deux pas de la dame. Lequel pousses-tu ?",
            apres: "Ton pion f7 est défendu par g6, et il menace de faire dame en f8 : la tour noire ne peut pas tout arrêter.",
            faux: { "h3h4": "La tour noire ferait mat en h2.", "*": PLUS } },
          { ref: "33.4.2", note: "seul", fen: "8/8/1PP5/8/2k5/K7/7r/8 w - - 0 1", sol: ["c6c7"],
            consigne: "Même idée de l'autre côté. Lequel pousses-tu ?",
            apres: "Ton pion c7 est défendu par b6, et il menace de faire dame en c8 : la tour noire ne peut pas tout arrêter.",
            faux: { "a3a4": "La tour noire ferait mat en a2.", "*": PLUS } }
        ] },
      { titre: "L'opposition de loin",
        intro: "Au chapitre 8, les rois se faisaient face avec une case entre eux. De plus loin, avec trois cases entre eux, c'est pareil : celui qui doit bouger cède le passage.",
        exos: [
          { ref: "33.5.1", note: "table", fen: "4k3/8/8/8/8/2P2K2/8/8 w - - 0 1", sol: ["f3e4"],
            consigne: "Ton pion c3 est loin derrière. Place ton roi en face du roi noir, de loin.",
            apres: "Ton roi en e4 fait face au roi noir en e8, avec trois cases entre eux : le roi noir devra s'écarter, et ton roi passera.",
            faux: { "*": "La partie serait nulle." } },
          { ref: "33.5.2", note: "table", fen: "3k4/8/8/8/8/2K2P2/8/8 w - - 0 1", sol: ["c3d4"],
            consigne: "Même idée avec ton pion f3. Où va ton roi ?",
            apres: "Ton roi en d4 fait face au roi noir en d8, avec trois cases entre eux : le roi noir devra s'écarter, et ton roi passera.",
            faux: { "*": "La partie serait nulle." } }
        ] }
    ],
    boss: { fen: "8/pp3kpp/8/8/8/5K2/PPP3PP/8 w - - 0 1", niveau: 4, finale: true, titre: "Le boss : trois pions contre deux",
      intro: "L'ordinateur joue à son meilleur niveau. De ton côté, trois pions contre deux : fais-en un pion passé, pousse-le au bon moment, et fais une dame, puis mat. Tu peux reprendre un coup.",
      gagne: "Boss battu. Ton pion passé est arrivé au bout." }
  },
  {
    id: "damepion", num: 34, titre: "La dame contre un pion",
    desc: "Arrêter un pion avec ta dame : garder sa case, donner échec, faire venir ton roi, et voir quand c'est nulle.",
    etapes: [
      { titre: "Garder la case de la dame",
        intro: "Une dame arrête un pion de deux façons : elle garde la case où il fait dame, ou elle le cloue contre son roi.",
        exos: [
          { ref: "34.1.1", note: "mieux", fen: "7Q/8/8/8/8/k7/1p6/6K1 w - - 0 1", sol: ["h8h7"], aussi: ["h8b8", "h8c3", "h8a8", "h8h3"],
            consigne: "Le pion b2 va faire dame en b1. Garde cette case avec ta dame.",
            apres: "De h7, ta dame garde b1 : si le pion y va, tu le prends.",
            idee: "L'idée de la leçon : ta dame en h7, qui garde b1.",
            mieux: "Cherche une case d'où ta dame garde b1.",
            faux: { "*": PLUS } },
          { ref: "34.1.2", note: "mieux", fen: "Q7/8/8/8/8/8/4pk2/K7 w - - 0 1", sol: ["a8a2"], aussi: ["a8f8", "a8a7"],
            consigne: "Le pion e2 va faire dame. Cette fois, cloue-le contre son roi.",
            apres: "De a2, ta dame attaque e2, avec le roi noir juste derrière : le pion ne peut plus avancer.",
            idee: "L'idée de la leçon : ta dame en a2, qui cloue le pion.",
            mieux: "Cherche la case d'où ta dame cloue le pion contre le roi noir.",
            faux: { "*": PLUS } },
          { ref: "34.1.3", note: "mieux", fen: "K6Q/8/8/8/8/8/2kp4/8 w - - 0 1", sol: ["h8h2"], aussi: [],
            consigne: "Le pion d2 va faire dame, et ta dame est loin. Cloue-le contre son roi.",
            apres: "De h2, ta dame attaque d2, avec le roi noir juste derrière : le pion ne peut plus avancer.",
            idee: "L'idée de la leçon : ta dame en h2, qui cloue le pion.",
            mieux: "Cherche la case d'où ta dame cloue le pion contre le roi noir.",
            faux: { "*": PLUS } }
        ] },
      { titre: "L'échec qui gagne du temps",
        intro: "Ta dame est loin du pion ? Donne échec : le roi adverse doit bouger au lieu de faire dame, et ta dame se rapproche.",
        exos: [
          { ref: "34.2.1", note: "mieux", fen: "8/8/8/8/4Q3/8/4p3/5k1K w - - 0 1", sol: ["e4f4"], aussi: ["e4c4"],
            consigne: "Le pion e2 va faire dame. Donne l'échec qui rapproche ta dame.",
            apres: "Échec : le roi noir doit bouger avant de faire dame, et ta dame aura le temps de garder e1.",
            idee: "L'idée de la leçon : échec en f4, sur la colonne du roi noir.",
            mieux: "Cherche un échec qui rapproche ta dame du pion.",
            faux: { "*": PLUS } },
          { ref: "34.2.2", note: "mieux", fen: "8/8/8/8/3Q4/8/3p4/K1k5 w - - 0 1", sol: ["d4c4"], aussi: ["d4f4", "a1a2"],
            consigne: "Même idée avec le pion d2. Donne l'échec qui rapproche ta dame.",
            apres: "Échec : le roi noir doit bouger avant de faire dame, et ta dame aura le temps de garder d1.",
            idee: "L'idée de la leçon : échec en c4, sur la colonne du roi noir.",
            mieux: "Cherche un échec qui rapproche ta dame du pion.",
            faux: { "*": PLUS } }
        ] },
      { titre: "Le roi devant son pion",
        intro: "Avec des échecs, oblige le roi adverse à se mettre devant son pion. Tant qu'il y est, le pion ne peut pas avancer, et ton roi se rapproche d'un pas.",
        exos: [
          { ref: "34.3.1", note: "mieux", fen: "8/8/8/8/8/3Q4/3p4/2k4K w - - 0 1", sol: ["d3c3"], aussi: ["d3c4"],
            consigne: "Donne l'échec qui oblige le roi noir à se mettre devant son pion.",
            apres: "Le roi noir doit aller en d1, devant son pion, sinon tu prends le pion : ton roi a le temps de faire un pas.",
            idee: "L'idée de la leçon : échec en c3, pour pousser le roi noir en d1.",
            mieux: "Cherche l'échec qui pousse le roi noir devant son pion.",
            faux: { "*": PLUS } },
          { ref: "34.3.2", note: "mieux", fen: "8/8/8/8/8/4Q3/4p3/K4k2 w - - 0 1", sol: ["e3f3"], aussi: [],
            consigne: "Même idée de l'autre côté. Donne le bon échec.",
            apres: "Le roi noir doit aller en e1, devant son pion, sinon tu prends le pion : ton roi a le temps de faire un pas.",
            idee: "L'idée de la leçon : échec en f3, pour pousser le roi noir en e1.",
            mieux: "Cherche l'échec qui pousse le roi noir devant son pion.",
            faux: { "*": PLUS } }
        ] },
      { titre: "Le pion du fou",
        intro: "Contre un pion du fou, le roi adverse se cache dans le coin : si tu prends le pion, c'est pat. Mais si ton roi est tout près, il y a mieux : un mat.",
        exos: [
          { ref: "34.4.1", note: "mieux", fen: "8/8/8/8/3K4/8/2pQ4/k7 w - - 0 1", sol: ["d4c3"], aussi: ["d2c1", "d4d3"],
            consigne: "Prendre le pion c2 ferait pat. Approche ton roi : le mat arrive.",
            apres: "Ton roi est tout près : quoi que jouent les Noirs, tu fais mat en deux coups au plus.",
            idee: "L'idée de la leçon : ton roi en c3, tout près du coin.",
            mieux: "Approche ton roi du coin, sans prendre le pion.",
            faux: { "d2c2": "C'est pat : le roi noir ne peut plus bouger, et la partie est nulle.", "*": PLUS } },
          { ref: "34.4.2", note: "mieux", fen: "8/8/8/8/4K3/8/4Qp2/7k w - - 0 1", sol: ["e4f3"], aussi: ["e2f1", "e4e3"],
            consigne: "Même chose avec le pion f2. Ne fais pas pat : trouve le mat.",
            apres: "Ton roi est tout près : quoi que jouent les Noirs, tu fais mat en deux coups au plus.",
            idee: "L'idée de la leçon : ton roi en f3, tout près du coin.",
            mieux: "Approche ton roi du coin, sans prendre le pion.",
            faux: { "e2f2": "C'est pat : le roi noir ne peut plus bouger, et la partie est nulle.", "*": PLUS } }
        ] },
      { titre: "Le pion de la tour",
        intro: "Avec un pion de la tour, le roi qui défend se cache dans le coin, et le pat le sauve souvent. Quand tu attaques, cherche le mat sans faire pat. Quand tu défends, reste dans le coin.",
        exos: [
          { ref: "34.5.1", note: "mat", fen: "8/8/8/8/8/1K1Q4/p7/k7 w - - 0 1", sol: ["d3d1", "d3f1"], pat: ["b3a3", "b3c3", "b3c2", "d3e4", "d3f5", "d3g6", "d3h7", "d3c2"],
            consigne: "Ton roi est tout près. Fais mat, sans faire pat.",
            apres: "Mat : le roi noir est enfermé dans le coin par son propre pion.",
            faux: { "pat": "C'est pat : le roi noir ne peut plus bouger, et la partie est nulle." } },
          { ref: "34.5.2", note: "seul", fen: "8/PK6/8/8/4q3/8/8/6k1 w - - 0 1", sol: ["b7b8"],
            consigne: "Cette fois, c'est toi qui as le pion de la tour, et la dame noire donne échec. Où va ton roi ?",
            apres: "Ton roi reste à côté de ton pion, près du coin : la dame noire ne peut pas gagner, la partie est nulle.",
            faux: { "*": "Ton roi quitterait le coin : la dame noire gagnerait." } }
        ] }
    ],
    boss: { fen: "8/6K1/8/8/8/8/3pk3/1Q6 w - - 0 1", niveau: 4, finale: true, titre: "Le boss : la dame contre un pion",
      intro: "L'ordinateur joue à son meilleur niveau, avec un pion à un pas de la dame. Arrête-le avec des échecs, fais venir ton roi, puis fais mat. Une fois le pion pris, tu as 50 coups pour mater. Tu peux reprendre un coup.",
      gagne: "Boss battu. Aucun pion ne passe devant ta dame." }
  },
  {
    id: "matsrares", num: 35, titre: "Les mats rares",
    desc: "Mater avec deux fous, avec un pion, avec une promotion bien choisie, avec un cavalier dans le coin.",
    etapes: [
      { titre: "Deux fous côte à côte",
        intro: "Deux fous posés côte à côte font un mur : le roi adverse ne peut pas le traverser. Rapproche ce mur pour lui laisser moins de place.",
        exos: [
          { ref: "35.1.1", note: "fous", fen: "8/8/6k1/8/7B/8/2K5/3B4 w - - 0 1", sol: ["d1g4"], aussi: [],
            consigne: "Place ton fou à côté de l'autre, pour faire un mur.",
            apres: "Tes fous en g4 et h4 font un mur : le roi noir ne peut plus aller que sur 9 cases.",
            idee: "L'idée de la leçon : ton fou en g4, à côté de l'autre.",
            mieux: "Mets tes deux fous côte à côte, près du roi noir.",
            faux: { "perd": "Le roi noir prendrait ton fou.", "pat": "C'est pat : le roi noir ne peut plus bouger, et la partie est nulle." } },
          { ref: "35.1.2", note: "fous", fen: "8/4k3/8/7K/6B1/8/8/2B5 w - - 0 1", sol: ["c1f4"], aussi: [],
            consigne: "Encore un mur à construire. Quel fou bouges-tu ?",
            apres: "Tes fous en f4 et g4 font un mur : le roi noir ne peut plus aller que sur 10 cases.",
            idee: "L'idée de la leçon : ton fou en f4, à côté de l'autre.",
            mieux: "Mets tes deux fous côte à côte, près du roi noir.",
            faux: { "perd": "Le roi noir prendrait ton fou.", "pat": "C'est pat : le roi noir ne peut plus bouger, et la partie est nulle." } },
          { ref: "35.1.3", note: "fous", fen: "8/2k5/8/8/K7/B7/8/3B4 w - - 0 1", sol: ["d1b3"], aussi: [],
            consigne: "Les fous sont loin l'un de l'autre. Fais le mur qui enferme le roi noir.",
            apres: "Tes fous en a3 et b3 font un mur : le roi noir ne peut plus aller que sur 12 cases.",
            idee: "L'idée de la leçon : ton fou en b3, à côté de l'autre.",
            mieux: "Mets tes deux fous côte à côte, près du roi noir.",
            faux: { "perd": "Le roi noir prendrait ton fou.", "pat": "C'est pat : le roi noir ne peut plus bouger, et la partie est nulle." } }
        ] },
      { titre: "Le mat des deux fous",
        intro: "Pour mater avec deux fous, pousse le roi adverse dans un coin. Ton roi garde les cases autour, un fou donne échec, l'autre garde la dernière case.",
        exos: [
          { ref: "35.2.1", note: "mat", fen: "7k/8/6K1/8/5B2/1B6/8/8 w - - 0 1", sol: ["f4e5"],
            consigne: "Fais mat en un coup.",
            apres: "Mat. Ton fou e5 donne échec, ton fou b3 garde g8, et ton roi garde g7 et h7." },
          { ref: "35.2.2", note: "mat2", fen: "6k1/8/7K/8/6B1/B7/8/8 w - - 0 1", sol: ["g4e6"], reponse: "g8h8",
            consigne: "Fais mat en deux coups. Commence par un échec qui pousse le roi noir dans le coin.",
            ensuite: "Le roi noir est dans le coin. Fais mat.",
            apres: "Mat. Ton fou e6 garde g8, et ton roi garde g7 et h7." }
        ] },
      { titre: "Le pion qui fait mat",
        intro: "Un pion aussi peut faire mat, quand le roi adverse est bloqué par ses propres pions et par ton roi.",
        exos: [
          { ref: "35.3.1", note: "mat", fen: "7k/5K1p/6P1/8/8/8/8/8 w - - 0 1", sol: ["g6g7"],
            consigne: "Fais mat en un coup.",
            apres: "Mat. Ton pion g7 donne échec, ton roi le défend et garde g8, et le pion h7 bloque son propre roi." },
          { ref: "35.3.2", note: "mat", fen: "k7/p1K5/1P6/8/8/8/8/8 w - - 0 1", sol: ["b6b7"],
            consigne: "Même idée dans l'autre coin. Fais mat en un coup.",
            apres: "Mat. Ton pion b7 donne échec, ton roi le défend et garde b8, et le pion a7 bloque son propre roi." }
        ] },
      { titre: "La bonne promotion",
        intro: "Un pion qui arrive au bout ne devient pas toujours une dame. Parfois, une dame fait pat, alors qu'une tour ou un cavalier fait mat.",
        exos: [
          { ref: "35.4.1", note: "mat2", fen: "8/5P1k/5K2/8/8/8/8/8 w - - 0 1", sol: ["f7f8r"], reponse: "h7h6", pat: ["f7f8q"],
            consigne: "Fais mat en deux coups. Ton pion f7 va au bout : quelle pièce choisis-tu ?",
            ensuite: "Le roi noir n'avait qu'une case. Fais mat.",
            apres: "Mat. Avec une dame en f8, c'était pat : le roi noir n'avait plus aucun coup.",
            faux: { "f7f8q": "C'est pat : le roi noir ne peut plus bouger, et la partie est nulle." } },
          { ref: "35.4.2", note: "mat", fen: "8/6Pp/5K1k/7p/8/8/8/8 w - - 0 1", sol: ["g7g8n"],
            consigne: "Fais mat en un coup. Ton pion g7 va au bout : quelle pièce choisis-tu ?",
            apres: "Mat. Ton cavalier g8 donne échec, ton roi garde g5, g6 et g7, et les pions h5 et h7 bloquent leur roi.",
            faux: { "g7g8q": "Ta dame ne donne pas échec : ce n'est pas mat." } }
        ] },
      { titre: "Le cavalier dans le coin",
        intro: "Un roi et un cavalier ne font jamais mat contre un roi seul. Mais si le roi adverse est coincé par son propre pion, le cavalier suffit.",
        exos: [
          { ref: "35.5.1", note: "mat", fen: "8/8/8/8/3N4/8/p1K5/k7 w - - 0 1", sol: ["d4b3"],
            consigne: "Fais mat en un coup.",
            apres: "Mat. Ton cavalier b3 donne échec, ton roi garde b1 et b2, et le pion a2 bloque son propre roi." },
          { ref: "35.5.2", note: "mat2", fen: "8/8/8/8/8/p7/2K1N3/k7 w - - 0 1", sol: ["e2c1"], reponse: "a3a2",
            consigne: "Fais mat en deux coups. Enferme d'abord le roi noir dans le coin : son pion devra avancer.",
            ensuite: "Le pion noir bloque maintenant son roi. Fais mat.",
            apres: "Mat. Ton cavalier b3 donne échec, et le pion a2 bloque son propre roi." }
        ] }
    ],
    boss: { fen: "8/8/8/4k3/8/8/8/2B1KB2 w - - 0 1", niveau: 4, finale: true, titre: "Le boss : deux fous contre un roi",
      intro: "L'ordinateur n'a plus que son roi. Fais un mur avec tes fous, pousse le roi noir dans un coin, puis fais mat. Tu as 50 coups. Tu peux reprendre un coup.",
      gagne: "Boss battu. Même les mats rares, tu sais les faire." }
  }
];
const badges = [
  { id: "ch_tours", titre: "Tour de force", cond: "Finir les leçons du chapitre 32 : Les finales de tours", dessin: "une tour et une ancre",
    texte: "Ta tour derrière ton pion, le roi adverse coupé, les échecs par derrière : les finales de tours n'ont plus de secret." },
  { id: "ch_pionpasse", titre: "Passe-muraille", cond: "Finir les leçons du chapitre 33 : Le pion passé", dessin: "un pion et un mur fendu",
    texte: "Tes pions passent à travers ceux de l'adversaire, et arrivent les premiers." },
  { id: "ch_damepion", titre: "Halte-là", cond: "Finir les leçons du chapitre 34 : La dame contre un pion", dessin: "une dame et un panneau stop",
    texte: "Un pion à un pas de la dame ne te fait pas peur : ta dame l'arrête." },
  { id: "ch_matsrares", titre: "Oiseau rare", cond: "Finir les leçons du chapitre 35 : Les mats rares", dessin: "un cavalier et un diamant",
    texte: "Deux fous, un pion, un cavalier dans le coin : tu connais les mats que presque personne ne sait faire." },
  { id: "finales5_fini", titre: "Fin connaisseur", cond: "Finir les leçons des quatre chapitres de Finales avancées", dessin: "deux fous côte à côte",
    texte: "Toute la section Finales avancées est faite. Une finale, pour toi, c'est une partie qu'on sait gagner." }
];
module.exports = { section, chapitres, badges, FAUX_MIEUX };
