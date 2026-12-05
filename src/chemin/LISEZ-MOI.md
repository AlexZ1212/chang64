# Le chemin d'apprentissage (onglet Apprendre)

Ce dossier contient tout le contenu du chemin. Ajouter un chapitre ne demande
aucun changement de code : on écrit un fichier, on l'inscrit dans `plan.json`,
on construit le site.

## Les fichiers

| Fichier | Rôle |
|---|---|
| `plan.json` | L'ordre des chapitres (`chapitres`), les sections (`sections`, voir plus bas) et, tant que des chapitres restent à sortir, la phrase « À venir » (`aVenir`, 10 langues ; sans elle, la ligne ne s'affiche pas). |
| `debut.json` | Le chapitre 1, « Je débute ». Son contenu est dans l'application (`ui3.js`, `debutEtapes`) : ce fichier ne porte que son titre et sa description (`"integre": true`). |
| `regles.json`, `securite.json`, `mats.json`, `menaces.json`, `clouer.json`, `ouverture.json`, `finales.json`, `mat2.json` | Un chapitre chacun (chapitres 2 à 9, section « Les bases »). |
| `decouverte.json`, `detourner.json`, `surcharge.json`, `motifs.json` | Chapitres 10 à 13, section « Tactique » (2026-12-01). |
| `actives.json`, `echanges.json`, `planifier.json` | Chapitres 14 à 16, section « Stratégie » (2026-12-02). |
| `mattour.json`, `roipions.json`, `contrepion.json` | Chapitres 17 à 19, section « Finales » (2026-12-02). Écrits par `design/apprendre/finales/fabrique.js`. |
| `blancs.json`, `noirs.json` | Chapitres 20 et 21, section « Ouvertures » (2026-12-03). Écrits par `design/apprendre/ouvertures/fabrique.js`. |
| `parer.json`, `sauver.json`, `intermediaire.json` | Chapitres 22 à 24, section « Défendre et sauver » (2026-12-03). Écrits par `design/apprendre/defendre/fabrique.js`. |
| `revue.json`, `calculer.json`, `conclure.json` | Chapitres 25 à 27, section « Penser avant de jouer » (2026-12-05). Écrits par `design/apprendre/penser/fabrique.js`. |
| `attaque.json`, `bonnespieces.json`, `faiblesses.json`, `prophylaxie.json` | Chapitres 28 à 31, section « Milieu de partie » (2026-12-05). Écrits par `design/apprendre/milieu/fabrique.js`. Les boss 29 à 31 partent d'une partie déjà commencée (`BOSS_MILIEU` dans `check_chemin_positions.js`). |
| `tours.json`, `pionpasse.json`, `damepion.json`, `matsrares.json` | Chapitres 32 à 35, section « Finales avancées » (2026-12-05). Écrits par `design/apprendre/finales2/fabrique.js`. |
| `attirer.json`, `tourner.json`, `bout.json` | Chapitres 36 à 38, section « Combinaisons » (2026-12-05). Écrits par `design/apprendre/combinaisons/fabrique.js`. |
| `pendule.json`, `makruk.json`, `histoire.json` | Chapitres 39 à 41, section « Autour de l'échiquier » (2026-12-05), toujours à la fin du chemin. Écrits par `design/apprendre/nos-chapitres/fabrique.js`. |
| `placement.json` | Les dix positions du test de placement. |

Tout texte est un objet aux dix langues : `{ "en": "…", "fr": "…", "es": "…",
"pt": "…", "de": "…", "ru": "…", "it": "…", "tr": "…", "pl": "…", "id": "…" }`.
Une langue absente retombe sur l'anglais, et la construction le signale.

## Les sections (2026-12-01)

`plan.json` range les chapitres en sections : `{ "id", "de", "titre", "desc" }`,
`de` étant le premier chapitre de la section. La première commence au
chapitre 1, les suivantes dans l'ordre du chemin ; la construction s'arrête
sinon. Dans l'onglet (`chemin_sections.js`), chaque section a son titre
(« Section 1 », puis son nom et sa phrase) ; la numérotation des chapitres
continue. Une section dont tous les chapitres sont passés se replie en une
carte, sauf la dernière ; la carte se déplie au toucher, jusqu'à ce qu'on
quitte l'onglet.

