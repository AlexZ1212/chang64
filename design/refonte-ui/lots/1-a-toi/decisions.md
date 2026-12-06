# Refonte UI, lot 1 « À toi » (6 décembre 2026)

Le message sous l'échiquier (« À toi de jouer. ») : une seule boîte, l'éléphant, les mêmes mots sur tous les écrans.

## Ce qu'Alexandre a choisi (QCM du 6/12)

| Question | Réponse |
|---|---|
| Phrases françaises (« À toi de jouer. » partout) | Oui, toutes |
| Phrase de la leçon | « À toi de jouer. Trouve la suite de l'idée. » |
| Hauteur de la boîte | A : 42 points partout, téléphone et ordinateur |
| Largeur de la boîte (310, 318 ou 334 points sur téléphone, selon le cadre) | Au lot des cadres |
| Allemand (« Du bist am Zug. ») et anglais (« Your move. ») alignés | Oui, les deux |
| Éléphant dans l'entraîneur d'ouvertures, la partie par lien, les tournois | Oui, partout |

Sa remarque sur la première planche : « Il faut être beaucoup plus rigoureux, c'est la raison même que l'on fait cette repasse, c'est pour gommer ce genre d'incohérence. » La boîte a donc été mesurée dans le navigateur sur tous ses écrans avant et après (`releve.js`).

## Ce qui a changé

- **Style** (`src/template.html`) : l'éléphant est posé sur toute boîte de message non vide (`.status:not(:empty):not(.direct-nulle)::before`) ; la boîte resserrée des exercices sur téléphone (37 points) est retirée. Il ne bouge que là où il bougeait déjà (exercices et finales).
- **Mots** : une formule par langue. Français 8 phrases, allemand 8, anglais 3 variantes et la clé de la leçon (`"Your move. Find the next move of the idea."`). Italien, turc, polonais, indonésien : la phrase de la partie par lien commence maintenant par la formule (planche 9).
- **Nouveauté** annoncée dans les 10 langues.
- **Test** : `src/tests/check_a_toi.js`.

## Mesures après le lot (vrai site, français et allemand, 360 et 1280 points)

Sur les huit écrans (ordinateur, membres, correspondance, finale, leçon, exercice, ouvertures, lien) : hauteur 42, marges 9 et 12, texte 13,5, interligne 20,9, filet 3, éléphant 30 sur 23 puis 10 points. La boîte des ouvertures est plus haute quand sa phrase tient sur plusieurs lignes, ce qui est normal. Aucun débordement sur 36 écrans. Le Chang Sprint en cours donne les mêmes mesures avant et après (320 et 360 points).

## Laissé de côté, exprès

- La bande « proposition de nulle » (`.direct-nulle`) : elle porte deux boutons, pas d'éléphant.
- Le Chang Sprint garde ses propres réglages de texte (validés le 2/12).
- Les messages à partager (« …, à toi : ») et la pastille « À toi » de la liste des parties : ce ne sont pas des messages sous l'échiquier.
- La largeur de la boîte : au lot des cadres.

## Refaire

```
cd src
node mesure_planche_ui.js --scenes-de=../design/refonte-ui/lots/1-a-toi/scenes.js --largeurs=360,1280 --langues=fr,de --sortie=../design/refonte-ui/captures/lot1-atoi-apres
node ../design/refonte-ui/lots/1-a-toi/releve.js ../design/refonte-ui/captures/lot1-atoi-apres
node ../design/refonte-ui/lots/1-a-toi/planche.js ../design/refonte-ui/captures/lot1-atoi-apres
```
