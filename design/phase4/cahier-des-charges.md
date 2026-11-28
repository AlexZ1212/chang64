# Phase 4, le social : cahier des charges

Écrit le 28/11/2026, **sans code**. Le code viendra après les « fondations » (le découpage du programme du site que propose la session « capacité à grandir »), puis le lancement auprès de vrais débutants (étapes 3 et 4 de la feuille de route).

Ce document sert à deux lecteurs :

- **toi, Alexandre** : les parties « Ce que ça fait », « Les écrans » et « Tes choix » sont en français simple ;
- **la session qui codera** : les encadrés « Côté serveur » et les annexes donnent les tables, les routes et les pièges.

Les maquettes en couleurs, à la largeur d'un téléphone, sont dans [maquettes.html](maquettes.html) (à ouvrir dans un navigateur) ; les schémas en texte ci-dessous disent la même chose.

**Règle pour la session qui codera (demande d'Alexandre du 28/11) : le design doit être cohérent avec le reste du site.** Les maquettes disent *quoi* montrer, pas *comment le dessiner* : elles n'utilisent que des approximations. À l'écran, on reprend exactement ce qui existe :
- les couleurs, espacements et arrondis de `design-system/tokens.css` ;
- les boutons, puces, interrupteurs, cartes et lignes de classement déjà utilisés dans Mon compte, Mes amis, Duels entre membres, Ma ligue et l'écran de fin de partie, sans en inventer de nouveaux ;
- les pictos Phosphor en carrés arrondis, les médailles et le gel du site, les animations et leurs durées ;
- les thèmes de couleur du site (chaque écran doit marcher dans chacun) ;
- les goûts déjà notés : une ligne qui défile plutôt que deux, pas de barre de défilement, tout centré dans un bloc, rien de transparent.

Avant d'écrire un écran, la session ouvre l'écran du site le plus proche et le copie ; une capture côte à côte (ancien écran, nouvel écran) accompagne chaque lot.

Tes réponses aux QCM sont reportées au fil du texte, sous « Ta décision ». Tant qu'une décision manque, c'est la recommandation qui vaut.

---

## 0. Ce qui existe déjà et qui va servir

Le site a déjà presque toutes les briques. La phase 4 les assemble plus qu'elle n'en crée.

| Brique | Ce qu'elle fait aujourd'hui | Ce qu'elle apporte à la phase 4 |
|---|---|---|
| **Compte pseudo + code** | Pseudo filtré (gros mots, sosies cyrilliques, mots réservés), code étiré dans le navigateur, code de secours, 2 comptes par appareil sur 30 jours, suppression en un bouton, effacement après 2 ans sans venir | Toute la phase 4 se fait avec ce compte, **sans e-mail ni nom** |
| **Amis** | Demande, puis acceptation ; 100 amis au plus ; liste visible de son seul propriétaire | Une classe se comporte comme un « cercle d'amis » imposé par l'enseignant |
| **Fiche privée** (pour les enfants) | Interrupteur dans Mon compte. Allumée : pas de fiche pour les autres (sauf ses amis), absent des tableaux, des ligues et de la recherche, seuls ses amis l'invitent | C'est la protection de base des élèves |
| **Blocages** | Un membre bloqué ne peut plus envoyer de duel ni d'invitation ; il n'est pas prévenu | Reste valable dans une classe et en tournoi |
| **Parties entre membres** (Worker `chang64-parties`) | Un « objet » par partie qui tient la pendule, les coups, la fin ; invitation par pseudo, adversaire au hasard (salle d'attente), par lien ; Blitz 3+2, Rapide, Classique, Correspondance | Le moteur des tournois : une arène n'est qu'une **salle d'attente qui dure 30 minutes et compte les points** |
| **Elo entre membres** | Un Elo par famille (Blitz, Rapide, Classique, Correspondance), calculé par le serveur à la fin de chaque partie | Les parties de tournoi peuvent compter (ou non) |
| **Duels d'exercices** | 5 exercices ; l'auteur joue, puis le destinataire ; comparé sur « trouvés du premier coup », puis « trouvés », puis le temps ; victoires comptées sur la fiche. Pendant un duel, ni la note ni le palier ne bougent | L'« épreuve de classe » est un duel à N joueurs |
| **Ligues** | Serveur et écran prêts ; s'ouvrent seules quand 50 membres publics ont réussi au moins un exercice dans la semaine ; groupes de 20, de Pion à Dame | Voir partie 3 : rien à reconstruire |
| **Aucun texte libre entre membres** | Pas de messagerie, pas de discussion en partie, pas de nom de partie | **Règle à garder** : c'est la meilleure protection des enfants |
| **Page « Pour les enseignants et les clubs »** | Existe en 10 langues ; dit qu'« il n'y a pas de compte de classe » | À réécrire quand l'espace sortira |

Deux limites techniques à garder en tête :

- **Le script principal du site est plein** (597 835 caractères pour un plafond de 600 000). Tout écran de la phase 4 doit vivre dans un fichier à part, chargé seulement quand on l'ouvre (comme `lecons.js`). C'est une raison de plus d'attendre les fondations.
- **Le fichier serveur du compte fait déjà 1 400 lignes.** Les classes doivent avoir leur propre fichier serveur.

---

## 1. Espace enseignants et clubs

### 1.1 Ce que ça fait, en une phrase

Un enseignant (ou un responsable de club) crée un **groupe**, reçoit un **code de 6 caractères**, le donne à ses élèves ; chaque élève tape ce code depuis son compte ; l'enseignant voit alors leurs progrès et peut lancer une **épreuve** (5 exercices, les mêmes pour tous, avec un classement à la fin).

### 1.2 Parcours côté enseignant

1. Il a un compte chang64 ordinaire (pseudo + code). Rien de spécial à demander.
2. Menu > **Mes classes** > « Créer une classe ». Il choisit : **Classe** (des enfants, protégés) ou **Club** (tous âges).
3. Il reçoit un code, par exemple `K7Q-M3P`, à écrire au tableau ou à projeter (avec un QR code, déjà disponible sur le site).
4. Les élèves rejoignent ; leur pseudo apparaît dans sa liste.
5. Il ouvre le **tableau de la classe** : pour chaque élève, la semaine en cours.
6. Il lance une **épreuve** : il choisit un thème (ou « au hasard ») et un palier, le site tire 5 exercices ; il fixe une fin (ce soir, dans 3 jours, dans une semaine).
7. À la fin, il voit le classement et peut le projeter.
8. Il peut à tout moment : **fermer les inscriptions**, **changer le code**, **retirer un élève**, **supprimer la classe**.

### 1.3 Parcours côté élève

1. Il a (ou crée) un compte. Pour un enfant, la page du compte dit déjà : un pseudo sans prénom, nom, école ni ville.
2. Menu > Mon compte > « Rejoindre une classe » > il tape le code.
3. Avant de valider, il voit **qui** il rejoint et **ce que l'enseignant verra** :

```
┌──────────────────────────────────────────────┐
│  Rejoindre la classe de  M_Lefort            │
│                                              │
│  Ton professeur verra :                      │
│   • tes exercices réussis de la semaine      │
│   • ton niveau exercices et ta série         │
│   • où tu en es dans Apprendre               │
│   • combien de parties tu joues, et gagnes   │
│   • tes résultats aux épreuves de la classe  │
│                                              │
│  Il ne verra jamais ton code.                │
│  Tu peux quitter la classe quand tu veux.    │
│                                              │
│  Ne rejoins une classe que si ton professeur │
│  ou ton club t'a donné ce code.              │
│                                              │
│      [ Rejoindre ]        [ Annuler ]        │
└──────────────────────────────────────────────┘
```

4. Une fois dedans : une ligne « Ma classe » dans le menu, avec l'épreuve en cours et le classement de la semaine de la classe (pseudos seulement).
5. L'épreuve se joue exactement comme un duel d'exercices. **Le résultat et le classement ne s'affichent qu'à la fin de son épreuve** (règle : récompenses en fin d'exercice).
6. Il peut quitter la classe en un bouton ; l'enseignant ne voit plus rien de lui.

### 1.4 Les écrans

**A. Mes classes (enseignant)**

```
┌──────────────────────────────────────────────┐
│ ←  Mes classes                               │
├──────────────────────────────────────────────┤
│  CM2 B (ton nom, toi seul le vois)           │
│  Classe · 24 élèves · code K7Q-M3P           │
│  Épreuve en cours : 17/24 ont joué        >  │
├──────────────────────────────────────────────┤
│  Club du mercredi                            │
│  Club · 11 membres · inscriptions fermées >  │
├──────────────────────────────────────────────┤
│            [ + Créer une classe ]            │
└──────────────────────────────────────────────┘
```

**B. Tableau d'une classe (enseignant)**

```
┌───────────────────────────────────────────────────────┐
│ ←  CM2 B                    [Code] [Épreuve] [Réglages]│
├───────────────────────────────────────────────────────────────┤
│ Cette semaine     Exos Niveau Série Apprendre  Parties (G-N-P)│
│  ● Tigre_vert      42   910   6 j   ch. 7/21    5   (3-1-1)   │
│  ● Lune88          31   845   3 j   ch. 5/21    2   (2-0-0)   │
│  ● FouRapide       12   780   1 j   ch. 3/21    0             │
│  ○ Pingouin_7       0   800    —    ch. 1/21    0             │
│    (pas venu depuis 9 jours)                                  │
│  ...                                                          │
├───────────────────────────────────────────────────────────────┤
│ À retravailler dans la classe : fourchette, clouage           │
└───────────────────────────────────────────────────────────────┘
```

Le point plein ● = venu cette semaine. « Parties » = parties jouées cette semaine, contre l'ordinateur et entre membres, avec gagnées, nulles et perdues (jamais les coups ni le nom des adversaires). La dernière ligne regroupe les thèmes les plus ratés de toute la classe, sans dire par qui. Sur téléphone, le tableau défile sur une ligne, colonne « Exos » fixe. *Ta décision (QCM 3) : les quatre, parties jouées comprises.*

**C. Lancer une épreuve (enseignant)**

```
┌──────────────────────────────────────────────┐
│ ←  Nouvelle épreuve                          │
│                                              │
│  Thème     [ Au hasard          ▾ ]          │
│  Palier    [ 2  (débutant)      ▾ ]          │
│  Fin       ( ) ce soir  (•) 3 jours  ( ) 7 j │
│                                              │
│  5 exercices, les mêmes pour toute la classe.│
│  Ni la note ni le palier ne bougent.         │
│                                              │
│            [ Lancer l'épreuve ]              │
└──────────────────────────────────────────────┘
```

**D. Fin d'épreuve (élève), écran de récompense**

```
┌──────────────────────────────────────────────┐
│        Épreuve de la classe terminée         │
│                                              │
│   Tu en as trouvé 4 sur 5, dont 3 du         │
│   premier coup, en 2 min 10.                 │
│                                              │
│   Classement de la classe (17 ont joué)      │
│    1. Lune88            5  (5)   1:48        │
│    2. Tigre_vert        5  (4)   2:31        │
│  → 3. toi               4  (3)   2:10        │
│    ...                                       │
│                                              │
│        [ Revoir les exercices ]              │
└──────────────────────────────────────────────┘
```

### 1.5 Sécurité et protection des enfants

Le principe : **un enfant dans une classe ne croise que sa classe et son enseignant**.

| Règle | Comment |
|---|---|
| Pas de texte libre | Ni nom de classe visible des élèves, ni message, ni commentaire. Le nom « CM2 B » n'est connu que de l'enseignant (gardé dans sa progression privée). Les élèves voient « la classe de M_Lefort ». |
| Pas de vrai nom sur le serveur | L'enseignant garde lui-même la correspondance pseudo ↔ élève (sur papier). Le serveur ne reçoit jamais de prénom. |
| Élève protégé | En rejoignant une **Classe**, la fiche privée s'allume et **reste verrouillée** tant qu'il est dans la classe (il garde le droit de quitter la classe). Les camarades et l'enseignant comptent comme des amis pour les invitations ; personne d'autre ne peut l'inviter ni voir sa fiche. Dans un **Club**, rien d'automatique. *Ta décision (QCM 2).* |
| Pas d'inconnus en partie | Pour un élève protégé : pas d'« adversaire au hasard », pas de tournoi public. |
| Le code de classe ne se devine pas | 6 caractères sur 31 signes (près d'un milliard de combinaisons), essais limités par connexion comme pour la connexion au compte. Pas de recherche de classes, pas d'annuaire. |
| Rejoindre est un geste de l'élève | Personne ne peut ajouter un élève à une classe à sa place. L'écran dit qui l'on rejoint et ce que l'enseignant verra. |
| L'enseignant ne voit que des progrès | Des chiffres (exercices, niveau, série, chapitre, nombre de parties et résultats). Jamais le code, jamais les coups ni les adversaires d'une partie, jamais la liste d'amis. |
| L'enseignant n'a aucun pouvoir sur le compte | Il ne peut ni changer le code d'un élève, ni supprimer son compte, ni changer ses réglages. *Ta décision (QCM 1) : chaque élève crée son compte et tape le code ; pas de comptes créés par l'enseignant.* |
| On en sort en un geste | Quitter la classe, bloquer l'enseignant ou un camarade : tout marche comme aujourd'hui. |
| Limites | 10 classes par enseignant, 40 élèves par classe (100 pour un club), 3 classes au plus par élève, 3 épreuves en cours par classe. |
| Effacement | Une classe sans activité pendant un an est effacée ; une épreuve, 60 jours après sa fin (comme les duels) ; tout part avec le compte de l'enseignant (les comptes des élèves restent à eux). |

**Le risque qui reste**, à connaître : n'importe quel membre peut créer une classe (il n'y a pas d'e-mail pour vérifier qu'on est enseignant). Un adulte mal intentionné pourrait diffuser un code. Ce qu'il obtiendrait : voir des chiffres de progrès et jouer aux échecs avec ceux qui ont tapé son code, **sans aucun moyen de leur écrire**. C'est pour ça que « aucun texte libre » est la règle qu'il ne faut jamais lâcher. La phrase « Ne rejoins une classe que si ton professeur ou ton club t'a donné ce code » est là pour ce cas.

**À faire relire** avant la sortie (je ne suis pas juriste) : la page Confidentialité et la page enseignants, par quelqu'un qui connaît les règles sur les données des élèves à l'école. Une école française peut avoir à inscrire l'outil dans son registre ; le site ne garde ni nom ni e-mail, ce qui simplifie beaucoup.

### 1.6 Données à garder (SQL écrit, **jamais exécuté**)

À te montrer avant toute création dans la base ; c'est la session principale qui l'exécutera, sur ton accord.

```sql
-- Groupes (classes et clubs). Aucun texte libre : le nom que l'enseignant
-- donne a sa classe vit dans sa progression privee, pas ici.
CREATE TABLE IF NOT EXISTS groupes (
  id INTEGER PRIMARY KEY,
  prof INTEGER NOT NULL,            -- compte de l'enseignant
  sorte INTEGER NOT NULL,           -- 1 = classe (eleves proteges), 2 = club
  code TEXT NOT NULL UNIQUE,        -- 6 signes, change a la demande
  ouvert INTEGER NOT NULL DEFAULT 1,-- 0 = inscriptions fermees
  cree INTEGER NOT NULL,
  vu INTEGER NOT NULL               -- derniere activite, pour l'effacement apres un an
);
CREATE INDEX IF NOT EXISTS groupes_prof ON groupes (prof);

-- Qui est dans quel groupe.
CREATE TABLE IF NOT EXISTS groupes_membres (
  groupe_id INTEGER NOT NULL,
  compte_id INTEGER NOT NULL,
  cree INTEGER NOT NULL,
  PRIMARY KEY (groupe_id, compte_id)
);
CREATE INDEX IF NOT EXISTS groupes_membres_compte ON groupes_membres (compte_id);

-- Epreuves : 5 exercices pour tout le groupe, une date de fin.
CREATE TABLE IF NOT EXISTS epreuves (
  id INTEGER PRIMARY KEY,
  groupe_id INTEGER NOT NULL,
  exos TEXT NOT NULL,               -- meme format que defis.exos
  cree INTEGER NOT NULL,
  fin INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS epreuves_groupe ON epreuves (groupe_id, fin);

-- Un resultat par eleve et par epreuve, une seule fois.
CREATE TABLE IF NOT EXISTS epreuves_resultats (
  epreuve_id INTEGER NOT NULL,
  compte_id INTEGER NOT NULL,
  r TEXT NOT NULL,                  -- meme format que defis.r1
  t INTEGER NOT NULL,               -- secondes
  cree INTEGER NOT NULL,
  PRIMARY KEY (epreuve_id, compte_id)
);
```

Pas de nouvelle colonne dans `comptes` : un élève « protégé » est un membre d'un groupe de sorte 1, et sa fiche privée (`comptes.prive`, qui existe) est allumée à l'entrée.

### 1.7 Côté serveur (pour la session qui codera)

- **Un fichier serveur à part** (`functions/api/groupe/[[route]].js` ou ce que proposera le découpage), avec ses propres tests sur le modèle de `check_compte_serveur.js`.
- Routes : `creer`, `rejoindre` (avec aperçu avant validation : `GET apercu?code=`), `quitter`, `retirer`, `code` (en tirer un nouveau), `ouvrir`/`fermer`, `supprimer`, `GET tableau`, `epreuve-creer`, `epreuve-repondre`, `GET epreuve`.
- **Plafonds dans l'instruction d'insertion elle-même** (comme pour les duels), pour que deux envois simultanés ne passent pas entre les mailles.
- **Essais de code** : réutiliser la table `essais` (empreinte du jour) pour limiter les codes de classe faux par connexion.
- **Le tableau de l'enseignant** lit des colonnes déjà là (`sem_resolus`, `note`, `serie`, `badges`, `vu`) et, pour Apprendre, les thèmes ratés et les parties de la semaine (contre l'ordinateur : dans la progression ; entre membres : les compteurs `direct_*` ne sont que des totaux, il faut donc un relevé par semaine), un petit extrait de la progression calculé **à la synchronisation** (comme `chiffres()` le fait pour les tableaux), jamais toute la progression. Si cet extrait demande une colonne ou une table de plus, SQL à montrer à Alexandre.
- **Épreuve** (décision QCM 4 : épreuve commune, pas de duels deux par deux) : mêmes règles que `duelComparer` ; pendant l'épreuve, ni la note ni le palier ne bougent (`duelSansEchelle`).
- **Toucher aux règles existantes** (le plus délicat, c'est pour ça que c'est du Fable) :
  - `fermeA` (compte) et `fermePourInconnus` (Worker des parties) : « ami » devient « ami **ou** membre du même groupe, ou enseignant de son groupe » ;
  - `chercher` (adversaire au hasard) : refusé à un élève protégé ;
  - `rPrive` : refuser d'éteindre la fiche privée tant qu'on est dans une Classe (si tu le choisis au QCM 2) ;
  - `effacer` : supprimer les appartenances, les groupes dont il est l'enseignant, ses résultats d'épreuves ;
  - `rExporter` : ajouter ses groupes et ses résultats d'épreuves.
- **Attention au plafond de D1** : jamais plus de 5 requêtes réunies par un UNION.
- Pages : Confidentialité et « Pour les enseignants et les clubs » à réécrire dans les 10 langues ; entrée dans Nouveautés.

### 1.8 Effort et modèle conseillés

| Morceau | Modèle | Effort |
|---|---|---|
| Serveur, droits, protection des élèves, règles d'invitation | **Fable** | élevé |
| Écrans (Mes classes, tableau, épreuve, rejoindre), 10 langues | Opus | moyen |
| Pages Confidentialité et enseignants | Opus | moyen |

Environ trois sessions. *Ta décision (QCM 8) : les classes passent en premier dans la phase 4, avant les tournois.*

---

## 2. Tournois éclair du week-end (l'arène)

### 2.1 Ce que ça fait, en une phrase

Le samedi et le dimanche, à heure fixe, une **arène de 30 minutes** s'ouvre : chaque membre qui entre est apparié dès qu'il est libre, enchaîne les parties, marque des points ; à la fin, un podium et des badges.

### 2.2 Parcours côté joueur

1. Dans l'onglet Jouer, une carte annonce le prochain tournoi, **à l'heure de son pays** : « Tournoi du samedi, 17 h, dans 2 h 14 ».
2. 10 minutes avant, il peut s'inscrire (un bouton « J'entre »).
3. À l'heure, il est apparié avec un joueur libre, de niveau proche. La partie se joue comme une partie en direct ordinaire (même écran, même pendule, **sans aucune aide**).
4. Partie finie : retour à l'écran de l'arène, le classement s'est mis à jour, une nouvelle partie part toute seule après quelques secondes. Il peut **faire une pause** (il ne sera plus apparié) et revenir.
5. À 30 minutes, plus aucune partie ne commence ; celles en cours vont à leur terme et comptent.
6. Écran de fin : son rang, le podium, ses badges éventuels.

### 2.3 Les écrans

**A. La carte dans Jouer**

```
┌──────────────────────────────────────────────┐
│  Tournoi du samedi                           │
│  17:00 · 30 min · Rapide 5+3                 │
│  Commence dans 2 h 14                        │
│                       [ M'inscrire ]         │
└──────────────────────────────────────────────┘
```

**B. L'arène, entre deux parties**

```
┌──────────────────────────────────────────────┐
│  Tournoi du samedi            reste 18:42    │
├──────────────────────────────────────────────┤
│  Prochaine partie dans 5 s…                  │
│             [ Faire une pause ]              │
├──────────────────────────────────────────────┤
│   1. Lune88          6 pts   3 parties       │
│   2. Cavalier_noir   5 pts   3 parties       │
│ → 3. toi             4 pts   2 parties       │
│   4. Tigre_vert      4 pts   3 parties       │
│   ...                     (23 joueurs)       │
└──────────────────────────────────────────────┘
```

**C. Fin du tournoi, écran de récompense**

```
┌──────────────────────────────────────────────┐
│           Tournoi du samedi terminé          │
│                                              │
│        [ 2e ]        [ 1er ]       [ 3e ]    │
│     Cavalier_noir    Lune88     Tigre_vert   │
│                                              │
│   Tu finis 5e sur 23 : 3 victoires, 1 nulle, │
│   1 défaite. Elo Rapide 812 → 838.           │
│                                              │
│   Badge gagné : Premier tournoi              │
│                                              │
│      [ Revoir mes parties ]   [ Fermer ]     │
└──────────────────────────────────────────────┘
```

(Les marches du podium seront dessinées avec les médailles du site.)

### 2.4 Les règles du jeu

| Point | Recommandation |
|---|---|
| Durée | 30 minutes ; une partie commencée avant la fin va à son terme et compte |
| Horaires | Samedi et dimanche à 17 h, heure de Paris, affichés à l'heure du pays de chaque joueur — *ta décision* |
| Cadence | Rapide 5+3 (environ 3 parties en 30 minutes) — *ta décision* |
| Points | Victoire 2, nulle 1, défaite 0 ; à égalité, celui qui a joué le moins de parties passe devant, puis le meilleur Elo — *ta décision* |
| Appariement | Parmi les joueurs libres, le plus proche en points puis en Elo ; jamais deux fois de suite le même adversaire ; un joueur bloqué n'est jamais apparié avec celui qui l'a bloqué |
| Elo | La partie compte pour l'Elo Rapide, comme toute partie entre membres — *ta décision* |
| Aide | Aucune (règle des parties classées). Coups préparés permis, comme en direct |
| Pendule | Ne s'arrête jamais, même en pause : une pause n'est possible qu'entre deux parties |
| Abandon d'une partie sans jouer | Celui qui ne joue pas son premier coup à temps perd (règle du direct) ; deux fois de suite, il est mis en pause d'office |
| Peu de monde | L'arène s'ouvre même avec 2 joueurs ; seul, on attend. Personne ? Rien n'est écrit nulle part |
| Récompenses | **Seulement à la fin du tournoi** : badges « Premier tournoi », « Podium », « Vainqueur », « 10 tournois » |

### 2.5 Sécurité et protection des enfants

- Un tournoi public met face à des **inconnus**. Donc : **fermé aux fiches privées et aux élèves protégés**, avec une phrase claire sur la carte (« Les tournois sont ouverts à tous les membres. Ta fiche privée les ferme. ») — *ta décision*. Le serveur refuse l'entrée, pas seulement l'écran.
- Un membre qui allume sa fiche privée pendant un tournoi finit sa partie en cours, puis n'est plus apparié.
- Le classement de l'arène ne montre que des pseudos, comme les tableaux.
- Aucune discussion en partie (déjà le cas).
- Un **tournoi de classe** (ouvert aux seuls membres d'une classe, lancé par l'enseignant, maintenant ou à une heure choisie) vient **après** les tournois publics : même moteur, aucun inconnu, les élèves protégés y entrent — *ta décision*. C'est la colonne `groupe_id` de la table ci-dessous.

### 2.6 Données à garder (SQL écrit, **jamais exécuté**)

```sql
-- Un tournoi = une ligne, ecrite a sa fin (et a son ouverture pour l'annonce).
CREATE TABLE IF NOT EXISTS tournois (
  id TEXT PRIMARY KEY,              -- par exemple 2026-12-05-17
  debut INTEGER NOT NULL,
  cad INTEGER NOT NULL,             -- numero de cadence du Worker (jamais renumeroter)
  groupe_id INTEGER NOT NULL DEFAULT 0, -- 0 = public ; sinon tournoi de classe
  etat INTEGER NOT NULL DEFAULT 0,  -- 0 annonce, 1 en cours, 2 fini
  joueurs INTEGER NOT NULL DEFAULT 0
);

-- Le resultat de chaque joueur, ecrit une fois, a la fin.
CREATE TABLE IF NOT EXISTS tournois_joueurs (
  tournoi_id TEXT NOT NULL,
  compte_id INTEGER NOT NULL,
  rang INTEGER NOT NULL,
  points INTEGER NOT NULL,
  v INTEGER NOT NULL, n INTEGER NOT NULL, d INTEGER NOT NULL,
  PRIMARY KEY (tournoi_id, compte_id)
);
CREATE INDEX IF NOT EXISTS tournois_joueurs_compte ON tournois_joueurs (compte_id);
```

Effacement : les lignes de `tournois_joueurs` partent avec le compte ; un tournoi est gardé un an. Pendant le tournoi, rien n'est écrit dans la base : tout vit dans l'objet de l'arène.

### 2.7 Côté serveur (pour la session qui codera)

- **Un nouvel objet dans le Worker des parties** : `arene-<id>`, sur le modèle de la salle d'attente (`salle-attente`) qui existe. Il garde la liste des joueurs, leurs points, qui est libre ; il apparie ; il pose une **alarme** pour l'ouverture et pour la fin.
- Chaque partie est une `Partie` ordinaire, créée avec l'identifiant de l'arène ; à sa fin, elle prévient l'arène (en plus d'écrire l'Elo et les compteurs comme aujourd'hui).
- Le navigateur reste branché sur l'arène par un fil (WebSocket), comme pour une partie ; le classement est envoyé quand il change.
- **Calendrier** : deux arènes par semaine, calculées à partir de l'heure (pas de table de calendrier). L'heure est fixée en heure de Paris et affichée dans l'heure du joueur.
- **Badges** : quatre nouveaux, distribués par l'écran de fin à partir de `tournois_joueurs`.
- **Coût** : avec 50 joueurs, environ 75 parties et 6 000 coups par tournoi ; le Worker en traite aujourd'hui un en 0,14 ms. On reste loin des plafonds gratuits de Cloudflare (100 000 requêtes par jour pour les objets). À remesurer quand il y aura du monde.
- **Jamais essayé** : le déclencheur horaire du Worker sur le vrai Cloudflare plusieurs jours de suite ; une arène réelle demande de le vérifier avant d'annoncer.

