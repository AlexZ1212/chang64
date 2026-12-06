/* Refonte UI, apres le lot 3 : les deux pions de « Contre un ami » remis au
   milieu de leur boite (2026-12-06, accord d'Alexandre sur la planche 19).

     cd src && node -r <pont des modules> ../design/refonte-ui/lots/3-medailles/planche_ami.js

   Planche 20 : le dessin a la loupe, puis les trois endroits du site qui le
   montrent (scenes_centrage.js, groupe « ami »), avant et apres.
   Avant : le fichier des pictos du commit 0b827b28b. Apres : celui du moment. */
const fs = require("fs"), path = require("path"), cp = require("child_process");
const { planche, coupe, RACINE } = require("../../passe2/outils/planche.js");
const D = require(path.join(RACINE, "design", "badges", "diagonale.js"));
const FP = path.join(RACINE, "src", "pictos_build.js"), CAP = path.join(RACINE, "design", "refonte-ui", "captures");
const M = JSON.parse(fs.readFileSync(path.join(RACINE, "src", "badges-medailles.json"), "utf8"));
function pictos(source) {
  const m = { exports: {} }, req = n => n === "./badges-medailles.json" ? M : require(n);
  new Function("require", "module", "exports", "__dirname", source)(req, m, m.exports, path.dirname(FP));
  return m.exports.PICTOS;
}
const Pa = pictos(cp.execSync("git show 0b827b28b:src/pictos_build.js", { cwd: RACINE, maxBuffer: 1 << 26 }).toString()), Pp = pictos(fs.readFileSync(FP, "utf8"));
const v = x => (Math.round(Math.abs(x) * 10) / 10).toFixed(1).replace(".", ",");
const STYLE = `
.rang{align-items:flex-start}
.vue img{outline:1px solid rgba(234,236,234,.14);border-radius:4px;width:330px}
.cas{display:flex;flex-direction:column;gap:8px;align-items:flex-start}
.cas>small{font:400 12.5px/1.4 Archivo;color:#96A5A5;max-width:230px}
.cas>small em{font-style:normal;color:#DDAE95}
.cas .m{display:flex;gap:14px;align-items:flex-end}
.loupe{width:168px;height:168px;background:#211f1d;border-radius:10px;color:#DDAE95;--oeil:#211f1d}
.loupe svg{width:168px;height:168px;display:block}
.vrai{width:56px;height:56px;border-radius:12px;display:grid;place-items:center;background:#211f1d;border:1px solid rgba(221,174,149,.26);color:#DDAE95;--oeil:#211f1d}
.vrai svg{width:40px;height:40px;display:block}
table{border-collapse:collapse;margin:26px 0 8px;font-size:15px}
th{font:600 12.5px Archivo;letter-spacing:.06em;text-transform:uppercase;color:#96A5A5;text-align:left;padding:8px 26px 8px 0;border-bottom:1px solid rgba(234,236,234,.22)}
td{padding:9px 30px 9px 0;border-bottom:1px solid rgba(234,236,234,.1);vertical-align:top}
td.ou{color:#96A5A5}
td b{font-weight:600;color:#DDAE95}
`;
const ins = h => h.replace(/>([^<]+)</g, (x, t) => ">" + t.replace(/« /g, "« ").replace(/ »/g, " »").replace(/ ([:;!?›|])/g, " $1") + "<");
const loupe = s => `<div class="loupe"><svg viewBox="-27 -27 54 54"><rect x="-24" y="-24" width="48" height="48" fill="none" stroke="rgba(234,236,234,.45)" stroke-width=".35" stroke-dasharray="1.4 1.2"/><path d="M-24 0H24M0 -24V24" stroke="rgba(234,236,234,.22)" stroke-width=".3"/>${s}</svg></div>`;
const vrai = s => `<div class="vrai"><svg viewBox="-24 -24 48 48">${s}</svg></div>`;
const nomVue = (n, titre, texte) => `<div class="nom">${n === "" ? "" : `<i class="lettre" style="font-style:normal">${n}</i>`}<b>${titre}</b><span>${texte}</span></div>`;
const vue = (titre, src) => `<div class="vue"><small>${titre}</small><img src="${src}" alt=""></div>`;
const releve = (quand, f) => JSON.parse(fs.readFileSync(path.join(CAP, "centrage-" + quand, "ami", f + "_fr_360.json"), "utf8")).scene;
(async () => {
  const cas = async (s, mot) => { const e = await D.encre(s), dy = (e.y0 + e.y1) / 2; return `<div class="cas"><small>${mot}</small><div class="m">${loupe(s)}${vrai(s)}</div><small>${Math.abs(dy) >= .25 ? "<em>" + v(dy) + (dy > 0 ? " trop bas" : " trop haut") + "</em>" : "au milieu"}</small></div>`; };
  const cap = async (quand, f, y, h) => coupe(path.join(CAP, "centrage-" + quand, "ami", f + "_fr_360.png"), path.join(CAP, "centrage-coupes", f + "-" + quand + ".png"), y, h);
  let corps = `<div class="rang">${nomVue(1, "Le dessin", "Trait pointillé : le bord de la boîte. Petit carré : la taille du site. Les deux pions remontent de 2 unités, rien d'autre ne change.")}${await cas(Pa.ami, "Aujourd'hui")}${await cas(Pp.ami, "Après")}</div>`;
  const L = [["3-ami-carte", 2, "Carte « Contre un ami »", "Onglet Jouer, sur téléphone.", 305, 215],
    ["4-ami-carre", 3, "Carré des parties en cours", "En bas à droite de l'écran, avec le nombre de parties. Montré ici avec 3 parties.", 640, 100],
    ["5-ami-menu", 4, "Menu, « Parties en cours »", "La ligne du menu reprend le même dessin.", 228, 80]];
  for (const [f, n, titre, texte, y, h] of L) corps += `<div class="rang">${nomVue(n, titre, texte)}${vue("Aujourd'hui", await cap("avant", f, y, h))}${vue("Après", await cap("apres", f, y, h))}</div>`;
  const C = (a, b, d) => `<tr><td class="ou">${a}</td><td>${b}</td><td>${d}</td></tr>`, p = x => String(Math.round(x * 10) / 10).replace(".", ",");
  const ca = releve("avant", "4-ami-carre"), cp2 = releve("apres", "4-ami-carre"), ma = releve("avant", "5-ami-menu"), mp = releve("apres", "5-ami-menu"), ja = releve("avant", "3-ami-carte"), jp = releve("apres", "3-ami-carte");
  corps += `<table><tr><th>Mesuré dans le navigateur</th><th>Aujourd'hui</th><th>Après</th></tr>` +
    C("Milieu du dessin dans sa boîte de 48", p(ja.milieu.y) + " trop bas", Math.abs(jp.milieu.y) < .1 ? "<b>au milieu</b>" : p(jp.milieu.y)) +
    C("Carré : vide au-dessus et au-dessous des pions, en points", p(ca.margeHaut) + " et " + p(ca.margeBas), "<b>" + p(cp2.margeHaut) + " et " + p(cp2.margeBas) + "</b>") +
    C("Menu : vide au-dessus et au-dessous des pions, en points", p(ma.margeHaut) + " et " + p(ma.margeBas), "<b>" + p(mp.margeHaut) + " et " + p(mp.margeBas) + "</b>") +
    C("Le dessin sort de sa boîte", ja.sort ? "oui" : "non", jp.sort ? "oui" : "non") + `</table>` +
    `<p class="note">Les sept autres pictos de la planche 19 ne sont pas touchés.</p>`;
  await planche("20-contre-un-ami", "« Contre un ami » : les deux pions au milieu", "Ta réponse à la question de la planche 19. Le même dessin sert à trois endroits du site : les trois changent ensemble.", ins(corps), path.join(__dirname, "planches"), STYLE);
})();
