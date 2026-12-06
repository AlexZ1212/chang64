# Audit mesuré de chang64 (refonte UI, étape 2)

6 décembre 2026. Le livrable, ce sont les planches annotées : `planche-<famille>.png`. Ce texte en donne seulement l'index et les chiffres.

## Sources des chiffres

- **Le banc** `src/mesure_planche_ui.js` : 79 écrans et états, aux largeurs 360, 768 et 1 280 px, en français et en allemand. Captures dans `../captures/avant/`, non versionnées ; elles se refont en 13 minutes.
- **`synthese.json`**, écrit par `../outils/audit_planches.js`.
- **La feuille de style**, pour les chiffres globaux (voir `../analyse-6-12.md`) : 38 tailles de texte et 235 couleurs écrites en dur.

## Lire les planches

Elles sont à 360 px, français et allemand côte à côte.

| Repère | Ce qu'il marque |
|---|---|
| Lettre bleue (A, B, C…) sur un bouton | Un style de bouton. Même lettre = même hauteur, même arrondi, même texte, même fond et même bord. |
| Pointillés jaunes | Une boîte au 3e niveau d'imbrication. |
| Cadre rouge | Un débordement ou un texte coupé. |

Dans les écrans du menu, les chiffres comptent aussi la page sous le tiroir.

## Résultat général, à 360 px

- **Rien ne déborde**, ni en français ni en allemand, sur les 79 écrans. Les seuls textes coupés le sont exprès : la ligne qui défile et les onglets.
- **Ce qui ne va pas, c'est l'unité.** Un écran mélange 5 à 17 tailles de texte et jusqu'à 24 styles de boutons. Il y a des boîtes dans des boîtes, et le cuivre est partout.

## Par famille

### Accueil et navigation (19 écrans)

- **Rôle.** Entrer dans le site, choisir un onglet, régler.
- **Action principale.** « Jouer maintenant », ou l'Exercice du jour pour un débutant.
- **Secondaire.** Le menu, le pied de page, le calendrier.

**Incohérences mesurées**

- 21 tailles de texte et 51 styles de boutons sur la famille.
- Préférences : 24 styles de boutons et 18 couleurs de texte sur un seul écran. C'est le record du site.
- Le tiroir du menu met ses tuiles dans des boîtes, elles-mêmes dans le tiroir : 29 cadres dans Statistiques.
- Menu : 3 pictos pleins parmi les pictos au trait, et le même dessin pour Mes classes et Statistiques (voir `pictos-menu/`).

### Jouer (12 écrans)

- **Rôle.** Lancer une partie, la jouer, la relire.
- **Action principale.** Le coup sur l'échiquier, puis « Rejouer » en fin de partie.
- **Secondaire.** La feuille de partie, Abandonner, les réglages.

**Incohérences mesurées**

- 11 à 13 tailles de texte pendant la partie.
- 3 niveaux de boîte : le message est dans un panneau, lui-même dans la page.
- Le cuivre est à la fois sur l'onglet actif, le nom de l'ouverture, le filet du message, Abandonner et la case jouée.
- Fin de partie : 5 ombres à l'écran.

### Résoudre (14 écrans)

- **Rôle.** Faire des exercices, le Sprint et les duels.
- **Action principale.** Le coup ; ensuite, « Exercice suivant ».
- **Secondaire.** Indice, Recommencer, l'objectif du jour.

**Incohérences mesurées**

- 31 styles de boutons sur la famille, 15 sur un seul écran (exercice et sa médaille).
- 3 niveaux de boîte dans « exercice raté ».
- 19 cadres sur un écran.

### Apprendre (4 écrans)

- **Rôle.** Suivre le chemin des leçons.
- **Action principale.** La leçon suivante.
- **Secondaire.** Les médailles des sections.

**Incohérences mesurées.** Famille la plus sobre : 1 seul niveau de boîte. Il reste 11 tailles de texte sur le chemin.

