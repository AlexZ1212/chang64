/* Chemin d'apprentissage (onglet Apprendre, 2026-11-22) : preparation par
   build_site.js. Le contenu est dans chemin/ : un fichier par chapitre, voir
   chemin/LISEZ-MOI.md. Aucun code a toucher pour ajouter un chapitre.

   - plan()   : le resume pose dans le script (jeton __CHEMIN_PLAN__ de
                apprendre.js) : l'ordre des chapitres et leur nombre de lecons,
                de quoi savoir sans rien charger si un chapitre est fini ;
   - ecrire() : data/chemin-<langue>.json, les textes et les positions dans la
                langue de la page (repli sur l'anglais, signale par le build).

   Chaque position est controlee ici par le moteur de regles (coup legal, mat
   reel, suite jouable) : une position fausse arrete la construction du site.
   tests/check_chemin_positions.js va plus loin (Stockfish). */
const fs = require("fs"), path = require("path");
const { Game } = require("./engine.js");
const { CODES } = require("./langues/registre.js");
const DOSSIER = path.join(__dirname, "chemin");
/* Les finales jouables d'Explorer (ENDGAMES, ui3.js). */
const FINALES_EXPLORER = ["kq", "kr", "krr", "kbn", "kp"];

const lire = f => JSON.parse(fs.readFileSync(path.join(DOSSIER, f), "utf8"));
function charger() {
  const plan = lire("plan.json");
  const chapitres = plan.chapitres.map(id => {
    const c = lire(id + ".json");
    if (c.id !== id) throw new Error("chemin/" + id + ".json : id attendu « " + id + " », trouve « " + c.id + " »");
    return c;
  });
  if (!Array.isArray(plan.sections)) plan.sections = [];
  return { plan, chapitres, placement: lire("placement.json") };
}

