/* Refonte UI, lot 8 « pictos » (2026-12-07), suite : la planche 37, le dessin
   des duels hors du menu (carte « Duel d'exercices », fenetre de duel,
   medaille « Touche ! »). Retour d'Alexandre : « le picto duels avec les deux
   cavaliers ne va pas du tout ! Pourquoi pas un eclair ? ».

     cd src && node -r <pont> ../design/refonte-ui/lots/8-pictos/planche37.js

   Lit captures/lot8-duel-avant (le site construit) et lot8-duel-<candidat>
   (les candidats de duel_eclair.js poses en maquette par scenes_duel.js).
   Verifie avant de dessiner : chaque candidat est pose, rien ne bouge. */
const fs = require("fs"), path = require("path"), url = require("url");
const sharp = require("sharp");
const { planche, RACINE } = require("../../passe2/outils/planche.js");
const E = require("./duel-eclair.json");
const M = require(path.join(RACINE, "src", "badges-medailles.json"));
const CAP = d => path.join(RACINE, "design", "refonte-ui", "captures", "lot8-duel-" + d, "duel");
const lire = (d, f) => JSON.parse(fs.readFileSync(path.join(CAP(d), f + "_fr_360.json"), "utf8"));
async function coupe(d, f, x, y, l, h) {
  const src = path.join(CAP(d), f + "_fr_360.png"), dest = path.join(RACINE, "design", "refonte-ui", "captures", "lot8-coupes", ["duel", d, f, Math.round(x), Math.round(y), Math.round(l), Math.round(h)].join("-") + ".png");
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  const m = await sharp(src).metadata(), k = 2, top = Math.max(0, Math.round(y * k)), left = Math.max(0, Math.round(x * k));
  await sharp(src).extract({ left, top, width: Math.min(Math.round(l * k), m.width - left), height: Math.min(Math.round(h * k), m.height - top) }).toFile(dest);
  return url.pathToFileURL(dest).href;
}
const ins = h => h.replace(/>([^<]+)</g, (x, t) => ">" + t.replace(/« /g, "« ").replace(/ »/g, " »").replace(/ ([:;!?|])/g, " $1") + "<");
const STYLE = `
h2{font:600 22px/1.2 'Source Serif 4',Georgia,serif;margin:38px 0 4px}
h2 small{font:600 12.5px Archivo;letter-spacing:.06em;text-transform:uppercase;color:#DDAE95;display:block;margin-bottom:6px}
.sous{color:#96A5A5;max-width:900px;margin:0 0 12px;font-size:15px}
.sous b{color:#EAECEA;font-weight:600}
.cols{display:flex;gap:14px;align-items:flex-start;margin-top:10px}
.opt{flex:none;box-sizing:content-box;width:324px;background:#171E1F;border:1px solid rgba(234,236,234,.1);border-radius:8px;padding:10px}
.opt.conseil{border-color:#DDAE95}
.opt small{display:flex;align-items:center;min-height:22px;color:#96A5A5;font:600 12px Archivo;letter-spacing:.05em;text-transform:uppercase;margin-bottom:8px}
.opt small b{display:inline-grid;place-items:center;width:22px;height:22px;border-radius:5px;background:#DDAE95;color:#1c130e;font:600 13px Archivo;margin-right:7px;letter-spacing:0}
.opt small em{font-style:normal;color:#DDAE95;margin-left:6px;text-transform:none;letter-spacing:0;font-weight:500}
.opt .gros{display:flex;justify-content:center;align-items:center;height:108px}
.opt .gros svg{width:96px;height:96px}
.opt h3{font:600 11.5px Archivo;letter-spacing:.08em;text-transform:uppercase;color:#96A5A5;margin:14px 0 6px}
.opt img{display:block;border-radius:4px;width:324px;margin:0 auto}
.opt p{margin:10px 0 0;color:#96A5A5;font-size:12.5px;line-height:1.4}
.opt p b{color:#DDAE95;font-weight:600}
.deja{display:flex;gap:18px;align-items:center;margin:14px 0 0}
.deja svg{width:72px;height:72px;flex:none}
.deja p{margin:0;max-width:760px;color:#EAECEA;font-size:15px;line-height:1.45}
`;
const gros = d => `<svg viewBox="-24 -24 48 48" style="color:#DDAE95;--oeil:#171E1F">${d}</svg>`;

