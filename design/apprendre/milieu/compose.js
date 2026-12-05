/* Compositeur des chapitres 29 a 31 (2026-12-05, QCM 2 d'Alexandre : positions simples,
   faites a la main). Pour chaque lecon, la structure de pions et les rois sont poses a la
   main (MODELES) ; le programme ajoute quelques pieces au hasard, puis garde la position
   si le meilleur coup montre l'idee de la lecon, n'est ni une prise ni un echec, et se
   detache nettement (memes regles que chercheur.js).
   Usage : node compose.js <lecon, ex. 30.1> <graine> <minutes> */
require("os").setPriority(15);
const fs = require("fs"), path = require("path"), O = require("./outils.js");
const { lire, voit, joue, passe, roi, pions, isole, double, horsPionsNoirs, arriere, mobilite, couleur, prises, attaquants, materiel, Game } = O;
const { ouvrir } = require(path.join(O.SRC, "tests", "outils", "stockfish_node.js"));
const [LECON, GRAINE, MIN] = process.argv.slice(2);
let s = +GRAINE || 1; const fin = Date.now() + (+MIN || 10) * 60000;
const al = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
const ent = n => Math.floor(al() * n), COL = "abcdefgh";
const P = l => l.split(" ");
/* Gains de mobilite d'une piece blanche (sans les cases tenues par un pion noir). */
const plusAttaquants = (b, a, c, vers) => { const av = attaquants(b, true, c).length, ap = attaquants(a, true, c); return ap.length > av && ap.includes(vers); };
const MODELES = {
  /* 29.1 Case forte : le cavalier va sur une case qu'aucun pion noir ne chasse, defendue par un pion. */
  "29.1": { fixe: "Kg1 Pa2 Pb2 Pc3 Pd4 Pf2 Pg2 Ph2 kg8 pa7 pb7 pc6 pd5 pe6 pg7 ph7", b: ["N", "NB", "NR", "NQ", "NBR"], n: ["B", "N", "BR", "NR", "BQ", "NBR"], oblige: "N",
    pred: (F, u, b, a) => b[u.slice(0, 2)] === "N" && /[56]/.test(u[3]) && horsPionsNoirs(a, u.slice(2, 4)) && attaquants(a, true, u.slice(2, 4)).some(c => a[c] === "P") },
  /* 29.2 Mauvais fou : un pion quitte la couleur du fou et lui ouvre des lignes. */
  "29.2": { fixe: "Kg1 Pa2 Pb2 Pc4 Pd5 Pe4 Pf2 Pg2 Ph2 Be2 kg8 pa7 pb7 pc7 pd6 pe5 pf7 pg6 ph7", b: ["N", "R", "NR", "Q", "NQ"], n: ["N", "B", "NB", "R", "NR", "BQ"],
    pred: (F, u, b, a) => b[u.slice(0, 2)] === "P" && Object.keys(b).filter(c => b[c] === "B").some(f => couleur(f) === couleur(u.slice(0, 2)) && mobilite(a, f) >= mobilite(b, f) + 2) },
  /* 29.3 Le fou sort de sa chaine : fou sur la couleur de ses pions, qui va devant eux. */
  "29.3": { fixe: "Kg1 Pa2 Pb2 Pc3 Pd4 Pe5 Pf2 Pg2 Ph2 kg8 pa7 pb7 pc7 pd5 pe6 pf7 pg7 ph7", b: ["B", "BN", "BR", "BQ"], n: ["N", "B", "NB", "R", "NR"], oblige: "B", poseFou: ["c1", "d2", "e3", "e1"],
    pred: (F, u, b, a) => b[u.slice(0, 2)] === "B" && pions(b, true).filter(c => couleur(c) === couleur(u.slice(0, 2))).length >= 3 && mobilite(a, u.slice(2, 4)) >= mobilite(b, u.slice(0, 2)) + 3 },
  /* 29.4 Enfermer : une piece noire qui avait des cases n'en a plus. */
  "29.4": { fixe: "Kg1 Pa2 Pb2 Pc2 Pf2 Pg2 Ph2 kg8 pa7 pb7 pc7 pf7 pg7 ph7", b: ["N", "B", "NB", "R", "NR", "BR"], n: ["B", "N", "BN", "BR", "NR"], bord: true, cpmax: 900,
    pred: (F, u, b, a) => Object.keys(b).filter(c => /[nb]/.test(b[c]) && a[c] === b[c]).some(c => mobilite(b, c) >= 1 && mobilite(a, c) === 0 && +c[1] <= 4) },
  /* 29.5 Le roi actif : sans les dames, le roi va vers le centre. */
  "29.5": { fixe: "Kg1 Pa2 Pb3 Pf2 Pg2 Ph2 kg8 pa7 pb6 pf7 pg7 ph7", b: ["R", "N", "B", "RN", "RB"], n: ["R", "N", "B", "RN", "RB"], memes: true,
    pred: (F, u, b, a) => b[u.slice(0, 2)] === "K" && Math.abs(u.charCodeAt(2) - 100.5) + Math.abs(+u[3] - 4.5) < Math.abs(u.charCodeAt(0) - 100.5) + Math.abs(+u[1] - 4.5) },
  /* 30.1 Le pion isole d5 : une piece de plus l'attaque. */
  "30.1": { fixe: "Kg1 Pa2 Pb2 Pe3 Pf2 Pg2 Ph2 kg8 pa7 pb7 pd5 pf7 pg7 ph7", b: ["NB", "NR", "BR", "RQ", "NBR", "NRQ"], n: ["NB", "NR", "BR", "RQ", "NBR"],
    pred: (F, u, b, a) => plusAttaquants(b, a, "d5", u.slice(2, 4)) },
  /* 30.2 Bloquer : une piece en d4, devant le pion isole d5. */
  "30.2": { fixe: "Kg1 Pa2 Pb2 Pe3 Pf2 Pg2 Ph2 kg8 pa7 pb7 pd5 pf7 pg7 ph7", b: ["N", "NB", "NR", "BR", "NBR"], n: ["N", "B", "NB", "NR", "BR"],
    pred: (F, u, b, a) => u.slice(2, 4) === "d4" && /[NB]/.test(b[u.slice(0, 2)]) },
  /* 30.3 Pions doubles c6 et c7 : viser celui de devant. */
  "30.3": { fixe: "Kg1 Pa2 Pb2 Pd4 Pe3 Pf2 Pg2 Ph2 kg8 pa7 pc7 pc6 pe6 pf7 pg7 ph7", b: ["NB", "NR", "BR", "RQ", "NBR", "BRQ"], n: ["NB", "NR", "BR", "RQ", "NBR"],
    pred: (F, u, b, a) => plusAttaquants(b, a, "c6", u.slice(2, 4)) },
  /* 30.4 Le pion d6 reste en arriere : la case d5, puis l'attaque. */
  "30.4": { fixe: "Kg1 Pa2 Pb2 Pc2 Pe4 Pf2 Pg2 Ph2 kg8 pa7 pb7 pd6 pe5 pf7 pg7 ph7", b: ["N", "NB", "NR", "BR", "NBR", "NRQ"], n: ["N", "B", "NB", "NR", "BR", "NBR"],
    pred: (F, u, b, a) => u.slice(2, 4) === "d5" && /[NB]/.test(b[u.slice(0, 2)]) || plusAttaquants(b, a, "d6", u.slice(2, 4)) },
  /* 30.5 Creer une faiblesse : l'attaque des pions de l'aile dame (b4-b5 contre c6). */
  "30.5": { fixe: "Kg1 Pa2 Pb4 Pd4 Pe3 Pf2 Pg2 Ph2 kg8 pa7 pb7 pc6 pd5 pf7 pg7 ph7", b: ["N", "NB", "NR", "BR", "NBR", "RQ"], n: ["N", "B", "NB", "NR", "BR", "NBR"],
    pred: (F, u, b, a) => b[u.slice(0, 2)] === "P" && /[abc]/.test(u[0]) && voit(a, u.slice(2, 4)).some(c => a[c] === "p") },
  /* 31.1 et 31.3 Ce que l'adversaire veut jouer : le coup blanc l'empeche (pieces). */
  "31.1": { fixe: "Kg1 Pa2 Pb2 Pc3 Pf2 Pg2 Ph2 kg8 pa7 pb7 pc6 pf7 pg7 ph7", b: ["NB", "NR", "BR", "RQ", "NBR", "NRQ"], n: ["NB", "NR", "BR", "RQ", "NBR"], proph: "piece" },
  "31.2": { fixe: "Kg1 Pa2 Pb2 Pc3 Pd4 Pf2 Pg2 Ph3 kg8 pa7 pb7 pc6 pd5 pf7 pg7 ph7", b: ["NB", "NR", "BR", "RQ", "NBR"], n: ["NB", "NR", "BR", "RQ", "NBR"], proph: "pion" },
  "31.3": { fixe: "Kg1 Pa2 Pb2 Pe3 Pf2 Pg2 Ph2 kg8 pa7 pb7 pe6 pf7 pg7 ph7 rd8", b: ["R", "RN", "RB", "N", "B", "NB"], n: ["N", "B", ""], proph: "entree" },
  /* 31.4 et 31.5 Zugzwang : si les Noirs pouvaient passer, ils seraient bien mieux. */
  "31.4": { libre: true, pur: true, b: ["R", "B", "N", "RB", "RN", "BN", "Q", "RP", "BP", "NP"], n: ["N", "B", "R", "", "P", "NP", "BP"], zug: true },
  "31.5": { libre: true, pur: true, b: ["R", "B", "N", "RB", "RN", "BN", "Q", "RP", "BP", "NP"], n: ["N", "B", "R", "", "P", "NP", "BP"], zug: true, attente: true }
};
const M = MODELES[LECON]; if (!M) throw new Error("lecon inconnue " + LECON);
function tirer() {
  if (M.libre) return tirerLibre();
  const b = {}; for (const x of P(M.fixe)) b[x.slice(1)] = x[0];
  const libre = c => !b[c];
  const poser = (p, cases) => { for (let k = 0; k < 80; k++) { const c = cases ? cases[ent(cases.length)] : COL[ent(8)] + (1 + ent(8)); if (libre(c)) { b[c] = p; return true; } } return false; };
  if (M.rois) { poser("K", ["c2", "d2", "e2", "c3", "d3", "e3", "f3", "f2", "b2"]); poser("k", ["c6", "d6", "e7", "c7", "d7", "f7", "f6", "e8"]); }
  const wb = M.b[ent(M.b.length)], nb = M.memes ? wb : M.n[ent(M.n.length)];
  for (const p of wb) { if (p === "B" && M.poseFou) poser("B", M.poseFou); else poser(p, M.bord && p === "x" ? null : null); }
  for (const p of nb) { if (M.bord && /[NB]/.test(p)) poser(p.toLowerCase(), ["a3", "a4", "b4", "h3", "h4", "g4", "h2", "a2", "b3", "g3", "c4", "f4"].filter(c => !b[c])); else poser(p.toLowerCase()); }
  let f = "";
  for (let r = 8; r >= 1; r--) { let v = 0; for (const c of COL) { const p = b[c + r]; if (p) { if (v) f += v; v = 0; f += p; } else v++; } if (v) f += v; if (r > 1) f += "/"; }
  return f + " w - - 0 1";
}
/* Zugzwang : le roi noir au bord, peu de pieces, quelques pions. */
function tirerLibre() {
  const b = {}, libre = c => !b[c], cheb = (a, c) => Math.max(Math.abs(a.charCodeAt(0) - c.charCodeAt(0)), Math.abs(+a[1] - +c[1]));
  const bords = []; for (const c of COL) for (const r of "78") bords.push(c + r); for (const r of "3456") bords.push("a" + r, "h" + r);
  const kn = bords[ent(bords.length)]; b[kn] = "k";
  let kb; do kb = COL[ent(8)] + (1 + ent(8)); while (!libre(kb) || cheb(kb, kn) < 2 || cheb(kb, kn) > 4); b[kb] = "K";
  const poser = (p, r0, r1) => { for (let k = 0; k < 80; k++) { const c = COL[ent(8)] + (r0 + ent(r1 - r0 + 1)); if (libre(c)) { b[c] = p; return; } } };
  for (const p of M.b[ent(M.b.length)]) p === "P" ? poser("P", 2, 6) : poser(p, 1, 8);
  for (const p of M.n[ent(M.n.length)]) p === "P" ? poser("p", 3, 7) : poser(p.toLowerCase(), 1, 8);
  for (let i = ent(3); i > 0; i--) { poser("P", 2, 6); poser("p", 3, 7); }
  let f = "";
  for (let r = 8; r >= 1; r--) { let v = 0; for (const c of COL) { const p = b[c + r]; if (p) { if (v) f += v; v = 0; f += p; } else v++; } if (v) f += v; if (r > 1) f += "/"; }
  return f + " w - - 0 1";
}
const SORTIE = path.join(__dirname, "trouve", "compo-" + LECON + "-" + GRAINE + ".json"), T = [];
(async () => {
  const sf = await ouvrir("compo" + process.pid + "_" + GRAINE);
  const C = {}; const k = n => C[n] = (C[n] || 0) + 1;
  setInterval(() => process.stderr.write(LECON + " " + JSON.stringify(C) + "\n"), 60000).unref();
  while (Date.now() < fin) {
    const F = tirer(); k("tire"); if (C.tire % 100 === 0) await new Promise(r => setImmediate(r));
    let g; try { g = new Game(F); if (!g.moves().length || g.inCheck(g.turn) || g.inCheck(1 - g.turn)) continue; } catch (x) { continue; }
    const b = lire(F); if (Object.entries(b).some(([c, p]) => /p/i.test(p) && /[18]/.test(c[1]))) continue;
    const d = materiel(b, true) - materiel(b, false); if (d < 0 || d > (M.libre ? 5 : 2)) continue;
    if (Object.values(prises(F)).some(x => x.g >= 1) || Object.values(prises(passe(F))).some(x => x.g >= 1)) continue;
    k("ok");
    const e = await sf.evaluer(F, 8); if (!e.best || e.mate || e.cp < 30 || e.cp > (M.cpmax || (M.libre ? 900 : 450))) continue;
    if (M.libre) { const g2 = joue(F, [e.best]); if (g2.moves().length > 7) continue; }
    const u = e.best; if (O.prise(F, u) || u.length > 4 || O.echec(F, [u])) continue;
    const a = lire(joue(F, [u]).fen()); let note = "";
    if (M.pred && !M.pred(F, u, b, a)) continue;
    if (M.proph) {
      const N = passe(F), gN = new Game(N); if (gN.inCheck(gN.turn)) continue;
      const eN = await sf.evaluer(N, 8); if (!eN.best || eN.mate) continue;
      const G = joue(F, [u]).fen(), eG = await sf.evaluer(G, 8), apres = -eG.cp, si = -eN.cp, w = eN.best, pw = lire(N)[w.slice(0, 2)];
      if (apres - si < 100 || lire(N)[w.slice(2, 4)] || O.echec(N, [w])) continue;
      if (M.proph === "pion" && pw !== "p") continue;
      if (M.proph === "piece" && pw === "p") continue;
      if (M.proph === "entree" && !(pw === "r" && /[12]/.test(w[3]))) continue;
      const illegal = !O.ucis(G).includes(w), garde = attaquants(a, true, w.slice(2, 4)).includes(u.slice(2, 4));
      if (!illegal && !garde) continue;
      note = "menace " + w + " " + si + "/" + apres;
    }
    if (M.zug) {
      const G = joue(F, [u]).fen(), Z = passe(G); if (new Game(Z).inCheck(new Game(Z).turn)) continue;
      if (M.attente && (b[u.slice(0, 2)] !== "K" && b[u.slice(0, 2)] !== "P")) continue;
      const eG = await sf.evaluer(G, 10), eZ = await sf.evaluer(Z, 10); if (eG.mate || eZ.mate) continue;
      if (-eG.cp - eZ.cp < 150) continue;
      if (M.pur && (eZ.cp > 120 || -eG.cp > 900)) continue;
      note = "zug " + (-eG.cp) + "/" + eZ.cp;
    }
    k("theme");
    const e2 = await sf.evaluer(F, 12); if (e2.best !== u || e2.cp < 40) continue;
    const l = await sf.coups(Game, F, 10); if (l[0].uci !== u) continue;
    const bons = l.filter(x => x.cp >= l[0].cp - 30), refus = l.find(x => x.cp < l[0].cp - 30), gap = refus ? l[0].cp - refus.cp : 999;
    if (bons.length > 3 || bons.some(x => O.prise(F, x.uci) || O.echec(F, [x.uci])) || gap < 60) continue;
    k("garde");
    T.push({ t: LECON, fen: F, sol: u, cp: l[0].cp, gap, deux: l[1] ? l[1].uci + ":" + l[1].cp : "-", bons: bons.length, note, pieces: Object.values(b).filter(p => /[nbrq]/i.test(p)).length });
    fs.writeFileSync(SORTIE, JSON.stringify(T, null, 1));
  }
  process.stderr.write(LECON + " fin " + JSON.stringify(C) + "\n");
  process.exit(0);
})();
