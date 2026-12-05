/* Chercheur de zugzwang avec des pieces (2026-12-05). Positions tirees au hasard :
   des pions bloques face a face, les rois, des fous et des cavaliers (jamais une
   finale de tours ni de pions seuls : chapitres 32 a 35). On garde celles ou le
   meilleur coup blanc est calme, et ou les Noirs, s'ils pouvaient passer, seraient
   bien mieux : c'est le coup qui les met en zugzwang.
   Usage : node zug.js <graine> <minutes> <sortie.json> */
require("os").setPriority(15);
const fs = require("fs"), path = require("path"), O = require("./outils.js");
const { ouvrir } = require(path.join(O.SRC, "tests", "outils", "stockfish_node.js"));
let s = +process.argv[2] || 1; const fin = Date.now() + (+process.argv[3] || 10) * 60000, SORTIE = process.argv[4];
const al = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
const ent = n => Math.floor(al() * n), COL = "abcdefgh";
function tirer() {
  const b = {}, libre = c => !b[c];
  const cols = [...COL].sort(() => al() - .5).slice(0, 3 + ent(3));
  for (const c of cols) { const r = 3 + ent(3); b[c + r] = "P"; b[c + (r + 1)] = "p"; }
  const poser = p => { for (let k = 0; k < 50; k++) { const c = COL[ent(8)] + (1 + ent(8)); if (libre(c) && !(/p/i.test(p) && /[18]/.test(c[1]))) { b[c] = p; return; } } };
  const choix = ["N", "B", "NB", "BB", "NN", "QN", "QB", "RB", "RN"], w = choix[ent(choix.length)];
  const nb = choix[ent(choix.length)];
  poser("K"); poser("k");
  for (const p of w) poser(p); for (const p of nb) poser(p.toLowerCase());
  let f = "";
  for (let r = 8; r >= 1; r--) { let v = 0; for (const c of COL) { const p = b[c + r]; if (p) { if (v) f += v; v = 0; f += p; } else v++; } if (v) f += v; if (r > 1) f += "/"; }
  return f + " w - - 0 1";
}
const T = [];
(async () => {
  const sf = await ouvrir("zug" + process.pid + Date.now());
  let vus = 0; const C = {}; const k = n => C[n] = (C[n] || 0) + 1; setInterval(() => process.stderr.write(JSON.stringify(C) + String.fromCharCode(10)), 20000).unref();
  while (Date.now() < fin) {
    const F = tirer(); let g; k("tire"); if (C.tire % 200 === 0) await new Promise(r => setImmediate(r));
    try { g = new O.Game(F); if (!g.moves().length || g.inCheck(g.turn) || g.inCheck(1 - g.turn)) continue; const n = new O.Game(O.passe(F)); if (n.inCheck(n.turn) || !n.moves().length) continue; } catch (x) { continue; }
    const b = O.lire(F); if (Math.abs(O.materiel(b, true) - O.materiel(b, false)) > 3) continue;
    if (O.prises(F) && Object.values(O.prises(F)).some(x => x.g >= 1)) continue;
    if (Object.values(O.prises(O.passe(F))).some(x => x.g >= 1)) continue;
    vus++;
    const e = await sf.evaluer(F, 8); k("vus"); if (!e.best || e.mate || e.cp < 150 || e.cp > 900) continue; k("eval");
    const u = e.best; if (O.prise(F, u) || O.echec(F, [u])) continue;
    const G = O.joue(F, [u]).fen(), Z = O.passe(G); if (new O.Game(Z).inCheck(new O.Game(Z).turn)) continue;
    const eZ = await sf.evaluer(Z, 8); k("calme"); if (eZ.mate || e.cp - eZ.cp < 180) continue; k("zug8");
    const e2 = await sf.evaluer(F, 12); if (e2.best !== u || e2.cp < 150) continue;
    const eZ2 = await sf.evaluer(Z, 12); if (eZ2.mate || e2.cp - eZ2.cp < 180) continue;
    const l = await sf.coups(O.Game, F, 10), bons = l.filter(x => x.cp >= l[0].cp - 30), refus = l.find(x => x.cp < l[0].cp - 30);
    if (bons.length > 4 || bons.some(x => O.prise(F, x.uci) || O.echec(F, [x.uci])) || refus && refus.cp > l[0].cp - 80) continue;
    T.push({ t: "Z", fen: F, sol: u, cp: e2.cp, siPasse: eZ2.cp, bons: bons.map(x => x.uci).join(" "), refus: refus ? refus.uci + ":" + refus.cp : "-", vus });
    fs.writeFileSync(SORTIE, JSON.stringify(T));
  }
  process.exit(0);
})();
