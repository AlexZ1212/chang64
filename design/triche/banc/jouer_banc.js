#!/usr/bin/env node
/* Banc de mesure « joueur aide par un moteur » (etude du 2026-12-02, design/triche/etude.md).

   Rien du site n'est modifie : ce script LIT src/engine_browser.js (l'ordinateur
   du site) et le Stockfish de src/sf, fait jouer des parties, puis les relit
   comme le ferait un controle apres la partie.

   Joueurs honnetes : l'ordinateur du site a 400, 700, 1000, 1300, 1600, 1900.
   Joueurs aides : un ordinateur du site (700 ou 1300) qui, a chaque coup, joue
   le coup de Stockfish (profondeur 12) avec une probabilite de 100 %, 50 % ou 20 %.
   Controle : Stockfish profondeur 10 sur chaque position (reglage different de
   celui du tricheur, comme dans la vraie vie), a partir du 9e demi-coup.

   Usage : node jouer_banc.js <part 0..3> <parts=4> <parties par cas=40> <sortie.jsonl>
   Une ligne par partie : { cas, k, res, plies, b: {...}, n: {...} } ou b et n donnent
   pour chaque camp : qui (etiquette), n (coups comptes), perte (centipions perdus,
   somme), accord (coups identiques au 1er choix), pertes (liste). */
const vm = require("vm"), fs = require("fs"), path = require("path"), os = require("os");
const SRC = path.join(__dirname, "..", "..", "..", "src");
const PART = +process.argv[2] || 0, PARTS = +process.argv[3] || 4, N = +process.argv[4] || 40;
const SORTIE = process.argv[5] || path.join(__dirname, "parties-" + PART + ".jsonl");
const PROF_TRICHE = 12, PROF_CONTROLE = 10, DEBUT = 8, MAX_PLIES = 200, DECIDE = 700, PLAFOND = 500;

const ctx = { console, Date, Math };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(SRC, "engine_browser.js"), "utf8") + ";this.Game=Game;this.coupOrdinateur=coupOrdinateur;", ctx);

/* Hasard reproductible. */
function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

const H = elo => ({ qui: "H" + elo, elo, aide: 0 });
const T = (elo, aide) => ({ qui: "T" + elo + "-" + Math.round(aide * 100), elo, aide });
const CAS = [];
for (const e of [400, 700, 1000, 1300, 1600, 1900]) CAS.push({ nom: "honnete-" + e, a: H(e), b: H(e) });
for (const e of [700, 1300]) for (const p of [1, .5, .2]) CAS.push({ nom: "aide-" + e + "-" + Math.round(p * 100), a: T(e, p), b: H(1300) });

