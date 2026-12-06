# Retours d'Alexandre sur les étapes 1 à 4 (6 décembre 2026)

Le QCM n'a pas été répondu. À sa place, Alexandre a écrit ceci :

- **Le picto de Duels entre membres.** On ne le comprend pas. C'est vrai pour le picto proposé (l'épée Phosphor au trait), et il est aussi peu lisible à la taille du menu.
- **Les médailles.** Elles restent bizarres : sur la planche P6, même « après », les formes rentrent parfois les unes dans les autres. Le jour creux autour de l'attribut mord dans la pièce au lieu de les séparer proprement.
- **« À toi » dit de deux manières.** Dans l'exercice, c'est « À toi. Un seul coup suffit. », avec l'éléphant, sous le titre « Les Blancs jouent… ». Dans la partie, c'est « À toi de jouer. », sans éléphant. Ce sont deux formules et deux présentations pour la même chose.
- **Sa conclusion.** « Ne fais rien pour l'instant. » Il n'est pas entièrement satisfait. Il propose de refaire l'exercice COMPLET avec Fable 5.2 pour mieux tenir compte des détails.

## Ce qui peut resservir pour une nouvelle passe

- Le banc `src/mesure_planche_ui.js` : 79 écrans et états, 3 largeurs, français et allemand, options `--style`, `--scenes-de` et `--comparer`.
- La mesure des médailles `src/mesure_medailles_ui.js`.
- Les planches d'audit, avec leurs chiffres.

Les principes, les pistes et les maquettes de médailles sont à reprendre.

## Second message, sur les pistes

- **Piste C, Relief doux.** Pas acceptable : les rayons sont énormes et les boutons arrondis en pilule ne vont pas.
- **Le menu des pistes A (Ardoise calme) et B (Éditoriale).** Il ne va pas du tout. Il s'agit de la barre d'onglets Jouer | Apprendre | Résoudre… : en A, onglet actif sur fond relevé souligné de cuivre ; en B, onglets soulignés sans fond.
- **Le « À toi de jouer » de la piste B.** Il ne va pas du tout. C'était du Source Serif en italique, sans boîte.
- **Le style « IA ».** Il faut éviter ce style générique.
- **La suite.** Reprendre le projet de zéro.
