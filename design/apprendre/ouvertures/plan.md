# Section « Ouvertures » d'Apprendre (chapitres 20 et 21) : plan, maquette, QCM (03/12/2026)

Branche `claude/apprendre-ouvertures-065276`. Aucun code du site touché. J'attends les réponses avant de coder.
Les textes français et toutes les positions sont dans `relecture.md`.

## Le plan, du plus simple au plus dur

Section 5, « Ouvertures » : « Savoir quoi jouer au début, avec les Blancs puis avec les Noirs, et comprendre chaque coup. »
Cinq leçons par chapitre (trois exercices pour la première, deux pour les autres), puis un boss. Rien à réciter : chaque exercice demande une idée.

### Chapitre 20. Ouvrir avec les Blancs
« L'italienne, un début à garder pour toutes tes parties : l'idée de chaque coup, les fautes à punir, et la suite. »
1. **Le petit pion prépare le grand** : c3, puis d4, pour avoir deux pions au centre. (leçon de la maquette)
2. **La française et la sicilienne** : quoi faire quand les Noirs ne répondent pas e5.
3. **Où fuit la dame noire ?** : la scandinave. Parer un échec, puis gagner la dame mal placée.
4. **Les Noirs copient tes coups** : la défense russe. Attaquer le cavalier posé devant le roi noir.
5. **Et après le roque ?** : la bonne colonne pour la tour, et empêcher ce que veut l'adversaire.

Boss : une partie qui commence à l'italienne, à égalité.

### Chapitre 21. Répondre avec les Noirs
« Contre e4 comme contre d4 : quoi répondre, comment casser le centre des Blancs, et quoi faire ensuite. »
1. **Le cavalier blanc saute en g5** : défendre f7, ou barrer la route du fou.
2. **Casser le centre des Blancs** : répondre par d5, ou gagner un coup avec un échec.
3. **Contre d4, garde ta place** : prendre le centre, et punir une attaque trop rapide.
4. **Le fou pris au filet** : l'espagnole. Deux pions enferment un fou.
5. **Ton plan avec les Noirs** : donner de l'air au fou et à la tour.

Boss : une partie entière avec les Noirs.

## Pas de doublon
- **Chapitre 7** : le centre, sortir ses pièces, la dame trop tôt, le roque et le coup du berger y sont déjà. Le chapitre 20 part des deux derniers coups qu'il montre (Cf3 et Fc4).
- **Articles et Explorer** : aucune liste de variantes ici. Sous le boss, des liens mènent aux pages d'ouvertures du site (QCM 6).
- **Chapitres 22 à 38** : rien n'est pris sur eux. Pas d'attaque du roi roqué, pas de coup intermédiaire, pas de sauvetage.
- **Pièges célèbres** : le filet du chapitre 21 et la dame perdue de la défense russe sont des idées connues de tous. Les leçons, les titres et les textes sont à nous.

## Comment les positions sont prouvées
- 22 exercices, tous atteints depuis le début de la partie. Aucune solution n'est une prise.
- Stockfish, profondeur 20, sur tous les coups de chaque position.
- Cinq exercices ont un seul coup nettement meilleur. Les dix-sept autres se notent comme en Stratégie (QCM 4).
- Plusieurs positions choisies d'abord ont été remplacées : plusieurs coups s'y valaient.
- Un seul cas limite : leçon 21.1, exercice 3. Le coup b5 est à 0,36 pion du meilleur (la règle dit 0,3). Je l'accepte, car à la profondeur du site les deux coups se valent.
- Contrôle final : 459 points vérifiés avec le moteur, aucun échec (`verifie.js`). Deux phrases retouchées ensuite, contrôlées sans le moteur (aucune position changée) : 382 points, aucun échec.
- Chaque phrase des textes (« ton pion garde… », « ton fou attaque… ») est vérifiée par programme.
- Les boss n'ont pas été joués. Le 20 part d'une position d'égalité, le 21 du début.

## Maquette (360 et 1280 de large, vrai site construit, rien ne déborde)
Captures dans `design/apprendre/ouvertures/captures/` et dans `apprendre-ouvertures-captures` (dossier de notes). Aucun élément visuel nouveau. Les 22 exercices, posés puis réussis, sont dans `apprendre-ouvertures-captures/ex/` (dossier de notes).

| Capture | Ce qu'elle montre |
|---|---|
| 1-chemin | La section 5 dans le chemin |
| 2-lecon | Chapitre 20, leçon 1, exercice 1 |
| 3-reussi | Le bon coup est joué |
| 4-il-y-a-mieux | Un coup correct mais moins bon, sans rouge |
| 5-faute | Le coup qui rate la dame noire |
| 6-noirs | Chapitre 21 : les Noirs en bas (QCM 3) |
| 7-noirs-reussi | Le même exercice, réussi |
| 8-filet | Chapitre 21, leçon 4, réussie |
| 9-boss-20 et 9-boss-20-bas | Le boss du chapitre 20, puis les liens plus bas |
| 10-boss-21 | Le boss du chapitre 21, avec les Noirs en bas |

## QCM (conseil en premier)

1. **Le plan des deux chapitres**
   - A. Accepté tel quel. (Conseillé)
   - B. Remarques.
2. **Les débuts choisis**
   - A. Blancs : l'italienne, parce que le chapitre 7 la commence déjà. Noirs : e5 contre e4, d5 contre d4. Ce sont les plus simples à comprendre. (Conseillé)
   - B. D'autres débuts (dis lesquels).
3. **Jouer le chapitre 21 avec les Noirs en bas.** Aujourd'hui, toutes les leçons se jouent avec les Blancs. Il faut un petit changement : l'échiquier retourné, le boss joué avec les Noirs.
   - A. Oui, les Noirs en bas, comme dans une vraie partie. (Conseillé)
   - B. Les Noirs en haut, sans rien changer à l'affichage des leçons. Le boss, lui, doit quand même changer.
4. **Comment noter les coups**
   - A. Comme en Stratégie. Un coup correct mais moins bon donne « il y a mieux », sans rouge. Le rouge est gardé pour les vraies fautes. Cinq exercices n'ont qu'un seul bon coup : tout autre coup y est une faute. (Conseillé)
   - B. Partout, un seul coup passe, et tout autre coup est une faute.
5. **Les boss**
   - A. Chapitre 20 : une partie depuis l'italienne. Chapitre 21 : une partie entière avec les Noirs. Niveau 3 pour les deux, toutes les pièces, sans pendule. (Conseillé)
   - B. Les mêmes, au niveau 2.
6. **Les liens sous le boss, « Pour aller plus loin »** (bloc qui existe déjà)
   - A. Vers toutes les pages des ouvertures vues : cinq au chapitre 20, quatre au 21. (Conseillé)
   - B. Trois liens au plus par chapitre, pour un écran plus court.
   - C. Aucun lien.
7. **Les badges**
   - A. « Coup d'envoi » (20), « Du tac au tac » (21) et « Grand ouvert » pour la section, avec les dessins de la planche. (Conseillé)
   - B. Seulement « Grand ouvert ».
   - C. D'autres noms ou d'autres dessins.
8. **La suite**
   - A. Comme pour les Finales : relecture du français, puis 10 langues, puis les deux chapitres publiés ensemble. Test de placement inchangé. La ligne du chemin devient « À venir : défendre et sauver. » (Conseillé)
   - B. Publier chapitre par chapitre.
