# Principes de design de chang64 (refonte UI, étape 3)

6 décembre 2026. Six principes, chacun montré par un avant/après sur un vrai écran du site, à 360 px.

- La planche est dans `principes.png`. Les médailles sont dans `p6-medailles.png`, à 1280 px.
- Les « après » sont des maquettes. Une petite feuille de style ou un petit script est posé dans le Chrome du banc. **Le code du site n'est pas touché.**
- Les scènes sont dans `scenes.js`, `menu_page.js` et `medailles_page.js`.

Pour refaire les captures :

```
cd src
node mesure_planche_ui.js --scenes-de=../design/refonte-ui/principes/scenes.js --familles=principes --largeurs=360 --langues=fr --sortie=../design/refonte-ui/captures/principes
node mesure_planche_ui.js --scenes-de=../design/refonte-ui/principes/scenes.js --familles=principes --scenes=p6-medailles --largeurs=1280 --langues=fr --sortie=../design/refonte-ui/captures/principes
cd .. && node design/refonte-ui/outils/planche_principes.js
```

Les acquis restent tels quels :

- la ligne qui défile ;
- la pastille ronde ;
- les pictos Phosphor dans des carrés arrondis ;
- les médailles en relief ;
- l'éléphant avec son œil ;
- les polices Archivo, Source Serif 4 et JetBrains Mono ;
- l'échiquier.

## P1. Un message n'est pas une boîte

**Règle.** Un texte d'état (« À toi. Un seul coup suffit. », « À toi de jouer. ») garde son filet de couleur à gauche. Il n'a ni fond, ni coin arrondi, ni hauteur minimale.

**Pourquoi.** Aujourd'hui `.status` est une boîte sombre dans un panneau, lui-même dans la page. Cela fait trois niveaux pour une phrase.

**Exemple.** La carte de l'exercice dans Résoudre.

## P2. Dans un panneau, un seul niveau de boîte

**Règle.**

- Ce qui ne se touche pas n'a pas de cadre : un chiffre, un record, une explication. Un filet fin le sépare du reste.
- Une ombre est réservée à ce qui flotte : un tiroir, une fenêtre, un menu.

**Pourquoi.** Les tuiles de Statistiques sont des boîtes dans le tiroir, et le tiroir est lui-même une boîte.

**Exemple.** Le tiroir Statistiques. Les tuiles deviennent des chiffres posés sur une grille à filets.

## P3. Sept tailles de texte, trois polices à rôle fixe

**Règle.**

- Les sept tailles sont 11 | 12,5 | 14 | 16 | 20 | 26 | 34 px. La feuille de style en compte 38 aujourd'hui.
- Archivo sert au texte et aux boutons.
- Source Serif 4 sert aux titres seulement.
- JetBrains Mono sert aux chiffres : pendules, Elo, compteurs, coups.

**Pourquoi.** Un même écran mélange 5 à 17 tailles (relevé à 360 px).

**Exemple.** La partie en cours, en bas de page. Chaque texte est ramené à la taille la plus proche de l'échelle. La différence se voit à peine, et c'est le but : on garde le même aspect avec beaucoup moins de règles.

## P4. Le cuivre pour l'action principale et l'état qui compte

**Règle.** Le cuivre (`--brass`) sert à deux choses seulement :

- le bouton principal d'un écran ;
- l'état qui compte : le trait, un coup à jouer, une alerte.

L'onglet actif est clair sur un fond relevé. Le nom de l'ouverture passe en gris-vert.

**Pourquoi.** Aujourd'hui, sur l'écran de la partie, le cuivre est à la fois sur l'onglet actif, le nom de l'ouverture, le filet du message, le bouton Abandonner et la case jouée. Plus rien ne ressort.

**Exemple.** La partie en cours.

## P5. Un picto, un sens, un trait

**Règle.**

- Tous les pictos du menu sont au trait, en Phosphor « regular ».
- Deux lignes différentes n'ont jamais le même dessin.
- Seule exception : l'anneau de l'objectif du jour, qui est un acquis.

**Mesuré.**

- Mon compte (encre 64 %), Meilleurs joueurs (57 %) et Duels entre membres sont pleins. Les 18 autres pictos sont au trait.
- Mes classes et Statistiques ont exactement le même dessin, un histogramme.
- Le podium de Mes tournois lui ressemble aussi.

**Fait au lot 8 (7/12), choix d'Alexandre sur les planches 34, 36 et 37.**

- Mon compte passe au trait. Meilleurs joueurs prend le podium, Mes tournois la coupe au trait : la coupe veut dire « tournoi » partout.
- Mes classes prend une toque (pas le groupe de trois personnes, trop proche de Mes amis). Statistiques prend une courbe qui monte.
- Parties en cours prend un sablier et Duels entre membres un éclair (son idée) : à 20 points, les pièces pleines de leurs cartes étaient trop petites. La carte « Contre un ami » garde ses deux pions.
- Résultat mesuré : 21 lignes sur 22 au trait, aucun picto plein, aucun dessin en double.
- Hors du menu : « Charger une partie » (Analyser) a son propre dessin, une feuille et une flèche vers le haut. Le dessin des duels (carte « Duel d'exercices », fenêtres de duel, médaille « Touché ! ») devient deux pions et un éclair, à la place des deux cavaliers : un ami, deux pions ; un duel, deux pions et un éclair. L'éclair seul reste aussi la médaille du blitz, il le sait.

Les planches de l'audit sont dans `../audit/pictos-menu/`, celles du lot et ses décisions dans `../lots/8-pictos/`.

## P6. Une médaille = un symbole, ou une pièce et un attribut à place fixe

**Règle.**

- La pièce (le plus grand dessin) va dans une case fixe, un peu en bas à gauche.
- L'attribut va toujours en haut à droite, et toujours à la même taille.
- Un jour régulier (un trait creux) sépare l'attribut de la pièce.
- Tout tient dans le cercle gravé intérieur.
- Pas de texte gravé, sauf un chiffre quand il est le sens même de la médaille.

**Mesuré.**

- Sur 340 médailles, 140 sont faites de plusieurs dessins.
- 47 de ces 140 sont signalées par la mesure. Pour chacune, le motif est le premier qui s'applique dans cet ordre : les dessins se touchent (14), le petit dessin est minuscule (9), un dessin sort du cercle (12), les dessins sont collés (6), puis 3 à 5 dessins (12).
- Plusieurs médailles relevées par Alexandre ne sont pas prises par la géométrie : Zen, Couvert d'argent, D'une pierre deux coups, Gambit dame, Arbitre, 1-0. Leur défaut tient au mélange des styles et au sens, pas aux distances.

**La planche.** La recomposition est automatique, pour juger la règle. Il faudra la reprendre à la main, médaille par médaille :

- quand deux pièces ont le même rôle (Coup de foudre : le roi et la dame) ;
- quand c'est l'attribut qui porte le sens (Coquillage : la flèche de promotion).

**« Premier point » (1-0).**

- Piste A : le roi qui tombe sur une ligne de sol.
- Piste B : le pion reste debout, le roi tombe à côté.

**« Sur le podium ».**

- Piste A : trois pions sur trois marches.
- Piste B : le podium seul, d'un bloc, avec les chiffres 1, 2 et 3 en creux et un pion sur la plus haute marche.
