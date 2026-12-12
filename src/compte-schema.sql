-- chang64 - tables du compte (2026-11-16)
-- A executer UNE fois dans la console D1 de la base liee au projet sous le
-- nom DB (Cloudflare > Stockage et bases de donnees > D1 > la base > Console).
-- Coller tout le fichier, ou une instruction a la fois si la console le veut.
-- Rien ici ne touche la table resultats.
--
-- Ce qui est garde : un pseudo, un code hache, un code de secours hache, la
-- progression, des dates. Ni adresse IP, ni e-mail, ni nom.

CREATE TABLE IF NOT EXISTS comptes (
  id INTEGER PRIMARY KEY,
  -- cle : le pseudo ramene a une forme unique (minuscules, sans accents,
  -- lettres cyrilliques sosies ramenees au latin) ; pseudo : tel qu'affiche.
  cle TEXT NOT NULL UNIQUE,
  pseudo TEXT NOT NULL,
  pin_hash TEXT NOT NULL,
  secours_hash TEXT NOT NULL,
  cree INTEGER NOT NULL,
  vu INTEGER NOT NULL,
  echecs INTEGER NOT NULL DEFAULT 0,
  bloque_jusqu INTEGER NOT NULL DEFAULT 0,
  donnees TEXT,
  version INTEGER NOT NULL DEFAULT 0,
  -- Chiffres du classement, tires de la progression a chaque synchronisation.
  note INTEGER NOT NULL DEFAULT 800,
  resolus INTEGER NOT NULL DEFAULT 0,
  serie INTEGER NOT NULL DEFAULT 0,
  badges INTEGER NOT NULL DEFAULT 0,
  sprint INTEGER NOT NULL DEFAULT 0,
  sem TEXT NOT NULL DEFAULT '',
  sem_resolus INTEGER NOT NULL DEFAULT 0,
  -- Date du dernier changement de pseudo (un par semaine au plus).
  pseudo_change INTEGER NOT NULL DEFAULT 0,
  -- Pays choisi par le joueur pour sa fiche (code a deux lettres), vide = non montre.
  pays TEXT NOT NULL DEFAULT '',
  -- Parties en direct gagnees, nulles, perdues (2026-11-19) : comptees par le
  -- Worker des parties a la fin de chaque partie, pas par le navigateur.
  direct_v INTEGER NOT NULL DEFAULT 0,
  direct_n INTEGER NOT NULL DEFAULT 0,
  direct_d INTEGER NOT NULL DEFAULT 0,
  -- Elo entre membres (2026-11-21) : calcule par le Worker des parties a la fin
  -- de chaque partie en direct, jamais par le navigateur. elo = 0 tant qu'aucune
  -- partie n'a compte ; elo_n = nombre de parties comptees.
  elo INTEGER NOT NULL DEFAULT 0,
  elo_n INTEGER NOT NULL DEFAULT 0,
  -- Un Elo par famille de cadences (decision d'Alexandre du 2026-11-21 au
  -- soir) : elo et elo_n ci-dessus sont desormais l'Elo RAPIDE (10 min, 5+3,
  -- 15+10) ; s'y ajoutent le Blitz (3+2), le Classique (30 min, 30+20, 60 min)
  -- et la Correspondance (1, 3, 7 jours par coup). Meme regle : 0 tant
  -- qu'aucune partie de la famille n'a compte, _n = nombre de parties comptees.
  -- Un nouvel Elo part de l'Elo Rapide du joueur quand il en a un.
  elo_blitz INTEGER NOT NULL DEFAULT 0,
  elo_blitz_n INTEGER NOT NULL DEFAULT 0,
  elo_classique INTEGER NOT NULL DEFAULT 0,
  elo_classique_n INTEGER NOT NULL DEFAULT 0,
  elo_corr INTEGER NOT NULL DEFAULT 0,
  elo_corr_n INTEGER NOT NULL DEFAULT 0,
  -- Parties gagnees, nulles, perdues par famille de cadences (2026-11-23, SQL
  -- accepte par Alexandre) : b = Blitz, r = Rapide, c = Classique,
  -- k = Correspondance ; v = gagnees, n = nulles, d = perdues. Comptees par le
  -- Worker des parties dans la meme ecriture que le total (direct_v, direct_n,
  -- direct_d). Elles partent de zero : les parties jouees avant restent dans
  -- le total, sans famille.
  direct_b_v INTEGER NOT NULL DEFAULT 0,
  direct_b_n INTEGER NOT NULL DEFAULT 0,
  direct_b_d INTEGER NOT NULL DEFAULT 0,
  direct_r_v INTEGER NOT NULL DEFAULT 0,
  direct_r_n INTEGER NOT NULL DEFAULT 0,
  direct_r_d INTEGER NOT NULL DEFAULT 0,
  direct_c_v INTEGER NOT NULL DEFAULT 0,
  direct_c_n INTEGER NOT NULL DEFAULT 0,
  direct_c_d INTEGER NOT NULL DEFAULT 0,
  direct_k_v INTEGER NOT NULL DEFAULT 0,
  direct_k_n INTEGER NOT NULL DEFAULT 0,
  direct_k_d INTEGER NOT NULL DEFAULT 0,
  -- Fiche privee (2026-11-24, SQL accepte par Alexandre) : 1 = fiche fermee
  -- aux autres (sauf ses amis), absent des tableaux, des ligues et de la
  -- recherche, invitations de ses amis seulement. 0 par defaut.
  prive INTEGER NOT NULL DEFAULT 0,
  -- Duels d'exercices (2026-11-28, SQL accepte par Alexandre) : gagnes, nuls,
  -- perdus, comptes une fois quand le destinataire repond (rDefiRepondre).
  duel_v INTEGER NOT NULL DEFAULT 0,
  duel_n INTEGER NOT NULL DEFAULT 0,
  duel_d INTEGER NOT NULL DEFAULT 0
);
-- Base creee avant les duels comptes (2026-11-28, SQL accepte par Alexandre,
-- execute en production le 28/11) : les colonnes s'ajoutent par
--   ALTER TABLE comptes ADD COLUMN duel_v INTEGER NOT NULL DEFAULT 0;
--   ALTER TABLE comptes ADD COLUMN duel_n INTEGER NOT NULL DEFAULT 0;
--   ALTER TABLE comptes ADD COLUMN duel_d INTEGER NOT NULL DEFAULT 0;
-- Base creee avant la fiche privee :
--   ALTER TABLE comptes ADD COLUMN prive INTEGER NOT NULL DEFAULT 0;
-- Base creee avant les resultats par famille (2026-11-23, SQL accepte par
-- Alexandre) : les colonnes s'ajoutent par
--   ALTER TABLE comptes ADD COLUMN direct_b_v INTEGER NOT NULL DEFAULT 0;
--   ALTER TABLE comptes ADD COLUMN direct_b_n INTEGER NOT NULL DEFAULT 0;
--   ALTER TABLE comptes ADD COLUMN direct_b_d INTEGER NOT NULL DEFAULT 0;
--   ALTER TABLE comptes ADD COLUMN direct_r_v INTEGER NOT NULL DEFAULT 0;
--   ALTER TABLE comptes ADD COLUMN direct_r_n INTEGER NOT NULL DEFAULT 0;
--   ALTER TABLE comptes ADD COLUMN direct_r_d INTEGER NOT NULL DEFAULT 0;
--   ALTER TABLE comptes ADD COLUMN direct_c_v INTEGER NOT NULL DEFAULT 0;
--   ALTER TABLE comptes ADD COLUMN direct_c_n INTEGER NOT NULL DEFAULT 0;
--   ALTER TABLE comptes ADD COLUMN direct_c_d INTEGER NOT NULL DEFAULT 0;
--   ALTER TABLE comptes ADD COLUMN direct_k_v INTEGER NOT NULL DEFAULT 0;
--   ALTER TABLE comptes ADD COLUMN direct_k_n INTEGER NOT NULL DEFAULT 0;
--   ALTER TABLE comptes ADD COLUMN direct_k_d INTEGER NOT NULL DEFAULT 0;
-- Base creee avant l'Elo par famille (2026-11-21 au soir, SQL accepte par
-- Alexandre) : les colonnes s'ajoutent par
--   ALTER TABLE comptes ADD COLUMN elo_blitz INTEGER NOT NULL DEFAULT 0;
--   ALTER TABLE comptes ADD COLUMN elo_blitz_n INTEGER NOT NULL DEFAULT 0;
--   ALTER TABLE comptes ADD COLUMN elo_classique INTEGER NOT NULL DEFAULT 0;
--   ALTER TABLE comptes ADD COLUMN elo_classique_n INTEGER NOT NULL DEFAULT 0;
--   ALTER TABLE comptes ADD COLUMN elo_corr INTEGER NOT NULL DEFAULT 0;
--   ALTER TABLE comptes ADD COLUMN elo_corr_n INTEGER NOT NULL DEFAULT 0;
-- Base creee avant le 2026-11-21 : les colonnes s'ajoutent par
--   ALTER TABLE comptes ADD COLUMN elo INTEGER NOT NULL DEFAULT 0;
--   ALTER TABLE comptes ADD COLUMN elo_n INTEGER NOT NULL DEFAULT 0;
-- Base creee avant le 2026-11-19 : les colonnes s'ajoutent par
--   ALTER TABLE comptes ADD COLUMN direct_v INTEGER NOT NULL DEFAULT 0;
--   ALTER TABLE comptes ADD COLUMN direct_n INTEGER NOT NULL DEFAULT 0;
--   ALTER TABLE comptes ADD COLUMN direct_d INTEGER NOT NULL DEFAULT 0;
-- Base creee avant le 2026-11-18 : la colonne s'ajoute par
--   ALTER TABLE comptes ADD COLUMN pays TEXT NOT NULL DEFAULT '';
-- Base creee avant le 2026-11-17 : la colonne s'ajoute par
--   ALTER TABLE comptes ADD COLUMN pseudo_change INTEGER NOT NULL DEFAULT 0;
CREATE INDEX IF NOT EXISTS comptes_vu ON comptes (vu);
CREATE INDEX IF NOT EXISTS comptes_cree ON comptes (cree);
CREATE INDEX IF NOT EXISTS comptes_note ON comptes (note DESC);
CREATE INDEX IF NOT EXISTS comptes_resolus ON comptes (resolus DESC);
CREATE INDEX IF NOT EXISTS comptes_sem ON comptes (sem, sem_resolus DESC);