/* ---------- Controle par le moteur de regles ---------- */
const coup = (g, u) => g.moves().find(m => g.uci(m) === u);
function controlerExo(ex, ou) {
  const erreur = m => { throw new Error("Chemin, " + ou + " : " + m); };
  let g;
  try { g = new Game(ex.fen); } catch (e) { erreur("position illisible (" + ex.fen + ")"); }
  if (ex.avant) { const m = coup(g, ex.avant); if (!m) erreur("coup prealable illegal " + ex.avant); g.makeMove(m); }
  if (!Array.isArray(ex.sol) || !ex.sol.length) erreur("aucune solution");
  for (const u of ex.sol) if (!coup(g, u)) erreur("solution illegale " + u);
  if (ex.cible && ex.sol[0].slice(2, 4) !== ex.cible) erreur("la case marquee n'est pas l'arrivee");
  if (ex.mat) {
    const mats = [];
    for (const m of g.moves()) { g.makeMove(m); if (g.isCheckmate()) mats.push(g.uci(m)); g.undoMove(); }
    const tries = a => a.slice().sort().join(",");
    if (tries(mats) !== tries(ex.sol)) erreur("les mats possibles (" + mats.join(" ") + ") ne sont pas les solutions (" + ex.sol.join(" ") + ")");
  }
  /* « Joue un coup qui ne fait pas pat, n'importe lequel » (2026-11-22,
     demande d'Alexandre) : les solutions sont exactement les coups qui ne
     font pas pat, aucun ne donne de piece (sinon « n'importe lequel » serait
     faux), et chaque coup qui fait pat a sa raison. */
  if (ex.sansPat) {
    if (ex.mat || ex.reponse) erreur("un exercice sansPat n'a ni mat ni reponse");
    const pats = [], bons = [], donnes = [];
    for (const m of g.moves()) {
      const u = g.uci(m);
      g.makeMove(m);
      if (!g.isCheckmate() && !g.moves().length) pats.push(u);
      else { bons.push(u); if (g.moves().some(x => x.captured)) donnes.push(u); }
      g.undoMove();
    }
    const tries = a => a.slice().sort().join(",");
    if (!pats.length) erreur("aucun coup ne fait pat : l'exercice n'a pas d'objet");
    if (tries(bons) !== tries(ex.sol)) erreur("les coups qui ne font pas pat (" + bons.join(" ") + ") ne sont pas les solutions (" + ex.sol.join(" ") + ")");
    if (tries(pats) !== tries(ex.pat || [])) erreur("les coups qui font pat (" + pats.join(" ") + ") ne sont pas ceux du champ pat");
    if (donnes.length) erreur("ces coups acceptes donnent une piece : " + donnes.join(" "));
    for (const u of pats) if (!(ex.faux || {})[u]) erreur("le coup " + u + " fait pat et n'a pas sa raison dans faux");
  }
  for (const u of Object.keys(ex.faux || {})) if (u !== "*" && !coup(g, u)) erreur("coup faux illegal " + u);
  for (const u of Object.keys(ex.faux || {})) if (ex.sol.includes(u)) erreur("le coup " + u + " est a la fois juste et faux");
  /* Section Strategie (2026-12-02) : aussi (coups acceptes, presque aussi bons),
     fautes (coups qui coutent cher) ; des coups legaux, chacun a sa place. */
  if (ex.aussi) {
    for (const u of ex.aussi.concat(ex.fautes || [])) if (!coup(g, u)) erreur("coup illegal dans aussi ou fautes " + u);
    for (const u of ex.aussi) if (ex.sol.includes(u)) erreur("le coup " + u + " est a la fois l'idee et « aussi »");
    for (const u of ex.fautes || []) if (ex.sol.includes(u) || ex.aussi.includes(u)) erreur("le coup " + u + " est a la fois accepte et une faute");
    for (const u of Object.keys(ex.faux || {})) if (u !== "*" && !(ex.fautes || []).includes(u)) erreur("le coup " + u + " a sa raison dans faux sans etre une faute");
    /* aussi vide (chapitres 39 et 41, 2026-12-05) : plusieurs solutions, pas
       de coup « aussi », donc pas d'idee a redire ; faux "*" pour les fautes. */
    if (!ex.mieux || (ex.aussi.length && !ex.idee)) erreur("un exercice de strategie a ses textes idee et mieux");
    if (ex.mat || ex.reponse || ex.sansPat) erreur("un exercice de strategie n'est ni un mat ni un pat");
  } else if (ex.fautes || ex.mieux) erreur("fautes et mieux vont avec aussi");
  /* Mat en deux (chapitre 9) : les solutions sont exactement les premiers
     coups qui forcent le mat au coup suivant contre toute defense ; il n'y a
     pas de mat en un ; la reponse noire prevue est legale apres chaque
     solution, et le joueur a bien un mat ensuite. */
  if (ex.reponse) {
    if (ex.mat || ex.suite) erreur("un mat en deux n'a ni mat ni suite");
    const matEnUn = () => g.moves().some(m => { g.makeMove(m); const k = g.isCheckmate(); g.undoMove(); return k; });
    if (matEnUn()) erreur("il y a un mat en un : ce n'est pas un mat en deux");
    const forcent = [];
    for (const m of g.moves()) {
      g.makeMove(m);
      const rep = g.moves();
      const ok = rep.length > 0 && rep.every(r => { g.makeMove(r); const k = matEnUn(); g.undoMove(); return k; });
      g.undoMove();
      if (ok) forcent.push(g.uci(m));
    }
    const tries = x => x.slice().sort().join(",");
    if (tries(forcent) !== tries(ex.sol)) erreur("les coups qui forcent le mat en deux (" + forcent.join(" ") + ") ne sont pas les solutions (" + ex.sol.join(" ") + ")");
    for (const u of ex.sol) {
      g.makeMove(coup(g, u));
      const r = coup(g, ex.reponse);
      if (!r) erreur("reponse " + ex.reponse + " illegale apres " + u);
      g.makeMove(r); if (!matEnUn()) erreur("pas de mat apres " + u + " " + ex.reponse); g.undoMove();
      g.undoMove();
    }
  }
  if (ex.suite) {
    const s = coup(g, ex.sol[0]); g.makeMove(s);
    /* suiteAussi (Combinaisons, 2026-12-05) : d'autres coups du joueur, acceptes au milieu de la suite. */
    for (const k in ex.suiteAussi || {}) if (!(k % 2) || k >= ex.suite.length || !Array.isArray(ex.suiteAussi[k]) || !ex.suiteAussi[k].length) erreur("suiteAussi : l'indice " + k + " n'est pas un coup du joueur dans la suite");
    ex.suite.forEach((u, k) => {
      for (const v of (ex.suiteAussi || {})[k] || []) if (v === u || !coup(g, v)) erreur("suiteAussi : " + v + " n'est pas un autre coup legal a l'indice " + k);
      const m = coup(g, u); if (!m) erreur("suite illegale " + u); g.makeMove(m);
    });
    /* La suite finit par un pat (chapitre 23, 2026-12-03). */
    if (ex.suitePat && (g.moves().length || g.inCheck(g.turn))) erreur("la suite annonce un pat, il n'y en a pas");
  }
}
function controler(D) {
  for (const c of D.chapitres) {
    if (c.integre) continue;
    for (const et of c.etapes || []) for (const ex of et.exos || []) if (!c.makruk && (new Game(ex.fen).turn === 1) !== (!!c.noir !== !!ex.avant)) throw new Error("Chemin, chapitre " + c.id + " : un exercice n'est pas au trait du joueur (champ noir)");
    for (const l of c.liens || []) if (!l.famille || !l.titre) throw new Error("Chemin, chapitre " + c.id + " : un lien a sa famille d'ouvertures et son titre");
    if (!Array.isArray(c.etapes) || !c.etapes.length) throw new Error("Chemin, chapitre " + c.id + " : aucune lecon");
    c.etapes.forEach((et, i) => {
      if (!Array.isArray(et.exos) || !et.exos.length) throw new Error("Chemin, chapitre " + c.id + ", lecon " + (i + 1) + " : aucun exercice");
      et.exos.forEach((ex, j) => (c.makruk ? controlerMakruk : controlerExo)(ex, "chapitre " + c.id + ", lecon " + (i + 1) + ", exercice " + (j + 1)));
    });
    if (c.finale && !FINALES_EXPLORER.includes(c.finale)) throw new Error("Chemin, chapitre " + c.id + " : finale inconnue dans Explorer (" + c.finale + ")");
    if (c.theme && c.finale) throw new Error("Chemin, chapitre " + c.id + " : theme ou finale, pas les deux");
    if (c.boss && c.boss.makruk && !c.makruk) throw new Error("Chemin, chapitre " + c.id + " : boss de makruk hors du chapitre de makruk");
    if (c.boss && c.boss.pendule && !/^\d+\+\d+$/.test(c.boss.pendule)) throw new Error("Chemin, chapitre " + c.id + " : pendule du boss illisible");
    if (c.boss && !c.boss.makruk) { try { new Game(c.boss.fen); } catch (e) { throw new Error("Chemin, chapitre " + c.id + " : position du boss illisible"); } }
  }
  const ids = D.chapitres.map(c => c.id);
  /* Les sections du chemin (2026-12-01, « Les bases », « Tactique »...) :
     chacune commence a un chapitre (de), dans l'ordre du chemin, la premiere
     au chapitre 1. Sans section, le chemin reste une seule liste. */
  let avant = -1;
  D.plan.sections.forEach((s, k) => {
    const ou = "Chemin, section " + (k + 1) + " : ", i = ids.indexOf(s.de);
    if (i < 0) throw new Error(ou + "chapitre de depart inconnu " + s.de);
    if (k === 0 && i !== 0) throw new Error(ou + "la premiere section commence au chapitre 1");
    if (i <= avant) throw new Error(ou + "les sections ne suivent pas l'ordre du chemin");
    if (!s.id || !s.titre || !s.desc) throw new Error(ou + "id, titre ou desc manquant");
    avant = i;
  });
  D.placement.positions.forEach((p, i) => {
    controlerExo(p, "test de placement, position " + (i + 1));
    if (p.chapitre && !ids.includes(p.chapitre)) throw new Error("Chemin, test de placement, position " + (i + 1) + " : chapitre inconnu " + p.chapitre);
  });
}

