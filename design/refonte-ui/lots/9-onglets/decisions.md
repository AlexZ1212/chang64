# Lot 9 « onglets » : le même blanc entre tous les mots

2026-12-07. Branche `claude/refonte-ui-fable-34282b`. Rien publié.

## La demande

Alexandre, avec deux captures du téléphone : « J'ai vu egalement un bug d'espacement dans le
menu. Apprendre est plus proche de résoudre que de jouer. Bref il faut tt rééquilibrer ».

## Le défaut

Depuis le 25/10 (son choix, `a0d988298`), les cinq onglets ont la même largeur
(`.tabs button{flex:1 1 0}`) et chaque mot est centré dans le sien. Un mot court à côté d'un mot
long laisse donc des blancs inégaux. Mesuré sur le site construit (`scenes.js`, `mesures.js`),
10 langues, 360 et 1280, trois onglets allumés : jusqu'à 28,2 points d'écart entre deux blancs
d'une même barre (allemand, 1280) ; en français à 360, 22,5 entre Jouer et Apprendre, 13 entre
Apprendre et Résoudre ; marges des bords inégales (25,2 contre 10,5 en polonais).

## Ce qu'Alexandre a tranché (planche 40)

| Question | Réponse |
| --- | --- |
| Le même blanc entre tous les mots, la bulle de l'onglet allumé épouse son mot, à la place des onglets de même largeur | **A, blancs égaux** |

## Ce qui est fait

- `src/template.html` : `.tabs button{flex:1 1 auto}`. Chaque onglet prend son mot, plus une part
  égale de la place qui reste : les blancs sont égaux, la barre reste pleine.
- `src/build_site.js` : la même règle pour la barre des pages à lire (`.sitetabs a`), qui doit
  rester identique à celle de l'application (`check_pages_a_lire`).
- `src/ui3.js` : la bulle qui glisse observe aussi chaque onglet, plus seulement la barre. Un
  onglet peut maintenant changer de largeur sans que la barre change de taille.
- `src/nouveautes.json` : « Une barre d'onglets équilibrée », dans les dix langues (les noms des
  onglets cités sont ceux que le site affiche).
- Tests : `check_ux_suite` et `check_pages_a_lire` demandaient des onglets de même largeur ; ils
  demandent maintenant `flex:1 1 auto`.

## Mesuré après, sur le site construit

| Contrôle | Avant | Après |
| --- | --- | --- |
| Plus grande différence entre deux blancs d'une barre | 28,2 | 0,1 (arrondi) |
| Marges à gauche et à droite des mots | inégales | égales |
| La barre défile sur téléphone (10 langues) | non | non |
| Bulle de l'onglet allumé sur son onglet, à 1 point près | oui | oui, 60 captures sur 60 |
| Pages à lire (le roque, 10 langues, 360 et 1280) | | blancs égaux, rien ne défile |
| Déplacement d'un mot quand on change d'onglet (le gras de l'onglet allumé) | 1 point au plus | 1,4 point au plus |

## Fichiers du lot

- `scenes.js` : les scènes du banc (trois onglets allumés, une page à lire) ; `ONGLETS_ESSAI=A`
  pose la règle en maquette.
- `mesures.js` : les blancs, les bords, la bulle, le défilement.
- `planche.js` : la planche 40. `nouveaute.js` : l'entrée des Nouveautés (ne se rejoue pas).
