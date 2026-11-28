# Capacité de chang64 à grandir : état des lieux et plan

Rédigé le 28/11/2026, sur le site en ligne `1ea2bcca8` (publication du 28/11 à midi).
Aucun code n'a été modifié pour ce document : tout vient de la lecture du dépôt, de mesures sur `chang64-site/` et de la documentation publique de Cloudflare relue le même jour.

Demande d'Alexandre : « j'aimerais que l'on réfléchisse à la scalabilité du site. Pas que l'on se retrouve coincé par l'ajout de nouvelles fonctionnalités. »

## En bref

| Point | Où on en est | Ce qui coince en premier | Urgence |
|---|---|---|---|
| 1. Le programme du site | 597 835 caractères pour un plafond de 600 000 : il reste 2 165 caractères | La prochaine fonction ne rentre plus ; 75 fonctions sont « enveloppées » 142 fois d'un fichier à l'autre, source des bugs du 27/11 | Tout de suite |
| 2. La base | 47 colonnes dans `comptes` (plafond dur : 100) ; trois lectures coûtent autant de lignes qu'il y a de comptes | Vers 2 000 à 5 000 comptes, les fiches de membre et les tableaux épuisent le quota de lecture | Avant le lancement |
| 3. La place dans l'interface | 5 onglets, 14 écrans, tous écrits dans chaque page | Le menu, qui reçoit tout ce qui n'a pas d'onglet ; la phase 4 y ajoute clubs, classes et tournois | Avant la phase 4 |
| 4. Les tests | 186 fichiers, 67 minutes mis bout à bout, 10 à 12 minutes en parallèle | Tout relancer pour un petit changement ; 1 076 attentes à durée fixe qui échouent quand la machine est chargée | Confort, à faire en parallèle |
| 5. Les limites gratuites de Cloudflare | Très loin des limites aujourd'hui | Environ 1 000 à 1 400 membres actifs le même jour, ou 6 600 visiteurs qui font des exercices | Avant le lancement |

Les trois idées à retenir :

1. **Le programme doit sortir de la page.** C'est un petit chantier, sans changement visible, qui débloque tout le reste : il supprime le plafond, il accélère le premier affichage (chantier 21) et il prépare le découpage par onglet.
2. **La base se corrige par ajouts, pas par déménagement.** Cinq index, une table souple pour les prochains compteurs, trois requêtes à borner. Rien n'est déplacé, rien n'est supprimé.
3. **Le jour du lancement est le vrai risque côté Cloudflare.** Un pic de visiteurs suffit à couper pour la journée le compte et les parties entre membres. Deux allègements simples et, si Alexandre le veut, l'offre à 5 dollars par mois le temps du lancement.

## Décisions d'Alexandre (QCM du 28/11/2026)

1. **Le programme sort de la page (1A) : avant l'étape 2.** Une session Opus, effort élevé, dès que les sessions en cours ont rendu la main.
2. **Cloudflare : on reste en gratuit.** Ses mots : « Pour l'instant il n'y a pas bcp de visiteurs, le jour où on ne sait plus gérer avec l'offre gratuite, on décidera de passer à une offre payante. » Les deux allègements (5A) restent prévus avant le lancement. Conséquence : le relevé régulier des chiffres (5D) devient le signal qui déclenchera la décision, et il faut le faire aussi dans la semaine du lancement.
3. **La maison du social (clubs, classes, tournois) : à voir sur maquette**, au début de la phase 4. Les deux pistes restent ouvertes : menu coupé en « Moi » et « Communauté », ou sixième onglet.
4. **La base : petits ajouts sûrs.** Lots A et B, dans la session de l'étape 2. Rien n'est déplacé ; le lot C reste en réserve.

## Comment lire les chiffres

- **Mesuré** : relevé sur les fichiers du site publié ou compté dans le code par un petit script.
- **Estimé** : calculé à partir du code, avec une hypothèse d'usage écrite à côté. Ces chiffres donnent un ordre de grandeur, pas une promesse.
- **Manquant** : ne peut se lire que dans le tableau de bord de Cloudflare ou dans la base. La liste est à la fin.

Les poids sont donnés en caractères (ce que compte le garde-fou) et en Ko transmis (après la compression que fait Cloudflare, mesurée ici avec brotli au réglage maximal).

---

## 1. Le programme du site

### Constat

**Le poids, mesuré sur la page française publiée.**

| Morceau de la page | Caractères | Transmis |
|---|---|---|
| Programme principal (un seul bloc dans la page) | 597 835 | 145 Ko |
| Textes de la langue (dictionnaire) | 133 885 | 40 Ko |
| Styles | 158 143 | 25 Ko |
| HTML des 14 écrans | 132 577 | 19 Ko |
| **Page entière** | **1 023 911** | **229 Ko** |

- Le programme est identique dans les dix langues, mais il est recopié dans les dix pages : un visiteur qui change de langue le retélécharge.
- La page d'accueil est servie sans durée de cache et le cache du navigateur est vidé à chaque publication. Or il y a eu 397 commits depuis le 1er novembre et souvent plusieurs publications par jour : un habitué retélécharge les 229 Ko à chaque fois, même quand trois lignes ont changé.
- Seules ces 10 pages portent le programme. Les 2 503 autres pages du site (ouvertures, glossaire, exercices par motif) sont légères.

**Ce qui pèse dans le programme** (chaque fichier minifié seul, part du total) :

| Fichier | Caractères | Part | Sert à |
|---|---|---|---|
| `compte.js` | 89 294 | 14,9 % | Compte, amis, tableaux, ligues, fiche de membre |
| `ui2.js` | 85 239 | 14,3 % | Socle (empilé par date, pas par sujet) |
| `ui.js` | 84 085 | 14,1 % | Socle |
| `ui3.js` | 74 698 | 12,5 % | Socle |
| `apprendre.js` | 30 500 | 5,1 % | Onglet Apprendre |
| `direct_ecran.js` + `direct.js` + `corr.js` + `premove.js` | 44 627 | 7,5 % | Parties entre membres |
| `badges.js` + `badges_membres.js` | 28 705 | 4,8 % | Badges |
| pictogrammes | 24 355 | 4,1 % | Dessins des cartes |
| `coach.js` | 19 536 | 3,3 % | Coach de relecture |
| `menu.js`, `objectif.js`, `defis.js`, `bilan.js`, `duel.js`, `themes.js`, `webapp.js` | 56 818 | 9,5 % | Menu, objectif, défis, duels |
| moteur d'échecs, pièces, langue, grammaire | 29 203 | 4,9 % | Socle |
| `elo.js`, `jouer.js`, `signaler.js`, `navigation.js`, `reglages_rapides.js` | 21 486 | 3,6 % | Divers |

Déjà à part : `lecons.js` (13 276) et `makruk.js` (21 718), chargés à la demande. C'est le bon modèle.

