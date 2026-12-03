/* Section « Ouvertures » d'Apprendre, chapitres 20 et 21 (2026-12-03) : proposition
   a relire par Alexandre, en francais seulement. Rien ici n'est dans le site :
   apres son accord, chaque chapitre devient un fichier de src/chemin/.
   Meme forme que les chapitres publies (src/chemin/LISEZ-MOI.md). « ligne » :
   les coups qui menent a la position (releve.json donne la position et l'avis de
   Stockfish a la profondeur 20). « noir » : le joueur a les Noirs, en bas.
   « aussi » : note comme en Strategie ; « controle » : un seul coup clair. */
const FAUX_MIEUX = "Ce coup se joue, mais il y a mieux.";
const section = { id: "ouvertures", de: "blancs", titre: "Ouvertures", desc: "Savoir quoi jouer au début, avec les Blancs puis avec les Noirs, et comprendre chaque coup." };
const chapitres = [
  {
    id: "blancs", num: 20, titre: "Ouvrir avec les Blancs",
    desc: "L'italienne, un début à garder pour toutes tes parties : l'idée de chaque coup, les fautes à punir, et la suite.",
    etapes: [
      { titre: "Le petit pion prépare le grand",
        intro: "Au chapitre 7, tu as sorti ton cavalier en f3 et ton fou en c4 : c'est l'italienne. Voici son plan : un petit pion en c3, puis le pion de ta dame en d4. Si les Noirs prennent en d4, tu reprends avec c3, et tu as deux pions au centre.",
        exos: [
          { ref: "20.1.1", ligne: "e4 e5 Nf3 Nc6 Bc4 Bc5 O-O h6", sol: ["c2c3"], aussi: ["d2d4"],
            consigne: "Les Noirs ont perdu un coup avec h6. Prépare d4 par un petit coup de pion.",
            apres: "Ton pion c3 garde la case d4. Si le fou noir reste en c5, ton pion l'attaquera en arrivant en d4.",
            idee: "L'idée de la leçon : c3 d'abord, pour pouvoir reprendre en d4 avec un pion.",
            mieux: "Cherche le petit coup de pion qui garde la case d4." },
          { ref: "20.1.2", ligne: "e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nge7", sol: ["d2d4"], aussi: ["e1g1"],
            consigne: "Ton pion c3 est prêt. Avance le pion de ta dame et attaque le fou noir.",
            apres: "Tes deux pions sont côte à côte au centre, et ton pion d4 attaque le fou.",
            idee: "L'idée de la leçon : d4, pour prendre le centre et attaquer le fou.",
            mieux: "Cherche le pion qui prend le centre et attaque le fou c5." },
          { ref: "20.1.3", ligne: "e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d4 exd4 cxd4 Bb6", sol: ["e4e5"], aussi: [],
            consigne: "Tu as le centre, et le fou noir s'est retiré. Avance un pion et chasse le cavalier f6.",
            apres: "Ton pion attaque le cavalier f6, et ton centre avance encore.",
            idee: "L'idée de la leçon : e5, pour chasser le cavalier f6.",
            mieux: "Cherche le pion du centre qui attaque le cavalier f6." }
        ] },
      { titre: "La française et la sicilienne",
        intro: "Quand les Noirs ne répondent pas e5, garde la même idée : un pion en e4, puis un pion en d4, et des pièces qui les défendent. Deux réponses fréquentes : la française, avec un pion en e6, et la sicilienne, avec un pion en c5.",
        exos: [
          { ref: "20.2.1", ligne: "e4 e6 d4 d5 e5 c5", sol: ["c2c3"], aussi: [],
            consigne: "C'est la française. Le pion c5 attaque ton pion d4. Défends-le avec un autre pion.",
            apres: "Si les Noirs prennent en d4, tu reprendras avec ton pion c3 : ton centre tient.",
            idee: "L'idée de la leçon : c3, pour reprendre en d4 avec un pion.",
            mieux: "Cherche le pion qui défend d4." },
          { ref: "20.2.2", ligne: "e4 c5 Nf3 Nc6 d4 cxd4 Nxd4 Nf6 Nc3 e5", sol: ["d4b5"], aussi: [],
            consigne: "C'est la sicilienne. Le pion e5 attaque ton cavalier, mais ne garde plus d6. Va viser d6, sur une case que le fou c8 n'attaquera pas si le pion d7 avance.",
            apres: "Ton cavalier vise d6, que plus aucun pion noir ne garde.",
            idee: "L'idée de la leçon : le cavalier en b5, pour viser le trou laissé en d6.",
            mieux: "Deux cases visent d6. Garde celle qui n'est pas sur la route du fou c8." }
        ] },
      { titre: "Où fuit la dame noire ?",
        intro: "Dans la scandinave, les Noirs sortent leur dame, et ton cavalier c3 l'attaque : tu l'as vu au chapitre 7. Regarde maintenant où elle s'enfuit. Selon la case, ta réponse change.",
        exos: [
          { ref: "20.3.1", ligne: "e4 d5 exd5 Qxd5 Nc3 Qe6", sol: ["f1e2"], aussi: [],
            consigne: "La dame noire te donne échec. Pare-le en sortant une pièce, et garde f3 pour ton autre cavalier.",
            apres: "Ton fou pare l'échec. Ensuite, ton cavalier ira en f3, et tu pourras roquer.",
            idee: "L'idée de la leçon : parer l'échec avec le fou, et garder f3 pour le cavalier.",
            mieux: "Cherche la pièce qui pare l'échec sans prendre la route du cavalier g1 ni du fou." },
          { ref: "20.3.2", ligne: "e4 d5 exd5 Qxd5 Nc3 Qc6", sol: ["f1b5"], controle: "meilleur", suite: ["c6b5", "c3b5"],
            consigne: "La dame noire est sur la même diagonale que son roi. Profites-en.",
            apres: "La dame était clouée devant son roi : tu gagnes une dame contre un fou.",
            faux: { "*": "La dame noire est en c6, son roi en e8 : trouve la pièce qui la cloue." } }
        ] },
      { titre: "Les Noirs copient tes coups",
        intro: "Dans la défense russe, ton cavalier prend en e5, et les Noirs te copient : leur cavalier prend en e4. C'est à toi de jouer : ta dame vient en e2 et attaque ce cavalier. Derrière lui, sur la même colonne, il y a leur roi.",
        exos: [
          { ref: "20.4.1", ligne: "e4 e5 Nf3 Nf6 Nxe5 Nxe4 Qe2 d5", sol: ["d2d3"], aussi: [],
            consigne: "Les Noirs ont défendu leur cavalier avec le pion d5. Attaque-le une fois de plus, avec un pion.",
            apres: "Ton pion et ta dame attaquent le cavalier e4. S'il s'en va, ton cavalier e5 bouge et découvre l'échec de ta dame.",
            idee: "L'idée de la leçon : d3, pour attaquer le cavalier posé devant le roi noir.",
            mieux: "Cherche le pion qui attaque le cavalier e4." },
          { ref: "20.4.2", ligne: "e4 e5 Nf3 Nf6 Nxe5 Nxe4 Qe2 Nf6", sol: ["e5c6"], controle: "meilleur", suite: ["f8e7", "c6d8"],
            consigne: "Le cavalier noir s'est enfui. Découvre l'échec de ta dame : choisis une case d'où ton cavalier attaque la dame noire, et où rien ne peut le prendre.",
            apres: "Les Noirs ont dû parer l'échec, et ton cavalier a pris leur dame.",
            faux: { "e5f7": "Le roi noir prendrait ton cavalier. Cherche l'autre case d'où il attaque la dame noire.", "*": "Ton cavalier e5 cache ta dame : trouve la case d'où il attaque la dame noire." } }
        ] },
      { titre: "Et après le roque ?",
        intro: "Ton roi est à l'abri et tes pièces sont sorties. Avant chaque coup, pose-toi deux questions. Quelle colonne est ouverte pour ma tour ? Que voudrait jouer l'adversaire ?",
        exos: [
          { ref: "20.5.1", ligne: "e4 e5 Nf3 Nc6 Bc4 Bc5 c3 d6 d4 exd4 cxd4 Bb6 h3 Nf6 O-O Nxe4", sol: ["f1e1"], aussi: [],
            consigne: "Le cavalier noir a pris en e4, et le roi noir n'a pas roqué. Mets ta tour sur la bonne colonne.",
            apres: "Ta tour attaque le cavalier e4, cloué devant son roi.",
            idee: "L'idée de la leçon : la tour en e1, sur la colonne ouverte, face au roi noir.",
            mieux: "Cherche la colonne où le cavalier et le roi noirs sont l'un derrière l'autre." },
          { ref: "20.5.2", ligne: "e4 e5 Nf3 Nc6 Bc4 Bc5 c3 d6 d4 exd4 cxd4 Bb6 O-O h6 Nc3 Nf6 Re1 O-O", sol: ["h2h3"], aussi: [],
            consigne: "Les Noirs voudraient mettre leur fou en g4, pour clouer ton cavalier f3 sur ta dame. Empêche-les.",
            apres: "Si le fou vient en g4, ton pion h3 le prend.",
            idee: "L'idée de la leçon : h3, pour garder la case g4.",
            mieux: "Cherche le petit coup de pion qui garde la case g4." }
        ] }
    ],
    liens: ["partie-italienne", "defense-francaise", "defense-sicilienne", "defense-scandinave", "defense-russe"],
    boss: { ligne: "e4 e5 Nf3 Nc6 Bc4 Bc5", niveau: 3, titre: "Le boss : une partie italienne",
      intro: "L'ordinateur joue au niveau 3, avec toutes ses pièces. Tu pars de l'italienne : prends le centre, roque, et guette les fautes. Pas de pendule, et tu peux reprendre un coup.",
      gagne: "Boss battu. Tu sais ouvrir avec les Blancs." }
  },
  {
    id: "noirs", num: 21, titre: "Répondre avec les Noirs",
    desc: "Contre e4 comme contre d4 : quoi répondre, comment casser le centre des Blancs, et quoi faire ensuite.",
    etapes: [
      { titre: "Le cavalier blanc saute en g5",
        intro: "Dans ce chapitre, tu as les Noirs. Contre e4, réponds e5, puis sors ton cavalier en c6. Le fou blanc vient souvent en c4, et le cavalier blanc saute parfois en g5 : tous deux visent f7. Défends f7, ou barre la route du fou.",
        exos: [
          { ref: "21.1.1", noir: true, ligne: "e4 e5 Nf3 Nc6 Bc4 Nf6 d3 Bc5 Ng5", sol: ["e8g8"], aussi: [],
            consigne: "Le cavalier et le fou blancs visent ton pion f7. Ajoute-lui un défenseur, et mets ton roi à l'abri.",
            apres: "Ton pion f7 est défendu par ton roi et par ta tour.",
            idee: "L'idée de la leçon : roquer, pour défendre f7 avec la tour.",
            mieux: "Cherche le coup qui met ton roi à l'abri et défend f7 une fois de plus." },
          { ref: "21.1.2", noir: true, ligne: "e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5", sol: ["d7d5"], aussi: [],
            consigne: "Cette fois, ton fou est encore en f8 : tu ne peux pas roquer. Barre la diagonale du fou blanc.",
            apres: "Ton pion ferme la diagonale du fou vers f7, et il attaque ce fou.",
            idee: "L'idée de la leçon : d5, pour fermer la diagonale du fou.",
            mieux: "Les Blancs prendraient en f7. Cherche le pion qui barre la route de leur fou." },
          { ref: "21.1.3", noir: true, ligne: "e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 d5 exd5", sol: ["c6a5"], aussi: ["b7b5"],
            consigne: "Le pion blanc a pris en d5 et attaque ton cavalier c6. Mets ce cavalier à l'abri en attaquant le fou.",
            apres: "Ton cavalier attaque le fou c4 : tu gagnes un coup. Ensuite, ton pion h6 chassera le cavalier g5.",
            idee: "L'idée de la leçon : le cavalier en a5, à l'abri, pour attaquer le fou.",
            mieux: "Si ton cavalier f6 prenait en d5, le cavalier blanc sauterait en f7. Cherche plutôt la case d'où ton cavalier c6 attaque le fou c4." }
        ] },
      { titre: "Casser le centre des Blancs",
        intro: "Les Blancs veulent deux pions au centre, comme toi au chapitre 20. Ne les laisse pas s'installer. Frappe le centre avec ton pion d5, ou gagne un coup avec un échec.",
        exos: [
          { ref: "21.2.1", noir: true, ligne: "e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d4 exd4 e5", sol: ["d7d5"], aussi: [],
            consigne: "Le pion e5 attaque ton cavalier. Ne recule pas : attaque une pièce blanche avec un pion.",
            apres: "Ton pion attaque le fou c4. Si les Blancs prennent ton cavalier, tu prends leur fou.",
            idee: "L'idée de la leçon : d5, pour répondre à une attaque par une attaque.",
            mieux: "Cherche le pion qui attaque le fou c4." },
          { ref: "21.2.2", noir: true, ligne: "e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d4 exd4 cxd4", sol: ["c5b4"], aussi: [],
            consigne: "Les Blancs ont pris le centre, et leur pion d4 attaque ton fou. Mets-le à l'abri en gagnant un coup.",
            apres: "Échec : les Blancs doivent le parer, et n'ont pas le temps d'avancer leurs pions.",
            idee: "L'idée de la leçon : un échec, pour gagner un coup.",
            mieux: "Cherche la case d'où ton fou donne échec." }
        ] },
      { titre: "Contre d4, garde ta place",
        intro: "Contre d4, réponds d5, puis sors ton cavalier en f6. Si les Blancs jouent doucement, prends ta place au centre. S'ils attaquent trop tôt, une de leurs pièces est souvent sans défense : cherche-la.",
        exos: [
          { ref: "21.3.1", noir: true, ligne: "d4 d5 e3 Nf6 Bd3 Nc6 c3", sol: ["e7e5"], aussi: [],
            consigne: "Les Blancs jouent doucement. Ton cavalier c6 est prêt : prends ta place au centre.",
            apres: "Ton pion menace d'avancer en e4 et de chasser le fou d3.",
            idee: "L'idée de la leçon : e5, pour prendre ta place au centre.",
            mieux: "Cherche le pion qui avance de deux cases et attaque d4." },
          { ref: "21.3.2", noir: true, ligne: "d4 d5 Nc3 Nf6 Bf4 c5 Nb5", sol: ["d8a5"], controle: "meilleur",
            consigne: "Les Blancs attaquent trop tôt : leur cavalier veut sauter en c7. Trouve un échec qui attaque aussi ce cavalier.",
            apres: "Ta dame donne échec et attaque le cavalier b5 : elle n'est pas sortie pour rien.",
            faux: { "*": "Le cavalier b5 n'est défendu par personne : cherche l'échec qui l'attaque." } }
        ] },
      { titre: "Le fou pris au filet",
        intro: "C'est l'espagnole : le fou blanc est venu en b5, et tes pions l'ont chassé jusqu'en b3. Une pièce qui n'a plus de case peut être prise par un simple pion. Attaque d'abord la dame, puis ferme le filet.",
        exos: [
          { ref: "21.4.1", noir: true, ligne: "e4 e5 Nf3 Nc6 Bb5 a6 Ba4 d6 d4 b5 Bb3 Nxd4 Nxd4 exd4 Qxd4", sol: ["c7c5"], controle: "meilleur",
            consigne: "La dame blanche a pris en d4. Chasse-la avec un pion qui servira aussi à enfermer le fou.",
            apres: "La dame doit bouger. Ensuite, ton pion viendra en c4 et enfermera le fou b3.",
            faux: { "*": "Cherche le pion qui attaque la dame, et qui pourra ensuite venir en c4." } },
          { ref: "21.4.2", noir: true, ligne: "e4 e5 Nf3 Nc6 Bb5 a6 Ba4 d6 d4 b5 Bb3 Nxd4 Nxd4 exd4 Qxd4 c5 Qd1", sol: ["c5c4"], controle: "meilleur",
            consigne: "La dame blanche a reculé. Ferme le filet sur le fou b3.",
            apres: "Le fou b3 est pris au filet : où qu'il aille, un de tes pions le prend.",
            faux: { "*": "Cherche le pion qui attaque le fou b3 et lui ferme sa dernière case." } }
        ] },
      { titre: "Ton plan avec les Noirs",
        intro: "L'ouverture se termine : il te faut un plan. Le plus simple est de donner de l'air à tes pièces : une route pour le fou, une colonne pour la tour.",
        exos: [
          { ref: "21.5.1", noir: true, ligne: "d4 d5 Nf3 Nf6 e3 e6 Be2 c5 c3 Nc6 O-O Bd6 dxc5 Bxc5 b4 Bd6 a3 O-O h3", sol: ["e6e5"], aussi: [],
            consigne: "Ton fou c8 est enfermé derrière ton pion e6. Donne-lui de l'air, et prends le centre.",
            apres: "Ton fou c8 voit maintenant jusqu'en h3, et tu menaces e4, qui chasserait le cavalier f3.",
            idee: "L'idée de la leçon : e5, pour ouvrir la route du fou.",
            mieux: "Cherche le pion qui ouvre la diagonale de ton fou c8." },
          { ref: "21.5.2", noir: true, ligne: "d4 d5 c4 e6 Nc3 Nf6 Nf3 Be7 e3 O-O c5 b6 b4", sol: ["a7a5"], aussi: [],
            consigne: "Les pions blancs ont avancé loin. Le pion b4 défend le pion c5 : attaque-le, et donne de l'air à ta tour a8.",
            apres: "Ton pion attaque b4. Si a3 le défend, tu prends en b4 : leur pion a ne peut pas reprendre sans perdre la tour a1.",
            idee: "L'idée de la leçon : a5, pour attaquer le pion qui défend l'autre, et ouvrir la colonne de la tour.",
            mieux: "Cherche le pion qui attaque b4." }
        ] }
    ],
    liens: ["partie-italienne", "partie-espagnole", "partie-du-pion-dame", "gambit-dame-refuse"],
    boss: { ligne: "", noir: true, niveau: 3, titre: "Le boss : avec les Noirs",
      intro: "L'ordinateur joue au niveau 3, avec toutes ses pièces, et il commence : tu as les Noirs. Contre e4, réponds e5 ; contre d4, réponds d5. Pas de pendule, et tu peux reprendre un coup.",
      gagne: "Boss battu. Tu sais répondre avec les Noirs." }
  }
];
const badges = [
  { id: "ch_blancs", titre: "Coup d'envoi", cond: "Finir les leçons du chapitre 20 : Ouvrir avec les Blancs" },
  { id: "ch_noirs", titre: "Du tac au tac", cond: "Finir les leçons du chapitre 21 : Répondre avec les Noirs" },
  { id: "ouvertures_fini", titre: "Grand ouvert", cond: "Finir les leçons des deux chapitres d'ouvertures" }
];
module.exports = { section, chapitres, badges, FAUX_MIEUX };
