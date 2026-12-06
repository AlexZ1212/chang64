# Refonte UI/UX : analyse du cahier des charges et plan validé (6/12/2026)

Analyse de la session principale « design de chang64 », validée par Alexandre le 6/12 : « Je suis d'accord avec tes remarques et ton plan d'exécution. »
Elle remplace la ligne 36 de la feuille de route (passe de cohérence graphique). Le lancement reste en dernier.

## Mesures du 6/12, faites sur `src/template.html` (commit 20804f977)

- Style : un seul bloc de 255 236 caractères dans la page, avec 719 noms de classes.
- 38 tailles de texte distinctes. Les plus employées : 13 px ×67, 12,5 ×46, 13,5 ×41, 14 ×32, 12 ×21, 11,5 ×19, 22 ×13.
- Couleurs : 235 couleurs hexadécimales distinctes écrites en dur (299 emplois), pour 46 variables CSS.
- 97 valeurs de `padding` distinctes et 27 de `gap`.
- 22 media queries distinctes. Les seuils sont dispersés : 430, 480, 520, 599, 620, 760, 860 px…
- 34 dégradés, 46 ombres de 20 sortes, 21 `!important`.
- 21 rayons de bordure, dont un bon nombre passe déjà par `var(--r…)`.
- 3 familles de polices : Archivo, Source Serif 4 et JetBrains Mono. Le jeu est cohérent, mais il est écrit de 12 façons.
- Graisses : 600 ×110, 700 ×16, 500 ×12, 400 ×8.
- 10 thèmes d'échiquier (`data-theme`).
- Pages éditoriales par langue : ouvertures 142, lexique 54, apprendre 21, exercices 14, pièges 7, finales 6. Cela fait environ 2 400 pages pour les 10 langues. Elles ont leur propre style (`fig.css` et des `<style>` dans la page).
- Poids : la page allemande pèse 485 713 caractères, pour un plafond de 500 000 (`check_poids_script`).
- `design-system/tokens.css` (2,6 Ko) et `board-states.css` existent, mais le site ne s'en sert que partiellement.

## Validé

- Aucune fonction ajoutée, aucune retirée.
- L'inventaire se fait d'abord, sur le site réel.
- Systèmes à définir :
  - échelle typographique ;
  - couleurs sémantiques ;
  - marges ;
  - boutons ;
  - règles des cartes et des cadres imbriqués.
- L'échiquier reste le centre de l'écran de partie.
- Les pages éditoriales sont harmonisées.
- Captures avant/après à tailles fixes.
- On avance par petits lots.
- Les principes sont écrits avant de toucher au code.
- La sobriété passe avant la décoration.

## Corrigé par rapport au cahier

1. **Le cadre technique est générique.** Le cahier suppose un framework, des composants, des routes, Playwright, du lint et des types. Chang64 n'a rien de tout cela :
   - une page par langue, construite par `build_site.js` ;
   - du JavaScript simple ;
   - des tests maison (16 392 vérifications) ;
   - Chrome sans fenêtre (`src/tests/outils/chrome_sans_fenetre.js`), avec jsdom pour `uitest`.

   On garde ces outils.
2. **Les choix déjà faits par Alexandre sont des ACQUIS.** La refonte ne les défait pas sans sa demande (voir la liste plus bas).
3. **Les textes peuvent changer**, mais seulement pour la cohérence (même action, même nom ; niveaux de titres), dans les 10 langues, et après son accord par QCM.
4. **L'ordre de travail.** On ne bascule pas tout le style global d'un coup. On pose d'abord le système sans aucun changement visible : les captures doivent rester identiques. Ensuite, chaque lot traite une famille d'écrans et passe par une planche avant/après, un QCM, les tests et une publication.
5. **L'audit est livré en images**, avec une planche par écran, et pas en texte seul.
6. **L'inventaire du cahier est daté.** La liste complète des écrans est plus bas.

## Acquis (décisions d'Alexandre, à ne pas défaire)

- **Choix à plusieurs options :** une seule ligne qui défile de côté, avec ses < > et un petit masque en dégradé (`.defile`, `defileBrancher()`). Jamais de grille sur deux lignes, et aucune barre de défilement visible.
- **Pastille de nombre** ronde, pas ovale.
- **Infobulle** à côté d'un titre technique.
- **Boutons d'icône** : des pictos Phosphor dans des carrés à bords arrondis. Les pictos qui servent à agir sont en aplat.
- **Objets gagnés** (médailles, gel de série) : en relief, avec des dégradés. Ils ne sont pas aplatis, sauf au milieu d'une rangée de pictos plats. La coche en trait de l'anneau d'objectif est gardée.
- **Pièces** : avec contours partout. Rien de transparent sur une médaille.
- **Mise en page** :
  - dans un bloc, tout est centré sur la hauteur ;
  - les durées vont de la plus courte à la plus longue ;
  - les mêmes listes sont identiques d'un écran à l'autre ;
  - rien ne bouge sous le doigt sans raison.
