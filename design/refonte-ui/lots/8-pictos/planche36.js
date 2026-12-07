/* Refonte UI, lot 8 « pictos » (2026-12-07) : la planche 36, des candidats
   pour la ligne « Duels entre membres » (retour d'Alexandre sur les planches
   34 et 35 : « Le picto duels entre membre ne me convient pas ») et pour sa
   voisine « Parties en cours », l'autre ligne aux pieces pleines.

     cd src && node -r <pont> ../design/refonte-ui/lots/8-pictos/planche36.js

   Lit captures/lot8-apres (le site construit avec le lot) et
   captures/lot8-essai-5 a 8 (les candidats poses en maquette par scenes.js).
   Verifie avant de dessiner : chaque candidat est bien pose, a la place du
   picto d'aujourd'hui, et n'est le dessin d'aucune autre ligne. */
const fs = require("fs"), path = require("path"), url = require("url");
const sharp = require("sharp");
const { planche, RACINE } = require("../../passe2/outils/planche.js");
const C = require("./candidats.json"), T = require("./pieces-trait.json");
const CAP = d => path.join(RACINE, "design", "refonte-ui", "captures", d, "pictos");
const AP = "lot8-apres", E = n => "lot8-essai-" + n;
const lire = (d, f) => { const s = JSON.parse(fs.readFileSync(path.join(CAP(d), f + "_fr_360.json"), "utf8")).scene || {};
  for (const l of s.lignes || []) l.nom = l.nom.replace(/[  ]/g, " "); if (s.carte) s.carte.nom = s.carte.nom.replace(/[  ]/g, " "); return s; };
