/* Verification automatique de chang64.
   Lancement : node tests/check_finales_a_jouer.js   (pas besoin de construire le site)

   Les finales a jouer jusqu'au bout (2026-12-06, chantier 12, QCM d'Alexandre :
   dix positions faites main, par paires, « gagner » ou « tenir la nulle »).
   Regle : aucune finale annoncee gagnante qui ne l'est pas, aucune nulle
   annoncee qui se perd. Chaque position est prouvee :
   - par une table exacte (tests/outils/finales_*.js) : roi et pion contre roi,
     fou et pion de la tour contre roi, tour contre pion ; le resultat de la
     position de depart, les Blancs au trait, est calcule sans moteur ;
   - par Stockfish (profondeur 20) pour la dame contre un pion et la tour et
     pion contre tour, ou il n'y a pas de table dans le projet : gagner, au
     moins 3,5 pions ou un mat ; tenir, entre -0,8 et +0,8.
   Ce que disent les textes est aussi verifie quand c'est une affaire de
   position (couleur du fou, pion du fou en septieme, tour sur la troisieme
   rangee, roi noir coupe, roi adverse loin). Et les textes : dix langues,
   jamais « · », ni d'espace avant « : » dans les langues sans cette regle. */
const fs = require("fs"), path = require("path");
const { Game } = require("../engine.js");
const KRKP = require("./outils/finales_krkp.js"), KB = require("./outils/finales_kbpk.js"), TB = require("./outils/finales_tables.js");
const { ouvrir } = require("./outils/stockfish_node.js");
const { CODES } = require("../langues/registre.js");
const FJ = require("../finales_jouables_build.js").lire();
let ok = 0, ko = 0;
const T = (n, c, d) => { if (c) { ok++; console.log("  OK   " + n); } else { ko++; console.log("  FAIL " + n + (d !== undefined ? "  -> " + d : "")); } };

const { F, R, I } = TB;
const lire = f => { const b = {}; f.split(" ")[0].split("/").forEach((l, i) => { let x = 0; for (const c of l) { if (/\d/.test(c)) x += +c; else { (b[c] = b[c] || []).push((7 - i) * 8 + x); x++; } } }); return b; };
const sig = f => f.split(" ")[0].replace(/[^a-zA-Z]/g, "").split("").sort().join("");
const nom = s => "abcdefgh"[F(s)] + (R(s) + 1);
/* miroir vertical, couleurs et trait echanges : la position vue par l'autre camp */
function inverse(fen) {
  const p = fen.split(" ");
  return p[0].split("/").reverse().map(r => r.replace(/[a-zA-Z]/g, c => c === c.toUpperCase() ? c.toLowerCase() : c.toUpperCase())).join("/") + " " + (p[1] === "w" ? "b" : "w") + " - - 0 1";
}
const tabs = {};
/* Resultat exact pour les Blancs : 1 gagne, 0 nulle, -1 perdu ; null sans table. */
function table(fen) {
  const s = sig(fen), b = lire(fen), w = fen.split(" ")[1] === "w";
  if (s === "KPk") return (w ? TB.kpk().w : TB.kpk().b)[I(b.K[0], b.P[0], b.k[0])] ? 1 : 0;
  if (s === "KRkp") { const p = b.p[0], X = KRKP.table(F(p)); return (w ? X.W[p] : X.B[p])[I(b.K[0], b.R[0], b.k[0])] ? 1 : 0; }
  if (s === "BKPk" && F(b.P[0]) === 0) { const B = b.B[0], c = (F(B) + R(B)) & 1, X = tabs[c] || (tabs[c] = KB.table(c)); return (w ? X.w : X.bl)[X.id(b.K[0], B, b.P[0], b.k[0])] ? 1 : 0; }
  if (["Kkp", "KPkr", "Kbkp"].includes(s)) { const r = table(inverse(fen)); return r === null ? null : r === 0 ? 0 : -r; }
  return null;
}
/* Ce que chaque famille met sur l'echiquier : [gagner, tenir]. */
const PIECES = { kp: ["KPk", "Kkp"], fou: ["BKPk", "Kbkp"], tour: ["KRkp", "KPkr"], dame: ["KQkp", "KPkq"], tourpion: ["KPRkr", "KRkpr"] };
const ORDRE = ["kp", "fou", "tour", "dame", "tourpion"];
const D = (a, b) => Math.max(Math.abs(F(a) - F(b)), Math.abs(R(a) - R(b)));

