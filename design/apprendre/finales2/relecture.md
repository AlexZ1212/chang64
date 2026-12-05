# Finales avancées (chapitres 32 à 35) : textes à relire

Proposition du 05/12/2026, en français seulement. Rien n'est dans le site.
Nouvelle section : « Finales avancées ». « Les finales qu'on rencontre le plus, et celles qu'on voit rarement : tours, pions passés, dame contre pion, mats rares. »

Contrôle : 936 points vérifiés, 0 échec (`verifie.js`).

## Chapitre 32. Les finales de tours

« La finale la plus fréquente : ta tour derrière ton pion, le roi adverse coupé, et la défense par derrière. »

### Leçon 1. Ta tour derrière ton pion

Un pion passé avance mieux avec une tour derrière lui : plus il monte, plus ta tour a de place pour le défendre.

**32.1.1** `2r5/5pk1/2P3p1/7p/7P/6P1/4RPK1/8 w - - 0 1`

- Consigne : Ton pion c6 est passé, et la tour noire l'attend en c8. Place ta tour derrière lui.
- Bon coup : e2c2
- Après : De c2, ta tour défend ton pion sur toute la colonne : en c6, puis en c7 s'il avance.
- Faute (autre) : Tu ne gagnerais plus.
- Preuve : Stockfish, profondeur 20 : e2c2 3.61, c6c7 0.00, g3g4 0.00, e2e3 0.00, e2e4 0.00, e2e5 0.00, …. Fautes : c6c7 g3g4 e2e3 e2e4 e2e5 e2e7 e2d2 e2b2 e2a2 e2e1 f2f3 f2f4 g2f3 g2h3 g2h2 g2f1 g2g1 g2h1 e2e6 e2e8.

**32.1.2** `5r2/1kp5/1p3P2/p7/P7/1P6/K1PR4/8 w - - 0 1`

- Consigne : Même idée de l'autre côté : ton pion f6 est passé. Place ta tour derrière lui.
- Bon coup : d2f2
- Après : De f2, ta tour défend ton pion sur toute la colonne : en f6, puis en f7 s'il avance.
- Faute (autre) : Tu ne gagnerais plus.
- Preuve : Stockfish, profondeur 20 : d2f2 1.56, f6f7 0.00, b3b4 0.00, a2a3 0.00, a2b2 0.00, a2a1 0.00, …. Fautes : f6f7 b3b4 a2a3 a2b2 a2a1 a2b1 c2c3 c2c4 d2d3 d2d4 d2d5 d2d7 d2e2 d2g2 d2h2 d2d1 d2d6 d2d8.

### Leçon 2. Couper le roi

Le roi adverse veut se mettre devant ton pion. Place ta tour sur une colonne entre lui et ton pion : il ne peut plus passer.

**32.2.1** `r7/8/4k3/2P5/2K5/8/8/7R w - - 0 1`

- Consigne : Le roi noir veut revenir devant ton pion c5. Coupe-lui la route avec ta tour.
- Bon coup : h1d1 (aussi : c4b5)
- Après : Ta tour tient la colonne d : le roi noir ne peut plus passer du côté de ton pion.
- Idée : L'idée de la leçon : ta tour en d1, entre le roi noir et ton pion.
- Coup moins bon : « Ce coup se joue, mais il y a mieux. Cherche une colonne entre le roi noir et ton pion. »
- Faute (autre) : Tu ne gagnerais plus.
- Preuve : Stockfish, profondeur 20 : c4b5 4.14, h1d1 4.08, h1g1 0.01, c5c6 0.00, c4b4 0.00, c4b3 0.00, …. Fautes : h1g1 c5c6 c4b4 c4b3 c4c3 h1h2 h1h3 h1h5 h1h6 h1h7 h1f1 h1e1 h1c1 h1b1 c4d4 c4d3 h1h4 h1h8 h1a1.

**32.2.2** `6r1/8/5k2/3P4/3K4/8/8/R7 w - - 0 1`

- Consigne : Le roi noir veut revenir devant ton pion d5. Coupe-lui la route.
- Bon coup : a1e1 (aussi : d4c5)
- Après : Ta tour tient la colonne e : le roi noir ne peut plus passer du côté de ton pion.
- Idée : L'idée de la leçon : ta tour en e1, entre le roi noir et ton pion.
- Coup moins bon : « Ce coup se joue, mais il y a mieux. Cherche une colonne entre le roi noir et ton pion. »
- Faute (autre) : Tu ne gagnerais plus.
- Preuve : Stockfish, profondeur 20 : d4c5 4.01, a1e1 4.00, a1a7 0.20, d4c4 0.00, a1a2 0.00, a1a3 0.00, …. Fautes : a1a7 d4c4 a1a2 a1a3 a1a5 a1a6 a1b1 a1c1 a1d1 a1f1 a1h1 d4e3 d5d6 d4e4 d4d3 d4c3 a1a4 a1g1 a1a8.

### Leçon 3. Le roi reste près de son pion

Ton pion est à un pas de la dame, et la tour adverse donne échec. Ton roi doit fuir, mais en restant à côté de son pion : sinon, le roi adverse vient le prendre.

**32.3.1** `8/2P1k3/2K5/8/3R4/8/8/2r5 w - - 0 1`

