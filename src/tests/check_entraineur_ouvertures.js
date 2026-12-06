/* Verification de l'entraineur d'ouvertures (2026-12-06, chantier 12).
   Lancement : node tests/check_entraineur_ouvertures.js (apres node build_site.js)
               --rapide : sans Stockfish (les regles et les textes seulement)
   Source : entraineur/ouvertures.json (fabrique par
   design/entraineur-ouvertures/fabrique.js). Ce test relit :
   - les lignes par le moteur de regles : coups legaux, un seul coup du joueur
     par position dans une ouverture (sinon il ne saurait pas lequel reciter),
     une idee pour chacun, des « autres bons coups » legaux et distincts ;
   - les textes : les 10 langues partout, memes variables qu'en anglais, ni
     point median ni emoji, ponctuation francaise du fichier construit ;
   - par Stockfish (profondeur 12) : chaque coup du joueur dans la ligne est a
     moins de 0,4 pion du meilleur coup, et chaque « autre bon coup » a moins de
     0,7 pion (le releve de fabrique.js, a la profondeur 14, en garde 0,3 et
     0,4 : la marge couvre l'ecart entre les deux profondeurs). Aucune faute
     n'est donc presentee comme bonne. */
const fs = require("fs"), path = require("path");
const SRC = path.join(__dirname, "..");
const { Game } = require(path.join(SRC, "engine.js"));
const { CODES } = require(path.join(SRC, "langues", "registre.js"));
const D = require(path.join(SRC, "entraineur_build.js")).lire();
const RAPIDE = process.argv.includes("--rapide");
let ok = 0, ko = 0;
const T = (n, c, d) => { if (c) { ok++; console.log("  OK   " + n); } else { ko++; console.log("  FAIL " + n + (d !== undefined ? "  -> " + d : "")); } };
const propre = s => s.replace(/[+#]/g, "");
const PROF = 12, MAX_LIGNE = 40, MAX_AUSSI = 70;

/* Rejoue une ligne ; rend [{ prefixe, san, uci, ucis (avant), joueur }]. */
function rejouer(o, ligne) {
  const g = new Game(), out = [], ucis = [];
  const coups = ligne.split(" ");
  for (let i = 0; i < coups.length; i++) {
    const m = g.moves().find(x => propre(g.san(x)) === coups[i]);
    if (!m) return { erreur: coups.slice(0, i + 1).join(" ") };
    const u = g.uci(m);
    out.push({ prefixe: coups.slice(0, i).join(" "), san: coups[i], uci: u, ucis: ucis.slice(), joueur: (i % 2 === 0) === (o.c === "w"), g: null });
    g.makeMove(m); ucis.push(u);
  }
  return { pas: out };
}
function legauxApres(ucis) {
  const g = new Game();
  for (const u of ucis) g.makeMove(g.moves().find(x => g.uci(x) === u));
  return g.moves().map(m => ({ san: propre(g.san(m)), uci: g.uci(m) }));
}

(async () => {
  console.log("--- Les lignes ---");
  T("six ouvertures, trois par couleur", D.ouvertures.length === 6 && D.ouvertures.filter(o => o.c === "w").length === 3);
  const aEvaluer = [];
  for (const o of D.ouvertures) {
    T(o.id + " : 2 a 4 lignes", o.lignes.length >= 2 && o.lignes.length <= 4, o.lignes.length);
    const attendu = {};
    let legal = true, unique = true, idees = true, nb = [];
    for (const l of o.lignes) {
      const r = rejouer(o, l);
      if (r.erreur) { legal = false; T(o.id + " : coup illegal", false, r.erreur); continue; }
      nb.push(r.pas.filter(p => p.joueur).length);
      for (const p of r.pas) {
        if (!p.joueur) continue;
        if (attendu[p.prefixe] && attendu[p.prefixe].san !== p.san) { unique = false; console.log("    deux coups apres « " + p.prefixe + " » : " + attendu[p.prefixe].san + " et " + p.san); }
        if (!attendu[p.prefixe]) attendu[p.prefixe] = p;
        if (!o.idees[p.prefixe] || !D.textes.en.idees[o.idees[p.prefixe]]) { idees = false; console.log("    sans idee : « " + p.prefixe + " »"); }
      }
    }
    T(o.id + " : toutes les lignes sont legales", legal);
    T(o.id + " : de 5 a 8 coups du joueur par ligne", nb.every(n => n >= 5 && n <= 8), nb.join(" "));
    T(o.id + " : un seul coup du joueur par position", unique);
    T(o.id + " : une idee pour chaque coup du joueur", idees);
    T(o.id + " : ni idee ni « autre coup » pour une position qui n'existe pas",
      Object.keys(o.idees).every(k => attendu[k]) && Object.keys(o.aussi).every(k => attendu[k]));
    let aussiOk = true;
    for (const k in attendu) {
      const leg = legauxApres(attendu[k].ucis), sans = leg.map(x => x.san);
      for (const s of o.aussi[k] || []) {
        if (!sans.includes(s) || s === attendu[k].san) { aussiOk = false; console.log("    autre coup faux : « " + k + " » " + s); }
        else aEvaluer.push({ o: o.id, k, s, uci: leg.find(x => x.san === s).uci, ucis: attendu[k].ucis, aussi: true });
      }
      aEvaluer.push({ o: o.id, k, s: attendu[k].san, uci: attendu[k].uci, ucis: attendu[k].ucis, aussi: false });
    }
    T(o.id + " : les « autres bons coups » sont legaux et differents du coup de la ligne", aussiOk);
  }

  console.log("--- Les textes ---");
  const en = D.textes.en, vars = s => (String(s).match(/\{\w+\}/g) || []).sort().join(",");
  for (const c of CODES) {
    const t = D.textes[c];
    if (!t) { T(c + " : textes presents", false); continue; }
    const manque = [];
    for (const o of D.ouvertures) { if (!t.noms[o.id]) manque.push("nom " + o.id); if (!t.briefs[o.id]) manque.push("brief " + o.id); }
    for (const k in en.idees) if (!t.idees[k]) manque.push("idee " + k);
    for (const k in en.ui) {
      if (k === "jours") { for (const j in en.ui.jours) if (!(t.ui.jours || {})[j]) manque.push("jours " + j); continue; }
      if (!t.ui[k]) manque.push("ui " + k);
      else if (vars(t.ui[k]) !== vars(en.ui[k])) manque.push("variables " + k);
    }
    T(c + " : tous les textes, memes variables qu'en anglais", !manque.length, manque.slice(0, 5).join(" ; "));
    const tout = JSON.stringify(t);
    T(c + " : ni point median, ni emoji, ni tiret cadratin", !/[·•●○]|\p{Extended_Pictographic}/u.test(tout) && (c === "ru" || !/—/.test(tout)));
  }
  const fr = path.join(SRC, "site", "data", "entraineur-fr.json");
  if (fs.existsSync(fr)) {
    const s = fs.readFileSync(fr, "utf8");
    T("fichier construit, francais : jamais « : ; ! ? » apres une espace simple", !/ [:;!?»]/.test(s), (s.match(/.{20} [:;!?»]/) || [""])[0]);
    T("fichier construit : les lignes des six ouvertures", JSON.parse(s).o.length === 6);
  } else T("fichier construit present (lancer node build_site.js)", false);
  const NV = JSON.parse(fs.readFileSync(path.join(SRC, "nouveautes.json"), "utf8")), nv = NV.find(e => e.en[0] === "Opening trainer");
  T("l'entree des nouveautes existe, dans les 10 langues, titre et texte", !!nv && CODES.every(l => Array.isArray(nv[l]) && nv[l].length === 2 && nv[l][1].length > 80));

  if (RAPIDE) { console.log("=== " + ok + " OK, " + ko + " FAIL ==="); process.exit(ko ? 1 : 0); }
  console.log("--- Stockfish, profondeur " + PROF + " ---");
  const { ouvrir } = require("./outils/stockfish_node.js");
  const sf = await ouvrir("check-entraineur");
  const DEPART = new Game().fen();
  /* Valeur d'un coup pour le camp qui le joue : moins l'evaluation apres. */
  const cache = {};
  const valeur = async (ucis, u) => {
    const cle = ucis.concat([u]).join(" ");
    if (!(cle in cache)) { const e = await sf.evaluer(DEPART, PROF, ucis.concat([u])); cache[cle] = -e.cp; }
    return cache[cle];
  };
  const meilleur = {};
  const fautesLigne = [], fautesAussi = [];
  for (const a of aEvaluer) {
    const cle = a.ucis.join(" ");
    if (!(cle in meilleur)) {
      const e = await sf.evaluer(DEPART, PROF, a.ucis);
      meilleur[cle] = e.best ? await valeur(a.ucis, e.best) : null;
    }
    const v = await valeur(a.ucis, a.uci), perte = meilleur[cle] - v;
    if (perte > (a.aussi ? MAX_AUSSI : MAX_LIGNE)) (a.aussi ? fautesAussi : fautesLigne).push(a.o + " « " + a.k + " » " + a.s + " perd " + perte);
  }
  sf.fermer();
  const nLigne = aEvaluer.filter(a => !a.aussi).length, nAussi = aEvaluer.length - nLigne;
  T(nLigne + " coups du joueur dans les lignes : a moins de " + MAX_LIGNE / 100 + " pion du meilleur", !fautesLigne.length, fautesLigne.slice(0, 5).join(" ; "));
  T(nAussi + " « autres bons coups » : a moins de " + MAX_AUSSI / 100 + " pion du meilleur", !fautesAussi.length, fautesAussi.slice(0, 5).join(" ; "));
  console.log("=== " + ok + " OK, " + ko + " FAIL ===");
  process.exit(ko ? 1 : 0);
})();