(async () => {
  console.log("\n--- Les dix positions, par paires ---");
  const P = FJ.positions;
  T("dix positions", P.length === 10, P.length);
  T("des identifiants uniques", new Set(P.map(p => p.id)).size === P.length);
  T("cinq familles dans l'ordre de difficulte, gagner puis tenir", P.map(p => p.famille + ":" + p.but).join() === ORDRE.flatMap(f => [f + ":gagner", f + ":tenir"]).join(), P.map(p => p.famille + ":" + p.but).join());
  for (const p of P) {
    const g = new Game(p.fen), [fg, ft] = PIECES[p.famille];
    T(p.id + " : les pieces de la famille", sig(p.fen) === (p.but === "gagner" ? fg : ft), sig(p.fen));
    T(p.id + " : les Blancs jouent, la partie n'est ni finie ni nulle, compteur a zero", g.turn === 0 && g.moves().length > 0 && !g.isDraw() && !g.attacked(g.kingSq[1], 0) && p.fen.split(" ")[4] === "0");
    T(p.id + " : preuve annoncee", p.preuve === (["kp", "fou", "tour"].includes(p.famille) ? "table" : "stockfish"), p.preuve);
  }

  console.log("\n--- Les preuves par table exacte ---");
  for (const p of P.filter(x => x.preuve === "table")) {
    const r = table(p.fen);
    T(p.id + " : table, " + (p.but === "gagner" ? "les Blancs gagnent" : "les Blancs ne perdent pas"), p.but === "gagner" ? r === 1 : r === 0, r);
    /* Ce que la position apprend : tous les coups ne gardent pas le resultat, sauf la ou il s'agit de mener la finale au mat. */
    const g = new Game(p.fen), garde = [], perd = [];
    for (const m of g.moves()) { const u = g.uci(m); g.makeMove(m); const f = g.fen(), x = g.moves().length ? table(f) : (g.inCheck() ? 1 : 0); g.undoMove(); (x === r ? garde : perd).push(u + (x === null ? "?" : "")); }
    console.log("       gardent : " + garde.join(" ") + " | perdent : " + (perd.join(" ") || "aucun"));
    T(p.id + " : chaque premier coup est juge par la table", !garde.concat(perd).some(u => u.endsWith("?")));
    if (p.but === "tenir" || p.famille !== "fou") T(p.id + " : au moins un premier coup ne garde pas le resultat", perd.length > 0, garde.join(" "));
  }

  console.log("\n--- Ce que disent les textes, sur la position ---");
  const pos = id => lire(P.find(p => p.id === id).fen);
  { const b = pos("fou-gagner"), B = b.B[0], promo = 7 * 8 + F(b.P[0]);
    T("fou-gagner : pion de la tour, fou de la couleur de sa case de promotion", F(b.P[0]) === 0 && ((F(B) + R(B)) & 1) === ((F(promo) + R(promo)) & 1)); }
  { const b = pos("fou-tenir"), B = b.b[0], promo = F(b.p[0]);
    T("fou-tenir : pion de la tour, fou d'une autre couleur que sa case de promotion", F(b.p[0]) === 0 && ((F(B) + R(B)) & 1) !== ((F(promo) + 0) & 1)); }
  { const b = pos("dame-tenir"), p = b.P[0];
    T("dame-tenir : pion du fou, a un pas de la dame, protege par le roi", (F(p) === 2 || F(p) === 5) && R(p) === 6 && D(b.K[0], p) === 1);
    T("dame-tenir : le roi noir est loin (au moins 4 cases du pion)", D(b.k[0], p) >= 4, D(b.k[0], p)); }
  { const b = pos("dame-gagner");
    T("dame-gagner : pion du centre en septieme pour les Noirs, son roi a cote", (F(b.p[0]) === 3 || F(b.p[0]) === 4) && R(b.p[0]) === 1 && D(b.k[0], b.p[0]) === 1); }
  { const b = pos("tourpion-gagner"), p = b.P[0], r = b.R[0], k = b.k[0];
    T("tourpion-gagner : pion en septieme, roi blanc devant lui, roi noir coupe par la tour", R(p) === 6 && b.K[0] === p + 8 && Math.min(F(p), F(k)) < F(r) && F(r) < Math.max(F(p), F(k)), nom(p) + " " + nom(r) + " " + nom(k)); }
  { const b = pos("tourpion-tenir");
    T("tourpion-tenir : tour blanche sur la troisieme rangee, roi blanc sur la case de promotion, pion noir pas encore sur la troisieme", R(b.R[0]) === 2 && b.K[0] === F(b.p[0]) && R(b.p[0]) > 2); }
  { const b = pos("kp-tenir");
    const p = b.p[0], devant = [...Array(R(p)).keys()].map(r => r * 8 + F(p));
    T("kp-tenir : le roi blanc peut se mettre devant le pion noir, sur sa colonne", devant.some(c => D(b.K[0], c) === 1), devant.map(nom).join()); }

  console.log("\n--- Les preuves par Stockfish (profondeur 20) ---");
  const sf = await ouvrir("finales-a-jouer");
  for (const p of P.filter(x => x.preuve === "stockfish")) {
    await sf.neuf();
    const e = await sf.evaluer(p.fen, 20);
    const txt = e.mate !== null ? "mat en " + e.mate : (e.cp / 100).toFixed(2);
    if (p.but === "gagner") T(p.id + " : Stockfish, les Blancs gagnent (au moins 3,5 pions ou un mat)", (e.mate !== null && e.mate > 0) || e.cp >= 350, txt);
    else T(p.id + " : Stockfish, nulle (entre -0,8 et +0,8)", e.mate === null && Math.abs(e.cp) <= 80, txt);
  }
  sf.fermer();

  console.log("\n--- Les textes ---");
  const tous = [];
  const dix = (o, n) => { const l = CODES.filter(c => !o || typeof o[c] !== "string" || !o[c].trim()); T(n + " : dix langues", !l.length, l.join()); for (const c of CODES) if (o && o[c]) tous.push([c, n, o[c]]); };
  for (const p of P) dix(p.texte, p.id);
  for (const [k, o] of Object.entries(FJ.familles)) dix(o, "famille " + k);
  for (const [k, o] of Object.entries(FJ.ui)) dix(o, "ui " + k);
  T("toutes les familles ont un nom", ORDRE.every(f => FJ.familles[f]));
  T("jamais « · »", !tous.some(x => x[2].includes("·")), tous.filter(x => x[2].includes("·")).map(x => x[1]).join());
  T("pas d'espace avant « : » hors du francais", !tous.some(x => x[0] !== "fr" && / :/.test(x[2])), tous.filter(x => x[0] !== "fr" && / :/.test(x[2])).map(x => x[0] + " " + x[1]).join());
  T("en francais, une espace avant « : »", !tous.some(x => x[0] === "fr" && /[^ ]:/.test(x[2])), tous.filter(x => x[0] === "fr" && /[^ ]:/.test(x[2])).map(x => x[1]).join());
  T("des textes de finale courts (300 caracteres au plus)", P.every(p => CODES.every(c => p.texte[c].length <= 300)), P.map(p => Math.max(...CODES.map(c => p.texte[c].length))).join());
  T("des boutons courts (20 caracteres au plus)", ["recommencer", "toutes", "suivante"].every(k => CODES.every(c => FJ.ui[k][c].length <= 20)));

  console.log("\n" + ok + " OK, " + ko + " FAIL");
  process.exit(ko ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