Les trois fichiers `ui*.js` font 41 % du programme et 10 457 lignes. Ils sont rangés par date d'écriture, pas par onglet : on ne peut pas les découper d'un coup de ciseaux.

**Les fonctions enveloppées.** Quand un fichier veut réagir à un événement (on change d'onglet, un exercice est fini), il remplace la fonction d'origine par la sienne, qui appelle l'ancienne. Compté par script sur les 30 fichiers :

- 879 fonctions de premier niveau, toutes visibles de partout ;
- **75 d'entre elles sont remplacées après coup, 142 fois au total** ;
- 322 tests « cette fonction existe-t-elle ? » dans le code, signe que chaque fichier doute de l'ordre de chargement.

| Fonction | Enveloppée | Par |
|---|---|---|
| `setMode` (changer d'écran) | 13 fois | `ui2`, `ui3` (4 fois), `duel`, `corr`, `premove`, `jouer`, `apprendre`, `signaler`, `navigation`, `reglages_rapides` |
| `finishPuzzle` (exercice fini) | 10 fois | `ui2`, `ui3`, `badges`, `objectif`, `defis`, `bilan`, `duel`, `compte`, `coach`, `lecons` |
| `menuVue` | 6 fois | `objectif`, `defis`, `webapp`, `compte` (3 fois) |
| `saveFinishedGame` (partie enregistrée) | 5 fois | `badges`, `defis`, `compte`, `elo`, `apprendre` |
| `renderProgress`, `registerWrong`, `loadPuzzle` | 4 fois chacune | |
| `debutReussi`, `debutCharger`, `applyDeepLink`, `bilanOuvrir`, `renderResult` | 3 fois chacune | |
| 63 autres | 1 ou 2 fois | dont `newGame`, `gameOver`, `coachAfficher` |

Les 12 premières concentrent 61 des 142 enveloppes. La liste complète est en annexe A.

Trois sortes d'enveloppes existent, et c'est ce qui les rend dangereuses :
- celles qui **ajoutent** quelque chose avant ou après (la grande majorité) ;
- celles qui **modifient** le résultat ;
- celles qui **prennent la place** de l'original et ne l'appellent pas toujours. Les onglets Jouer et Apprendre existent ainsi : `jouer.js` intercepte `setMode("jouer")`, appelle l'écran Explorer pour tout masquer, puis rallume son propre onglet à la main.

**L'ordre de chargement** est écrit dans `badges_build.js` par des commentaires du type « après `duel.js` : il enveloppe à son tour `finishPuzzle` » ou « en dernier, il enveloppe `setMode` après tous les autres ». L'ordre fait donc partie du comportement, sans que rien ne le vérifie.

**Les textes.** La page arrive en anglais et le programme la traduit au démarrage en parcourant tous les écrans. Dans neuf langues sur dix, le premier affichage correct dépend donc du programme et du dictionnaire.

### Risque

1. **Blocage immédiat.** Avec 2 165 caractères de marge, les sessions en cours (coach qui explique, petits points) et l'étape 2 (sécurité du compte, qui écrit dans `compte.js`) ne peuvent plus rien ajouter au programme principal. Elles doivent écrire dans des fichiers à part, comme `lecons.js`, ou attendre l'étape 1A ci-dessous. Relever le plafond une fois de plus ne ferait que repousser le mur et alourdir la page.
2. **Bugs en chaîne.** Chaque fonction ajoutée enveloppe `setMode` ou `finishPuzzle` une fois de plus. Un oubli d'appeler l'original, ou un fichier collé au mauvais endroit, donne la fenêtre « Prêt » perdue du 27/11 ou deux onglets allumés. Le risque grandit avec le nombre d'enveloppes, pas avec la taille du code.
3. **Impossible de charger à la demande.** Tant que l'ordre de chargement fait partie du comportement, on ne peut pas charger un onglet plus tard : il s'envelopperait dans un autre ordre.
4. **Vitesse.** En 4G lente (1,6 Mbit/s dans la mesure de PageSpeed), transmettre 229 Ko prend environ 1,15 s, plus 0,6 s d'ouverture de connexion : on retrouve les 2,2 s mesurées. Le poids de la page est donc bien ce qui limite le premier affichage.

### Proposition par étapes

**Règle à appliquer dès aujourd'hui, sans attendre aucune étape.** Toute nouvelle fonction vit dans son propre fichier chargé à la demande (modèle `lecons.js`). Le plafond de 600 000 n'est plus jamais relevé.

**Étape 1A. Le programme sort de la page** (aucun changement de comportement).
- Le programme est écrit dans deux à quatre fichiers à part, nommés par l'empreinte de leur contenu, chargés en `defer` dans l'ordre actuel. Les coutures existent déjà : `ui.js`, `ui2.js` et `ui3.js` sont minifiés séparément et se parlent par leurs noms de premier niveau, que la minification ne touche pas. C'est la preuve que la coupe est sûre à ces endroits.
- Restent dans la page : le petit script du thème, la langue et la traduction (`grammaire.js`, `i18n.js`, le dictionnaire), pour que la page s'affiche tout de suite dans la bonne langue.
- Ces fichiers reçoivent un cache long (ils changent de nom quand leur contenu change). Le service worker les garde d'une publication à l'autre et ne retire que ceux qui ne servent plus.
- L'outil de tests `tests/outils/page_langue.js` recolle les fichiers dans la page avant de la donner à jsdom : les 133 fichiers de tests qui passent par lui ne changent pas. Les suites d'origine (`uitest*.js`) lisent `src/site-index.html` sans passer par cet outil : la construction y écrit la même page recollée. `check_poids_script` et `check_sante_du_site` passent d'un plafond unique à un plafond par fichier, plus un plafond du « poids du premier affichage ».
- La règle de sécurité CSP accepte déjà les scripts du site lui-même ; l'empreinte du gros bloc disparaît de `_headers`, dont la plus longue ligne fait 1 612 caractères pour 2 000 permis.

Gain estimé : la page française passe de 229 Ko à environ 88 Ko transmis, soit un premier affichage vers 1,1 à 1,3 s en 4G lente. Un habitué ne retélécharge que le fichier qui a changé. Le programme ne voyage plus qu'une fois pour les dix langues. À confirmer par une mesure PageSpeed avant et après, en notant quel élément de l'accueil fait le « plus grand affichage ».

**Étape 1A bis. La page arrive déjà traduite** (facultative, après mesure).
`build_site.js` connaît le dictionnaire de chaque langue : il peut écrire les écrans directement dans la langue. Le dictionnaire (40 Ko transmis) sort alors du chemin du premier affichage, et le programme n'a plus à parcourir toute la page au démarrage. À ne faire que si la mesure de 1A reste au-dessus de 1,5 s : le mécanisme de traduction actuel se sert du texte anglais comme repère, il faut le reprendre avec soin.

**Étape 1B. L'aiguillage central.**
Un petit objet dans le socle, avec deux rôles.

- *Un registre des écrans.* Chaque écran se déclare : son nom, son onglet, son bloc, ce qu'il fait en s'ouvrant et en se fermant, et le fichier à charger s'il n'est pas encore là. `setMode` ne fait plus que consulter ce registre : lui seul allume un onglet. La famille de bugs « deux onglets allumés » disparaît, et Jouer et Apprendre cessent d'emprunter l'écran d'Explorer.
- *Des événements nommés.* Au lieu de remplacer `finishPuzzle`, un fichier s'abonne à « exercice fini ». Une douzaine d'événements couvrent l'essentiel : écran quitté, écran ouvert, exercice chargé, exercice raté, exercice fini, partie commencée, partie finie, partie enregistrée, vue du menu ouverte, progression redessinée, lien d'entrée lu, série avancée.

L'aiguillage doit prévoir les trois sortes d'enveloppes (ajouter, modifier, remplacer) et un ordre explicite entre abonnés, puisque l'ordre ne pourra plus venir du chargement. C'est la partie délicate : elle demande de lire les 142 enveloppes une à une avant de dessiner l'outil.

Migration, une fonction à la fois, comportement identique à chaque pas :
1. `setMode` (13 enveloppes), avec le registre des écrans ;
2. `finishPuzzle` (10) ;
3. `menuVue`, `saveFinishedGame`, `renderProgress`, `registerWrong`, `loadPuzzle` (23) ;
4. le reste, par lots, quand un chantier passe par là.

Un test « cliquet » compte les enveloppes (142 aujourd'hui) et échoue si le nombre remonte : personne ne peut en rajouter par mégarde, et le compteur ne fait que descendre.

**Étape 1C. Charger par onglet.** Possible pour un fichier dès que ses enveloppes sont passées par l'aiguillage.

| Lot | Poids | Chargé quand |
|---|---|---|
| Compte, amis, tableaux, ligues (`compte.js`) | 89 Ko, 15 % | Après le premier affichage pour un membre ; à l'ouverture du menu Compte pour un visiteur |
| Badges, menu, objectif, défis, bilan, duels, thèmes | 86 Ko, 14 % | Après le premier affichage |
| Parties entre membres | 45 Ko, 7,5 % | À l'ouverture de Jouer, ou tout de suite si le membre a une partie en cours |
| Apprendre | 30 Ko, 5 % | À l'ouverture de l'onglet |
| Pictogrammes | 24 Ko, 4 % | Avec le premier écran qui en montre |
| Coach de relecture | 20 Ko, 3 % | À l'ouverture d'une revue |

Soit environ la moitié du programme hors du démarrage, sans toucher aux trois gros fichiers du socle.

**Étape 1D. Ranger le socle par sujet**, au fil de l'eau. Quand un chantier touche un domaine de `ui.js`, `ui2.js` ou `ui3.js`, il le sort dans son fichier. Premier cas : « tes parties dans Analyser » (chantier 28) sort la revue et l'analyse dans un fichier chargé à l'ouverture de l'onglet. Pas de grande réécriture.

### Effort et modèle conseillés

| Étape | Modèle, effort | Taille |
|---|---|---|
| 1A | Opus, élevé | Une session. Touche `build_site.js`, `template.html`, le service worker, `_headers`, l'outil de tests. Suite complète avant publication. |
| 1A bis | Opus, élevé | Une session, seulement si la mesure le demande |
| 1B, conception, `setMode` et `finishPuzzle` | Fable, élevé | Une à deux sessions. C'est le seul endroit du plan où le modèle le plus fort est nécessaire. |
| 1B, lots suivants | Opus, moyen | Une session par lot de 20 à 30 enveloppes |
| 1C | Opus, élevé | Une session par lot du tableau |
| 1D | Celui du chantier qui passe | Compris dans le chantier |

### Ce qui précède quoi

- 1A avant toute nouvelle fonction dans le programme principal, donc **avant l'étape 2 de la feuille de route** (qui écrit dans `compte.js`).
- 1A avant 1C (on ne charge à la demande que des fichiers à part).
- 1B (au moins `setMode` et le registre) avant le chantier 28 et avant 1C.
- 1A puis 1C sont le chantier 21 : il n'y a pas d'autre levier de cette taille sur la vitesse.

---

## 2. La base D1 `chang64-difficulte`

### Constat

- 18 tables (17 dans `compte-schema.sql`, plus `resultats`). `comptes` a **47 colonnes**, dont 27 ajoutées depuis le 19/11 pour les parties entre membres (`direct_*`, `elo_*`, `duel_*`, `prive`). D1 refuse plus de 100 colonnes par table.
- Chaque nouvelle colonne demande à Alexandre une commande dans la console D1, et au code une branche « si la colonne n'existe pas encore ». `classement.js` en porte déjà quatre niveaux.
- La progression du joueur (`donnees`, jusqu'à 300 000 caractères) est dans la même ligne, en dixième position, avant toutes les colonnes de chiffres.
- Index existants sur `comptes` : `vu`, `cree`, `note`, `resolus`, `(sem, sem_resolus)`. Trois tableaux sur huit sont donc servis par un index. **Il n'y en a pas pour `serie`, `badges`, `sprint`, `direct_v`, `duel_v`.**
- D1 refuse plus de 5 `SELECT` reliés par `UNION` (limite confirmée dans sa documentation) ; le code le contourne déjà par des sous-requêtes.

**Trois lectures coûtent autant de lignes qu'il y a de comptes** (appelons ce nombre N) :

| Lecture | Fichier | Coût sans index | Fréquence |
|---|---|---|---|
| Fiche d'un membre : son rang dans 8 tableaux | `compte/[[route]].js`, `PROFIL_RANGS` et `duelsLire` | jusqu'à 8 × N lignes | À chaque fiche ouverte, gardée 5 minutes par pseudo |
| Grand tableau triable | `classement.js`, `TOUT_DUELS` | environ 6 × N | Au plus une fois par 5 minutes et par centre Cloudflare |
| Recherche d'un membre | `rMembres`, `cle LIKE 'abc%'` | N (l'index de `cle` ne sert pas à un `LIKE`) | À chaque pause de frappe dans un champ de recherche |

À côté de cela, la fiche d'un membre décode deux fois la progression entière (jusqu'à 300 Ko) pour en tirer la liste des badges et l'Elo contre l'ordinateur.

**Écritures.** Une synchronisation du compte réécrit la ligne et quatre de ses index (`vu`, `note`, `resolus`, `sem`) : environ 5 lignes écrites, plus une pour la ligue. D1 compte chaque index touché comme une ligne de plus.

### Risque

- **Lectures.** Le quota gratuit est de 5 millions de lignes lues par jour. Avec N = 5 000 comptes, une fiche coûte jusqu'à 40 000 lignes : 125 fiches ouvertes dans la journée suffisent. Comme le nombre de fiches ouvertes grandit avec le nombre de membres, le coût grandit comme le carré de N. Ordre de grandeur du mur : **2 000 à 5 000 comptes**. Passé le quota, toutes les requêtes échouent jusqu'à minuit UTC : plus de connexion, plus de synchronisation, plus de parties entre membres.
- **Colonnes.** La phase 4 (clubs, classes, tournois) multiplie les compteurs par club, par tournoi, par classe. Ils ne peuvent pas être des colonnes.
- **Taille.** 500 Mo par base en offre gratuite. La progression domine : à 50 Ko en moyenne, 10 000 comptes ; à 300 Ko, 1 700. La taille moyenne réelle est un chiffre manquant.
- **Temps de calcul.** 10 millisecondes par requête en offre gratuite. Décoder puis réécrire 300 Ko de progression en consomme une part notable ; la fiche de membre le fait deux fois.

### Proposition par étapes

Principe : **on ajoute, on ne déplace pas.** Les colonnes existantes restent où elles sont. Le Worker des parties et le serveur du compte continuent de les lire. Aucune donnée n'est copiée ni supprimée.

**Lot A. Rendre les lectures indépendantes du nombre de comptes** (aucune donnée touchée).

1. Cinq index partiels, un par tableau qui n'en a pas (SQL en annexe B). Un index partiel ne contient que les comptes dont le chiffre est positif : il reste petit et ne coûte une écriture que lorsque ce chiffre change (une série avance une fois par jour, un record de sprint rarement).
2. Recherche d'un membre : remplacer le `LIKE` par un intervalle (`cle >= 'abc' AND cle < 'abd'`), qui utilise l'index unique de `cle`. Coût : 8 lignes au lieu de N.
3. Rangs de la fiche : compter au plus 1 000 comptes devant le joueur. Au-delà, la fiche dit « au-delà de la 1 000e place ». Coût borné à 8 000 lignes par fiche dans le pire cas, quelques centaines en moyenne. Le libellé est une petite décision d'interface à prendre le moment venu.
4. Fiche de membre : décoder la progression une seule fois. Mieux, noter à chaque synchronisation les badges et l'Elo contre l'ordinateur dans la table du lot B, pour que la fiche n'ouvre plus jamais la progression.
5. Synchronisation : ne plus toucher `vu` à chaque envoi (la lecture de session l'avance déjà une fois par jour). Une ligne écrite de moins par synchronisation.

**Lot B. Une forme souple pour les prochains compteurs.**

Une table `stats`, une ligne par compte et par compteur (SQL en annexe B) :

```
compte_id | cle            | valeur
42        | tournoi.v      | 3
42        | club.17.points | 120
```

- Un nouveau compteur est une nouvelle clé : pas de commande à passer dans la console, pas de branche « si la colonne manque ».
- Un seul index `(cle, valeur)` sert tous les tableaux à venir, y compris ceux qu'on n'a pas encore imaginés.
- Prix : deux lignes écrites par changement de compteur au lieu d'une. Acceptable pour des événements rares (fin de partie, fin de tournoi) ; à ne pas utiliser pour ce qui change à chaque exercice.
- Les clubs, classes et tournois eux-mêmes sont des tables à part (qui appartient à quoi, qui est inscrit où), à dessiner dans le cahier des charges de la phase 4.

Les 27 colonnes actuelles ne migrent pas. Si un jour on veut les ranger, la marche sans risque est : écrire aux deux endroits, recopier, comparer, lire au nouvel endroit, puis seulement cesser d'écrire l'ancien. Rien ne presse.

**Lot C, en réserve. Sortir la progression de `comptes`.**
À ne faire que si une requête de tableau devient lente ou si la base approche 300 Mo. Les index du lot A évitent déjà de parcourir les lignes ; déménager la progression touche le cœur du compte (synchronisation, export, suppression) pour un gain qui n'est pas nécessaire aujourd'hui. Seul argument pour le faire tôt : la base n'avait que 2 comptes le 23/11, et le déménagement ne sera jamais aussi simple. La session de l'étape 2 tranchera, fichier en main.

**Passage en production sans risque**, dans cet ordre :
1. Alexandre exécute dans la console D1 les `CREATE INDEX IF NOT EXISTS` et le `CREATE TABLE IF NOT EXISTS` : ce sont des ajouts, l'ancien code continue de marcher à l'identique.
2. Le nouveau code est publié. Il tolère l'absence de la table `stats`, comme il le fait déjà pour chaque colonne récente.
3. Vérification par relecture (`pragma_index_list`, `EXPLAIN QUERY PLAN`), comme pour les colonnes du 23/11.
4. Retour arrière : republier l'ancien code. Les index et la table en trop ne gênent rien.

### Effort et modèle conseillés

Lots A et B : **Fable, effort moyen, dans la session de l'étape 2** (ou juste après, par la même session). Ils touchent `compte/[[route]].js`, `classement.js` et `compte-schema.sql`, les mêmes fichiers que la sécurité du compte : une seule session à la fois sur ce groupe de fichiers. Tests : `check_compte_serveur`, `check_profil_membre`, `check_recherche_membre`, `check_ligues`, `check_duels_serveur`, `check_fiche_privee`, sur une vraie base SQLite en mémoire.

### Ce qui précède quoi

- Lot A **avant le lancement** (étape 4) : c'est lui qui repousse le mur des lectures.
- Lot B avant la phase 4, et idéalement avant le prochain compteur ajouté.
- Ne jamais toucher : `CP_TOURS`, le sel de `compte.js`, Workers Observability (désactivé).

---

## 3. La place dans l'interface

### Constat

- 5 onglets visibles (Jouer, Apprendre, Résoudre, Analyser, Explorer) et 2 cachés (anciens Jouer et Inviter).
- 14 écrans, tous écrits dans chaque page : 132 Ko de HTML. Les plus gros : Résoudre (30 Ko), les préférences avec les fenêtres communes (30 Ko) et l'accueil (21 Ko).
- Le menu a 9 vues (accueil, compte, statistiques, joueurs, badges, défis, duels entre membres, objectif, application) et reçoit tout ce qui n'a pas d'onglet.
- Chaque nouvel écran alourdit les dix pages, même pour qui ne l'ouvrira jamais.

### Risque

Sans règle, chaque fonction se loge où il reste de la place : le menu enfle, une même chose a trois portes d'entrée, et la phase 4 (clubs, classes, tournois) n'a pas de maison. Sur téléphone, cinq onglets est le maximum lisible.

### Proposition : la règle de « où va quoi »

**Un onglet est un verbe. Le menu, c'est « moi et les autres ».**

| Lieu | Ce qu'on y fait | Exemples à venir |
|---|---|---|
| Jouer | Je commence ou je reprends une partie, quel que soit l'adversaire | Tournoi éclair (pour s'y inscrire et y jouer), partie de classe |
| Apprendre | Je suis guidé pas à pas | Devoir donné par un enseignant, vu par l'élève |
| Résoudre | Je m'entraîne seul sur des positions | Nouveaux motifs, séries à thème |
| Analyser | Je regarde une partie ou une position déjà jouée | Tes parties passées (décidé), partie d'un ami, partie de tournoi |
| Explorer | Je consulte | Ouvertures, pièges, glossaire, joueurs célèbres |
| Menu | Ce qui parle de moi ou des autres personnes, et les réglages | Compte, statistiques, badges, amis, tableaux, ligues, clubs, classes |

Trois questions, dans l'ordre, pour ranger une nouvelle fonction :
1. Est-ce une action sur l'échiquier ? Alors l'onglet dont c'est le verbe.
2. Est-ce que ça parle de moi ou d'autres personnes ? Alors le menu.
3. Est-ce un réglage ? Alors Préférences, ou les réglages rapides si on en a besoin pendant une partie.

Quatre garde-fous :
- **Jamais de sixième onglet.** Une fonction arrive comme une carte dans un onglet existant, sur le modèle des cartes de Jouer.
- **Deux portes au plus** : sa place dans l'onglet, et un lien là où on en a besoin (comme les liens pédagogiques du 28/11).
- **Ce qui se lance et ce qui se consulte sont séparés.** Un tournoi se joue dans Jouer ; son classement et son historique se lisent dans le menu.
- **Un nouvel écran est dessiné par son propre fichier**, chargé à l'ouverture (étape 1C). Il n'ajoute rien au HTML des dix pages.

**Point à trancher avant la phase 4 : la maison du social.** Le menu mélange déjà « moi » (compte, statistiques, badges, objectif, réglages) et « les autres » (amis, joueurs, ligues, duels). Clubs, classes et tournois vont doubler la seconde moitié. Proposition : couper le menu en deux entrées, « Moi » et « Communauté », plutôt que d'ajouter un onglet. À décider avec une maquette, dans le cahier des charges de la phase 4.

### Effort, modèle et ordre

- La règle ne coûte rien : elle s'écrit dans la feuille de route et sert de grille à chaque nouvelle fonction.
- Le registre des écrans de l'étape 1B est ce qui la rend facile à tenir dans le code.
- La coupe du menu : maquette puis QCM, à faire au début de l'étape 5.

---

## 4. Les tests

### Constat

Mesuré sur les durées du dernier passage complet (`chang64-durees-tests.json`) :

- **186 fichiers**, 7 505 vérifications, **67 minutes** mis bout à bout, 10 à 12 minutes avec `--ensemble=6`.
- 8 fichiers de plus d'une minute font 35 minutes à eux seuls : `check_banque_exercices` (10 min), `check_bascule_langue` (7 min), `uitest5` (6 min 40), `check_explication_coups` (5 min), `check_badges_apprendre`, `uitest7`, `check_enonce_gain_mat`, `check_traductions`.
- 111 fichiers durent moins de 10 secondes.
- 133 fichiers ouvrent la page dans jsdom par le même outil (`page_langue.js`).

Par domaine (classement automatique par nom de fichier, à affiner) :

| Domaine | Fichiers | Durée cumulée | Attentes à durée fixe |
|---|---|---|---|
| Partie contre l'ordinateur, échiquier, affichage | 46 | 15,7 min | 194 |
| Banque d'exercices et minage | 16 | 12,4 min | 20 |
| Langues et textes | 11 | 9,2 min | 26 |
| Apprendre | 12 | 6,9 min | 254 |
| Exercices (Résoudre) | 22 | 6,8 min | 205 |
| Analyser et coach | 10 | 6,7 min | 62 |
| Parties entre membres | 19 | 2,4 min | 126 |
| Badges, menu, statistiques | 8 | 2,1 min | 84 |
| Socle technique | 12 | 2,1 min | 34 |
| Compte et serveur | 14 | 1,4 min | 64 |
| Pages du site et référencement | 16 | 1,2 min | 7 |

**Tests fragiles.** 1 076 attentes à durée fixe (« attendre 300 ms puis lire l'écran ») dans 131 fichiers ; seuls 7 fichiers attendent une condition. Dix fichiers en portent 407 : `check_exercices_interface` (87), `check_badges_apprendre` (76), `check_chemin_progression` (43), `check_jouer_cartes` (36), `check_test_placement` (33), `check_correspondance_ecran` (29), `check_profil_membre` (28), `check_chargement_tardif`, `check_liens_pedagogiques`, `check_onglet_apprendre` (25 chacun).

Le lanceur le sait : tout fichier en échec est relancé seul à la fin, et c'est ce second passage qui compte. La rustine marche, mais elle cache quels tests sont vraiment fragiles.

40 fichiers lisent la date du jour. Un faux échec de ce type est déjà arrivé le 24/11 (`check_jour_et_ids` : l'exercice du jour et l'exercice testé dans la même tranche).

### Risque

- Douze minutes par vérification complète poussent à s'en passer (« pas de suite complète juste pour des badges », 23/11) : un changement dans un fichier partagé passe alors sans filet.
- Un test qui échoue « à tort » de temps en temps apprend à ne plus regarder les échecs.
- Le découpage du programme (point 1) change beaucoup de fichiers à la fois : sans tests ciblés et fiables, chaque étape coûte une suite complète.

### Proposition par étapes

**Étape 4A. Le classement par domaine.**
- Un fichier `tests/domaines.json` : pour chaque domaine, ses fichiers de tests et les fichiers source qui le concernent.
- `node run_tests.js --domaine=compte`, ou `--touche=src/compte.js`, ou `--depuis=main` (le lanceur lit les fichiers modifiés et en déduit les domaines).
- Un domaine « socle », toujours lancé, en deux minutes : `check_sante_du_site`, `check_poids_script`, `check_csp`, `check_service_worker`, `check_source_compacte`, `check_structure_et_stockage`, `check_non_regression`, `uitest`.
- Les quatre gros fichiers (29 minutes) ne tournent que si la banque, les langues ou les explications changent.
- Un changement dans le socle (`ui*.js`, `template.html`, `build_site.js`) lance tout : c'est le prix de 41 % du code dans trois fichiers, et il baissera avec l'étape 1D.

Résultat attendu : une à trois minutes pour un changement dans un seul domaine, la suite complète réservée aux publications.

**Étape 4B. Savoir lesquels sont fragiles.** Le lanceur note dans un fichier chaque test qu'il a dû relancer seul. Au bout de dix passages, la liste des vrais fragiles est connue, au lieu d'être devinée.

**Étape 4C. Attendre une condition, pas une durée.** Un outil `jusqua(fenetre, condition, delaiMax)` dans `tests/outils/` : il rend la main dès que la condition est vraie. Plus fiable et plus rapide, puisque les attentes fixes sont du temps perdu quand tout va bien. Conversion des dix fichiers les plus chargés d'abord (38 % des attentes), puis au fil des chantiers.

**Étape 4D. Figer la date** dans les tests qui lisent le jour courant, en commençant par ceux qui touchent l'exercice du jour et la semaine.

### Effort et modèle conseillés

Opus, effort moyen, partout. 4A et 4B : une session. 4C : une session pour l'outil et les dix premiers fichiers, puis au fil de l'eau. 4D : avec 4C.

### Ce qui précède quoi

- 4A ne touche que `run_tests.js` et un fichier neuf : il peut se faire **en parallèle de 1A**, sans conflit.
- 4A avant 1B et 1C : ce sont les étapes qui en profitent le plus.
- Le classement par domaine et le découpage par onglet se renforcent : un fichier par onglet, un jeu de tests par onglet.

---

## 5. Les limites gratuites de Cloudflare

### Les limites (documentation de Cloudflare relue le 28/11/2026)

| Service | Limite gratuite | Usage actuel |
|---|---|---|
| Requêtes vers les fonctions et le Worker, ensemble | 100 000 par jour | manquant |
| Temps de calcul par requête | 10 ms | manquant |
| D1, lignes lues | 5 millions par jour | manquant |
| D1, lignes écrites | 100 000 par jour (chaque index touché compte en plus) | manquant |
| D1, taille | 500 Mo par base | manquant |
| D1, requêtes par appel | 50 | 10 à 15 au pire (fiche de membre, création de compte) |
| D1, colonnes par table | 100 | 47 |
| Parties (Durable Objects), requêtes | 100 000 par jour | manquant |
| Parties, lignes écrites | 100 000 par jour (une alarme posée compte pour une) | manquant |
| Parties, durée d'activité | 13 000 Go-secondes par jour | négligeable (les objets dorment entre deux coups) |
| Tâches planifiées | 5 par compte | 1 (toutes les heures) |
| Pages, fichiers | 20 000 | 3 579 |
| Pages, taille d'un fichier | 25 Mo | 7,3 Mo (le moteur Stockfish) |
| Pages, publications | 500 par mois | quelques-unes par jour |
| `_headers`, longueur d'une ligne | 2 000 caractères | 1 612 (la règle CSP et ses 23 empreintes) |
| `_headers`, règles | 100 | 17 |
| `_redirects` | 2 100 | 297 |
| `_routes.json` | 100 règles | 59 |

Les pages et les fichiers d'exercices sont servis sans passer par une fonction : gratuits et sans limite. Seuls comptent les appels à `/api/`.

Quand une limite du jour est atteinte, les appels concernés échouent jusqu'à minuit UTC (1 h ou 2 h du matin en France). **Le site lui-même continue de marcher** : pages, exercices, parties contre l'ordinateur. Ce qui s'arrête : création de compte, connexion, synchronisation, tableaux, parties entre membres.

### Usage par joueur (estimé d'après le code)

Hypothèse : une séance de 20 minutes, 15 exercices, la page restant à l'écran.

| Ce que fait la page | Visiteur sans compte | Membre |
|---|---|---|
| Résultat de chaque exercice (`/api/resultat`, pour mesurer la difficulté) | 15 requêtes, 15 lignes écrites | 15 requêtes, 15 lignes écrites |
| « Ai-je une invitation ? » toutes les 30 secondes (`/api/partie/invitations`) | 0 | 40 requêtes |
| Synchronisation du compte (20 s après chaque changement), amis, défis, ligue | 0 | environ 15 requêtes, 70 lignes écrites |
| **Total par séance** | **15 requêtes, 15 lignes écrites** | **70 requêtes, 85 lignes écrites** |

Une partie en direct entre deux membres : une dizaine de requêtes et environ 100 lignes écrites côté parties (une par coup, plus les alarmes de la pendule).

### À partir de combien de joueurs

| Limite | Atteinte vers |
|---|---|
| 100 000 requêtes par jour | 1 400 séances de membres, ou 6 600 séances de visiteurs, ou un mélange (500 membres et 3 000 visiteurs font 80 000) |
| 100 000 lignes écrites par jour dans la base | 1 150 séances de membres, ou 6 600 de visiteurs |
| 5 millions de lignes lues par jour | 2 000 à 5 000 comptes inscrits (point 2) ; presque sans limite après le lot A |
| 100 000 lignes écrites côté parties | 1 000 parties en direct par jour |
| 500 Mo de base | 1 700 à 25 000 comptes selon la taille moyenne d'une progression |
| 10 ms de calcul | Une progression proche de 300 Ko, quel que soit le nombre de joueurs |

**Le premier mur est donc autour de 1 000 à 1 400 membres actifs le même jour.** Mais le jour du lancement, ce sont les visiteurs qui comptent : un passage en première page de Hacker News amène couramment plus de 10 000 personnes dans la journée. À 15 requêtes chacune, le quota tombe en milieu de journée, et les créations de compte échouent au moment précis où elles comptent le plus.

### Proposition par étapes

**Lot 5A. Deux allègements, avant le lancement.**
1. *Invitations.* Passer de 30 secondes à un rythme qui ralentit : 30 s sur l'écran Jouer, 2 minutes ailleurs, 5 minutes après un quart d'heure sans activité, et rien si le membre n'a ni ami ni partie en cours. Les requêtes d'un membre baissent de moitié environ.
2. *Résultats d'exercices.* Un seul envoi par séance (la liste des résultats, au moment où la page est quittée) au lieu d'un par exercice. Un visiteur passe de 15 requêtes à 1. Le mur des visiteurs recule de 6 600 à environ 100 000 séances par jour.

Avec le lot A de la base, ces deux changements portent la capacité gratuite à environ 2 500 membres actifs par jour et rendent un pic de visiteurs inoffensif.

**Lot 5B. L'offre payante, une décision d'Alexandre.**
L'offre Workers Paid coûte 5 dollars par mois. Elle inclut 10 millions de requêtes par mois, 50 millions de lignes écrites et 25 milliards de lignes lues, des bases de 10 Go et 30 secondes de calcul par requête. Surtout, elle supprime le plafond journalier : un pic coûte quelques centimes au lieu de couper le service. Ordre de grandeur : 5 000 membres actifs par jour restent dans le forfait.

Recommandation : la prendre la veille du lancement, pour un mois, puis décider avec les vrais chiffres. Règle simple pour la suite : la garder dès qu'un jour ordinaire dépasse la moitié d'une limite gratuite.

**Lot 5C. Pour la phase 4.**
- Remplacer l'interrogation périodique par un fil ouvert par membre, qui dort tant qu'il n'y a rien à dire (la technique existe déjà pour les parties). Les tournois et les clubs auront de toute façon besoin de prévenir un joueur sans délai.
- Un tournoi éclair, ce sont des dizaines de parties en même temps : 100 lignes écrites par partie. L'offre payante sera nécessaire pour les tournois.

**Lot 5D. Regarder les chiffres une fois par mois** : requêtes par jour, lignes lues et écrites, taille de la base. Dix minutes dans le tableau de bord, à noter dans la feuille de route.

### Effort et modèle conseillés

- 5A, invitations : Opus, moyen (`direct_ecran.js`). Résultats groupés : Opus, moyen (`ui2.js`, `functions/api/resultat.js`). Une session pour les deux.
- 5B : aucune ligne de code.
- 5C : dans le cahier des charges de la phase 4, Fable.

### Ce qui précède quoi

5A et le lot A de la base avant l'étape 4. 5B la veille du lancement. 5C avec la phase 4.

---

## Ordre de marche recommandé

| Quand | Quoi | Modèle, effort | Pourquoi là |
|---|---|---|---|
| **Maintenant** (étape 1 en cours) | Prévenir les sessions en cours : 2 165 caractères de marge, tout code neuf dans un fichier à part | | Sinon le garde-fou tombe à la prochaine fusion |
| **Étape 1 bis**, avant l'étape 2 | **1A** Le programme sort de la page | Opus, élevé | L'étape 2 écrit dans `compte.js` et n'a plus la place. Premier gain de vitesse. |
| En parallèle de 1A | **4A, 4B** Tests par domaine | Opus, moyen | Aucun fichier en commun avec 1A ; sert à toutes les étapes suivantes |
| **Étape 2** Sécurité du compte | Avec elle ou juste après, même session : **lots A et B de la base** | Fable, moyen | Mêmes fichiers ; une seule session à la fois sur le serveur du compte |
| **Étape 3** Fondations | **1B** Aiguillage (`setMode`, puis `finishPuzzle`) | Fable, élevé | Avant tout chargement à la demande |
| | **Chantier 28** Tes parties dans Analyser, premier écran construit sur l'aiguillage, dans son fichier (début de 1D) | Opus, élevé | Sert de preuve à l'aiguillage |
| | **1C** Charger par onglet ; **1A bis** si la mesure le demande : c'est le chantier 21 | Opus, élevé | Objectif 1,2 à 1,5 s |
| | **4C, 4D** Tests fiables | Opus, moyen | Au fil des chantiers |
| Avant l'**étape 4** | **5A** Invitations et résultats allégés | Opus, moyen | Un pic de visiteurs ne doit rien couper |
| Veille du lancement | **5D** Relever les chiffres du tableau de bord (point de départ) | | Décision du 28/11 : on reste en gratuit tant que ça tient |
| **Étape 4** Lancement | Relever les chiffres chaque jour la première semaine ; **5B** (offre à 5 dollars) seulement si une limite est approchée | | C'est ce relevé qui déclenche la décision |
| **Étape 5** Phase 4 sociale | Cahier des charges : tables des clubs, classes et tournois ; coupe du menu « Moi » et « Communauté » ; fil ouvert par membre (**5C**) | Fable, élevé | Chaque module arrive dans son fichier, sur l'aiguillage, avec ses compteurs dans `stats` |

Ce que cet ordre garantit : aucune étape ne demande de tout réécrire, chacune se publie seule, et chacune laisse le site dans un état où l'on peut s'arrêter.

## Chiffres manquants

À lire dans le tableau de bord de Cloudflare ou dans la console D1. Aucun n'empêche de commencer.

1. Requêtes par jour vers les fonctions de Pages et vers le Worker `chang64-parties` (Workers et Pages, onglet des mesures).
2. Lignes lues et écrites par jour dans D1, et taille de la base.
3. Temps de calcul des requêtes de synchronisation et de fiche de membre (le plafond est de 10 ms).
4. Nombre de comptes et taille de leur progression. Requête de lecture seule, à passer dans la console D1 :
   `SELECT COUNT(*) AS comptes, AVG(LENGTH(donnees)) AS moyenne, MAX(LENGTH(donnees)) AS maximum FROM comptes;`
5. Visiteurs par jour et part de ceux qui font au moins un exercice (Cloudflare Web Analytics donne le premier chiffre).
6. Quel élément de l'accueil fait le « plus grand affichage » dans PageSpeed, et le poids réellement transmis de la page (Cloudflare ne compresse pas forcément au réglage maximal utilisé ici).

## Annexe A. Les 75 fonctions enveloppées

Relevé du 28/11 : nom, nombre d'enveloppes, fichier d'origine, fichiers qui l'enveloppent.

| Fonction | Fois | Origine | Enveloppée dans |
|---|---|---|---|
| `setMode` | 13 | `ui.js` | `ui2.js:3121`, `ui3.js:943`, `ui3.js:1716`, `ui3.js:1906`, `ui3.js:2566`, `duel.js:154`, `corr.js:196`, `premove.js:198`, `jouer.js:62`, `apprendre.js:935`, `signaler.js:53`, `navigation.js:48`, `reglages_rapides.js:71` |
| `finishPuzzle` | 10 | `ui.js` | `ui2.js:1866`, `ui3.js:2760`, `badges.js:218`, `objectif.js:40`, `defis.js:96`, `bilan.js:21`, `duel.js:125`, `compte.js:1237`, `coach.js:701`, `lecons.js:176` |
| `menuVue` | 6 | `menu.js` | `objectif.js:196`, `defis.js:163`, `webapp.js:40`, `compte.js:850`, `compte.js:1067`, `compte.js:1597` |
| `saveFinishedGame` | 5 | `ui2.js` | `badges.js:263`, `defis.js:124`, `compte.js:1238`, `elo.js:56`, `apprendre.js:366` |
| `renderProgress` | 4 | `ui.js` | `ui3.js:2648`, `ui3.js:2732`, `ui3.js:2806`, `themes.js:36` |
| `registerWrong` | 4 | `ui.js` | `ui3.js:2766`, `badges.js:215`, `bilan.js:34`, `duel.js:152` |
| `loadPuzzle` | 4 | `ui.js` | `badges.js:214`, `duel.js:116`, `coach.js:700`, `lecons.js:180` |
| `debutReussi` | 3 | `ui3.js` | `ui3.js:2773`, `badges.js:427`, `apprendre.js:554` |
| `debutCharger` | 3 | `ui3.js` | `ui3.js:2834`, `apprendre.js:795`, `lecons.js:384` |
| `applyDeepLink` | 3 | `ui.js` | `badges.js:334`, `duel.js:355`, `apprendre.js:973` |
| `bilanOuvrir` | 3 | `bilan.js` | `webapp.js:63`, `compte.js:885`, `compte.js:1721` |
| `renderResult` | 3 | `ui2.js` | `elo.js:104`, `apprendre.js:458`, `lecons.js:285` |
| `playUser`, `botMove` | 2 | `ui.js` | `ui2.js:3348-3349`, `ui3.js:1254-1264` |
| `onSquare`, `render` | 2 | `ui.js` | `ui3.js:1018-1035`, `premove.js:192-200` |
| `renderExtraStats` | 2 | `ui2.js` | `ui3.js:2650`, `ui3.js:2808` |
| `checkBadges` | 2 | `ui2.js` | `badges.js:160`, `compte.js:1262` |
| `endEndgame`, `stopCoord` | 2 | `ui3.js` | `badges.js:242-254`, `defis.js:109-123` |
| `debutPremierePartie` | 2 | `ui3.js` | `badges.js:428`, `apprendre.js:317` |
| `newGame` | 2 | `ui.js` | `badges.js:466`, `apprendre.js:330` |
| `bumpStreak` | 2 | `ui2.js` | `badges.js:473`, `objectif.js:70` |
| `bravoOccupe` | 2 | `ui2.js` | `badges.js:504`, `badges_membres.js:187` |
| `renderPrefs` | 2 | `ui3.js` | `objectif.js:146`, `themes.js:89` |
| `menuResume` | 2 | `menu.js` | `objectif.js:150`, `defis.js:175` |
| `showSolveScreen` | 2 | `ui2.js` | `duel.js:155`, `navigation.js:165` |
| `bxPoserLien` | 2 | `badges.js` | `themes.js:130`, `lecons.js:347` |
| `menuFermer` | 2 | `menu.js` | `compte.js:1064`, `compte.js:1520` |
| `refreshGame` | 2 | `ui.js` | `premove.js:194`, `apprendre.js:351` |

Une fois chacune (46 fonctions) :
- dans `ui2.js` : `undoGame` ;
- dans `ui3.js` : `analyseGame`, `applyI18n`, `syncForce`, `copyText`, `renderCalendarWidget` ;
- dans `badges.js` : `badgeLabel`, `hintPuzzle`, `newAmiGame`, `saveFinishedAmiGame`, `setupGame`, `toggleFlip`, `showCode`, `editApplyDrop`, `shareButtons`, `resignGame`, `bravoTenter`, `bravoRemplir`, `renderBadges`, `renderBadgeSummary` ;
- dans `defis.js` : `rushEnd` ;
- dans `duel.js` : `eloEchec`, `noterPremierEssai`, `readDeepLink` ;
- dans `themes.js` : `savePrefs`, `bxActivite` ;
- dans `compte.js` : `cpVue`, `menuPoint`, `menuOuvrir`, `duelVueCree`, `duelVueReponse` ;
- dans `premove.js` : `directRecu` ;
- dans `coach.js` : `loadPuzzleById` ;
- dans `apprendre.js` : `bxAdopterLocal`, `handleDebutClick` ;
- dans `signaler.js` : `majBoutonSuivant` ;
- dans `lecons.js` : `coachAfficher`, `gameOver`, `renderMistakeQueue`, `leconFinRendre`, `renderPlyInfo`, `eloBloc`, `renderOpening`.

S'y ajoutent deux enveloppes posées par nom dans `direct_ecran.js` (`newAmiGame`, `readHash`), une sur le bouton de remise à zéro et une sur `window.storage.set` dans `compte.js`, que le relevé automatique ne compte pas. Le total réel est donc un peu au-dessus de 142 ; la session de l'étape 1B refera le compte à la main.

## Annexe B. SQL proposé

**Écrit pour relecture. Rien n'a été exécuté.** Tout est additif et peut se passer avant ou après la publication du code.

```sql
-- Lot A : un index par tableau qui n'en a pas.
-- Partiel : ne contient que les comptes dont le chiffre est positif.
CREATE INDEX IF NOT EXISTS comptes_serie  ON comptes (serie DESC)    WHERE serie > 0;
CREATE INDEX IF NOT EXISTS comptes_badges ON comptes (badges DESC)   WHERE badges > 0;
CREATE INDEX IF NOT EXISTS comptes_sprint ON comptes (sprint DESC)   WHERE sprint > 0;
CREATE INDEX IF NOT EXISTS comptes_direct ON comptes (direct_v DESC) WHERE direct_v > 0;
CREATE INDEX IF NOT EXISTS comptes_duels  ON comptes (duel_v DESC)   WHERE duel_v > 0;

-- Lot B : les prochains compteurs, une ligne par compte et par compteur.
CREATE TABLE IF NOT EXISTS stats (
  compte_id INTEGER NOT NULL,
  cle       TEXT    NOT NULL,
  valeur    INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (compte_id, cle)
) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS stats_tableau ON stats (cle, valeur DESC);
```

Requêtes correspondantes, à écrire dans le code le moment venu :

```sql
-- Un tableau, pour n'importe quel compteur de la table stats :
SELECT c.pseudo AS p, s.valeur AS v
FROM stats s JOIN comptes c ON c.id = s.compte_id
WHERE s.cle = ?1 AND s.valeur > 0 AND c.prive = 0
ORDER BY s.valeur DESC LIMIT 50;

-- Un rang borné à 1 000 (remplace chaque COUNT(*) de PROFIL_RANGS) :
SELECT COUNT(*) FROM (SELECT 1 FROM comptes WHERE prive = 0 AND serie > ?1 LIMIT 1000);

-- La recherche d'un membre par le début de son pseudo (?2 = ?1 dont le dernier
-- caractère est avancé d'un cran, calculé dans le code) :
SELECT pseudo FROM comptes
WHERE cle >= ?1 AND cle < ?2 AND id <> ?3 AND prive = 0
ORDER BY vu DESC LIMIT 8;
```

Points à vérifier par la session qui codera, sur la base SQLite des tests puis par `EXPLAIN QUERY PLAN` :
- que chaque tableau de `classement.js` prend bien son index partiel (la condition `serie > 0` doit rester écrite telle quelle dans la requête) ;
- que le tri secondaire `vu ASC` ne force pas un tri complet ;
- que la recherche par intervalle rend les mêmes membres que le `LIKE` actuel, y compris avec les caractères « sosies » normalisés dans `cle` ;
- que le comptage borné lit l'index et pas la table quand `prive = 0` est demandé (sinon, ajouter `prive` à la condition de l'index).

## Annexe C. Comment les chiffres ont été relevés

- Poids de la page : lecture de `chang64-site/index.html`, `fr/index.html` et `ru/index.html`, compression brotli de Node au réglage 11.
- Part de chaque fichier : `terser` avec les réglages de `build_site.js`, fichier par fichier. La somme (588 546) est inférieure au programme réel (597 835) : la différence vient des listes injectées à la construction (catalogue des badges, plan du chemin).
- Fonctions enveloppées : recherche des affectations `nom = function` et `nom = (...) =>` visant une fonction déclarée en début de ligne dans l'un des 30 fichiers.
- Tests : `chang64-durees-tests.json` (durées du dernier passage) et recherche des attentes dans les 186 fichiers.
- Limites de Cloudflare : pages « limits » et « pricing » de D1, Workers, Durable Objects et Pages, relues le 28/11/2026.
- Rien n'a été construit, lancé ni exécuté dans le dépôt ; aucun tableau de bord n'a été ouvert.
