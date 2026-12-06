/* Refonte UI, apres le lot 3 : la planche des dessins a recentrer (2026-12-06).

     cd src && node -r <pont des modules> ../design/refonte-ui/lots/3-medailles/planche_centrage.js

   Planche 19 : la carte « Exercices », la tuile « Enfilade » et la medaille
   « Batisseur » avant et apres, puis les autres pictos dont le dessin n'est
   pas au milieu de sa boite, avec ce que donnerait leur recentrage.
   Avant : les fichiers du commit du lot 3 (a196d4540). Apres : ceux du moment. */
const fs = require("fs"), path = require("path"), cp = require("child_process");
const { planche, coupe, RACINE } = require("../../passe2/outils/planche.js");
const { medaille } = require("../../passe2/outils/medaille.js");
const D = require(path.join(RACINE, "design", "badges", "diagonale.js"));
const FP = path.join(RACINE, "src", "pictos_build.js"), CAP = path.join(RACINE, "design", "refonte-ui", "captures");
const git = f => cp.execSync("git show a196d4540:" + f, { cwd: RACINE, maxBuffer: 1 << 26 }).toString();
function pictos(M, source) {
  const m = { exports: {} }, req = n => n === "./badges-medailles.json" ? M : require(n);
  new Function("require", "module", "exports", "__dirname", source)(req, m, m.exports, path.dirname(FP));
  return m.exports.PICTOS;
}
const M_AVANT = JSON.parse(git("src/badges-medailles.json")), M_APRES = JSON.parse(fs.readFileSync(path.join(RACINE, "src", "badges-medailles.json"), "utf8"));
const Pa = pictos(M_AVANT, git("src/pictos_build.js")), Pp = pictos(M_APRES, fs.readFileSync(FP, "utf8"));
const v = x => (Math.round(Math.abs(x) * 10) / 10).toFixed(1).replace(".", ",");
const STYLE = `
h2{font:600 22px/1.2 'Source Serif 4',Georgia,serif;margin:34px 0 6px}
h2 small{font:400 14px Archivo;color:#96A5A5;margin-left:8px}
.rang{align-items:flex-start}
.vue img{outline:1px solid rgba(234,236,234,.14);border-radius:4px;width:330px}
.cas{display:flex;flex-direction:column;gap:8px;align-items:flex-start}
.cas>small{font:400 12.5px/1.4 Archivo;color:#96A5A5;max-width:230px}
.cas>small em{font-style:normal;color:#DDAE95}
.cas .m{display:flex;gap:14px;align-items:flex-end}
.loupe{width:168px;height:168px;position:relative;background:#211f1d;border-radius:10px;color:#DDAE95;--oeil:#211f1d}
.loupe svg{width:168px;height:168px;display:block}
.vrai{width:56px;height:56px;border-radius:12px;display:grid;place-items:center;background:#211f1d;border:1px solid rgba(221,174,149,.26);color:#DDAE95;--oeil:#211f1d}
.vrai svg{width:40px;height:40px;display:block}
.grille{display:grid;grid-template-columns:repeat(4,1fr);gap:26px 18px;margin:14px 0 6px}
.carte{display:flex;flex-direction:column;gap:8px}
.carte>b{font:500 14.5px/1.25 Archivo}
.carte>b i{font-style:normal;color:#96A5A5;margin-right:6px;font-family:'JetBrains Mono',monospace;font-size:12px}
.carte .deux{display:flex;gap:10px;align-items:flex-end}
.carte .deux .loupe,.carte .deux .loupe svg{width:112px;height:112px}
.carte small{font:400 12px/1.4 Archivo;color:#96A5A5}
.carte small em{font-style:normal;color:#DDAE95}
.legende{display:flex;gap:10px;font:400 11.5px Archivo;color:#96A5A5}
.legende span{width:112px}
`;
const ins = h => h.replace(/>([^<]+)</g, (x, t) => ">" + t.replace(/« /g, "«\u00a0").replace(/ »/g, "\u00a0»").replace(/ ([:;!?›|])/g, "\u00a0$1") + "<");
/* La boite de 48 vue a la loupe : son bord en pointilles, ses deux axes, le dessin. */
const loupe = s => `<div class="loupe"><svg viewBox="-27 -27 54 54"><rect x="-24" y="-24" width="48" height="48" fill="none" stroke="rgba(234,236,234,.45)" stroke-width=".35" stroke-dasharray="1.4 1.2"/><path d="M-24 0H24M0 -24V24" stroke="rgba(234,236,234,.22)" stroke-width=".3"/>${s}</svg></div>`;
const vrai = s => `<div class="vrai"><svg viewBox="-24 -24 48 48">${s}</svg></div>`;
const phrase = e => {
  const dx = (e.x0 + e.x1) / 2, dy = (e.y0 + e.y1) / 2, mots = [];
  if (Math.abs(dx) >= .25) mots.push(v(dx) + (dx > 0 ? " trop à droite" : " trop à gauche"));
  if (Math.abs(dy) >= .25) mots.push(v(dy) + (dy > 0 ? " trop bas" : " trop haut"));
  const sort = Math.max(-e.x0, e.x1, -e.y0, e.y1) - 24;
  return (mots.length ? "<em>" + mots.join(", ") + "</em>" : "au milieu") + (sort > .02 ? ", <em>dépasse de " + v(sort) + "</em>" : "");
};
const nomVue = (n, titre, texte) => `<div class="nom">${n === "" ? "" : `<i class="lettre" style="font-style:normal">${n}</i>`}<b>${titre}</b><span>${texte}</span></div>`;
const NOMS = { ami: "Contre un ami", jour: "Exercice du jour", erreurs: "Erreurs à revoir", ana_parties: "Tes parties", ana_charger: "Charger une partie", stylo: "Composer une position", regles: "Règles du jeu", biblio: "Bibliothèque" };
(async () => {
  const cas = async (s, mot) => { const e = await D.encre(s); return `<div class="cas"><small>${mot}</small><div class="m">${loupe(s)}${vrai(s)}</div><small>${phrase(e)}</small></div>`; };
  const vue = (titre, src) => `<div class="vue"><small>${titre}</small><img src="${src}" alt=""></div>`;
  const cap = async (quand, f, cle, y, h) => coupe(path.join(CAP, "centrage-" + quand, "centrage", f + "_fr_360.png"), path.join(CAP, "centrage-coupes", cle + "-" + quand + ".png"), y, h);
  let corps = "";
  /* 1 et 2 : les deux pictos demandes, a la loupe puis dans le vrai site. */
  corps += `<div class="rang">${nomVue(1, "Carte « Exercices »", "Onglet Résoudre. Le dessin dépassait de sa boîte à droite et n'était pas au milieu. Trait pointillé : le bord de la boîte. Petit carré : la taille du site.")}${await cas(Pa.exercices, "Aujourd'hui")}${await cas(Pp.exercices, "Après")}</div>`;
  corps += `<div class="rang">${nomVue("", "Dans le site", "La même carte, sur téléphone.", true)}${vue("Aujourd'hui", await cap("avant", "1-exercices", "exercices", 100, 150))}${vue("Après", await cap("apres", "1-exercices", "exercices", 100, 150))}</div>`;
  corps += `<div class="rang">${nomVue(2, "Tuile « Enfilade »", "Résoudre, « Travailler un motif ». Le dessin était trop haut dans sa boîte.")}${await cas(Pa.motif_skewer, "Aujourd'hui")}${await cas(Pp.motif_skewer, "Après")}</div>`;
  corps += `<div class="rang">${nomVue("", "Dans le site", "La même tuile, sur téléphone.", true)}${vue("Aujourd'hui", await cap("avant", "2-enfilade", "enfilade", 140, 90))}${vue("Après", await cap("apres", "2-enfilade", "enfilade", 140, 90))}</div>`;
  /* 3 : la medaille. */
  const med = (M, mot) => `<div class="cas"><small>${mot}</small><div class="m">${medaille(M.milieu_fini[0], M.milieu_fini[1], { taille: 132 })}${medaille(M.milieu_fini[0], M.milieu_fini[1], { taille: 54 })}${medaille("ombre", M.milieu_fini[1], { taille: 54 })}</div></div>`;
  corps += `<div class="rang">${nomVue(3, "Médaille « Bâtisseur »", "Le marteau n'était jamais passé par l'outil qui met chaque dessin au milieu de sa médaille. Il glisse de 2,25 vers la gauche et de 0,75 vers le bas.")}${med(M_AVANT, "Aujourd'hui")}${med(M_APRES, "Après")}</div>`;
  /* Les autres pictos mesures : ceux dont le milieu est a plus d'un demi-point du centre. */
  const autres = [];
  for (const k of Object.keys(Pp)) { if (k === "exercices" || /^motif_/.test(k)) continue; const e = await D.encre(Pp[k]), dx = (e.x0 + e.x1) / 2, dy = (e.y0 + e.y1) / 2; if (Math.abs(dx) > .5 || Math.abs(dy) > .5) autres.push([k, e, dx, dy]); }
  autres.sort((a, b) => Math.hypot(b[2], b[3]) - Math.hypot(a[2], a[3]));
  if (autres.length) {
    corps += `<h2>Une question : les ${autres.length} autres dessins qui ne sont pas au milieu <small>mesurés sur les ${Object.keys(Pp).length} pictos du site</small></h2><div class="grille">`;
    let n = 0;
    for (const [k, e, dx, dy] of autres) {
      const centre = `<g transform="translate(${(-dx).toFixed(2)} ${(-dy).toFixed(2)})">${Pp[k]}</g>`;
      corps += `<div class="carte"><b><i>${String.fromCharCode(97 + n++)}</i>${NOMS[k] || k}</b><div class="deux">${loupe(Pp[k])}${loupe(centre)}</div><div class="legende"><span>Aujourd'hui</span><span>Au milieu</span></div><small>${phrase(e)}</small></div>`;
    }
    corps += `</div><p class="note">Même mesure pour tous : le milieu de l'encre comparé au milieu de la boîte. Ces ${autres.length} dessins n'ont pas été touchés. Aucun ne dépasse de sa boîte.</p>`;
  }
  await planche("19-dessins-au-milieu", "Trois dessins remis au milieu de leur boîte", "Les trois défauts que tu m'as signalés. À gauche aujourd'hui, à droite après. Les chiffres sont en unités de la boîte du dessin (48 de côté).", ins(corps), path.join(__dirname, "planches"), STYLE);
})();