(async () => {
  const ecarts = [];
  const CAND = ["pionsEclair", "cavaliersEclair", "eclairSeul"];
  const av = { c: lire("avant", "d1-carte"), f: lire("avant", "d2-fenetre"), l: lire("avant", "d3-liste") };
  for (const k of ["c", "f", "l"]) if (av[k].scene.pose || av[k].erreurs.length) ecarts.push("avant " + k + " : pose ou erreur");
  if (!av.c.scene.svg.includes("scale(1.0667)") || av.l.scene.nom.replace(/[^A-Za-zé]/g, "") !== "Touché") ecarts.push("avant : pas la carte ou la medaille attendue");
  for (const c of CAND) { const r = { c: lire(c, "d1-carte"), f: lire(c, "d2-fenetre"), l: lire(c, "d3-liste") };
    for (const k of ["c", "f", "l"]) { if (!r[k].scene.pose) ecarts.push(c + " " + k + " : pas pose"); if (r[k].erreurs.length) ecarts.push(c + " " + k + " : erreurs"); if (r[k].debordePage) ecarts.push(c + " " + k + " : deborde"); }
    if (r.c.scene.carte.join() !== av.c.scene.carte.join() || r.c.scene.carre.join() !== av.c.scene.carre.join()) ecarts.push(c + " : la carte bouge");
    if (r.f.scene.medaille.join() !== av.f.scene.medaille.join() || r.l.scene.case.join() !== av.l.scene.case.join()) ecarts.push(c + " : la medaille bouge");
    if (r.f.scene.symbole === av.f.scene.symbole) ecarts.push(c + " : la fenetre ne porte pas le candidat");
    if (Math.abs(E[c].centre[0]) > .05 || Math.abs(E[c].centre[1]) > .05 || E[c].large > 46.5) ecarts.push(c + " : " + E[c].large + " de large, centre " + E[c].centre.join()); }
  /* L'eclair seul est exactement le dessin de la medaille du blitz. */
  if (E.eclairSeul.dessin.replace(/\s+/g, "") !== M.jeu_blitz[1].replace(/\s+/g, "")) ecarts.push("l'eclair seul n'est pas le dessin de jeu_blitz");
  if (ecarts.length) { console.error("ECARTS (" + ecarts.length + ") : " + ecarts.join(" ; ")); process.exit(1); }

  const C = av.c.scene.carte, Md = av.f.scene.medaille, K = av.l.scene.case;
  const col = async (d, lettre, titre, dessin, texte, conseil) => `<div class="opt${conseil ? " conseil" : ""}"><small>${lettre ? "<b>" + lettre + "</b>" : ""}${titre}${conseil ? "<em>conseillé</em>" : ""}</small>
<div class="gros">${gros(dessin)}</div>
<h3>La carte, dans Résoudre</h3><img src="${await coupe(d, "d1-carte", C[0] - 2, C[1] - 2, C[2] + 4, C[3] + 4)}" alt="">
<h3>La fenêtre de fin de duel</h3><img src="${await coupe(d, "d2-fenetre", 18, Md[1] - 22, 324, 190)}" alt="">
<h3>La médaille « Touché ! », dans la liste</h3><img src="${await coupe(d, "d3-liste", 52, K[1] - 12, 300, 112)}" alt="" style="width:300px">
<p>${texte}</p></div>`;

  let corps = `<h2><small>1. Ce que j'ai vérifié</small>Un éclair seul est déjà une médaille : « Éclair », la victoire en blitz</h2>
<div class="deja">${gros(M.jeu_blitz[1])}<p>Je t'ai dit à tort qu'il n'y avait aucun autre éclair sur le site : mon contrôle n'avait pas regardé les médailles. La médaille « Éclair » (gagner une partie en blitz) porte exactement ce dessin. Or le dessin des duels vient d'une médaille, « Touché ! » : c'est elle qui donne son dessin à la carte et à la fenêtre de duel. Un éclair seul ferait donc deux médailles au même dessin.</p></div>
<h2><small>2. La question</small>Quel dessin pour les duels, à la place des deux cavaliers ?</h2>
<p class="sous">Chaque candidat est posé sur le site construit, en maquette, téléphone de 360 : la carte « Duel d'exercices », la fenêtre de fin de duel, et la médaille dans la liste. Dans le menu, la ligne « Duels entre membres » porte déjà l'éclair (planche 35).</p>
<div class="cols">` +
    await col("avant", "", "Aujourd'hui", M.duel_gagne[1], "Deux cavaliers face à face, un clair et un sombre (ton choix du 6/12).") +
    await col("pionsEclair", "A", "Deux pions et un éclair", E.pionsEclair.dessin, "Deux joueurs, un éclair entre eux. Les deux pions sont ceux de « Contre un ami » : <b>un ami = deux pions, un duel = deux pions et un éclair</b>. Dessin unique parmi les médailles.", true) +
    await col("cavaliersEclair", "B", "Deux cavaliers et un éclair", E.cavaliersEclair.dessin, "Les cavaliers d'aujourd'hui, tous les deux pleins, avec l'éclair entre eux. Plus chargé : les cavaliers sont petits.") +
    await col("eclairSeul", "C", "L'éclair seul", E.eclairSeul.dessin, "Le plus simple, et le même que dans le menu. Mais c'est <b>le dessin de la médaille « Éclair »</b> : il faudrait alors redessiner la médaille du blitz, ou accepter deux médailles pareilles.") + `</div>
<p class="note">Rien n'est codé pour la carte, la fenêtre et la médaille. Aucun élément ne bouge : seul le dessin change. L'éclair est celui du menu (Phosphor, licence MIT), les pièces sont celles du site, avec leurs contours.</p>`;
  await planche("37-dessin-des-duels", "Le dessin des duels : un éclair ?", "Tu m'as dit que le picto des duels avec les deux cavaliers n'allait pas du tout, et tu proposes un éclair. Dans le menu c'est fait. Voici la carte, la fenêtre de duel et la médaille, avec trois façons d'y mettre l'éclair.", ins(corps), path.join(__dirname, "planches"), STYLE);
})().catch(e => { console.error(e); process.exit(1); });