/* Chapitre de makruk (chapitre 40, 2026-12-05) : les positions se jouent sur
   le plateau de makruk.js, avec ses regles. Coups legaux, liste exacte des
   mats, camp qui n'a pas le trait jamais en echec. */
function controlerMakruk(ex, ou) {
  const MK = require("./makruk.js"), erreur = m => { throw new Error("Chemin, " + ou + " : " + m); };
  let P;
  try { P = new MK.Partie(ex.fen); } catch (e) { erreur("position de makruk illisible (" + ex.fen + ")"); }
  if (P.trait !== 1) erreur("les Blancs ont le trait");
  if (P.enEchec(-P.trait)) erreur("le camp qui n'a pas le trait est en echec");
  const L = P.coups(), u = L.map(MK.uci);
  if (!Array.isArray(ex.sol) || !ex.sol.length) erreur("aucune solution");
  for (const s of ex.sol) if (!u.includes(s)) erreur("solution illegale " + s);
  for (const f of Object.keys(ex.faux || {})) if (f !== "*" && !u.includes(f)) erreur("coup faux illegal " + f);
  for (const k of ["avant", "suite", "reponse", "aussi"]) if (ex[k] !== undefined) erreur("champ " + k + " pas encore permis au makruk");
  if (ex.mat) {
    const mats = L.filter(m => { P.jouer(m); const x = !P.coups().length && P.enEchec(P.trait); P.annuler(); return x; }).map(MK.uci);
    if (mats.slice().sort().join() !== ex.sol.slice().sort().join()) erreur("les mats possibles (" + mats.join(" ") + ") ne sont pas les solutions");
  }
}

