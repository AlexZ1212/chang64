/* ==========================================================
   PUZZLES + LEVELS
   ========================================================== */
/* Jusqu'ici, la banque entiere (__PUZZLES__, des dizaines de milliers
   d'exercices) etait embarquee telle quelle dans ce script, integre a
   index.html : la page d'accueil pesait plusieurs Mo pour un visiteur qui
   n'en resoudra jamais qu'une fraction dans une session. Meme principe que
   loadOpeningBook/openingMap plus bas (ui2.js) pour le livre d'ouvertures :
   chaque niveau de difficulte est un fichier a part (/data/level-N.json),
   charge a la demande au premier besoin reel, puis mis en cache en memoire
   pour le reste de la session. Un petit index id->niveau (/data/puzzle-
   index.json) et un decompte par theme (/data/theme-counts.json) restent
   legers et permettent de resoudre un id ou d'afficher les compteurs sans
   charger un niveau entier. Le Sprint (ui2.js) pioche dans un echantillon
   dedie (/data/rush-pool.json) plutot que dans la banque complete, pour ne
   jamais avoir a tout charger d'un coup, meme en jouant.
   Meme mecanique de repli que loadOpeningBook : si une requete echoue, on
   reessaie au prochain appel (rien ne reste bloque), et un message clair
   s'affiche plutot qu'un exercice qui ne charge jamais silencieusement. */
const TOTAL_PUZZLES = __TOTAL_PUZZLES__;
const LEVEL_CACHE = {}, LEVEL_PENDING = {};
const PUZZLE_CACHE = {};
/* Plus de puzzle-index.json (2026-10-24, voir build_site.js) : les liens
   directs lisent la tranche de 10 000 identifiants de leur exercice
   (data/ids/<k>.json), l'exercice du jour lit data/jour.json. */
let JOUR = null, JOUR_PENDING = false;
const ID_TRANCHES = {}, ID_TRANCHES_ATTENTE = {};
let THEME_COUNTS = null, THEME_COUNTS_PENDING = false;

function fetchJSON(url, done, fail) {
  if (typeof fetch === "function") {
    fetch(url).then(r => r.ok ? r.json() : Promise.reject(r.status)).then(done).catch(fail);
  } else if (typeof XMLHttpRequest === "function") {
    try {
      const x = new XMLHttpRequest();
      x.open("GET", url, true);
      x.onload = () => { try { x.status >= 200 && x.status < 300 ? done(JSON.parse(x.responseText)) : fail(); } catch (e) { fail(); } };
      x.onerror = fail;
      x.send();
    } catch (e) { fail(); }
  } else fail();
}
/* Le message part dans le statut de l'onglet affiche (2026-12-05) : il
   allait toujours dans #status, celui de Jouer, invisible depuis Resoudre,
   ou le panneau restait sur « Chargement… » sans rien dire. Hors ligne, il
   dit pourquoi : les exercices gardes sur l'appareil sont epuises (voir
   provision.js), et non un probleme de connexion a verifier. */
function puzzleDataError() {
  const ex = typeof ecranExercice === "function" && ecranExercice();
  const s = $(ex ? "exStatus" : "status");
  const horsLigne = typeof navigator === "object" && navigator.onLine === false;
  if (ex && $("exQuest") && $("exQuest").textContent === t("Loading…")) $("exQuest").textContent = "";
  if (s) { s.className = "status lose"; s.textContent = horsLigne ? t("You're offline and the puzzles saved on this device are used up. Reconnect to get more.") : t("Couldn't load puzzles. Check your connection and try again."); }
}
/* onReady est rappelee des l'arrivee des donnees (comme done() dans
   loadOpeningBook) : chaque appelant se re-declenche lui-meme une fois
   pret, plutot que de threader des Promises dans tout le fichier -- meme
   choix que le livre d'ouvertures, pour rester coherent avec le reste du
   code et limiter la surface du changement. */
/* ---------- Chargement par morceaux (2026-09-06) ----------
   Un niveau tenait dans un seul fichier : 256 a 428 Ko gzip pour afficher UN
   exercice. Il est desormais coupe en morceaux de 500, dans l'ordre de
   difficulte croissante, celui-la meme que nextPuzzle() consomme. Le premier
   morceau suffit donc pour commencer (une vingtaine de Ko), les suivants
   arrivent quand le joueur avance.
   LEVEL_CACHE[lvl] garde le meme sens qu'avant, le tableau des exercices
   disponibles pour ce niveau : il grandit au fil des morceaux au lieu
   d'arriver d'un bloc. Tout le code qui le lit continue de marcher sans
   changement, y compris levelPool() et le repli sur allLoadedPuzzles(). */
const LEVEL_META = {}, LEVEL_MORCEAUX = {};
function loadLevelMeta(lvl, onReady) {
  if (LEVEL_META[lvl]) { onReady && onReady(LEVEL_META[lvl]); return; }
  fetchJSON("/data/level-" + lvl + ".json",
    m => { LEVEL_META[lvl] = m; onReady && onReady(m); },
    () => puzzleDataError());
}
function loadLevelChunk(lvl, k, onReady) {
  const etat = LEVEL_MORCEAUX[lvl] = LEVEL_MORCEAUX[lvl] || {};
  if (etat[k] === "ok") { onReady && onReady(LEVEL_CACHE[lvl]); return; }
  if (etat[k] === "encours") return;      /* deja demande, le rappel viendra */
  etat[k] = "encours";
  fetchJSON("/data/level-" + lvl + "-" + k + ".json",
    data => {
      etat[k] = "ok";
      LEVEL_CACHE[lvl] = (LEVEL_CACHE[lvl] || []).concat(data);
      for (const p of data) PUZZLE_CACHE[p.id] = p;
      onReady && onReady(LEVEL_CACHE[lvl]);
    },
    () => { etat[k] = null; puzzleDataError(); });
}
/* Un motif ne tient pas forcement dans le PREMIER morceau de son niveau.
   Le niveau 7 en est l'exemple : son morceau 0 ne contient que du Pin et de
   l'enfilade, la deviation n'apparait qu'a partir du morceau 1. Or les
   morceaux sont tries par difficulte et charges a la demande, donc arriver
   par un lien sur un motif rare donnait un lot vide -- et levelPool()
   retombe alors silencieusement sur le lot entier, c'est-a-dire sur un autre
   motif que celui annonce par le lien.
   On charge donc morceau par morceau jusqu'a en tenir un du motif demande,
   sans jamais depasser le nombre reel de morceaux du niveau. Ce n'est pas
   une boucle sur toute la banque : le premier morceau qui en contient
   suffit, et nextPuzzle() prendra la suite normalement. */
function chargerJusquAuMotif(lvl, theme, fini){
  loadLevelMeta(lvl, meta=>{
    const total=(meta&&meta.morceaux)||1;
    (function essaie(k){
      if(allLoadedPuzzles().some(p=>p.theme===theme)){fini();return;}
      if(k>=total){fini();return;}
      loadLevelChunk(lvl,k,()=>essaie(k+1));
    })(0);
  });
}
/* Premier morceau non encore demande, -1 s'il n'en reste aucun. */
function morceauSuivant(lvl) {
  const m = LEVEL_META[lvl]; if (!m) return -1;
  const etat = LEVEL_MORCEAUX[lvl] || {};
  for (let k = 0; k < m.morceaux; k++) if (etat[k] !== "ok" && etat[k] !== "encours") return k;
  return -1;
}
function loadLevel(lvl, onReady) {
  if (LEVEL_CACHE[lvl] && LEVEL_CACHE[lvl].length) { onReady && onReady(LEVEL_CACHE[lvl]); return; }
  loadLevelMeta(lvl, () => loadLevelChunk(lvl, 0, onReady));
}
/* Les trois chargeurs ci-dessous partagent le meme defaut, decouvert le
   2026-09-07 en branchant la route #theme= : quand une requete etait deja en
   vol, "if (PENDING) return" abandonnait le rappel du deuxieme appelant
   SANS RIEN DIRE. Le premier etait servi, le second attendait pour toujours.

   Invisible jusqu'ici parce qu'un seul appelant demandait chaque fichier a
   la fois. La route #theme= en a introduit un deuxieme : setMode("puzzles")
   declenchait alors le rendu du filtre par motif, qui lance le chargement,
   et la validation
   du theme arrivait juste apres, dans la seconde. Symptome : le filtre
   restait vide et le lien ouvrait un exercice quelconque.

   D'ou cette liste d'attente. Le comportement ne change pour personne quand
   il n'y a qu'un appelant, il repare seulement le cas ou il y en a
   plusieurs. En cas d'echec la liste est videe sans rappeler personne, comme
   avant : puzzleDataError() affiche deja le probleme a l'ecran. */
function fileDAttente(){ return { liste: [], ajoute(f){ if(f)this.liste.push(f); },
  sert(d){ const l=this.liste; this.liste=[]; for(const f of l)f(d); },
  vide(){ this.liste=[]; } }; }
const ATTENTE_JOUR = fileDAttente(), ATTENTE_THEMES = fileDAttente(), ATTENTE_RUSH = fileDAttente();
/* Exercices du jour, deja tires a la construction : { debut, ids }, ids[0]
   etant le jour "debut" (jours depuis 1970). Les jours passes y sont figes,
   une fusion ne les change plus. */
function loadJour(onReady) {
  if (JOUR) { onReady && onReady(JOUR); return; }
  ATTENTE_JOUR.ajoute(onReady);
  if (JOUR_PENDING) return;
  JOUR_PENDING = true;
  fetchJSON("/data/jour.json",
    data => { JOUR = data; JOUR_PENDING = false; ATTENTE_JOUR.sert(data); },
    () => { JOUR_PENDING = false; ATTENTE_JOUR.vide(); puzzleDataError(); });
}
/* Identifiant de l'exercice du jour n (jours depuis 1970). Au-dela de la
   periode publiee (site pas reconstruit depuis 60 jours), la liste reprend
   en boucle plutot que de laisser un jour sans exercice. */
function idDuJour(n) {
  const l = JOUR.ids, i = n - JOUR.debut;
  return l[((i % l.length) + l.length) % l.length];
}
/* Tranche de l'index (id -> [niveau, morceau]) qui contient cet identifiant.
   Rend null si la tranche n'existe pas ou ne se charge pas. */
function loadIdTranche(id, onReady) {
  const k = Math.floor(+String(id).slice(1) / 10000);
  if (ID_TRANCHES[k]) { onReady(ID_TRANCHES[k]); return; }
  const attente = ID_TRANCHES_ATTENTE[k] || (ID_TRANCHES_ATTENTE[k] = fileDAttente());
  const dejaEnVol = attente.liste.length > 0;
  attente.ajoute(onReady);
  if (dejaEnVol) return;
  fetchJSON("/data/ids/" + k + ".json",
    data => { ID_TRANCHES[k] = data; attente.sert(data); },
    () => { const l = attente.liste; attente.vide(); for (const f of l) f(null); });
}
function loadThemeCounts(onReady) {
  if (THEME_COUNTS) { onReady && onReady(THEME_COUNTS); return; }
  ATTENTE_THEMES.ajoute(onReady);
  if (THEME_COUNTS_PENDING) return;
  THEME_COUNTS_PENDING = true;
  fetchJSON("/data/theme-counts.json",
    data => { THEME_COUNTS = data; THEME_COUNTS_PENDING = false; ATTENTE_THEMES.sert(data); },
    () => { THEME_COUNTS_PENDING = false; ATTENTE_THEMES.vide(); puzzleDataError(); });
}
/* Ou vit chaque motif. Depuis le redecoupage par famille, un motif tient
   entierement dans UN niveau : Pin en 7, Fourchette de cavalier en 6, Mat du
   couloir en 10. Filtrer sur un theme sans aller a son niveau revient donc a
   filtrer un lot qui n'en contient aucun -- et levelPool() retombe alors
   silencieusement sur le lot entier, c'est-a-dire sur un autre motif. */
let THEME_LEVELS = null, THEME_LEVELS_PENDING = false;
const ATTENTE_NIVEAUX = fileDAttente();
function loadThemeLevels(onReady) {
  if (THEME_LEVELS) { onReady && onReady(THEME_LEVELS); return; }
  ATTENTE_NIVEAUX.ajoute(onReady);
  if (THEME_LEVELS_PENDING) return;
  THEME_LEVELS_PENDING = true;
  fetchJSON("/data/theme-levels.json",
    data => { THEME_LEVELS = data; THEME_LEVELS_PENDING = false; ATTENTE_NIVEAUX.sert(data); },
    () => { THEME_LEVELS_PENDING = false; ATTENTE_NIVEAUX.vide(); puzzleDataError(); });
}
/* Echantillon dedie pour le Sprint (Defis) : jusqu'a 400 exercices resolus
   en un coup par theme (voir la note dans startRush, ui2.js), pioches sur
   toute la banque plutot que sur un seul niveau -- le Sprint doit varier et
   monter doucement en difficulte en trois minutes, ce qu'un seul niveau ne
   permettrait pas. Fichier a part et de taille bornee (~quelques centaines
   de Ko) plutot que la banque complete : charger tout pour jouer un sprint
   de trois minutes irait a l'encontre du chargement a la demande. */
let RUSH_POOL = null, RUSH_POOL_PENDING = false;
function loadRushPool(onReady) {
  if (RUSH_POOL) { onReady && onReady(RUSH_POOL); return; }
  ATTENTE_RUSH.ajoute(onReady);
  if (RUSH_POOL_PENDING) return;
  RUSH_POOL_PENDING = true;
  fetchJSON("/data/rush-pool.json",
    data => { RUSH_POOL = data; RUSH_POOL_PENDING = false; for (const p of data) PUZZLE_CACHE[p.id] = p; ATTENTE_RUSH.sert(data); },
    () => { RUSH_POOL_PENDING = false; ATTENTE_RUSH.vide(); puzzleDataError(); });
}
/* Resout un exercice par id sans connaitre son niveau a l'avance (lien
   direct /#puzzle=..., ou reprise d'un exercice de revision) : consulte
   d'abord le cache, sinon l'index (leger, toujours charge en un coup), puis
   le niveau concerne. */
/* Point d'aiguillage « exercice:par-id » (aiguillage.js, 2026-11-29, etape
   1C) : le coach (exercices tires des parties, identifiants « pj... ») et le
   chargeur des lots (lots.js), qui fait venir le coach s'il n'est pas encore
   la. Les appels recursifs ci-dessous repassent par le point, comme avant
   par l'enveloppe. */
function loadPuzzleById(id,onReady){return aiguiller("exercice:par-id",this,arguments,exerciceParId);}
function exerciceParId(id, onReady) {
  /* Un code affiche (#50C7L, cinq caracteres, voir build_site.js) plutot
     qu'un identifiant interne (p76452) : on passe par la table de son
     initiale, puis par le chemin ordinaire. Code inconnu : meme repli
     qu'un identifiant introuvable. */
  if (/^[0-9a-z]{5}$/i.test(id) && !/^p\d+$/.test(id)) {
    const code = id.toUpperCase();
    fetchJSON("/data/codes/" + code[0] + ".json",
      table => table[code] ? loadPuzzleById(table[code], onReady) : (onReady && onReady(null)),
      () => onReady && onReady(null));
    return;
  }
  if (PUZZLE_CACHE[id]) { onReady && onReady(PUZZLE_CACHE[id]); return; }
  if (!/^p\d+$/.test(id)) { onReady && onReady(null); return; }
  loadIdTranche(id, idx => {
    /* L'index porte [niveau, morceau] depuis le decoupage : un lien direct
       vers un exercice ne charge que son morceau, pas tout le niveau. */
    const e = idx && idx[id];
    if (!e) { onReady && onReady(null); return; }
    const lvl = Array.isArray(e) ? e[0] : e, k = Array.isArray(e) ? e[1] : 0;
    loadLevelMeta(lvl, () => loadLevelChunk(lvl, k, () => onReady && onReady(PUZZLE_CACHE[id] || null)));
  });
}

/* Dix paliers plutot que cinq : avec cinq, on atteignait le sommet en une
   quinzaine d'exercices reussis (trois de suite pour monter), ce qui donnait
   une impression de plafond bas. Le nom de chaque palier reste honnete avec
   ce que la banque contient reellement a ce niveau de difficulte (calculee a
   la generation, voir gen_puzzles.js et le champ "diff" de puzzles.json) :
   les niveaux 9 et 10 sont presque exclusivement des mats en deux, les huit
   premiers melangent surtout des prises et des mats en un de complexite
   croissante. */
/* Noms refaits le 2026-09-06, une deuxieme fois et pour de bon. Le premier
   passage s'etait contente de retirer les fausses promesses ("Mating attacks"
   pour 8% de mats) sans toucher au decoupage : les noms devenaient honnetes
   mais ne decrivaient qu'un degre, parce que les niveaux 7 a 10 avaient des
   profils presque identiques.
   Le decoupage a ete refait dans build_site.js, une famille d'exercices par
   niveau. Chaque nom est desormais verifiable contre les donnees : le niveau
   3 contient 100% de fourchettes, les niveaux 7 et 8 100% de mats (echelle
   a huit niveaux depuis le 2026-10-18, voir LEVELS plus bas). Si tu changes
   l'un, change l'autre, ils ne tiennent plus que l'un par l'autre.
   Ancienne note conservee pour memoire :
   Les bandes sont decoupees sur le seul score diff du moteur, et un mat en un
   obtient un diff bas : les mats se concentrent donc en bas de l'echelle, a
   l'exact inverse de ce que les noms promettaient. Mesure : "Mating attacks"
   contenait 8% de mats, "Forcing mates" 3%, "Grandmaster finishes" 4%, contre
   26% pour "First steps". La profondeur suit la meme pente a l'envers, 18%
   d'exercices a plusieurs coups au niveau 6 contre 5% au niveau 10.
   Les cinq premiers gardent leur nom : ils ne promettent rien de precis et
   leur contenu ne les dement pas. Les cinq derniers decrivent desormais ce
   qu'ils contiennent vraiment, la ou "Winning capture" disparait au profit
   des fourchettes, enfilades et attaques doubles.
   C'est le correctif honnete, pas le correctif complet : tant que le
   decoupage se fait sur diff seul, l'echelle ne distingue que des degres,
   pas des familles. Le rendre reellement progressif demanderait d'ajouter le
   type d'exercice comme second critere et de rejouer le classement de toute
   la banque. */
/* Motifs proposes a l'entrainement (2026-09-07). Liste EDITORIALE, pas un
   deversement de /data/theme-counts.json : la banque compte treize
   etiquettes, toutes ne sont pas des motifs qu'un joueur reconnait.

   Le critere retenu : un motif merite une carte quand il porte un nom qu'on
   peut apprendre. C'est le meme test que pour les pages Apprendre, et les
   deux listes coincident exactement, ce qui est plutot bon signe.

   Un seul exclu, "Winning move" : c'est le fourre-tout de fin de cascade
   (voir classifyBase, gen_puzzles_v2.js), le nom ne dit rien a personne et
   "trouve le coup gagnant" est la consigne de TOUS les exercices du site.
   Une carte qui promet ca ne promet rien. Ses exercices restent dans la
   banque et sortent normalement au niveau 9, ils ne sont pas perdus.

   Les mats forment un second groupe : ce ne sont pas des motifs mais des
   cibles de calcul, et les melanger aux motifs brouillerait les deux.

   AUCUN decompte n'est ecrit ici. Les nombres affiches viennent de
   THEME_COUNTS, donc des donnees reellement produites : si une fournee de
   minage rend moins que prevu, la carte affiche moins, et il est impossible
   d'y ecrire une promesse que la banque ne tient pas. */
const MOTIFS_ENTRAINEMENT=[
  {groupe:"motifs",theme:"Winning capture"},
  {groupe:"motifs",theme:"Knight fork"},
  {groupe:"motifs",theme:"Pawn fork"},
  {groupe:"motifs",theme:"Pin"},
  {groupe:"motifs",theme:"Skewer"},
  {groupe:"motifs",theme:"Deflection"},
  {groupe:"motifs",theme:"Double attack"},
  {groupe:"motifs",theme:"Quiet move"},
  {groupe:"motifs",theme:"Back-rank mate"},
  {groupe:"mats",theme:"Mate in one"},
  {groupe:"mats",theme:"Mate in two"},
  {groupe:"mats",theme:"Mate in three"}
];
/* Seuil d'un motif propose (2026-10-18). Un motif trop mince n'est plus un
   objectif : ni tuile a l'entrainement, ni badge a gagner, ni bouton
   "S'entrainer" sur sa page Apprendre (meme seuil dans content.js). Cas
   reels : Winning capture, 30 exercices apres la purge des prises en un
   coup, et Quiet move, 21, dont le badge a 25 n'a jamais pu etre obtenu.
   50 garde Mate in three (82). Le seuil lit THEME_COUNTS : quand le minage
   aura rempli un motif, il reapparait sans rien changer ici.
   Les decomptes sont INSCRITS par le build (jeton de COMPTES_MOTIFS, ~200
   octets) plutot que demandes au reseau : le menu Resoudre et les badges
   sont dessines au demarrage, et un chargement a ce moment-la affichait
   "Couldn't load puzzles" a la moindre coupure, sur une page qui n'en
   charge aucun. */
const SEUIL_MOTIF=50,COMPTES_MOTIFS=__COMPTES_MOTIFS__;
function motifPropose(theme){return ((THEME_COUNTS||COMPTES_MOTIFS)[theme]||0)>=SEUIL_MOTIF;}
/* Motif en cours d'entrainement, ou null. Tant qu'il est pose, l'echelle des
   niveaux est SUSPENDUE : ni montee apres trois reussites, ni descente apres
   quatre erreurs. C'est le point de tout ce mode. Le filtre par motif de
   l'ecran Puzzles faisait l'inverse -- il laissait l'echelle courir et se
   mettait a mentir des la premiere montee, en servant un autre motif que
   celui affiche. Ici l'aparte est explicite : on y entre, on en sort, la
   progression retrouve exactement l'etat ou on l'avait laissee. */
/* motifNiveau est le niveau dans lequel on puise EN CE MOMENT, motifNiveaux
   la liste complete des niveaux qui hebergent ce motif, du plus fourni au
   moins fourni. Presque tous les motifs n'en ont qu'un ; Mate in two en a
   deux depuis le 2026-10-18 (niveaux 7 et 8), Winning capture en avait
   quatre avant la purge des prises en un coup. Quand le
   niveau courant n'a plus de morceau a donner, nextPuzzle() avance dans
   cette liste (2026-09-13) : sans ca le mode s'arretait au premier niveau et
   laissait les trois quarts du motif hors d'atteinte. */
let motifEnCours=null,motifNiveau=1,motifNiveaux=[1];
/* Echelle gelee le temps d'un exercice de Duel d'exercices (duel.js,
   2026-11-22, decision d'Alexandre) : ni montee ni descente de palier. */
let echelleGelee=false;
/* Huit niveaux depuis le 2026-10-18 (voir BANDES dans build_site.js) : les
   quatre paliers de prises ont disparu avec les prises en un coup. */
const LEVELS=[
  {n:1,name:"Mate in one"},
  {n:2,name:"Back-rank mates"},
  {n:3,name:"Forks"},
  {n:4,name:"Pins and skewers"},
  {n:5,name:"Double attacks"},
  {n:6,name:"The winning move"},
  {n:7,name:"Mate in two"},
  {n:8,name:"Deeper mates"}
];
/* Ou retombe un joueur de l'ancienne echelle a dix niveaux (indice = ancien
   niveau). Sans cette table, quelqu'un au niveau 6 (Fourchettes) se serait
   retrouve en "Le coup gagnant", et un niveau 9 ou 10 ecrete au 8. Les
   anciens niveaux 1 a 4 (prises) et 5 (mat en un) repartent au mat en un,
   chacun des autres retrouve sa famille. Se pose une fois, au chargement,
   grace au champ echelle de prog. */
const ECHELLE=2,ANCIENS_NIVEAUX=[1,1,1,1,1,1,3,4,5,6,7];
function migrerNiveau(p){
  if(p&&p.echelle!==ECHELLE){p.level=ANCIENS_NIVEAUX[p.level|0]||1;p.echelle=ECHELLE;}
  return p;
}
/* L'indice suivait autrefois le niveau (1 phrase fixe pour les dix), pas
   l'exercice : "cherche la piece mal protegee" s'affichait par exemple sur
   un mat, puisque le niveau 2 promet ca a tous ses exercices sans exception,
   quel que soit leur theme reel. Mesure sur la banque : le niveau 3
   ("Forks and pins") n'est une vraie fourchette que dans 18% des cas, 59%
   sont de simples prises. Chaque exercice connait deja son theme exact
   (classify() dans gen_puzzles.js) ; l'indice le suit desormais lui, plus le
   niveau. Les dix phrases ci-dessous reprennent presque toutes celles qui
   servaient aux niveaux : bien ecrites individuellement, seulement mal
   rattachees. */
const THEME_HINTS={
  "Mate in one":"One move is enough.",
  "Mate in two":"Your first move forces the reply.",
  "Mate in three":"See two moves ahead, not one.",
  "Back-rank mate":"The back rank is not as safe as it looks.",
  "Smothered mate":"The king is boxed in by its own pieces.",
  "Knight fork":"One piece can attack two at once.",
  "Pawn fork":"One piece can attack two at once.",
  "Double attack":"Two threats, only one defence.",
  "Skewer":"Force the bigger piece to move first.",
  "Pin":"This piece can't move without exposing something bigger behind it.",
  "Winning capture":"Look for the loose piece.",
  "Winning move":"The quiet move is often the strongest.",
  "Long-range attack":"A piece far from the action can still reach this square.",
  "Sacrifice":"Count every capture before you play."
};

/* ==========================================================
   TIME CONTROLS
   ========================================================== */
const TC_CATS=[
  {id:"bullet",label:"Bullet",items:[[1,0],[1,1],[2,1]]},
  {id:"blitz",label:"Blitz",items:[[3,0],[3,2],[5,0],[5,3]]},
  {id:"rapid",label:"Rapid",items:[[10,0],[10,5],[15,10]]},
  {id:"classical",label:"Classical",items:[[30,0],[30,20],[60,0]]},
  {id:"daily",label:"Daily",items:[[1],[3],[7]]},
  {id:"none",label:"No clock",items:[[0,0]]}
];
const TC_NOTES={
  bullet:"Bullet: blink and it's over. The engine will move almost instantly.",
  blitz:"Blitz: the most popular pace online, and the best excuse for a blunder.",
  rapid:"Rapid: enough time to think, not enough to fall asleep. The right place to start.",
  classical:"Classical: long games, no rush. Tea is allowed.",
  daily:"Daily games are played with a friend over a link, one move at a time.",
  none:"No clock: take as long as you like. Nobody is counting."
};
let tcCat="rapid", tcIdx=0;
function tcCurrent(){
  const c=TC_CATS.find(x=>x.id===tcCat);
  return {cat:c.id,item:c.items[Math.min(tcIdx,c.items.length-1)]};
}
function tcLabel(cat,item){
  if(cat==="daily")return t(item[0]===1?"{n} day/move":"{n} days/move",{n:item[0]});
  if(cat==="none")return t("Unlimited");
  return item[0]+"+"+item[1];
}

/* ==========================================================
   INTERFACE
   ========================================================== */
const $=id=>document.getElementById(id);
/* Point de passage unique pour toute ecriture de HTML dans le document
   (2026-09-07). Les 56 assignations a .innerHTML de l'interface passent
   desormais par ici.

   Premier volet de Trusted Types, et le seul qui vaille aujourd'hui. La
   directive require-trusted-types-for n'est PAS activee et ne doit pas
   l'etre tant qu'il n'y a rien de mieux a mettre ici qu'un passe-plat : une
   politique qui rend la chaine telle quelle donnerait l'illusion de la
   protection sans rien changer, et rendrait plus difficile de voir qu'il
   reste du travail. Ce qui a de la valeur des maintenant, c'est le goulot :
   une politique, un assainissement ou une simple trace se posent d'un seul
   geste au lieu de cinquante-six.

   Volontairement STRICT : pas de "if(el)". Un element absent doit lever
   comme avant, sinon on transformerait une erreur bruyante en panne
   silencieuse, et les appels qui doivent tolerer l'absence testent deja
   eux-memes (voir les "if(tt)" de refreshCaptures). */
function poserHtml(el,html){ el.innerHTML=html; return el; }
/* Echappement pour tout texte insere dans une chaine de HTML. Les valeurs
   concernees sont aujourd'hui internes (noms de motifs, traductions), donc
   sures ; l'echappement est la quand meme, parce que la prochaine personne
   qui reutilisera ces gabarits n'aura pas forcement cette garantie en tete. */
