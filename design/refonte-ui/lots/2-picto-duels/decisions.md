# Refonte UI, lot 2 « picto des duels » (6 décembre 2026)

Deux cavaliers face à face, un clair et un sombre, remplacent les deux épées croisées partout où le site parle de duel.

## Ce qu'Alexandre a choisi

| Question | Réponse |
|---|---|
| Le dessin (passe 2, planche 1) | A : deux cavaliers face à face, un clair au trait, un sombre plein |
| Taille dans le menu (planche 11, rangée 6) | A, lisible : 14 points de haut, 27 de large, dépasse un peu de la colonne |
| Médailles à une épée seule (« Premier boss », « Traxler ») | Les laisser : l'épée y veut dire « attaque », pas « duel » |
| Nom de la médaille « Touché ! » | Gardé |

## Où le dessin apparaît

Une seule médaille portait les épées : « Touché ! » (`duel_gagne` dans `src/badges-medailles.json`). Le menu et la carte reprennent son dessin tel quel (`PICTOS.defi`, `src/pictos_build.js`).

1. Menu, ligne « Duels entre membres ».
2. Résoudre, carte « Duel d'exercices ».
3. Fenêtre de duel et fenêtre du défi de classe (médaille en tête, dorée comme l'emblème de toutes les fenêtres).
4. Liste des médailles, gagnée et à gagner ; fenêtre Bravo ; profil.

## Le dessin, mesuré

`dessin.js` cale le cavalier clair sur le sombre en mesurant ce qui se voit de chacun (le clair porte un trait dehors, pas le sombre) : même hauteur (23,4 dans la boîte de 48), même pied, 2,6 de vide entre les deux nez, le tout centré. Les cavaliers sont ceux du site, avec leurs contours.

## Mesures dans le navigateur (360 points)

| Où | Avant | Après |
|---|---|---|
| Menu : début du texte | 96,2 | 96,2 |
| Menu : milieu de la colonne des pictos | 76,2 | 76,2 |
| Menu : hauteur de la ligne | 46 | 46 |
| Menu : dessin | 16 sur 17 | 27 sur 14 |
| Carte : carré, place du dessin | 56, 40 | 56, 40 |
| Carte : dessin | 33 sur 33 | 37 sur 20 |
| Médaille : fenêtre, liste | 84, 54 | 84, 54 |

## Ce qui a changé dans le code

- `src/badges-medailles.json` : le dessin de `duel_gagne` (écrit par `dessin.js --ecrire`).
- `src/pictos_build.js` : poids du dessin ramené à 1 (il occupe déjà la boîte).
- `src/jouer.js` et `src/template.html` : dans le menu, la fenêtre du dessin est recadrée sur lui (classe `duo` : 29 points de large, 4,5 points de débord de chaque côté, jours de la couleur du menu) ; l'épée de repli de la page est retirée.
- Nouveauté annoncée dans les 10 langues.
- Tests : `check_onglet_jouer` (menu et carte), `check_contours_pieces` (première médaille avec une pièce claire).

## Vu en passant, pas touché

- Dans le menu, la ligne « Mes amis » et la ligne des parties par correspondance portent deux pions dont les contours ne se voient pas (la couleur des jours n'y est pas définie). À voir au lot des cadres ou à la passe du menu.

## Refaire

```
cd design/refonte-ui/lots/2-picto-duels && node dessin.js
cd src && node mesure_planche_ui.js --scenes-de=../design/refonte-ui/lots/2-picto-duels/scenes.js --largeurs=360,1280 --langues=fr --sortie=../design/refonte-ui/captures/lot2-duels-apres
node ../design/refonte-ui/lots/2-picto-duels/planche.js
```
