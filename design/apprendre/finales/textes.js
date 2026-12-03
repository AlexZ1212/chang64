/* Section « Finales » d'Apprendre, chapitres 17 a 19 (2026-12-02) : proposition
   a relire par Alexandre, en francais seulement. Rien ici n'est dans le site :
   apres son accord, chaque chapitre devient un fichier de src/chemin/.
   Meme forme que les chapitres publies (src/chemin/LISEZ-MOI.md). « aussi » :
   exercice note comme en Strategie (chapitre 17) ; « controle » : un seul coup
   garde le resultat (chapitres 18 et 19). Verification : verifie.js. */
const FAUX_MIEUX = "Ce coup se joue, mais il y a mieux.";
const section = { id: "finales4", de: "mattour", titre: "Finales", desc: "Quand il reste peu de pièces : mater avec une tour, mener un pion à dame, arrêter celui de l'autre." };
const chapitres = [
  {
    id: "mattour", num: 17, titre: "Mater avec une tour", finale: "kr",
    desc: "Enfermer le roi adverse avec ta tour, approcher ton roi, puis faire mat.",
    etapes: [
      { titre: "Fermer la cage",
        intro: "Le roi adverse ne peut pas traverser la ligne de ta tour : c'est une cage. Cherche la ligne qui lui laisse le moins de place.",
        exos: [
          { fen: "8/8/8/7k/1K6/8/8/2R5 w - - 0 1", sol: ["c1g1"], aussi: [],
            consigne: "Enferme le roi noir sur la colonne du bord.",
            apres: "Ta tour tient la colonne g : le roi noir ne peut plus quitter la colonne h.",
            idee: "L'idée de la leçon : ta tour en g1, pour enfermer le roi noir sur la colonne h.",
            mieux: "Cherche la colonne juste à côté du roi noir." },
          { fen: "7R/8/8/8/6k1/8/8/6K1 w - - 0 1", sol: ["h8f8"], aussi: [],
            consigne: "Le roi noir est sur la colonne g. Enferme-le entre ta tour et le bord.",
            apres: "Ta tour tient la colonne f : il ne reste au roi noir que les colonnes g et h.",
            idee: "L'idée de la leçon : ta tour en f8, pour ne laisser au roi noir que les colonnes g et h.",
            mieux: "Cherche la colonne juste à côté du roi noir." },
          { fen: "8/8/8/8/1k6/8/R2K4/8 w - - 0 1", sol: ["a2c2"], aussi: [],
            consigne: "Ferme la cage, sur une case que ton roi défend.",
            apres: "Ta tour tient la colonne c, et ton roi la défend : le roi noir ne peut pas la chasser.",
            idee: "L'idée de la leçon : ta tour en c2, défendue par ton roi.",
            mieux: "Cherche la colonne juste à côté du roi noir, près de ton roi." }
        ] },
      { titre: "La tour attaquée",
        intro: "Le roi adverse attaque ta tour ? Éloigne-la sur la même ligne, ou défends-la avec ton roi. Dans les deux cas, la cage reste fermée.",
        exos: [
          { fen: "8/7k/6R1/8/8/8/6K1/8 w - - 0 1", sol: ["g6g4", "g6g3"], aussi: ["g6g5"],
            consigne: "Le roi noir attaque ta tour. Sauve-la sans quitter la colonne g.",
            apres: "Ta tour tient toujours la colonne g : le roi noir reste enfermé sur la colonne h.",
            idee: "L'idée de la leçon : ta tour plus loin sur la colonne g, en g3 ou g4.",
            mieux: "Ta tour doit rester sur la colonne g." },
          { fen: "8/8/8/8/8/3R4/4k3/1K6 w - - 0 1", sol: ["b1c2"], aussi: [],
            consigne: "Le roi noir attaque ta tour. Cette fois, ne la bouge pas.",
            apres: "Ton roi défend ta tour : la cage reste fermée, et ton roi s'est approché.",
            idee: "L'idée de la leçon : ton roi en c2, pour défendre ta tour.",
            mieux: "Cherche comment défendre ta tour avec ton roi." }
        ] },
      { titre: "Ton roi vient aider",
        intro: "Ta tour ne peut pas faire mat toute seule. Quand la cage est fermée, laisse ta tour en place et approche ton roi.",
        exos: [
          { fen: "8/8/8/2R5/5k2/8/2K5/8 w - - 0 1", sol: ["c2d3"], aussi: [],
            consigne: "Ta tour ferme la cinquième rangée. Approche ton roi.",
            apres: "Ta tour garde la cinquième rangée, et ton roi garde e3 et e4 : la cage du roi noir a rétréci.",
            idee: "L'idée de la leçon : ton roi en d3, pour aider ta tour.",
            mieux: "Ta tour est bien placée. Avance ton roi vers le roi noir, en diagonale." },
          { fen: "6K1/8/8/7k/1R6/8/8/8 w - - 0 1", sol: ["g8f7"], aussi: [],
            consigne: "Ta tour ferme la quatrième rangée. Par où passe ton roi ?",
            apres: "De f7, ton roi garde g6 : la cage du roi noir a rétréci.",
            idee: "L'idée de la leçon : ton roi en f7, pour aider ta tour.",
            mieux: "Ta tour est bien placée. Approche ton roi, sur une case qui touche g6." }
        ] },
      { titre: "Le coup d'attente",
        intro: "Parfois, tes pièces sont bien placées, mais c'est à toi de jouer. Fais un coup de tour qui ne change rien : le roi adverse devra bouger.",
        exos: [
          { fen: "8/8/8/1R6/8/3K4/8/2k5 w - - 0 1", sol: ["b5b6", "b5b7", "b5b8", "b5b4", "b5b3"], reponse: "c1d1",
            consigne: "Fais mat en deux coups. Attends d'abord un coup avec ta tour, sans quitter la colonne b.",
            ensuite: "Le roi noir a dû se mettre en face du tien. Fais mat.",
            apres: "Mat. Le roi noir n'avait qu'une case, d1, juste en face de ton roi." },
          { fen: "8/8/7k/8/7K/8/8/6R1 w - - 0 1", sol: ["g1g2", "g1g3", "g1g4", "g1g5"], aussi: [],
            consigne: "Les rois se font face, mais c'est à toi de jouer. Fais un coup d'attente, sans ouvrir la cage.",
            apres: "Le roi noir n'a plus qu'un coup, h7 : il recule, et ton roi pourra avancer.",
            idee: "L'idée de la leçon : un coup d'attente de ta tour, sur la colonne g.",
            mieux: "Garde ton roi en face, et ta tour sur la colonne g." }
        ] },
      { titre: "L'échec au bon moment",
        intro: "Les rois se font face, avec une case entre eux, et c'est à toi ? Donne échec sur la ligne du roi adverse : il doit reculer.",
        exos: [
          { fen: "8/8/8/8/1k1K4/8/8/4R3 w - - 0 1", sol: ["e1b1"], aussi: [],
            consigne: "Les rois se font face. Donne l'échec qui pousse le roi noir vers le bord.",
            apres: "Ton roi garde c3, c4 et c5 : le roi noir doit aller sur la colonne a.",
            idee: "L'idée de la leçon : échec en b1, pour pousser le roi noir au bord.",
            mieux: "Cherche l'échec qui pousse le roi noir vers le bord." },
          { fen: "8/7R/8/k7/3K4/8/8/8 w - - 0 1", sol: ["d4c5"], aussi: [], suite: ["a5a4", "h7h3", "a4a5", "h3a3"], suiteMat: true,
            consigne: "Trouve le mat en trois coups. D'abord, mets ton roi en face du roi noir.",
            apres: "Ton roi en face, un coup d'attente, puis l'échec : c'est mat.",
            idee: "L'idée de la leçon : ton roi en c5, en face du roi noir.",
            mieux: "Cherche ton roi en face du roi noir, puis l'attente, puis l'échec." }
        ] }
    ],
    boss: { fen: "8/p7/8/3k4/8/8/8/4K2R w - - 0 1", niveau: 4, finale: true, titre: "Le boss : ta tour contre un pion",
      intro: "L'ordinateur joue à son meilleur niveau, avec un roi et un pion. Prends le pion, ferme la cage, puis fais mat. Une fois le pion pris, tu as 50 coups pour mater. Tu peux reprendre un coup.",
      gagne: "Boss battu. Tu sais faire mat avec une tour." }
  },
  {
    id: "roipions", num: 18, titre: "Le roi et ses pions", finale: "kp",
    desc: "Mener un pion à dame, arrêter celui de l'autre, et choisir le bon chemin pour ton roi.",
    etapes: [
      { titre: "Les trois cases à viser",
        intro: "Regarde deux rangées devant ton pion : la case en face, et ses deux voisines. Si ton roi se pose sur l'une des trois, ton pion ira à dame. C'est vrai jusqu'à la quatrième rangée, sauf pour un pion du bord.",
        exos: [
          { fen: "8/8/1k6/8/4P3/2K5/8/8 w - - 0 1", sol: ["c3d4"], controle: "meilleur",
            consigne: "Ton pion est en e4 : ses trois cases sont d6, e6 et f6. Approche ton roi.",
            apres: "De d4, ton roi arrivera sur l'une des trois cases, quoi que jouent les Noirs.",
            faux: { "*": "Le roi noir arriverait à temps devant ton pion : la partie serait nulle." } },
          { fen: "8/8/3k4/8/K1P5/8/8/8 w - - 0 1", sol: ["a4b5"], controle: "meilleur",
            consigne: "Ton pion est en c4 : ses trois cases sont b6, c6 et d6. Trouve le bon pas.",
            apres: "De b5, ton roi touche b6 et c6. Si le roi noir va en c7 pour les garder, joue ton roi en c5, face à lui : il devra céder.",
            faux: { "*": "Le roi noir garderait les trois cases : la partie serait nulle." } },
          { fen: "8/8/8/2k5/8/8/4P3/4K3 w - - 0 1", sol: ["e1f2"], controle: "meilleur",
            consigne: "Ton pion est en e2 : ses trois cases sont d4, e4 et f4. Le roi noir touche d4 : passe de l'autre côté.",
            apres: "Par f2, ton roi ira vers e4 ou f4, loin du roi noir.",
            faux: { "*": "Le roi noir arriverait à temps devant ton pion : la partie serait nulle." } }
        ] },
      { titre: "Le pion du bord",
        intro: "Sur la colonne a ou h, le coin décide de tout. Si le roi adverse s'y installe devant ton pion, la partie est nulle. Quand tu attaques, barre-lui la route. Quand tu défends, cours vers le coin.",
        exos: [
          { fen: "3k4/8/1K6/8/P7/8/8/8 w - - 0 1", sol: ["b6b7"], controle: "meilleur",
            consigne: "Le roi noir veut aller dans le coin a8. Barre-lui la route.",
            apres: "Ton roi garde a8, b8 et c8 : le roi noir ne passera pas, et ton pion ira à dame.",
            faux: { "*": "Le roi noir atteindrait le coin : la partie serait nulle." } },
          { fen: "8/8/8/8/p7/1k6/3K4/8 w - - 0 1", sol: ["d2c1"], controle: "meilleur",
            consigne: "Le pion noir veut aller en a1. Sauve la nulle : approche ton roi du coin.",
            apres: "De c1, ton roi touche b1 et b2, tout près du coin : le pion noir n'ira pas à dame.",
            faux: { "*": "Le roi noir te fermerait le coin, et son pion irait à dame." } }
        ] },
      { titre: "Deux pions qui se gardent",
        intro: "Deux pions voisins peuvent se garder sans ton roi. Si l'adversaire avance un pion, va l'arrêter : les tiens t'attendront.",
        exos: [
          { fen: "5k2/8/8/2P5/1P2K3/7p/8/8 w - - 0 1", sol: ["e4f3"], controle: "meilleur",
            consigne: "Ton pion b4 défend ton pion c5. Va arrêter le pion noir.",
            apres: "Le pion h3 ne passera plus. Et si le roi noir va prendre b4, ton pion c5 ira à dame.",
            faux: { "*": "Le pion noir irait à dame." } },
          { fen: "8/8/k7/8/2KPP1p1/8/8/8 w - - 0 1", sol: ["c4d3"], controle: "meilleur",
            consigne: "Tes pions d4 et e4 sont côte à côte. Va arrêter le pion noir.",
            apres: "De d3, ton roi rattrape le pion g4, et il reste à côté de tes pions.",
            faux: { "*": "Ton roi ne rattraperait plus le pion noir : tu perdrais ta victoire." } }
        ] },
      { titre: "Le pion loin du roi",
        intro: "Un pion passé n'a plus aucun pion adverse pour l'arrêter. S'il est loin du roi adverse, ce roi doit courir après lui, et il laisse ses autres pions seuls.",
        exos: [
          { fen: "8/8/6pp/8/4kP1P/P7/2K5/8 w - - 0 1", sol: ["a3a4"], controle: "meilleur",
            consigne: "Le roi noir attaque ton pion f4, mais ton pion a3 est loin de lui. Que joues-tu ?",
            apres: "Si le roi noir prend f4, il ne rattrape plus ton pion a. S'il court après lui, ton roi va aider tes pions de l'autre côté.",
            faux: { "*": "Le roi noir aurait le temps de prendre f4 et d'arrêter ton pion a : la victoire t'échapperait." } },
          { fen: "8/8/8/7p/1Pk3pP/6P1/3K4/8 w - - 0 1", sol: ["d2e3"], controle: "meilleur",
            consigne: "Ton pion b4 est perdu. Pendant que le roi noir le prend, où va ton roi ?",
            apres: "De e3, ton roi va en f4 et attaque le pion g4. Le roi noir est trop loin pour le défendre.",
            faux: { "*": "Ton roi n'arriverait pas assez vite sur les pions noirs : la victoire t'échapperait." } }
        ] },
      { titre: "Un chemin, deux buts",
        intro: "Pour un roi, le chemin en diagonale est aussi court que le chemin droit. Choisis celui qui sert deux fois.",
        exos: [
          { fen: "8/7K/7p/8/3P3k/8/8/8 w - - 0 1", sol: ["h7g6"], controle: "meilleur",
            consigne: "Tu peux prendre le pion h6, mais il y a mieux : attaque-le, et barre la route au roi noir.",
            apres: "De g6, ton roi garde f5 et g5, et il attaque toujours h6. Le roi noir ne rattrapera pas ton pion d4.",
            faux: { "h7h6": "Le roi noir rattraperait ton pion d4 : la partie serait nulle.", "*": "Le roi noir rattraperait ton pion d4 : la partie serait nulle." } },
          { fen: "5k2/1K6/8/2p1P3/8/8/8/8 w - - 0 1", sol: ["b7c6"], controle: "meilleur",
            consigne: "Le pion noir court vers la dame. Sauve la nulle : trouve le pas qui sert deux fois.",
            apres: "De c6, ton roi attaque c5 et s'approche de d7, pour aider ton pion e5. Si le pion noir avance, ton pion ira à dame lui aussi.",
            faux: { "*": "Le pion noir irait à dame, et ton pion serait arrêté." } }
        ] }
    ],
    boss: { fen: "8/5pp1/4k2p/8/8/P3K2P/5PP1/8 w - - 0 1", niveau: 4, finale: true, titre: "Le boss : un pion de plus",
      intro: "L'ordinateur joue à son meilleur niveau. Tu as un pion de plus, loin de son roi. Fais avancer ton roi, pousse ce pion au bon moment, et fais une dame, puis mat. Pas de pendule, et tu peux reprendre un coup.",
      gagne: "Boss battu. Tu sais mener un pion à dame." }
  },
  {
    id: "contrepion", num: 19, titre: "Une pièce contre un pion",
    desc: "Arrêter un pion avec un fou, un cavalier ou une tour : trouver la bonne case, au bon moment.",
    etapes: [
      { titre: "Le fou garde la route",
        intro: "Un fou arrête un pion de loin : il lui suffit de garder une case devant lui. Choisis une case où le roi adverse ne le chasse pas tout de suite.",
        exos: [
          { fen: "8/6B1/8/6K1/8/5p2/3k4/8 w - - 0 1", sol: ["g7d4"], controle: "meilleur",
            consigne: "Le pion noir est à deux pas de la dame. Sauve la nulle : garde f2 avec ton fou.",
            apres: "De d4, ton fou garde f2. Si le pion y va, tu le prends : même si le roi noir reprend, la partie est nulle.",
            faux: { "*": "Le pion noir irait à dame." } },
          { fen: "4K3/8/5B2/3k4/8/5p2/8/8 w - - 0 1", sol: ["f6h4"], controle: "meilleur",
            consigne: "Garde f2 avec ton fou, sans le donner : le roi noir touche d4.",
            apres: "De h4, ton fou garde f2 à l'abri. Le pion noir ne fera pas dame.",
            faux: { "f6d4": "Le roi noir prendrait ton fou.", "*": "Le pion noir irait à dame." } },
          { fen: "5K2/8/1P6/8/3B4/5k2/4p3/8 w - - 0 1", sol: ["d4c3"], controle: "meilleur",
            consigne: "Les deux camps ont un pion. Arrête le pion noir en gardant e1, et le tien gagnera la course.",
            apres: "De c3, ton fou garde e1. Si le pion y va, tu le prends : même si le roi noir reprend, ton pion b6 ira à dame.",
            faux: { "d4f2": "Le roi noir prendrait ton fou : tu ne gagnerais plus.", "*": "Le pion noir irait à dame : tu ne gagnerais plus." } }
        ] },
      { titre: "Le cavalier gagne un coup",
        intro: "Un cavalier voit peu de cases. Mais un échec oblige le roi adverse à bouger : tu gagnes un coup pour te rapprocher du pion.",
        exos: [
          { fen: "8/8/8/1N1K1k2/8/8/2p5/8 w - - 0 1", sol: ["b5d4"], controle: "meilleur",
            consigne: "Le pion noir est à un pas de la dame. Trouve l'échec qui le rattrape.",
            apres: "Échec, et ton cavalier attaque c2 : tu prends le pion au coup suivant.",
            faux: { "*": "Le pion noir irait à dame." } },
          { fen: "8/8/7k/8/4K2N/8/7p/8 w - - 0 1", sol: ["h4f5"], controle: "meilleur", suite: ["h6g5", "f5g3"], suiteCalme: true,
            consigne: "Encore un pion à un pas de la dame. Donne l'échec, puis va garder h1.",
            apres: "De g3, ton cavalier garde h1 : si le pion fait dame, tu la prends.",
            faux: { "*": "Le pion noir irait à dame." } }
        ] },
      { titre: "La tour sépare le roi de son pion",
        intro: "Un pion a besoin de son roi. Mets ta tour sur une rangée entre les deux : le roi adverse ne peut plus aider son pion.",
        exos: [
          { fen: "3K4/8/k7/8/p7/6R1/8/8 w - - 0 1", sol: ["g3g5"], controle: "meilleur",
            consigne: "Ton roi est loin. Sépare le roi noir de son pion.",
            apres: "Ta tour tient la cinquième rangée : le roi noir ne passe plus. Si le pion avance seul, ta tour ira le prendre.",
            faux: { "*": "Le roi noir rejoindrait son pion : tu ne gagnerais plus." } },
          { fen: "6K1/8/3k4/8/3p4/7R/8/8 w - - 0 1", sol: ["h3h5"], controle: "meilleur",
            consigne: "Même idée, avec un pion au centre. Sépare le roi noir de son pion.",
            apres: "Ta tour tient la cinquième rangée : le roi noir ne peut plus aider son pion d4.",
            faux: { "*": "Le roi noir rejoindrait son pion : tu ne gagnerais plus." } }
        ] },
      { titre: "Ton roi arrive à temps",
        intro: "Quand le roi adverse est déjà près de son pion, ta tour a besoin du tien. Choisis le côté par où il arrivera à temps.",
        exos: [
          { fen: "8/3K4/8/2k5/R2p4/8/8/8 w - - 0 1", sol: ["d7e6"], controle: "meilleur",
            consigne: "Ta tour attaque le pion, mais le roi noir le défend. Approche ton roi.",
            apres: "De e6, ton roi passe de l'autre côté du pion : il arrivera à temps pour aider ta tour.",
            faux: { "*": "Ton roi arriverait un coup trop tard : tu ne gagnerais plus." } },
          { fen: "6R1/8/6K1/8/5k2/6p1/8/8 w - - 0 1", sol: ["g6h5"], controle: "meilleur",
            consigne: "Ton roi cache le pion à ta tour, et le roi noir barre le milieu. Par où passes-tu ?",
            apres: "De h5, ton roi laisse ta tour attaquer g3, et il arrive en h4, puis en h3.",
            faux: { "*": "Ton roi arriverait un coup trop tard : tu ne gagnerais plus." } }
        ] },
      { titre: "Le fou et le bon coin",
        intro: "Un fou et un pion du bord gagnent si le fou voit le coin où le pion fait dame. Sinon, le roi adverse s'installe dans ce coin : c'est nulle.",
        exos: [
          { fen: "8/1k6/8/P7/6K1/8/8/1B6 w - - 0 1", sol: ["b1d3"], controle: "meilleur",
            consigne: "Ton fou voit les cases de la couleur de a8 : c'est le bon coin. Empêche le roi noir de venir en a6 prendre ton pion.",
            apres: "De d3, ton fou garde a6 et b5 : ton roi a le temps de venir aider ton pion.",
            faux: { "*": "Le roi noir arriverait sur ton pion ou devant lui : la partie serait nulle." } },
          { fen: "8/p7/8/8/b2k4/8/8/4K3 w - - 0 1", sol: ["e1d2"], controle: "meilleur",
            consigne: "Le fou noir ne voit pas le coin a1. Sauve la nulle : cours vers ce coin.",
            apres: "De d2, ton roi ira en c1, puis en b1 ou b2 : personne ne peut le chasser du coin.",
            faux: { "*": "Le roi noir te fermerait la route du coin, et son pion irait à dame." } }
        ] }
    ],
    boss: { fen: "8/8/8/2p1k3/5p2/8/8/R3K3 w - - 0 1", niveau: 4, finale: true, titre: "Le boss : ta tour contre deux pions",
      intro: "L'ordinateur joue à son meilleur niveau, avec un roi et deux pions. Sépare son roi de ses pions, prends-les, puis fais mat avec ta tour. Une fois les pions pris, tu as 50 coups pour mater. Tu peux reprendre un coup.",
      gagne: "Boss battu. Aucun pion ne t'échappe." }
  }
];
const badges = [
  { id: "ch_mattour", titre: "La bonne distance", cond: "Finir les leçons du chapitre 17 : Mater avec une tour" },
  { id: "ch_roipions", titre: "Pion d'avenir", cond: "Finir les leçons du chapitre 18 : Le roi et ses pions" },
  { id: "ch_contrepion", titre: "Fin de course", cond: "Finir les leçons du chapitre 19 : Une pièce contre un pion" },
  { id: "finales_fini", titre: "Finaliste", cond: "Finir les leçons des trois chapitres de finales" }
];
module.exports = { section, chapitres, badges, FAUX_MIEUX };
