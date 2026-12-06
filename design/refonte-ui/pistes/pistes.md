# Pistes de direction artistique (refonte UI, étape 4)

6 décembre 2026. Trois pistes, essayées sur trois écrans témoins : Jouer, une partie en cours et la page de la Partie italienne. Chacune est montrée à 360 px et à 1 280 px.

Chaque piste est une feuille de style posée dans le Chrome du banc. **Le site n'est pas touché.**

Les trois pistes gardent la même identité :

- la palette « Cuivre doux » ;
- l'éléphant avec son œil ;
- les polices Archivo, Source Serif 4 et JetBrains Mono ;
- l'échiquier ;
- les acquis : la ligne qui défile, la pastille ronde, les pictos en carrés arrondis, les médailles en relief.

Les palettes du 19/11 (`animations-lot-2/design/`) sont des variantes de l'accent cuivre ou sauge. Elles se combinent avec n'importe quelle piste, sans en être une.

## Planches

| Planche | Contenu |
|---|---|
| `pistes-360-t1-jouer.png` | Jouer, 360 px |
| `pistes-360-t2-partie.png` | Partie en cours, 360 px |
| `pistes-360-t3-ouverture.png` | Page d'ouverture, 360 px |
| `pistes-1280.png` | Les trois écrans à 1 280 px, une ligne par piste |

Pour les refaire :

```
cd src
node mesure_planche_ui.js --familles=temoins --largeurs=360,1280 --langues=fr --style=../design/refonte-ui/pistes/<piste>.css --sortie=../design/refonte-ui/captures/pistes/<piste>
node mesure_planche_ui.js --familles=temoins --largeurs=360,1280 --langues=fr --sortie=../design/refonte-ui/captures/pistes/actuel
cd .. && node design/refonte-ui/outils/planche_pistes.js
```

## A. Ardoise calme (`a-ardoise-calme.css`)

Le site d'aujourd'hui, avec moins de bruit.

- Les cadres sont retirés.
- L'onglet actif est un fond relevé souligné de cuivre.
- Les messages n'ont plus de boîte.
- Le cuivre est réservé à l'action principale : « Commencer une partie » le garde, les autres liens passent en clair.
- Il y a un peu plus d'air entre les panneaux.

**Changement perçu.** Faible, c'est la plus proche du site actuel. Elle applique directement les principes P1 à P4.

## B. Éditoriale (`b-editoriale.css`)

Le site se lit comme un beau livre d'échecs.

- Des filets fins remplacent les cadres.
- Les onglets sont soulignés.
- Les titres sont en Source Serif plus grand, et les descriptions en Source Serif aussi.
- Les cartes de Jouer deviennent une liste.
- Sur la page d'ouverture, l'échiquier est posé à même la page.

**Changement perçu.** Moyen. Très bien sur les pages éditoriales, plus austère sur les écrans de jeu.

## C. Relief doux (`c-relief-doux.css`)

Plus « appli ».

- Les surfaces sont pleines, sans bordure, et flottent un peu.
- Les angles sont très arrondis (24 px).
- Les boutons et les liens d'action sont en pilule.
- Les pictos de Jouer sont posés sur une pastille cuivre.
- La barre d'onglets est posée comme un objet.

**Changement perçu.** Moyen. Le cuivre gagne de la place, ce qui va à l'encontre de P4.

## Recommandation

**A. Ardoise calme.** C'est la « modernisation légère » demandée : elle garde tout ce qui marche et retire ce que l'audit mesure comme du bruit.

On peut lui emprunter deux choses à B :

- les filets à la place des cadres sur les pages éditoriales ;
- les grands titres en Source Serif.