-- ---------------------------------------------------------------------------
-- Lot A de la base (2026-11-28, etape 2 ; a executer en production seulement
-- apres l'accord d'Alexandre, une ligne a la fois dans la console D1).
-- Un index par tableau qui n'en avait pas. Chacun est « partiel » : il ne
-- contient que les comptes qui entrent dans le tableau (chiffre positif), il
-- reste donc petit et ne coute une ecriture que lorsque ce chiffre change.
-- La colonne prive est dans l'index pour que le rang d'une fiche (compter les
-- joueurs devant, fiches publiques seulement) se lise dans l'index seul, sans
-- ouvrir les lignes de la table.
-- Le sixieme sert le tableau « note » : celui-ci ne garde que les comptes qui
-- ont resolu au moins 10 exercices, et sans cet index la base devait ouvrir
-- chaque compte mieux note pour le verifier (tous les nouveaux comptes partent
-- a 800).
-- Les requetes doivent garder leur condition ecrite telle quelle (« serie > 0 »,
-- « resolus >= 10 »...) : c'est a elle que la base reconnait l'index.
-- Sans ces index, le code marche a l'identique, plus lentement.
CREATE INDEX IF NOT EXISTS comptes_serie ON comptes (serie DESC, prive) WHERE serie > 0;
CREATE INDEX IF NOT EXISTS comptes_badges ON comptes (badges DESC, prive) WHERE badges > 0;
CREATE INDEX IF NOT EXISTS comptes_sprint ON comptes (sprint DESC, prive) WHERE sprint > 0;
CREATE INDEX IF NOT EXISTS comptes_direct ON comptes (direct_v DESC, prive) WHERE direct_v > 0;
CREATE INDEX IF NOT EXISTS comptes_duels ON comptes (duel_v DESC, prive) WHERE duel_v > 0;
CREATE INDEX IF NOT EXISTS comptes_note_classes ON comptes (note DESC, prive, resolus) WHERE resolus >= 10;
-- Verification apres execution (voir le compte rendu de l'etape 2) :
--   SELECT name, partial FROM pragma_index_list('comptes') ORDER BY name;
--   EXPLAIN QUERY PLAN SELECT COUNT(*) FROM (SELECT 1 FROM comptes WHERE prive = 0 AND serie > 0 AND serie > 3 LIMIT 1000);
--     attendu : « USING COVERING INDEX comptes_serie »

-- Lot B de la base (2026-11-28, etape 2 ; meme regle : apres l'accord
-- d'Alexandre). Les prochains compteurs (tournois, clubs, classes) : une ligne
-- par compte et par compteur, au lieu d'une colonne de plus dans comptes a
-- chaque fois. cle : le nom du compteur (« tournoi.v », « club.17.points »).
-- Un seul index sert tous les tableaux a venir. Effacee avec le compte.
-- Aucun compteur existant n'y est deplace. Sans la table, le code repond
-- « aucun compteur » sans erreur (statAjouter, statsLire, statsTableau).
CREATE TABLE IF NOT EXISTS stats (
  compte_id INTEGER NOT NULL,
  cle TEXT NOT NULL,
  valeur INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (compte_id, cle)
) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS stats_tableau ON stats (cle, valeur DESC);
-- Verification :
--   SELECT name, type FROM pragma_table_info('stats');
--   SELECT name FROM pragma_index_list('stats');

-- Sessions : le jeton n'est jamais garde en clair, seulement son empreinte.
CREATE TABLE IF NOT EXISTS jetons (
  hash TEXT PRIMARY KEY,
  compte_id INTEGER NOT NULL,
  cree INTEGER NOT NULL,
  vu INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS jetons_compte ON jetons (compte_id);

-- Ajout d'un appareil : un seul code en cours par compte, 10 minutes,
-- 5 essais au plus.
CREATE TABLE IF NOT EXISTS liens_appareil (
  compte_id INTEGER PRIMARY KEY,
  code_hash TEXT NOT NULL,
  expire INTEGER NOT NULL,
  essais INTEGER NOT NULL DEFAULT 0
);

-- Defis entre membres (2026-11-17) : cinq exercices, le resultat de l'auteur,
-- puis celui du destinataire. Aucun texte libre. Effaces apres 60 jours, ou
-- avec le compte de l'un des deux.
CREATE TABLE IF NOT EXISTS defis (
  id INTEGER PRIMARY KEY,
  de INTEGER NOT NULL,
  a INTEGER NOT NULL,
  exos TEXT NOT NULL,
  r1 TEXT NOT NULL,
  t1 INTEGER NOT NULL,
  r2 TEXT,
  t2 INTEGER,
  cree INTEGER NOT NULL,
  repondu INTEGER
);
CREATE INDEX IF NOT EXISTS defis_a ON defis (a, cree);
CREATE INDEX IF NOT EXISTS defis_de ON defis (de, cree);

-- Joueurs dont on ne veut plus recevoir de defis (2026-11-17).
CREATE TABLE IF NOT EXISTS blocages (
  compte_id INTEGER NOT NULL,
  bloque_id INTEGER NOT NULL,
  cree INTEGER NOT NULL,
  PRIMARY KEY (compte_id, bloque_id)
);

-- Creations de compte par connexion (2026-11-18) : un compteur par jour et
-- par empreinte brouillee de l'adresse reseau (l'adresse elle-meme n'est pas
-- gardee et ne peut pas etre retrouvee). 20 creations au plus par jour et par
-- connexion. Les lignes des jours passes sont effacees. Lie a aucun compte.
CREATE TABLE IF NOT EXISTS creations (
  empreinte TEXT NOT NULL,
  jour TEXT NOT NULL,
  n INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (empreinte, jour)
);

-- Amis (2026-11-18) : la liste des joueurs qu'un membre a ajoutes a ses amis.
-- Sans demande ni acceptation : personne n'est prevenu, et la liste n'est
-- visible que de son proprietaire. 100 amis au plus par compte. Effacee avec
-- le compte de l'un ou de l'autre.
CREATE TABLE IF NOT EXISTS amis (
  compte_id INTEGER NOT NULL,
  ami_id INTEGER NOT NULL,
  cree INTEGER NOT NULL,
  PRIMARY KEY (compte_id, ami_id)
);
CREATE INDEX IF NOT EXISTS amis_ami ON amis (ami_id);

-- Demandes d'amis (2026-11-19) : « Ajouter » envoie une demande, que l'autre
-- accepte ou refuse. Effacee a la reponse, au bout de 60 jours, ou avec le
-- compte de l'un ou de l'autre. 30 demandes en attente au plus par compte.
CREATE TABLE IF NOT EXISTS demandes_amis (
  de INTEGER NOT NULL,
  a INTEGER NOT NULL,
  cree INTEGER NOT NULL,
  PRIMARY KEY (de, a)
);
CREATE INDEX IF NOT EXISTS demandes_amis_a ON demandes_amis (a, cree);

-- Mini-enquetes de satisfaction (2026-11-17) : une question, une note de 1 a
-- 5, un commentaire facultatif (500 caracteres au plus). Une reponse au plus
-- par compte tous les 25 jours. Effacees avec le compte.
CREATE TABLE IF NOT EXISTS enquetes (
  id INTEGER PRIMARY KEY,
  compte_id INTEGER NOT NULL,
  question TEXT NOT NULL,
  note INTEGER NOT NULL,
  commentaire TEXT,
  langue TEXT,
  cree INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS enquetes_compte ON enquetes (compte_id, cree);
CREATE INDEX IF NOT EXISTS enquetes_question ON enquetes (question, cree);

-- Pour lire les reponses, dans la console D1 :
--   moyenne et nombre de reponses par question :
--     SELECT question, ROUND(AVG(note), 2) AS moyenne, COUNT(*) AS reponses FROM enquetes GROUP BY question;
--   les commentaires, du plus recent au plus ancien :
--     SELECT datetime(e.cree / 1000, 'unixepoch') AS quand, c.pseudo, e.question, e.note, e.langue, e.commentaire
--     FROM enquetes e JOIN comptes c ON c.id = e.compte_id WHERE e.commentaire IS NOT NULL ORDER BY e.cree DESC LIMIT 50;

-- Ligues (2026-11-18) : cinq ligues, de 0 (Pion) a 4 (Dame). Une ligne par
-- membre : sa ligue, son groupe de la semaine (-1 = pas encore range), ses
-- exercices reussis dans la semaine, et s'il vient de monter (1) ou de
-- descendre (-1). Rien de nouveau sur le joueur : le pseudo et les exercices
-- de la semaine sont deja publics. Effacee avec le compte.
CREATE TABLE IF NOT EXISTS ligues (
  compte_id INTEGER PRIMARY KEY,
  sem TEXT NOT NULL,
  ligue INTEGER NOT NULL DEFAULT 0,
  groupe INTEGER NOT NULL DEFAULT 0,
  points INTEGER NOT NULL DEFAULT 0,
  mouv INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS ligues_groupe ON ligues (sem, ligue, groupe);

-- Une ligne par semaine : le changement de semaine a ete fait (ouvert = -1
-- pendant le calcul), combien de membres actifs, ligues ouvertes ou non.
CREATE TABLE IF NOT EXISTS ligues_semaines (
  sem TEXT PRIMARY KEY,
  cree INTEGER NOT NULL,
  actifs INTEGER NOT NULL DEFAULT 0,
  ouvert INTEGER NOT NULL DEFAULT 0
);

-- Invitations a une partie en direct (2026-11-19, creee dans D1 le meme jour
-- avec l'accord d'Alexandre). Ecrite par le Worker des parties
-- (worker-parties/index.js) quand un membre en invite un autre par son pseudo.
-- Gardee 30 minutes au plus ; effacee des que l'invite rejoint ou refuse, et
-- avec l'un des deux comptes.
CREATE TABLE IF NOT EXISTS invitations (
  partie TEXT PRIMARY KEY,
  de INTEGER NOT NULL,
  a INTEGER NOT NULL,
  cad INTEGER NOT NULL,
  cree INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS invitations_a ON invitations (a, cree);

-- Faux codes a la connexion (2026-11-21) : comptes par connexion Internet, pour
-- que celui qui devine un code se bloque lui-meme sans fermer le compte a son
-- proprietaire. Meme principe que la table creations : ni adresse ni compte en
-- clair, une empreinte calculee avec le secret du serveur et la date du jour
-- (illisible, differente chaque jour), un compteur, et la date jusqu'a
-- laquelle cette connexion est bloquee. Deux sortes de lignes : une par
-- (compte, connexion), une par compte (plafond du jour, toutes connexions
-- confondues). Effacee le lendemain.
CREATE TABLE IF NOT EXISTS essais (
  empreinte TEXT NOT NULL,
  jour TEXT NOT NULL,
  n INTEGER NOT NULL DEFAULT 0,
  jusqu INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (empreinte, jour)
);

-- Pseudos quittes (2026-11-21) : apres un changement de pseudo ou une
-- suppression de compte, l'ancien pseudo reste reserve 30 jours, pour que
-- personne ne se fasse passer pour son ancien proprietaire. La colonne cle ne
-- garde pas le pseudo mais son empreinte (calculee avec le secret du serveur),
-- qui suffit a le reconnaitre. compte_id : l'ancien proprietaire, qui peut le
-- reprendre ; 0 apres une suppression de compte. Effacee a l'echeance.
CREATE TABLE IF NOT EXISTS pseudos_quittes (
  cle TEXT PRIMARY KEY,
  compte_id INTEGER NOT NULL DEFAULT 0,
  jusqu INTEGER NOT NULL
);

-- Parties par correspondance (2026-11-21) : l'annuaire des parties entre
-- membres ou chacun joue quand il veut (1, 3 ou 7 jours par coup). Ecrit par
-- le Worker des parties (worker-parties/index.js). Il sert a deux choses :
-- montrer a un membre la liste de ses parties en cours, et lui dire quand
-- c'est a lui de jouer. Les coups n'y sont pas : ils restent dans la partie
-- elle-meme. Aucun texte libre. Une ligne par partie, effacee 14 jours apres
-- la fin de la partie, a l'echeance d'une invitation restee sans reponse
-- (7 jours), et avec le compte de l'un des deux joueurs (une partie en cours
-- est d'abord donnee gagnee a celui qui reste).
CREATE TABLE IF NOT EXISTS correspondances (
  partie TEXT PRIMARY KEY,
  -- Comptes qui jouent les Blancs et les Noirs ; 0 = place encore libre.
  b INTEGER NOT NULL DEFAULT 0,
  n INTEGER NOT NULL DEFAULT 0,
  -- Membre invite, tant qu'il n'a pas repondu ; 0 = ouverte a un adversaire au hasard.
  pour INTEGER NOT NULL DEFAULT 0,
  -- Numero de la cadence : 6 = 1 jour par coup, 7 = 3 jours, 8 = 7 jours.
  cad INTEGER NOT NULL,
  -- 0 = en attente d'un adversaire, 1 = en cours, 2 = finie.
  etat INTEGER NOT NULL DEFAULT 0,
  -- Compte qui doit jouer ; 0 = personne.
  trait INTEGER NOT NULL DEFAULT 0,
  -- Date limite : de la reponse a l'invitation, du coup en cours, ou de l'effacement.
  echeance INTEGER NOT NULL,
  -- Une fois finie : 1-0, 0-1, 1/2, vide (annulee) ou refus (invitation declinee).
  res TEXT NOT NULL DEFAULT '',
  -- Qui a vu la fin : 1 = les Blancs, 2 = les Noirs, 3 = les deux.
  vu INTEGER NOT NULL DEFAULT 0,
  -- Niveau du createur, pour rapprocher les adversaires tires au hasard.
  note INTEGER NOT NULL DEFAULT 0,
  cree INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS correspondances_b ON correspondances (b);
CREATE INDEX IF NOT EXISTS correspondances_n ON correspondances (n);
CREATE INDEX IF NOT EXISTS correspondances_pour ON correspondances (pour);
CREATE INDEX IF NOT EXISTS correspondances_ouvertes ON correspondances (etat, cad);

-- Temoin du balayage horaire du Worker des parties (2026-11-22, SQL accepte
-- par Alexandre) : une seule ligne, reecrite a chaque passage. Elle sert a
-- savoir si le declencheur horaire tourne vraiment (la page « Cron events »
-- de Cloudflare n'en montrait aucun). Aucun pseudo, aucun numero de compte.
CREATE TABLE IF NOT EXISTS balayages (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  -- Heure du dernier passage.
  dernier INTEGER NOT NULL,
  -- Nombre de parties qu'il a eu a traiter a ce passage.
  traitees INTEGER NOT NULL DEFAULT 0
);

-- Signalements d'exercices (2026-11-24, SQL accepte par Alexandre par QCM) :
-- un compteur par exercice, raison et jour, sans donnee personnelle
-- (functions/api/signaler.js). Table a part du compte, dans la meme base.
CREATE TABLE IF NOT EXISTS signalements (
  exo TEXT NOT NULL,
  raison TEXT NOT NULL,
  jour TEXT NOT NULL,
  n INTEGER NOT NULL DEFAULT 1,
  PRIMARY KEY (exo, raison, jour)
);

-- Notifications de la correspondance (2026-11-28, SQL a montrer a Alexandre
-- avant toute execution en production) : les appareils qu'un membre a
-- choisi de faire prevenir quand c'est a lui de jouer. Ecrite par le Worker
-- des parties (worker-parties/notifs.js). Une ligne par appareil, cinq au
-- plus par membre. Elle part quand le membre eteint l'interrupteur, quand le
-- service de notification dit que l'abonnement n'existe plus, quand la
-- session de l'appareil se termine, et avec le compte. Aucun texte libre.
-- Sans cette table (ou sans les cles VAPID du Worker), il n'y a simplement
-- pas de notifications.
CREATE TABLE IF NOT EXISTS abonnements (
  -- Adresse donnee par le navigateur, chez son service de notification
  -- (Google, Apple, Mozilla ou Microsoft). C'est la qu'on ecrit.
  endpoint TEXT PRIMARY KEY,
  compte_id INTEGER NOT NULL,
  -- Empreinte de la session de l'appareil (jetons.hash) : l'abonnement ne
  -- vaut que tant que cette session existe.
  jeton TEXT NOT NULL,
  -- Les deux cles de l'appareil, pour chiffrer le message : seul lui peut le lire.
  p256dh TEXT NOT NULL,
  auth TEXT NOT NULL,
  -- Langue des messages, et decalage de l'appareil avec l'heure universelle
  -- en minutes (pour le silence de 22 h a 8 h).
  langue TEXT NOT NULL DEFAULT 'en',
  fuseau INTEGER NOT NULL DEFAULT 0,
  cree INTEGER NOT NULL,
  -- Les avis des parties par correspondance, voulus sur cet appareil (2026-12-01) :
  -- 0 quand l appareil ne s est abonne que pour le rappel des tournois. Ajoutee
  -- en production par : ALTER TABLE abonnements ADD COLUMN corr INTEGER NOT NULL DEFAULT 1;
  corr INTEGER NOT NULL DEFAULT 1,
  -- Le rappel de l exercice du jour, voulu sur cet appareil (2026-12-06) :
  -- 1 = un avis a 19 h, heure de l appareil, si l exercice du jour n est pas
  -- fait ; 0 = non. A ajouter en production, apres l accord d Alexandre, par :
  --   ALTER TABLE abonnements ADD COLUMN jour INTEGER NOT NULL DEFAULT 0;
  jour INTEGER NOT NULL DEFAULT 0,
  -- Les defis entre membres et les invitations en direct, voulus sur cet
  -- appareil (2026-12-12) : 1 = un avis quand un membre lance un duel, quand
  -- il releve le tien, quand il t invite a une partie en direct ; 0 = non. A
  -- ajouter en production, apres l accord d Alexandre, par :
  --   ALTER TABLE abonnements ADD COLUMN defis INTEGER NOT NULL DEFAULT 0;
  defis INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS abonnements_compte ON abonnements (compte_id);

-- Rappel des tournois du week-end (2026-12-01, SQL accepte par Alexandre) : les
-- jours ou un membre veut etre prevenu, a 16 h 50 heure de Paris, que l entree
-- du tournoi ouvre. Ecrite par le Worker des parties (route /api/partie/notifs,
-- worker-parties/rappels.js). Une ligne par membre, aucun texte libre. Elle part
-- quand le membre eteint les deux jours, et avec le compte. Sans cette table, il
-- n y a simplement pas de rappel.
CREATE TABLE IF NOT EXISTS rappels_tournoi (
  compte_id INTEGER PRIMARY KEY,
  -- 1 = samedi, 2 = dimanche, 3 = les deux.
  jours INTEGER NOT NULL CHECK (jours BETWEEN 1 AND 3),
  cree INTEGER NOT NULL
);

-- ---------------------------------------------------------------------------
-- Classes et clubs (2026-11-30, phase 4 ; SQL accepte par Alexandre et execute
-- en production le 30/11). Serveur : functions/api/groupe/. Aucun texte libre :
-- le nom que l'enseignant donne a sa classe vit dans sa progression privee,
-- pas ici. Sans ces tables, le reste du site marche a l'identique.

-- Une ligne par classe ou par club.
CREATE TABLE IF NOT EXISTS groupes (
  id INTEGER PRIMARY KEY,
  -- Compte de l'enseignant (ou du responsable du club).
  prof INTEGER NOT NULL,
  -- 1 = classe (eleves proteges), 2 = club. Ne change jamais apres la creation.
  sorte INTEGER NOT NULL,
  -- Les 6 signes a donner aux eleves, en clair : l'enseignant doit pouvoir
  -- les relire et les projeter. Ils n'ouvrent aucun compte. Changes a la demande.
  code TEXT NOT NULL UNIQUE,
  -- 0 = inscriptions fermees.
  ouvert INTEGER NOT NULL DEFAULT 1,
  cree INTEGER NOT NULL,
  -- Derniere activite, pour l'effacement apres un an.
  vu INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS groupes_prof ON groupes (prof);

-- Qui est dans quel groupe. releve : le petit extrait de la progression que
-- l'enseignant voit (Apprendre, parties de la semaine, themes rates), refait
-- a chaque synchronisation de l'eleve ; des chiffres et des identifiants,
-- jamais de texte. La ligne part quand l'eleve quitte le groupe.
CREATE TABLE IF NOT EXISTS groupes_membres (
  groupe_id INTEGER NOT NULL,
  compte_id INTEGER NOT NULL,
  cree INTEGER NOT NULL,
  releve TEXT NOT NULL DEFAULT '',
  PRIMARY KEY (groupe_id, compte_id)
);
CREATE INDEX IF NOT EXISTS groupes_membres_compte ON groupes_membres (compte_id);

-- Epreuves : 5 exercices pour tout le groupe, une date de fin. Effacees 60
-- jours apres leur fin.
CREATE TABLE IF NOT EXISTS epreuves (
  id INTEGER PRIMARY KEY,
  groupe_id INTEGER NOT NULL,
  -- Meme format que defis.exos.
  exos TEXT NOT NULL,
  cree INTEGER NOT NULL,
  fin INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS epreuves_groupe ON epreuves (groupe_id, fin);

-- Un resultat par eleve et par epreuve, une seule fois.
CREATE TABLE IF NOT EXISTS epreuves_resultats (
  epreuve_id INTEGER NOT NULL,
  compte_id INTEGER NOT NULL,
  -- Meme format que defis.r1 ; t : secondes.
  r TEXT NOT NULL,
  t INTEGER NOT NULL,
  cree INTEGER NOT NULL,
  PRIMARY KEY (epreuve_id, compte_id)
);
CREATE INDEX IF NOT EXISTS epreuves_resultats_compte ON epreuves_resultats (compte_id);

-- ---------------------------------------------------------------------------
-- Tournois du week-end (2026-11-30, phase 4 ; SQL accepte par Alexandre et
-- execute en production le 30/11). L'arene vit dans le serveur des parties
-- (worker-parties/arene.js) : pendant le tournoi RIEN n'est ecrit ici. Les
-- deux tables sont ecrites une seule fois, a la fin (functions/api/tournoi/
-- regles.js, tournoiEcrire) ; seul le tournoi de classe ecrit en plus son
-- annonce au lancement (etat 0, groupe_id = la classe). Aucun texte libre. Les compteurs des badges vont
-- dans stats (« tournoi.n », « tournoi.podium », « tournoi.v »). Sans ces
-- tables, le tournoi se joue quand meme : seul l'historique n'est pas garde.

-- Une ligne par tournoi qui a vraiment eu lieu ; garde un an.
CREATE TABLE IF NOT EXISTS tournois (
  -- Le jour et l'heure de Paris, par exemple 2026-12-05-17.
  id TEXT PRIMARY KEY,
  debut INTEGER NOT NULL,
  -- Numero de cadence du serveur des parties (jamais renumeroter) : 1 = 5+3.
  cad INTEGER NOT NULL,
  -- 0 = tournoi public ; plus tard, le numero de la classe (tournoi de classe).
  groupe_id INTEGER NOT NULL DEFAULT 0,
  -- 2 = fini ; 0 = annonce (tournoi de classe : la ligne est ecrite au lancement).
  etat INTEGER NOT NULL DEFAULT 0,
  -- Nombre de joueurs classes.
  joueurs INTEGER NOT NULL DEFAULT 0,
  -- Tournoi de classe (2026-12) : la duree de l arene, en minutes. 30 pour ceux
  -- du week-end. Ajoutee en production par :
  --   ALTER TABLE tournois ADD COLUMN duree INTEGER NOT NULL DEFAULT 30;
  duree INTEGER NOT NULL DEFAULT 30
);
CREATE INDEX IF NOT EXISTS tournois_groupe ON tournois (groupe_id, debut);

-- Le resultat de chaque joueur : son rang, ses points, ses parties gagnees,
-- nulles, perdues. Ni les coups ni les adversaires. Part avec le compte.
CREATE TABLE IF NOT EXISTS tournois_joueurs (
  tournoi_id TEXT NOT NULL,
  compte_id INTEGER NOT NULL,
  rang INTEGER NOT NULL,
  points INTEGER NOT NULL,
  v INTEGER NOT NULL,
  n INTEGER NOT NULL,
  d INTEGER NOT NULL,
  PRIMARY KEY (tournoi_id, compte_id)
);
CREATE INDEX IF NOT EXISTS tournois_joueurs_compte ON tournois_joueurs (compte_id);

-- ---------------------------------------------------------------------------
-- Parties gardees 30 jours (2026-12-03) : copie de design/triche/table.sql,
-- pour les tests. PAS ENCORE EXECUTE en production : Alexandre decide.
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

-- 2026-12-09 (demande d'Alexandre) : record aux Coordonnees, montre dans la
-- fiche d'un joueur (avec son rang) et dans « Meilleurs joueurs ». Le code
-- marche sans : fiche a 0 sans rang, tableau vide.
ALTER TABLE comptes ADD COLUMN coord INTEGER NOT NULL DEFAULT 0;
CREATE INDEX IF NOT EXISTS comptes_coord ON comptes (coord DESC, prive) WHERE coord > 0;