const vraiWrite = process.stdout.write.bind(process.stdout);
let lignes = [], capture = false;
process.stdout.write = (c, ...r) => { if (capture) { String(c).split("\n").forEach(l => l && lignes.push(l)); return true; } return vraiWrite(c, ...r); };
const dire = s => vraiWrite(s + "\n");
const dodo = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  const dir = path.join(os.tmpdir(), "sf-banc-triche-" + PART);
  fs.mkdirSync(dir, { recursive: true });
  const bin = path.join(SRC, "sf", "package", "bin");
  fs.copyFileSync(path.join(bin, "stockfish-18-lite-single.wasm"), path.join(dir, "stockfish.wasm"));
  fs.copyFileSync(path.join(bin, "stockfish-18-lite-single.js"), path.join(dir, "stockfish-18-lite-single.js"));
  capture = true;
  const sf = await require(path.join(dir, "stockfish-18-lite-single.js"))()();
  const cmd = c => sf.ccall("command", null, ["string"], [c], { async: true });
  const attendre = async (m, ms) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const l = lignes.find(x => m.test(x)); if (l) return l; await dodo(2); } return null; };
  await cmd("uci"); await attendre(/uciok/, 30000);
  await cmd("setoption name Hash value 32");
  await cmd("setoption name MultiPV value 1");
  /* Meilleur coup et note (centipions, du point de vue du camp au trait, bornee a +-1000). */
  const chercher = async (fen, prof) => {
    lignes = [];
    await cmd("position fen " + fen);
    await cmd("go depth " + prof);
    const bm = await attendre(/^bestmove/, 120000);
    let note = null;
    for (const l of lignes) { const sc = /^info depth \d+ .*score (cp|mate) (-?\d+)/.exec(l); if (sc) note = sc[1] === "mate" ? (+sc[2] > 0 ? 1000 : -1000) : Math.max(-1000, Math.min(1000, +sc[2])); }
    return { coup: bm ? bm.split(" ")[1] : null, note };
  };
  const neuve = async () => { lignes = []; await cmd("ucinewgame"); await cmd("isready"); await attendre(/readyok/, 30000); };

  const out = fs.createWriteStream(SORTIE, { flags: "w" });
  const t0 = Date.now();
  let faites = 0;
  for (let ci = 0; ci < CAS.length; ci++) {
    const cas = CAS[ci];
    for (let k = 0; k < N; k++) {
      if ((ci * N + k) % PARTS !== PART) continue;
      /* Arret propre sur demande : un fichier STOP dans ce dossier. */
      if (fs.existsSync(path.join(__dirname, "STOP"))) { dire("STOP demande, arret."); out.end(); return; }
      const rnd = mulberry(1000 * ci + k + 7);
      const g = new ctx.Game();
      const blancA = k % 2 === 0;
      const camp = c => (c === 0) === blancA ? cas.a : cas.b;
      const fens = [], coups = [];
      await neuve();
      let res = null;
      for (let ply = 0; ply < MAX_PLIES; ply++) {
        const ms = g.moves();
        if (!ms.length) { res = g.inCheck() ? (g.turn === 0 ? "0-1" : "1-0") : "1/2"; break; }
        if (ply > 4 && g.isDraw()) { res = "1/2"; break; }
        fens.push(g.fen());
        const j = camp(g.turn);
        let m = null;
        if (ply < 4) m = ms[Math.floor(rnd() * ms.length)];             /* deux coups au hasard chacun : parties variees */
        else if (j.aide && rnd() < j.aide) {
          const r = await chercher(g.fen(), PROF_TRICHE);
          m = ms.find(x => g.uci(x) === r.coup) || null;
        }
        if (!m) m = ctx.coupOrdinateur(g, j.elo, j.elo >= 1600 ? 250 : 100, rnd) || ms[0];
        coups.push(g.uci(m));
        g.makeMove(m);
      }
      if (res === null) res = "*";
      const finale = g.moves().length ? null : (g.inCheck() ? -1000 : 0);   /* note de la position finale, camp au trait */
      /* Relecture : une recherche par position, a partir du 9e demi-coup. */
      await neuve();
      const A = [];
      for (let i = DEBUT; i < fens.length; i++) A[i] = await chercher(fens[i], PROF_CONTROLE);
      const bilan = { 0: { n: 0, perte: 0, accord: 0, pertes: [] }, 1: { n: 0, perte: 0, accord: 0, pertes: [] } };
      for (let i = DEBUT; i < fens.length; i++) {
        const avant = A[i].note, apres = i + 1 < fens.length ? (A[i + 1] ? A[i + 1].note : null) : finale;
        if (avant === null || apres === null) continue;
        if (Math.abs(avant) > DECIDE) continue;                         /* partie deja jouee : on ne compte plus */
        const c = i % 2, b = bilan[c];
        const perte = Math.max(0, Math.min(PLAFOND, avant + apres));    /* apres est vu par l'autre camp */
        b.n++; b.perte += perte; b.pertes.push(perte);
        if (coups[i] === A[i].coup) b.accord++;
      }
      const fiche = c => Object.assign({ qui: camp(c).qui }, bilan[c]);
      out.write(JSON.stringify({ cas: cas.nom, k, res, plies: coups.length, b: fiche(0), n: fiche(1) }) + "\n");
      faites++;
      if (faites % 5 === 0) dire("part " + PART + " : " + faites + " parties, " + Math.round((Date.now() - t0) / 1000) + " s (" + cas.nom + ")");
    }
  }
  out.end();
  dire("part " + PART + " : fini, " + faites + " parties en " + Math.round((Date.now() - t0) / 1000) + " s");
  setTimeout(() => process.exit(0), 300);
})();