### 2.8 Effort et modèle conseillés

| Morceau | Modèle | Effort |
|---|---|---|
| Objet de l'arène, appariement, fin, écriture des résultats, tests | **Fable** | élevé |
| Écrans (carte, arène, fin), badges, 10 langues, Nouveautés | Opus | moyen |

Environ deux à trois sessions. **À ouvrir seulement quand il y a du monde** : une arène à 2 joueurs déçoit. Voir partie 4.

---

## 3. Ligues : comment elles s'articulent avec le reste

Les ligues sont prêtes (serveur, écran, 4 badges cachés). Je n'ai rien à y changer ; voici comment elles tiennent avec les deux nouveautés.

| Question | Réponse |
|---|---|
| Quand s'ouvrent-elles ? | Au premier passage du lundi, si **50 membres publics** ont réussi au moins un exercice cette semaine ou la précédente. Une fois ouvertes, elles le restent. |
| Les élèves protégés y entrent-ils ? | **Non** : leur fiche privée les retire des ligues (déjà codé) et ils **ne comptent pas** dans les 50. Une grosse classe protégée n'ouvrira donc pas les ligues ; un club public, si. |
| Un élève qui quitte sa classe ? | Sa fiche privée reste allumée tant qu'il ne l'éteint pas lui-même : il reste hors des ligues. |
| Les épreuves de classe font-elles des points de ligue ? | Oui, comme les duels : les exercices réussis comptent dans la semaine (pas la note ni le palier). |
| Les tournois font-ils des points de ligue ? | **Non** (recommandé) : les ligues comptent les exercices, les tournois les parties. Deux échelles séparées restent lisibles. |
| Les ligues montrent-elles des inconnus à des enfants ? | Un groupe de ligue montre 20 pseudos et leurs exercices de la semaine. Les fiches privées n'y sont pas. C'est le même niveau d'exposition que les tableaux Meilleurs joueurs. |
| Avant l'ouverture ? | L'écran Ma ligue dit « encore N membres actifs ». Pour une classe, le classement de la semaine de la classe (tableau de l'enseignant, ligne « Ma classe » côté élève) donne déjà ce goût de compétition, sans inconnus. |

**Une seule chose à surveiller à la publication des classes** : `liguesSuivre` passe par `prive()` ; tant que la protection des élèves s'appuie sur `comptes.prive`, il n'y a rien à toucher. Si un jour la protection devient une colonne à part, il faudra l'ajouter à trois endroits (seuil, `liguesSuivre`, `rLigue`).

Effort : rien à coder. Une vérification par Opus, effort faible, au moment des classes.

---

## 4. Dans quel ordre

1. **Fondations** (étape 3 de la feuille de route) : découpage du programme, vitesse. Sans elles, le script principal n'a plus de place.
2. **Lancement** (étape 4) auprès de débutants, Reddit, mail aux clubs.
3. **Classes et clubs** : utiles même avec peu de monde (une classe de 25 suffit), et elles amènent des joueurs. Serveur en Fable (élevé), écrans en Opus (moyen).
4. **Tournois du week-end** : quand il y a assez de membres pour remplir une arène (repère : une vingtaine de membres qui jouent en direct dans la semaine). Arène en Fable (élevé), écrans en Opus (moyen).
5. **Tournoi de classe** : réutilise l'arène, ouvert aux seuls élèves d'une classe.
6. **Ligues** : s'ouvrent seules ; vérification par Opus (faible) au moment des classes.

*Ta décision (QCM 8) : cet ordre.*

---

## 5. Ce qu'on ne fait pas

- **Messagerie, discussion en partie, commentaires** : non (protection des enfants, pas de modération possible).
- **Annuaire public des clubs ou des classes** : non pour l'instant (un code donné en main propre est la protection).
- **Nom réel, e-mail, établissement** : jamais demandés.
- **Diffusion des tournois, études partagées, variantes contre un humain** : plus tard (déjà dans « Plus tard » de la feuille de route).

---

## 6. Tes choix (QCM)

Posés le 28/11/2026 par QCM avec maquettes. Toutes les réponses suivent la recommandation, sauf le QCM 3 où tu as ajouté les parties jouées.

| # | Question | Ta décision |
|---|---|---|
| 1 | Comment les élèves entrent dans une classe | Chacun crée son compte, puis tape le code (l'enseignant ne crée pas de comptes et n'a aucun pouvoir sur eux) |
| 2 | Protection des élèves d'une Classe | Fiche privée allumée et verrouillée tant qu'il est dans la classe ; camarades et enseignant comme amis ; ni adversaire au hasard ni tournoi public |
| 3 | Ce que voit l'enseignant | La semaine de chacun (exercices, niveau, série), Apprendre, thèmes ratés de la classe sans nom, **et les parties jouées** (nombre et résultats) |
| 4 | « Lancer un duel d'exercices » | Épreuve commune : 5 exercices pour toute la classe, classement à la fin |
| 5 | Cadence des tournois | Rapide 5+3 |
| 6 | Elo en tournoi | Compte pour l'Elo Rapide |
| 7 | Horaires | Samedi et dimanche, 17 h heure de Paris |
| 8 | Fiche privée et tournoi public | Fermé |
| 9 | Points | 2 / 1 / 0, départage au moins de parties puis à l'Elo |
| 10 | Tournoi de classe | Oui, après les tournois publics |
| 11 | Ordre | Classes, puis tournois, puis tournoi de classe |

**Encore à te soumettre au moment du code** (pas avant) : le SQL exact des parties 1.6 et 2.6, et une colonne ou table de plus si le relevé des parties de la semaine l'exige (1.7). Rien ne sera créé dans la base sans ton accord ; c'est la session principale qui l'exécutera.
