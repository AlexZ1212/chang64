/* Verification automatique de chang64.
   Lancement : node tests/check_suite_autre_mat.js (site construit).

   Tout mat au dernier coup d'une suite (2026-12-09). Retour d'Alexandre :
   Detourner 4.2, Da4 fait mat mais etait refuse ; seul Da1, le coup ecrit,
   passait. La page accepte tout mat quand ex.suiteMat est vrai
   (debutEssaiSocle, ui3.js), mais chemin_build.js ne transmettait pas ce
   champ. Quand la phrase de fin nomme la case du mat prevu, ou une
   promotion, un autre mat recoit « Echec et mat. Bravo. ». */
const { ouvrir } = require("./outils/page_langue.js");
const CH = require("../chemin/plan.json").chapitres, DATA = id => require("../chemin/" + id + ".json");
let ok = 0, ko = 0;
const T = (n, c, d) => { if (c) { ok++; console.log("  OK   " + n); } else { ko++; console.log("  FAIL " + n + (d !== undefined ? "  -> " + d : "")); } };
const pause = ms => new Promise(r => setTimeout(r, ms));
const net = s => String(s).normalize("NFC").replace(/\s+/g, " ").trim();

const fini = n => {
  const c = {};
  for (let i = 1; i < n; i++) { const k = DATA(CH[i]).etapes.length; c[CH[i]] = { e: k, x: 0, f: Array.from({ length: k + 1 }, (_, j) => j) }; }
  return { "chang64:debut": { e: 6, x: 0, f: [0, 1, 2, 3, 4, 5] }, "chang64:chemin": { v: 2, c, o: [], p: { x: 1 } } };
};
/* [chapitre, etape, exercice, dernier coup joue, phrase attendue : "lecon" ou "generique"] */
const CAS = [
  ["detourner", 3, 1, "d4a4", "lecon"],
  ["detourner", 3, 1, "d4a1", "lecon"],
  ["bout", 4, 0, "f7g7", "generique"],
  ["detourner", 4, 1, "b7c8r", "generique"]
];

(async () => {
  for (const [id, e, x, fin, phrase] of CAS) {
    const n = CH.indexOf(id), o = fini(n);
    const w = await ouvrir("fr", { fetch: true, avant(w) { for (const k in o) w.localStorage.setItem(k, JSON.stringify(o[k])); } });
    const ev = s => w.eval(s), nom = id + " " + (e + 1) + "." + (x + 1) + " " + fin;
    ev("cheminOuvrirChapitre(" + n + ",'apprendre')");
    for (let i = 0; i < 60 && ev("leconCh") !== id; i++) await pause(50);
    await pause(900);
    ev("lecon.e=" + e + ";lecon.x=" + x + ";debutCharger()"); await pause(50);
    const ex = DATA(id).etapes[e].exos[x];
    T(nom + " : la page recoit suiteMat", ev("leconEtapes()[" + e + "].exos[" + x + "].suiteMat") === true);
    const jouer = async u => { w.__u = u; ev("(function(){const ex=leconEtapes()[lecon.e].exos[lecon.x];const m=legalCache.find(x=>game.uci(x)===window.__u);if(m)debutEssai(m,ex);})()"); await pause(30); };
    await jouer(ex.sol[0]);
    for (let i = 1; i < ex.suite.length - 1; i += 2) { await pause(850); await jouer(ex.suite[i]); }
    await pause(850);
    await jouer(fin); await pause(200);
    const st = net(ev("document.getElementById('debutStatus').textContent"));
    T(nom + " : accepte, exercice reussi", ev("lecon.ok") === true && ev("game.isCheckmate()") === true, st);
    T(nom + " : phrase de fin " + phrase, phrase === "lecon" ? st === net(ex.apres.fr) : st === "Échec et mat. Bravo.", st);
    w.close();
  }
  console.log("\n" + ok + " OK, " + ko + " FAIL");
  process.exit(ko ? 1 : 0);
})().catch(e => { console.log("  FAIL exception : " + (e && e.stack || e)); process.exit(1); });
