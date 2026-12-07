# Lot 9 suite « la bulle et le trait gris »

2026-12-07. Branche `claude/refonte-ui-fable-34282b`. Rien publié.

## La demande

Alexandre entoure la barre d'onglets en 1280 sur la planche 40 et répond « A. La bulle de
l'onglet choisi, qui te semble trop grande ou mal placée », puis précise, sur une capture de
« Jouer » : « Ici à un ou deux pixels près, la bulle n'épouse pas parfaitement le contour
gris ».

## Ce qui a été mesuré

- Sur sa capture (`planches/42-sa-capture.png`, écran agrandi 2 fois), le blanc entre la
  bulle et le trait gris, au dixième de pixel, tous les 10 degrés le long de la courbe :
  entre 7,9 et 8,15 pixels, soit 4 points partout. La bulle suit le trait gris à moins d'un
  dixième de point près : c'est un effet d'optique (un anneau fin paraît plus large dans la
  courbe).
- Les trois essais (`scenes.js`, `BULLE_JOUR=4, 3, 2`, agrandis 4 fois) : 4,00, 3,00 et
  2,00 points, à 0,1 point près, tout le long de la courbe.

## Ce qu'Alexandre a tranché (planche 42)

**B, 3 points.** La bulle déborde d'un point de son onglet de chaque côté (le padding de la
barre en laisse 4). La barre, les mots et le blanc entre les mots ne bougent pas.

## Ce qui est fait

- `src/template.html` : `.tabs .tabs-marque` (largeur et hauteur + 2, position - 1).
- `src/build_site.js` : `.sitetabs>i`, la même règle pour les pages à lire.
- Tests : `check_ux_suite` et `check_pages_a_lire`, un contrôle chacun.
- `src/nouveautes.json` : une phrase de plus dans l'entrée « Une barre d'onglets
  équilibrée », dix langues (`nouveaute.js`, ne se rejoue pas).
- `src/mesure_planche_ui.js` : le relevé garde aussi les textes sous 11 points (`petits`),
  pour le lot 11.

## Fichiers

`scenes.js` (captures et maquettes), `planche42.js`, `nouveaute.js`,
`../planches/42-bulle-et-trait-gris.png`, `../planches/42-sa-capture.png`.

## Mesures et tests (7/12)

- Banc sur le site construit (`captures/bulle-apres`), 10 langues, 360, 768 et 1280, application
  et page à lire : 120 mesures, la bulle déborde de son onglet d'un point de chaque côté, à
  0,1 point près ; aucune erreur dans les pages.
- 17 fichiers de tests ciblés verts (check_ux_suite 34, check_pages_a_lire 134, et les quinze
  qui lisent nouveautes.json ou la barre). Pas de suite complète.