### Analyser (7 écrans)

- **Rôle.** Relire une partie, explorer, éditer une position.
- **Action principale.** Charger ou coller une partie.
- **Secondaire.** Le moteur, l'explorateur.

**Incohérences mesurées.** L'éditeur a 15 styles de boutons et 8 pictos pleins.

### Compte et social (9 écrans)

- **Rôle.** Le compte, les amis, les classes, les tournois, les duels.
- **Action principale.** Elle change par écran : créer un compte, inviter, rejoindre.
- **Secondaire.** Les listes.

**Incohérences mesurées.** 14 à 15 tailles de texte et 16 à 19 styles de boutons par écran, tous ouverts dans le tiroir.

### Médailles (planche des 340 et grille du profil)

**Constat de la mesure** (`medailles/`, outil `src/mesure_medailles_ui.js`)

- 140 médailles sur 340 sont faites de plusieurs dessins.
- 47 de ces 140 sont signalées. Chacune est comptée sous le premier motif qui s'applique, dans cet ordre :

| Motif | Nombre |
|---|---|
| Les dessins se touchent | 14 |
| Petit dessin minuscule | 9 |
| Sort du cercle intérieur | 12 |
| Dessins collés | 6 |
| 3 à 5 dessins | 12 |

**Médailles signalées par Alexandre.** Zen, Couvert d'argent, D'une pierre deux coups, Gambit dame, Arbitre et « 1-0 ».

- La géométrie n'en prend que deux : Gambit dame et Arbitre, parce que leurs dessins se touchent.
- Pour les autres, le défaut vient du mélange de deux styles : une pièce d'échecs pleine avec un picto d'interface (haut-parleur, main, étincelles, fourchette de table).
- Il vient aussi de l'attribut posé n'importe où, à une taille qui change d'une médaille à l'autre.

La règle proposée est le principe P6 (`../principes/p6-medailles.png`).

### Pages éditoriales (13 écrans : ouvertures, motifs, finales, pièges, lexique, 404)

- **Rôle.** Être trouvé par Google et donner envie de jouer.
- **Action principale.** « Jouer cette ouverture ».
- **Secondaire.** Les variantes, les liens.

**Incohérences mesurées**

- 3 niveaux de boîte partout : échiquier, coups et codes ECO sont chacun dans leur boîte.
- Les polices sont en `font-display: optional`. Au premier passage, le texte s'affiche dans la police du système au lieu d'Archivo : c'est le cas sur les captures du banc.
- La page 404 est en anglais et en dix langues à la fois. Sa barre de liens est coupée à 360 px, comme la barre des pages d'ouverture, mais celle-ci défile.

## Ce qui toucherait au fonctionnement (liste à part, accord un par un)

1. **Page 404 par langue.** Une page 404 dans la langue de l'adresse, plutôt qu'une seule page en dix langues. Cela touche à la construction du site et au serveur.
2. **Préférences regroupées.** Ramener les 24 styles de boutons à 3 ou 4 demande de regrouper certains réglages sous un même contrôle. Les réglages restent les mêmes, mais ils changent de forme.
3. **Tuiles du tiroir.** Statistiques et Mon compte perdent leurs boîtes. Les tuiles qui se touchent (un lien vers un écran) gardent la leur, les autres deviennent des chiffres posés. Ce qu'on peut toucher change donc un peu.
4. **Polices des pages éditoriales.** Passer de `optional` à `swap` donne la bonne police dès la première visite. Le texte peut alors bouger un instant au chargement.
5. **Médailles redessinées.** « Premier point » (1-0), « Sur le podium » et la quarantaine de médailles composées changent de dessin. Les joueurs qui les ont déjà les verront changer. Les noms et les conditions ne bougent pas.
6. **Mes classes et Statistiques.** Changer un picto ne change pas le fonctionnement. C'est noté ici seulement parce que les enseignants connaissent déjà le dessin actuel.
