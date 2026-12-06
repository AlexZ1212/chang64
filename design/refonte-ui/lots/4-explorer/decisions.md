# Refonte UI, lot 4 « Explorer » (6 décembre 2026)

Les cinq cartes de l'onglet Explorer ne sont plus enfermées dans un grand cadre : elles sont posées sur la page, comme celles de Jouer et de Résoudre. « Explorer » devient un titre d'écran.

## Ce qu'Alexandre a choisi

| Question | Réponse |
|---|---|
| Explorer (passe 2, planche 4) | Les cartes sortent du grand cadre |
| La largeur sur ordinateur (planche 18, ligne 4) | A : toute la largeur, deux cartes de 534, comme Jouer et Analyser |

## Ce qui change

Dans `src/template.html` :

- le cadre (`.panel`) autour des cartes est retiré ;
- « Explorer » passe d'une petite étiquette en capitales (Archivo 13) à un titre d'écran (`h2.ecran-titre`, Source Serif 22), le même que « Travailler un motif » ou « Contre l'ordinateur » ;
- la phrase sous le titre garde sa taille et sa couleur (`p.ecran-sous`, 12,5 points, grise) ;
- les deux styles ne sont pas recopiés : `.ecran-titre` et `.ecran-sous` sont ajoutés aux règles `.panel h2` et `.panel .sub`, qui s'écrivent une seule fois.

Aucun texte ne change, aucun lien ne bouge : les cinq cartes mènent aux mêmes pages.

## Les mesures

Relevées dans le navigateur, en points, sur les cinq onglets (`scenes.js`).

| Quoi | Avant | Après |
|---|---|---|
| Grand cadre autour des cartes | oui (fond, filet, 16 de marge) | aucun |
| « Explorer » | étiquette en capitales, Archivo 13 | titre d'écran, Source Serif 22 |
| Téléphone (360) : bord gauche et largeur des cartes | 25 et 310 | 8 et 344 (Jouer, Résoudre, Analyser : 8 et 344) |
| Téléphone : espace entre deux cartes | 10 | 10 |
| Tablette (768) : largeur des cartes | 347 | 364, espace de 12 (Résoudre : 364 et 12) |
| Ordinateur (1280) : largeur des cartes | 517 | 534, de 100 à 1180 (Jouer et Analyser : de 100 à 1180) |
| Hauteur d'une carte, picto, titre de carte | 90, 56, 19 | 90, 56, 19 |

Pas de débordement de page aux trois largeurs. Vérifié aussi en allemand.

## Ce qui reste, noté pour le lot des cadres

- Sur ordinateur, les écrans à cartes ont deux largeurs : Jouer, Analyser et Explorer prennent toute la largeur (1080), le menu de Résoudre tient dans une colonne de 760. Rien n'est changé ici.
- Analyser garde ses petites étiquettes en capitales (« Parties et positions ») : ce sont des titres de groupe, pas des titres d'écran.

## Contrôles

- `check_cartes_alignees` : cinq contrôles ajoutés (plus de cadre, titre d'écran, ordre titre, phrase, cartes, règles écrites une seule fois, toute la largeur).
- Nouveauté « Explorer, sans le grand cadre », dans les 10 langues.
- Planche : `planches/18-explorer.png` (refaite par `node planche.js` après les captures de `scenes.js`).