/* ---------- Ce que le script sait sans rien charger ---------- */
function plan() {
  const D = charger();
  controler(D);
  /* s : la section du chapitre (son rang, a partir de 0) ; h : le chapitre
     est au-dela de ce que couvre le test de placement (2026-12-01) : le test
     ne peut pas le faire sauter, et qui a tout trouve y entre.
     d : le boss est une finale, ou la nulle compte comme une defaite (2026-12-02).
     k : le joueur a les Noirs, lecons et boss (2026-12-03).
     v : contre ce boss, la nulle compte comme une victoire (chapitre 23, 2026-12-03).
     l : chapitre libre, ouvert des que « Les bases » sont finies, sans attendre
         le chapitre d'avant (chapitres 39 a 41, 2026-12-05).
     m : chapitre de makruk, lecons et boss sur le plateau de makruk.js (40). */
  const sec = sectionDe(D), couvert = Math.max(-1, ...D.placement.positions.map(p => D.chapitres.findIndex(c => c.id === p.chapitre)));
  return JSON.stringify(D.chapitres.map((c, i) => Object.assign(c.integre ? { id: c.id } : { id: c.id, n: c.etapes.length, boss: c.boss ? 1 : 0 },
    D.plan.sections.length ? { s: sec[i] } : {}, i > couvert ? { h: 1 } : {}, c.boss && c.boss.finale ? { d: 1 } : {}, c.noir ? { k: 1 } : {}, c.boss && c.boss.nulle ? { v: 1 } : {},
    c.libre ? { l: 1 } : {}, c.makruk ? { m: 1 } : {})));
}
/* Le rang de la section de chaque chapitre. */
function sectionDe(D) {
  const debuts = D.plan.sections.map(s => D.chapitres.findIndex(c => c.id === s.de));
  return D.chapitres.map((c, i) => Math.max(0, debuts.filter(d => d <= i).length - 1));
}
/* Le nombre de positions du test de placement (jeton __CHEMIN_TEST__ de
   apprendre.js) : le badge « Sans faute » demande de les trouver toutes. */
function positionsTest() { return charger().placement.positions.length; }
/* Le titre de chaque chapitre dans une langue, pour la condition de son
   badge (badges_build.js) : [{ id, n (rang dans le chemin, a partir de 1), titre }]. */