- Consigne : La tour noire donne échec. Où va ton roi ?
- Bon coup : c6b7 (aussi : c6b6)
- Après : Ton roi défend ton pion c7 : le roi noir ne pourra pas le prendre.
- Idée : L'idée de la leçon : ton roi reste à côté de ton pion.
- Coup moins bon : « Ce coup se joue, mais il y a mieux. Garde ton roi à côté de ton pion. »
- Faute d4c4 : La tour noire prendrait ta tour.
- Faute (autre) : Ton roi s'éloignerait de son pion : tu ne gagnerais plus.
- Preuve : Stockfish, profondeur 20 : c6b7 4.05, c6b6 4.05, c6d5 0.00, c6b5 -0.10, d4c4 -60.15. Fautes : c6d5 c6b5 d4c4.

**32.3.2** `8/4k1P1/6K1/5R2/8/8/8/6r1 w - - 0 1`

- Consigne : Encore un échec. Où va ton roi, cette fois ?
- Bon coup : g6h6 (aussi : g6h7)
- Après : Ton roi défend ton pion g7 : le roi noir ne pourra pas le prendre.
- Idée : L'idée de la leçon : ton roi reste à côté de ton pion.
- Coup moins bon : « Ce coup se joue, mais il y a mieux. Garde ton roi à côté de ton pion. »
- Faute g6h5 : Ton roi s'éloignerait de son pion : tu ne gagnerais plus.
- Faute (autre) : Tu ne gagnerais plus.
- Preuve : Stockfish, profondeur 20 : g6h6 3.97, g6h7 3.87, f5g5 0.00, g6h5 -0.12. Fautes : f5g5 g6h5.

### Leçon 4. Le piège de la septième rangée

Ton pion est sur la septième rangée, ta tour devant lui, la tour adverse derrière. Si le roi adverse est sur la septième rangée lui aussi, écarte ta tour : si la tour adverse prend ton pion, un échec la gagne.

**32.4.1** `R7/P2k4/8/8/8/6K1/8/r7 w - - 0 1`

- Consigne : Le roi noir est en d7, sur la septième rangée. Prépare le piège avec ta tour.
- Bon coup : a8h8
- Après : Si la tour noire prend ton pion, ta tour donne échec en h7, et elle prend la tour noire au coup suivant.
- Idée : L'idée de la leçon : ta tour quitte la colonne a, loin du roi noir, sur la huitième rangée.
- Coup moins bon : « Ce coup se joue, mais il y a mieux. Garde ta tour sur la huitième rangée, loin du roi noir. »
- Faute (autre) : Tu ne gagnerais plus.
- Suite montrée : a1a7 h8h7 d7c6 h7a7
- Preuve : Stockfish, profondeur 20 : a8h8 4.93, a8f8 4.42, a8b8 0.00, g3f4 0.00, g3g4 0.00, g3f3 0.00, …. Fautes : a8b8 g3f4 g3g4 g3f3 g3h3 g3f2 g3g2 g3h4 g3h2 a8g8 a8c8 a8d8 a8e8.

**32.4.2** `7R/4k2P/8/8/8/1K6/8/7r w - - 0 1`

- Consigne : Même piège, de l'autre côté : le roi noir est en e7.
- Bon coup : h8a8
- Après : Si la tour noire prend ton pion, ta tour donne échec en a7, et elle prend la tour noire au coup suivant.
- Idée : L'idée de la leçon : ta tour quitte la colonne h, loin du roi noir, sur la huitième rangée.
- Coup moins bon : « Ce coup se joue, mais il y a mieux. Garde ta tour sur la huitième rangée, loin du roi noir. »
- Faute (autre) : Tu ne gagnerais plus.
- Suite montrée : h1h7 a8a7 e7f6 a7h7
- Preuve : Stockfish, profondeur 20 : h8a8 79.94, h8c8 6.98, h8g8 0.00, b3a4 0.00, b3b4 0.00, b3c4 0.00, …. Fautes : h8g8 b3a4 b3b4 b3c4 b3a3 b3c3 b3a2 b3b2 b3c2 h8b8 h8e8 h8d8 h8f8.

### Leçon 5. Les échecs par derrière

Tu défends contre un roi et un pion. Quand le pion avance, il n'abrite plus son roi : envoie ta tour loin derrière, pour donner échec.

