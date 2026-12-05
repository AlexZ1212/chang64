-- chang64 - parties gardees 30 jours (2026-12-03, feuille de route ligne 9)
--
-- A MONTRER A ALEXANDRE AVANT D'EXECUTER. Rien n'a ete execute.
-- A executer dans la console D1 de la base chang64-difficulte AVANT de
-- deployer le Worker des parties (sans la table, le Worker ne garde rien et
-- les parties se jouent comme avant : aucun risque dans l'autre ordre non plus).
--
-- Ce que c'est : une ligne par partie CLASSEE EN DIRECT entre deux membres
-- (Blitz, Rapide, Classique, tournois), ecrite une seule fois, a la fin, par le
-- Worker des parties (worker-parties/index.js, garder). Elle sert plus tard a
-- verifier, sur le PC d'Alexandre, que personne ne se fait aider par un
-- programme (design/triche/etude.md). Aucune decision automatique.
--
-- Jamais gardees : la correspondance, une partie annulee ou refusee, une
-- partie de moins de 20 demi-coups (10 coups chacun : le controle ne peut rien
-- en tirer), une partie dont l'un des deux joueurs est eleve d'une Classe, une
-- partie dont l'un des deux comptes n'existe plus.
--
-- Effacees : au bout de 30 jours (passage de chaque heure du Worker), et tout
-- de suite avec le compte de l'un des deux joueurs (serveur du compte, effacer).
--
-- Cle : (fin, partie), dans une table SANS index en plus. Les lignes sont donc
-- rangees par date de fin : l'effacement a 30 jours et la lecture « depuis
-- telle date » ne lisent que les lignes concernees, et une partie ne coute
-- qu'UNE ligne ecrite (un index en ajouterait une). La meme partie ne peut pas
-- etre ecrite deux fois (INSERT OR IGNORE). Une revanche se joue dans le meme
-- objet, avec une autre date de fin : c'est une autre ligne.
-- Pas d'index sur b ni sur n : la suppression d'un compte parcourt la table
-- (30 000 lignes au plus quand le site fera 1 000 parties par jour), ce qui
-- est rare et coute moins que deux lignes ecrites de plus a chaque partie.
CREATE TABLE IF NOT EXISTS parties_gardees (
  -- Date de fin, en millisecondes.
  fin INTEGER NOT NULL,
  -- Identifiant de la partie (12 signes), celui de son adresse.
  partie TEXT NOT NULL,
  -- Les deux joueurs : numeros de compte des Blancs et des Noirs.
  b INTEGER NOT NULL,
  n INTEGER NOT NULL,
  -- Numero de cadence du serveur des parties (jamais renumerote).
  cad INTEGER NOT NULL,
  -- Resultat : 1-0, 0-1 ou 1/2 ; et comment : mat, abandon, temps, accord...
  res TEXT NOT NULL,
  motif TEXT NOT NULL,
  -- Les coups, separes par une espace (e2e4 e7e5 ...).
  coups TEXT NOT NULL,
  -- Le temps de chaque coup, en dixiemes de seconde, dans le meme ordre.
  -- Vide pour une partie commencee avant la mise en ligne.
  temps TEXT NOT NULL DEFAULT '',
  -- Classement de chacun apres la partie (0 si non compte).
  elo_b INTEGER NOT NULL DEFAULT 0,
  elo_n INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (fin, partie)
) WITHOUT ROWID;

-- Verification :
--   SELECT name, type FROM pragma_table_info('parties_gardees');
-- Pour voir ce qui est garde :
--   SELECT COUNT(*) AS parties, MIN(fin) AS plus_ancienne FROM parties_gardees;
-- Pour tout retirer (retour en arriere complet) :
--   DROP TABLE parties_gardees;
