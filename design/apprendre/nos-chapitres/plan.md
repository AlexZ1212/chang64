# Section « Autour de l'échiquier » d'Apprendre (chapitres 39 à 41) : plan, maquette, QCM (05/12/2026)

Branche `claude/apprendre-nos-chapitres-a1cf0d`. Aucun code du site touché. J'attends tes réponses avant de coder.
Les textes français et toutes les positions sont dans `relecture.md`.

## Le plan

Section 11, « Autour de l'échiquier » : « La pendule et les tournois, les échecs thaïs, et les grandes parties de l'histoire. »

### Chapitre 39. La pendule et ton premier tournoi
« Jouer avec une pendule, ne pas perdre de temps sur les coups faciles, et savoir comment se passe un tournoi du week-end. »
1. **Le premier coup** : en tournoi, 30 secondes pour le premier coup, sinon la partie est perdue (vrai sur le serveur). Avoir son premier coup prêt.
2. **Reprendre sans attendre** : une seule pièce peut reprendre, on reprend tout de suite.
3. **Un roi seul ne gagne pas** : si ta pendule tombe mais que l'adversaire n'a plus que son roi, c'est nulle. Prendre son dernier pion.

Boss : une partie de Blitz 5+3 contre l'ordinateur au niveau 2 (QCM 3). Le texte de victoire présente le tournoi du samedi et du dimanche à 17 h.