**32.5.1** `8/8/8/8/4pk2/1R6/7r/4K3 b - - 0 1` (les Noirs jouent d'abord e4e3)

- Consigne : Le pion noir vient d'avancer en e3. Envoie ta tour loin derrière le roi noir.
- Bon coup : b3b8 (aussi : b3b7, b3b6, b3b5)
- Après : De b8, ta tour peut donner échec en f8, par derrière : le pion e3 n'abrite pas le roi noir.
- Idée : L'idée de la leçon : ta tour loin derrière le roi noir, sur la colonne b.
- Coup moins bon : « Ce coup se joue, mais il y a mieux. Monte ta tour plus loin sur la colonne b. »
- Faute (autre) : Tu perdrais.
- Preuve : Stockfish, profondeur 20 : b3b5 0.00, b3b6 0.00, b3b7 0.00, b3b8 0.00, e1d1 -6.89, b3a3 -11.33, …. Fautes : e1d1 b3a3 e1f1 b3c3 b3b4 b3d3 b3b2 b3b1 b3e3.

**32.5.2** `8/8/8/8/2kp4/5R2/6r1/3K4 b - - 0 1` (les Noirs jouent d'abord d4d3)

- Consigne : Le pion noir vient d'avancer en d3. À toi : la même défense.
- Bon coup : f3f8 (aussi : f3f7, f3f6, f3f5)
- Après : De f8, ta tour peut donner échec en c8, par derrière : le pion d3 n'abrite pas le roi noir.
- Idée : L'idée de la leçon : ta tour loin derrière le roi noir, sur la colonne f.
- Coup moins bon : « Ce coup se joue, mais il y a mieux. Monte ta tour plus loin sur la colonne f. »
- Faute (autre) : Tu perdrais.
- Preuve : Stockfish, profondeur 20 : f3f6 0.00, f3f7 0.00, f3f8 0.00, f3f5 -0.03, d1e1 -5.31, f3f1 -15.17, …. Fautes : d1e1 f3f1 f3e3 f3h3 f3f4 d1c1 f3g3 f3f2 f3d3.

### Boss : Le boss : deux pions de plus

`1r6/6k1/8/8/5KPP/8/8/3R4 w - - 0 1`, niveau 4

L'ordinateur joue à son meilleur niveau, avec un roi et une tour. Tu as deux pions de plus. Garde ta tour active, avance avec ton roi, et fais une dame. Tu peux reprendre un coup.

Gagné : Boss battu. Les finales de tours ne te font plus peur.

Preuve : Stockfish, profondeur 24 : 4.94 pour toi.

## Chapitre 33. Le pion passé

« Ouvrir la route à un pion, gagner la course à la dame, battre une tour avec deux pions, et prendre l'opposition de loin. »

### Leçon 1. La percée

Trois pions face à trois pions, et le roi adverse loin : pousse celui du milieu. Quoi que prennent les Noirs, un de tes pions passe.

**33.1.1** `1k6/5ppp/8/5PPP/8/8/8/K7 w - - 0 1`

- Consigne : Tes pions f5, g5 et h5 font face aux pions noirs, et le roi noir est loin. Ouvre la route.
- Bon coup : g5g6
- Après : Si h7 prend en g6, pousse f6 : après la prise, ton pion h ira à dame. Le roi noir est trop loin pour l'arrêter.
- Faute (autre) : Tu ne gagnerais plus.
- Suite montrée : h7g6 f5f6 g7f6 h5h6
- Preuve : Stockfish, profondeur 20 : g5g6 9.26, a1b2 0.00, f5f6 -6.95, h5h6 -7.45, a1a2 -7.48, a1b1 -7.51. Fautes : a1b2 f5f6 h5h6 a1a2 a1b1.

**33.1.2** `6k1/ppp5/8/PPP5/8/8/8/7K w - - 0 1`

- Consigne : Même idée sur l'autre aile. Le roi noir est loin : ouvre la route.
- Bon coup : b5b6
- Après : Si a7 prend en b6, pousse c6 : après la prise, ton pion a ira à dame. Le roi noir est trop loin pour l'arrêter.
- Faute (autre) : Tu ne gagnerais plus.
- Suite montrée : a7b6 c5c6 b7c6 a5a6
- Preuve : Stockfish, profondeur 20 : b5b6 8.94, h1g2 0.00, h1h2 -7.17, h1g1 -7.21, c5c6 -7.74, a5a6 -8.56. Fautes : h1g2 h1h2 h1g1 c5c6 a5a6.

**33.1.3** `8/2ppp3/8/2PPP3/8/8/7k/K7 w - - 0 1`

- Consigne : Cette fois au centre. Quel pion pousses-tu ?
- Bon coup : d5d6
- Après : Si c7 prend en d6, pousse e6 : après la prise, ton pion c ira à dame. Le roi noir est trop loin pour l'arrêter.
- Faute (autre) : Tu ne gagnerais plus.
- Suite montrée : c7d6 e5e6 d7e6 c5c6
- Preuve : Stockfish, profondeur 20 : d5d6 8.29, a1a2 0.00, a1b2 0.00, a1b1 -0.46, c5c6 -8.16, e5e6 -8.30. Fautes : a1a2 a1b2 a1b1 c5c6 e5e6.

### Leçon 2. Pousser ou courir

Ton pion et celui de l'adversaire courent vers la dame. Compte les coups avant de jouer : faut-il pousser ton pion, ou courir avec ton roi ?

**33.2.1** `8/8/8/2k5/2p4P/8/8/3K4 w - - 0 1`

- Consigne : Le roi noir est loin de ton pion h4, et ton roi est près du pion c4. Que fais-tu ?
- Bon coup : h4h5
- Après : Le roi noir ne rattrapera pas ton pion h. Et si le pion c4 avance, ton roi l'arrête.
- Faute (autre) : Tu ne gagnerais plus.
- Preuve : Stockfish, profondeur 20 : h4h5 13.96, d1c2 0.19, d1d2 0.06, d1e1 0.02, d1e2 0.01, d1c1 0.01. Fautes : d1c2 d1d2 d1e1 d1e2 d1c1.

**33.2.2** `8/8/8/7k/P5p1/3K4/8/8 w - - 0 1`

- Consigne : Cette fois, le pion noir g4 va plus vite que ton pion a4. Cours d'abord l'arrêter avec ton roi.
- Bon coup : d3e2
- Après : Ton roi arrêtera le pion g4. Le roi noir, lui, est trop loin pour arrêter ton pion a4.
- Idée : L'idée de la leçon : ton roi part tout de suite vers le pion g4.
- Coup moins bon : « Ce coup se joue, mais il y a mieux. Arrête d'abord le pion noir avec ton roi. »
- Faute (autre) : Tu ne gagnerais plus.
- Preuve : Stockfish, profondeur 20 : d3e2 81.15, d3e3 11.14, a4a5 0.00, d3d2 0.00, d3c4 -14.54, d3d4 -43.92, …. Fautes : a4a5 d3d2 d3c4 d3d4 d3e4 d3c3 d3c2.

### Leçon 3. Faire dame avec échec

Dans une course, chacun va faire dame. Si ta dame arrive avec échec, l'adversaire perd un coup : souvent, il n'a plus le temps de faire la sienne.

**33.3.1** `k7/6P1/8/8/7K/8/1p6/8 w - - 0 1`

- Consigne : Les deux pions vont faire dame. Fais la tienne en premier, avec échec.
- Bon coup : g7g8q
- Après : Échec : le roi noir doit bouger, et ta dame a le temps d'arrêter le pion b2.
- Idée : L'idée de la leçon : une dame en g8, avec échec.
- Coup moins bon : « Ce coup se joue, mais il y a mieux. Cherche la dame qui donne échec. »
- Faute (autre) : Tu ne gagnerais plus.
- Preuve : Stockfish, profondeur 20 : g7g8q mat en 14, g7g8r 4.32, h4g5 0.00, h4h5 0.00, h4g4 0.00, h4g3 0.00, …. Fautes : h4g5 h4h5 h4g4 h4g3 h4h3 g7g8n g7g8b.

**33.3.2** `8/1P6/8/8/8/K7/6pk/8 w - - 0 1`

- Consigne : Ton pion b7 et le pion noir g2 vont faire dame. Fais la tienne avec échec.
- Bon coup : b7b8q
- Après : Échec sur la diagonale : le roi noir doit bouger, et ta dame a le temps d'arrêter le pion g2.
- Faute (autre) : Tu ne gagnerais plus.
- Preuve : Stockfish, profondeur 20 : b7b8q 12.17, b7b8r 0.00, b7b8b 0.00, a3a4 0.00, a3b4 0.00, a3b3 0.00, …. Fautes : b7b8r b7b8b a3a4 a3b4 a3b3 a3a2 a3b2 b7b8n.

### Leçon 4. Deux pions contre une tour

Deux pions côte à côte, tout près de la dame, peuvent battre une tour. Pousse celui que l'autre défend, et qui menace de faire dame.

**33.4.1** `8/8/5PP1/8/5k2/7K/r7/8 w - - 0 1`

- Consigne : Tes pions f6 et g6 sont à deux pas de la dame. Lequel pousses-tu ?
- Bon coup : f6f7
- Après : Ton pion f7 est défendu par g6, et il menace de faire dame en f8 : la tour noire ne peut pas tout arrêter.
- Faute h3h4 : La tour noire ferait mat en h2.
- Faute (autre) : Tu ne gagnerais plus.
- Preuve : Stockfish, profondeur 20 : f6f7 19.99, g6g7 0.00, h3h4 mat contre toi en 1. Fautes : g6g7 h3h4.

**33.4.2** `8/8/1PP5/8/2k5/K7/7r/8 w - - 0 1`

- Consigne : Même idée de l'autre côté. Lequel pousses-tu ?
- Bon coup : c6c7
- Après : Ton pion c7 est défendu par b6, et il menace de faire dame en c8 : la tour noire ne peut pas tout arrêter.
- Faute a3a4 : La tour noire ferait mat en a2.
- Faute (autre) : Tu ne gagnerais plus.
- Preuve : Stockfish, profondeur 20 : c6c7 14.88, b6b7 0.00, a3a4 mat contre toi en 1. Fautes : b6b7 a3a4.

### Leçon 5. L'opposition de loin

Au chapitre 8, les rois se faisaient face avec une case entre eux. De plus loin, avec trois cases entre eux, c'est pareil : celui qui doit bouger cède le passage.

**33.5.1** `4k3/8/8/8/8/2P2K2/8/8 w - - 0 1`

- Consigne : Ton pion c3 est loin derrière. Place ton roi en face du roi noir, de loin.
- Bon coup : f3e4
- Après : Ton roi en e4 fait face au roi noir en e8, avec trois cases entre eux : le roi noir devra s'écarter, et ton roi passera.
- Faute (autre) : La partie serait nulle.
- Preuve : Table exacte (roi et pion contre roi) : seul f3e4 gagne, les 8 autres coups font nulle.

**33.5.2** `3k4/8/8/8/8/2K2P2/8/8 w - - 0 1`

- Consigne : Même idée avec ton pion f3. Où va ton roi ?
- Bon coup : c3d4
- Après : Ton roi en d4 fait face au roi noir en d8, avec trois cases entre eux : le roi noir devra s'écarter, et ton roi passera.
- Faute (autre) : La partie serait nulle.
- Preuve : Table exacte (roi et pion contre roi) : seul c3d4 gagne, les 8 autres coups font nulle.

### Boss : Le boss : trois pions contre deux

`8/pp3kpp/8/8/8/5K2/PPP3PP/8 w - - 0 1`, niveau 4

L'ordinateur joue à son meilleur niveau. De ton côté, trois pions contre deux : fais-en un pion passé, pousse-le au bon moment, et fais une dame, puis mat. Tu peux reprendre un coup.

Gagné : Boss battu. Ton pion passé est arrivé au bout.

Preuve : Stockfish, profondeur 24 : 4.33 pour toi.

## Chapitre 34. La dame contre un pion

« Arrêter un pion avec ta dame : garder sa case, donner échec, faire venir ton roi, et voir quand c'est nulle. »

### Leçon 1. Garder la case de la dame

Une dame arrête un pion de deux façons : elle garde la case où il fait dame, ou elle le cloue contre son roi.

**34.1.1** `7Q/8/8/8/8/k7/1p6/6K1 w - - 0 1`

- Consigne : Le pion b2 va faire dame en b1. Garde cette case avec ta dame.
- Bon coup : h8h7 (aussi : h8b8, h8c3, h8a8, h8h3)
- Après : De h7, ta dame garde b1 : si le pion y va, tu le prends.
- Idée : L'idée de la leçon : ta dame en h7, qui garde b1.
- Coup moins bon : « Ce coup se joue, mais il y a mieux. Cherche une case d'où ta dame garde b1. »
- Faute (autre) : Tu ne gagnerais plus.
- Preuve : Stockfish, profondeur 20 : h8h7 mat en 15, h8b8 mat en 16, h8c3 mat en 16, h8a8 mat en 17, h8h3 mat en 18, h8f8 12.19, …. Fautes : h8g8 h8e8 h8d8 h8c8 h8g7 h8f6 h8e5 h8d4 h8b2 h8h6 h8h5 h8h4 h8h2 h8h1 g1f2 g1g2 g1h2 g1f1 g1h1.

**34.1.2** `Q7/8/8/8/8/8/4pk2/K7 w - - 0 1`

- Consigne : Le pion e2 va faire dame. Cette fois, cloue-le contre son roi.
- Bon coup : a8a2 (aussi : a8f8, a8a7)
- Après : De a2, ta dame attaque e2, avec le roi noir juste derrière : le pion ne peut plus avancer.
- Idée : L'idée de la leçon : ta dame en a2, qui cloue le pion.
- Coup moins bon : « Ce coup se joue, mais il y a mieux. Cherche la case d'où ta dame cloue le pion contre le roi noir. »
- Faute (autre) : Tu ne gagnerais plus.
- Preuve : Stockfish, profondeur 20 : a8f8 mat en 16, a8a7 mat en 18, a8a2 mat en 19, a8b8 0.00, a8c8 0.00, a8d8 0.00, …. Fautes : a8b8 a8c8 a8d8 a8e8 a8g8 a8h8 a8a6 a8a5 a8a4 a8a3 a8b7 a8c6 a8d5 a8e4 a8h1 a1a2 a1b2 a1b1 a8f3 a8g2.

**34.1.3** `K6Q/8/8/8/8/8/2kp4/8 w - - 0 1`

- Consigne : Le pion d2 va faire dame, et ta dame est loin. Cloue-le contre son roi.
- Bon coup : h8h2
- Après : De h2, ta dame attaque d2, avec le roi noir juste derrière : le pion ne peut plus avancer.
- Idée : L'idée de la leçon : ta dame en h2, qui cloue le pion.
- Coup moins bon : « Ce coup se joue, mais il y a mieux. Cherche la case d'où ta dame cloue le pion contre le roi noir. »
- Faute (autre) : Tu ne gagnerais plus.
- Preuve : Stockfish, profondeur 20 : h8h2 mat en 30, h8h7 11.89, h8c8 11.52, a8b8 0.00, a8a7 0.00, h8f8 0.00, …. Fautes : a8b8 a8a7 h8f8 h8e8 h8b8 h8g7 h8f6 h8e5 h8d4 h8a1 h8h6 h8h5 h8h4 h8h3 h8h1 h8g8 a8b7 h8d8 h8b2 h8c3.

### Leçon 2. L'échec qui gagne du temps

Ta dame est loin du pion ? Donne échec : le roi adverse doit bouger au lieu de faire dame, et ta dame se rapproche.

**34.2.1** `8/8/8/8/4Q3/8/4p3/5k1K w - - 0 1`

- Consigne : Le pion e2 va faire dame. Donne l'échec qui rapproche ta dame.
- Bon coup : e4f4 (aussi : e4c4)
- Après : Échec : le roi noir doit bouger avant de faire dame, et ta dame aura le temps de garder e1.
- Idée : L'idée de la leçon : échec en f4, sur la colonne du roi noir.
- Coup moins bon : « Ce coup se joue, mais il y a mieux. Cherche un échec qui rapproche ta dame du pion. »
- Faute (autre) : Tu ne gagnerais plus.
- Preuve : Stockfish, profondeur 20 : e4f4 mat en 2, e4c4 mat en 4, h1h2 mat en 6, e4f3 mat en 9, e4d3 mat en 10, e4g2 mat en 11, …. Fautes : e4e5 e4e6 e4e7 e4e8 e4h7 e4d4 e4b4 e4a4 e4h4 e4b1 e4e3 e4e2.

**34.2.2** `8/8/8/8/3Q4/8/3p4/K1k5 w - - 0 1`

- Consigne : Même idée avec le pion d2. Donne l'échec qui rapproche ta dame.
- Bon coup : d4c4 (aussi : d4f4, a1a2)
- Après : Échec : le roi noir doit bouger avant de faire dame, et ta dame aura le temps de garder d1.
- Idée : L'idée de la leçon : échec en c4, sur la colonne du roi noir.
- Coup moins bon : « Ce coup se joue, mais il y a mieux. Cherche un échec qui rapproche ta dame du pion. »
- Faute (autre) : Tu ne gagnerais plus.
- Preuve : Stockfish, profondeur 20 : d4c4 mat en 2, d4f4 mat en 3, a1a2 mat en 4, d4c3 mat en 10, d4e3 mat en 11, d4e5 mat en 12, …. Fautes : d4a7 d4d5 d4d6 d4d7 d4d8 d4a4 d4e4 d4g4 d4h4 d4d3 d4d2 d4g1.

### Leçon 3. Le roi devant son pion

Avec des échecs, oblige le roi adverse à se mettre devant son pion. Tant qu'il y est, le pion ne peut pas avancer, et ton roi se rapproche d'un pas.

**34.3.1** `8/8/8/8/8/3Q4/3p4/2k4K w - - 0 1`

- Consigne : Donne l'échec qui oblige le roi noir à se mettre devant son pion.
- Bon coup : d3c3 (aussi : d3c4)
- Après : Le roi noir doit aller en d1, devant son pion, sinon tu prends le pion : ton roi a le temps de faire un pas.
- Idée : L'idée de la leçon : échec en c3, pour pousser le roi noir en d1.
- Coup moins bon : « Ce coup se joue, mais il y a mieux. Cherche l'échec qui pousse le roi noir devant son pion. »
- Faute (autre) : Tu ne gagnerais plus.
- Preuve : Stockfish, profondeur 20 : d3c3 mat en 7, d3c4 mat en 10, d3a3 mat en 14, d3e3 mat en 14, d3b5 0.00, d3a6 0.00, …. Fautes : d3b5 d3a6 d3d4 d3d5 d3d6 d3d7 d3d8 d3e4 d3f5 d3g6 d3h7 d3b3 d3f3 d3g3 d3h3 d3d2 d3e2 d3f1 h1g2 h1h2 h1g1 d3b1 d3c2.

**34.3.2** `8/8/8/8/8/4Q3/4p3/K4k2 w - - 0 1`

- Consigne : Même idée de l'autre côté. Donne le bon échec.
- Bon coup : e3f3
- Après : Le roi noir doit aller en e1, devant son pion, sinon tu prends le pion : ton roi a le temps de faire un pas.
- Idée : L'idée de la leçon : échec en f3, pour pousser le roi noir en e1.
- Coup moins bon : « Ce coup se joue, mais il y a mieux. Cherche l'échec qui pousse le roi noir devant son pion. »
- Faute (autre) : Tu ne gagnerais plus.
- Preuve : Stockfish, profondeur 20 : e3f3 mat en 7, e3f4 mat en 11, e3d3 mat en 13, e3h3 mat en 13, e3d4 0.00, e3c5 0.00, …. Fautes : e3d4 e3c5 e3b6 e3a7 e3e4 e3e5 e3e6 e3e7 e3e8 e3g5 e3h6 e3c3 e3b3 e3a3 e3g3 e3d2 e3c1 e3e2 a1a2 a1b2 a1b1 e3f2 e3g1.

### Leçon 4. Le pion du fou

Contre un pion du fou, le roi adverse se cache dans le coin : si tu prends le pion, c'est pat. Mais si ton roi est tout près, il y a mieux : un mat.

**34.4.1** `8/8/8/8/3K4/8/2pQ4/k7 w - - 0 1`

- Consigne : Prendre le pion c2 ferait pat. Approche ton roi : le mat arrive.
- Bon coup : d4c3 (aussi : d2c1, d4d3)
- Après : Ton roi est tout près : quoi que jouent les Noirs, tu fais mat en deux coups au plus.
- Idée : L'idée de la leçon : ton roi en c3, tout près du coin.
- Coup moins bon : « Ce coup se joue, mais il y a mieux. Approche ton roi du coin, sans prendre le pion. »
- Faute d2c2 : C'est pat : le roi noir ne peut plus bouger, et la partie est nulle.
- Faute (autre) : Tu ne gagnerais plus.
- Preuve : Stockfish, profondeur 20 : d4c3 mat en 2, d2c1 mat en 4, d4d3 mat en 5, d4e3 mat en 6, d4c4 mat en 7, d4c5 0.00, …. Fautes : d4c5 d4d5 d4e5 d4e4 d2c3 d2b4 d2a5 d2d3 d2e3 d2f4 d2g5 d2h6 d2c2 d2e2 d2f2 d2g2 d2h2 d2e1 d2d1.

**34.4.2** `8/8/8/8/4K3/8/4Qp2/7k w - - 0 1`

- Consigne : Même chose avec le pion f2. Ne fais pas pat : trouve le mat.
- Bon coup : e4f3 (aussi : e2f1, e4e3)
- Après : Ton roi est tout près : quoi que jouent les Noirs, tu fais mat en deux coups au plus.
- Idée : L'idée de la leçon : ton roi en f3, tout près du coin.
- Coup moins bon : « Ce coup se joue, mais il y a mieux. Approche ton roi du coin, sans prendre le pion. »
- Faute e2f2 : C'est pat : le roi noir ne peut plus bouger, et la partie est nulle.
- Faute (autre) : Tu ne gagnerais plus.
- Preuve : Stockfish, profondeur 20 : e4f3 mat en 2, e2f1 mat en 4, e4e3 mat en 5, e4f4 mat en 6, e4d3 mat en 11, e4d5 0.00, …. Fautes : e4d5 e4e5 e4f5 e4d4 e2d3 e2c4 e2b5 e2a6 e2e3 e2f3 e2g4 e2h5 e2d2 e2c2 e2b2 e2a2 e2f2 e2d1 e2e1.

### Leçon 5. Le pion de la tour

Avec un pion de la tour, le roi qui défend se cache dans le coin, et le pat le sauve souvent. Quand tu attaques, cherche le mat sans faire pat. Quand tu défends, reste dans le coin.

**34.5.1** `8/8/8/8/8/1K1Q4/p7/k7 w - - 0 1`

- Consigne : Ton roi est tout près. Fais mat, sans faire pat.
- Bon coup : d3d1, d3f1
- Après : Mat : le roi noir est enfermé dans le coin par son propre pion.
- Faute pat : C'est pat : le roi noir ne peut plus bouger, et la partie est nulle.
- Preuve : Recherche complète : les mats sont d3d1, d3f1 ; font pat : b3a3, b3c3, b3c2, d3e4, d3f5, d3g6, d3h7, d3c2.

**34.5.2** `8/PK6/8/8/4q3/8/8/6k1 w - - 0 1`

- Consigne : Cette fois, c'est toi qui as le pion de la tour, et la dame noire donne échec. Où va ton roi ?
- Bon coup : b7b8
- Après : Ton roi reste à côté de ton pion, près du coin : la dame noire ne peut pas gagner, la partie est nulle.
- Faute (autre) : Ton roi quitterait le coin : la dame noire gagnerait.
- Preuve : Stockfish, profondeur 20 : b7b8 0.00, b7c7 -12.90, b7a6 -81.15, b7b6 mat contre toi en 15, b7c8 mat contre toi en 14. Fautes : b7c7 b7a6 b7b6 b7c8.

### Boss : Le boss : la dame contre un pion

`8/6K1/8/8/8/8/3pk3/1Q6 w - - 0 1`, niveau 4

L'ordinateur joue à son meilleur niveau, avec un pion à un pas de la dame. Arrête-le avec des échecs, fais venir ton roi, puis fais mat. Une fois le pion pris, tu as 50 coups pour mater. Tu peux reprendre un coup.

Gagné : Boss battu. Aucun pion ne passe devant ta dame.

Preuve : Stockfish, profondeur 24 : mat en 21 pour toi.

## Chapitre 35. Les mats rares

« Mater avec deux fous, avec un pion, avec une promotion bien choisie, avec un cavalier dans le coin. »

### Leçon 1. Deux fous côte à côte

Deux fous posés côte à côte font un mur : le roi adverse ne peut pas le traverser. Rapproche ce mur pour lui laisser moins de place.

**35.1.1** `8/8/6k1/8/7B/8/2K5/3B4 w - - 0 1`

- Consigne : Place ton fou à côté de l'autre, pour faire un mur.
- Bon coup : d1g4
- Après : Tes fous en g4 et h4 font un mur : le roi noir ne peut plus aller que sur 9 cases.
- Idée : L'idée de la leçon : ton fou en g4, à côté de l'autre.
- Coup moins bon : « Ce coup se joue, mais il y a mieux. Mets tes deux fous côte à côte, près du roi noir. »
- Faute perd : Le roi noir prendrait ton fou.
- Faute pat : C'est pat : le roi noir ne peut plus bouger, et la partie est nulle.
- Preuve : Calcul exact des cases : d1g4 9, c2c3 30, d1f3 32, h4g5 fou perdu, d1e2 34, … Fautes : h4g5 d1h5 h4f6.

**35.1.2** `8/4k3/8/7K/6B1/8/8/2B5 w - - 0 1`

- Consigne : Encore un mur à construire. Quel fou bouges-tu ?
- Bon coup : c1f4
- Après : Tes fous en f4 et g4 font un mur : le roi noir ne peut plus aller que sur 10 cases.
- Idée : L'idée de la leçon : ton fou en f4, à côté de l'autre.
- Coup moins bon : « Ce coup se joue, mais il y a mieux. Mets tes deux fous côte à côte, près du roi noir. »
- Faute perd : Le roi noir prendrait ton fou.
- Faute pat : C'est pat : le roi noir ne peut plus bouger, et la partie est nulle.
- Preuve : Calcul exact des cases : c1f4 10, g4f5 31, h5g6 32, h5h6 34, g4d1 34, … Fautes : g4e6 g4d7.

**35.1.3** `8/2k5/8/8/K7/B7/8/3B4 w - - 0 1`

- Consigne : Les fous sont loin l'un de l'autre. Fais le mur qui enferme le roi noir.
- Bon coup : d1b3
- Après : Tes fous en a3 et b3 font un mur : le roi noir ne peut plus aller que sur 12 cases.
- Idée : L'idée de la leçon : ton fou en b3, à côté de l'autre.
- Coup moins bon : « Ce coup se joue, mais il y a mieux. Mets tes deux fous côte à côte, près du roi noir. »
- Faute perd : Le roi noir prendrait ton fou.
- Faute pat : C'est pat : le roi noir ne peut plus bouger, et la partie est nulle.
- Preuve : Calcul exact des cases : d1b3 12, a3c1 32, a4b5 39, a3b4 40, d1f3 40, … Fautes : a3d6.

### Leçon 2. Le mat des deux fous

Pour mater avec deux fous, pousse le roi adverse dans un coin. Ton roi garde les cases autour, un fou donne échec, l'autre garde la dernière case.

**35.2.1** `7k/8/6K1/8/5B2/1B6/8/8 w - - 0 1`

- Consigne : Fais mat en un coup.
- Bon coup : f4e5
- Après : Mat. Ton fou e5 donne échec, ton fou b3 garde g8, et ton roi garde g7 et h7.
- Preuve : Recherche complète : le seul mat est f4e5.

**35.2.2** `6k1/8/7K/8/6B1/B7/8/8 w - - 0 1`

- Consigne : Fais mat en deux coups. Commence par un échec qui pousse le roi noir dans le coin.
- Bon coup : g4e6 ; réponse noire g8h8 ; puis : Le roi noir est dans le coin. Fais mat.
- Après : Mat. Ton fou e6 garde g8, et ton roi garde g7 et h7.
- Preuve : Recherche complète : seul g4e6 fait mat en deux coups ; réponse g8h8, puis a3b2 mat.

### Leçon 3. Le pion qui fait mat

Un pion aussi peut faire mat, quand le roi adverse est bloqué par ses propres pions et par ton roi.

**35.3.1** `7k/5K1p/6P1/8/8/8/8/8 w - - 0 1`

- Consigne : Fais mat en un coup.
- Bon coup : g6g7
- Après : Mat. Ton pion g7 donne échec, ton roi le défend et garde g8, et le pion h7 bloque son propre roi.
- Preuve : Recherche complète : le seul mat est g6g7.

**35.3.2** `k7/p1K5/1P6/8/8/8/8/8 w - - 0 1`

- Consigne : Même idée dans l'autre coin. Fais mat en un coup.
- Bon coup : b6b7
- Après : Mat. Ton pion b7 donne échec, ton roi le défend et garde b8, et le pion a7 bloque son propre roi.
- Preuve : Recherche complète : le seul mat est b6b7.

### Leçon 4. La bonne promotion

Un pion qui arrive au bout ne devient pas toujours une dame. Parfois, une dame fait pat, alors qu'une tour ou un cavalier fait mat.

**35.4.1** `8/5P1k/5K2/8/8/8/8/8 w - - 0 1`

- Consigne : Fais mat en deux coups. Ton pion f7 va au bout : quelle pièce choisis-tu ?
- Bon coup : f7f8r ; réponse noire h7h6 ; puis : Le roi noir n'avait qu'une case. Fais mat.
- Après : Mat. Avec une dame en f8, c'était pat : le roi noir n'avait plus aucun coup.
- Faute f7f8q : C'est pat : le roi noir ne peut plus bouger, et la partie est nulle.
- Preuve : Recherche complète : seul f7f8r fait mat en deux coups ; réponse h7h6, puis f8h8 mat.

**35.4.2** `8/6Pp/5K1k/7p/8/8/8/8 w - - 0 1`

- Consigne : Fais mat en un coup. Ton pion g7 va au bout : quelle pièce choisis-tu ?
- Bon coup : g7g8n
- Après : Mat. Ton cavalier g8 donne échec, ton roi garde g5, g6 et g7, et les pions h5 et h7 bloquent leur roi.
- Faute g7g8q : Ta dame ne donne pas échec : ce n'est pas mat.
- Preuve : Recherche complète : le seul mat est g7g8n.

### Leçon 5. Le cavalier dans le coin

Un roi et un cavalier ne font jamais mat contre un roi seul. Mais si le roi adverse est coincé par son propre pion, le cavalier suffit.

**35.5.1** `8/8/8/8/3N4/8/p1K5/k7 w - - 0 1`

- Consigne : Fais mat en un coup.
- Bon coup : d4b3
- Après : Mat. Ton cavalier b3 donne échec, ton roi garde b1 et b2, et le pion a2 bloque son propre roi.
- Preuve : Recherche complète : le seul mat est d4b3.

**35.5.2** `8/8/8/8/8/p7/2K1N3/k7 w - - 0 1`

- Consigne : Fais mat en deux coups. Enferme d'abord le roi noir dans le coin : son pion devra avancer.
- Bon coup : e2c1 ; réponse noire a3a2 ; puis : Le pion noir bloque maintenant son roi. Fais mat.
- Après : Mat. Ton cavalier b3 donne échec, et le pion a2 bloque son propre roi.
- Preuve : Recherche complète : seul e2c1 fait mat en deux coups ; réponse a3a2, puis c1b3 mat.

### Boss : Le boss : deux fous contre un roi

`8/8/8/4k3/8/8/8/2B1KB2 w - - 0 1`, niveau 4

L'ordinateur n'a plus que son roi. Fais un mur avec tes fous, pousse le roi noir dans un coin, puis fais mat. Tu as 50 coups. Tu peux reprendre un coup.

Gagné : Boss battu. Même les mats rares, tu sais les faire.

Preuve : deux fous de couleurs différentes contre un roi seul gagnent toujours, en 19 coups au plus.

## Badges

- **Tour de force** (Finir les leçons du chapitre 32 : Les finales de tours) : Ta tour derrière ton pion, le roi adverse coupé, les échecs par derrière : les finales de tours n'ont plus de secret. Médaille : une tour et une ancre.
- **Passe-muraille** (Finir les leçons du chapitre 33 : Le pion passé) : Tes pions passent à travers ceux de l'adversaire, et arrivent les premiers. Médaille : un pion et un mur fendu.
- **Halte-là** (Finir les leçons du chapitre 34 : La dame contre un pion) : Un pion à un pas de la dame ne te fait pas peur : ta dame l'arrête. Médaille : une dame et un panneau stop.
- **Oiseau rare** (Finir les leçons du chapitre 35 : Les mats rares) : Deux fous, un pion, un cavalier dans le coin : tu connais les mats que presque personne ne sait faire. Médaille : un cavalier et un diamant.
- **Fin connaisseur** (Finir les leçons des quatre chapitres de Finales avancées) : Toute la section Finales avancées est faite. Une finale, pour toi, c'est une partie qu'on sait gagner. Médaille : deux fous côte à côte.