- **Couleur qui joue :** une bande sous l'échiquier, « Les Blancs jouent » / « Les Noirs jouent ». Le roi dans un carré est mis de côté, à trancher dans ce chantier.
- **Identité** :
  - l'éléphant est `src/ds/signe.svg`, avec son œil ;
  - les polices du logo sont fixées ;
  - les vignettes ont un fond en damier.

  Pas de nouvelle identité, et pas de dessin de médaille en double.
- **Textes** :
  - jamais « · » comme séparateur, on utilise « | » ;
  - pas d'emoji en tête, pas d'accroches, pas de tics d'IA ;
  - les nombres en mots entiers (« 5 parties ») ;
  - jamais « : ; ! ? » seul en début de ligne.
- **Récompenses** en fin de partie ou d'exercice seulement.
- **Incohérences déjà relevées par lui** :
  - pictos pleins (Mon compte, Meilleurs joueurs, Duels entre membres) mélangés aux pictos en trait dans le menu ;
  - même picto pour « Mes classes » et « Statistiques » ;
  - messages qui ressemblent à des boutons.

## Oublis du cahier

- **Écrans absents** :
  - Apprendre (41 chapitres en 11 sections, leçons, boss, médailles) ;
  - Erreurs à revoir, Revoir ses erreurs (Analyser), coach de relecture ;
  - tournois du week-end, Mes tournois, tournoi de classe, classes et clubs ;
  - duels d'exercices, duels entre membres, correspondance, classements, fiche membre, amis ;
  - Nouveautés, objectif du jour, gels et calendrier, Chang Sprint ;
  - notifications, mode hors ligne, page 404, images de partage (og, vignette), Makruk.
  - S'y ajoutent les 4 écrans du chantier 12 : jouer sans voir l'échiquier, entraîneur d'ouvertures, finales jouables, rappel de l'Exercice du jour.
- **10 langues.** L'allemand et le russe sont les plus longs : chaque capture se fait aussi en allemand.
- **Petits écrans.** Rien ne doit déborder à 360 px. Points sensibles : l'iPhone SE (pendule) et Safari.
- **Plafond de 500 000 caractères par page.** Nettoyer le style doit faire gagner de la place, pas en coûter.
- **Les 10 thèmes d'échiquier**, et le contraste de chacun.
- **Le service hors ligne** (`sw.js`) : les versions doivent bien se mettre à jour.
- **Le référencement** : on garde les adresses, les titres et le h1 des quelque 2 400 pages.
- **Les tests stricts sur des détails exacts de la page** : on les ajuste sans les affaiblir.

## Risques

- **Conflits avec le chantier 12** : 4 branches en cours touchent `template.html`. On ne modifie pas le style du site tant qu'elles ne sont pas réunies.
- **Panne silencieuse sur un écran rare.** Parade : le banc de captures couvre tous les écrans et leurs états.
- **Glissement vers des changements de fonctionnement.** Par exemple, déplacer un bloc dans un autre onglet. Ces cas vont sur une liste à part, avec l'accord d'Alexandre un par un.
- **Effet « tout a changé »** : on vise une modernisation légère.

## Méthode et plan d'exécution validés

Les étapes 1 à 4 se font dès le 6/12, pendant le chantier 12, sans toucher au code du site :

1. **Banc de captures.** Un script dans `src/` (par exemple `mesure_planche_ui.js`) ouvre le site construit dans Chrome sans fenêtre. Il passe chaque écran et chacun de ses états (vide, chargement, erreur, partie finie, fenêtre ouverte…) à 360, 768 et 1 280 px, en français et en allemand. Il produit une planche et permet de comparer avant et après. Les états qui dépendent du serveur sont simulés en local : aucun compte, aucune classe et aucun tournoi réels.
2. **Audit mesuré**, écran par écran, avec une planche des incohérences classées.
3. **Cinq à sept principes écrits**, illustrés sur chang64. Pistes :
   - une carte, c'est ce qu'on touche ;
   - une bordure fine plutôt qu'une ombre ;
   - deux niveaux de cadre au plus ;
   - environ 7 tailles de texte ;
   - une couleur d'accent par écran.
4. **Deux ou trois pistes de direction artistique**, sur trois écrans témoins : Jouer, une partie en cours, une page d'ouverture. Elles sont montrées à 360 px, et Alexandre choisit par QCM.

Après la réunion du chantier 12 :

5. **Système branché sans changement visible** : les captures avant et après doivent être identiques.
6. **Les lots, dans cet ordre** :
   1. système, boutons et cadres, puis les tailles de texte ;
   2. navigation (barre d'onglets, menu, en-têtes) ;
   3. pages éditoriales (un seul gabarit) ;
   4. accueil et Jouer ;
   5. écran de partie (ordinateur, membres, tournois, correspondance) ;
   6. Résoudre (exercices, Sprint, finales, Erreurs à revoir) ;
   7. Apprendre ;
   8. Analyser et l'éditeur ;
   9. compte, statistiques, médailles, social ;
   10. fenêtres, notifications, réglages ;
   11. vérification finale (10 langues, accessibilité, vrai téléphone).

Modèle : Opus 5.5, effort élevé (choix d'Alexandre du 6/12).
