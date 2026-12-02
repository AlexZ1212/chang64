/* Verification automatique de chang64.
   Lancement : node tests/check_medailles_anneau.js

   Ce que ce test garde (2026-12-01, remarques d'Alexandre) :
   - aucun symbole de medaille ne passe sur l'anneau interieur (rayon 43, trait
     de 1 : il commence a 42,5), mesure tel que le masque de bxMedaille le voit ;
   - l'elephant du logo garde EXACTEMENT le trace de src/ds/signe.svg (oeil
     compris), seulement mis a l'echelle, et assez grand pour que sa tete se
     detache de son corps : au moins 2 px d'ecart sur une medaille de 80 px ;
   - pas de reflet clair (bx-relief) sous l'elephant : il tracait un liseré entre
     la tete et le corps ; les autres medailles gagnees le gardent ;
   - la source des dessins (design/badges/symboles.json) dit la meme chose. */
const fs = require("fs"), path = require("path");
const R = path.join(__dirname, "..");
let sharp = null;
try { sharp = require(path.join(R, "node_modules", "sharp")); } catch (e) {}
let ok = 0, ko = 0;
const T = (n, c, d) => { if (c) { ok++; console.log("  OK   " + n); } else { ko++; console.log("  FAIL " + n + (d !== undefined ? "  -> " + JSON.stringify(d) : "")); } };
const M = JSON.parse(fs.readFileSync(path.join(R, "badges-medailles.json"), "utf8"));
const S = JSON.parse(fs.readFileSync(path.join(R, "..", "design", "badges", "symboles.json"), "utf8"));
const LOGO = fs.readFileSync(path.join(R, "ds", "signe.svg"), "utf8").match(/ d="([^"]+)"/)[1];
const B = fs.readFileSync(path.join(R, "badges.js"), "utf8");
const bxMedaille = new Function("bxMedailles", B.slice(B.indexOf("const BX_METAUX="), B.indexOf("/* ---------- Compteurs")) + ";return bxMedaille;")(M);
const ids = Object.keys(M).filter(k => Array.isArray(M[k]));

/* Echelle de l'elephant (unites du logo -> unites de la medaille, -60..60). */
function echelle(s) {
  const i = s.indexOf(LOGO); if (i < 0) return null;
  const pile = [], re = /<g\b[^>]*>|<\/g>/g; let t;
  const avant = s.slice(0, i);
  while ((t = re.exec(avant))) { if (t[0] === "</g>") pile.pop(); else pile.push((t[0].match(/transform="([^"]*)"/) || [])[1] || ""); }
  let k = 1.45;
  for (const tr of pile) for (const m of tr.matchAll(/scale\(([\d.]+)\)/g)) k *= +m[1];
  return k;
}

console.log("--- L'elephant du logo ---");
const ELEPHANTS = ["rating_1000", "rating_1200", "fete_0812", "saison_songkran"];
const avecElephant = ids.filter(k => M[k][1].includes(LOGO.slice(0, 40)));
/* err_50 (Memoire d'elephant, Erreurs a revoir, 02/12) porte aussi l'elephant du logo ; son relief est retire par son drapeau "sans-relief". */
T("les medailles a elephant sont les cinq attendues", JSON.stringify(avecElephant.sort()) === JSON.stringify(ELEPHANTS.concat("err_50").sort()), avecElephant);
T("err_50 : pas de reflet clair sous l'elephant", !bxMedaille("err_50", true).includes("bx-relief"));
for (const id of ELEPHANTS) {
  const s = M[id][1];
  T(id + " : trace du logo a l'identique, marque data-elephant", s.includes(`<path fill-rule="evenodd" d="${LOGO}"/>`) && s.includes('data-elephant="1"'));
  /* Ecart tete-corps du logo : 4 unites (design/badges/corrections-0112/ecart_tete.js). */
  const px = 4 * echelle(s) * 80 / 120;
  T(id + " : tete et corps separes d'au moins 2 px a 80 px (" + px.toFixed(2) + " px)", px >= 2, px);
  const html = bxMedaille(id, true);
  T(id + " : pas de reflet clair sous l'elephant, reflet mobile garde", !html.includes("bx-relief") && html.includes("bx-reflet"));
}
T("une medaille gagnee sans elephant garde son reflet clair", bxMedaille("solved_1", true).includes("bx-relief") && bxMedaille("boss_1", true).includes("bx-relief"));
T("seules les medailles a elephant portent data-elephant", ids.filter(k => M[k][1].includes("data-elephant")).sort().join() === ELEPHANTS.slice().sort().join());

console.log("--- La source des dessins ---");
const ecarts = ids.filter(k => S[k] && S[k].s !== M[k][1]);
T("symboles.json et badges-medailles.json disent la meme chose", ecarts.length === 0, ecarts.slice(0, 6));

(async () => {
  console.log("--- Rien sur l'anneau interieur (rayon 42,5 au plus) ---");
  if (!sharp) { T("sharp disponible (src/node_modules)", false); }
  else {
    const P = 8, N = 120 * P, trop = [];
    for (const id of ids) {
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${N}" height="${N}" viewBox="-60 -60 120 120"><rect x="-60" y="-60" width="120" height="120" fill="#000"/><g transform="scale(1.45)" style="color:#fff">${M[id][1].replace(/var\(--oeil\)/g, "#000")}</g></svg>`;
      const { data } = await sharp(Buffer.from(svg)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
      let r = 0;
      for (let i = 0; i < N * N; i++) if (data[i * 4] > 100) { const d = Math.hypot((i % N + .5) / P - 60, ((i / N | 0) + .5) / P - 60); if (d > r) r = d; }
      if (r > 42.5) trop.push(id + " " + r.toFixed(1));
    }
    T("les " + ids.length + " medailles restent sous l'anneau", trop.length === 0, trop);
  }
  console.log("\n" + ok + " OK, " + ko + " FAIL");
  process.exit(ko ? 1 : 0);
})();