function titres(code) {
  return charger().chapitres.map((c, i) => ({ id: c.id, n: i + 1, titre: (c.titre && (c.titre[code] || c.titre.en)) || "" }));
}

/* ---------- Les textes, langue par langue ---------- */
function ecrire(OUT, ponct) {
  const D = charger();
  controler(D);
  fs.mkdirSync(OUT + "/data", { recursive: true });
  const manques = [];
  for (const code of CODES) {
    let absents = 0;
    const tx = o => {
      if (o === undefined || o === null) return undefined;
      if (typeof o === "string") return o;
      if (typeof o[code] === "string") return o[code];
      absents++;
      return o.en;
    };
    const exo = ex => {
      const o = { fen: ex.fen, sol: ex.sol, consigne: tx(ex.consigne) };
      /* suiteAussi : Combinaisons, 2026-12-05 (chemin_aussi.js). */
      /* suiteMat (2026-12-09) : la page l'attend (debutEssaiSocle, ui3.js) pour
         accepter tout mat au dernier coup d'une suite, mais il n'etait pas
         transmis. Retour d'Alexandre : Detourner 4.2, Da4 mat refuse (seul Da1
         etait accepte). */
      for (const k of ["cible", "avant", "mat", "suite", "reponse", "aussi", "fautes", "suiteAussi", "suiteMat"]) if (ex[k] !== undefined) o[k] = ex[k];
      if (ex.ensuite) o.ensuite = tx(ex.ensuite);
      if (ex.apres) o.apres = tx(ex.apres);
      for (const c of ["idee", "mieux"]) if (ex[c]) o[c] = tx(ex[c]);
      if (ex.faux) o.faux = Object.fromEntries(Object.entries(ex.faux).map(([u, v]) => [u, tx(v)]));
      return o;
    };
    const sortie = {
      chapitres: D.chapitres.map(c => {
        const o = { id: c.id, titre: tx(c.titre), desc: tx(c.desc) };
        if (c.integre) return o;
        if (c.makruk) o.makruk = 1;
        if (c.theme) o.theme = c.theme;
        if (c.finale) o.finale = c.finale;
        if (c.liens) o.liens = c.liens.map(l => ({ famille: l.famille, titre: tx(l.titre) }));
        o.etapes = c.etapes.map(et => ({ titre: tx(et.titre), intro: tx(et.intro), exos: et.exos.map(exo) }));
        if (c.boss) o.etapes.push({ titre: tx(c.boss.titre), intro: tx(c.boss.intro), fen: c.boss.fen,
          boss: Object.assign({ fen: c.boss.fen, niveau: c.boss.niveau || 1, gagne: tx(c.boss.gagne) }, c.noir ? { noir: 1 } : {},
            c.boss.pendule ? { pendule: c.boss.pendule } : {}, c.boss.makruk ? { makruk: 1 } : {}), exos: [] });
        return o;
      }),
      aVenir: tx(D.plan.aVenir) || "",
      sections: D.plan.sections.map(s => ({ id: s.id, de: s.de, titre: tx(s.titre), desc: tx(s.desc) })),
      placement: D.placement.positions.map(p => {
        const o = { fen: p.fen, sol: p.sol, ch: p.chapitre || "", ex: tx(p.explication) || "" };
        for (const k of ["avant", "mat"]) if (p[k] !== undefined) o[k] = p[k];
        return o;
      })
    };
    if (absents) manques.push(code + " (" + absents + ")");
    fs.writeFileSync(OUT + "/data/chemin-" + code + ".json", JSON.stringify(ponct ? ponct(code, sortie) : sortie));
  }
  console.log("Chemin            : " + D.chapitres.length + " chapitres, " + D.placement.positions.length + " positions de placement, " +
    CODES.length + " langues" + (manques.length ? " ; textes manquants : " + manques.join(", ") : ", textes complets"));
  return manques;
}
module.exports = { charger, controler, controlerExo, plan, positionsTest, titres, ecrire };
