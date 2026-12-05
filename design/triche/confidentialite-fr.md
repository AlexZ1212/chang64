# Confidentialité : le paragraphe à relire (français)

Accord d’Alexandre le 3/12 (« vas-y ») : le texte ci-dessous est maintenant écrit dans les 10 langues (commit suivant), pas encore publié. Seul ajout : la dernière phrase du paragraphe commence par « Au-delà, seuls restent […] », pour ne pas contredire les 30 jours.

## Où c'est écrit

La phrase « Elle est effacée environ 30 minutes après la fin » n'existe qu'à un endroit par langue, dans le texte de Confidentialité, paragraphe « Si tu joues une partie en direct » :

- français : `src/langues/fr/app.js`, clé `@privacy`
- anglais : `src/legal_en.json`, clé `privacy`
- les 8 autres : `src/langues/<code>/app.js`, clé `@privacy` (de, es, id, it, pl, pt, ru, tr)

Nulle part ailleurs (ni nouveautés, ni pages de contenu, ni mentions légales).

## Aujourd'hui

> Si tu joues une partie en direct avec un autre membre, le serveur garde la partie le temps qu'elle dure : les deux pseudos, les coups et les pendules. **Elle est effacée environ 30 minutes après la fin**, et une invitation restée sans réponse est effacée au bout de 30 minutes. Une partie par correspondance dure plus longtemps : […]

## Proposé

Le début du paragraphe est remplacé par ceci ; la suite (« Une partie par correspondance dure plus longtemps […] ») ne change pas.

> Si tu joues une partie en direct avec un autre membre, le serveur garde la partie le temps qu'elle dure : les deux pseudos, les coups et les pendules. Une invitation restée sans réponse est effacée au bout de 30 minutes.
>
> Une fois finie, une partie classée en direct (Blitz, Rapide, Classique, tournois) est gardée 30 jours : les coups, le temps mis pour chaque coup, les deux joueurs, le résultat et le classement de chacun. Elle sert à une seule chose : vérifier que personne ne se fait aider par un programme. Aucune machine ne décide : seul le responsable du site peut décider quelque chose, après avoir regardé lui-même. Ces parties sont effacées au bout de 30 jours, ou tout de suite si l'un des deux joueurs supprime son compte ; tu les retrouves quand tu télécharges tes données.
>
> Rien de cela n'est gardé pour un élève d'une classe, ni pour une partie de moins de 10 coups chacun : ces parties-là sont effacées environ 30 minutes après la fin.

## Trois points à trancher en relisant

1. **« 10 coups chacun »** : c'est un choix de ma part, pas une de tes réponses au QCM. Une partie plus courte ne sert à rien pour la vérification, donc je ne la garde pas. Si tu préfères tout garder, c'est un chiffre à changer et la dernière phrase se raccourcit.
2. **« le classement de chacun »** : j'ai ajouté le classement après la partie, pour voir plus tard une montée trop rapide. Si tu n'en veux pas, deux colonnes de moins et quatre mots de moins.
3. **L'ordre de mise en ligne** : ce texte doit être en ligne avant que le Worker commence à garder les parties.