Trois leçons seulement : les autres idées « pendule » (mater vite, ne pas faire pat, regarder les échecs d'abord) existent déjà aux chapitres 4, 8 et 23 (QCM 2).

### Chapitre 40. Le makruk, les échecs thaïs
« Le jeu d'échecs de la Thaïlande, cousin du nôtre : d'où vient l'éléphant de chang64, ses pièces, et son compte à rebours. »
1. **Le met, une case en diagonale** (et d'où vient le nom chang64).
2. **Le khon, à la place du fou** : un pas en diagonale ou droit devant, jamais tout droit en arrière.
3. **Le bia, et le bia ngai** : pas de double pas, il se retourne sur la sixième rangée.
4. **Mater au makruk** : avec le ma, avec le khon.
5. **Le compte à rebours** : le comptage, mater dans le nombre de coups permis.

Boss : une vraie partie de makruk contre l'ordinateur du makruk, niveau Facile.
Les leçons se jouent sur le plateau du makruk (maquette 7 à 9), pas sur l'échiquier d'Apprendre : les règles et le dessin des pièces sont déjà dans `makruk.js`.

### Chapitre 41. Les grandes parties de l'histoire
« Cinq parties célèbres, de 1851 à 1912. À toi de trouver les coups qui les ont rendues célèbres. »
Une leçon par partie, de la plus simple à la plus dure (la date est dans le titre) :
1. **Réti contre Tartakower, 1910** : le mat en deux avec l'échec double, puis le don de la dame.
2. **La partie de l'Opéra, 1858** : Morphy donne son cavalier, prend la pièce clouée, puis donne sa dame et fait mat.
3. **L'Immortelle, 1851** : Anderssen sans ses tours, le cavalier en g7, puis la dame et le mat.
4. **La partie toujours verte, 1852** : la tour en e7, puis le don de la dame et les deux fous.
5. **La chasse au roi, 1912** : Edward Lasker donne sa dame, choisit le bon cavalier, et mate avec son roi.

Boss : la partie de l'Opéra au moment de 9…b5, toi à la place de Morphy, contre l'ordinateur au niveau 3 (QCM 8).

## La place dans le chemin (QCM 1)
Je conseille de les mettre à la fin (39 à 41, rien ne change pour 1 à 38), mais **ouverts dès que la section « Les bases » est finie**, chacun sans attendre les deux autres :
- un débutant joue son premier tournoi bien avant le chapitre 38 ; attendre la fin du chemin n'a pas de sens pour la pendule ;
- le makruk et les grandes parties sont de la culture, pas une marche de difficulté ;
- les insérer plus tôt (par exemple après le chapitre 9) changerait les numéros des chapitres publiés et fermerait la suite à ceux qui sont déjà plus loin (la règle d'ouverture suit l'ordre du plan).
Il faut un petit changement de code : une exception à la règle d'ouverture (`cheminOuvert`), comme les trois qui existent déjà. Le bouton « Continuer : chapitre N » continue de suivre le chemin principal.

## Pas de doublon
- **Chapitres 4 (leçon 5), 8, 17 et 23** : regarder les échecs d'abord, mater vite, éviter le pat, sauver par le dernier pion. Pas repris au chapitre 39 : sa leçon 3 ne sauve pas une partie perdue, elle met à l'abri d'une chute de pendule une partie qu'on gagne.
- **Chapitres 7, 20 et 21** : les ouvertures. Le chapitre 39 accepte seulement quatre premiers coups simples, pour la règle des 30 secondes.
- **Chapitres 9, 13 et 36 à 38** : le mat en deux et les combinaisons. Au chapitre 41, les positions sont celles des vraies parties, pas des motifs à apprendre ; aucun exercice inventé.
- **Badges** : Immortelle (fleur), Lasker (couronne), Steinitz, Tic-tac, Chrono, les six badges du makruk et ceux des tournois existent déjà. Les quatre nouveaux dessins ne les reprennent pas.
- **Chapitres 25 à 38** : rien n'est pris sur eux.

## Comment les positions sont prouvées
- 28 exercices : 6 au chapitre 39, 10 au chapitre 40, 12 au chapitre 41 (dont 3 mats en deux).
- Chapitre 41 : les cinq parties sont rejouées coup par coup par le moteur de règles du site (`rejouer.js`) : tous les coups sont légaux et chacune finit par un mat. Chaque solution est le coup joué dans la partie (contrôlé). Stockfish (profondeur 18) note chaque coup blanc : on n'a gardé que les moments où le coup historique est le meilleur, nettement. Exemples écartés : 18.Fd6 de l'Immortelle et 16.Fe2+ de Lasker ne sont pas les meilleurs coups (Lasker avait un mat plus court).
- Chapitres 39 et 41 : Stockfish, profondeur 18, sur tous les coups de chaque position (`verifie.js`) : 128 points, aucun échec (`verifie-sortie.txt`).
- Chapitre 40 : Stockfish ne joue pas le makruk. Les positions passent par les règles de `makruk.js` : coups légaux, liste exacte des mats, et une recherche sur tous les coups (gain de matériel). Ce contrôle a fait changer une position (40.2.2, une fourchette que les Noirs pouvaient parer).
- Chaque phrase sur un coup est vérifiée (exemple : « le cavalier f6 fait échec aussi, mais le roi trouve h5 » : relevé des réponses noires).
- Faits historiques : sources et choix de mots en bas de `relecture.md` (Vienne 1910 publiée sans le mat final, salle de l'Opéra incertaine, Berlin « sans doute »).

## Ce que j'ai trouvé en passant (rien touché)
- **Chute de pendule, deux règles différentes.** Contre l'ordinateur (`ui.js`), ta pendule qui tombe donne nulle si l'adversaire n'a qu'un roi, ou un roi et un fou, ou un roi et un cavalier. En partie en direct et en tournoi (`worker-parties/index.js`, `seulRoi`), seulement s'il n'a qu'un roi. La leçon 39.3 n'enseigne que le cas commun (le roi seul). À trancher plus tard (la règle officielle donne nulle aussi avec un fou ou un cavalier seul) : je n'ai rien touché au serveur, surtout pas aujourd'hui.

## Maquette (360 et 1280 de large, vrai site, rien ne déborde)
Captures dans `captures/` (et `apprendre-nos-chapitres-captures` dans le dossier de notes). Aucun élément visuel nouveau. Les chapitres 25 à 38 sont remplacés par des cartes vides ; dans la maquette, la section porte le numéro 7 au lieu de 11 pour cette raison.

| Capture | Ce qu'elle montre |
|---|---|
| 1-chemin | La section dans le chemin |
| 2-premier-coup, 3-premier-coup-reussi | Chapitre 39, leçon 1 |
| 4-roi-seul, 5-roi-seul-reussi | Chapitre 39, leçon 3 |
| 6-boss-39 | Le boss à la pendule |
| 7-makruk-lecon, 8-makruk-reussi | Chapitre 40, leçon 2, sur le plateau du makruk (pièces posées à la main pour la maquette) |
| 9-makruk-boss | Le boss du makruk |
| 10-opera, 11-opera-mat | Chapitre 41, leçon 2 : le mat en deux de Morphy |
| 12-lasker-faux | Le mauvais cavalier, avec son explication |
| 13-lasker-mat | Le mat par le roi blanc |
| 14-boss-41 | Le boss à la place de Morphy |

Les médailles : `design/badges/apprendre/planche-nos-chapitres-360.png`.

## QCM (conseil en premier)

1. **La place dans le chemin**
   - A. À la fin (39 à 41), mais ouverts dès que « Les bases » sont finies, chacun sans attendre les autres. Petit code. (Conseillé)
   - B. À la fin, comme les autres : ouverts après le chapitre 38. Aucun code.
   - C. Ailleurs (dis où).
2. **Le chapitre 39 a trois leçons**
   - A. Trois leçons, comme la maquette : les autres idées sont déjà dans les chapitres 4, 8 et 23. (Conseillé)
   - B. Cinq leçons : dis lesquelles ajouter.
3. **Le boss du chapitre 39**
   - A. Une partie Blitz 5+3 au niveau 2, depuis le début, comme au tournoi. Petit code : un boss avec pendule. (Conseillé)
   - B. Sans pendule, comme tous les autres boss.
4. **Quand publier le chapitre 39.** Son texte parle des tournois du samedi et du dimanche à 17 h, aujourd'hui ouverts à quelques pseudos seulement.
   - A. Le publier quand les tournois seront ouverts à tous. (Conseillé)
   - B. Le publier avant, sans la phrase sur les tournois.
5. **Où jouer les leçons du makruk**
   - A. Sur le plateau du makruk, qui reçoit un mode leçon (consigne, bon coup, explication). `makruk.js` reste chargé à la demande. (Conseillé)
   - B. Une simple page d'explication, puis la partie du boss.
   - C. Pas de chapitre makruk : il reste un secret.
6. **L'easter egg du makruk**
   - A. Le chapitre ne dit pas où est la porte ช้าง de l'accueil : elle reste une surprise. Gagner le boss compte pour les badges du makruk, comme une vraie partie. (Conseillé)
   - B. Le chapitre dévoile la porte.
   - C. Le boss ne compte pas pour les badges du makruk.
7. **Les cinq parties de l'histoire et leur ordre**
   - A. Réti-Tartakower, l'Opéra, l'Immortelle, la toujours verte, Lasker-Thomas : de la plus simple à la plus dure. (Conseillé)
   - B. Les mêmes, dans l'ordre des dates.
   - C. D'autres parties (dis lesquelles).
8. **Le boss du chapitre 41**
   - A. La position de l'Opéra après 9…b5, au niveau 3 : une nouvelle sorte de boss, à ajouter au contrôle. (Conseillé)
   - B. La position de départ, au niveau 3.
9. **Comment noter les coups**
   - A. Pour le premier coup (39.1), la dame qui prend en b2 (39.3.1) et la tour de Morphy (41.2.2), d'autres coups gagnent aussi : « Ce coup se joue, mais il y a mieux », sans rouge, comme en Stratégie. Ailleurs, un seul coup est accepté. (Conseillé)
   - B. Un seul coup partout.
10. **Les badges**
   - A. « Ticket d'entrée » (39), « Khon » (40), « Remonter le temps » (41) et « Grand voyageur » pour la section, avec les dessins de la planche. (Conseillé)
   - B. Seulement « Grand voyageur ».
   - C. D'autres noms ou d'autres dessins.
11. **La suite**
   - A. Relecture de ton côté, puis code et 10 langues ; les trois chapitres publiés ensemble, sauf le 39 qui attend l'ouverture des tournois (QCM 4). (Conseillé)
   - B. Publier chapitre par chapitre.
