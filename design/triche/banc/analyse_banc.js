#!/usr/bin/env node
/* Lit parties-*.jsonl (jouer_banc.js) et ecrit chiffres.md et chiffres.json.

   Pour chaque famille de joueurs : perte moyenne par coup (centipions), part des
   coups identiques au premier choix du moteur, score contre l'adversaire.
   Puis, pour un controle sur N parties (1, 3, 5, 10, 20) : le seuil qui accuse a
   tort 1 % des joueurs honnetes les plus forts du banc (ordinateur 1900), et la
   part des joueurs aides que ce seuil voit. Tirages au sort avec remise (4 000). */
const fs = require("fs"), path = require("path");
const MIN_COUPS = 10, TIRAGES = 4000, NS = [1, 3, 5, 10, 20], FAUX = 0.01;
let a = 12345; const rnd = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

const fam = {};   /* qui -> liste de { n, perte, accord, pts } */
let parties = 0;
for (const f of fs.readdirSync(__dirname).filter(x => /^parties-\d+\.jsonl$/.test(x))) {
  for (const l of fs.readFileSync(path.join(__dirname, f), "utf8").split("\n")) {
    if (!l.trim()) continue;
    const p = JSON.parse(l); parties++;
    for (const c of ["b", "n"]) {
      const j = p[c];
      if (j.n < MIN_COUPS) continue;
      /* Les honnetes 1300 opposes a un joueur aide forment une famille a part : ils subissent. */
      const qui = /^aide/.test(p.cas) && j.qui === "H1300" ? "H1300 (face a un joueur aide)" : j.qui;
      const pts = p.res === "1/2" || p.res === "*" ? .5 : (p.res === "1-0") === (c === "b") ? 1 : 0;
      (fam[qui] = fam[qui] || []).push({ n: j.n, perte: j.perte, accord: j.accord, pts, cas: p.cas });
    }
  }
}
const moy = (l, f) => l.reduce((s, x) => s + f(x), 0) / l.length;
const groupe = l => { let n = 0, pe = 0, ac = 0; for (const x of l) { n += x.n; pe += x.perte; ac += x.accord; } return { perte: pe / n, accord: ac / n }; };
const tirer = (l, N) => { const t = []; for (let i = 0; i < N; i++) t.push(l[Math.floor(rnd() * l.length)]); return groupe(t); };
const quantile = (v, q) => { const s = v.slice().sort((x, y) => x - y); return s[Math.max(0, Math.min(s.length - 1, Math.floor(q * s.length)))]; };

const noms = Object.keys(fam).sort((x, y) => (x[0] === y[0] ? parseInt(x.slice(1)) - parseInt(y.slice(1)) || x.localeCompare(y) : x[0] < y[0] ? -1 : 1));
const table1 = noms.map(q => {
  const l = fam[q], g = groupe(l);
  const parPartie = l.map(x => x.perte / x.n);
  return { qui: q, parties: l.length, perte: g.perte, accord: g.accord, score: moy(l, x => x.pts), perteMin: Math.min(...parPartie), perteMax: Math.max(...parPartie) };
});

const honnetes = noms.filter(q => /^H\d+$/.test(q)), aides = noms.filter(q => q[0] === "T");
const ref = fam.H1900;
const table2 = [];
for (const N of NS) {
  const echRef = []; for (let i = 0; i < TIRAGES; i++) echRef.push(tirer(ref, N));
  const sPerte = quantile(echRef.map(x => x.perte), FAUX);            /* accuse si perte < seuil */
  const sAccord = quantile(echRef.map(x => x.accord), 1 - FAUX);      /* accuse si accord > seuil */
  const ligne = { N, seuilPerte: sPerte, seuilAccord: sAccord, vus: {} };
  for (const q of honnetes.concat(aides)) {
    let vp = 0, va = 0, v2 = 0;
    for (let i = 0; i < TIRAGES; i++) { const t = tirer(fam[q], N); const p = t.perte < sPerte, c = t.accord > sAccord; if (p) vp++; if (c) va++; if (p && c) v2++; }
    ligne.vus[q] = { perte: vp / TIRAGES, accord: va / TIRAGES, lesDeux: v2 / TIRAGES };
  }
  table2.push(ligne);
}

const pc = x => (100 * x).toFixed(x > 0 && x < .1 ? 1 : 0).replace(".", ",") + " %";
const f1 = x => x.toFixed(1).replace(".", ",");
const nomClair = q => q[0] === "H" ? q.replace(/^H(\d+)/, "Honnête, ordinateur $1") : q.replace(/^T(\d+)-(\d+)$/, "Aidé à $2 % (joueur de base $1)");
let md = "# Chiffres du banc (" + parties + " parties)\n\n";
md += "Écrit par `analyse_banc.js`. Honnête = l'ordinateur du site ; aidé = il joue le coup de Stockfish une fois sur N.\n\n";
md += "## 1. À quoi ressemble chaque joueur\n\n| Joueur | Parties | Perte par coup | Coups du moteur | Score | Perte, de la meilleure à la pire partie |\n|---|---|---|---|---|---|\n";
for (const r of table1) md += "| " + nomClair(r.qui) + " | " + r.parties + " | " + f1(r.perte) + " | " + pc(r.accord) + " | " + pc(r.score) + " | " + f1(r.perteMin) + " à " + f1(r.perteMax) + " |\n";
md += "\nPerte par coup : centièmes de pion perdus en moyenne à chaque coup (0 = parfait). Coups du moteur : part des coups identiques au premier choix de Stockfish.\n\n";
md += "## 2. Qui est vu, selon le nombre de parties contrôlées\n\nSeuil réglé pour accuser à tort 1 % des honnêtes les plus forts (ordinateur 1900). « Les deux » = perte sous le seuil ET coups du moteur au-dessus.\n\n";
for (const sig of [["lesDeux", "Les deux signes ensemble"], ["perte", "Perte par coup seule"], ["accord", "Coups du moteur seuls"]]) {
  md += "### " + sig[1] + "\n\n| Joueur | " + NS.map(n => n + (n > 1 ? " parties" : " partie")).join(" | ") + " |\n|---|" + NS.map(() => "---").join("|") + "|\n";
  for (const q of honnetes.concat(aides)) md += "| " + nomClair(q) + " | " + table2.map(l => pc(l.vus[q][sig[0]])).join(" | ") + " |\n";
  md += "\n";
}
md += "Seuils : " + table2.map(l => l.N + " p. : perte < " + f1(l.seuilPerte) + ", coups du moteur > " + pc(l.seuilAccord)).join(" ; ") + ".\n";
fs.writeFileSync(path.join(__dirname, "chiffres.md"), md);
fs.writeFileSync(path.join(__dirname, "chiffres.json"), JSON.stringify({ parties, table1, table2 }, null, 1));
console.log(md);