function echappe(v){ return String(v==null?"":v)
  .replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;")
  .replace(/"/g,"&quot;").replace(/'/g,"&#39;"); }
const boardEl=$("board");

let mode="home";
let game=new Game();
let flipped=false;
/* Consomme par newGame() : demarre la partie depuis cette position plutot
   que le depart standard, sans changer la signature de newGame() (appelee
   sans argument partout ailleurs). Pose par l'editeur de position (ui3.js,
   "Jouer contre le bot depuis ici"). */
let pendingStartFen=null;
/* Consomme egalement par newGame() : force une partie sans pendule, quel
   que soit le dernier reglage de cadence choisi dans l'onglet Jouer. Pose
   par "Jouer contre le bot depuis ici" (editeur de position) -- reprendre
   la derniere cadence choisie n'aurait aucun sens pour une position deja
   en cours (un chrono frais de 10 minutes sur une fin de partie a trois
   coups, par exemple). */
let pendingNoClock=false;
/* Position venue de l'editeur (12/12, choix A d'Alexandre) : « Jouer contre
   l'ordinateur depuis ici » ouvre l'ecran d'avant-partie de Jouer avec cette
   position sur l'echiquier. Tu y choisis ta couleur et la force ; « Lancer la
   partie » la passe a pendingStartFen, sans pendule. Oubliee des qu'on ouvre
   Jouer autrement. */
let positionAttente=null;
function positionHabiller(){
  const on=!!positionAttente,p=$("settingsPanel");
  if(p)p.classList.toggle("depuis-position",on);
  const ti=$("ordiTitre"),so=$("ordiSous");
  if(ti)ti.textContent=on?t("From your position"):t("Against the computer");
  if(so)so.textContent=on?t("Your position stays on the board. Choose your colour and the computer's strength. No clock."):t("Five levels, from a gentle opponent to an engine that forgives nothing.");
}
/* Animation des deplacements : activee par defaut, desactivable dans les
   preferences. Le reglage est relu au demarrage depuis le stockage local. */
let animOn=true;
/* Dernier coup anime : evite de rejouer l'animation a chaque rendu, car
   render() est appele aussi pour une simple selection de piece. Declare ici
   et non pres de render, qui s'execute avant. */
let lastAnimated=null;
/* Une animation est-elle en cours ? Sert a la reprendre si un rendu survient
   avant sa fin, ce qui arrive des qu'on selectionne une piece. */
let animEnCours=false,animTimer=null;
/* Etat du bouton d'aide des exercices : faux = "Indice", vrai = "Voir la
   solution". Declare ici et non pres de hintPuzzle : loadPuzzle le remet a
   faux et s'execute avant, ce qui provoquerait une erreur de zone morte. */
let hintShown=false;
let selected=-1;
let legalCache=[];
let lastMove=null;
let marks={};
let busy=false;
let myColor=Math.random()<0.5?W:B;
/* colorMode retient le choix du joueur ("w", "b" ou "r"), myColor la couleur
   reellement jouee. En mode aleatoire les deux divergent : le tirage est
   refait a chaque nouvelle partie, et le selecteur doit alors montrer la
   couleur obtenue tout en gardant le mode en memoire.
   « Au hasard » par defaut (2026-11-24, demande d'Alexandre) : avant, Blancs. */
let colorMode="r";
let botLevel=2;
let pendingPromo=null;
let sanList=[];
let mainGame=null,mainSan=null,mainLast=null,mainStarted=false,mainFlipped=false;
/* La partie mise de cote etait-elle finie (2026-12-08) ? Alors la carte
   « Contre l'ordinateur » et l'onglet Jouer proposent une nouvelle partie
   au lieu de la rouvrir (choix A d'Alexandre). */
let mainFini=false;
let gameStarted=false;

/* puzzles */
let puzzle=null,puzzleN=0,puzzleTries=0,puzzleDone=false,puzzleSolPly=0,solCache={};
/* Aides recues sur l'exercice en cours, pour le partage du resultat de
   l'exercice du jour (2026-11-01 ; etoiles depuis le 2026-11-07) : coups
   faux joues, et coups pour lesquels un indice a ete demande. indiceIci
   vaut pour le coup en cours de recherche : un indice redemande sur le
   meme coup ne compte qu'une fois. */
let fautesExo=0,indicesExo=0,indiceIci=false;
/* Horodatage du chargement de l'exercice courant, pour le record "Fastest
   solve" (records personnels, item 3 de la liste "pour plus tard").
   Remis a zero a CHAQUE loadPuzzle() (voir plus bas), y compris pendant un
   Chang Sprint -- sans consequence, puisque finishPuzzle() court-circuite
   avant d'atteindre le code qui lit cette variable pendant un sprint (meme
   garde que pour prog.solved/themeSolved/solveLog). */
let puzzleStartTs=0;
let prog={level:1,solved:0,streak:0,best:0,correctRun:0,wrongRun:0,seen:[],echelle:ECHELLE};
/* Delta de notation du dernier exercice juge (integration ELO) : mis a
   jour par updateRating() (ui2.js), lu par finishPuzzle() juste apres pour
   l'afficher a cote du verdict. Reinitialise a chaque nouvel exercice
   charge (loadPuzzle) pour ne jamais laisser un delta perime s'afficher
   sur l'exercice suivant si jamais l'affichage etait lu avant qu'un nouveau
   delta ne soit calcule. */
let lastRatingDelta=null,eloIdCourant=null;

/* ---------- storage ----------
   window.storage n'existe pas dans un navigateur : cette API vient de
   l'environnement dans lequel le prototype a ete construit. Sans cette
   implementation, tous les appels ci-dessous levent une TypeError, avalee
   par les try/catch, et RIEN n'est jamais enregistre : progression,
   classement, serie, historique des parties et partie entre amis
   disparaissent a chaque rechargement.

   On la reimplemente sur localStorage, avec la meme signature asynchrone
   pour ne rien changer aux appelants. Repli en memoire si le navigateur
   refuse localStorage (navigation privee sur certains Safari, stockage
   plein, cookies tiers bloques dans une iframe). */
(function(){
  if(window.storage&&typeof window.storage.get==="function")return;
  var mem=Object.create(null),usable=false;
  /* Signale une fois que rien n'est plus conserve (2026-09-06). Le repli en
     memoire evitait le plantage, mais en silence : le pied de page continuait
     d'annoncer "progression enregistree sur cet appareil" alors qu'elle
     partait a la fermeture de l'onglet. Sur un site sans compte, ou ce
     mecanisme EST la sauvegarde, c'est la seule promesse qui compte.
     Un drapeau plutot qu'un appel direct : ce bloc s'execute avant que
     l'interface existe, et il ne doit dependre de rien. ui3.js le lit a
     l'initialisation et ecoute l'evenement pour le cas ou le quota saute
     plus tard, en cours de partie. */
  function memoireSeule(){
    if(window.storageMemoireSeule)return;
    window.storageMemoireSeule=true;
    try{window.dispatchEvent(new CustomEvent("chang64:stockage-memoire"));}catch(e){}
  }
  try{
    var probe="chang64:__probe";
    window.localStorage.setItem(probe,"1");
    window.localStorage.removeItem(probe);
    usable=true;
  }catch(e){memoireSeule();}
  function rd(k){
    if(!usable)return mem[k]===undefined?null:mem[k];
    try{return window.localStorage.getItem(k);}catch(e){return mem[k]===undefined?null:mem[k];}
  }
  function wr(k,v){
    mem[k]=v;
    if(!usable)return;
    try{window.localStorage.setItem(k,v);}
    catch(e){usable=false;memoireSeule();}   /* quota depasse : on bascule en memoire */
  }
  function rm(k){
    delete mem[k];
    if(!usable)return;
    try{window.localStorage.removeItem(k);}catch(e){}
  }
  window.storage={
    get:function(key){
      var v=rd(key);
      return Promise.resolve(v===null||v===undefined?null:{key:key,value:v,shared:false});
    },
    set:function(key,value){
      var v=typeof value==="string"?value:JSON.stringify(value);
      wr(key,v);
      return Promise.resolve({key:key,value:v,shared:false});
    },
    "delete":function(key){
      rm(key);
      return Promise.resolve({key:key,deleted:true,shared:false});
    },
    list:function(prefix){
      var out=[],p=prefix||"";
      if(usable){
        try{
          for(var i=0;i<window.localStorage.length;i++){
            var k=window.localStorage.key(i);
            if(k&&k.indexOf(p)===0)out.push(k);
          }
        }catch(e){}
      }else{
        for(var k2 in mem)if(k2.indexOf(p)===0)out.push(k2);
      }
      return Promise.resolve({keys:out,prefix:p,shared:false});
    }
  };
})();

async function saveProg(){try{await window.storage.set("chang64:progress",JSON.stringify(prog));}catch(e){}}
async function loadProg(){
  try{const r=await window.storage.get("chang64:progress");
    if(r&&r.value){prog=Object.assign(prog,migrerNiveau(JSON.parse(r.value)));saveProg();}}catch(e){}
}

/* ==========================================================
   CLOCKS
   ========================================================== */
let clock={enabled:false,w:0,b:0,inc:0,active:null,last:0,flagged:null};
const isFlagged=()=>clock.flagged!==null&&clock.flagged!==undefined;
let clockHist=[];

function clockSetup(){
  const {cat,item}=tcCurrent();
  if(cat==="none"||cat==="daily"){
    clock={enabled:false,w:0,b:0,inc:0,active:null,last:0,flagged:null};
  } else {
    const ms=item[0]*60000;
    clock={enabled:true,w:ms,b:ms,inc:item[1]*1000,active:W,last:Date.now(),flagged:null};
  }
  clockHist=[{w:clock.w,b:clock.b}];
  renderClocks();
}
/* Tant que la partie n'est pas lancee depuis l'overlay de preparation, la
   pendule ne doit pas s'ecouler et l'ordinateur ne doit pas jouer. */
let awaitingStart=false;
/* Le tic des dix dernieres secondes ne sonne qu'une fois par partie. */
let ticTemps=false;
/* Pose par le bandeau de fin : on vient de choisir, inutile de redemander. */
let skipReady=false;
let readyStatus="";
/* Cadence affichee par la fenetre « Pret » : gardee pour la rouvrir au retour sur la partie (27/11). */
let readyTc="";
function clockDrain(){
  if(awaitingStart)return;
  if(!clock.enabled||clock.active===null||isFlagged())return;
  const now=Date.now(),d=now-clock.last;
  clock.last=now;
  if(clock.active===W)clock.w=Math.max(0,clock.w-d); else clock.b=Math.max(0,clock.b-d);
}
function clockAfterMove(mover){
  if(!clock.enabled||isFlagged())return;
  clockDrain();
  if(mover===W)clock.w+=clock.inc; else clock.b+=clock.inc;
  clock.active=mover^1;
  clock.last=Date.now();
  clockHist.push({w:clock.w,b:clock.b});
}
function clockStop(){clockDrain();clock.active=null;}
function fmtTime(ms){
  if(ms<=0)return "0:00";
  const secs=Math.ceil(ms/100)/10;
  const m=Math.floor(secs/60),s=secs-m*60;
  if(ms<20000)return m+":"+(s<10?"0":"")+s.toFixed(1);
  return m+":"+String(Math.floor(s)).padStart(2,"0");
}
/* "Chang" designe l'adversaire, pas le site : chang64 reste le nom du site,
   et le distinguer evite de croire qu'on joue contre la plateforme. */
/* Niveau estime de chaque force (2026-11-18, demande d'Alexandre) : un ordre
   de grandeur, deduit de la profondeur de calcul et de la part de coups au
   hasard, PAS une mesure contre des joueurs classes. D'ou le signe "environ".
   2026-11-19 : valeurs relevees apres mesure (20 parties par duel contre
   Stockfish bride a 1320 et 1600, puis de force a force) : la force 4 sort
   vers 1900, la force 3 vers 1700, les deux autres au moins 450 points plus
   bas chacune. Valeurs arrondies, validees par Alexandre. */
/* 2026-11-21 : les forces sont des points de l'echelle continue du moteur
   (NIVEAU_ELO, engine_browser.js), et une cinquieme, \u00ab A ma mesure \u00bb
   (botLevel 5), joue a l'Elo du joueur contre l'ordinateur. */
const BOT_ELO=NIVEAU_ELO,NIVEAU_MESURE=5;
/* Elo du joueur contre l'ordinateur : prog.eloOrdi.r (classement tenu par le
   chantier Elo, conversation Fable) ; a defaut, son classement d'exercices,
   ramene entre 600 et 1500 ; a defaut, 800. Arrondi a 50. */
/* 2026-12-08 (choix A d'Alexandre) : en Blitz (avec le Bullet) ou en
   Classique, l'Elo de cette famille (prog.eloOrdiF, elo.js) une fois etabli,
   apres 20 parties ; avant, et pour le Rapide, l'Elo Rapide (prog.eloOrdi). */
function eloJoueurOrdi(){
  const fam=tcCat==="bullet"||tcCat==="blitz"?"b":tcCat==="classical"?"c":"r";
  const ef=fam!=="r"&&prog&&prog.eloOrdiF&&prog.eloOrdiF[fam];
  const e=ef&&typeof ef.r==="number"&&ef.n>=20?ef.r:
    prog&&prog.eloOrdi&&typeof prog.eloOrdi.r==="number"?prog.eloOrdi.r:
    prog&&typeof prog.rating==="number"?Math.max(600,Math.min(1500,prog.rating)):800;
  return Math.max(ELO_ORDI_MIN,Math.min(ELO_ORDI_MAX,Math.round(e/50)*50));
}
function eloSouhaite(){return botLevel===NIVEAU_MESURE?eloJoueurOrdi():(NIVEAU_ELO[botLevel]||NIVEAU_ELO[2]);}
/* Force de la partie en cours : fixee au debut de la partie (newGame) pour
   qu'un classement qui bouge ne change pas l'adversaire en cours de route. */
let eloPartieFixe=null;
function eloPartie(){return eloPartieFixe||eloSouhaite();}
/* Force nommee la plus proche, pour les badges propres a chaque force. */
function niveauPartie(){
  if(botLevel!==NIVEAU_MESURE)return botLevel;
  const e=eloPartie();let n=1;
  for(const k of [6,1,2,3,4])if(Math.abs(NIVEAU_ELO[k]-e)<Math.abs(NIVEAU_ELO[n]-e))n=k;
  return n;
}
/* Nom de la force choisie : lu sur le selecteur (deja traduit), ou « Adapte »
   quand l'ordinateur joue a l'Elo du joueur. */
function forceNom(){
  if(botLevel===NIVEAU_MESURE)return t("Adapted");
  const seg=document.getElementById("segLevel"),b=seg&&seg.querySelector('[data-v="'+botLevel+'"] .seg-nom');
  return b?b.textContent.trim():"";
}
function botLabel(){
  const force=forceNom();
  return force?"Chang | "+force+" \u2248 "+eloPartie()+" Elo":"Chang";
}
/* Le selecteur de force et l'interrupteur « S'adapter a mon niveau » suivent
   botLevel (2026-11-21). L'interrupteur allume, les quatre forces s'estompent ;
   en toucher une l'eteint. niveauNomme garde la derniere force nommee, pour la
   retrouver en eteignant. */
let niveauNomme=2;
function syncForce(){
  const seg=document.getElementById("segLevel"),inter=document.getElementById("adapteNiveau");
  const adapte=botLevel===NIVEAU_MESURE;
  if(!adapte&&NIVEAU_ELO[botLevel])niveauNomme=botLevel;
  if(seg){
    seg.classList.toggle("estompe",adapte);
    for(const b of seg.children){
      b.setAttribute("aria-pressed",String(!adapte&&+b.dataset.v===botLevel));
      const e=b.querySelector("[data-elo]");
      if(e)e.textContent=NIVEAU_ELO[+e.dataset.elo]||"";
    }
  }
  /* Rangee qui defile (2026-11-24) : la force choisie reste visible, puis les
     indices du bord (chevron, degrade) suivent. */
  if(seg&&seg.clientWidth){
    const actif=seg.querySelector('[aria-pressed="true"]');
    if(actif&&(actif.offsetLeft<seg.scrollLeft||actif.offsetLeft+actif.offsetWidth>seg.scrollLeft+seg.clientWidth))
      seg.scrollLeft=Math.max(0,actif.offsetLeft-(seg.clientWidth-actif.offsetWidth)/2);
    if(typeof defileMaj==="function"&&seg.parentNode&&seg.parentNode.classList.contains("defile"))defileMaj(seg.parentNode);
  }
  if(inter){
    inter.setAttribute("aria-checked",String(adapte));
    const e=document.getElementById("adapteElo");
    if(e)e.textContent="(\u2248 "+eloJoueurOrdi()+")";
  }
}
/* Pieces capturees et solde materiel, affiches dans la pendule de chaque
   joueur. On reconstitue depuis l'historique plutot que de tenir un compteur
   a part : impossible de desynchroniser, et une annulation de coup se reflete
   toute seule.
   Convention : pion 1, cavalier et fou 3, tour 5, dame 9. Seul le joueur en
   avantage affiche un nombre. */
const VAL_PIECE={p:1,n:3,b:3,r:5,q:9,k:0};
function prises(){
  const par={w:[],b:[]};
  const g=viewGame();
  for(const h of g.history||[]){
    const c=h.m&&h.m.captured;
    if(!c)continue;
    /* la piece prise appartient a l'adversaire du joueur qui a joue */
    const preneur=pC(c)===W?"b":"w";
    par[preneur].push(SYM[pT(c)]);
  }
  const ordre={q:0,r:1,b:2,n:3,p:4};
  for(const k of ["w","b"])par[k].sort((a,b)=>(ordre[a]||9)-(ordre[b]||9));
  /* Le solde se lit sur l'echiquier, plus dans les prises (27/11, partie
     d'Alexandre : deux pions devenus dames, roi seul en face, et l'affichage
     disait -8 pour lui). Une promotion change le materiel sans rien prendre,
     et une dame prise peut n'avoir ete qu'un pion : seul ce qui reste sur
     l'echiquier dit qui mene. Repli sur les prises sans echiquier lisible. */
  const sb=soldeEchiquier(g);
  const val=k=>par[k].reduce((s,x)=>s+(VAL_PIECE[x]||0),0);
  return {w:par.w,b:par.b,solde:sb===null?val("w")-val("b"):sb};
}
function soldeEchiquier(g){
  const b=g&&g.board;
  if(!b||!b.length)return null;
  let s=0;
  for(let sq=0;sq<128;sq++){
    if(sq&0x88){sq+=7;continue;}
    const p=b[sq];
    if(p)s+=(pC(p)===W?1:-1)*(VAL_PIECE[SYM[pT(p)]]||0);
  }
  return s;
}
/* Rangee compacte : les pieces se chevauchent pour tenir sur une ligne, meme
   avec une quinzaine de prises. Le chevauchement ne vaut qu'au sein d'un
   meme type : trois pions pris se tassent en petit tas, mais le tas de pions
   ne se melange pas visuellement a celui des fous. La liste est deja triee
   par type (voir prises() plus haut), donc deux prises voisines du meme
   type sont forcement consecutives dans la boucle. */
/* Hauteur d'une piece prise, en pixels. Sert aussi a calculer sa largeur :
   les deux doivent rester coherents avec la regle .taken .tk du gabarit. */
const TAILLE_PRISE=20;
/* Chevauchement au sein d'un groupe : assez pour que le tas se voie, pas
   assez pour masquer la silhouette du dessous (le pion, piece la plus
   etroite une fois recadree sur sa boite, ne fait que 11px : au-dela on ne
   distinguerait plus qu'une seule piece). Ecart entre deux groupes : plus
   large que l'ancien espacement uniforme de 2px, pour que la coupure entre
   deux types saute aux yeux sans avoir besoin d'un separateur visuel. */
const CHEVAUCHEMENT_GROUPE=-5,ECART_GROUPE=4;
function rangeePrises(liste,couleur,solde){
  /* Toujours retourner la rangee, meme sans aucune prise ni solde (au lieu
     d'une chaine vide) : sinon le bloc pendule demarrait plus bas, puis
     grandissait brusquement des la premiere prise, decalant l'echiquier et
     tout ce qui suit. La hauteur reste ainsi fixe du debut a la fin de la
     partie. */
  const cls="tk"+(couleur==="b"?" noire":""); // "noire" declenche le contour clair, sinon confondue au fond sombre
  let s='<span class="taken">';
  let precedent=null;
  for(const t of liste){
    /* Largeur proportionnelle a la boite englobante : le pion reste plus
       etroit que la dame, comme sur l'echiquier, et chaque piece part de son
       propre bord au lieu d'un vide interne different a chaque fois. */
    const bb=(typeof PIECE_BB!=="undefined"&&PIECE_BB[t])||[0,45];
    const larg=(TAILLE_PRISE*(bb[1]-bb[0])/45).toFixed(1);
    /* Premiere piece de la rangee : pas de marge, elle part du bord (deja
       decale par le padding-left de .taken). Les suivantes reprennent le
       chevauchement ou l'ecart selon qu'elles poursuivent le meme groupe. */
    const marge=precedent===null?0:(precedent===t?CHEVAUCHEMENT_GROUPE:ECART_GROUPE);
    s+='<i class="'+cls+'" style="width:'+larg+'px;margin-left:'+marge+'px">'+pieceSVG(t,couleur,true)+"</i>";
    precedent=t;
  }
  /* Les deux cotes affichent leur solde : celui qui mene en positif, celui
     qui est mene en negatif. Voir qu'on a trois points de retard est aussi
     utile que de voir qu'on en a trois d'avance. */
  if(solde)s+='<b class="adv">'+(solde>0?"+":"\u2212")+Math.abs(solde)+"</b>";
  return s+"</span>";
}
/* Un gain prolonge (mineur du 2026-10-17) peut finir sur un mat : sa ligne,
   validee coup par coup par Stockfish, aboutit au mat sans que ce soit un
   "mat en n" prouve exhaustivement comme les exercices de type "mate".
   L'annoncer "gagnent du materiel" etait faux (544 exercices au 24/10) ;
   "matent en n" promettrait une longueur que rien ne garantit. D'ou un
   enonce neutre, "jouent et gagnent". On rejoue la solution (sept
   demi-coups au plus) plutot que d'ajouter un champ aux donnees. */
function gainFinitParMat(p){
  if(!p||p.type!=="gain"||!p.sol||p.sol.length<3)return false;
  try{
    const g=new Game(p.fen);
    for(const u of p.sol){const m=g.moves().find(x=>g.uci(x)===u);if(!m)return false;g.makeMove(m);}
    return g.moves().length===0&&g.inCheck();
  }catch(e){return false;}
}
function renderClocks(){
  /* Partie en direct (2026-11-19) : ses pendules viennent du serveur. */
  if(typeof directActif==="function"&&directActif()){directPendules();return;}
  /* Le bandeau (noms, pieces prises) vaut pour toute partie, avec ou sans
     pendule. Il etait masque en entier sans pendule : on perdait aussi les
     noms et les prises. Sans pendule, seul le temps disparait (classe
     "untimed", voir le gabarit). */
  const show=mode==="play"&&gameStarted;
  $("clockTop").classList.toggle("hide",!show);
  $("clockBottom").classList.toggle("hide",!show);
  if(!show)return;
  const sansTemps=!clock.enabled;
  $("clockTop").classList.toggle("untimed",sansTemps);
  $("clockBottom").classList.toggle("untimed",sansTemps);
  const topColor=myColor^1,botColor=myColor;
  /* Le temps du coup regarde ne s'affiche que pour une partie finie : tant
     que la partie se joue, la pendule montre le temps qui court, meme quand
     on regarde un coup passe (2026-11-21). */
  const snap=(typeof reviewPly!=="undefined"&&reviewPly!==null&&typeof clockHist!=="undefined"&&clockHist[reviewPly]
      &&!(typeof partieEnCours==="function"&&partieEnCours()))
    ? clockHist[reviewPly] : clock;
  const val=c=>c===W?snap.w:snap.b;
  /* L'adversaire s'appelait "Ordinateur", ce qui ne dit rien. On le nomme,
     et on rappelle sa force : battre "Chang | Coriace" veut dire quelque
     chose, et on sait en permanence contre quoi on joue. Le libelle de force
     est lu sur le selecteur, deja traduit, plutot que maintenu en double. */
  /* Une partie relue depuis « Tes parties » nomme son adversaire d'alors
     (un membre, un ami, l'ordinateur a la force de ce jour-la). */
  $("clockTopName").textContent=(typeof isReviewGame!=="undefined"&&isReviewGame&&typeof revueAdv!=="undefined"&&revueAdv)?revueAdv:botLabel();
  $("clockBottomName").textContent=(typeof isReviewGame!=="undefined"&&isReviewGame&&typeof revueMoi!=="undefined"&&revueMoi)?revueMoi:t("You");
  $("clockTopSwatch").className=topColor===B?"dark":"";
  $("clockBottomSwatch").className=botColor===B?"dark":"";
  $("clockTopTime").textContent=sansTemps?"":fmtTime(val(topColor));
  $("clockBottomTime").textContent=sansTemps?"":fmtTime(val(botColor));
  const set=(el,c)=>{
    el.classList.toggle("active",!sansTemps&&clock.active===c&&!isFlagged());
    el.classList.toggle("low",!sansTemps&&val(c)<20000&&val(c)>0);
    /* Dix dernieres secondes du joueur au trait : les chiffres battent
       (relooking anime, 2026-11-14). */
    el.classList.toggle("tres-bas",!sansTemps&&clock.active===c&&val(c)<10000&&val(c)>0&&!isFlagged());
    el.classList.toggle("flagged",!sansTemps&&clock.flagged===c);
  };
  set($("clockTop"),topColor);
  set($("clockBottom"),botColor);
  /* Pieces prises par chacun, et solde pour celui qui mene. */
  const pr=prises();
  const cle=c=>c===W?"w":"b";
  const soldeDe=c=>(c===W?pr.solde:-pr.solde);
  const tt=$("takenTop"), tb=$("takenBottom");
  if(tt)poserHtml(tt,rangeePrises(pr[cle(topColor)],cle(topColor)==="w"?"b":"w",soldeDe(topColor)));
  if(tb)poserHtml(tb,rangeePrises(pr[cle(botColor)],cle(botColor)==="w"?"b":"w",soldeDe(botColor)));
}
setInterval(()=>{
  if(mode!=="play"||!clock.enabled||isFlagged()||clock.active===null)return;
  clockDrain();
  renderClocks();
  {const moi=myColor===W?clock.w:clock.b;
   if(!ticTemps&&clock.active===myColor&&moi>0&&moi<=10000){ticTemps=true;SON.tic();}}
  if(clock.w<=0||clock.b<=0){
    clock.flagged=clock.w<=0?W:B;
    clock.active=null;
    SON.drapeau();
    const iLost=clock.flagged===myColor;
    const s=$("status");
    const other=clock.flagged^1;
    const g2=game;
    let insufficient=false;
    try{
      let mat=0;
      for(let sq=0;sq<128;sq++){if(sq&0x88){sq+=7;continue;}
        const p=g2.board[sq];
        if(p&&pC(p)===other&&pT(p)!==K&&pT(p)!==N&&pT(p)!==BI)mat++;
        if(p&&pC(p)===other&&(pT(p)===N||pT(p)===BI))mat+=0.5;}
      insufficient=mat<1;
    }catch(e){}
    if(insufficient){s.className="status";s.textContent=t("Flag falls, but there is not enough material to mate. Draw.");
      resultInfo={kind:"draw",title:t("Draw"),sub:s.textContent};}
    else{s.className="status "+(iLost?"lose":"win");
      s.textContent=iLost?t("Your flag fell. The computer wins on time."):t("The computer's flag fell. You win on time.");
      resultInfo={kind:iLost?"lose":"win",title:iLost?t("You lose"):t("You win"),sub:s.textContent};}
    renderClocks();refreshGame();
  }
},100);

/* ==========================================================
   BOARD
   ========================================================== */
function buildBoard(){
  poserHtml(boardEl,"");
  for(let i=0;i<64;i++){
    const d=document.createElement("div");
    d.className="sq";
    /* tabindex roulant : une seule case est atteignable a la tabulation,
       sinon traverser l'echiquier demanderait 64 pressions de Tab. Les
       fleches deplacent ensuite le curseur (voir ui3.js). */
    d.tabIndex=-1;
    d.setAttribute("role","button");
    /* Nom accessible pose des la construction, pas seulement au render()
       (2026-09-06). Quand un shard de /data/ ne repond pas -- avion, cache
       HTTP expire, l'exclusion de /data/ du service worker rendant le cas
       reel -- l'echiquier reste affiche et visible, 340px de large sans
       ancetre masque, mais render() n'a jamais tourne : un lecteur d'ecran
       rencontrait alors 64 boutons sans nom. Un argument seul suffit ici,
       sqLabel() rend le nom de case nu et ne touche pas a ui3.js, donc pas
       de zone morte temporelle a l'appel depuis le haut du fichier. */
    d.setAttribute("aria-label",sqLabel(idxToSq(i)));
    d.addEventListener("click",onSquare);
    d.addEventListener("keydown",ev=>{if(ev.key==="Enter"||ev.key===" "){ev.preventDefault();onSquare(ev);}});
    /* Glisser-depose : uniquement dans l'editeur de position (mode==="edit"),
       et uniquement depuis une case occupee -- une case vide n'a rien a
       glisser, le tap-pour-poser habituel (via le "click" ci-dessus) reste
       seul en jeu dans ce cas. Voir la section dediee dans ui3.js pour le
       detail complet de la mecanique. */
    d.addEventListener("pointerdown",ev=>{
      if(mode!=="edit"||typeof editPointerDown!=="function")return;
      const i=Array.prototype.indexOf.call(boardEl.children,ev.currentTarget);
      const sq=idxToSq(i);
      const p=game.board[sq];
      if(!p)return;
      editPointerDown(ev,{source:"board",sq:sq,piece:p});
    });
    boardEl.appendChild(d);
  }
  /* Une seule case porte tabindex=0. On la pose directement, sans passer par
     setRoving : ui3.js n'est pas encore execute a ce stade et ses variables
     en let seraient en zone morte temporelle. La case 56 est a1, en bas a
     gauche. ui3.js reprend la main ensuite via les fleches et le focus. */
  if(boardEl.children[56])boardEl.children[56].tabIndex=0;
}
function idxToSq(i){
  const r=Math.floor(i/8),f=i%8;
  return flipped?(7-r)*16+(7-f):r*16+f;
}
/* Nom accessible d'une case, dans la langue courante : "e4" si elle est
   vide, "cavalier blanc en f3" / "white knight on f3" si elle est occupee.
   Source unique depuis le 2026-09-06 : c'est le seul endroit ou une case est
   mise en mots. La region live de ui3.js n'annonce plus les cases, le lecteur
   d'ecran lisant deja ce nom au focus ; deux formulations concurrentes
   avaient fini par se contredire sur les 64 cases.
   Les mots viennent de GRAMMAIRE (grammaire.js), evalue avant ui.js depuis
   le 2026-10-25 : il n'y a plus de zone morte au premier render(), ou
   pieceWord (ui3.js) n'existait pas encore. Le try reste : en cas d'echec
   on retombe sur le seul nom de la case, qui reste un nom accessible. */
function sqLabel(sq,p){
  const name="abcdefgh"[fOf(sq)]+(8-rOf(sq));
  if(!p)return name;
  try{
    /* Ordre des mots, accord de la couleur et preposition propres a chaque
       langue : voir GRAMMAIRE.caseOccupee (grammaire.js). */
    return GRAMMAIRE.caseOccupee(LANG,SYM[pT(p)],pC(p)===W,name);
  }catch(e){}
  return name;
}
let reviewGame=null,reviewLast=null;
function viewGame(){return reviewGame||game;}
function render(){
  const g=viewGame();
  const cells=boardEl.children;
  const targets=new Map();
  if(!reviewGame&&selected>=0)for(const m of legalCache)if(m.from===selected)targets.set(m.to,m);
  const checkSq=g.inCheck()?g.kingSq[g.turn]:-1;
  const hl=reviewGame?reviewLast:lastMove;
  for(let i=0;i<64;i++){
    const sq=idxToSq(i),c=cells[i],p=g.board[sq];
    const dark=(fOf(sq)+rOf(sq))%2===1;
    let cls="sq "+(dark?"d":"l");
    if(hl&&(sq===hl.from||sq===hl.to))cls+=" last";
    if(sq===selected)cls+=" sel";
    if(sq===checkSq)cls+=" check";
    /* Voir .sq.prenable : au doigt, glisser cette piece ne doit pas faire
       defiler la page. */
    if(p&&pC(p)===g.turn)cls+=" prenable";
    if(marks[sq])cls+=" "+marks[sq];
    c.className=cls;
    /* Nom accessible de la case (2026-09-05). Sans lui, les 64 cases sont
       des role="button" sans contenu textuel (le SVG des pieces est
       aria-hidden) : un lecteur d'ecran en mode navigation annonce
       "bouton" 64 fois de suite. C'est le seul canal : depuis le
       2026-09-06 la region live n'annonce plus les cases, elle ne faisait
       que repeter ce nom. */
    c.setAttribute("aria-label",sqLabel(sq,p));
    let html="";
    const r=Math.floor(i/8),f=i%8;
    if(r===7)html+='<span class="co f">'+"abcdefgh"[fOf(sq)]+'</span>';
    if(f===0)html+='<span class="co r">'+(8-rOf(sq))+'</span>';
    if(p){const cc=pC(p)===W?"w":"b";
      /* data-sq permet de retrouver la piece apres un rendu : render()
         reconstruit tout le HTML, donc l'element d'origine n'existe plus et
         on ne peut pas l'animer directement. On anime la nouvelle piece en la
         faisant partir de l'ancienne case. */
      html+='<span class="piece" data-sq="'+sq+'" data-p="'+cc+SYM[pT(p)]+'">'+pieceSVG(SYM[pT(p)],cc)+'</span>';}
    if(targets.has(sq))html+=p?'<span class="ring"></span>':'<span class="dot"></span>';
    poserHtml(c,html);
  }
  /* Anime le dernier coup joue, quel que soit le mode : partie, exercice,
     finale ou revue. On compare au coup precedemment anime pour ne pas
     rejouer l'animation a chaque rendu (survol, selection, redimensionnement). */
  const mv=reviewGame?reviewLast:lastMove;
  if(mv&&mv!==lastAnimated){lastAnimated=mv;animateMove(mv);
    /* Echec : la case du roi s'illumine une fois en rouge, au coup qui le
       donne seulement (relooking anime, 2026-11-14). Web Animations plutot
       qu'une classe : render() reecrit les classes des cases a chaque
       passage et couperait l'effet. */
    if(checkSq>=0&&!mouvementCalme()){const kc=cellOf(checkSq);if(kc&&kc.animate)kc.animate([{boxShadow:"inset 0 0 0 0 rgba(228,119,106,.95)"},{boxShadow:"inset 0 0 0 7px rgba(228,119,106,.95)",offset:.3},{boxShadow:"inset 0 0 0 0 rgba(228,119,106,0)"}],{duration:750,easing:"ease-out"});}
    {let etat=0;if(checkSq>=0)etat=g.moves().length?1:(ecranExercice()||mode==="debut"?0:2);SON.coup(mv,etat);}}
  else if(!mv)lastAnimated=null;
  else if(mv&&animEnCours)animateMove(mv,true);   /* rendu pendant l'animation */
  /* Bandeau « Retour à la partie » et lien « Clavier » (ui2.js). */
  if(typeof majRetourPartie==="function")majRetourPartie();
}
/* Glissement de la piece jouee, de sa case de depart vers son arrivee.
   render() ayant recree le HTML, on positionne la nouvelle piece a l'endroit
   de l'ancienne puis on la laisse revenir a zero : le navigateur anime la
   transition. Purement visuel, aucun effet sur la partie. */
/* reprise=true quand render() a eu lieu PENDANT une animation : selectionner
   une piece declenche un rendu, qui recree le HTML et effaçait l'animation en
   plein vol. On la reprend alors la ou elle en etait au lieu de la perdre. */
function animateMove(mv,reprise){
  if(!mv||mouvementCalme())return;
  if(reprise&&!animEnCours)return;
  const dep=cellOf(mv.from), arr=cellOf(mv.to);
  if(!dep||!arr)return;
  const piece=arr.querySelector(".piece");
  if(!piece)return;
  /* On calcule le decalage en cases plutot qu'en pixels : la taille d'une
     case varie avec l'ecran, mais le rapport reste le meme. Utiliser
     offsetLeft directement fonctionne aussi, mais depend d'une mise en page
     deja calculee, ce qui n'est pas garanti au premier rendu. */
  const idx=el=>[...boardEl.children].indexOf(el);
  const iD=idx(dep), iA=idx(arr);
  if(iD<0||iA<0)return;
  const colD=iD%8, ligD=(iD/8)|0, colA=iA%8, ligA=(iA/8)|0;
  const dCol=colD-colA, dLig=ligD-ligA;
  if(!dCol&&!dLig)return;
  const dx=dCol*100, dy=dLig*100;   /* en pourcentage de la case */
  piece.style.transition="none";
  piece.style.transform="translate("+dx+"%,"+dy+"%)";
  piece.style.zIndex="6";
  /* deux images plus tard, pour que le navigateur prenne en compte la
     position de depart avant d'animer */
  animEnCours=true;
  clearTimeout(animTimer);
  animTimer=setTimeout(()=>{animEnCours=false;},200);
  requestAnimationFrame(()=>requestAnimationFrame(()=>{
    piece.style.transition="transform .18s cubic-bezier(.22,.61,.36,1)";
    piece.style.transform="translate(0,0)";
  }));
}
/* Retrouve la case d'un carre : on inverse idxToSq, qui tient compte de
   l'orientation de l'echiquier. */
function cellOf(sq){
  for(let i=0;i<64;i++)if(idxToSq(i)===sq)return boardEl.children[i];
  return null;
}
function prefersReducedMotion(){
  try{return window.matchMedia("(prefers-reduced-motion: reduce)").matches;}catch(e){return false;}
}
/* Une seule question pour tout mouvement pilote en JavaScript (2026-11-14) :
   le systeme demande moins de mouvement, ou les animations sont coupees dans
   les Preferences. Le CSS suit les deux de son cote (media query et
   html[data-mouvement="calme"]) ; ce qui est anime par script (glissement
   des pieces, echiquier de l'accueil, chiffres qui defilent) doit poser
   cette question-ci et montrer directement l'etat final. */
function mouvementCalme(){return prefersReducedMotion()||!animOn;}
/* ---------- sons (2026-11-07) ----------
   Fabriques en Web Audio au moment de les jouer : aucun fichier a charger,
   rien qui sorte du navigateur. Actives par defaut, desactivables dans les
   preferences (sonOn, relu par loadPrefs). Un navigateur n'autorise le son
   qu'apres un geste de l'utilisateur : le contexte audio est cree au premier
   appui, et tant qu'il ne tourne pas, les sons sont simplement ignores (un
   coup restaure au chargement de la page ne sonne pas en differe). */
let sonOn=true;
const SON=(function(){
  let ctx=null,bruit=null,sortie=null;
  /* Volume general (2026-11-15, retour d'Alexandre : "avec un volume un peu
     plus fort c'est mieux") : tous les sons passent par une sortie commune,
     relevee de 5 dB environ, puis par un compresseur qui evite la saturation
     quand plusieurs sons se superposent (accord du mat, fanfare de medaille). */
  const VOLUME_GENERAL=1.8;
  /* 2026-11-23, retour d'Alexandre : sur iPhone, « les sons parfois se
     desactivent toujours ; si je verrouille mon telephone et que je reviens a
     la partie, le son revient ». Apres une interruption (notification, centre
     de controle, autre appli, appel), Safari peut laisser le contexte audio se
     dire "running" alors qu'il est muet, ou "interrupted" sans que resume()
     aboutisse : nos relances ne voyaient rien a relancer. Verrouiller puis
     revenir forcait un vrai redemarrage, d'ou son remede.
     On ne se fie donc plus a l'etat seul. Trois signes qu'un contexte est
     douteux, et dans les trois cas on en fabrique un NEUF au prochain vrai
     geste (c'est ce que fait un rechargement de page, sans recharger) :
     - sur iPhone et iPad, tout retour sur la page et toute interruption
       annoncee par le contexte (douteux) ;
     - son horloge n'avance plus alors qu'il se dit en marche (fige) ;
     - il ne tourne toujours pas une seconde apres une relance (bloque).
     Les deux derniers valent partout, mais cinq fois par page au plus : un
     appareil sans sortie audio a lui aussi une horloge arretee. */
  const IOS=(function(){try{return /iP(hone|ad|od)/.test(navigator.userAgent)||(navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1);}catch(e){return false;}})();
  let douteux=false,refT=0,refReel=0,relanceReel=0,secours=0,neufReel=0;
  function creer(){
    const AC=window.AudioContext||window.webkitAudioContext;
    if(!AC)return;
    ctx=new AC();
    const comp=ctx.createDynamicsCompressor();
    comp.threshold.value=-10;comp.knee.value=8;comp.ratio.value=4;comp.attack.value=0.003;comp.release.value=0.2;
    sortie=ctx.createGain();sortie.gain.value=VOLUME_GENERAL;
    sortie.connect(comp);comp.connect(ctx.destination);
    /* Impulsion de 4 ms, legerement irreguliere : c'est elle qui fait
       vibrer les resonances du choc des pieces. */
    bruit=ctx.createBuffer(1,Math.floor(ctx.sampleRate*0.004),ctx.sampleRate);
    const d=bruit.getChannelData(0);
    for(let i=0;i<d.length;i++)d[i]=Math.sin(Math.PI*i/d.length)*(0.7+0.6*(Math.random()-0.5));
    /* Il vient de naitre : rien a lui reprocher, et pas de second contexte
       dans les trois secondes. */
    refReel=0;relanceReel=0;douteux=false;neufReel=Date.now();
    const c=ctx;
    try{c.addEventListener("statechange",()=>{if(c!==ctx)return;refReel=0;if(c.state!=="running"&&c.state!=="closed")douteux=true;});}catch(e){}
  }
  /* Un contexte neuf a la place de celui qui ne sonne plus. Jamais deux fois
     en moins de trois secondes : un appui envoie plusieurs evenements. */
  function refaire(){
    const now=Date.now();
    if(now-neufReel<3000)return false;
    neufReel=now;
    const vieux=ctx;
    ctx=null;sortie=null;bruit=null;
    try{const p=vieux.close();if(p&&p.catch)p.catch(()=>{});}catch(e){}
    creer();
    return !!ctx;
  }
  /* Son coupe (2026-12-09, piste des blocages de la web app sur iPhone
     apres quelques minutes ailleurs, essai demande par Alexandre) : le site
     ne cree, ne relance ni ne refait plus aucun contexte audio, et ferme
     celui qui tournait. Le son de l'iPhone n'est plus touche du tout. */
  function couper(){
    const vieux=ctx;
    ctx=null;sortie=null;bruit=null;douteux=false;refReel=0;relanceReel=0;
    if(vieux)try{const p=vieux.close();if(p&&p.catch)p.catch(()=>{});}catch(e){}
  }
  function reveiller(e){
    if(!sonOn){if(ctx)couper();return;}
    try{
      if(!ctx||ctx.state==="closed"){ctx=null;creer();if(!ctx)return;}
      /* Sur iPhone, seuls touchend, click et une touche comptent comme un
         geste qui autorise le son : on ne refait rien sur pointerdown. */
      const fort=!e||e.type!=="pointerdown";
      const now=Date.now();
      let fige=false,bloque=false;
      if(ctx.state==="running"){
        relanceReel=0;
        if(!refReel||ctx.currentTime-refT>=0.05){refT=ctx.currentTime;refReel=now;}
        else if(now-refReel>=1000)fige=true;
      }else{
        refReel=0;
        if(relanceReel&&now-relanceReel>=1000)bloque=true;
      }
      if(fort&&((douteux&&IOS)||((fige||bloque)&&secours<5))){
        const etait=douteux&&IOS;
        if(refaire()){douteux=false;if(!etait)secours++;}
      }
      if(fort)douteux=false;
      /* 2026-11-15, plus de son sur iPhone (retour d'Alexandre) : Safari
         met le contexte audio en etat "interrupted" (pas "suspended") apres
         un appel, un passage dans une autre appli ou l'ecran verrouille.
         On ne relancait que "suspended" : le contexte restait muet jusqu'au
         rechargement de la page. On relance donc tout ce qui ne tourne pas. */
      if(ctx.state!=="running"){
        if(!relanceReel)relanceReel=now;
        ctx.resume().catch(()=>{});
      }
    }catch(x){}
  }
  /* Retour sur la page (autre onglet, autre appli) : le prochain appui
     relance le son, mais on tente aussi tout de suite. */
  function retour(){
    if(!sonOn)return;
    refReel=0;douteux=true;
    if(ctx&&ctx.state!=="running"&&ctx.state!=="closed")try{ctx.resume().catch(()=>{});}catch(e){}
  }
  document.addEventListener("visibilitychange",()=>{if(!document.hidden)retour();else refReel=0;});
  window.addEventListener("pageshow",retour);
  window.addEventListener("focus",retour);
  /* "click" en plus : sur iPhone, seuls touchend et click comptent comme un
     geste qui autorise le son ; pointerdown ne suffit pas. */
  for(const ev of ["pointerdown","keydown","touchend","click"])
    document.addEventListener(ev,reveiller,{capture:true,passive:true});
  function pret(){return sonOn&&ctx&&ctx.state==="running";}
  /* Piece de bois posee : une impulsion excite quelques resonances tres
     amorties, puis un passe-bas coupe les aigus. Pas d'oscillateur ici : la
     premiere version en avait un, avec une hauteur qui glissait, et sonnait
     electronique (retour d'Alexandre, 07/11). Les resonances bougent de
     2,5 % a chaque coup, pour que deux coups de suite ne soient pas
     identiques sans changer de volume. */
  function impact(t0,vol,modes,coupure){
    const src=ctx.createBufferSource();src.buffer=bruit;
    const lp=ctx.createBiquadFilter();lp.type="lowpass";lp.frequency.value=coupure;
    const s=ctx.createGain();s.gain.value=vol;
    for(const m of modes){
      const b=ctx.createBiquadFilter();b.type="bandpass";b.frequency.value=m[0]*(0.975+Math.random()*0.05);b.Q.value=m[1];
      const g=ctx.createGain();g.gain.value=m[2];
      src.connect(b);b.connect(g);g.connect(lp);
    }
    lp.connect(s);s.connect(sortie);
    src.start(t0);
  }
  /* [frequence, Q, poids] de chaque resonance */
  const BOIS=[[170,4,0.2],[430,8,2.2],[1020,9,2.5]];
  const BOIS_SEC=[[210,3,0.25],[560,6,2.2],[1350,8,4],[2300,6,3]];
  const posee=t0=>impact(t0,VOL_COUP,BOIS,1600);
  const VOL_COUP=0.85,VOL_PRISE=0.7,VOL_TIC=2;
  /* Note douce, attaque courte et extinction lente. vers = hauteur d'arrivee
     si la note monte. */
  function note(t0,freq,vol,duree,forme,vers){
    const o=ctx.createOscillator();o.type=forme||"sine";o.frequency.setValueAtTime(freq,t0);
    if(vers)o.frequency.exponentialRampToValueAtTime(vers,t0+0.1);
    const g=ctx.createGain();
    g.gain.setValueAtTime(0.0001,t0);
    g.gain.exponentialRampToValueAtTime(vol,t0+0.01);
    g.gain.exponentialRampToValueAtTime(0.0001,t0+duree);
    o.connect(g);g.connect(sortie);
    o.start(t0);o.stop(t0+duree+0.02);
  }
  const MELODIES={
    win:[[523.25,0],[659.25,0.13],[783.99,0.26]],
    lose:[[392,0],[329.63,0.2]],
    draw:[[523.25,0],[523.25,0.2]]
  };
  return {
    reveiller,couper,
    /* etat : 0 rien, 1 echec, 2 mat */
    coup(mv,etat){
      if(!pret())return;
      const t0=ctx.currentTime+0.005;
      const roque=mv&&(mv.flags&96);
      if(roque){posee(t0);posee(t0+0.1);}
      else if(mv&&mv.captured)impact(t0,VOL_PRISE,BOIS_SEC,3200);
      else posee(t0);
      if(mv&&mv.promo)note(t0+0.07,659.25,0.05,0.3,"triangle",987.77);
      const apres=t0+(roque||(mv&&mv.promo)?0.17:0.06);
      if(etat===2)for(const f of [392,523.25,659.25])note(apres,f,0.035,0.5,"triangle");
      else if(etat===1)note(apres,880,0.045,0.25,"triangle");
    },
    reussite(){
      if(!pret())return;
      const t0=ctx.currentTime+0.18;
      note(t0,440,0.085,0.35,"sine");
      note(t0+0.12,659.25,0.085,0.5,"sine");
    },
    erreur(){
      if(!pret())return;
      const t0=ctx.currentTime+0.01;
      const o=ctx.createOscillator();o.type="sine";
      o.frequency.setValueAtTime(240,t0);o.frequency.exponentialRampToValueAtTime(170,t0+0.22);
      const g=ctx.createGain();
      g.gain.setValueAtTime(0.0001,t0);
      g.gain.exponentialRampToValueAtTime(0.09,t0+0.015);
      g.gain.exponentialRampToValueAtTime(0.0001,t0+0.26);
      o.connect(g);g.connect(sortie);
      o.start(t0);o.stop(t0+0.3);
    },
    /* Medaille gagnee (2026-11-15) : un carillon clair qui monte (do, mi,
       sol, do) et tinte longtemps, au moment ou la medaille se pose
       (delai : la chute dure un peu moins d'une seconde). leger : la page
       suivante d'une serie de badges, deux notes seulement. */
    medaille(delai,leger){
      if(!pret())return;
      const t0=ctx.currentTime+(delai||0);
      if(leger){note(t0,1318.51,0.035,0.6,"sine");note(t0+0.08,1975.53,0.03,0.8,"sine");return;}
      note(t0,523.25,0.05,0.9,"triangle");
      [1046.5,1318.51,1567.98,2093].forEach((f,i)=>note(t0+0.07*i,f,0.04,1.1+0.15*i,"sine"));
      note(t0+0.32,3135.96,0.012,0.9,"sine");
    },
    debut(){
      if(!pret())return;
      const t0=ctx.currentTime+0.02;
      note(t0,523.25,0.04,0.2,"triangle");
      note(t0+0.11,659.25,0.04,0.28,"triangle");
    },
    /* resultat : "win", "lose" ou "draw". delai : laisse finir ce qui sonne
       deja (l'accord du mat, la note du drapeau). */
    fin(resultat,delai){
      const m=MELODIES[resultat];
      if(!m||!pret())return;
      const t0=ctx.currentTime+(delai||0);
      m.forEach((n,i)=>note(t0+n[1],n[0],resultat==="win"?0.06:0.05,i===m.length-1?0.55:0.3,resultat==="lose"?"sine":"triangle"));
    },
    tic(){
      if(!pret())return;
      impact(ctx.currentTime+0.005,VOL_TIC,[[1700,10,1]],4000);
    },
    drapeau(){
      if(!pret())return;
      note(ctx.currentTime+0.01,311.13,0.07,0.2,"sine");
    },
    /* Partie en direct (2026-11-21, demande d'Alexandre) : jusque-la, seul le
       debut de partie sonnait, et une nulle proposee ne se voyait que par un
       texte discret. Quatre sons de plus, tous soumis au reglage Sons.
       appel : on attend ma reponse (nulle proposee, revanche demandee,
       invitation recue). Deux tintements montants, deux fois : il ne
       ressemble a aucun son de coup ni de fin de partie. */
    appel(){
      if(!pret())return;
      const t0=ctx.currentTime+0.02;
      for(const d of [0,0.36]){note(t0+d,880,0.06,0.2,"triangle");note(t0+d+0.11,1174.66,0.06,0.3,"triangle");}
    },
    /* refus : ma proposition de nulle est declinee. Deux notes graves, egales. */
    refus(){
      if(!pret())return;
      const t0=ctx.currentTime+0.02;
      note(t0,293.66,0.055,0.16,"sine");note(t0+0.15,293.66,0.055,0.26,"sine");
    },
    /* depart et retour de l'adversaire : deux notes douces, qui descendent
       quand il s'en va et remontent quand il revient. */
    depart(){
      if(!pret())return;
      const t0=ctx.currentTime+0.02;
      note(t0,659.25,0.035,0.2,"sine");note(t0+0.13,493.88,0.035,0.34,"sine");
    },
    retour(){
      if(!pret())return;
      const t0=ctx.currentTime+0.02;
      note(t0,493.88,0.035,0.2,"sine");note(t0+0.13,659.25,0.035,0.34,"sine");
    }
  };
})();
function updateEval(){
  const g=viewGame();
  let cpTrue=null,mate=null;
  if(typeof evalFromAnalysis==="function"){
    const ea=evalFromAnalysis();
    if(ea){cpTrue=ea.cpTrue;mate=ea.mate;}
  }
  if(cpTrue===null&&mate===null)cpTrue=evaluate(g)*(g.turn===W?1:-1);
  /* Position deja finie (27/11, capture d'Alexandre : il venait de mater, la
     barre restait au milieu avec -1.3). Le moteur ne note pas une partie
     finie : on lisait le materiel, ou un « mat en 0 » sans signe qui
     penchait toujours vers les Noirs. Sur un mat, la barre est pleine du
     cote du gagnant et dit « # » ; sur un pat, elle est au milieu. */
  let fin=null;
  try{if(g&&g.moves().length===0)fin=g.inCheck()?(g.turn===W?"0-1":"1-0"):"pat";}catch(e){}
  if(fin){
    const blancs=fin==="1-0",nul=fin==="pat";
    $("evalfill").style.height=(nul?50:blancs?94:6)+"%";
    { const tr=document.querySelector(".evaltrack");
      if(tr)tr.classList.toggle("flipped",!!flipped); }
    $("evalnum").textContent=nul?"½":(blancs?"#":"\u2212#");
    $("evaltxt").textContent=nul?t("Stalemate."):t("Checkmate");
    return;
  }
  const pawnsTrue=(cpTrue||0)/100;
  /* BAR_CAP : ecretage VISUEL de la barre seulement (comme sur chess.com et
     lichess, dont la barre est quasi pleine bien avant un avantage de 10
     pions). Ce plafond ne touche plus le nombre affiche : avant ce
     correctif, Math.max(-10,Math.min(10,...)) ecretait aussi le texte, donc
     "+14.0" restait bloque a "+10.0". Sur un mat force, la barre va au
     maximum du cote gagnant plutot que de suivre un pseudo-score. */
  const BAR_CAP=10;
  const pawnsForBar=mate!==null?(mate>0?BAR_CAP:-BAR_CAP):Math.max(-BAR_CAP,Math.min(BAR_CAP,pawnsTrue));
  /* La hauteur represente toujours la part des Blancs. C'est l'orientation
     de la barre qui suit celle de l'echiquier, pas la valeur. */
  $("evalfill").style.height=(50+pawnsForBar*4.4).toFixed(1)+"%";
  { const tr=document.querySelector(".evaltrack");
    if(tr)tr.classList.toggle("flipped",!!flipped); }
  /* Sur un mat force, chess.com et lichess affichent "M{n}" (le nombre de
     coups jusqu'au mat) plutot qu'une valeur en pions : un score numerique
     n'a pas de sens face a une issue forcee et binaire. */
  $("evalnum").textContent=mate!==null?(mate>0?"M":"\u2212M")+Math.abs(mate):(pawnsTrue>0?"+":"")+pawnsTrue.toFixed(1);
  const el=$("evaltxt");
  const side=(mate!==null?mate>0:pawnsTrue>0)?"White":"Black";
  if(mate!==null)el.textContent=t(side+" mates in {n}",{n:Math.abs(mate)});
  else if(Math.abs(pawnsTrue)<0.6)el.textContent=t("Even position");
  else if(Math.abs(pawnsTrue)<1.6)el.textContent=t(side+" slightly better");
  else if(Math.abs(pawnsTrue)<3.5)el.textContent=t(side+" is better");
  else el.textContent=t(side+" is winning");
}
function onSquare(e){
  const i=Array.prototype.indexOf.call(boardEl.children,e.currentTarget);
  const sq=idxToSq(i);
  if(busy||pendingPromo)return;
  /* Un sprint lance depuis Defis se joue avec mode==="train" : sans ce cas,
     les clics sur l'echiquier etaient ignores et l'exercice ne passait jamais
     au suivant.
     On interroge document.body plutot que la variable rush : celle-ci est
     declaree avec let dans ui2.js, charge APRES ce fichier, donc elle est en
     zone morte ici et typeof la masque silencieusement. La classe rush-on est
     posee sur body au demarrage du sprint, elle est donc fiable. */
  if(document.body.classList.contains("rush-on")){handlePuzzleClick(sq);return;}
  if(mode==="train"){handlePuzzleClick(sq);return;}   /* sprint : traite comme un exercice */
  /* Les finales ont rejoint l'onglet Resoudre, donc mode==="puzzles" : sans
     ce cas, tous leurs clics partaient vers handlePuzzleClick, qui les
     validait contre l'exercice tactique charge auparavant. Aucune piece ne
     bougeait, et l'ecran gardait la position du puzzle precedent. */
  if(typeof enFinales==="function"&&enFinales()){handleEndgameClick(sq);return;}
  if(mode==="play")handleGameClick(sq);
  else if(mode==="friend")handleAmiClick(sq);
  else if(mode==="debut")handleDebutClick(sq);
  else if(mode==="puzzles")handlePuzzleClick(sq);
  /* Entraineur d'ouvertures (2026-12-06) : son ecran est un lot charge a la demande. */
  else if(mode==="ouvertures"){if(typeof ouvClic==="function")ouvClic(sq);}
  else if(mode==="edit"){if(typeof handleEditorClick==="function")handleEditorClick(sq);}
  else if(mode==="analyse"){if(typeof handleAnalyseClick==="function")handleAnalyseClick(sq);}
}
function pickMove(from,to){
  const c=legalCache.filter(m=>m.from===from&&m.to===to);
  if(!c.length)return null;
  if(c.length>1&&c[0].promo)return {promo:c};
  return {move:c[0]};
}
function askPromo(cands,then){
  pendingPromo=true;
  const box=$("promoBtns");poserHtml(box,"");
  const names={5:t("Queen"),4:t("Rook"),3:t("Bishop"),2:t("Knight")};
  for(const t of [Q,R,BI,N]){
    const m=cands.find(x=>x.promo===t); if(!m)continue;
    const b=document.createElement("button");
    poserHtml(b,pieceSVG(SYM[t],game.turn===W?"w":"b"));
    b.setAttribute("aria-label",names[t]);
    b.onclick=()=>{$("promoModal").classList.remove("on");pendingPromo=null;then(m);};
    box.appendChild(b);
  }
  $("promoModal").classList.add("on");
}

/* ==========================================================
   PLAY VS COMPUTER
   ========================================================== */
/* Tant qu'aucune partie n'est active (reglages pas encore lances), le
   plateau lui-meme reste cache : le voir plein de pieces avant meme d'avoir
   choisi couleur/force/cadence laissait croire qu'on pouvait deja jouer, le
   clic ne faisant en realite rien (handleGameClick commence par
   "if(!gameStarted)return", sans aucun signal). Exception : le choix de
   reprise d'une partie sauvegardee (pendingPlaySave) doit rester visible,
   il vit dans ce meme bloc (readyBanner, a l'interieur de .board-wrap).
   Appelee depuis refreshGame() (couvre la quasi-totalite des transitions
   d'etat en mode Jouer) et explicitement depuis showResumeChoice(), le seul
   chemin qui ne passe pas par refreshGame(). */
/* Voir .layout.solo (template.html). Pendant les phases de preparation le
   plateau est masque, mais la grille gardait ses deux colonnes : le contenu
   restait tasse a droite avec un trou a gauche. On repasse alors en colonne
   unique centree. Une seule source de verite, l'etat reel de .board-wrap,
   plutot qu'une liste d'ecrans a tenir a jour ; a rappeler partout ou ce
   masquage change. */
function majLayoutSolo(){
  const bw=document.querySelector(".board-wrap"),al=$("appLayout");
  if(!bw||!al)return;
  al.classList.toggle("solo",bw.classList.contains("hide"));
}
function updatePlayBoardVisibility(){
  const bw=document.querySelector(".board-wrap");
  if(!bw)return;
  const hide=mode==="play"&&!gameStarted&&!positionAttente&&!(typeof pendingPlaySave!=="undefined"&&pendingPlaySave);
  bw.classList.toggle("hide",hide);
  if(mode==="play"){ const bt=$("boardTools"); if(bt)bt.classList.toggle("hide",hide); }
  majLayoutSolo();
}
function refreshGame(){
  legalCache=game.moves();
  render();updateEval();renderSheetInto("sheet",sanList);renderClocks();
  updatePlayBoardVisibility();
  const over=gameOver();
  /* turnline (element "Ta partie" / "Trait aux Blancs.") a ete retire : il
     ne faisait plus que repeter l'overlay de preparation et l'evidence de
     l'echiquier. La seule info utile de ce bloc, l'ouverture detectee, reste
     affichee via #opening ; le reste (echec, calcul en cours, resultat)
     continue de vivre dans #status, qui portait deja ces messages. */
  if(typeof afterGameRender==="function")afterGameRender(over);
  $("btnNew").textContent=gameStarted?t("New game"):t("Start game");
  $("btnResign").disabled=!gameStarted||(over&&resigned===null);
  /* Masque plutot que grise tant qu'aucune partie n'existe : "Abandonner"
     une partie qui n'a jamais commence n'a pas de sens a montrer du tout,
     grise sans explication ou pas (meme principe que "Annuler mon coup"
     en mode Entre amis). Reste disponible (grise selon la ligne au-dessus)
     une fois qu'une partie a reellement existe, y compris terminee. */
  $("btnResign").classList.toggle("hide",!gameStarted);
  $("btnHint").disabled=busy||(typeof gameFinished==="function"&&!gameFinished()&&!isReviewGame);
  /* Ces trois blocs n'ont un sens que lorsqu'il y a effectivement une partie
     (en cours ou terminee) a montrer/exporter/analyser : masques plutot que
     laisses vides ou desactives sans explication pendant le parametrage.
     Revue : jamais pendant le parametrage NI pendant qu'on joue (l'analyse
     reste bloquee tant que la partie n'est pas finie, deja le cas plus bas
     dans ce fichier) -- seulement une fois la partie finie, ou en train de
     revoir un PGN importe. Feuille de partie et export PGN : des qu'il y a
     au moins un coup a montrer/exporter, meme en cours de partie. */
  {
    const hasMoves=sanList.length>0;
    const finished=(typeof gameFinished==="function"&&gameFinished())||(typeof isReviewGame!=="undefined"&&isReviewGame);
    const sp=$("scoresheetPanel"); if(sp)sp.classList.toggle("hide",!hasMoves);
    const rp=$("reviewPanel"); if(rp)rp.classList.toggle("hide",!finished);
    /* Une fois la partie finie, le bloc "Revue" est ce qu'on vient chercher,
       mais il se retrouvait en quatrieme position : les reglages redeviennent
       visibles juste au-dessus, et la feuille de partie le precede. Plutot
       que de deplacer le HTML (l'ordre du document sert la lecture au clavier
       pendant la partie), on reordonne visuellement le temps de la revue :
       voir #pane-play.revue dans la feuille de style. */
    const pv=$("pane-play"); if(pv)pv.classList.toggle("revue",!!finished);
    const pe=$("pgnExportRow"); if(pe)pe.classList.toggle("hide",!hasMoves);
    /* Le bloc ouverture/statut n'a rien a montrer avant qu'une partie
       n'existe (l'instruction correspondante vit desormais dans la bulle
       (i) de "Reglages", voir template.html) : masque pendant le
       parametrage, reapparait avec la partie pour le statut en direct. */
    const stp=$("statusPanel"); if(stp)stp.classList.toggle("hide",!gameStarted);
    /* Reglages et PGN n'ont plus rien a faire une fois la partie
       reellement en cours : le choix de couleur/force/cadence est deja
       fait (et verrouille juste apres), et importer un PGN reecraserait la
       partie en train de se jouer. Les deux redeviennent utiles avant que
       la partie ne commence, ou une fois qu'elle est terminee (choisir la
       suivante, exporter celle qui vient de se jouer). */
    const midGame=gameStarted&&!finished;
    /* 2026-11-21 (remarque d'Alexandre) : en revue aussi, les reglages
       s'effacent. Ils restaient affiches sous la feuille de partie, sans
       servir, et allongeaient l'ecran. « Nouvelle partie », dans le bloc de la
       revue, les ramene ; « Revanche » relance avec les memes, mais seulement
       pour la partie qu'on vient de finir (pas pour une partie rouverte). */
    const gp=$("settingsPanel"); if(gp)gp.classList.toggle("hide",midGame||finished);
    /* 2026-11-29 (choix d'Alexandre) : « Nouvelle partie » part aussi d'une
       partie rouverte (ancienne partie, PGN charge) : lancee depuis Analyser,
       elle laissait l'onglet Analyser allume. Les deux boutons ne restent
       qu'apres la partie qu'on vient de finir ; sans eux, la rangee s'efface. */
    { const relue=!!(typeof isReviewGame!=="undefined"&&isReviewGame);
      const rv=$("btnRevanche"); if(rv)rv.classList.toggle("hide",relue);
      const rn=$("btnRevueNouvelle"); if(rn)rn.classList.toggle("hide",relue);
      const rs=$("revueSuite"); if(rs)rs.classList.toggle("hide",relue); }
    /* 2026-11-22 : le bloc ne porte plus que l'export ; sans coup a exporter, il n'a rien a montrer. */
    const pp=$("pgnPanel"); if(pp)pp.classList.toggle("hide",midGame||!hasMoves);
    /* "Abandonner" n'a plus de sens une fois la partie finie (2026-11-18).
       La liste des anciennes parties n'est plus sous la partie : elle est
       dans Analyser depuis le 2026-11-29 (parties.js). */
    $("btnResign").classList.toggle("hide",!gameStarted||!!finished);
  }
  /* (le verrouillage en cours de partie, plus bas, a le dernier mot) */

  /* Pendant une partie en cours, seul "Abandonner" reste actif.
     Deux raisons distinctes :
     - changer de couleur relancait immediatement une nouvelle partie et
       faisait disparaitre celle en cours sans prevenir ;
     - un bouton "Analyser la partie" cliquable pendant qu'on joue laisse
       croire qu'il peut servir a trouver le meilleur coup (Stockfish tourne
       derriere ce bouton depuis la fusion des deux moteurs). Il ne le peut
       pas, l'analyse reste bloquee tant que la partie n'est pas finie, mais
       aux echecs le soupcon de triche suffit a poser probleme : mieux vaut
       lever toute ambiguite. */
  /* Une partie relue depuis « Tes parties » n'est jamais « en cours », meme
     si sa derniere position a encore des coups (abandon, temps ecoule) :
     sans cela « Analyser la partie » et « Nouvelle partie » restaient grises
     pendant sa relecture (2026-11-21). */
  const enCours=gameStarted&&!over&&!(typeof isReviewGame!=="undefined"&&isReviewGame);
  /* Sauvegarde/effacement de la partie en cours (mode Jouer uniquement,
     jamais pendant une revue de PGN importe). Voir la section 20 de ui2.js
     pour le detail : un coup vient d'etre joue -> on sauvegarde ; la partie
     vient de se terminer (mat, pat, abandon, temps) -> on efface, sinon une
     partie finie resterait proposee a la reprise par erreur. */
  if(typeof isReviewGame==="undefined"||!isReviewGame){
    if(enCours){if(typeof savePlay==="function")savePlay();}
    else if(gameStarted){if(typeof clearPlaySave==="function")clearPlaySave();}
  }
  /* En mode aleatoire, le selecteur montre la couleur tiree pendant la
     partie et le mode choisi en dehors : son etat depend donc du deroulement
     et doit etre rafraichi ici. */
  if(typeof syncColorSeg==="function")syncColorSeg();
  const geler=el=>{const e=$(el);if(e)e.disabled=enCours;};
  geler("btnNew");
  /* "Voir le meilleur coup" appartient a la revue d'apres-partie. Il etait
     deja sans effet pendant une partie, mais il apparaissait actif parmi les
     commandes de jeu, ce qui laissait croire qu'il pouvait aider a jouer. Il
     est desormais explicitement grise, comme le reste. */
  geler("btnHint");
  /* "Analyser la partie" : ne pas contrarier son propre etat. Pendant le
     telechargement de Stockfish ou le calcul de l'analyse, il se desactive
     lui-meme (voir ui3.js) et change son libelle ; on ne doit surtout pas le
     rallumer entre-temps, d'ou le test sur son texte plutot que sur enCours
     seul. */
  {
    const ba=$("btnAnalyse");
    if(ba){
      const enTrain=ba.textContent!==t("Analyse this game");
      if(enCours)ba.disabled=true;
      else if(!enTrain)ba.disabled=!(isReviewGame||(typeof gameFinished==="function"&&gameFinished()))&&!analysis;
    }
  }
  for(const seg of ["segColor","segLevel"]){
    const g=$(seg);
    if(g)for(const b of g.children)b.disabled=enCours;
  }
  { const a=$("adapteNiveau"); if(a)a.disabled=enCours; }
  /* Entrainement : choisi avant la partie, jamais pendant (apprendre.js). */
  { const a=$("entrainementSwitch"); if(a)a.disabled=enCours; }
  /* L'Elo du joueur bouge apres chaque partie classee : l'interrupteur le dit. */
  syncForce();
  for(const seg of ["tcCats2","tcChips2"]){
    const g=$(seg);
    if(g)for(const b of g.children)b.disabled=enCours;
  }
}
let resultInfo=null,resigned=null;
function gameOver(){
  if(resigned!==null)return true;
  if(isFlagged())return true;
  if(!legalCache.length||game.isDraw()){
    const s=$("status");
    if(game.isCheckmate()){
      const won=(game.turn===W?B:W)===myColor;
      s.className="status "+(won?"win":"lose");
      s.textContent=won?t("Checkmate. You win."):t("Checkmate. The computer wins.");
      resultInfo={kind:won?"win":"lose",title:won?t("You win"):t("You lose"),sub:s.textContent};
    } else {
      s.className="status";
      s.textContent=game.isStalemate()?t("Stalemate. The game is drawn."):t("The game is drawn.");
      resultInfo={kind:"draw",title:t("Draw"),sub:s.textContent};
    }
    clockStop();
    return true;
  }
  return false;
}
function handleGameClick(sq){
  if(!gameStarted)return;
  if(reviewGame){exitReview();return;}
  /* Partie relue (2026-11-29, remarque d'Alexandre) : l'echiquier sert a
     regarder, rien d'autre. Une partie finie par abandon, au temps ou
     quittee laissait jouer un coup, et l'ordinateur repondait. */
  if(typeof isReviewGame!=="undefined"&&isReviewGame)return;
  if(resigned!==null)return;
  if(isFlagged())return;
  if(!legalCache.length||game.isDraw())return;
  if(game.turn!==myColor)return;
  const p=game.board[sq];
  if(selected>=0){
    const r=pickMove(selected,sq);
    if(r){
      marks={};
      if(r.promo){askPromo(r.promo,m=>playUser(m));selected=-1;render();return;}
      playUser(r.move);return;
    }
  }
  if(p&&pC(p)===game.turn){selected=sq;marks={};} else selected=-1;
  render();
}
function playUser(m){
  if(typeof isReviewGame!=="undefined"&&isReviewGame)return;   /* partie relue : voir handleGameClick */
  sanList.push(game.san(m));
  game.makeMove(m);lastMove=m;selected=-1;marks={};
  clockAfterMove(myColor);
  /* busy doit etre pose AVANT refreshGame, sinon le bouton Reprendre est
     rallume puis eteint dans la meme foulee, et reste actif pendant que le
     moteur calcule. Cliquer a ce moment-la annulerait un coup sur une
     position que le moteur est en train d'analyser. */
  const suite=!isFlagged()&&legalCache.length&&!game.isDraw();
  if(suite)busy=true;
  refreshGame();
  if(!suite)return;
  $("status").className="status";
  $("status").textContent=t("The computer is thinking…");
  $("btnHint").disabled=true;
  lancerOrdi();
}
/* Repertoire d'ouvertures de l'ordinateur (2026-11-17, demande d'Alexandre :
   des ouvertures plus habituelles, plus humaines, et variees). Jusqu'ici il
   calculait des le premier coup : il jouait toujours la meme chose, jamais
   1.e4 e5, et aux niveaux faciles il lui arrivait de sortir un coup au
   hasard des le debut.
   Cle : les coups deja joues (sans + ni #), separes par une espace.
   Valeur : les coups possibles, chacun suivi de son poids. Les lignes sont
   les grandes ouvertures classiques ; des que la partie en sort (le joueur
   joue autre chose, ou la ligne s'arrete), l'ordinateur reprend son calcul
   comme avant. Les niveaux faciles suivent le livre moins longtemps :
   un debutant n'affronte pas huit coups de theorie.
   tests/check_ouvertures_ordi.js verifie que chaque ligne est jouable. */
const BOT_OUVERTURES={
  "":"e4 5|d4 3|Nf3 1|c4 1",
  "e4":"e5 5|c5 3|e6 1|c6 1",
  "d4":"d5 4|Nf6 4",
  "Nf3":"d5 3|Nf6 3",
  "c4":"e5 3|Nf6 3|c5 1|e6 1",
  /* 1.e4 e5 */
  "e4 e5":"Nf3 8|Bc4 1|Nc3 1",
  "e4 e5 Nf3":"Nc6 8|Nf6 2|d6 1",
  "e4 e5 Nf3 Nc6":"Bc4 4|Bb5 4|d4 2|Nc3 1",
  "e4 e5 Nf3 Nc6 Bc4":"Bc5 4|Nf6 4",
  "e4 e5 Nf3 Nc6 Bc4 Bc5":"c3 3|d3 3|O-O 2",
  "e4 e5 Nf3 Nc6 Bc4 Bc5 c3":"Nf6 6",
  "e4 e5 Nf3 Nc6 Bc4 Bc5 d3":"Nf6 6",
  "e4 e5 Nf3 Nc6 Bc4 Nf6":"d3 4|Nc3 2|Ng5 2",
  "e4 e5 Nf3 Nc6 Bc4 Nf6 d3":"Bc5 4|Be7 2",
  "e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5":"d5 6",
  "e4 e5 Nf3 Nc6 Bb5":"a6 5|Nf6 3",
  "e4 e5 Nf3 Nc6 Bb5 a6":"Ba4 6|Bxc6 1",
  "e4 e5 Nf3 Nc6 Bb5 a6 Ba4":"Nf6 6",
  "e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6":"O-O 6",
  "e4 e5 Nf3 Nc6 Bb5 Nf6":"O-O 4|d3 3",
  "e4 e5 Nf3 Nc6 d4":"exd4 6",
  "e4 e5 Nf3 Nc6 d4 exd4":"Nxd4 5|Bc4 1",
  "e4 e5 Nf3 Nc6 d4 exd4 Nxd4":"Nf6 4|Bc5 3",
  "e4 e5 Nf3 Nc6 Nc3":"Nf6 6",
  "e4 e5 Nf3 Nf6":"Nxe5 4|Nc3 2|d4 1",
  "e4 e5 Nf3 Nf6 Nxe5":"d6 6",
  "e4 e5 Nf3 Nf6 Nxe5 d6":"Nf3 6",
  "e4 e5 Nf3 Nf6 Nxe5 d6 Nf3":"Nxe4 6",
  "e4 e5 Nf3 d6":"d4 6",
  "e4 e5 Nf3 d6 d4":"exd4 4|Nf6 2",
  "e4 e5 Bc4":"Nf6 4|Bc5 2|Nc6 2",
  "e4 e5 Nc3":"Nf6 4|Nc6 3",
  /* Sicilienne */
  "e4 c5":"Nf3 7|Nc3 2|c3 1",
  "e4 c5 Nf3":"d6 4|Nc6 3|e6 3",
  "e4 c5 Nf3 d6":"d4 6",
  "e4 c5 Nf3 d6 d4":"cxd4 6",
  "e4 c5 Nf3 d6 d4 cxd4":"Nxd4 6",
  "e4 c5 Nf3 d6 d4 cxd4 Nxd4":"Nf6 6",
  "e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6":"Nc3 6",
  "e4 c5 Nf3 Nc6":"d4 5|Bb5 2",
  "e4 c5 Nf3 Nc6 d4":"cxd4 6",
  "e4 c5 Nf3 Nc6 d4 cxd4":"Nxd4 6",
  "e4 c5 Nf3 Nc6 d4 cxd4 Nxd4":"Nf6 4|g6 2|e5 1",
  "e4 c5 Nf3 e6":"d4 6",
  "e4 c5 Nf3 e6 d4":"cxd4 6",
  "e4 c5 Nf3 e6 d4 cxd4":"Nxd4 6",
  "e4 c5 Nf3 e6 d4 cxd4 Nxd4":"Nc6 3|a6 3|Nf6 2",
  "e4 c5 Nc3":"Nc6 5|d6 2",
  "e4 c5 c3":"Nf6 3|d5 3",
  /* Francaise, Caro-Kann, Scandinave, Pirc, Alekhine */
  "e4 e6":"d4 6",
  "e4 e6 d4":"d5 6",
  "e4 e6 d4 d5":"Nc3 3|e5 2|exd5 2|Nd2 1",
  "e4 e6 d4 d5 Nc3":"Nf6 3|Bb4 3",
  "e4 e6 d4 d5 e5":"c5 6",
  "e4 e6 d4 d5 e5 c5":"c3 6",
  "e4 e6 d4 d5 exd5":"exd5 6",
  "e4 c6":"d4 6",
  "e4 c6 d4":"d5 6",
  "e4 c6 d4 d5":"Nc3 3|e5 3|exd5 2",
  "e4 c6 d4 d5 Nc3":"dxe4 6",
  "e4 c6 d4 d5 Nc3 dxe4":"Nxe4 6",
  "e4 c6 d4 d5 Nc3 dxe4 Nxe4":"Bf5 4|Nd7 2|Nf6 2",
  "e4 c6 d4 d5 e5":"Bf5 5|c5 1",
  "e4 c6 d4 d5 exd5":"cxd5 6",
  "e4 d5":"exd5 6",
  "e4 d5 exd5":"Qxd5 4|Nf6 2",
  "e4 d5 exd5 Qxd5":"Nc3 6",
  "e4 d5 exd5 Qxd5 Nc3":"Qa5 4|Qd6 2",
  "e4 d6":"d4 6",
  "e4 d6 d4":"Nf6 6",
  "e4 d6 d4 Nf6":"Nc3 6",
  "e4 d6 d4 Nf6 Nc3":"g6 5|e5 1",
  "e4 g6":"d4 6",
  "e4 g6 d4":"Bg7 6",
  "e4 Nf6":"e5 6",
  "e4 Nf6 e5":"Nd5 6",
  "e4 Nf6 e5 Nd5":"d4 6",
  "e4 Nf6 e5 Nd5 d4":"d6 6",
  /* 1.d4 d5 */
  "d4 d5":"c4 6|Nf3 2|Bf4 2",
  "d4 d5 c4":"e6 4|c6 3|dxc4 2",
  "d4 d5 c4 e6":"Nc3 4|Nf3 3",
  "d4 d5 c4 e6 Nc3":"Nf6 6",
  "d4 d5 c4 e6 Nc3 Nf6":"Bg5 3|Nf3 3|cxd5 2",
  "d4 d5 c4 e6 Nc3 Nf6 Bg5":"Be7 5|Nbd7 2",
  "d4 d5 c4 e6 Nf3":"Nf6 6",
  "d4 d5 c4 e6 Nf3 Nf6":"Nc3 5|g3 2",
  "d4 d5 c4 c6":"Nf3 5|Nc3 3",
  "d4 d5 c4 c6 Nf3":"Nf6 6",
  "d4 d5 c4 c6 Nf3 Nf6":"Nc3 5|e3 2",
  "d4 d5 c4 c6 Nc3":"Nf6 6",
  "d4 d5 c4 dxc4":"Nf3 4|e3 2|e4 2",
  "d4 d5 c4 dxc4 Nf3":"Nf6 6",
  "d4 d5 c4 dxc4 Nf3 Nf6":"e3 6",
  "d4 d5 Nf3":"Nf6 6",
  "d4 d5 Nf3 Nf6":"c4 4|Bf4 2|e3 1",
  "d4 d5 Bf4":"Nf6 5|c5 2",
  "d4 d5 Bf4 Nf6":"e3 5|Nf3 2",
  "d4 d5 Bf4 Nf6 e3":"c5 3|e6 3",
  /* 1.d4 Cf6 */
  "d4 Nf6":"c4 6|Nf3 3|Bf4 1",
  "d4 Nf6 c4":"e6 4|g6 4|c5 1",
  "d4 Nf6 c4 e6":"Nc3 4|Nf3 4",
  "d4 Nf6 c4 e6 Nc3":"Bb4 4|d5 3",
  "d4 Nf6 c4 e6 Nc3 Bb4":"e3 3|Qc2 3|Nf3 2",
  "d4 Nf6 c4 e6 Nf3":"d5 3|b6 3",
  "d4 Nf6 c4 e6 Nf3 b6":"g3 4|a3 2|Nc3 2",
  "d4 Nf6 c4 g6":"Nc3 6",
  "d4 Nf6 c4 g6 Nc3":"Bg7 4|d5 3",
  "d4 Nf6 c4 g6 Nc3 Bg7":"e4 6",
  "d4 Nf6 c4 g6 Nc3 Bg7 e4":"d6 6",
  "d4 Nf6 c4 g6 Nc3 Bg7 e4 d6":"Nf3 4|f3 2|Be2 2",
  "d4 Nf6 c4 g6 Nc3 d5":"cxd5 4|Nf3 3",
  "d4 Nf6 c4 g6 Nc3 d5 cxd5":"Nxd5 6",
  "d4 Nf6 c4 c5":"d5 6",
  "d4 Nf6 Nf3":"d5 3|e6 3|g6 3",
  "d4 Nf6 Nf3 d5":"c4 4|Bf4 2",
  "d4 Nf6 Nf3 e6":"c4 5|Bf4 1",
  "d4 Nf6 Nf3 g6":"c4 4|g3 2",
  "d4 Nf6 Bf4":"d5 3|e6 2|g6 2",
  /* 1.Cf3 et 1.c4 */
  "Nf3 d5":"d4 3|c4 3|g3 2",
  "Nf3 d5 d4":"Nf6 6",
  "Nf3 d5 c4":"e6 3|c6 3|d4 1",
  "Nf3 d5 g3":"Nf6 4|c5 2",
  "Nf3 Nf6":"d4 3|c4 3|g3 2",
  "Nf3 Nf6 d4":"d5 3|e6 2|g6 2",
  "Nf3 Nf6 c4":"e6 3|g6 3|c5 2",
  "Nf3 Nf6 g3":"d5 3|g6 3",
  "c4 e5":"Nc3 6",
  "c4 e5 Nc3":"Nf6 4|Nc6 3",
  "c4 e5 Nc3 Nf6":"Nf3 4|g3 3",
  "c4 e5 Nc3 Nc6":"g3 4|Nf3 3",
  "c4 Nf6":"Nc3 4|Nf3 2|d4 2",
  "c4 Nf6 Nc3":"e5 3|e6 3|g6 2",
  "c4 c5":"Nf3 3|Nc3 3",
  "c4 c5 Nf3":"Nf6 4|Nc6 3",
  "c4 c5 Nc3":"Nc6 4|Nf6 3",
  "c4 e6":"Nc3 3|d4 3|Nf3 2",
  "c4 e6 d4":"d5 4|Nf6 3"
};
/* Nombre de demi-coups (les deux camps) pendant lesquels l'ordinateur suit
   le repertoire, selon sa force. */
/* Remplace par livreOrdi(elo) dans engine_browser.js (2026-11-21). */
/* Boss joue avec les Noirs (chapitre 21, 2026-12-03) : il part de la position
   de depart et suit le repertoire, en ouvrant par e4 ou d4, les deux coups que
   le chapitre apprend a contrer. Sans cela il jouait toujours Cc3. */
function bossAvecNoirs(){
  return typeof cheminPartieActive==="function"&&cheminPartieActive()&&myColor===B&&gameStartFen===new Game().fen();
}
function botLivre(){
  const boss=typeof gameStartFen!=="undefined"&&!!gameStartFen&&bossAvecNoirs();
  if(typeof gameStartFen!=="undefined"&&gameStartFen&&!boss)return null;
  if(sanList.length>=livreOrdi(eloPartie()))return null;
  const propre=x=>x.replace(/[+#!?]/g,"");
  const e=boss&&!sanList.length?"e4 5|d4 4":BOT_OUVERTURES[sanList.map(propre).join(" ")];
  if(!e)return null;
  const choix=e.split("|").map(x=>{const p=x.split(" ");return {san:p[0],poids:+p[1]||1};});
  let tirage=Math.random()*choix.reduce((a,c)=>a+c.poids,0),voulu=choix[choix.length-1].san;
  for(const c of choix){tirage-=c.poids;if(tirage<0){voulu=c.san;break;}}
  return game.moves().find(m=>propre(game.san(m))===voulu)||null;
}
/* Temps de reflexion de l'ordinateur (2026-11-21, demande d'Alexandre : il
   jouait instantanement). Un delai au hasard, comme un joueur : 1 a 3 s en
   rapide et lente, 0,7 a 2 s en blitz, 0,3 a 1 s en bullet, moitie moins
   dans les premiers coups, presque rien quand un seul coup est possible. Il
   est pris sur la pendule de l'ordinateur (elle tourne deja) et plafonne a
   1/30 de son temps restant : il ne perd jamais au temps a cause de lui. Le
   temps de calcul est deduit. Sous jsdom (tests), aucun delai. */
const calculOrdi=()=>Math.round(profilOrdi(eloPartie()).t*.5);
function delaiOrdi(){
  if(/jsdom/i.test((navigator&&navigator.userAgent)||""))return 60;
  const depart=clock.enabled&&clockHist&&clockHist[0]?clockHist[0].w:0;
  let a=1000,b=3000;
  if(clock.enabled&&depart<180000){a=300;b=1000;}
  else if(clock.enabled&&depart<600000){a=700;b=2000;}
  if(sanList.length<6){a/=2;b/=2;}
  if(game.moves().length===1){a=Math.min(a,300);b=Math.min(b,500);}
  let d=a+Math.random()*(b-a);
  if(clock.enabled){const reste=myColor===W?clock.b:clock.w;d=Math.min(d,reste/30);}
  return Math.max(sanList.length<6?500:250,Math.round(d-calculOrdi()));
}
/* Programme le coup de l'ordinateur. Si, pendant le delai, la partie a
   change (nouvelle partie, autre onglet), le coup n'est pas joue : il le
   sera au retour sur cette partie (voir ordiEnSuspens dans setMode). */
let ordiEnSuspens=null;
function lancerOrdi(){
  const g0=game;
  busy=true;
  setTimeout(()=>{
    if(game!==g0||mode!=="play"){ordiEnSuspens=g0;return;}
    botMove();
  },delaiOrdi());
}
function botMove(){
  if(isFlagged()){busy=false;refreshGame();return;}
  if(resigned!==null||game.turn===myColor||!game.moves().length){busy=false;return;}
  /* Profondeurs relevees apres optimisation du moteur. Auparavant, le niveau
     4 demandait 3,7 s pour atteindre la profondeur 4 mais n'en avait que 1,5 :
     il etait coupe en cours de route et jouait en realite comme le niveau 3.
     Le moteur atteint desormais la profondeur 4,8 en moyenne dans ce meme
     budget, ce qui rend le palier 5 accessible et l'echelle enfin croissante.
     Mesure : profondeur 5 bat profondeur 4 par 5,5 a 2,5. */
  const conf={t:profilOrdi(eloPartie()).t};
  let budget=conf.t;
  if(clock.enabled){
    const left=(myColor===W?clock.b:clock.w);
    budget=Math.max(50,Math.min(conf.t,left/25));
  }
  /* Forces 1 et 2 : erreur plausible plutot que coup au hasard, voir
     coupOrdinateur dans engine_browser.js (2026-11-21). */
  let mv=botLivre();
  if(!mv)mv=coupOrdinateur(game,eloPartie(),budget);
  if(!mv){busy=false;refreshGame();return;}
  /* Le joueur regardait un coup passe : la reponse de l'ordinateur le ramene
     a la position actuelle, avec son deplacement et son son (2026-11-21). */
  if(reviewGame&&typeof vueActuelle==="function")vueActuelle();
  sanList.push(game.san(mv));
  game.makeMove(mv);lastMove=mv;busy=false;
  clockAfterMove(myColor^1);
  refreshGame();
  if(!gameOver()){
    const s=$("status");s.className="status";
    s.textContent=game.inCheck()?t("Check. Your move."):t("Your move.");
  }
}
/* at : le nombre de coups joues dans la position affichee, quand on regarde
   un coup passe (2026-11-21) ; sans lui, le dernier coup. */
/* Meme rendu que le bandeau de coups (coupHtml, ui2.js). */
function coupFeuille(san,i){return !san?"":typeof coupHtml==="function"?coupHtml(san,i):san;}
function renderSheetInto(id,list,at){
  const el=$(id); if(!el)return;
  if(!list||!list.length){poserHtml(el,'<div class="sheet-empty">'+t("No moves yet")+'</div>');return;}
  let h="";
  for(let i=0;i<list.length;i+=2){
    const last=(at==null?list.length:Math.min(at,list.length))-1;
    h+='<div class="sheet-row"><span class="n">'+(i/2+1)+'</span>'+
       '<span class="'+(i===last?"cur":"")+'">'+coupFeuille(list[i],i)+'</span>'+
       '<span class="'+(i+1===last?"cur":"")+'">'+coupFeuille(list[i+1],i+1)+'</span></div>';
  }
  poserHtml(el,h);
  /* En haut plutot qu'en bas (2026-09-04) : meme raison et meme fonction
     que renderSheetPlay() (ui2.js) -- ".cur" designe ici toujours le tout
     dernier coup (aucune revue de l'historique cote Jouer via ce chemin ni
     cote Entre amis, qui n'a pas cette fonctionnalite), donc le
     comportement pour CE cas precis ne change pas ; seule la position dans
     la zone visible (haut plutot que juste-encore-visible en bas) change,
     pour rester coherent avec la feuille de partie de Jouer en mode revue. */
  const curEl=el.querySelector(".cur");
  scrollSheetToCurrent(el,curEl?curEl.closest(".sheet-row"):null);
}
function setupGame(){
  gameStarted=false;eloPartieFixe=null;
  resultInfo=null;resultDismissed=false;resigned=null;disarmResign();
  if(typeof isReviewGame!=="undefined")isReviewGame=false;
  if(typeof clearAnalysis==="function")clearAnalysis();
  if(typeof gameStartFen!=="undefined")gameStartFen=null;
  game=positionAttente?new Game(positionAttente):new Game();sanList=[];lastMove=null;selected=-1;marks={};busy=false;
  reviewGame=null;reviewLast=null;
  flipped=myColor===B;
  clock={enabled:false,w:0,b:0,inc:0,active:null,last:0,flagged:null};
  clockHist=[];
  mainGame=null;
  positionHabiller();
  refreshGame();
  const s=$("status");s.className="status";
}
function newGame(){
  /* Le tirage est refait a chaque partie : choisir "Au hasard" une fois doit
     donner une couleur differente d'une partie a l'autre, pas une couleur
     fixee au moment du clic. Avant gameStarted, pour que syncColorSeg voie
     le bon etat. */
  if(colorMode==="r")myColor=Math.random()<0.5?W:B;
  gameStarted=true;
  eloPartieFixe=eloSouhaite();   /* force de l'ordinateur pour toute la partie */
  ticTemps=false;
  if(typeof gameSaved!=="undefined")gameSaved=false;
  resultInfo=null;resultDismissed=false;resigned=null;disarmResign();
  if(typeof isReviewGame!=="undefined")isReviewGame=false;
  reviewGame=null;reviewLast=null;
  if(typeof clearAnalysis==="function")clearAnalysis();
  game=pendingStartFen?new Game(pendingStartFen):new Game();
  if(typeof gameStartFen!=="undefined")gameStartFen=pendingStartFen;
  pendingStartFen=null;sanList=[];lastMove=null;selected=-1;marks={};busy=false;
  flipped=myColor===B;
  /* Entree en fondu des pieces. La classe est retiree apres l'animation pour
     ne pas la rejouer a chaque rendu de l'echiquier en cours de partie. */
  if(boardEl){
    boardEl.classList.remove("dealt");
    void boardEl.offsetWidth;            /* force le redemarrage de l'animation */
    boardEl.classList.add("dealt");
    setTimeout(function(){boardEl.classList.remove("dealt");},900);
  }
  if(pendingNoClock){
    clock={enabled:false,w:0,b:0,inc:0,active:null,last:0,flagged:null};
    clockHist=[{w:0,b:0}];
    renderClocks();
  } else clockSetup();
  const {cat,item}=pendingNoClock?{cat:"none",item:null}:tcCurrent();
  pendingNoClock=false;
  const s=$("status");s.className="status";
  const tcTxt=cat==="none"?t("No clock"):tcLabel(cat,item)+" "+t(cat.charAt(0).toUpperCase()+cat.slice(1));
  /* Le trait, pas la couleur : depuis une position de l'editeur, les Noirs
     peuvent avoir le trait (12/12). */
  s.textContent=game.turn===myColor?t("New game, {tc}. You start.",{tc:tcTxt}):t("New game, {tc}. The computer opens.",{tc:tcTxt});
  mainGame=null;
  refreshGame();
  if(typeof focusBoard==="function")focusBoard();
  /* Overlay de preparation, uniquement sur les parties chronometrees : sans
     pendule rien ne presse, donc rien a proteger. skipReady est pose quand on
     relance depuis le bandeau de fin, ou le choix vient d'etre fait. */
  const chrono=cat!=="none"&&cat!=="daily";
  if(chrono&&!skipReady&&typeof showReady==="function"){
    awaitingStart=true;
    /* On memorise le message d'origine ("Nouvelle partie, 10+0 Rapide...")
       pour le restituer au demarrage : il porte la cadence, que l'overlay
       remplace temporairement par son invite. */
    readyStatus=s.textContent;
    readyTc=tcTxt;
    showReady(tcTxt);
    return;                      /* l'ordinateur attend, lui aussi */
  }
  awaitingStart=false;
  skipReady=false;
  SON.debut();
  if(game.turn!==myColor){$("status").textContent=t("The computer is thinking…");lancerOrdi();}
}
let resignTimer=null;
function disarmResign(){
  const b=$("btnResign"); if(!b)return;
  b.classList.remove("armed");b.textContent=t("Resign");
  if(resignTimer){clearTimeout(resignTimer);resignTimer=null;}
}
function resignGame(){
  if(resigned!==null||!legalCache.length)return;
  const b=$("btnResign");
  if(!b.classList.contains("armed")){
    b.classList.add("armed");b.textContent=t("Confirm resignation");
    resignTimer=setTimeout(disarmResign,5000);
    return;
  }
  disarmResign();
  resigned=myColor;
  clockStop();
  const s=$("status");s.className="status lose";
  s.textContent=t("You resigned. The computer wins.");
  resultInfo={kind:"lose",title:t("You resign"),sub:s.textContent};
  resultDismissed=false;
  selected=-1;marks={};
  refreshGame();
}
function hintGame(){
  if(busy)return;
  if(!prog.usedHint){prog.usedHint=true;saveProg();}
  if(typeof gameFinished==="function"&&!gameFinished()&&!isReviewGame)return;
  busy=true;$("btnHint").disabled=true;
  $("status").className="status";$("status").textContent=t("Analysing…");
  setTimeout(()=>{
    const r=search(game,3,900);
    busy=false;
    if(!r.move){refreshGame();return;}
    const san=game.san(r.move);
    marks={};marks[r.move.from]="hint";marks[r.move.to]="hint";
    let why;
    if(san.includes("#"))why=t("it is mate.");
    else if(r.move.captured)why=t("it wins material.");
    else if(san.includes("+"))why=t("it checks and keeps the initiative.");
    else if(r.move.flags&96)why=t("it tucks your king away.");
    else why=t("it is the soundest move here.");
    const s=$("status");s.className="status";
    s.textContent=t("Try {san}: {why}",{san:san,why:why});
    render();refreshGame();
  },60);
}
function undoGame(){
  if(busy||game.history.length<2||isFlagged())return;
  game.undoMove();game.undoMove();
  sanList.splice(-2);
  if(clock.enabled){
    /* clockHist enregistre l'etat APRES chaque coup, et la partie commence
       avec une seule entree. Retirer les deux dernieres ramenait donc au
       temps de depart des la premiere annulation : la pendule remontait,
       offrant du temps gratuit a chaque clic sur Reprendre.
       On ne restitue donc pas le temps consomme : annuler un coup rend la
       position, pas les secondes deja ecoulees. Seul l'increment eventuel
       ajoute par les deux coups annules est repris. */
    clockHist.splice(-2);
    clockDrain();                      /* decompter le temps ecoule d'abord */
    if(clock.inc){
      if(game.turn===W)clock.w=Math.max(0,clock.w-clock.inc);
      else clock.b=Math.max(0,clock.b-clock.inc);
      const autre=game.turn^1;
      if(autre===W)clock.w=Math.max(0,clock.w-clock.inc);
      else clock.b=Math.max(0,clock.b-clock.inc);
    }
    clock.active=game.turn;clock.last=Date.now();
    clockHist.push({w:clock.w,b:clock.b});
  }
  lastMove=game.history.length?game.history[game.history.length-1].m:null;
  selected=-1;marks={};
  resultInfo=null;resultDismissed=false;resigned=null;disarmResign();
  const s=$("status");s.className="status";s.textContent=t("Move taken back. Your turn.");
  refreshGame();
}

/* ==========================================================
   PUZZLES
   ========================================================== */
function allLoadedPuzzles(){
  const out=[];
  for(const lvl in LEVEL_CACHE)out.push(...LEVEL_CACHE[lvl]);
  return out;
}
function levelPool(lvl){
  const bank=LEVEL_CACHE[lvl]||[];
  /* Mode "Par motif" : le vivier EST le motif, pas le niveau, et il n'y a
     aucun repli. C'est le point de tout ce mode. L'ancien filtre retombait
     silencieusement sur le lot entier quand le motif n'y etait pas, donc il
     annoncait un motif et en servait un autre. Rendre une liste vide est
     honnete : nextPuzzle() ira chercher le morceau suivant du niveau qui
     contient ce motif. */
  if(motifEnCours)return allLoadedPuzzles().filter(p=>p.theme===motifEnCours);
  return bank;
}
/* Etat d'attente neutre pendant qu'un morceau d'exercices arrive (audit du
   2026-10-24). Pendant les 3 a 5 s du premier chargement, l'echiquier
   partage gardait la position de la partie precedente et le panneau son
   ancien contenu : le "Back-rank mate" du gabarit, traduit "Mat du couloir",
   ou le motif de l'exercice d'avant. Le message de chargement partait en
   outre dans #status, le statut de l'onglet Jouer, invisible ici.
   On vide donc le plateau et le panneau. Rien a sauvegarder : setMode() a
   deja range la partie dans mainGame en quittant Jouer, et loadPuzzle()
   remplace game de toute facon. Limite a l'onglet Resoudre : appele
   ailleurs, vider game effacerait une partie affichee. */
function afficherChargementExercice(){
  if(mode!=="puzzles")return;
  game=new Game("8/8/8/8/8/8/8/8 w - - 0 1");
  selected=-1;marks={};lastMove=null;legalCache=[];
  const set=(id,v)=>{const el=$(id);if(el)el.textContent=v;};
  set("exTheme","…");
  set("exCode","");
  const ec=$("exCode");if(ec)ec.removeAttribute("aria-label");
  set("exQuest",t("Loading…"));
  set("exExplain","");
  set("exPedagogy","");
  const st=$("exStatus");if(st){st.className="status";st.textContent=t("Loading puzzles…");}
  if(typeof closeAllInfoTips==="function")closeAllInfoTips();
  render();
}
function nextPuzzle(){
  /* Session de revision en cours (ui2.js) : Suivant passe a l'erreur echue
     suivante plutot qu'a un exercice au hasard. */
  if(typeof revisionEnCours!=="undefined"&&revisionEnCours){suiteRevision();return;}
  if(typeof revisionId!=="undefined")revisionId=null;
  /* Niveau pas encore en cache : on le charge puis on se rappelle soi-meme,
     meme mecanique que loadOpeningBook/openingMap. Le statut affiche un
     message le temps du chargement, plutot qu'un bouton qui semble ne rien
     faire -- seul le tout premier acces a un niveau donne dans la session
     est concerne, les suivants sont instantanes (cache memoire). */
  /* En mode motif on lit les exercices du niveau qui l'heberge, mais on ne
     TOUCHE PAS a prog.level : la progression doit se retrouver intacte en
     sortant de l'aparte. D'ou une variable locale plutot qu'une ecriture. */
  const lvl=motifEnCours?motifNiveau:prog.level;
  if(!LEVEL_CACHE[lvl]){
    afficherChargementExercice();
    loadLevel(lvl,nextPuzzle);
    return;
  }
  /* "Exercice suivant" sans jamais resoudre n'ajoutait rien a prog.seen
     (seul finishPuzzle() le faisait, au moment de resoudre) : cliquer
     plusieurs fois de suite sans repondre pouvait donc rester coince dans
     la meme tranche de difficulte indefiniment, puisque rien ne progressait
     jamais au-dela d'elle. On marque ici l'exercice qu'on quitte, resolu ou
     non : avoir ete vu suffit, peu importe l'issue. */
  if(puzzle&&!prog.seen.includes(puzzle.id)){prog.seen.push(puzzle.id);if(prog.seen.length>200)prog.seen.shift();}
  const sorted=levelPool(lvl).slice().sort((a,b)=>(a.diff||0)-(b.diff||0));
  const TRANCHES=5;
  const taille=Math.max(1,Math.ceil(sorted.length/TRANCHES));
  const pool=[];
  for(let i=0;i<sorted.length;i+=taille){
    const tranche=sorted.slice(i,i+taille);
    for(let j=tranche.length-1;j>0;j--){
      const k=Math.floor(Math.random()*(j+1));
      [tranche[j],tranche[k]]=[tranche[k],tranche[j]];
    }
    pool.push(...tranche);
  }
  let fresh=pool.filter(p=>!prog.seen.includes(p.id));
  /* Le joueur avance dans le niveau par difficulte croissante et finit par
     epuiser les morceaux charges. On va chercher le suivant : en secours
     immediat s'il n'y a plus rien a proposer, en anticipation sinon, pour que
     l'attente n'arrive jamais au moment ou il clique. */
  {
    const k=morceauSuivant(lvl);
    if(k>=0){
      if(!fresh.length){afficherChargementExercice();loadLevelChunk(lvl,k,nextPuzzle);return;}
      if(fresh.length<40)loadLevelChunk(lvl,k);
    }
    /* Plus un seul morceau a tirer dans ce niveau. En mode motif, ca ne veut
       pas dire que le motif est epuise : il peut vivre dans plusieurs
       niveaux. On avance dans motifNiveaux plutot que de tourner en rond sur
       ce qui est deja charge (2026-09-13). Hors mode motif, rien ne change :
       l'echelle ne deborde pas d'un niveau sur l'autre toute seule, c'est la
       progression qui s'en charge. */
    else if(motifEnCours){
      const i=motifNiveaux.indexOf(motifNiveau);
      if(i>=0&&i+1<motifNiveaux.length){
        motifNiveau=motifNiveaux[i+1];
        chargerJusquAuMotif(motifNiveau,motifEnCours,()=>{ if(!fresh.length)nextPuzzle(); });
        if(!fresh.length){afficherChargementExercice();return;}
      }
    }
  }
  if(fresh.length){puzzle=fresh[0];}
  else{const list=pool;puzzle=list[Math.floor(Math.random()*list.length)];}
  puzzle.daily=false;puzzle.dailyCatchupKey=null;
  loadPuzzle();
}
/* Exercice du jour : meme rotation globale qu'avant (index du jour modulo
   la taille de la banque), mais tiree a la construction (build_site.js)
   et lue dans data/jour.json : plus besoin de charger tout l'index pour
   connaitre un seul identifiant, et les jours passes y sont figes. */
function dailyPuzzle(){
  if(!JOUR){
    afficherChargementExercice();
    loadJour(dailyPuzzle);
    return;
  }
  const d=new Date();
  const n=Math.floor(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/86400000);
  const id=idDuJour(n);
  /* Passe par loadPuzzleById depuis le decoupage en morceaux : tester
     LEVEL_CACHE[lvl] ne dit plus que l'exercice voulu est charge, seulement
     qu'une partie du niveau l'est. Un exercice introuvable ne relance pas
     la boucle : on s'arrete sur le message d'erreur. */
  if(!PUZZLE_CACHE[id]){afficherChargementExercice();loadPuzzleById(id,p=>{if(p)dailyPuzzle();else puzzleDataError();});return;}
  puzzle=PUZZLE_CACHE[id];
  puzzle.daily=true;puzzle.dailyCatchupKey=null; /* le vrai puzzle du jour, pas un rattrapage */
  loadPuzzle();
  /* Deja resolu aujourd'hui (2026-11-16, remarque d'Alexandre) : le partage
     et le defi restent proposes en revenant sur l'exercice. */
  if(prog.dailyLog&&prog.dailyLog[todayKey()]){const dcb=$("dailyChallengeBlock");if(dcb)dcb.classList.remove("hide");}
}
/* Onglets qui affichent un exercice sur l'echiquier partage : Exercices, et
   Defis pour le Sprint. */
function ecranExercice(){return mode==="puzzles"||mode==="train";}
/* Point d'aiguillage « exercice:charge » (aiguillage.js, 2026-11-29) : les
   badges, le duel, le coach et les lecons s'abonnent ; exerciceCharger est
   le coeur. */
function loadPuzzle(){return aiguiller("exercice:charge",this,arguments,exerciceCharger);}
function exerciceCharger(){
  /* Les rappels de chargement (niveau, morceau, exercice du jour, lien
     profond) arrivent quand le reseau le veut. Si on est revenu dans Jouer
     entre-temps, poser l'exercice remplacait la partie en cours, puis la
     perdait : setMode() range game dans mainGame au changement d'onglet
     suivant. Meme garde que afficherChargementExercice(). Hors de ces
     onglets, on oublie l'exercice designe par l'appelant : il n'a jamais
     ete pose, et l'apercu de Defis ne recharge qu'en l'absence d'exercice
     (sinon il montrait la partie de Jouer au retour). */
  if(!ecranExercice()){puzzle=null;return;}
  solCache={};
  puzzleStartTs=Date.now();
  game=new Game(puzzle.fen);
  flipped=game.turn===B;
  selected=-1;marks={};lastMove=null;busy=false;
  puzzleN=puzzle.type==="mate"?puzzle.n:0;
  /* Progression dans puzzle.sol pour les gains a plusieurs coups (ex.
     Deviation : mon coup, reponse forcee de l'adversaire, mon coup final).
     Jusqu'ici, tout puzzle "gain" (type!=="mate") terminait des le premier
     coup correct, quelle que soit la longueur reelle de sol -- juste apres
     avoir introduit des gains a plusieurs coups (voir tryPuzzleMove). */
  puzzleSolPly=0;
  puzzleTries=0;puzzleDone=false;majBoutonSuivant();
  fautesExo=0;indicesExo=0;indiceIci=false;
  /* Repart a zero a chaque exercice : sans ca, le delta du PRECEDENT
     exercice resterait affiche par erreur si jamais quelque chose lisait
     lastRatingDelta avant que le nouveau ne soit calcule (ex: un exercice
     abandonne sans etre juge, rechargement de page). */
  lastRatingDelta=null;
  /* Note du classement remise a zero quand l'exercice CHANGE seulement :
     "Recommencer" recharge le meme et ne doit pas effacer une erreur. */
  if(puzzle&&puzzle.id!==eloIdCourant){puzzle.eloNote=false;eloIdCourant=puzzle.id;}
  /* Le bouton d'aide repart sur "Indice" a chaque exercice. */
  hintShown=false;
  if(typeof syncHintBtn==="function")syncHintBtn();
  /* Duel du jour : masque a chaque nouvel exercice, y compris pendant un
     Chang Sprint (rushNext() appelle aussi loadPuzzle()) -- revele
     uniquement apres une reussite sur le puzzle du jour precis, voir
     finishPuzzle(). */
  { const dcb=$("dailyChallengeBlock"),dcp=$("dailyChallengePanel");
    if(dcb)dcb.classList.add("hide");
    if(dcp)dcp.classList.add("hide");
    const drp=$("dailyResultPanel");if(drp)drp.classList.add("hide");
    const bsd=$("btnShareDaily");if(bsd)bsd.classList.remove("hide");
    const dsn=$("dailyShareNote");if(dsn)dsn.textContent="";
    const bjs=$("btnDailyNext");if(bjs)bjs.classList.add("hide");
  }
  legalCache=game.moves();
  const side=game.turn===W?"White":"Black";
  /* Leve le masquage cible pose par beginRushFlow() (ui2.js) sur l'apercu
     affiche sous l'ecran "Ready" du Sprint : des qu'un exercice, quel qu'il
     soit, se charge pour de bon (y compris le vrai premier exercice du
     sprint, via rushNext()), exPanel redevient legitime a montrer. */
  const ep=$("exPanel"); if(ep)ep.classList.remove("hide");
  const enRevision=typeof revisionId!=="undefined"&&revisionId&&puzzle.id===revisionId;
  $("exTheme").textContent=(puzzle.daily?t("Puzzle of the day | "):enRevision?t("Review | "):"")+t(puzzle.theme);
  const ec=$("exCode");
  if(ec){
    ec.textContent=puzzle.code?"#"+puzzle.code:"";
    /* aria-label sur l'element l'emporte sur son texte pour un lecteur
       d'ecran : sans repeter le code dedans, il annoncerait l'explication
       mais jamais le code lui-meme, inutilisable pour le signaler a l'oral
       comme a l'ecrit. */
    ec.setAttribute("aria-label",puzzle.code?t("Exercise ID: {code} · useful when reporting an issue",{code:puzzle.code}):"");
  }
  /* Force estimee de l'exercice vs la tienne (integration ELO, point 3) :
     LEVEL_RATING[level-1] est la meme table que celle utilisee par
     updateRating() pour juger la partie -- afficher exactement ce a quoi
     l'exercice est compare, pas un chiffre invente separement qui
     risquerait de diverger. Bulle d'info plutot que texte permanent
     (signale : "~1150 rated · you: 930" retombait a la ligne sur mobile
     et poussait le bouton "Exercice suivant" plus bas, hors d'atteinte
     sans defiler) -- meme mecanisme delegue que les autres bulles du site
     (.info-tip/.info-tip-pop, voir ui3.js), zero JS supplementaire a
     brancher. Fermee explicitement a chaque nouvel exercice : sinon une
     bulle laissee ouverte sur le precedent resterait affichee, avec un
     contenu qui n'a pas encore ete mis a jour au moment du re-rendu. */
  const ts=$("tipStrength");
  if(ts&&typeof LEVEL_RATING!=="undefined"){
    ensureProgFields();
    const pr=LEVEL_RATING[(puzzle.level||1)-1];
    ts.textContent=t("This exercise is rated about {pr}. You: {yr}.",{pr:pr,yr:prog.rating});
  }
  if(typeof closeAllInfoTips==="function")closeAllInfoTips();
  $("exQuest").textContent=puzzle.type==="mate"
    ? t(side+" to play and mate in {n} "+(puzzle.n>1?"moves.":"move."),{n:puzzle.n})
    : gainFinitParMat(puzzle) ? t(side+" to play and win.")
    : t(side+" to play and win material.");
  const st=$("exStatus");st.className="status";
  st.textContent=t("Your move. {hint}",{hint:t(THEME_HINTS[puzzle.theme]||THEME_HINTS["Winning move"])});
  const ex=$("exExplain");if(ex)ex.textContent="";
  reviewIdx=-1;
  const rn=$("reviewNav");if(rn)rn.classList.add("hide");
  /* Meme raison : la navigation dans la solution n'a de sens qu'en revue, et
     loadAndRevealSolution() la rouvre juste apres nous avoir appeles. */
  /* On masque, on ne remet pas solMoves/solPly a zero ici : ces variables
     sont declarees en let dans ui2.js, concatene APRES ui.js, et un
     loadPuzzle() precoce lirait un binding encore en zone morte -- que
     typeof ne protege pas. loadAndRevealSolution() les reinitialise
     lui-meme, c'est le seul endroit qui en a besoin. */
  const sn=$("solutionNav");if(sn)sn.classList.add("hide");
  /* btnRushAgain (voir template.html) : raccourci qui n'existe que juste
     apres avoir ferme un bilan de Chang Sprint, jamais plus loin -- se
     recache des qu'un exercice quelconque se charge, sprint ou pas. */
  const bra=$("btnRushAgain");if(bra)bra.classList.add("hide");
  document.body.classList.remove("reviewing-rush");
  render();updateEval();renderProgress();
  if(typeof focusBoard==="function")focusBoard();
}
function currentSolutions(){
  /* Aucun exercice charge : appuyer sur "Solution" ou "Indice" avant que la
     banque ne soit prete levait une TypeError qui remontait jusqu'a la
     console et laissait l'interface dans un etat incoherent. */
  if(!puzzle)return [];
  /* Gain a plusieurs coups (Deviation...) : ne verifie que le coup attendu
     a CETTE etape precise (puzzle.sol[puzzleSolPly]), pas n'importe quelle
     entree du tableau -- correct par construction plutot que par coincidence
     (un coup adverse de la sequence n'est de toute facon jamais legal a mon
     tour, mais autant etre precis que de compter dessus). */
  if(puzzle.type!=="mate"){
    const legaux=game.moves();
    const sol=legaux.filter(m=>game.uci(m)===puzzle.sol[puzzleSolPly]);
    /* Coups EQUIVALENTS (champ alt, pose par releve_alternatives.js). Le
       moteur a mesure a profondeur 18 qu'ils gagnent aussi, et qu'ils ne
       sont pas plus bas que la solution enregistree de plus de 200 cp --
       exactement le seuil qui fait rejeter une fournee dans
       filtre_stockfish.js. Ce que le filtre declare inseparable, le jeu
       l'accepte : sans ca, un joueur qui trouve un coup aussi gagnant
       s'entend repondre "Pas tout a fait", ce qui est faux.
       Deux garde-fous. Seulement au PREMIER coup, et seulement sur un gain
       a un seul coup : au-dela, la suite enregistree (replique forcee puis
       coup final) ne s'appliquerait plus a une position differente, et il
       faudrait recalculer toute la ligne. Et la solution enregistree reste
       en tete du tableau, parce que l'indice et le bouton Solution lisent
       currentSolutions()[0] : ils doivent continuer de montrer LA ligne
       documentee, pas une equivalence.
       Les mats n'ont jamais eu ce defaut : matingMoves() ci-dessous accepte
       deja tout coup qui mate en n. */
    if(puzzleSolPly===0&&puzzle.sol.length===1&&Array.isArray(puzzle.alt))
      for(const m of legaux)
        if(puzzle.alt.indexOf(game.uci(m))>=0&&sol.indexOf(m)<0)sol.push(m);
    return sol;
  }
  const key=game.fen()+"|"+puzzleN;
  if(!solCache[key])solCache[key]=matingMoves(game,puzzleN);
  return solCache[key];
}
function handlePuzzleClick(sq){
  if(puzzleDone)return;
  const p=game.board[sq];
  if(selected>=0){
    const r=pickMove(selected,sq);
    if(r){
      marks={};
      if(r.promo){askPromo(r.promo,m=>tryPuzzleMove(m));selected=-1;render();return;}
      tryPuzzleMove(r.move);return;
    }
  }
  if(p&&pC(p)===game.turn){selected=sq;marks={};} else selected=-1;
  render();
}
function tryPuzzleMove(m){
  const uci=game.uci(m);
  const ok=currentSolutions().some(x=>game.uci(x)===uci);
  /* Coup equivalent accepte plutot que la solution enregistree : on le dit.
     L'accepter en silence laisserait croire que c'etait LE coup attendu,
     alors que l'explication affichee juste apres (explainSentence) decrit
     le motif de la ligne enregistree, pas celle qui vient d'etre jouee.
     Le SAN de la solution se lit AVANT de jouer : apres, la position a
     change et la notation ne serait plus calculable. */
  const estAlt=ok&&puzzle&&puzzle.type!=="mate"&&uci!==puzzle.sol[puzzleSolPly];
  let sanEnregistre="";
  if(estAlt){
    const mv=game.moves().find(x=>game.uci(x)===puzzle.sol[puzzleSolPly]);
    if(mv)sanEnregistre=game.san(mv);
  }
  selected=-1;
  if(!ok){
    fautesExo++;
    SON.erreur();
    puzzleTries++;majBoutonSuivant();
    if(typeof noterPremierEssai==="function")noterPremierEssai(false);if(typeof eloEchec==="function")eloEchec();
    marks={};marks[m.to]="bad";render();
    boardEl.classList.add("shake");
    setTimeout(()=>boardEl.classList.remove("shake"),340);
    const st=$("exStatus");st.className="status lose";
    st.textContent=puzzleTries===1
      ? t("Not quite. Look at the enemy king and its escape squares.")
      : t("Still not it. A hint or the solution can help.");
    registerWrong();
    if(typeof onPuzzleWrong==="function")onPuzzleWrong();
    setTimeout(()=>{marks={};render();},700);
    return;
  }
  const san=game.san(m);
  indiceIci=false;
  game.makeMove(m);lastMove=m;marks={};marks[m.to]="good";
  legalCache=game.moves();
  render();updateEval();
  if(!legalCache.length&&game.inCheck()){finishPuzzle(true,t("{san}: checkmate.",{san:san}));return;}
  puzzleSolPly++;
  /* Gain a plusieurs coups : la sequence continue tant qu'il reste des
     coups dans puzzle.sol (ma reponse suivante, apres la replique forcee
     de l'adversaire). Avant ce correctif, TOUT gain (type!=="mate")
     terminait ici des le premier coup, quelle que soit sa longueur reelle
     -- invisible tant que mine_puzzles.js ne produisait que des gains a un
     seul coup, redevenu faux depuis la Deviation (coup + reponse forcee +
     coup final, sol.length===3). */
  if(puzzle.type!=="mate"&&puzzleSolPly>=puzzle.sol.length){
    finishPuzzle(true,estAlt&&sanEnregistre
      ? t("{san} wins too. The line recorded here is {best}.",{san:san,best:sanEnregistre})
      : t("{san}: material won. Nicely spotted.",{san:san}));
    return;
  }
  if(puzzle.type!=="mate"){
    /* La replique adverse est CONNUE d'avance (puzzle.sol), pas a chercher :
       contrairement au mat (matingMoves() doit explorer, l'adversaire ayant
       plusieurs defenses possibles a refuter une a une), un gain valide a
       ete extrait avec une suite precise -- la rejouer telle quelle est a
       la fois plus fiable et plus rapide qu'un appel a search(). */
    const st=$("exStatus");st.className="status";
    st.textContent=t("{san}. The defence replies…",{san:san});
    busy=true;
    setTimeout(()=>{
      const oppUci=puzzle.sol[puzzleSolPly];
      const oppMv=game.moves().find(x=>game.uci(x)===oppUci);
      if(!oppMv){busy=false;finishPuzzle(true,t("{san}: material won. Nicely spotted.",{san:san}));return;}
      game.makeMove(oppMv);lastMove=oppMv;busy=false;
      puzzleSolPly++;
      legalCache=game.moves();marks={};
      render();updateEval();
      const s2=$("exStatus");s2.className="status";
      s2.textContent=t("Correct. Your move.");
    },420);
    return;
  }
  puzzleN--;
  const st=$("exStatus");st.className="status";
  st.textContent=t("{san}. The defence replies…",{san:san});
  busy=true;
  setTimeout(()=>{
    const rep=search(game,3,600).move||game.moves()[0];
    game.makeMove(rep);lastMove=rep;busy=false;
    legalCache=game.moves();marks={};
    render();updateEval();
    const s2=$("exStatus");s2.className="status";
    s2.textContent=t("Correct. Now mate in {n} "+(puzzleN>1?"moves.":"move."),{n:puzzleN});
  },420);
}
/* Assemble un groupe nominal complet (article + piece + case), au lieu de
   laisser le gabarit de traduction coller un article fixe devant un nom de
   piece variable : en francais, "dame" et "tour" sont feminines, les
   quatre autres pieces masculines. Un article fige dans le gabarit serait
   donc faux une fois sur deux ("Le dame", "Le tour"). */
/* Depuis le 2026-10-25, le groupe est construit par GRAMMAIRE.groupe, avec
   ses cas et son genre (allemand, russe...). groupe() rend l'objet complet,
   a passer tel quel a t() : le gabarit choisit la forme ({x:acc}) et accorde
   ce qui doit l'etre ({x?masculin|feminin}). nounPhrase() garde la forme
   simple, au nominatif. */
function groupe(ch,sq){return GRAMMAIRE.groupe(LANG,ch,sq);}
function nounPhrase(ch,sq,cap){
  const s=groupe(ch,sq).nom;
  return cap?s.charAt(0).toUpperCase()+s.slice(1):s;
}
/* Construit la phrase d'explication a partir de puzzle.explain (cases et
   pieces precises retenues par classify() dans gen_puzzles.js), plutot
   qu'un texte generique par theme qui dirait la meme chose pour les 1000
   exercices. Un theme sans detail exploitable (mat en un, coup gagnant sans
   motif nomme...) n'affiche rien : mieux vaut se taire que de remplir avec
   une phrase creuse. */
/* Une piece adverse peut-elle reprendre sur cette case apres le premier coup
   de la solution ? (2026-11-21) « Rien ne defend X » etait affiche pour
   toute prise gagnante, defendue ou non : faux pour 9 prises sur 10. */
function repriseApres(p,sq){
  try{
    const g=new Game(p.fen),m=g.moves().find(x=>g.uci(x)===p.sol[0]);if(!m)return true;
    g.makeMove(m);const i=(8-+sq[1])*16+(sq.charCodeAt(0)-97);
    return g.moves().some(x=>x.to===i);
  }catch(e){return true;}
}
/* La piece posee sur sq apres le premier coup de la solution : {piece:"n",
   promo} (promo : ce premier coup est une promotion qui arrive sur sq). */
function pieceApres(p,sq){
  try{
    const g=new Game(p.fen),m=g.moves().find(x=>g.uci(x)===p.sol[0]);if(!m)return null;
    g.makeMove(m);
    const rangees=g.fen().split(" ")[0].split("/"),r=rangees[8-+sq[1]];if(!r)return null;
    let col=0;
    for(const ch of r){
      if(/\d/.test(ch)){col+=+ch;continue;}
      if(col===sq.charCodeAt(0)-97)return {piece:ch.toLowerCase(),promo:p.sol[0].length===5&&p.sol[0].slice(2,4)===sq};
      col++;
    }
    return null;
  }catch(e){return null;}
}
/* Point « exercice:explication » (aiguillage.js, 2026-11-29) : pourquoi.js y
   ajoute le clouage des coups silencieux. */
function explainSentence(p){return aiguiller("exercice:explication",this,arguments,explicationExercice);}
/* Idee principale (2026-12-01) : ce que le premier coup fait vraiment, lu sur
   l'echiquier apres lui, jamais suppose. L'echec a la decouverte : une piece
   a longue portee AUTRE que celle qui a bouge fait echec (p266647 : b1=D
   decouvre la tour a2 ; la nouvelle dame est alors imprenable, et on ne le
   dit que si aucune reponse legale ne la prend). Pas pour un mat (sa phrase
   dit deja tout), ni pour un roque (la tour qui donne echec a bouge). */
function explicationExercice(p){
  const base=explicationTheme(p);
  if(p.type==="mate")return base;
  const dc=echecDecouverte(p);
  if(!dc)return base;
  let plus=t("{move} is a discovered check: {checker} gives check.",{move:dc.san,checker:dc.checker});
  /* Un roi ne se prend jamais : rien a dire pour lui. */
  if(dc.imprenable&&dc.piece!=="k")plus+=" "+t("{piece} cannot be taken.",{piece:groupe(dc.piece,dc.to)});
  /* Le premier coup d'abord : c'est lui que l'echec a la decouverte decrit ;
     il remplace « X donne echec : l'adversaire doit y repondre », plus vague. */
  const vague=t("{move} gives check: the opponent must answer it before anything else.",{move:dc.san});
  const reste=base.split(vague).join("").replace(/\s+/g," ").trim();
  return reste?plus+" "+reste:plus;
}
function apresPremier(p){
  try{
    const g=new Game(p.fen),m=g.moves().find(x=>g.uci(x)===p.sol[0]);if(!m)return null;
    const san=g.san(m);g.makeMove(m);return {g:g,m:m,san:san};
  }catch(e){return null;}
}
const caseNom=i=>"abcdefgh"[i&7]+(8-(i>>4));
function echecDecouverte(p){
  const a=apresPremier(p);
  if(!a||(a.m.flags&96)||!a.g.inCheck())return null;
  const g=a.g,eux=g.turn,nous=eux^1,k=g.kingSq[eux];
  for(const d of [-17,-16,-15,-1,1,15,16,17]){
    const diag=d===-17||d===-15||d===15||d===17;
    for(let q=k+d;!(q&0x88);q+=d){
      const x=g.board[q];if(!x)continue;
      if(pC(x)===nous&&q!==a.m.to){
        const ty=pT(x);
        if(ty===Q||(diag&&ty===BI)||(!diag&&ty===R))
          return {san:a.san,checker:groupe(SYM[ty],caseNom(q)),to:caseNom(a.m.to),piece:SYM[pT(g.board[a.m.to])],
            imprenable:!g.moves().some(y=>y.to===a.m.to)};
      }
      break;
    }
  }
  return null;
}
/* La dame adverse qu'attaque la piece qui vient de bouger (coup tranquille,
   p238490 : Bf6 attaque la dame en d4). Prises « en ligne » seulement : la
   premiere piece rencontree dans chaque direction. */
function dameAttaquee(p){
  const a=apresPremier(p);if(!a)return null;
  const g=a.g,to=a.m.to,x=g.board[to];if(!x)return null;
  const nous=pC(x),ty=pT(x);
  const voir=q=>{if(q&0x88)return null;const y=g.board[q];return y&&pC(y)!==nous&&pT(y)===Q?q:null;};
  let vu=null;
  if(ty===P){const av=nous===W?-16:16;vu=voir(to+av-1)!==null?to+av-1:voir(to+av+1)!==null?to+av+1:null;}
  else if(ty===N||ty===K){for(const d of ty===N?OFF_N:OFF_K)if(voir(to+d)!==null){vu=to+d;break;}}
  else for(const d of ty===BI?OFF_B:ty===R?OFF_R:OFF_K){
    let q=to+d;while(!(q&0x88)&&!g.board[q])q+=d;
    if(voir(q)!==null){vu=q;break;}
  }
  return vu===null?null:groupe("q",caseNom(vu));
}
function explicationTheme(p){
  const ex=p.explain||{};
  switch(p.theme){
    case "Winning capture":
      if(ex.piece&&!repriseApres(p,ex.sq))return t("Nothing defends {piece}.",{piece:groupe(ex.piece,ex.sq)});
      return phraseLigne(p);
    case "Knight fork":
    case "Pawn fork":
    case "Double attack": {
      if(!ex.targets||ex.targets.length<2)return "";
      const [a,b]=ex.targets;
      const cibles={from:ex.from,p1:groupe(a.piece,a.sq),p2:groupe(b.piece,b.sq)};
      /* La piece qui attaque est nommee (2026-12-01) : « Le pion en e5 »,
         jamais « la piece » (un pion n'est pas une piece) ; apres une
         promotion, « la nouvelle dame ». Lue sur l'echiquier apres le premier
         coup de la solution ; introuvable, l'ancienne phrase. */
      const qui=pieceApres(p,ex.from);
      if(qui&&qui.promo&&(qui.piece==="q"||qui.piece==="n"))
        return t(qui.piece==="q"?"The new queen on {from} attacks both {p1} and {p2} at once.":"The new knight on {from} attacks both {p1} and {p2} at once.",cibles);
      if(qui)return t("{attacker} attacks both {p1} and {p2} at once.",Object.assign(cibles,{attacker:groupe(qui.piece,ex.from)}));
      return t("The piece on {from} attacks both {p1} and {p2} at once.",cibles);
    }
    case "Pin":
    case "Skewer":
      if(ex.captured&&ex.pinned&&repriseApres(p,ex.captured.sq))return phraseLigne(p);
      if(ex.captured&&ex.pinned){
        /* Accord de genre : {pinned} peut etre n'importe quelle piece (dame,
           tour = feminin ; les quatre autres = masculin), donc un gabarit
           avec "defendu"/"cloue" fixes serait faux une fois sur deux ("la
           dame... defendu"). Depuis le 2026-10-25, l'accord est dans le
           gabarit lui-meme ("défendu{captured?|e}"), pour toutes les
           langues. */
        return t("{captured} was only defended by {pinned}, which is pinned and can't recapture.",
          {captured:groupe(ex.captured.piece,ex.captured.sq),pinned:groupe(ex.pinned.piece,ex.pinned.sq)});
      }
      return (ex.pinned&&ex.behind)?t("{pinned} can't move without exposing {behind}.",
        {pinned:groupe(ex.pinned.piece,ex.pinned.sq),behind:groupe(ex.behind.piece,ex.behind.sq)}):"";
    case "Back-rank mate":
      return ex.king?t("The king on {sq} had no square to escape to.",{sq:ex.king}):"";
    case "Deflection":
      if(!ex.deflected)return "";
      return t("{deflected} was the only defender. Forced away, it can no longer help.",
        {deflected:groupe(ex.deflected.piece,ex.deflected.sq)});
    case "Smothered mate":
      return ex.king?t("The king on {sq} was boxed in by its own pieces.",{sq:ex.king}):"";
    case "Winning move":
    case "Quiet move":
      return phraseLigne(p);
    default:
      return "";
  }
}
/* "Winning move" et "Quiet move" n'ont aucun detail dans p.explain (17 790
   exercices au 24/10, question ouverte du handoff 10). La phrase est donc
   tiree de la solution elle-meme, rejouee : ce qu'elle gagne en materiel,
   si elle promeut, si elle finit par un mat. Rien d'invente : une ligne qui
   ne gagne rien de mesurable a la fin de la solution (gain d'un seul coup,
   sans prise) garde le silence, comme les autres motifs sans detail. */
function bilanLigne(p){
  if(!p||!p.fen||!p.sol||!p.sol.length)return null;
  const compte=fen=>{const c={w:{},b:{}};for(const ch of fen.split(" ")[0]){if(!/[pnbrq]/i.test(ch))continue;const s=ch===ch.toUpperCase()?"w":"b",k=ch.toLowerCase();c[s][k]=(c[s][k]||0)+1;}return c;};
  try{
    const g=new Game(p.fen),nous=p.fen.split(" ")[1],eux=nous==="w"?"b":"w";
    const avant=compte(p.fen),san=[];
    for(const u of p.sol){const m=g.moves().find(x=>g.uci(x)===u);if(!m)return null;san.push(g.san(m));g.makeMove(m);}
    const apres=compte(g.fen()),K="pnbrq";
    const gagne={},perdu={};
    for(const k of K){
      const a=(avant[eux][k]||0)-(apres[eux][k]||0);if(a>0)gagne[k]=a;
      const b=(avant[nous][k]||0)-(apres[nous][k]||0);if(b>0)perdu[k]=b;
    }
    /* Promotion : un pion de moins et une dame (ou autre) de plus du meme
       camp. On l'annonce a part, et le pion promu ne compte pas comme perdu. */
    let promo=0;
    for(const k of "qrbn"){const plus=(apres[nous][k]||0)-(avant[nous][k]||0);if(plus>0)promo+=plus;}
    if(promo&&perdu.p){const r=Math.min(promo,perdu.p);perdu.p-=r;if(!perdu.p)delete perdu.p;}
    /* Meme chose en face (2026-10-25, exercice #KVM73 : f8=Q a1=Q Rb3+) : un
       pion adverse qui va a dame n'a pas ete pris, il ne compte pas comme
       gagne. Sans ce retrait, la phrase annoncait "gagne un pion". */
    let promoEux=0;
    for(const k of "qrbn"){const plus=(apres[eux][k]||0)-(avant[eux][k]||0);if(plus>0)promoEux+=plus;}
    if(promoEux&&gagne.p){const r=Math.min(promoEux,gagne.p);gagne.p-=r;if(!gagne.p)delete gagne.p;}
    /* Les echanges a l'identique s'annulent : une tour contre une tour ne
       gagne rien. */
    for(const k of K)if(gagne[k]&&perdu[k]){const m=Math.min(gagne[k],perdu[k]);gagne[k]-=m;perdu[k]-=m;if(!gagne[k])delete gagne[k];if(!perdu[k])delete perdu[k];}
    return {san,gagne,perdu,promo:promo>0,mat:g.moves().length===0&&g.inCheck()};
  }catch(e){return null;}
}
/* "un cavalier", "deux pions", "la dame" / "a knight", "two pawns", "the
   queen". Deux sortes de pieces au plus, au-dela la phrase ne se lit plus :
   on se rabat sur "du materiel". Construit par GRAMMAIRE.lot (grammaire.js)
   depuis le 2026-10-25, pour les accords et les cas de chaque langue. */
function lotDePieces(lot){return GRAMMAIRE.lot(LANG,lot);}
function phraseGain(b){
  /* Une ligne peut gagner par la position et finir avec MOINS de materiel :
     ne jamais ecrire "gagne une tour contre la dame" dans ce cas. */
  const v={p:1,n:3,b:3,r:5,q:9},somme=l=>Object.keys(l).reduce((s,k)=>s+v[k]*l[k],0);
  if(somme(b.gagne)<=somme(b.perdu))return "";
  const g=lotDePieces(b.gagne);
  if(!g)return "";
  const p=lotDePieces(b.perdu);
  /* Tour contre piece mineure : "la qualite" / "the exchange". */
  if(b.gagne.r===1&&Object.keys(b.gagne).length===1&&Object.keys(b.perdu).length===1&&(b.perdu.b===1||b.perdu.n===1))
    return GRAMMAIRE.qualite(LANG);
  return p?GRAMMAIRE.contre(LANG,g,p):g;
}
function phraseLigne(p){
  /* explain.taire (verif_explications.js, 2026-11-21) : la verification
     Stockfish n'a rien trouve de sur a dire ; mieux vaut se taire que de
     reprendre le gain de la seule solution, faux pour cet exercice. */
  if(p.explain&&p.explain.taire)return "";
  const b=bilanLigne(p);
  if(!b)return "";
  /* Suite verifiee par Stockfish (explain.suite) : elle passe AVANT le gain
     de la seule solution, qui peut etre repris aussitot (2026-11-21,
     verif_explications.js : « gagne la dame » alors que la suite en rend
     une partie). */
  const suiteV=p.explain&&p.explain.suite&&p.explain.suite.san?p.explain.suite:null;
  const gain=suiteV?"":phraseGain(b),premier=b.san[0],dernier=b.san[b.san.length-1],plusieurs=b.san.length>1;
  if(p.theme==="Quiet move"){
    /* La dame attaquee, quand c'est vrai, juste apres (2026-12-01). */
    const dq=dameAttaquee(p),base=t("{move} captures nothing and gives no check.",{move:premier})+(dq?" "+t("{move} attacks {queen}.",{move:premier,queen:dq}):"");
    if(suiteV&&!b.mat){const ps=phraseSuite(suiteV,b.san[1]);if(ps)return base+" "+ps;}
    if(b.mat)return base+" "+t("It prepares checkmate.");
    if(gain&&plusieurs)return base+" "+t("It prepares {last}, which wins {gain}.",{last:dernier,gain:gain});
    if(gain)return base+" "+t("Yet it wins {gain}.",{gain:gain});
    return dq?base:base+" "+t("Yet it is the strongest move on the board.");
  }
  const parts=[];
  if(b.promo)parts.push(t("The pawn promotes."));
  if(b.mat)parts.push(t("The line ends in checkmate."));
  else if(gain)parts.push(plusieurs?t("This sequence wins {gain}.",{gain:gain}):t("{move} wins {gain}.",{move:premier,gain:gain}));
  /* Un seul coup, un echec, rien de pris dans la solution (7 498 exercices) :
     le gain vient apres, hors de la ligne. La seule chose sure a en dire est
     que l'echec doit etre pare avant tout le reste. */
  if(!parts.length&&!suiteV&&/\+$/.test(premier))parts.push(t("{move} gives check: the opponent must answer it before anything else.",{move:premier}));
  /* Ni prise, ni echec, ni promotion, ni mat (1 037 exercices au 25/10) :
     la solution seule ne dit rien. La phrase vient alors de la menace du
     premier coup, relevee hors ligne par Stockfish (menaces_coups_gagnants.js) :
     ce que le joueur jouerait si l'adversaire passait son tour. Elle n'est
     posee que si c'est un mat court, ou une prise ou une promotion que
     l'adversaire ne peut pas laisser faire. Sans elle, silence, comme avant. */
  const me=!parts.length&&p.explain&&p.explain.menace;
  if(me&&me.san){
    if(me.mat===1)parts.push(t("{move} threatens {threat}, checkmate.",{move:premier,threat:me.san}));
    else if(me.mat)parts.push(t("{move} threatens mate in {n}, starting with {threat}.",{move:premier,n:me.mat,threat:me.san}));
    else if(me.piece&&me.sq)parts.push(t("{move} threatens to take {piece} with {threat}.",{move:premier,piece:groupe(me.piece,me.sq),threat:me.san}));
    else parts.push(t("{move} threatens {threat}.",{move:premier,threat:me.san}));
  }
  /* Coup de position, sans menace concrete : la ligne principale de
     Stockfish apres le coup (explain.suite, meme outil, mode --suites),
     coupee au premier coup a nous qui mate ou gagne du materiel et le garde
     apres la reponse adverse. Sans elle, silence. */
  if(!b.mat&&(!parts.length||suiteV)&&p.explain&&p.explain.suite){const ps=phraseSuite(p.explain.suite,b.san[1]);if(ps)parts.push(ps);}
  return parts.join(" ");
}
/* rejouee : la reponse adverse que la solution rejoue a l'ecran. Si la suite
   de Stockfish part d'une autre reponse, la phrase le dit (« Si l'adversaire
   joue plutot … ») au lieu d'annoncer une « meilleure defense » que le
   joueur ne voit pas jouer (2026-12-01, p193181, p87177). */
function phraseSuite(su,rejouee){
  if(!su||!su.san||!(su.san.length>=2||su.matEn))return "";
  const reponse=su.san[0],ligne=su.san.slice(1).join(" "),net=x=>String(x||"").replace(/[+#!?]/g,"");
  if(rejouee&&net(rejouee)!==net(reponse)){
    if(su.matEn)return t("If the opponent plays {reply} instead, mate is forced in {n} moves.",{reply:reponse,n:su.matEn});
    if(su.avantage)return t("If the opponent plays {reply} instead, after {next} the advantage stays decisive.",{reply:reponse,next:su.san[1]});
    if(su.mat)return t("If the opponent plays {reply} instead, the continuation {line} mates.",{reply:reponse,line:ligne});
    const g2=phraseGain({gagne:su.gagne||{},perdu:su.perdu||{}});
    return g2?t("If the opponent plays {reply} instead, the continuation {line} wins {gain}.",{reply:reponse,line:ligne,gain:g2}):"";
  }
  /* Repli des coups de position au gain lointain (2026-10-26) : mat force
     annonce par Stockfish, ou avantage d'au moins deux pions apres la
     meilleure defense. */
  if(su.matEn)return t("Even against the best defence, {reply}, mate is forced in {n} moves.",{reply:reponse,n:su.matEn});
  if(su.avantage)return t("The best defence is {reply}; after {next}, the advantage stays decisive.",{reply:reponse,next:su.san[1]});
  if(su.mat)return t("The best defence is {reply}; the continuation {line} mates.",{reply:reponse,line:ligne});
  const g=phraseGain({gagne:su.gagne||{},perdu:su.perdu||{}});
  return g?t("The best defence is {reply}; the continuation {line} wins {gain}.",{reply:reponse,line:ligne,gain:g}):"";
}
/* Pedagogie coup juste / coup faute (exercices mines depuis de vraies
   parties via mine_puzzles.js -- absent sur les exercices generes par
   auto-jeu, qui n'ont pas ce champ). p.pedagogy vient d'un calcul reel
   (bestDistractorExplanation) : le coup tentant candidateSan et la
   refutation refutationSan sont une ligne effectivement calculee par le
   moteur, pas une phrase generique -- si le coup tentant s'effondre plus
   loin que ce qu'un simple regard suffit a voir (trapDepth>0), le rappelle
   pour souligner que ce n'etait pas une erreur idiote. */
function pedagogySentence(p){
  const pg=p.pedagogy;
  if(!pg||!pg.candidateSan||!pg.refutationSan)return"";
  return pg.trapDepth>0
    ? t("{candidate} looks tempting, but only {refutation} actually refutes it. Worth calculating a move further next time.",{candidate:pg.candidateSan,refutation:pg.refutationSan})
    : t("Careful with {candidate}: {refutation} punishes it.",{candidate:pg.candidateSan,refutation:pg.refutationSan});
}
/* Exercice du jour suivant (2026-10-25, demande d'Alexandre) : apres un
   rattrapage reussi, un bouton enchaine sur le lendemain sans repasser par
   le calendrier. Jusqu'a hier, c'est encore un rattrapage
   (attemptDailyArchive) ; si le lendemain est aujourd'hui, c'est le vrai
   exercice du jour, qui fait avancer la serie. Jamais au-dela : les jours
   futurs ne sont pas encore jouables. */
function montrerJourSuivant(cle){
  const b=$("btnDailyNext");
  if(!b||typeof todayKey!=="function")return;
  const [y,m,d]=cle.split("-").map(Number);
  const s=new Date(Date.UTC(y,m-1,d+1)),suivant=s.toISOString().slice(0,10),aujourdhui=todayKey();
  if(suivant>aujourdhui)return;
  /* Libelle court pour tenir dans la barre collante a trois boutons ; le
     libelle complet reste pour les lecteurs d'ecran. */
  b.textContent=t("Next day");
  b.setAttribute("aria-label",t("Next day's puzzle"));
  b.onclick=()=>{
    b.classList.add("hide");
    if(suivant===aujourdhui){if(typeof setMode==="function")setMode("puzzles",{screen:"daily"});}
    else if(typeof attemptDailyArchive==="function")attemptDailyArchive(suivant);
  };
  b.classList.remove("hide");
}
/* Un meme exercice ne compte qu'une fois par jour (2026-11-17). Le rejouer
   apres l'avoir reussi (Recommencer, retour sur l'exercice du jour pour le
   partager...) reste possible, mais ne fait plus avancer ni les exercices
   resolus, ni le niveau, ni l'objectif du jour, ni les defis de la semaine,
   ni les badges, ni les tableaux des joueurs : sans cela on gonflait tous
   ces chiffres en refaisant le meme exercice. prog.gagnes garde les
   exercices reussis du jour ; exoRejoue() le dit a finishPuzzle et a tout
   ce qui l'habille (badges.js, defis.js, bilan.js). L'exercice n'est inscrit
   qu'une fois toute la chaine passee (microtache) : pendant celle-ci, la
   reponse reste la meme pour tout le monde. Le lendemain, il compte de
   nouveau : c'est le principe de la revision espacee. */
function exoGagnes(){
  const k=typeof todayKey==="function"?todayKey():"";
  if(!prog.gagnes||prog.gagnes.k!==k||!Array.isArray(prog.gagnes.ids))prog.gagnes={k:k,ids:[]};
  return prog.gagnes.ids;
}
function exoRejoue(){return !!(puzzle&&puzzle.id!==undefined&&exoGagnes().includes(puzzle.id));}
/* finishPuzzle passe par l'aiguillage (aiguillage.js, etape 1B, 2026-11-28).
   Dix enveloppes le remplacaient tour a tour (ui2.js, ui3.js, badges,
   objectif, defis, bilan, duel, compte, coach, lecons) : ce sont maintenant
   dix abonnes du point "exercice:fini", dans l'ordre ecrit dans AIG_ORDRE.
   Le coeur est exerciceFini. */
function finishPuzzle(won,msg){return aiguiller("exercice:fini",this,arguments,exerciceFini);}
function exerciceFini(won,msg){
  const rejoue=won&&exoRejoue();
  puzzleDone=true;majBoutonSuivant();
  if(won)SON.reussite();
  if(typeof onPuzzleResult==="function"&&onPuzzleResult(won,msg))return;
  /* Apres la sortie du Sprint : un exercice vu en Sprint n'est pas "deja
     compte", le Sprint ne compte rien. */
  if(won&&!rejoue&&puzzle&&puzzle.id!==undefined){
    const id=puzzle.id;
    Promise.resolve().then(()=>{const l=exoGagnes();if(!l.includes(id)){l.push(id);if(l.length>400)l.shift();saveProg();}});
  }
  const st=$("exStatus");
  st.className="status "+(won?"win":"lose");
  /* Delta de notation affiche a cote du verdict (integration ELO, point 1) :
     lastRatingDelta vient d'etre pose par updateRating(), appele DANS
     onPuzzleResult() juste au-dessus -- toujours a jour a ce point precis
     du code, jamais un residu de l'exercice precedent (remis a null au
     chargement de chaque nouvel exercice, voir loadPuzzle()). Absent
     (null) pendant un Chang Sprint : onPuzzleResult() retourne avant
     d'appeler updateRating() dans ce cas, la notation ne bouge pas pendant
     un sprint -- donc rien a afficher, comportement correct par defaut
     sans code special ici. */
  st.textContent=msg+(typeof lastRatingDelta==="number"?" "+t("({delta} puzzle rating)",{delta:(lastRatingDelta>=0?"+":"\u2212")+Math.abs(lastRatingDelta)}):"");
  const ex=$("exExplain");if(ex)ex.textContent=won?explainSentence(puzzle):"";
  const pg=$("exPedagogy");if(pg)pg.textContent=won?pedagogySentence(puzzle):"";
  if(rejoue){/* deja compte aujourd'hui */}
  else if(won&&puzzleTries===0)registerSolved();
  else if(won)registerPartial();
  if(!prog.seen.includes(puzzle.id)){prog.seen.push(puzzle.id);if(prog.seen.length>200)prog.seen.shift();}
  if(won){
    if(typeof ensureProgFields==="function")ensureProgFields();
    /* Calendrier de completion : une seule entree par jour, peu importe le
       nombre de tentatives -- reussi une fois dans la journee suffit. Pas de
       distinction "jamais tente" vs "rate" : les cases non marquees couvrent
       les deux, plus simple a lire d'un coup d'oeil. */
    if(puzzle.daily&&typeof todayKey==="function"){
      if(puzzle.dailyCatchupKey){
        /* Rattrapage d'un jour PASSE et manque (item 1) : on coche le jour
           CLIQUE dans le calendrier, pas aujourd'hui -- et on s'arrete la.
           Pas de bumpStreak() : rattraper un trou ancien ne fait pas
           reapparaitre une continuite qui, ce jour-la, avait ete rompue.
           Pas de "Defier un ami" : ce bouton affirme "j'ai resolu
           l'exercice DU JOUR", faux dans ce cas -- il reste reserve au vrai
           puzzle du jour, juste en dessous. */
        prog.dailyLog[puzzle.dailyCatchupKey]=true;
        montrerJourSuivant(puzzle.dailyCatchupKey);
      } else {
        prog.dailyLog[todayKey()]=true;
        const dcb=$("dailyChallengeBlock");if(dcb)dcb.classList.remove("hide");
        /* Resultat du premier essai du jour garde (2026-11-16) : en revenant
           sur l'exercice deja resolu, on peut encore le partager. */
        if(!prog.dailyRes||prog.dailyRes.k!==todayKey())prog.dailyRes={k:todayKey(),f:fautesExo,i:indicesExo};
        /* Serie de jours : migree ici depuis onPuzzleResult() (ui2.js) le
           2026-09-03, ou elle comptait N'IMPORTE QUEL exercice reussi. Avec
           "Puzzle du jour" devenu sa propre categorie du menu (a cote de
           Puzzles/Sprint/Coordonnees/Finales), la serie doit correspondre a
           ce que montre son calendrier -- donc strict desormais : seul LE
           puzzle du jour precis, reussi, la fait avancer. Les series deja
           accumulees par les utilisateurs ne sont pas remises a zero, seul
           le calcul futur change. */
        if(typeof bumpStreak==="function")bumpStreak();
      }
    }
    /* Badges thematiques : compte tout exercice reussi (premier essai ou
       apres une tentative ratee, meme logique que prog.solved deja compte
       dans registerSolved()/registerPartial()), sur le theme reel de
       l'exercice tel que renvoye par classify(). checkBadges() est deja
       appele par registerSolved() plus haut, mais AVANT cette
       incrementation -- on le rappelle ici pour que le badge se debloque
       des l'exercice qui l'atteint, pas au suivant. Inoffensif de
       l'appeler deux fois (boucle sur BADGES, ids deja acquis ignores). */
    if(!rejoue){
    prog.themeSolved[puzzle.theme]=(prog.themeSolved[puzzle.theme]||0)+1;
    /* Recap hebdo : un timestamp par reussite, plafonne comme
       prog.ratingHistory. Pousse ici plutot que dans registerSolved()/
       registerPartial() pour rester au meme endroit que dailyLog et
       themeSolved ci-dessus -- un seul point d'entree "won" pour tout ce
       qui journalise une reussite. */
    prog.solveLog.push(Date.now());
    if(prog.solveLog.length>500)prog.solveLog.shift();
    /* Record "meilleur jour" : compteur du jour courant, remis a zero au
       changement de date (meme mecanique que prog.lastDay/bumpStreak()) --
       compte toute reussite, meme logique que prog.solved/solveLog
       ci-dessus (premier essai ou apres une tentative ratee). */
    { const dk=todayKey();
      if(prog.dayCountDate!==dk){prog.dayCountDate=dk;prog.dayCount=0;}
      prog.dayCount++;
      if(prog.dayCount>prog.bestDay)prog.bestDay=prog.dayCount;
    }
    /* Record "Fastest solve" : uniquement les reussites du PREMIER coup
       (puzzleTries===0), coherent avec le "Streak" existant qui a la meme
       exigence -- un temps qui inclut des tentatives ratees ne mesure pas
       la meme chose. Plancher de 300ms : filet de securite contre un
       artefact improbable (ex: rechargement d'etat) plutot qu'un vrai
       record, pas une hypothese sur la rapidite humaine reelle. */
    if(puzzleTries===0){
      const elapsed=Date.now()-puzzleStartTs;
      if(elapsed>=300&&(typeof prog.fastestSolveMs!=="number"||elapsed<prog.fastestSolveMs))
        prog.fastestSolveMs=elapsed;
    }
    if(typeof checkBadges==="function")checkBadges();
    /* Repetition espacee : une reussite fait avancer d'un palier plutot que
       de retirer l'entree tout de suite (sauf a la 5e reussite, ou c'est
       la "maitrise" -- voir SRS_DELAYS_DAYS, ui2.js, pour le detail du
       barème). Rejoue via retryMistake() (ui2.js) -- le seul chemin normal
       vers ces ids, puisque prog.seen les exclut deja du tirage classique. */
    if(prog.mistakeQueue.length){
      const mi=prog.mistakeQueue.findIndex(m=>m.id===puzzle.id);
      if(mi!==-1){
        const m=prog.mistakeQueue[mi];
        /* 5e reussite : sue par coeur, comptee pour la pastille et les
           medailles des erreurs (bxErreurSue, badges.js, 01/12). */
        if(m.box>=5){prog.mistakeQueue.splice(mi,1);if(typeof bxErreurSue==="function")bxErreurSue();}
        else{
          const delayDays=(typeof SRS_DELAYS_DAYS!=="undefined"&&SRS_DELAYS_DAYS[m.box-1])||1;
          m.box++;m.due=Date.now()+delayDays*86400000;
        }
      }
    }
    }
  }
  saveProg();renderProgress();
}
/* Points « exercice:resolu » et « exercice:partiel » (aiguillage.js,
   2026-11-29) : le duel et le coach y gelent l'echelle, comme pour
   « exercice:rate ». */
function registerSolved(){return aiguiller("exercice:resolu",this,arguments,exerciceResolu);}
function exerciceResolu(){
  prog.solved++;prog.streak++;prog.correctRun++;prog.wrongRun=0;
  if(prog.streak>prog.best)prog.best=prog.streak;
  if(typeof checkBadges==="function")checkBadges();
  /* Echelle suspendue pendant un aparte "Par motif" : ni montee ici, ni
     descente dans registerWrong(). Sans ca, trois reussites feraient monter
     de niveau et le mode se mettrait a servir un autre motif que celui
     annonce -- exactement le defaut de l'ancien filtre par menu deroulant.
     Le reste (compteur resolu, serie, badges, file de revision) continue de
     compter normalement : travailler un motif reste du travail. */
  if(!motifEnCours&&!echelleGelee&&prog.correctRun>=3&&prog.level<LEVELS.length){
    prog.level++;prog.correctRun=0;
    setTimeout(()=>{
      const st=$("exStatus");st.className="status win";
      st.textContent=t("Three in a row. Moving up to level {n}: {name}.",{n:prog.level,name:t(LEVELS[prog.level-1].name)});
    },900);
  }
}
function registerPartial(){return aiguiller("exercice:partiel",this,arguments,exercicePartiel);}
function exercicePartiel(){prog.solved++;prog.correctRun=0;prog.streak=0;}
/* Point d'aiguillage « exercice:rate » (aiguillage.js, 2026-11-29) : le
   compagnon (ui3.js), les badges, le bilan, le duel et le coach s'abonnent ;
   exerciceRate est le coeur. */
function registerWrong(){return aiguiller("exercice:rate",this,arguments,exerciceRate);}
function exerciceRate(){
  prog.streak=0;prog.correctRun=0;prog.wrongRun++;
  if(!motifEnCours&&!echelleGelee&&prog.wrongRun>=4&&prog.level>1){prog.level--;prog.wrongRun=0;}
  /* File de revision persistante, avec repetition espacee (paliers de type
     Leitner) depuis cette session -- voir SRS_DELAYS_DAYS (ui2.js) pour le
     detail des delais. Ici : un echec, qu'il s'agisse d'un premier rate ou
     d'une revision qui echoue, ramene TOUJOURS au palier 1 (due
     immediatement) -- pas de penalite progressive, plus simple a
     comprendre qu'un algorithme qui punirait plus fort a chaque echec.
     Tous modes confondus, y compris Chang Sprint -- ses erreurs deviennent
     ainsi revisables plus tard aussi, pas seulement dans le bilan de fin
     de sprint (lastRushHistory, qui reste par ailleurs inchange). */
  if(typeof ensureProgFields==="function")ensureProgFields();
  if(puzzle){
    const existing=prog.mistakeQueue.find(m=>m.id===puzzle.id);
    if(existing){existing.box=1;existing.due=Date.now();existing.ts=Date.now();if(rush)existing.sp=1;}
    else{
      const e={id:puzzle.id,theme:puzzle.theme,code:puzzle.code||"",ts:Date.now(),box:1,due:Date.now()};
      /* sp : ratee pendant un Chang Sprint (2026-12-02, analyser_erreurs.js). */
      if(rush)e.sp=1;
      prog.mistakeQueue.push(e);
      if(prog.mistakeQueue.length>200)prog.mistakeQueue.shift();
    }
  }
  saveProg();renderProgress();
}
/* Point d'aiguillage « progression » (aiguillage.js, 2026-11-29) : les
   chiffres animes, l'echelle, les pastilles (ui3.js) et le theme (themes.js)
   s'abonnent ; progressionAfficher est le coeur. */
function renderProgress(){return aiguiller("progression",this,arguments,progressionAfficher);}
function progressionAfficher(){
  $("stSolved").textContent=prog.solved;
  $("stStreak").textContent=prog.streak;
  $("stBest").textContent=prog.best;
  $("lvlNum").textContent=prog.level;
  $("lvlName").textContent=t(LEVELS[prog.level-1].name);
  /* "of" ne fait que deux lettres : le collecteur de traductions exige au
     moins trois caracteres alphabetiques et l'ignorait, d'ou un "Niveau 1 of
     5" en francais. On le pose donc a la main. */
  { const o=$("lvlOf"); if(o)o.textContent=t("of"); }
  { const m=$("lvlMax"); if(m)m.textContent=LEVELS.length; }
  let h="";
  for(let i=1;i<=LEVELS.length;i++)h+='<i class="'+(i<=prog.level?"on":"")+'"></i>';
  poserHtml($("ladder"),h);
  /* Pendant un aparte "Par motif", l'echelle et la ligne de niveau cedent la
     place au bandeau du motif. Les afficher cote a cote laisserait croire
     qu'on progresse dessus alors qu'elles sont gelees, ce qui serait le meme
     mensonge que l'ancien filtre, juste deplace d'un cran. */
  { const band=$("motifBandeau"),ech=$("ladder"),lig=$("lvlRow");
    const dedans=!!motifEnCours;
    if(band)band.classList.toggle("hide",!dedans);
    if(ech)ech.classList.toggle("hide",dedans);
    if(lig)lig.classList.toggle("hide",dedans);
    if(dedans){
      const nom=$("motifNom"); if(nom)nom.textContent=t(motifEnCours);
      const note=$("motifNote");
      if(note)note.textContent=t("Your level stays at {n} while you train this.",{n:prog.level});
    }
  }
  /* renderExtraStats decide d'afficher la bande ou l'invitation : il faut
     la rappeler ici, sinon l'invitation resterait affichee apres le premier
     exercice resolu. Declaree dans ui2.js, concatene apres. */
  if(typeof renderExtraStats==="function")renderExtraStats();
}
function syncHintBtn(){
  const b=$("btnHintEx"); if(!b)return;
  b.textContent=hintShown?t("Show solution"):t("Hint");
}
function hintPuzzle(){
  if(puzzleDone)return;
  /* second clic : on donne la reponse complete */
  if(hintShown){solvePuzzle();return;}
  const mv=currentSolutions()[0]; if(!mv)return;
  marks={};marks[mv.from]="hint";render();
  const st=$("exStatus");st.className="status";
  st.textContent=t("The piece to move is highlighted.");
  if(puzzleTries===0)puzzleTries=1;
  majBoutonSuivant();
  if(typeof noterPremierEssai==="function")noterPremierEssai(false);if(typeof eloEchec==="function")eloEchec();
  hintShown=true;if(!indiceIci)indicesExo++;indiceIci=true;
  syncHintBtn();
}
function solvePuzzle(){
  if(puzzleDone)return;
  const mv=currentSolutions()[0]; if(!mv)return;
  const san=game.san(mv);
  marks={};marks[mv.from]="hint";marks[mv.to]="hint";render();
  puzzleTries=Math.max(puzzleTries,1);majBoutonSuivant();
  if(typeof noterPremierEssai==="function")noterPremierEssai(false);if(typeof eloEchec==="function")eloEchec();
  const st=$("exStatus");st.className="status";
  st.textContent=t("The answer is {san}. Play it to continue.",{san:san});
}

/* --- transfer code --- */
function b64u(s){return btoa(s).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");}
function unb64u(s){let b=s.replace(/-/g,"+").replace(/_/g,"/");while(b.length%4)b+="=";return atob(b);}
function crc(s){let n=0;for(let i=0;i<s.length;i++)n=(n*31+s.charCodeAt(i))%1296;return n.toString(36).padStart(2,"0");}
function makeCode(){
  const seen=(prog.seen||[]).slice(-40).map(x=>parseInt(String(x).replace(/\D/g,""),10))
    .filter(x=>!isNaN(x)).map(x=>x.toString(36));
  /* Septieme nombre depuis le 2026-10-18 : l'echelle. Un code a six nombres
     date de l'echelle a dix niveaux et son niveau est migre a la lecture. */
  const payload=[prog.level,prog.solved,prog.best,prog.streak,prog.correctRun,prog.wrongRun,ECHELLE].join(".")+"|"+seen.join(".");
  const body=b64u(payload);
  return "CH64-"+body+"-"+crc(body);
}
function readCode(txt){
  const clean=(txt||"").trim().replace(/\s+/g,"");
  const m=clean.match(/^CH64-([A-Za-z0-9\-_]+)-([a-z0-9]{2})$/);
  if(!m||crc(m[1])!==m[2])return null;
  let raw;try{raw=unb64u(m[1]);}catch(e){return null;}
  const parts=raw.split("|");
  const nums=parts[0].split(".").map(Number);
  if(nums.length<6||nums.some(isNaN))return null;
  const seen=(parts[1]||"").split(".").filter(Boolean).map(x=>"p"+parseInt(x,36)).filter(x=>x!=="pNaN");
  /* Corrige le 2026-09-06 : le niveau restaure etait borne a 5 alors que
     LEVELS en compte 10 et que la montee va jusqu'a LEVELS.length (voir plus
     haut). Un joueur au niveau 8 qui rechargeait son code sur un autre
     appareil repartait au niveau 5, avec un message lui confirmant "niveau 5"
     : perte silencieuse, sur la fonction meme qui porte la promesse du site
     sans compte. La borne suit desormais la longueur du tableau, pour ne pas
     redevenir fausse le jour ou un onzieme niveau apparait. */
  const lu=migrerNiveau({level:nums[0]|0,echelle:nums.length>6?nums[6]:1});
  return {level:Math.min(LEVELS.length,Math.max(1,lu.level)),solved:Math.max(0,nums[1]|0),best:Math.max(0,nums[2]|0),
    streak:Math.max(0,nums[3]|0),correctRun:Math.max(0,nums[4]|0),wrongRun:Math.max(0,nums[5]|0),seen:seen,echelle:ECHELLE};
}
function showCode(){
  $("codeOut").value=makeCode();
  $("codeMsg").textContent=t("Keep this code: it holds your progress and nothing else.");
}
function loadCode(){
  const p=readCode($("codeIn").value),msg=$("codeMsg");
  if(!p){msg.textContent=t("That code is not valid. Check it was copied in full.");return;}
  prog=p;saveProg();renderProgress();$("codeIn").value="";
  msg.textContent=t("Progress restored: level {lvl}, {n} puzzles solved.",{lvl:prog.level,n:prog.solved});
  nextPuzzle();
}

/* ==========================================================
   SHARING AND GAMES BY LINK
   ========================================================== */
const A64="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
const PROMO_I={0:0,5:1,4:2,3:3,2:4},I_PROMO=[0,Q,R,BI,N];
const sq64=s=>rOf(s)*8+fOf(s);
function encMove(e){
  const v=((e.from64*64+e.to64)*5)+(PROMO_I[e.promo||0]||0);
  return A64[(v>>12)&63]+A64[(v>>6)&63]+A64[v&63];
}
function decMoves(code){
  const out=[];
  for(let i=0;i+3<=code.length;i+=3){
    const c=code.slice(i,i+3);
    const a=A64.indexOf(c[0]),b=A64.indexOf(c[1]),d=A64.indexOf(c[2]);
    if(a<0||b<0||d<0)return null;
    const v=(a<<12)|(b<<6)|d;
    const promo=I_PROMO[v%5],rest=(v-v%5)/5;
    out.push({from64:Math.floor(rest/64),to64:rest%64,promo});
  }
  return out;
}
/* Racine du site, quelle que soit la langue de la page (2026-10-25) : un
   lien partage depuis /fr/ ouvre "/", qui renvoie chacun vers sa propre
   langue. */
function baseUrl(){return location.origin+"/";}
let amiResigned=null;
function amiUrl(){return baseUrl()+"#p="+amiMoves.map(encMove).join("")+(amiResigned!==null?"&r="+(amiResigned===W?"w":"b"):"");}
function isLocalFile(){return location.protocol==="file:";}
function copyText(t){
  try{if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(t);return;}}catch(e){}
  const ta=document.createElement("textarea");
  ta.value=t;document.body.appendChild(ta);ta.select();
  try{document.execCommand("copy");}catch(e){}
  document.body.removeChild(ta);
}
/* Pictogrammes de marque a cote du texte des boutons de partage (2026-09-04) :
   coherent avec le reste du site, deja illustre en SVG (pieces, fleches de
   retournement) plutot que texte seul. currentColor n'aurait pas de sens
   ici (chaque marque a sa propre couleur reconnaissable) : fill fixe,
   assorti a la couleur de bordure deja posee par .shareRow button.wa/.msg/
   .tg plus bas dans le CSS. */
const SHARE_ICONS={
  wa:'<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true" focusable="false"><path fill="#25D366" d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.77.46 3.45 1.28 4.9L2 22l5.25-1.38a9.9 9.9 0 004.79 1.22h.01c5.46 0 9.9-4.45 9.9-9.9C21.96 6.45 17.5 2 12.04 2zm5.5 14.14c-.23.65-1.36 1.24-1.87 1.28-.51.05-.98.24-3.3-.69-2.8-1.13-4.61-3.98-4.75-4.16-.14-.19-1.14-1.51-1.14-2.89 0-1.37.72-2.05.97-2.33.25-.28.55-.34.73-.34.18 0 .37 0 .53.01.17.01.4-.06.62.48.23.55.79 1.9.86 2.03.07.14.11.3.02.48-.09.19-.14.3-.28.46-.14.16-.29.36-.42.48-.14.14-.28.28-.12.55.16.28.72 1.19 1.55 1.93 1.06.95 1.96 1.24 2.24 1.38.28.14.44.12.61-.07.16-.19.7-.81.89-1.09.19-.28.38-.23.63-.14.26.1 1.63.77 1.9.91.28.14.46.21.53.33.07.12.07.68-.16 1.33z"/></svg>',
  msg:'<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true" focusable="false"><path fill="#0084FF" d="M12 2C6.48 2 2 6.15 2 11.25c0 2.9 1.44 5.49 3.7 7.19v3.31l3.38-1.86c.9.25 1.87.39 2.92.39 5.52 0 10-4.15 10-9.25S17.52 2 12 2zm1.01 12.46l-2.55-2.72-4.97 2.72 5.47-5.8 2.61 2.72 4.9-2.72-5.46 5.8z"/></svg>',
  tg:'<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true" focusable="false"><path fill="#26A5E4" d="M21.5 4.5l-3.4 15.8c-.26 1.15-.94 1.43-1.9.9l-5.26-3.88-2.54 2.44c-.28.28-.52.52-1.06.52l.38-5.36 9.76-8.82c.42-.38-.1-.6-.65-.22L6.3 12.62l-5.24-1.64c-1.14-.36-1.16-1.14.24-1.68L20.1 3.02c.95-.36 1.78.22 1.4 1.48z"/></svg>'
};
/* Facebook (partage sur le mur) retire, Telegram ajoute (2026-09-04,
   discussion avec Alexandre) : sharer.php vise une diffusion publique large
   (poster sur son mur), pas l'envoi d'un lien prive a UN ami precis -- de
   plus il n'accepte meme pas de texte personnalise, seulement l'URL brute,
   contrairement a WhatsApp/Messenger/Telegram. Telegram a, lui, un vrai
   site web (t.me) qui fonctionne a l'identique sur desktop et mobile,
   contrairement a Messenger qui se rabat sur une simple copie silencieuse
   hors mobile (voir plus bas) -- et son usage est en forte croissance,
   proche de WhatsApp en telechargements. */
/* note (2026-11-18) : l'element qui recoit "Lien copie" ; par defaut celui
   de la partie entre amis. Chaque ecran passe le sien : avant, le defi du
   jour ecrivait son message dans la note d'un autre onglet. */
/* copie (2026-11-18) : ce que "Copier" met dans le presse-papiers quand ce
   n'est pas le lien seul (le resultat de l'exercice du jour, texte et lien). */
function shareButtons(container,url,text,withNative,note,copie){
  const dire=m=>{const n=note||$("amiNote");if(n)n.textContent=m;};
  poserHtml(container,"");
  const mk=(label,cls,fn,icon)=>{
    const b=document.createElement("button");
    b.className=cls;
    poserHtml(b,(icon?icon+" ":"")+label);
    b.onclick=fn;container.appendChild(b);
  };
  if(withNative&&navigator.share){
    mk(t("Share"),"native",async()=>{try{await navigator.share({title:"chang64",text:text,url:url});}catch(e){}});
  }
  mk("WhatsApp","wa",()=>{window.open("https://wa.me/?text="+encodeURIComponent(text+" "+url),"_blank","noopener");},SHARE_ICONS.wa);
  mk("Messenger","msg",()=>{
    const mobile=/android|iphone|ipad|ipod/i.test(navigator.userAgent);
    if(mobile)location.href="fb-messenger://share/?link="+encodeURIComponent(url);
    else{copyText(url);dire(t("Link copied, paste it into Messenger."));}
  },SHARE_ICONS.msg);
  mk("Telegram","tg",()=>{window.open("https://t.me/share/url?url="+encodeURIComponent(url)+"&text="+encodeURIComponent(text),"_blank","noopener");},SHARE_ICONS.tg);
  mk(t("Copy"),"",()=>{copyText(copie||url);dire(t(copie?"Result copied. Paste it wherever you like.":"Link copied."));});
}
function updateAmiNote(){
  const n=$("amiNote"); if(!n)return;
  n.textContent=isLocalFile()
    ? t("This file is open locally, so the link will only work for your friend once the site is online.")
    : t("Your friend opens the link, plays a move and sends theirs back.");
}

let amiMoves=[],amiColor=W,amiGame=new Game(),amiSan=[],amiPace=3;
/* Miroir de gameStarted (mode Jouer) : distingue "rien configure" de "une
   vraie partie existe" (creee ou rejointe via un lien). Sans lui, l'echiquier
   par defaut (amiGame neuf, amiColor=W) repondait deja aux clics avant meme
   d'avoir clique "Creer la partie" -- pire que le probleme equivalent en
   mode Jouer, puisque le coup joue par erreur etait reellement enregistre
   (amiMoves, sauvegarde), pas seulement ignore en silence. */
let amiStarted=false;
function rebuildAmi(){
  amiGame=new Game();amiSan=[];
  for(const m of amiMoves){
    const mv=amiGame.moves().find(x=>sq64(x.from)===m.from64&&sq64(x.to)===m.to64&&(x.promo||0)===(m.promo||0));
    if(!mv)return false;
    amiSan.push(amiGame.san(mv));
    amiGame.makeMove(mv);
  }
  return true;
}
function amiIsMyTurn(){return amiGame.turn===amiColor;}
/* Meme principe que updatePlayBoardVisibility (mode Jouer) : le plateau et
   ses a-cotes (bandeau de coups, feuille de partie, lien a envoyer) restent
   caches tant qu'aucune partie n'a ete creee ou rejointe. */
function updateAmiBoardVisibility(){
  if(mode!=="friend")return;
  /* L'echiquier de la partie par lien ne se montre que sous « Par lien » :
     sous « En direct » ou « Contre un joueur en ligne », sans partie en
     direct ouverte, l'ecran ne porte que le bloc de lancement (2026-11-21). */
  const montre=amiStarted&&!(typeof amiHorsLien==="function"&&amiHorsLien());
  const bw=document.querySelector(".board-wrap");
  if(bw)bw.classList.toggle("hide",!montre);
  const bt=$("boardTools"); if(bt)bt.classList.toggle("hide",!montre);
  const sp=$("amiScoresheetPanel"); if(sp)sp.classList.toggle("hide",!montre);
  majLayoutSolo();
}
function showAmi(){
  /* Partie en direct ouverte : c'est elle qui occupe l'echiquier de l'onglet. */
  if(typeof directPanneau==="function")directPanneau();
  if(typeof directActif==="function"&&directActif()){directMontrer();return;}
  /* "flipped" n'est PAS remis a plat ici : showAmi() est appelee apres
     CHAQUE coup (voir handleAmiClick, undo, resign...), donc y remettre
     l'orientation par defaut a chaque fois effacerait tout retournement
     manuel au coup suivant. La valeur par defaut (cote du joueur) est posee
     une seule fois, a l'entree reelle dans la partie : newAmiGame() pour qui
     la cree, readHash() pour qui la rejoint via le lien. */
  game=amiGame;
  legalCache=game.moves();
  lastMove=game.history.length?game.history[game.history.length-1].m:null;
  selected=-1;marks={};
  /* showAmi suit chaque changement de la partie (coup joue, annule, recu
     par lien, abandon) : on revient toujours a la position actuelle. */
  if(typeof vueActuelle==="function")vueActuelle();
  render();updateEval();renderSheetInto("amiSheet",amiSan);renderNavLecture(amiSan);{const fb=$("btnFlip");if(fb)fb.hidden=false;}
  updateAmiBoardVisibility();
  const st=$("amiStatus");
  if(!amiStarted){
    /* Rien n'a encore ete configure : l'echiquier reste cache (voir
       updateAmiBoardVisibility ci-dessus), inutile de calculer un statut de
       partie ou de tour qui n'existe pas encore. */
    /* Reformule le 2026-09-05 : disait "Choisis ta couleur, puis cree la
       partie", ce qui decrivait l'ancien selecteur de couleur affiche en
       ligne. Depuis son passage en modale (2026-09-04), le choix arrive
       APRES le clic sur "Creer la partie" : la consigne annoncait donc une
       etape introuvable a l'ecran. */
    if(st){st.className="status";st.textContent=t("Pick a pace, then create the game.");}
    const lp=$("amiLinkPanel"); if(lp)lp.classList.add("hide");
    /* Masques plutot que grises : "Annuler mon coup"/"Abandonner" une
       partie qui n'existe pas encore n'ont pas de sens a montrer du tout. */
    $("btnAmiUndo").classList.add("hide");
    $("btnAmiResign").classList.add("hide");
    return;
  }
  const over=!legalCache.length||game.isDraw();
  if(!over)renderResult(false);
  /* Une fois une partie reellement lancee, ces deux boutons redeviennent
     visibles pour de bon (ils ne se recachent plus ensuite, meme la partie
     terminee : voir le mode Jouer, meme logique pour "Abandonner"). */
  $("btnAmiUndo").classList.remove("hide");
  $("btnAmiResign").classList.remove("hide");
  /* "Creer la partie" se verrouille tant qu'une partie est activement en
     cours (mais pas une fois terminee ou abandonnee) : meme principe que
     geler() en mode Jouer, pour eviter d'ecraser par erreur une partie en
     cours avec une nouvelle. Plus de segAmiColor a desactiver ici depuis le
     passage du choix de couleur en modale (2026-09-04) : amiNewGamePanel,
     qui contient aussi bien "Create game" que la modale n'est declenchee
     que depuis lui, se masque entierement juste en dessous -- inaccessible
     de toute facon pendant une partie active. */
  {
    const enCoursAmi=amiResigned===null&&!over;
    const bn=$("btnAmiNew"); if(bn)bn.disabled=enCoursAmi;
    /* Masque entierement plutot que grise sans explication pendant qu'une
       partie est activement en cours : meme principe applique cote Jouer
       (voir refreshGame() dans ui.js) pour le panneau de reglages. */
    const anp=$("amiNewGamePanel"); if(anp)anp.classList.toggle("hide",enCoursAmi);
  }
  $("amiLinkPanel").classList.toggle("hide",amiMoves.length===0&&amiColor===W);
  $("btnAmiUndo").disabled=!(amiMoves.length&&!amiIsMyTurn())||over;
  $("amiLink").value=amiUrl();
  if(amiResigned!==null){
    const iLost=amiResigned===amiColor;
    st.className="status "+(iLost?"lose":"win");
    st.textContent=iLost?t("You resigned this game."):t("Your friend resigned. You win.");
    resultInfo={kind:iLost?"lose":"win",title:iLost?t("You resign"):t("You win"),sub:st.textContent};
    renderResult(true);
    $("btnAmiUndo").disabled=true;$("btnAmiResign").disabled=true;
    shareButtons($("amiShare"),amiUrl(),t("I resign, well played."),true);
    updateAmiNote();
    return;
  }
  $("btnAmiResign").disabled=false;
  if(over){
    if(game.isCheckmate()){
      const won=(game.turn===W?B:W)===amiColor;
      st.className="status "+(won?"win":"lose");
      st.textContent=won?t("Checkmate. You win this one."):t("Checkmate. Your friend wins.");
      resultInfo={kind:won?"win":"lose",title:won?t("You win"):t("You lose"),sub:st.textContent};
    } else {st.className="status";st.textContent=t("The game is drawn.");
      resultInfo={kind:"draw",title:t("Draw"),sub:st.textContent};}
    renderResult(true);
    return;
  }
  st.className="status";
  st.textContent=amiIsMyTurn()
    ? (game.inCheck()?t("Check. Your move."):t("Your move, then send the link."))
    : t("Move saved. Send this link to your friend.");
  shareButtons($("amiShare"),amiUrl(),t("Chess on chang64, your move ({pace}):",{pace:t(amiPace===1?"{n} day/move":"{n} days/move",{n:amiPace})}),true);
  updateAmiNote();
}
function handleAmiClick(sq){
  /* On regardait un coup passe : le premier appui ramene a la partie, sans
     rien jouer (2026-11-21), par lien comme en direct. */
  if(reviewGame){exitReview();return;}
  if(typeof directActif==="function"&&directActif()){directClic(sq);return;}
  if(!amiStarted)return;
  if(amiResigned!==null)return;
  if(!amiIsMyTurn())return;
  if(!legalCache.length||game.isDraw())return;
  const p=game.board[sq];
  if(selected>=0){
    const r=pickMove(selected,sq);
    if(r){
      if(r.promo){askPromo(r.promo,m=>playAmi(m));selected=-1;render();return;}
      playAmi(r.move);return;
    }
  }
  if(p&&pC(p)===game.turn){selected=sq;} else selected=-1;
  render();
}
function playAmi(m){
  amiSan.push(amiGame.san(m));
  amiGame.makeMove(m);
  amiMoves.push({from64:sq64(m.from),to64:sq64(m.to),promo:m.promo||0});
  selected=-1;showAmi();saveAmi();
}
function undoAmi(){
  if(!amiMoves.length||amiIsMyTurn())return;
  amiMoves.pop();rebuildAmi();showAmi();saveAmi();
}
function newAmiGame(){
  amiStarted=true;
  amiResigned=null;amiMoves=[];flipped=amiColor===B;rebuildAmi();showAmi();saveAmi();
  SON.debut();
  if(typeof focusBoard==="function")focusBoard();
  const st=$("amiStatus");st.className="status";
  st.textContent=amiColor===W
    ? t("You start. Play your move, then send the link.")
    : t("Send this link so your friend opens with White.");
  if(amiColor===B){
    $("amiLinkPanel").classList.remove("hide");
    $("amiLink").value=amiUrl();
    shareButtons($("amiShare"),amiUrl(),t("I invite you to play on chang64, you have White:"),true);
    updateAmiNote();
  }
}
/* s : une partie a vraiment ete creee ou rejointe (2026-11-22). Choisir un
   rythme enregistre aussi (pour le retrouver), mais ne cree aucune partie. */
async function saveAmi(){try{await window.storage.set("chang64:friend",JSON.stringify({m:amiMoves,c:amiColor,p:amiPace,r:amiResigned,s:amiStarted?1:0}));}catch(e){}}
/* Une partie par lien est en cours : creee, ni finie ni abandonnee. */
function amiPartieEnCours(){
  try{return !!amiStarted&&amiResigned===null&&amiGame.moves().length>0&&!amiGame.isDraw();}catch(e){return false;}
}
async function loadAmi(){
  try{const r=await window.storage.get("chang64:friend");
    if(r&&r.value){const d=JSON.parse(r.value);amiMoves=d.m||[];amiColor=d.c===1?B:W;amiPace=d.p||3;amiResigned=(d.r===0||d.r===1)?d.r:null;
      /* Le beau bug du 2026-11-22 : ce fichier existe des qu'on touche au
         rythme, et toute trace passait pour une partie. Il y a partie si elle
         est marquee creee (s), ou, pour ce qui a ete garde avant, si un coup
         a ete joue ou si l'on a pris les Noirs (le lien est parti). */
      amiStarted=d.s===1||(d.s===undefined&&(amiMoves.length>0||amiColor===B));}}catch(e){}
}
/* Point d'aiguillage « lien:lire » (aiguillage.js, 2026-11-29) : le lien d'un
   duel (duel.js) est lu avant les autres routes ; liensLire est le coeur. */
function readDeepLink(){return aiguiller("lien:lire",this,arguments,liensLire);}
function liensLire(){
  const h=location.hash||"";
  /* Parcours "Je debute" (ui3.js). */
  if(/[#&]start$/.test(h))return {kind:"start"};
  /* Exercice du jour (2026-11-14) : bouton de la vignette integree sur
     d'autres sites (vignette_build.js). Meme effet que le bouton de l'accueil,
     la serie de jours compte donc. */
  if(/[#&]daily$/.test(h))return {kind:"daily"};
  /* #onglet=<nom> (2026-11-22, retour d'Alexandre sur iPhone) : pose par le
     changement de langue quand on est sur un onglet sans lien a soi (Resoudre,
     Apprendre...). Sans lui, la page de l'autre langue s'ouvrait sur
     l'accueil. Seuls les onglets de la barre sont acceptes. */
  let o=h.match(/[#&]onglet=(jouer|apprendre|puzzles|edit|explore)$/);
  if(o)return {kind:"onglet",id:o[1]};
  let m=h.match(/[#&]train=([a-z]+)/);
  if(m)return {kind:"train",id:m[1]};
  m=h.match(/[#&]puzzle=([a-zA-Z0-9]+)/);
  if(m)return {kind:"puzzle",id:m[1]};
  /* "%" ajoute le 2026-09-05. La valeur est passee a decodeURIComponent
     juste en dessous, donc elle est encodee a la source : un "+" devient
     "%2B". Sans "%" dans la classe, la capture s'arretait au premier
     caractere encode et la ligne etait tronquee EN SILENCE -- avec un
     repli sur "aucun coup valide" au lieu d'une erreur. Invisible
     jusqu'ici parce que les lignes d'ouverture (seules a utiliser cette
     route) ne contiennent presque jamais d'echec ; les pages Pieges, qui
     s'y branchent depuis aujourd'hui, en sont pleines. */
  m=h.match(/[#&]line=([A-Za-z0-9_+#=%-]+)/);
  if(m){
    /* decodeURIComponent leve une URIError sur une sequence pourcent
       invalide ("%%%", "%zz"). Depuis que "%" est accepte dans la classe
       ci-dessus, un lien volontairement casse atteint cette ligne au lieu
       d'etre rejete par le motif : sans ce garde, l'erreur remonterait non
       capturee et l'initialisation s'arreterait la. On traite un lien
       illisible comme un lien absent, ce que fait deja le reste de la
       fonction. Cas couvert par tests/check_liens_corrompus.js. */
    let brut;
    try{brut=decodeURIComponent(m[1]);}catch(e){return null;}
    return {kind:"line",moves:brut.split("_").filter(Boolean)};
  }
  /* #theme=<nom> (2026-09-07) : entree depuis les pages Apprendre, pour
     s'entrainer sur le motif que la page vient d'expliquer. Les noms de
     theme contiennent espaces et traits d'union ("Knight fork",
     "Back-rank mate"), ils sont donc encodes a la source, d'ou le "%" dans
     la classe et le garde autour de decodeURIComponent : meme piege que
     #line= juste au-dessus, ou une sequence pourcent invalide levait une
     URIError qui arretait toute l'initialisation. */
  m=h.match(/[#&]theme=([A-Za-z0-9+%_-]+)/);
  if(m){
    let nom;
    try{nom=decodeURIComponent(m[1].replace(/\+/g," "));}catch(e){return null;}
    if(nom)return {kind:"theme",name:nom};
  }
  /* #fen=<position> (2026-09-07) : entree depuis les pages Apprendre, pour
     manipuler la position que la page vient d'expliquer. Une FEN contient
     des barres obliques et des espaces, elle est donc encodee a la source :
     meme classe permissive et meme garde autour de decodeURIComponent que
     #line= et #theme=. */
  m=h.match(/[#&]fen=([A-Za-z0-9+%_./ -]+)/);
  if(m){
    let brut;
    try{brut=decodeURIComponent(m[1].replace(/\+/g," "));}catch(e){return null;}
    if(brut.trim())return {kind:"fen",fen:brut.trim()};
  }
  return null;
}
/* Fragment d'arrivee deja suivi (2026-11-01). L'application lit le # une
   fois puis ne le touche plus : arrive par /de/#theme=fork depuis une page
   Apprendre, on revenait a l'accueil avec le # toujours dans l'adresse, et
   le selecteur de langue (ui3.js), qui recopie le #, rouvrait l'exercice
   dans la nouvelle langue au lieu de l'accueil. On note donc le # et l'ecran
   qu'il a ouvert ; setMode l'efface de l'adresse quand on quitte cet ecran.
   Un # qu'aucun ecran n'a suivi n'est pas note, donc jamais efface. */
let fragmentSuivi=null;
function noterFragment(){fragmentSuivi=location.hash?{hash:location.hash,mode:mode}:null;}
/* Point d'aiguillage « lien:appliquer » (aiguillage.js, 2026-11-29) : le
   parcours de debut (apprendre.js), le duel (duel.js) et le badge des lignes
   d'ouverture (badges.js) s'y abonnent ; liensAppliquer est le coeur. */
function applyDeepLink(d){return aiguiller("lien:appliquer",this,arguments,liensAppliquer);}
function liensAppliquer(d){
  if(!d)return false;
  if(d.kind==="start"){setMode("debut");return true;}
  /* Meme effet qu'un appui sur l'onglet : Jouer reprend la partie en cours. */
  if(d.kind==="onglet"){const b=$("tab-"+d.id);if(b){b.click();return true;}return false;}
  if(d.kind==="daily"){setMode("puzzles",{daily:true});return true;}
  if(d.kind==="train"){
    /* Corrige le 2026-09-03 : ce lien (#train=<id>) visait une finale
       precise, mais pointait vers setMode("train") -- l'onglet Defis, qui
       ne montre plus les finales depuis leur demenagement dans Exercices
       (voir ui3.js). startEndgame() tournait donc derriere un panneau qui
       n'affichait ni puces ni statut pour l'expliquer. Route maintenant
       vers l'ecran dedie du menu Resoudre. Le format du lien ne change
       pas (compatibilite avec d'anciens liens deja partages), seul son
       traitement est corrige. */
    setMode("puzzles",{screen:"endgames"});
    if(typeof startEndgame==="function"&&ENDGAMES.some(e=>e.id===d.id)){
      startEndgame(d.id);
      const st=$("egStatus");st.className="status";
      st.textContent=t("White to play. Mate within {n} moves.",{n:ENDGAMES.find(e=>e.id===d.id).budget});
    }
    return true;
  }
  if(d.kind==="puzzle"){
    setMode("puzzles",{screen:"puzzles"});
    /* Resolution asynchrone (index leger + niveau concerne) : on s'engage
       tout de suite sur ce mode plutot que d'attendre la reponse, comme
       pour les autres branches -- si l'id s'avere introuvable (lien perime),
       on retombe sur un exercice normal plutot que de laisser l'ecran vide. */
    loadPuzzleById(d.id,pz=>{
      if(!pz){nextPuzzle();return;}
      puzzle=pz;puzzle.daily=false;loadPuzzle();
    });
    return true;
  }
  if(d.kind==="theme"){
    setMode("puzzles",{screen:"puzzles"});
    /* Le decompte par theme arrive par requete : on valide DANS son rappel
       plutot que d'accepter telle quelle une valeur venue de l'adresse. Un
       theme inconnu (lien perime, faute de frappe) viderait sinon le filtre
       et laisserait l'ecran sans exercice. On retombe alors sur un exercice
       ordinaire, comme #puzzle= le fait pour un identifiant introuvable.
       Pas de saveProg() explicite ici : le lien vaut pour cette visite. Si
       la personne resout un exercice, finishPuzzle() enregistrera le choix
       comme n'importe quel autre, exactement comme si elle avait pris le
       motif dans le menu deroulant. */
    loadThemeLevels(map=>{
      /* Validation contre les motifs REELS plutot que contre une valeur venue
         de l'adresse : un motif inconnu (lien perime, faute de frappe)
         viderait le filtre et l'ecran resterait sur un exercice quelconque
         sans que rien ne l'explique. On retombe alors sur un exercice
         ordinaire, comme #puzzle= le fait pour un identifiant introuvable.
         Le niveau est pose EN MEME TEMPS que le theme, et c'est le point
         essentiel : sans lui, on filtre sur un lot qui ne contient pas le
         motif demande. */
      /* Depuis le 2026-09-07 le lien mene a l'aparte "Par motif" et non plus
         a un filtre pose sur l'ecran des exercices : la progression de la
         personne n'a pas a bouger parce qu'elle a suivi un lien depuis une
         page de cours. startMotif() s'occupe du niveau a charger. */
      if(map&&Object.prototype.hasOwnProperty.call(map,d.name)&&typeof startMotif==="function"){
        startMotif(d.name);
        return;
      }
      nextPuzzle();
    });
    return true;
  }
  if(d.kind==="fen"){
    /* Position illisible ou incomplete : on refuse plutot que d'ouvrir un
       echiquier bancal. Le meme controle qu'au chargement manuel d'une FEN
       dans l'editeur (editFenLoad, ui3.js) -- deux rois, ni plus ni moins.
       En refusant, applyDeepLink rend false et l'initialisation retombe sur
       l'accueil, comme pour n'importe quel lien perime. */
    let g=null;
    try{g=new Game(d.fen);}catch(e){g=null;}
    if(!g||g.kingSq[W]<0||g.kingSq[B]<0)return false;
    if(typeof ouvrirExploration!=="function")return false;
    /* Passage par l'editeur d'abord : c'est lui qui detient editTurnVal et
       la mecanique de retour ("Revenir a l'editeur" depuis l'exploration).
       Arriver directement en mode analyse laisserait ce retour sur une
       position sans rapport. */
    setMode("edit");
    game=g;
    editTurnVal=game.turn===B?"b":"w";
    if(typeof editSyncTurnSeg==="function")editSyncTurnSeg();
    if(typeof editRefresh==="function")editRefresh();
    return ouvrirExploration();
  }
  if(d.kind==="line"){
    setMode("play",{fresh:true});
    const g=new Game(),san=[],uci=[];
    for(const mv of d.moves){
      const m2=g.moves().find(x=>g.san(x).replace(/[+#]/g,"")===mv.replace(/[+#]/g,""));
      if(!m2)break;
      san.push(g.san(m2));uci.push(g.uci(m2));g.makeMove(m2);
    }
    if(!san.length)return false;
    game=g;sanList=san;gameUci=uci;
    myColor=g.turn===W?W:B;flipped=myColor===B;
    lastMove=g.history.length?g.history[g.history.length-1].m:null;
    selected=-1;marks={};
    refreshGame();
    const s2=$("status");s2.className="status";
    s2.textContent=t("Opening played out. Continue the game from here.");
    if(typeof focusBoard==="function")focusBoard();
    return true;
  }
  return false;
}
function readHash(){
  const h=location.hash||"";
  const m=h.match(/[#&]p=([^&]*)/);
  if(!m)return false;
  const code=m[1];
  if(code.length%3!==0)return false;
  if(code&&!/^[A-Za-z0-9\-_]+$/.test(code))return false;
  const dec=decMoves(code);
  if(!dec)return false;
  amiMoves=dec;
  if(!rebuildAmi()){amiMoves=[];rebuildAmi();return false;}
  const rm=h.match(/[#&]r=([wb])/);
  amiResigned=rm?(rm[1]==="w"?W:B):null;
  amiColor=amiResigned!==null?(amiResigned===W?B:W):amiGame.turn;
  flipped=amiColor===B;
  amiStarted=true;
  saveAmi();
  return true;
}

/* ==========================================================
   TIME CONTROL PICKERS
   ========================================================== */
function renderTC(catsId,chipsId,allowDaily){
  const cats=$(catsId),chips=$(chipsId);
  if(!cats||!chips)return;
  /* allowDaily distingue en pratique les deux rangees : l'accueil (true) et
     l'onglet Jouer (false).
     "Sans pendule" retire de l'accueil le 2026-09-05. Mesure au navigateur
     reel : a 390px de large, les six categories debordaient de 80px et la
     sixieme, precisement "Sans pendule", tombait hors ecran sans que rien
     ne le signale. L'accueil sert a lancer une partie en deux gestes ; la
     cadence libre reste entiere dans l'onglet Jouer, ou la rangee tient.
     Exception : si c'est la categorie ACTUELLEMENT choisie (reglee depuis
     Jouer, l'etat etant partage), on l'affiche quand meme -- sinon
     l'accueil montrerait "0+0" sans qu'aucun bouton ne soit marque. */
  const list=TC_CATS.filter(c=>{
    if(c.id==="daily")return allowDaily;
    if(c.id==="none"&&allowDaily)return tcCat==="none";
    return true;
  });
  poserHtml(cats,"");
  for(const c of list){
    const b=document.createElement("button");
    b.textContent=t(c.label);
    b.setAttribute("aria-pressed",c.id===tcCat);
    b.onclick=()=>{tcCat=c.id;tcIdx=0;syncTC();onTCChange();};
    cats.appendChild(b);
  }
  const cat=TC_CATS.find(c=>c.id===tcCat)||TC_CATS[2];
  /* Nouvelle categorie : les puces arrivent l'une apres l'autre (.donne,
     relooking anime 2026-11-14). Meme categorie (on a seulement choisi une
     autre puce) : rien ne doit rejouer, la marque laiton glisse seule. */
  const nouvelleCat=chips.dataset.cat!==undefined&&chips.dataset.cat!==cat.id;
  chips.dataset.cat=cat.id;
  chips.classList.toggle("donne",nouvelleCat);
  poserHtml(chips,"");
  cat.items.forEach((item,i)=>{
    const b=document.createElement("button");
    b.className="chip";
    b.textContent=tcLabel(cat.id,item);
    b.setAttribute("aria-pressed",i===tcIdx);
    b.onclick=()=>{tcIdx=i;syncTC();onTCChange();};
    chips.appendChild(b);
  });
}
function syncTC(){
  renderTC("tcCats","tcChips",true);
  renderTC("tcCats2","tcChips2",false);
  const n=$("tcNote");
  if(n){
    const txt=TC_NOTES[tcCat]?t(TC_NOTES[tcCat]):"";
    /* La phrase qui decrit la cadence change avec elle : un court fondu le
       montre (relooking anime 2026-11-14). */
    if(n.textContent&&n.textContent!==txt){n.classList.remove("change");void n.offsetWidth;n.classList.add("change");}
    n.textContent=txt;
  }
}
function onTCChange(){
  if(tcCat==="daily")return;
  if(mode==="play"){
    if(!gameStarted){renderClocks();return;}
    if(!sanList.length)newGame();
    else{const s=$("status");s.className="status";s.textContent=t("New time control applies to your next game.");}
  }
}
function renderDailyChips(){
  const el=$("dailyChips"); if(!el)return;
  poserHtml(el,"");
  for(const d of [1,3,7]){
    const b=document.createElement("button");
    b.className="chip";
    /* « 1 jour », « 3 jours », « 7 jours » : les trois tiennent sur une ligne
       a 360 px, sous le titre « Delai par coup » (retour d'Alexandre). */
    b.textContent=t(d===1?"{n} day":"{n} days",{n:d});
    b.setAttribute("aria-pressed",d===amiPace);
    b.onclick=()=>{amiPace=d;renderDailyChips();saveAmi();if(mode==="friend")showAmi();};
    el.appendChild(b);
  }
}

/* ==========================================================
   NAVIGATION
   ========================================================== */
/* Marque l'entree active de la barre du haut. Une seule fonction pour les
   dix endroits qui le faisaient chacun a leur maniere (ui.js, ui2.js,
   ui3.js), depuis le passage du patron "onglets" au patron "navigation"
   le 2026-09-05 : aria-current="page" remplace aria-selected, qui n'a de
   sens que dans un vrai groupe d'onglets (voir le commentaire au-dessus de
   #tabsNav dans template.html). aria-current s'enleve quand il est faux,
   la ou aria-selected se mettait a "false" : c'est la convention de
   l'attribut, un aria-current="false" partout serait du bruit. */
/* 27/11 (capture d'Alexandre : « Analyser » presque invisible) : un seul
   onglet actif a la fois dans la barre. « Jouer contre l'ordinateur depuis
   ici » allumait Analyser sans eteindre Jouer ; la pastille laiton restait
   sur Jouer et Analyser prenait le texte sombre fait pour la pastille. */
function markTab(el,actif){
  if(!el)return;
  el.removeAttribute("aria-selected");
  /* Les onglets caches (tab-play, tab-friend, anciens « Jouer » et « Entre
     amis ») gardent leur marque : du code s'en sert encore. */
  if(actif&&!el.hidden&&el.parentElement&&el.parentElement.id==="tabsNav")
    for(const b of el.parentElement.querySelectorAll('button[aria-current="page"]'))if(b!==el&&!b.hidden)b.removeAttribute("aria-current");
  if(actif)el.setAttribute("aria-current","page");
  else el.removeAttribute("aria-current");
}
/* setMode ne fait plus que consulter le registre des ecrans (aiguillage.js,
   etape 1B, 2026-11-28). Treize enveloppes le remplacaient tour a tour
   (ui2.js, ui3.js quatre fois, duel, corr, premove, jouer, apprendre,
   signaler, navigation, reglages_rapides) : celles qui ajoutaient un geste
   sont devenues des abonnes du point "ecran" (leur ordre est ecrit dans
   AIG_ORDRE), celles qui prenaient la place de l'original sont devenues des
   ecrans declares. Le coeur est ecranOuvrir. */
function setMode(m,opts){return aiguiller("ecran",this,arguments,ecranOuvrir);}
/* Un nom inconnu (etat d'historique d'une ancienne version...) s'ouvrait par
   la derniere branche de l'ancien setMode, celle de « Contre un ami », sans
   bloc ni onglet : c'est garde tel quel. */
function ecranFiche(m){
  if(ecranConnu(m))return AIG_ECRANS[m];
  return Object.assign({},AIG_ECRANS.friend,{nom:m,onglets:[],blocs:[]});
}
function ecranOuvrir(m,opts){
  opts=opts||{};
  const f=ecranFiche(m),de=mode;
  /* L'ecran « Pret ? » (readyBanner) n'appartient qu'a Jouer, mais il vit
     dans .board-wrap, que tous les autres ecrans du plateau gardent visible :
     sans ceci, quitter Jouer panneau ouvert le laissait colle par-dessus
     l'ecran d'arrivee (ancienne enveloppe de ui3.js, la plus exterieure). */
  if(m!=="play"){const rb=$("readyBanner");if(rb)rb.classList.add("hide");}
  /* 1. L'ecran quitte range ses affaires. */
  if(de!==m&&ecranConnu(de)&&AIG_ECRANS[de].fermer)AIG_ECRANS[de].fermer(m);
  /* 2. Ce qui tournait s'arrete, quel que soit l'ecran d'arrivee : les
     coordonnees toujours, le sprint sauf si l'on va sur son propre ecran. Il
     ne peut demarrer que depuis Defis : comparer a l'ecran courant n'arrete
     le sprint que lors d'un vrai changement d'ecran. */
  if(coord)stopCoord();
  if(rush&&m!==de&&!f.sprint)rushEnd(t("Stopped."));
  /* Un sprint ouvert mais jamais lance (2026-12-08) : beginRushFlow() pose
     rush-on des l'ecran « Chang Sprint », avant « Commencer », et seul
     rushEnd() le retirait. Reste pose, il cachait l'enonce, les boutons et
     la colonne d'Exercices, et detournait les clics de l'echiquier vers les
     exercices (clic sur une case, plus haut dans ce fichier) dans une partie contre l'ordinateur. */
  else if(!rush&&m!==de&&!f.sprint&&document.body.classList.contains("rush-on")){
    document.body.classList.remove("rush-on");
    if(typeof rushRestore==="function")rushRestore();
  }
  /* La marque « sprint » ou « coord » du corps de page (2026-12-09) : posee
     par beginRushFlow/beginCoordFlow (ui2.js, ui3.js) et par l'ouverture de
     l'ecran « train » (ui3.js), elle restait posee sur tous les autres
     ecrans. Sans effet visible (ses regles ne visent que l'ecran du Sprint
     et des Coordonnees), mais mesure_passages.js la relevait partout. */
  if(!f.sprint&&document.body.dataset.entrainement)delete document.body.dataset.entrainement;
  /* 3. Menage du plateau commun (les cinq ecrans d'origine). */
  if(f.commun)ecranMenage(m);
  /* 4. La partie contre l'ordinateur est mise de cote. */
  if(de==="play"&&m!=="play"&&game){mainGame=game;mainSan=sanList;mainLast=lastMove;mainStarted=gameStarted;mainFlipped=flipped;mainFini=!!resultInfo;}
  mode=m;
  if(f.commun||f.libere)busy=false;
  /* 5. Onglets, blocs, habillage : ici et nulle part ailleurs. */
  ecranMontrer(f,m);
  /* 6. L'ecran s'ouvre. */
  if(f.commun)ecranPlateau(m);
  if(f.ouvrir)f.ouvrir(opts,de,m);
  if(f.commun)ecranPlateauFin(m);
}
function ecranMenage(m){
  /* Voir noterFragment : un # nouvellement arrive differe de celui note,
     il n'est donc pas efface par le setMode qui l'ouvre. replaceState ne
     declenche pas hashchange. window.history et non history : ui2.js
     appelle "history" la liste des parties jouees. */
  if(fragmentSuivi&&m!==fragmentSuivi.mode){
    if(location.hash===fragmentSuivi.hash)try{window.history.replaceState(null,"",location.pathname+location.search);}catch(e){}
    fragmentSuivi=null;
  }
  reviewGame=null;reviewLast=null;
  if(typeof vueActuelle==="function")vueActuelle();
  const rb=$("resultBanner"); if(rb)rb.classList.add("hide");
  /* Tant que cette modale couvrait tout le navigateur, la barre d'onglets
     etait hors d'atteinte et on ne pouvait pas changer de section en la
     laissant ouverte. Posee sur le plateau, elle laisse les onglets
     cliquables : il faut donc la refermer explicitement, sinon elle
     resterait affichee par-dessus l'echiquier de la section suivante. */
  const acm=$("amiColorModal");
  if(acm&&acm.classList.contains("on")){acm.classList.remove("on");apercuPlateauAmi(false);}
  if(m!=="play"){
    const nr=$("navRow"); if(nr)nr.classList.add("hide");
    const pi=$("plyInfo"); if(pi)pi.className="plyinfo hide";
  }
}
/* Un seul endroit allume les onglets et montre les blocs. Les onglets caches
   (tab-play, tab-friend) gardent leur marque : du code s'en sert encore. */
function ecranMontrer(f,m){
  for(const id of AIG_ONGLETS)if(!f.onglets.includes(id))markTab($(id),false);
  for(const id of f.onglets)markTab($(id),true);
  $("appLayout").classList.toggle("hide",!f.plateau);
  for(const id of AIG_BLOCS){
    const b=$(id); if(!b)continue;
    b.classList.toggle("hide",!f.blocs.includes(id));
  }
  /* Le CSS dimensionne l'echiquier et place la barre d'actions selon
     l'ecran (audit UX du 2026-10-24) : il lui faut savoir lequel. */
  /* Et sur body, pour l'en-tete qui est hors de #appLayout (en-tete compact
     pendant une partie sur petit telephone, 2026-10-25). */
  if(f.habille==="tout")$("appLayout").dataset.mode=m;
  if(f.habille!=="non")document.body.dataset.mode=m;
}
/* Le plateau commun aux cinq ecrans d'origine (accueil, ordinateur,
   exercices, lecons, ami) : avant l'ouverture de l'ecran... */
function ecranPlateau(m){
  $("evalwrap").classList.toggle("hide",m!=="play");
  /* Bouton de retournement : visible en Jouer et Entre amis (les deux
     modes ou #board, partage par tout le site, affiche une vraie partie
     avec un camp). Masque ailleurs (Exercices, Defis...) : ces ecrans
     pilotent deja "flipped" eux-memes pour presenter la position du bon
     point de vue (cote du trait dans un exercice, etc.), un retournement
     manuel y entrerait en conflit avec ce choix deliberer. Le conteneur
     #boardTools (pas seulement le bouton) : il doit rester visible meme
     quand le bandeau de coups interne est masque (avant le premier coup,
     ou en mode Entre amis qui n'a pas de bandeau de coups du tout). */
  { const bt=$("boardTools"); if(bt)bt.classList.toggle("hide",m!=="play"&&m!=="friend"); const fb=$("btnFlip"); if(fb)fb.hidden=false; }
  /* Pour tout mode autre que Jouer/Entre amis, le plateau doit toujours
     etre visible (Exercices, Defis, Analyser en ont besoin des l'entree).
     Pour Jouer/Entre amis specifiquement, on laisse la decision a
     updatePlayBoardVisibility()/updateAmiBoardVisibility(), appelees juste
     apres par les branches ci-dessous (setupGame/newGame/showAmi...) : sans
     ce garde-fou ici, quitter Entre amis avant d'avoir cree de partie vers
     un autre onglet aurait laisse le plateau cache partout ensuite. */
  { const bw=document.querySelector(".board-wrap"); if(bw&&m!=="play"&&m!=="friend")bw.classList.remove("hide"); }
  majLayoutSolo();
  /* Les pendules ne concernent que l'onglet Jouer. renderClocks le sait deja,
     mais rien ne l'appelait au changement d'onglet : elles restaient donc
     affichees au-dessus de l'echiquier des exercices. */
  if(typeof renderClocks==="function")renderClocks();
}
/* ... et apres (anciennes enveloppes de ui2.js et de ui3.js). */
function ecranPlateauFin(m){
  renderExtraStats();applyEvalPref();
  if(m!=="play")return;
  renderOpening();renderSheetPlay();
  /* Bug signale le 27/11 : quitter une nouvelle partie pendant que la fenetre
     « Pret » etait ouverte la masquait (ecranOuvrir), mais la partie restait en
     attente du depart ; au retour, plus de bouton et une pendule figee. On
     rouvre donc la fenetre tant que la partie n'a pas ete lancee. */
  if(awaitingStart&&game&&typeof showReady==="function"){const rb=$("readyBanner");if(rb&&rb.classList.contains("hide"))showReady(readyTc);}
}
ecranDeclarer("home",{blocs:["pane-home"],commun:true,ouvrir(){renderProgress();syncTC();}});
ecranDeclarer("play",{onglets:["tab-play","tab-jouer"],blocs:["pane-play"],plateau:true,commun:true,ouvrir(opts){
  /* Partie importee (Analyser, « Charger une partie ») : elle se pose elle-meme
     (ui2.js) ; ni reprise de la partie sauvegardee, ni nouvelle partie. */
  if(!(opts&&opts.position)&&positionAttente){positionAttente=null;positionHabiller();}
  if(opts&&opts.revue){}
  else if(opts&&opts.position)setupGame();
  else if(opts.fresh)newGame();
  else if(mainGame&&mainStarted){game=mainGame;sanList=mainSan;lastMove=mainLast;gameStarted=true;flipped=mainFlipped;selected=-1;marks={};refreshGame();
      /* Coup de l'ordinateur interrompu par le changement d'onglet (lancerOrdi). */
    if(ordiEnSuspens===game&&game.turn!==myColor&&!gameOver()){ordiEnSuspens=null;lancerOrdi();}}
  else if(pendingPlaySave&&typeof showResumeChoice==="function")showResumeChoice();
  else setupGame();
  syncTC();
}});
ecranDeclarer("puzzles",{onglets:["tab-puzzles"],blocs:["pane-puzzles"],plateau:true,commun:true,ouvrir(opts){
    /* Si un sprint tournait dans Defis, le bloc de l'exercice y est encore :
       on le ramene avant d'afficher l'onglet, sinon il serait vide. */
  if(typeof rushRestore==="function")rushRestore();
  renderProgress();
    /* Les finales sont dans cet onglet depuis la reorganisation : sans cet
       appel, la liste des cinq positions restait vide. Elles vivaient
       auparavant dans l'onglet "train", qui les preparait de son cote. */
  if(typeof renderEgChips==="function")renderEgChips();
    /* renderEgChips() ne redessine que les puces ; le statut d'une tentative
       en cours (ou son message de fin) ne suivait donc pas un changement de
       langue fait pendant qu'on etait sur un autre onglet, puisque rien ne
       rappelait renderEndgame() au retour sur Exercices. */
  if(typeof renderEndgame==="function")renderEndgame();
    /* Menu a 5 cartes (discussion UX du 2026-09-03) : par defaut, un clic
       sur l'onglet "Resoudre" (aucun opts.screen precise) montre le menu,
       pas un plateau directement -- seul un choix explicite (clic sur une
       carte) ou un lien profond/le duel du jour/une revision d'erreur
       (qui passent opts.screen eux-memes) va droit au contenu.
       opts.daily est garde pour compatibilite avec les appels existants
       (deep-link #puzzle=, etc.) qui ne connaissaient pas encore "screen". */
  const screen=opts.screen||(opts.daily?"daily":"menu");
  if(typeof showSolveScreen==="function")showSolveScreen(screen);
}});
/* Une lecon jouee avec les Noirs ne laisse pas l'echiquier retourne derriere elle. */
ecranDeclarer("debut",{onglets:["tab-apprendre"],blocs:["pane-debut"],plateau:true,commun:true,fermer(){flipped=false;},ouvrir(){debutOuvrir();}});
ecranDeclarer("friend",{onglets:["tab-friend","tab-jouer"],blocs:["pane-friend"],plateau:true,commun:true,ouvrir(){
  renderDailyChips();rebuildAmi();showAmi();
  if(typeof renderAmiHistory==="function")renderAmiHistory();
}});

/* ---------- listeners ---------- */
$("brand").onclick=()=>{setMode("home");goTop();};
$("tab-play").onclick=()=>{setMode("play");goTop();};
$("tab-puzzles").onclick=()=>{setMode("puzzles");goTop();};
$("tab-friend").onclick=()=>{setMode("friend");goTop();};
/* L'accueil ne propose pas de choix de couleur : la tirer au sort est donc
   plus juste que d'imposer les Blancs. Le reglage de l'onglet Jouer n'est pas
   ecrase, il n'y a simplement rien a respecter ici. */
function tirerCouleur(){
  /* On passe le reglage lui-meme en "au hasard", pas seulement la couleur :
     le selecteur doit decrire ce qui s'est passe. Changer myColor sans
     toucher colorMode affichait "Blancs" alors que la couleur avait ete
     tiree au sort, et une seconde partie serait repartie en Blancs fixes
     sans qu'on l'ait demande. */
  colorMode="r";
  myColor=Math.random()<0.5?W:B;
  if(typeof syncColorSeg==="function")syncColorSeg();
}
$("heroPlay").onclick=()=>{
  if(tcCat==="daily"){setMode("friend");goTop();return;}
  tirerCouleur();
  setMode("play",{fresh:true});
  goTop();
};
$("heroPuzzle").onclick=()=>{setMode("puzzles",{daily:true});goTop();};
$("heroDebut").onclick=()=>{setMode("debut");goTop();};
$("cardPlay").onclick=()=>{tirerCouleur();setMode("play",{fresh:true});goTop();};
$("cardPuzzles").onclick=()=>{setMode("puzzles");goTop();};
$("cardFriend").onclick=()=>{setMode("friend");goTop();};
$("segColor").addEventListener("click",e=>{
  const b=e.target.closest("button"); if(!b)return;
  colorMode=b.dataset.v;
  if(colorMode==="r")myColor=Math.random()<0.5?W:B;
  else myColor=colorMode==="w"?W:B;
  syncColorSeg();
  if(gameStarted)newGame(); else setupGame();
});
/* Pendant une partie en mode aleatoire, on met en avant la couleur tiree
   plutot que le bouton "Au hasard" : sinon le joueur ne saurait pas de quel
   cote il joue sans regarder l'echiquier. Hors partie, c'est le mode choisi
   qui reste en avant. */
/* Le selecteur montre toujours le REGLAGE choisi, jamais la couleur tiree.
   J'avais d'abord affiche la couleur obtenue pendant une partie en mode
   aleatoire, en pensant qu'on ne saurait pas de quel cote on joue. C'est
   faux : l'echiquier est retourne, l'adversaire est nomme et la pendule
   indique qui est qui. Montrer autre chose que le reglage rendait le
   selecteur incoherent avec les deux autres options, qui restent affichees
   telles qu'on les a choisies. */
function syncColorSeg(){
  const seg=$("segColor"); if(!seg)return;
  for(const x of seg.children)x.setAttribute("aria-pressed",x.dataset.v===colorMode);
}
$("segLevel").addEventListener("click",e=>{
  const b=e.target.closest("button"); if(!b)return;
  botLevel=+b.dataset.v;
  /* Les reglages ne se touchent qu'hors partie : la force figee de la partie
     precedente ne doit plus etre affichee a cote du nouveau nom. */
  eloPartieFixe=null;
  syncForce();
  /* Le nom affiche au-dessus de la pendule porte la force : il doit suivre
     le changement, sinon il annoncerait l'ancien niveau. */
  if(typeof renderClocks==="function")renderClocks();
});
if($("adapteNiveau"))$("adapteNiveau").addEventListener("click",()=>{
  botLevel=botLevel===NIVEAU_MESURE?niveauNomme:NIVEAU_MESURE;
  eloPartieFixe=null;
  syncForce();
  if(typeof renderClocks==="function")renderClocks();
});
syncForce();
$("btnNew").onclick=()=>{
  if(gameStarted){setupGame();return;}
  /* Depuis une position de l'editeur : elle part, sans pendule (avant
     newGame, dont les enveloppes lisent pendingStartFen). */
  if(positionAttente){pendingStartFen=positionAttente;pendingNoClock=true;positionAttente=null;positionHabiller();}
  newGame();
};
/* Depuis la revue : revenir aux reglages, ou rejouer tout de suite avec les memes. */
if($("btnRevueNouvelle"))$("btnRevueNouvelle").onclick=()=>{
  setupGame();
  const p=$("settingsPanel"); if(p){try{p.scrollIntoView({behavior:"smooth",block:"center"});}catch(e){p.scrollIntoView();}}
};
if($("btnRevanche"))$("btnRevanche").onclick=()=>{newGame();if(typeof goTop==="function")goTop();};
/* plus de bouton Reprendre : la fonction reste pour l'historique du code */
$("btnHint").onclick=hintGame;
$("btnNext").onclick=nextPuzzle;
/* btnDaily a disparu du HTML (menu a 5 cartes, 2026-09-03) : "Puzzle du
   jour" se rejoint desormais via cardSolveDaily, cable plus bas avec les
   4 autres cartes du menu. */
$("btnHintEx").onclick=hintPuzzle;
/* btnSolve a fusionne avec btnHintEx : plus de bouton dedie. */
/* « Recommencer l'exercice » recharge l'exercice comme la premiere fois, avec
   tous les abonnes de « exercice:charge » (coach, lecons, duel, badges).
   Jusqu'au 29/11, ce bouton pose avant les anciennes enveloppes les sautait :
   un exercice « Tire de ta partie » perdait son titre, la ligne de lecon
   restait. Corrige avec l'accord d'Alexandre (QCM du 29/11). */
$("btnRetry").onclick=function(){return loadPuzzle();};
$("btnCodeGen").onclick=showCode;
$("btnCodeCopy").onclick=()=>{if(!$("codeOut").value)showCode();copyText($("codeOut").value);$("codeMsg").textContent=t("Code copied.");};
$("btnCodeLoad").onclick=loadCode;
$("btnReset").onclick=()=>{
  prog={level:1,solved:0,streak:0,best:0,correctRun:0,wrongRun:0,seen:[],echelle:ECHELLE};
  /* Le bouton vit dans le menu depuis le 2026-11-19 : on ne charge un nouvel
     exercice que si l'on est dans les exercices, pas au milieu d'une partie. */
  saveProg();renderProgress();if(mode==="puzzles")nextPuzzle();
};
/* Choix de couleur pour une partie par correspondance, en overlay (voir
   amiColorModal, template.html) plutot qu'en ligne dans le panneau "New
   game" : "Nouvelle partie" ouvre la modale, choisir une couleur cree la
   partie tout de suite (amiColor pose puis newAmiGame(), meme mecanique
   qu'avant, juste sans bouton "Creer" separe). Un clic sur le fond ferme
   sans rien creer, comme un choix qu'on peut annuler. */
/* La modale vit maintenant dans .board-frame (voir template.html), or
   updateAmiBoardVisibility() garde .board-wrap en display:none tant
   qu'aucune partie n'est creee : sans ce devoilement temporaire l'overlay
   serait pose dans un conteneur masque, donc invisible. On ne montre que le
   plateau, ni la barre d'outils ni la feuille de partie, qui n'auraient rien
   a afficher avant le premier coup. Le plateau est deja rendu par showAmi()
   meme quand il est cache : rien a redessiner ici, seule la classe change.
   majLayoutSolo() suit, c'est lui qui tient la colonne unique a jour a
   partir de l'etat reel de .board-wrap. */
function apercuPlateauAmi(actif){
  const bw=document.querySelector(".board-wrap");
  if(bw)bw.classList.toggle("hide",!actif&&!amiStarted);
  majLayoutSolo();
}
function fermerAmiColor(){
  $("amiColorModal").classList.remove("on");
  apercuPlateauAmi(false);
}
$("btnAmiNew").onclick=()=>{
  apercuPlateauAmi(true);
  $("amiColorModal").classList.add("on");
};
$("amiColorModal").addEventListener("click",e=>{
  if(e.target.id==="amiColorModal"){fermerAmiColor();return;}
  const b=e.target.closest("button[data-v]"); if(!b)return;
  /* « Au hasard » (2026-11-21) : tire au moment de creer la partie. */
  amiColor=b.dataset.v==="r"?(Math.random()<0.5?W:B):b.dataset.v==="w"?W:B;
  $("amiColorModal").classList.remove("on");
  newAmiGame();
});
$("btnAmiUndo").onclick=undoAmi;
$("btnResign").onclick=resignGame;
/* Retournement manuel de l'echiquier (Jouer + Entre amis, voir setMode).
   Purement visuel : render()/updateEval() savent deja tout dessiner selon
   "flipped" (deja utilise pour l'orientation automatique cote Noirs), donc
   il n'y a rien d'autre a synchroniser. */
function toggleFlip(){flipped=!flipped;render();updateEval();}
if($("btnFlip"))$("btnFlip").onclick=toggleFlip;
$("btnAmiResign").onclick=()=>{
  const b=$("btnAmiResign");
  if(!b.classList.contains("armed")){
    b.classList.add("armed");b.textContent=t("Confirm resignation");
    setTimeout(()=>{b.classList.remove("armed");b.textContent=t("Resign this game");},5000);
    return;
  }
  b.classList.remove("armed");b.textContent=t("Resign this game");
  amiResigned=amiColor;saveAmi();showAmi();
};
window.addEventListener("hashchange",()=>{
  const d=readDeepLink();
  if(d&&applyDeepLink(d)){noterFragment();return;}
  if(readHash()){setMode("friend");noterFragment();}
});

/* ---------- start ---------- */
/* Icones des cartes d'accueil : memes pieces que sur l'echiquier, mais en
   laiton, la couleur d'illustration du site. L'oeil et le naseau du cavalier
   gardent leur remplissage noir d'origine, sans quoi ils disparaitraient. */
const icoBrass=t=>{
  let s='<svg viewBox="0 0 45 45" aria-hidden="true">';
  for(const f of PIECES[t]||[]){
    const a=[];
    if(f.t==="circle")a.push('cx="'+f.cx+'" cy="'+f.cy+'" r="'+f.r+'"');
    else a.push('d="'+f.d+'"');
    if(!f.fixe)a.push('style="fill:var(--brass);stroke:var(--ink)" stroke-linecap="round" stroke-linejoin="round"');
    else a.push('style="fill:var(--ink)"');   /* oeil et naseau : plein, sans contour */
    if(f.sw)a.push('stroke-width="'+f.sw+'"');
    s+='<'+f.t+' '+a.join(' ')+'/>';
  }
  return s+'</svg>';
};
/* La marque a l'elephant (entete + filigrane "The elephant on the board")
   fait desormais partie du HTML genere par build_site.js, comme sur les
   pages claires : elle s'affiche meme si ce script ne s'execute jamais
   (moteur d'indexation, previsualisation sans JavaScript). Rien a poser ici. */
poserHtml($("icoPlay"),icoBrass("n"));
poserHtml($("icoPuzzles"),icoBrass("q"));
poserHtml($("icoFriend"),icoBrass("p"));
/* hCount n'est plus rempli ici (2026-10-24) : il porte sa valeur dans
   data-nombre et applyI18n (i18n.js) l'affiche avec le separateur de
   milliers de la langue, a chaque bascule. */

buildBoard();
Promise.all([loadProg(),loadAmi(),loadLang(),loadHistory(),loadPlaySave(),loadAmiHistory()]).then(()=>{
  applyI18n();
  renderProgress();syncTC();renderDailyChips();renderExplore();renderHistory();
  shareButtons($("siteShare"),baseUrl(),t("Come play chess on chang64:"),true);
  /* Le QR code du site, dans la langue de la page (2026-11-24). */
  try{const q=$("siteQr");if(q&&typeof cpQr==="function"){poserHtml(q,cpQr(location.origin+location.pathname));q.setAttribute("role","img");q.setAttribute("aria-label",t("QR code to open chang64"));}}catch(e){const q=$("siteQr");if(q)q.hidden=true;}
  /* Plus de segAmiColor a resynchroniser au demarrage (2026-09-04) : le
     choix de couleur d'une partie par correspondance vit desormais dans
     amiColorModal (voir plus haut), une modale sans etat persistant a
     restaurer -- chaque clic y agit tout de suite, rien a cocher au
     chargement. */
  const deep=readDeepLink();
  if(deep&&applyDeepLink(deep))noterFragment();
  else if(readHash()){setMode("friend");noterFragment();}
  else setMode("home");
});
