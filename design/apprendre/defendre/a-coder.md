# À coder après la fusion de la branche des Ouvertures

Rien de tout cela n'est fait : ces fichiers sont encore modifiés par la session Ouvertures.
Les numéros de ligne sont ceux d'avant la fusion.

## Ajouter les trois chapitres
- `plan.json` : `parer`, `sauver`, `intermediaire` après les chapitres des Ouvertures. Section `defendre`, qui commence à `parer`. Phrase : « À venir : penser avant de jouer. »
- `functions/api/groupe/regles.js` (`CHAPITRES_CONNUS`) : les trois identifiants.
- Quatre badges : `badges-catalogue.js`, `badges-medailles.json`, `badges-textes/`, `CHEMIN_SECTION_BADGE` dans `apprendre.js`.
- `nouveautes.json`, `LISEZ-MOI.md` (champs `suitePat` et `nulle`).

## La nulle compte contre le boss 23, et lui seul
- `chemin_build.js`, `plan()` : si `boss.nulle`, ajouter `{ nu: 1 }` au chapitre (à côté de `d`).
- `apprendre.js`, `bossFin()` : avec `nu`, une nulle suit le même chemin qu'une victoire.
- La carte de fin (`bossCarteMontrer`) et la phrase de victoire doivent aussi accepter cette nulle.

## Les contrôles (`check_chemin_positions.js`)
- Boss : `parer` (manque « n », niveau 4) et `intermediaire` (manque « pp », niveau 4) dans la table `BOSS_TACTIQUE`.
- Boss `sauver` : c'est aux Blancs qu'il manque deux pions. Il lui faut sa propre règle (niveau 2, 19 coups ou plus au départ, `nulle: true`).
- `suitePat` : vérifier que la suite finit par un pat.

## Les Noirs jouent d'abord (`debutCharger`, `ui3.js` vers 2257)
- **Lecteur d'écran** : aujourd'hui, le coup noir n'est pas annoncé. Garder son nom avant de le jouer (`game.san(m)`), puis dire « Adversaire : … » avec `announce(t("Opponent: {move}", …), "move")`, comme en partie. Ce texte existe déjà dans les dix langues. Même chose pour les coups noirs de `debutSuite`.
- **Reprise d'un coup** : il n'y en a pas dans une leçon. Un mauvais coup n'est pas joué, et le bouton « Reprendre » ne sert qu'en partie. Le coup noir ne peut donc pas être annulé. À vérifier par un test : après un mauvais coup, puis après un indice, la position reste celle d'après le coup noir, et il n'est pas rejoué.
- **Revenir sur l'exercice** : le coup noir se rejoue, une seule fois, car `lecon.gen` change.
- **« Les Blancs jouent »** : aucune leçon n'affiche cette phrase aujourd'hui. La consigne suffit, donc ne pas en ajouter une deuxième. À vérifier par un test : le message n'est écrit qu'une fois au chargement, et pas une deuxième fois après le coup noir.

## Les langues
`langues/en.txt` est fait (une ligne par texte, dans l'ordre de `textes.js`). Les huit autres attendent l'accord d'Alexandre sur le français. Puis : `node design/apprendre/defendre/fabrique.js`.
