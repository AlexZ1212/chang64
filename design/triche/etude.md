# Repérer un joueur aidé par un moteur

Étude du 2 décembre 2026 (feuille de route, ligne 9). Aucun code du site, rien en ligne.
Mesure : `banc/chiffres.md` | Maquette : `maquette.html` | Questions : `qcm.md`

## En une phrase

On peut voir à coup sûr celui qui recopie le moteur à tous les coups, en 5 à 10 parties, sans presque jamais accuser un honnête. On voit mal celui qui triche un coup sur deux, et pas du tout celui qui triche un coup sur cinq. Le calcul ne peut pas se faire sur le serveur gratuit : il se fait sur ton PC, une fois par semaine, et c'est toi qui décides.

## 1. Les signes

| Signe | Mesurable chez nous ? | Injuste pour un débutant ? | Mon avis |
|---|---|---|---|
| Coups identiques au premier choix du moteur | Oui, après la partie | Peu, si on compte sur 10 parties et jamais sur une | **Le meilleur signe** |
| Perte par coup (la précision) | Oui, après la partie | Peu sur 10 parties ; oui sur une seule (une partie courte et simple se joue « parfaitement ») | Bon, avec le premier |
| Précision comparée à l'Elo | Oui | **Oui** : un adulte qui a joué en club arrive à 1000 et joue bien mieux. Et le tricheur voit son Elo monter, donc l'écart s'efface tout seul | Seulement comme contexte (« +480 en 6 jours ») |
| Régularité des temps (6 secondes pour tout, évident ou difficile) | Pas aujourd'hui : le serveur ne garde pas le temps de chaque coup. Il le connaît déjà, il suffirait de l'écrire | Un peu : un enfant joue tout très vite | Contexte, jamais seul |
| Onglet quitté | Oui, la page le dit déjà au serveur (pour les notifications) | **Oui** : un message, un appel, la leçon d'Apprendre. Et un tricheur utilise son téléphone à côté | **À ne pas garder** |

Règles qui protègent le débutant : jamais moins de 10 parties, jamais une partie de moins de 10 coups comptés, on ne compte ni l'ouverture (8 premiers demi-coups) ni les positions déjà gagnées, et le seuil est fixe (« plus juste que le meilleur joueur honnête »), pas relatif à son Elo.

## 2. Qui calcule, et où

| Où | Possible ? | Pourquoi |
|---|---|---|
| Le serveur gratuit de Cloudflare | **Non** | 10 millisecondes de calcul par requête ; relire une partie avec Stockfish en demande environ 5 000. Et Stockfish pèse 7 Mo, alors qu’un Worker gratuit est limité à 3 Mo (compressé) |
| Le serveur payant (5 $ par mois) | Mal | 30 secondes par requête : ça passe, mais on paie pour un calcul qui peut se faire ailleurs |
| Le navigateur de l'adversaire | Non | Il peut mentir (fausse accusation), et ça vide sa batterie |
| **Ton PC, une fois par semaine** | **Oui** | Stockfish y est déjà (le filtre des exercices). 5 secondes par partie : 400 parties en une demi-heure, sur un seul fil |

Ce qu'il faut côté serveur : à la fin d'une partie classée entre membres, le Worker écrit une ligne dans la base (les coups, le temps de chaque coup, les deux joueurs, le résultat). Aujourd'hui la partie est effacée 30 minutes après la fin : sans cette ligne, rien n'est possible.

Coût exact sur Cloudflare gratuit, pour 1 000 parties par jour (le plafond actuel des parties en direct) :

| Limite gratuite | Ce que ça ajoute | Part de la limite |
|---|---|---|
| 100 000 lignes écrites par jour | 2 000 (la ligne et son index) | 2 % |
| 500 Mo de base | 0,8 Ko par partie, soit 24 Mo pour 30 jours | 5 % |
| 5 millions de lignes lues par jour | 7 000 par contrôle hebdomadaire | 0,1 % |
| 100 000 requêtes par jour | 0 : le Worker écrit déjà l'Elo au même moment | 0 % |
| 10 ms de calcul | rien de mesurable | |

Avec le trafic d'aujourd'hui, c'est zéro partout.

## 3. Les données

- **Garder** : pour chaque partie classée en direct, les coups, le temps de chaque coup, les deux joueurs, la cadence, le résultat. Rien d'autre (ni adresse réseau, ni appareil, ni onglet quitté).
- **Durée** : 30 jours, puis effacé. Effacé aussi avec le compte de l'un des deux joueurs.
- **Sur ton PC** : le rapport ne garde que des chiffres par joueur ; les joueurs « à suivre » y restent 90 jours.
- **Confidentialité** (à écrire dans les 10 langues, à te faire relire) : « Les parties classées entre membres sont gardées 30 jours (coups et temps de chaque coup) pour vérifier que personne ne se fait aider par un programme. Un contrôle les relit ; aucune décision n'est prise par une machine, seul le responsable du site décide. » Le texte actuel dit « effacée environ 30 minutes après la fin » : il devra changer **avant** la mise en ligne.
- **Élèves** : un élève d'une Classe ne joue ni adversaire au hasard ni tournoi public, seulement ses camarades. Je conseille de **ne rien garder** de leurs parties et de ne jamais les contrôler : l'enseignant est là, et c'est une donnée de moins sur des enfants.
- **Correspondance** : exclue. On a des jours pour réfléchir, on ne peut pas distinguer un livre d'un moteur.