Le test de placement ne couvre que les chapitres qui ont des positions (les
bases). Les chapitres d'après sont marqués `h` dans `CHEMIN_PLAN` : le test
ne les fait jamais sauter, et qui trouve tout entre au premier d'entre eux
(un ancien résultat « fin » aussi). « Tombeur de boss » et « Sommet » restent
les badges des bases (décision d'Alexandre du 01/12).

## Un chapitre

```json
{
  "id": "regles",
  "theme": "Winning capture",
  "titre": { … }, "desc": { … },
  "etapes": [
    { "titre": { … }, "intro": { … }, "exos": [ … ] }
  ],
  "boss": { "fen": "…", "niveau": 1, "titre": { … }, "intro": { … }, "gagne": { … } }
}
```

- `id` : le nom du fichier, sans `.json`. Il sert aussi de clé à la
  progression gardée chez le joueur : **ne jamais le changer une fois publié**.
- `theme` (facultatif) : un motif de Résoudre (son nom anglais, par exemple
  `Knight fork`). L'écran du boss propose alors de s'y entraîner.
- `finale` (facultatif, à la place de `theme`) : une finale jouable d'Explorer
  (`kq`, `kr`, `krr`, `kbn`, `kp`). L'écran du boss propose « S'entraîner : … ».
- `noir` (facultatif, `true`) : le joueur a les Noirs dans tout le chapitre et
  contre le boss ; l'échiquier est retourné. Chaque exercice a alors les Noirs
  au trait, et le boss part de la position de départ (chapitre 21).
- `liens` (facultatif, trois au plus) : les pages d'ouvertures citées sous le
  boss, chacune `{ "famille": nom anglais, "titre": { … } }`. L'adresse vient
  de la famille (`openingHref`), le titre est celui de la page.
- `libre` (facultatif, `true`) : le chapitre s'ouvre dès que « Les bases » sont
  passées, sans attendre le chapitre d'avant (chapitres 39 à 41, QCM du 05/12).
- `makruk` (facultatif, `true`, chapitre 40) : les exercices sont des positions
  de makruk (lettres de `makruk.js` : k m s n r p f, Blancs au trait). Ils se
  jouent sur le plateau de `makruk.js`, ouvert par-dessus la leçon ; champs
  permis : `fen`, `sol`, `mat`, `faux`, `consigne`, `apres`. Le contrôle passe par
  les règles de `makruk.js` (Stockfish ne joue pas le makruk).
- `etapes` : 3 à 6 leçons, chacune de 2 à 4 exercices.
- `boss` : la partie de fin de chapitre contre l'ordinateur, depuis la position
  `fen`, sans pendule. `niveau` : 1 (700), 2 (1100), 3 (1600) ou 4 (1900).
  Le contrôle admet : une pièce ou deux pions de moins chez les Noirs, la
  position de départ à égalité (chapitre 7), une finale (`"finale": true`,
  chapitre 8 : roi et dame contre roi seul), et le niveau 2 pour le chapitre 9.
  Section Tactique : une échelle fixe (`BOSS_TACTIQUE` dans
  `tests/check_chemin_positions.js`) : niveau 2 sans un fou, niveau 2 avec deux
  pions de moins, niveau 2 à égalité, niveau 3 sans un cavalier. Section
  Stratégie : niveau 3 avec deux pions de moins, un pion de moins, à égalité.
  Section Finales : trois finales gagnantes, niveau 4 (`BOSS_FINALE`). Contre un
  boss `finale`, **une nulle compte comme une défaite** : à trois, la suite
  s'ouvre (QCM du 02/12, chapitre 8 compris).
  Section Ouvertures : toutes les pièces, niveau 3, depuis l'italienne avec les
  Blancs (chapitre 20), depuis la position de départ avec les Noirs (chapitre 21).
  Section Défendre et sauver (`BOSS_TACTIQUE` et `BOSS_SAUVER`) : niveau 3 sans un
  cavalier (22), niveau 2 avec deux pions de moins chez les Blancs (23), niveau 4
  avec deux pions de moins (24). Avec `"nulle": true` (chapitre 23 seulement), une
  nulle bat le boss.
  Section Penser avant de jouer (`BOSS_TACTIQUE`, QCM du 05/12) : niveau 3 sans un
  fou (25), niveau 4 sans un cavalier (26), niveau 3 sans une tour (27).
  Section Finales avancées (`BOSS_FINALE`, QCM du 05/12) : quatre finales
  gagnantes, niveau 3 (32 à 35) ; une nulle compte comme une défaite.
  Section Combinaisons (`BOSS_TACTIQUE`, QCM du 05/12) : niveau 4 sans un cavalier
  (36), niveau 4 sans un fou (37), niveau 3 sans un pion (38).
  Section Autour de l'échiquier : depuis la position de départ, niveau 2, avec
  `"pendule": "5+3"` (chapitre 39 : la seule partie de boss à la pendule, la
  cadence de Jouer revient à la partie neuve suivante) ; `"makruk": true`, sans
  `fen`, niveau 1 = Facile (chapitre 40, une partie sur le plateau du makruk) ; la
  partie de l'Opéra après 9…b5, niveau 2 (chapitre 41, `BOSS_HISTOIRE`).
  Un exercice à plusieurs solutions avec `"aussi": []` : tout autre coup se joue
  (« il y a mieux », texte `mieux`), sauf les `fautes` ; `faux["*"]` est alors la
  phrase des fautes (chapitres 39 et 41).

Ne jamais retirer ni déplacer une leçon d'un chapitre déjà publié : la
progression des joueurs est notée par numéro de leçon. On peut en ajouter à la
fin, et retoucher textes et positions.

## Un exercice

```json
{
  "fen": "4k3/3p4/8/4P3/8/8/8/4K3 b - - 0 1",
  "avant": "d7d5",
  "sol": ["e5d6"],
  "cible": "d6",
  "consigne": { … },
  "faux": { "e5e6": { … }, "*": { … } },
  "apres": { … },
  "suite": ["f6d5", "d1d5"],
  "mat": true,
  "controle": "meilleur"
}
```

| Champ | Sens |
|---|---|
| `fen` | La position. Les Blancs jouent toujours l'exercice. |
| `avant` | Un coup que les Noirs jouent d'abord, sous les yeux du joueur (prise en passant). La `fen` est alors au trait des Noirs. |
| `sol` | Les coups acceptés, en notation `e2e4` (`e7e8q` pour une promotion). Le premier sert à l'indice. |
| `cible` | Une case marquée sur l'échiquier ; ce doit être l'arrivée du premier coup de `sol`. |
| `consigne` | Ce qu'on demande. |
| `faux` | La raison propre à un mauvais coup ; `"*"` vaut pour tout autre mauvais coup. Sans rien : « Pas tout à fait », suivi de la consigne. |
| `apres` | L'explication affichée après la réussite. |
| `suite` | Les coups rejoués ensuite, un par camp, pour montrer la fin de l'idée. |
| `mat` | `true` : tout coup qui fait mat est accepté ; `sol` doit les lister tous. |
| `reponse` | Mat en deux (chapitre 9) : le coup noir joué après un bon premier coup. Le joueur doit ensuite faire mat lui-même (tout mat est accepté). La construction vérifie que `sol` contient exactement les premiers coups qui forcent le mat en deux, qu'il n'y a pas de mat en un, et que `reponse` est légale et laisse un mat. |
| `ensuite` | Mat en deux : la consigne affichée après la réponse noire (10 langues). |

Champs lus seulement par les contrôles, pour que **tout ce que dit une leçon
soit vrai** :

| Champ | Ce que le contrôle vérifie |
|---|---|
| `controle` | Par Stockfish. `"meilleur"` : les solutions sont les meilleurs coups et tout autre coup est nettement moins bon (à mettre dès que la consigne dit « prends », « le meilleur », « sauve »). `"premier"` : la solution est le premier choix du moteur. `"bon"` : la solution n'est pas une faute (pour un geste qu'on apprend, comme roquer). |
| `table` | `true` : roi et tour contre roi, roi et pion contre roi, ou roi et tour contre roi et pion. Le contrôle calcule le résultat exact de chaque coup (`tests/outils/finales_controle.js`) : il est plus sûr que Stockfish, qui a laissé passer un deuxième coup gagnant. |
| `pat` | Ces coups font pat, et eux seuls. |
| `sansPat` | `true` : « joue un coup qui ne fait pas pat, n'importe lequel ». `sol` liste exactement les coups qui ne font pas pat, `pat` ceux qui le font, chacun avec sa raison dans `faux` ; aucun coup accepté ne doit donner une pièce. La construction s'arrête sinon. |
| `interdit` | Ces coups sont illégaux (un roque interdit). |
| `suiteMat` | La `suite` finit par un mat. |
| `suiteAussi` | Section Combinaisons (2026-12-05, QCM 3 d'Alexandre) : `{ "<indice dans suite>": [coups uci] }`, d'autres coups du joueur au milieu de la `suite`, relevés par Stockfish (aussi rapides vers le mat, ou qui continuent le moulin). Joué l'un d'eux, l'exercice est réussi tout de suite, avec `apres` (`chemin_aussi.js`, point « lecon:essai »). La construction vérifie que chaque coup est légal à sa place. |
| `suitePat` | La `suite` finit par un pat (chapitre 23) ; la construction le vérifie. |
| `controleSuite` | Par Stockfish (2026-12-01) : chaque coup de la `suite` est l'un des meilleurs, la défense de l'ordinateur comme le coup que le joueur rejoue. Avec une `suite`, une seule solution : la suite part du premier coup de `sol`. |
| `nonDefendues`, `defendues` | Les cases citées portent une pièce que les Noirs ne peuvent pas, ou peuvent, reprendre. |
| `compte` | `{ "case": "d5", "attaquants": 2, "defenseurs": 1 }`. |

## Un exercice de stratégie (2026-12-02)

En stratégie, plusieurs coups peuvent être bons : on ne dit jamais « faux » à un
bon coup (QCM d'Alexandre du 02/12). Un exercice qui a le champ `aussi` (même
vide) suit ces règles :

| Champ | Sens |
|---|---|
| `sol` | L'idée de la leçon : réussi, avec `apres`. |
| `aussi` | Les coups à 0,3 pion du meilleur : réussi aussi. La page dit « Bon coup aussi. », puis `idee`. |
| `fautes` | Les coups qui perdent au moins 1,5 pion : message d'erreur, avec la raison de `faux` s'il y en a une. |
| `idee` | Une phrase qui dit l'idée de la leçon (dix langues). |
| `mieux` | L'indice affiché après tout autre coup : « Ce coup se joue, mais il y a mieux. », sans rouge ni son (dix langues). |
| `suiteCalme` | La `suite` finit par un coup calme et non par une prise. |

`aussi` et `fautes` se calculent avec Stockfish à la profondeur 18 :
`node ../design/apprendre/strategie/releve.js` (depuis `src`). Quatre bons coups
au plus, aucune prise parmi eux, et un vide net entre les bons coups et les
autres ; sinon, changer la position.

Section Finales, chapitre 17 (roi et tour contre roi) : mêmes champs, mais tout
coup ou presque gagne. `sol` est le mat le plus court, `fautes` les coups qui ne
gagnent plus (tour perdue ou pat), et c'est `table` qui vérifie, pas Stockfish.

Section Finales avancées (chapitres 32 à 35, 2026-12-05) : deux champs lus
seulement par le contrôle, jamais par la page. `gagneTout` (`true`) : finale où
presque tout gagne ; un coup accepté garde le gain, une faute ne gagne plus, tout
autre coup gagne encore (un doute est rejugé à la profondeur 17). `mur` (`true`) :
deux fous contre roi seul ; le contrôle calcule exactement le mur le plus serré et
les coups qui perdent un fou ou font pat (`tests/outils/finales_fous.js`).
`CHEMIN_SEUL=tours,damepion` ne contrôle que les chapitres cités.

## Le test de placement

`placement.json` : dix positions, de la plus simple à la plus dure, chacune
avec `fen`, `sol`, éventuellement `avant` et `mat`, `chapitre` (l'`id` du
chapitre qu'elle représente) et `explication` (10 langues) : la phrase affichée
après la réponse, qui dit l'idée du bon coup. Ce qu'elle affirme doit être
couvert par un champ de contrôle (`mat`, `controle`, `nonDefendues`, `compte`,
`suite`…). Varier les pièces d'une position à l'autre. Une position sans `chapitre` est au-delà des
chapitres sortis. Le joueur entre dans le premier chapitre dont il a manqué une
position. Quand un chapitre sort, donner son `id` à deux positions.

## Ajouter un chapitre

1. Écrire `chemin/<id>.json` sur le modèle de `regles.json`.
2. Ajouter `"<id>"` à la liste `chapitres` de `plan.json`, et retirer son sujet
   de la phrase `aVenir`.
3. Pour un chapitre des bases seulement : rattacher deux positions du test
   (`placement.json`) à ce chapitre. Les sections suivantes n'ont pas de
   position. Ajouter aussi son `id` à `CHAPITRES_CONNUS`
   (`functions/api/groupe/regles.js`) : `check_groupes_serveur` l'exige.
4. `node build_site.js` : la construction s'arrête si une position est fausse
   pour le moteur de règles (coup illégal, mat annoncé à tort, suite injouable).
5. `node tests/check_chemin_positions.js` : le contrôle par Stockfish et les
   textes dans les dix langues.
6. `node mesure_apprendre.js` (serveur local lancé) : à 360 px, dans les dix
   langues, aucun bouton sur deux lignes, chaque leçon sur un seul écran.
7. Une entrée en tête de `nouveautes.json`.
8. Le badge du chapitre : une ligne `ch_<id>` dans `badges-catalogue.js` (famille `apprendre`), sa
   médaille (`design/badges/symboles.js`, puis `src/badges-medailles.json`), ses textes dans les
   neuf fichiers de `badges-textes/`. « Tombeur de boss » et « Sommet » ne comptent que les
   bases (huit boss, neuf chapitres). Une nouvelle section a son badge : `CHEMIN_SECTION_BADGE`
   dans `apprendre.js` (rang de section → identifiant, « Tacticien » pour la section 2, « Stratège » pour la section 3).
   `node tests/check_badges_apprendre.js` échoue tant que ce n'est pas fait.

Les tests lisent le nombre de chapitres et de positions dans `plan.json` et
`placement.json` : ajouter un chapitre ne demande plus de les retoucher.
Le barème du test de placement suit la part de positions trouvées : plus le
test est long, moins quelques bonnes réponses rapportent.