async function coupe(d, f, x, y, l, h) {
  const src = path.join(CAP(d), f + "_fr_360.png"), dest = path.join(RACINE, "design", "refonte-ui", "captures", "lot8-coupes", [d, f, "p36", Math.round(x), Math.round(y), Math.round(l), Math.round(h)].join("-") + ".png");
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  const m = await sharp(src).metadata(), k = 2, top = Math.max(0, Math.round(y * k));
  await sharp(src).extract({ left: Math.round(x * k), top, width: Math.round(l * k), height: Math.min(Math.round(h * k), m.height - top) }).toFile(dest);
  return url.pathToFileURL(dest).href;
}
const dDe = svg => { const m = [...(svg || "").matchAll(/ d="([^"]+)"/g)]; return m.length === 1 ? m[0][1] : null; };
const ins = h => h.replace(/>([^<]+)</g, (x, t) => ">" + t.replace(/« /g, "« ").replace(/ »/g, " »").replace(/ ([:;!?|])/g, " $1").replace(/(\d) (lignes|dessins|pictos|sur|fois|points?|de haut|%)/g, "$1 $2") + "<");
const STYLE = `
h2{font:600 22px/1.2 'Source Serif 4',Georgia,serif;margin:38px 0 4px}
h2 small{font:600 12.5px Archivo;letter-spacing:.06em;text-transform:uppercase;color:#DDAE95;display:block;margin-bottom:6px}
.sous{color:#96A5A5;max-width:900px;margin:0 0 12px;font-size:15px}
.sous b{color:#EAECEA;font-weight:600}
.opt{flex:none;background:#171E1F;border:1px solid rgba(234,236,234,.1);border-radius:8px;padding:10px 10px 10px}
.opt.conseil{border-color:#DDAE95}
.opt small{display:flex;align-items:center;min-height:22px;color:#96A5A5;font:600 12px Archivo;letter-spacing:.05em;text-transform:uppercase;margin-bottom:8px}
.opt small b{display:inline-grid;place-items:center;width:22px;height:22px;border-radius:5px;background:#DDAE95;color:#1c130e;font:600 13px Archivo;margin-right:7px;letter-spacing:0}
.opt small em{font-style:normal;color:#DDAE95;margin-left:6px;text-transform:none;letter-spacing:0;font-weight:500}
.opt .gros{display:flex;gap:14px;justify-content:center;align-items:center;height:84px}
.opt .gros svg{height:64px;width:64px}
.opt .gros svg.duo{width:93px}
.opt img{display:block;border-radius:4px;margin-top:4px}
.opt p{margin:8px 0 0;color:#96A5A5;font-size:12.5px;line-height:1.35}
.rang{align-items:flex-start}
.nom{width:200px}
.deux{display:flex;gap:26px;align-items:flex-start;flex-wrap:wrap}
.deux .vue small{display:block;color:#96A5A5;font:600 12px Archivo;letter-spacing:.05em;text-transform:uppercase;margin-bottom:8px}
.deux .vue.conseil small{color:#DDAE95}
.deux .vue img{display:block;border-radius:6px}
`;
const nom = (n, titre, texte) => `<div class="nom"><i class="lettre" style="font-style:normal">${n}</i><b>${titre}</b><span>${texte}</span></div>`;
/* Le dessin d'une ligne, tel que la page l'a, en grand. */
const telQuel = l => l.svg.replace(/^<svg /, `<svg style="color:#DDAE95;--oeil:#171E1F" `).replace(/ id="[^"]*"/g, "").replace('class="tiroir-ico duo"', 'class="duo"').replace('class="tiroir-ico"', "");
const fr = n => String(n).replace(".", ",");

(async () => {
  const ecarts = [];
  const auj = lire(AP, "m1-menu-haut").lignes || [];
  const L = (lst, n) => lst.find(l => l.nom === n) || (ecarts.push("ligne absente : " + n), { picto: [0, 0, 0, 0], svg: "" });
  const DUELS = "Duels entre membres", COURS = "Parties en cours";
  /* Ce que chaque essai pose. */
  const POSES = { 5: { [DUELS]: T.cavalier, [COURS]: C.hourglass }, 6: { [DUELS]: T.deuxCavaliers, [COURS]: T.deuxPions }, 7: { [DUELS]: C.sword, [COURS]: C["envelope-simple"] }, 8: { [DUELS]: C.horse } };
  const essai = {};
  for (const [n, p] of Object.entries(POSES)) { const e = essai[n] = lire(E(n), "m1-menu-haut").lignes || [];
    if (e.length !== 21) ecarts.push("essai " + n + " : " + e.length + " lignes");
    e.forEach((l, i) => { const a = auj[i], c = p[l.nom];
      if (l.nom !== a.nom || l.picto[1] !== a.picto[1] || l.picto[3] !== 20) ecarts.push("essai " + n + " : la ligne " + l.nom + " a bouge");
      if (!c) { if (l.svg !== a.svg) ecarts.push("essai " + n + " : " + l.nom + " change sans raison"); return; }
      if (typeof c === "string" ? dDe(l.svg) !== c : !l.svg.includes(c.html.slice(0, 200).replace(/"\/>/g, '"></path>').slice(0, 90))) ecarts.push("essai " + n + " : " + l.nom + " ne porte pas le candidat");
      /* Un candidat de 20 de large est a la place des autres pictos ; le duo garde sa case large. */
      const large = typeof c === "object" && c.classe === "duo" ? 29 : 20;
      if (l.picto[2] !== large || (large === 20 && l.picto[0] !== L(auj, "Mes amis").picto[0])) ecarts.push("essai " + n + " : " + l.nom + " picto en " + l.picto.join());
      if (typeof c === "string" && auj.some(x => dDe(x.svg) === c)) ecarts.push("essai " + n + " : le candidat de " + l.nom + " est deja le dessin d'une autre ligne"); });
  }
  const carteDuel = lire(AP, "c4-resoudre-duel").carte || {};
  if (!/^Duel d'exercices/.test(carteDuel.nom || "")) ecarts.push("carte du duel : " + carteDuel.nom);
  for (const [k, o] of Object.entries(T)) if (o.trait !== 1.25 || o.centre.join() !== "0,0") ecarts.push(k + " : trait " + o.trait + ", centre " + o.centre.join());
  if (ecarts.length) { console.error("ECARTS (" + ecarts.length + ") : " + ecarts.slice(0, 30).join(" ; ")); process.exit(1); }

  /* Les mesures du dessin d'aujourd'hui : boite de 33 de haut dans un picto de 20. */
  const parUnite = 20 / 33, hautCav = Math.round(23.4 * parUnite * 10) / 10, traitClair = Math.round(2.8 / 2 * .596 * 1.0667 * parUnite * 100) / 100;
  /* Sur la carte : le meme dessin dans sa boite de 48, affichee dans un carre mesure sur la page. */
  const hautCarte = Math.round(23.4 * carteDuel.carre[3] / 48 * 10) / 10;
  const y = (lst, n) => L(lst, n).picto[1];
  const lignes = async (d, lst, de1, combien) => `<img src="${await coupe(d, "m1-menu-haut", 48, y(lst, de1) - 13, 304, 46 * combien)}" alt="" style="width:304px">`;
  const opt = (lettre, titre, dessin, image, texte, conseil) => `<div class="opt${conseil ? " conseil" : ""}"><small>${lettre ? "<b>" + lettre + "</b>" : ""}${titre}${conseil ? "<em>conseillé</em>" : ""}</small><div class="gros">${dessin}</div>${image}${texte ? `<p style="max-width:304px">${texte}</p>` : ""}</div>`;
  const gros = c => typeof c === "string" ? `<svg viewBox="0 0 256 256" fill="#DDAE95"><path d="${c}"/></svg>` : `<svg viewBox="${c.boite}"${c.classe ? ' class="duo"' : ""} style="color:#DDAE95">${c.html}</svg>`;

  let corps = `<h2><small>1. Ce que j'ai mesuré sur la ligne d'aujourd'hui</small>Deux cavaliers de ${fr(hautCav)} points, dont un au trait de ${fr(traitClair)} point</h2>
<p class="sous">Les autres pictos du menu font 16 points de haut, avec un trait de 1,25 point. Les deux cavaliers, eux, se partagent la case : chacun fait ${fr(hautCav)} points de haut, le clair est dessiné avec un trait de ${fr(traitClair)} point (deux fois plus fin que ses voisins), le sombre est plein. Le dessin a été fait pour la carte « Duel d'exercices », où chaque cavalier fait ${fr(hautCarte)} points de haut.</p>
<div class="rang">${nom("", "Aujourd'hui", "La ligne dans le menu, téléphone de 360, et le même dessin sur sa carte dans Résoudre.").replace(/<i[^>]*><\/i>/, "")}` +
    opt("", "Dans le menu", telQuel(L(auj, DUELS)), await lignes(AP, auj, "Mes amis", 4)) +
    `<div class="opt"><small>Sur sa carte, dans Résoudre</small><img src="${await coupe(AP, "c4-resoudre-duel", 8, carteDuel.haut - 2, 344, carteDuel.bas - carteDuel.haut + 4)}" alt="" style="width:344px"></div></div>`;

  corps += `<h2><small>2. Première question</small>« Duels entre membres » : quel dessin dans le menu ?</h2>
<p class="sous">Sous chaque dessin, la vraie ligne du menu et sa voisine du dessous : le candidat est posé sur le site construit, en maquette. La carte de Résoudre et les fenêtres de duel gardent les deux cavaliers, qui y sont grands et lisibles.</p>
<div class="rang">${nom(1, DUELS, "Tous les candidats ont le trait des autres lignes (1,25 point).")}` +
    opt("A", "Un cavalier du site, au trait", gros(T.cavalier), await lignes(E(5), essai[5], DUELS, 2), "Le cavalier des pièces du site, seul et en grand : " + fr(Math.round(T.cavalier.vu[1] * 20 / 48 * 10) / 10) + " points de haut. Le duel reste un cavalier, comme sur sa carte.", true) +
    opt("B", "Deux cavaliers au trait", gros(T.deuxCavaliers), await lignes(E(6), essai[6], DUELS, 2), "Le dessin d'aujourd'hui, les deux au même trait. Ils restent petits : " + fr(Math.round(T.deuxCavaliers.vu[1] * 20 / 33 * 10) / 10) + " points de haut.") +
    opt("C", "Un cheval de la famille du menu", gros(C.horse), await lignes(E(8), essai[8], DUELS, 2), "Le cheval tout fait de la famille des autres pictos. Ce n'est pas le cavalier du site.") +
    opt("D", "L'épée", gros(C.sword), await lignes(E(7), essai[7], DUELS, 2), "C'était le dessin de cette ligne avant le 6/12. Tu l'avais remplacée par les cavaliers.") + `</div>`;

  corps += `<h2><small>3. Deuxième question</small>« Parties en cours » : l'autre ligne aux pièces pleines</h2>
<p class="sous">Si « Duels entre membres » passe au trait, « Parties en cours » reste la seule ligne pleine du menu (les deux pions, ton choix du 22/11). Montrée sous « Mes amis », sa voisine.</p>
<div class="rang">${nom(2, COURS, "La carte « Contre un ami », dans Jouer, garde les deux pions dans tous les cas.")}` +
    opt("", "Aujourd'hui", telQuel(L(auj, COURS)), await lignes(AP, auj, "Mes amis", 2), "Deux pions pleins. On peut aussi les garder.") +
    opt("A", "Sablier", gros(C.hourglass), await lignes(E(5), essai[5], "Mes amis", 2), "Une partie qui attend ton coup. Tout le menu est alors au trait.", true) +
    opt("B", "Enveloppe", gros(C["envelope-simple"]), await lignes(E(7), essai[7], "Mes amis", 2), "Une partie par correspondance. Peut faire penser à des messages.") +
    opt("C", "Deux pions au trait", gros(T.deuxPions), await lignes(E(6), essai[6], "Mes amis", 2), "Les mêmes pions, au trait. À cette taille le trait remplit presque le pion.") + `</div>`;

  corps += `<h2><small>4. Le menu entier, téléphone de 360</small>Aujourd'hui, et deux essais</h2>
<p class="sous">Toutes les lignes d'un membre sont affichées pour la mesure. Aucune ligne ne bouge, seul le dessin change.</p>
<div class="deux"><div class="vue"><small>Aujourd'hui</small><img src="${await coupe(AP, "m1-menu-haut", 0, 0, 360, 730)}" alt="" style="width:360px"></div>
<div class="vue conseil"><small>1 A et 2 A : un cavalier, un sablier</small><img src="${await coupe(E(5), "m1-menu-haut", 0, 0, 360, 730)}" alt="" style="width:360px"></div>
<div class="vue"><small>1 B et 2 C : les pièces d'aujourd'hui, au trait</small><img src="${await coupe(E(6), "m1-menu-haut", 0, 0, 360, 730)}" alt="" style="width:360px"></div></div>
<p class="note">Rien n'est codé pour ces deux lignes. Les dessins A, B (question 1) et C (question 2) sont faits avec les pièces du site ; les autres viennent de la famille du menu (Phosphor, licence MIT).</p>`;
  await planche("36-duels-entre-membres-candidats", "« Duels entre membres » : des candidats", "Tu m'as dit que le picto de « Duels entre membres » ne te convenait pas. Je l'ai mesuré dans le menu, et je te propose quatre dessins, posés sur le site construit. Sa voisine « Parties en cours » pose la même question.", ins(corps), path.join(__dirname, "planches"), STYLE);
})().catch(e => { console.error(e); process.exit(1); });