## 4. La mesure sur banc

480 parties jouées et relues (23 minutes sur 4 fils). Honnêtes : l'ordinateur du site à 400, 700, 1000, 1300, 1600 et 1900. Aidés : l'ordinateur du site (700 ou 1300) qui joue le coup de Stockfish à 100 %, 50 % ou 20 % des coups. Le contrôle utilise un réglage de Stockfish différent de celui du tricheur.

| Joueur | Perte par coup | Coups du moteur |
|---|---|---|
| Honnêtes, de 400 à 1300 | 62 à 75 | 27 à 31 % |
| Honnêtes les plus forts (1600, 1900) | 43 à 51 | 35 à 37 % |
| Aidé à 20 % | 49 à 57 | 35 à 39 % |
| Aidé à 50 % | 37 à 42 | 45 à 48 % |
| Aidé à 100 % | 16 à 18 | 58 à 59 % |

Part des joueurs **vus**, avec un seuil qui accuse à tort environ 1 % des honnêtes les plus forts :

| Joueur | 1 partie | 3 parties | 5 parties | 10 parties | 20 parties |
|---|---|---|---|---|---|
| Honnête, tous niveaux (fausse accusation) | 0 à 1 % | 0 à 0,2 % | 0 à 0,1 % | 0 % | 0 à 0,1 % |
| Aidé à 100 % | 45 à 68 % | 84 à 90 % | 95 à 100 % | 100 % | 100 % |
| Aidé à 50 %, les deux signes ensemble | 2 à 3 % | 2 à 5 % | 2 à 12 % | 3 à 26 % | 4 à 48 % |
| Aidé à 50 %, coups du moteur seuls | 9 à 13 % | 27 à 50 % | 44 à 78 % | 77 à 98 % | 98 à 100 % |
| Aidé à 20 % | 0 à 5 % | 0 à 4 % | 0 à 5 % | 0 à 11 % | 0 à 23 % |

Ce que ça dit :

1. **Une partie ne suffit jamais.** À 10 parties, la triche complète est vue à 100 % et aucun honnête n'est accusé.
2. **La triche un coup sur deux** se voit par les coups du moteur seuls, à 10 ou 20 parties. Mais ce signe seul accuse à tort 4 à 5 % des honnêtes à 1600 : c'est un « à suivre », pas un « signe fort ».
3. **La triche un coup sur cinq ne se voit pas.** Elle ressemble à un joueur de 200 ou 300 points de plus, et c'est l'Elo qui s'en charge : il monte et rencontre plus fort.

Limites, à dire franchement : nos ordinateurs ne sont pas des humains (leur précision suit mal leur Elo : le 400 et le 700 perdent autant par coup). Il n'y a aucun vrai joueur fort dans le banc : un joueur de club à 2000 serait près du seuil. Et les temps de jeu ne se simulent pas. **Les seuils devront être réglés sur de vraies parties du site**, pendant un mois d'observation, avant de servir.

## 5. Ce que tu verrais, ce que tu pourrais faire

Un rapport sur ton PC (`maquette.html`), jamais sur le site : pas de page d'administration à protéger. Trois groupes : « à regarder » (les deux signes au-dessus du seuil, 10 parties au moins), « à suivre », et le reste, qui n'apparaît pas.

Pour un joueur « à regarder », par ordre de sévérité : ne rien faire | le suivre 10 parties de plus | le sortir des classements et des tournois, sans rien lui retirer d'autre | fermer le compte. Aucune de ces actions ne se voit des autres joueurs, aucun mot « triche » n'apparaît nulle part. Au début, tu me le dis et je le fais avec ton accord, comme pour le SQL : pas de bouton à coder.

## 6. Ce qui ne vaut pas la peine

- Stockfish sur le serveur, ou dans le navigateur de l'adversaire.
- Une sanction automatique, même « légère ».
- Chercher la triche à 20 % : invisible, et peu grave.
- L'onglet quitté, l'empreinte de l'appareil, l'adresse réseau.
- Contrôler pendant la partie.
- La correspondance, les parties amicales non classées, les parties contre l'ordinateur (on ne vole que soi-même), les élèves.
- Un bouton « Signaler ce joueur » maintenant : il invite aux fausses accusations après une défaite. À revoir quand il y aura du monde.
- **Tout construire maintenant** : avec quelques parties par jour, le contrôle n'aurait rien à relire. Seule la première brique compte (garder les parties 30 jours), parce qu'elle ne se rattrape pas après coup.

## Ce que je conseille

Trois étapes, chacune avec ton accord :

1. **Garder** les parties classées 30 jours (Worker, une table, le texte de Confidentialité). Petit travail de serveur, en Fable.
2. **Observer** un mois : le script du PC relit tout, ne signale personne, et règle les seuils sur les vrais joueurs.
3. **Le rapport** hebdomadaire, quand il y a assez de parties pour qu'il serve.
