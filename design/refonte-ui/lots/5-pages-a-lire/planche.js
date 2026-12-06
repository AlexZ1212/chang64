/* Refonte UI, lot 5 « pages a lire » (2026-12-06) : planches 21 et 22.

     cd src && node -r <pont des modules> ../design/refonte-ui/lots/5-pages-a-lire/planche.js

   Planche 21 : ce qu'Alexandre a deja choisi (planches 5 et 6 de la passe 2),
   avant et apres, aux trois largeurs : la barre d'onglets, le cadre de
   l'echiquier, la ligne de coups, les boutons.
   Planche 22 : ce que la maquette ne disait pas, a trancher : ce qui reste
   colle en haut quand la page descend, et le bouton de langue sur telephone.

   Les captures viennent de scenes.js : lot5-pages-avant (le site du commit
   precedent) et lot5-pages-apres (le site du moment). */
const fs = require("fs"), path = require("path"), url = require("url");
const sharp = require("sharp");
const { planche, RACINE } = require("../../passe2/outils/planche.js");
const CAP = path.join(RACINE, "design", "refonte-ui", "captures");
/* quand : "avant", "apres", ou le code d'une autre langue (captures lot5-langues, prises apres, a 360).
   Les planches 22 et 24 etaient des questions, montrees a Alexandre le 2026-12-06 sur le site de ce moment-la (bouton de langue a pastille, rubriques sur la ligne du logo sur ordinateur). Leurs images ne sont pas gardees : relancees aujourd'hui, elles montreraient le site d'apres ses reponses. */
const fichier = (quand, g, f, L, ext) => quand.length === 2 ? path.join(CAP, "lot5-langues", g, f + "_" + quand + "_" + L + "." + ext) : path.join(CAP, "lot5-pages-" + quand, g, f + "_fr_" + L + "." + ext);
const releve = (quand, g, f, L) => JSON.parse(fs.readFileSync(fichier(quand, g, f, L, "json"), "utf8")).scene;
/* Recadre une capture : x, y, l, h en points d'ecran (le telephone est pris a 2 pixels par point). */
async function coupe(quand, g, f, L, y, h, x, l) {
  const src = fichier(quand, g, f, L, "png"), k = L <= 400 ? 2 : 1, m = await sharp(src).metadata();
  const dest = path.join(CAP, "lot5-coupes", [quand, f, L, Math.round(y), Math.round(h), Math.round(x || 0)].join("-") + ".png");
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  const left = Math.round((x || 0) * k), width = Math.min(Math.round((l || L) * k), m.width - left);
  const top = Math.max(0, Math.min(Math.round(y * k), m.height - 2)), height = Math.min(Math.round(h * k), m.height - top);
  await sharp(src).extract({ left, top, width, height }).toFile(dest);
  return url.pathToFileURL(dest).href;
}
const STYLE = `
.rang{align-items:flex-start}
.vue img{width:300px}
.vue.t img{width:420px}
.vue.o img{width:860px}
.pile{display:flex;flex-direction:column;gap:14px}
table{border-collapse:collapse;margin:26px 0 8px;font-size:15px}
th{font:600 12.5px Archivo;letter-spacing:.06em;text-transform:uppercase;color:#96A5A5;text-align:left;padding:8px 26px 8px 0;border-bottom:1px solid rgba(234,236,234,.22)}
td{padding:9px 30px 9px 0;border-bottom:1px solid rgba(234,236,234,.1);vertical-align:top}
td.ou{color:#96A5A5}
td b{font-weight:600;color:#DDAE95}
h2{font:600 21px/1.2 'Source Serif 4',Georgia,serif;margin:34px 0 4px}
h2+p{color:#96A5A5;margin:0 0 8px;max-width:880px}
.rien{display:none}
.choix{display:inline-grid;place-items:center;min-width:34px;height:34px;padding:0 9px;border-radius:6px;background:#DDAE95;color:#1c130e;font:600 18px Archivo;margin-bottom:8px}
`;
const ins = h => h.replace(/>([^<]+)</g, (x, t) => ">" + t.replace(/« /g, "« ").replace(/ »/g, " »").replace(/ ([:;!?|])/g, " $1").replace(/(\d) (points|sur|fois)/g, "$1 $2") + "<");
const nom = (n, titre, texte, classe) => `<div class="nom"><i class="${classe || "lettre"}" style="font-style:normal">${n}</i><b>${titre}</b><span>${texte}</span></div>`;
const vue = (titre, src, classe) => `<div class="vue ${classe || ""}"><small>${titre}</small><img src="${src}" alt=""></div>`;
const p = x => String(Math.round(x * 10) / 10).replace(".", ",");
const quelle = process.argv[2] || "21";

async function planche21() {
  let corps = "";
  const haut = (quand, L) => releve(quand, "pages", "ouverture", L).h1.y - 12;
  /* 1 a 3 : l'en-tete, aux trois largeurs, a cote de celui de l'appli */
  corps += `<div class="rang">${nom(1, "L'en-tête, téléphone", "La barre d'onglets de l'appli, « Explorer » allumé, au-dessus du menu des rubriques. Elle tombe au même endroit que dans l'appli, au point près. Le bouton de langue prend la hauteur et la place du bouton du menu.")}` +
    vue("L'appli", await coupe("apres", "appli", "appli-explorer", 360, 0, 104)) + vue("Aujourd'hui", await coupe("avant", "pages", "ouverture", 360, 0, haut("avant", 360))) + vue("Après", await coupe("apres", "pages", "ouverture", 360, 0, haut("apres", 360))) + `</div>`;
  corps += `<div class="rang">${nom(2, "L'en-tête, tablette", "Le même ordre : le logo, les onglets, les rubriques.")}` +
    vue("Aujourd'hui", await coupe("avant", "pages", "ouverture", 768, 0, haut("avant", 768)), "t") + vue("Après", await coupe("apres", "pages", "ouverture", 768, 0, haut("apres", 768)), "t") + `</div>`;
  corps += `<div class="rang">${nom(3, "L'en-tête, ordinateur", "Le même ordre que sur téléphone et tablette : le logo, puis les onglets à la place exacte de ceux de l'appli, puis les rubriques dessous, à gauche. Elles ne sont plus sur la ligne du logo.")}<div class="pile">` +
    vue("L'appli", await coupe("apres", "appli", "appli-explorer", 1280, 0, 150, 80, 1120), "o") + vue("Aujourd'hui", await coupe("avant", "pages", "ouverture", 1280, 0, haut("avant", 1280), 80, 1120), "o") + vue("Après", await coupe("apres", "pages", "ouverture", 1280, 0, haut("apres", 1280), 80, 1120), "o") + `</div></div>`;
  /* 4 : l'echiquier, la ligne de coups et les boutons d'une page d'ouverture, telephone */
  const oa = releve("avant", "pages", "ouverture", 360), op = releve("apres", "pages", "ouverture", 360);
  const zone = s => { const e = s.echiquiers[0], b = s.boutons.filter(x => x.y > e.bloc.y); const bas = Math.max(e.bloc.y + e.bloc.h, ...s.coups.map(c => c.y + c.h), ...b.slice(0, 3).map(x => x.y + x.h)); return [e.bloc.y - 14, bas - e.bloc.y + 30]; };
  corps += `<div class="rang">${nom(4, "L'échiquier, téléphone", "Le cadre de l'appli autour du plateau seul. Les flèches et la légende en sortent, la ligne de coups perd sa boîte, les boutons prennent la forme de ceux de l'appli.")}` +
    vue("Aujourd'hui", await coupe("avant", "pages", "ouverture", 360, ...zone(oa))) + vue("Après", await coupe("apres", "pages", "ouverture", 360, ...zone(op))) + `</div>`;
  /* 5 : deux boutons cote a cote (page de finale), telephone */
  const fa = releve("avant", "pages", "finale", 360), fp = releve("apres", "pages", "finale", 360);
  const zb = s => { const ys = s.boutons.map(b => b.y), y0 = Math.min(...ys), y1 = Math.max(...s.boutons.map(b => b.y + b.h)); return [y0 - 16, y1 - y0 + 32]; };
  corps += `<div class="rang">${nom(5, "Deux boutons", "Page d'une finale. Côte à côte quand ils tiennent à deux, sur toute la largeur, et à la même hauteur l'un que l'autre.")}` +
    vue("Aujourd'hui", await coupe("avant", "pages", "finale", 360, ...zb(fa))) + vue("Après", await coupe("apres", "pages", "finale", 360, ...zb(fp))) + `</div>`;
  /* 6 : la meme page d'ouverture sur ordinateur */
  const Oa = releve("avant", "pages", "ouverture", 1280), Op = releve("apres", "pages", "ouverture", 1280);
  const zo = s => { const e = s.echiquiers[0]; return [e.bloc.y - 20, e.bloc.h + 50, 180, 920]; };
  corps += `<div class="rang">${nom(6, "L'échiquier, ordinateur", "Même cadre, mêmes boutons. La ligne de coups s'aligne sur le haut du cadre.")}<div class="pile">` +
    vue("Aujourd'hui", await coupe("avant", "pages", "ouverture", 1280, ...zo(Oa)), "o") + vue("Après", await coupe("apres", "pages", "ouverture", 1280, ...zo(Op)), "o") + `</div></div>`;
  /* 7 : la meme page en allemand, la langue aux mots les plus longs */
  const od = releve("de", "pages", "ouverture", 360);
  corps += `<div class="rang">${nom(7, "En allemand, téléphone", "La même page d'ouverture en allemand, après. Les cinq onglets tiennent, la barre tombe au même endroit, les boutons gardent leur hauteur. Trois boutons : un par ligne, comme en français.")}` +
    vue("L'en-tête", await coupe("de", "pages", "ouverture", 360, 0, od.h1.y - 12)) + vue("L'échiquier et les boutons", await coupe("de", "pages", "ouverture", 360, ...zone(od))) + `</div>`;
  /* Les 9 autres langues, a 360 */
  const LANGUES = ["en", "es", "pt", "de", "ru", "it", "tr", "pl", "id"];
  const autres = LANGUES.flatMap(l => fs.readdirSync(path.join(CAP, "lot5-langues", "pages")).filter(x => x.endsWith("_" + l + "_360.json")).map(x => JSON.parse(fs.readFileSync(path.join(CAP, "lot5-langues", "pages", x), "utf8")).scene));
  /* Le tableau des mesures, sur toutes les pages relevees */
  const PAGES = fs.readdirSync(path.join(CAP, "lot5-pages-apres", "pages")).filter(f => /\.json$/.test(f)).map(f => f.match(/^(.*)_fr_(\d+)\.json$/)).filter(m => m && !/^tete-/.test(m[1]));
  const sur = (L, fr) => PAGES.filter(m => +m[2] === L && !(fr && m[1] === "introuvable")).map(m => releve("apres", "pages", m[1], L));
  const jeu = L => releve("apres", "appli", "appli-partie", L);
  const uniq = l => [...new Set(l)];
  const ligne = (quoi, f, fa2) => `<tr><td class="ou">${quoi}</td>` + [360, 768, 1280].map(L => `<td>${f(L)}</td>`).join("") + `</tr>`;
  const ap = L => releve("apres", "appli", "appli-explorer", L);
  const dit = (l, unite) => uniq(l.map(p)).join(" ou ") + (unite || "");
  const cadres = L => sur(L).flatMap(s => s.echiquiers.map(e => "marge " + p(parseFloat(e.cadre.marge)) + ", coins " + p(parseFloat(e.cadre.coins)) + (e.cadre.ombre ? ", ombre" : "")));
  const bout = L => sur(L).flatMap(s => s.boutons.map(b => b.h));
  const debord = L => sur(L).filter(s => s.page > s.fenetre).length;
  corps += `<table><tr><th>Mesuré dans le navigateur, après</th><th>Téléphone, 360</th><th>Tablette, 768</th><th>Ordinateur, 1280</th></tr>` +
    ligne("Pages relevées (12 en français et la page introuvable)", L => sur(L).length) +
    ligne("Barre d'onglets, dans l'appli : depuis le haut, largeur, hauteur", L => p(ap(L).onglets.y) + " | " + p(ap(L).onglets.w) + " | " + p(ap(L).onglets.h)) +
    ligne("Barre d'onglets, dans les pages", L => "<b>" + dit(sur(L).map(s => s.onglets.y)) + " | " + dit(sur(L).map(s => s.onglets.w)) + " | " + dit(sur(L).map(s => s.onglets.h)) + "</b>") +
    ligne("Premier onglet, dans l'appli : depuis la gauche, largeur", L => p(ap(L).ongletsUn[0].x) + " | " + p(ap(L).ongletsUn[0].w)) +
    ligne("Premier onglet, dans les pages en français", L => "<b>" + dit(sur(L, 1).map(s => s.ongletsUn[0].x)) + " | " + dit(sur(L, 1).map(s => s.ongletsUn[0].w)) + "</b>") +
    ligne("Bouton en haut à droite, dans l'appli (le menu) : depuis le haut, hauteur, bord droit", L => p(ap(L).menu.y) + " | " + p(ap(L).menu.h) + " | " + p(ap(L).menu.x + ap(L).menu.w)) +
    ligne("Bouton en haut à droite, dans les pages (la langue)", L => "<b>" + dit(sur(L).filter(s => s.langue).map(s => s.langue.y)) + " | " + dit(sur(L).filter(s => s.langue).map(s => s.langue.h)) + " | " + dit(sur(L).filter(s => s.langue).map(s => s.langue.x + s.langue.w)) + "</b>") +
    ligne("Cadre de l'échiquier, dans l'appli", L => "marge " + p(parseFloat(jeu(L).cadre.marge)) + ", coins " + p(parseFloat(jeu(L).cadre.coins)) + (jeu(L).cadre.ombre ? ", ombre" : "")) +
    ligne("Cadre de l'échiquier, dans les pages", L => "<b>" + uniq(cadres(L)).join(" ou ") + "</b>") +
    ligne("Hauteur des boutons (42,9 pour un bouton de l'appli)", L => "<b>" + dit(bout(L)) + "</b>") +
    ligne("Pages qui dépassent de l'écran", L => debord(L) || "aucune") +
    `<tr><td class="ou">Les 9 autres langues, ${autres.length} pages : barre d'onglets, bouton de langue (haut, hauteur, bord droit), hauteur des boutons, pages qui dépassent</td><td><b>${dit(autres.map(s => s.onglets.y))} | ${dit(autres.map(s => s.onglets.w))} | ${dit(autres.map(s => s.onglets.h))}</b><br><b>${dit(autres.filter(s => s.langue).map(s => s.langue.y))} | ${dit(autres.filter(s => s.langue).map(s => s.langue.h))} | ${dit(autres.filter(s => s.langue).map(s => s.langue.x + s.langue.w))}</b><br><b>${dit(autres.flatMap(s => s.boutons.map(b => b.h)))}</b><br>${autres.filter(s => s.page > s.fenetre).length || "aucune"}</td><td></td><td></td></tr>` + `</table>` +
    `<p class="note">Aucun texte changé. Les onglets sont des liens vers l'appli, écrits avec les mots de l'appli dans chaque langue. Tout l'en-tête reste collé en haut quand la page descend (ta réponse B, planche 22). Le même ordre à toutes les largeurs : le logo, les onglets, les rubriques.</p>`;
  await planche("21-pages-a-lire", "Pages à lire : les onglets, le cadre, les boutons de l'appli", "Ton choix A des planches 5 et 6, avec tes réponses sur les planches 22 et 24, posé dans le vrai site. À gauche l'appli ou la page d'aujourd'hui, à droite la page après.", ins(corps), path.join(__dirname, "planches"), STYLE);
}

async function planche22() {
  /* La hauteur qui reste prise en haut de l'ecran une fois la page descendue : ce qui depasse du haut (top negatif) n'est plus a l'ecran. */
  const V = [["logodefile", "A", "Le logo défile", "Sur téléphone et tablette, la ligne du logo part avec la page. Les onglets et les rubriques restent. Sur ordinateur, tout reste.", { 360: 40, 768: 60, 1280: 0 }],
    ["tout", "B", "Tout reste collé", "Le logo, les onglets et les rubriques restent en haut, à toutes les largeurs.", { 360: 0, 768: 0, 1280: 0 }],
    ["commeappli", "C", "Comme dans l'appli", "L'en-tête est celui de l'appli : le logo et les onglets. Les rubriques passent dessous et partent avec la page, y compris sur ordinateur.", { 360: 0, 768: 0, 1280: 0 }]];
  const h = (k, L) => releve("apres", "tetes", "tete-" + k + "-bas", L);
  const pris = (k, L, moins) => p(Math.round(h(k, L).tete.h - moins[L]));
  const auj = L => p(Math.round(releve("avant", "pages", "ouverture", L).tete.h)), app = L => p(Math.round(releve("apres", "appli", "appli-explorer", L).tete.h));
  let corps = `<h2>Question 1 : qu'est-ce qui reste collé en haut quand la page descend ?</h2><p>Chaque façon est montrée en haut de page puis page descendue. Aujourd'hui, l'en-tête des pages garde ${auj(360)} points en haut d'un téléphone, ${auj(768)} sur tablette, ${auj(1280)} sur ordinateur. Celui de l'appli en garde ${app(360)}, ${app(768)} et ${app(1280)}.</p>`;
  for (const [k, lettre, titre, texte, moins] of V) {
    corps += `<div class="rang">${nom(lettre, titre, texte + " Hauteur gardée en haut de l'écran : " + pris(k, 360, moins) + " points sur téléphone, " + pris(k, 768, moins) + " sur tablette, " + pris(k, 1280, moins) + " sur ordinateur.", "choix")}` + vue("Téléphone, haut de page", await coupe("apres", "tetes", "tete-" + k + "-haut", 360, 0, 640), "f") + vue("Téléphone, page descendue", await coupe("apres", "tetes", "tete-" + k + "-bas", 360, 0, 640), "f") +
      `<div class="pile">` + vue("Ordinateur, haut de page", await coupe("apres", "tetes", "tete-" + k + "-haut", 1280, 0, 236, 90, 1100), "o2 f") + vue("Ordinateur, page descendue", await coupe("apres", "tetes", "tete-" + k + "-bas", 1280, 0, 236, 90, 1100), "o2 f") + `</div></div>`;
  }
  const la = releve("apres", "tetes", "tete-tout-haut", 360), lh = releve("apres", "tetes", "tete-languehaute-haut", 360), ap = releve("apres", "tetes", "tete-appli-haut", 360);
  corps += `<h2>Question 2 : le bouton de langue, sur téléphone</h2><p>Dans l'appli, la ligne du logo fait 28 points de haut. Le bouton de langue des pages en fait ${p(lh.langue.h)} : il pousse la barre d'onglets ${p(lh.onglets.y - ap.onglets.y)} points plus bas que dans l'appli. La zone qui répond au doigt garde 44 points dans les deux cas.</p>` +
    `<div class="rang">${nom("", "Pour repère", "Le haut de l'appli, onglet Explorer. La barre d'onglets est à " + p(ap.onglets.y) + " points du haut.", "rien")}` + vue("L'appli", await coupe("apres", "tetes", "tete-appli-haut", 360, 0, 112)) + `</div>` +
    `<div class="rang">${nom("A", "Bouton plus plat", "Le bouton de langue prend la hauteur du bouton du menu de l'appli (" + p(la.langue.h) + " points). La barre d'onglets est à " + p(la.onglets.y) + " points du haut, comme dans l'appli.", "choix")}` + vue("Page d'ouverture", await coupe("apres", "tetes", "tete-tout-haut", 360, 0, 112)) + `</div>` +
    `<div class="rang">${nom("B", "Bouton d'aujourd'hui", "Le bouton garde ses " + p(lh.langue.h) + " points. La barre d'onglets est à " + p(lh.onglets.y) + " points du haut : elle saute quand on passe de l'appli à une page.", "choix")}` + vue("Page d'ouverture", await coupe("apres", "tetes", "tete-languehaute-haut", 360, 0, 112)) + `</div>`;
  await planche("22-en-tete-qui-reste", "Pages à lire : ce qui reste en haut de l'écran", "La maquette des planches 5 et 6 ne montrait que le haut d'une page sur téléphone. Deux points restent à trancher avant de coder.", ins(corps), path.join(__dirname, "planches"), STYLE + ".vue img{width:270px}.vue.o2 img{width:640px}.vue.f img{-webkit-mask-image:linear-gradient(#000 calc(100% - 44px),transparent);mask-image:linear-gradient(#000 calc(100% - 44px),transparent);outline:0}.nom{width:210px}");
}
/* Planche 24 : la question du bouton de langue seule, en grand (Alexandre, 2026-12-06 : « Montre moi la planche avant que je decide »). */
async function planche24() {
  const la = releve("apres", "tetes", "tete-tout-haut", 360), lh = releve("apres", "tetes", "tete-languehaute-haut", 360), ap = releve("apres", "tetes", "tete-appli-haut", 360);
  const H = 118, trait = y => `<i class="trait" style="top:${y}px"></i>`;
  const grand = async (titre, f2, h2) => `<div class="vue g"><small>${titre}</small><div class="pose"><img src="${await coupe("apres", "tetes", f2, 360, 0, h2 || H)}" alt="">${trait(ap.onglets.y)}</div></div>`;
  const loupe = async (titre, f2, x) => `<div class="vue l"><small>${titre}</small><img src="${await coupe("apres", "tetes", f2, 360, 0, 57, x, 110)}" alt=""></div>`;
  let corps = `<div class="rang">${nom(1, "Le haut de l'écran", "Le trait pointillé marque le haut de la barre d'onglets dans l'appli, à " + p(ap.onglets.y) + " points du haut de l'écran.")}` +
    await grand("L'appli", "tete-appli-haut", 103) + await grand("A, bouton plus plat", "tete-tout-haut") + await grand("B, bouton d'aujourd'hui", "tete-languehaute-haut") + `</div>`;
  corps += `<div class="rang">${nom(2, "Le bouton, grossi", "À gauche le bouton du menu de l'appli, pour repère. Le texte « FR » garde la même taille dans les deux cas.")}` +
    await loupe("L'appli : 28 points de haut", "tete-appli-haut", 250) + await loupe("A : " + p(la.langue.h) + " points de haut", "tete-tout-haut", 250) + await loupe("B : " + p(lh.langue.h) + " points de haut", "tete-languehaute-haut", 250) + `</div>`;
  const C = (a, b, c, d) => `<tr><td class="ou">${a}</td><td>${b}</td><td>${c}</td><td>${d}</td></tr>`;
  corps += `<table><tr><th>Mesuré dans le navigateur, téléphone</th><th>L'appli</th><th>A, bouton plus plat</th><th>B, bouton d'aujourd'hui</th></tr>` +
    C("Hauteur du bouton en haut à droite", "28", "<b>" + p(la.langue.h) + "</b>", p(lh.langue.h)) +
    C("Haut de la barre d'onglets, depuis le haut de l'écran", p(ap.onglets.y), "<b>" + p(la.onglets.y) + "</b>", p(lh.onglets.y) + " (" + p(lh.onglets.y - ap.onglets.y) + " plus bas)") +
    C("Hauteur de l'en-tête", p(ap.tete.h), "<b>" + p(la.tete.h) + "</b>", p(lh.tete.h)) +
    C("Zone qui répond au doigt", "44", "44", "44") + `</table>` +
    `<p class="note">Ta réponse : la même hauteur que le bouton du menu, les deux alignés à droite. Sur tablette et ordinateur le bouton de langue prend donc lui aussi la hauteur du bouton du menu, 44 points.</p>`;
  await planche("24-bouton-de-langue", "Pages à lire, téléphone : le bouton de langue", "La question 2 de la planche 22, seule et en grand. Avec le bouton d'aujourd'hui, la barre d'onglets ne tombe pas au même endroit que dans l'appli.", ins(corps), path.join(__dirname, "planches"), STYLE + ".vue.g img{width:360px}.vue.l img{width:330px}.pose{position:relative}.trait{position:absolute;left:-8px;right:-8px;height:0;border-top:1.5px dashed #E8907A}");
}
/* Planche 25 : les demandes d'Alexandre du 6/12 au soir. Le bouton de langue construit comme le bouton du menu (meme contour, meme hauteur, meme bord droit), et la bulle des onglets qui glisse aussi sur une page a lire. */
async function planche25() {
  const A = L => releve("apres", "appli", "appli-explorer", L).menu, P = L => releve("apres", "pages", "ouverture", L).langue, V = L => releve("avant", "pages", "ouverture", L).langue;
  /* Gros plans : 84 points de large sur telephone (capture a 2 pixels par point), 150 sur ordinateur (1 pixel par point), pour un grain voisin. Sur ordinateur le cadrage commence dans le vide qui precede « Lexique », aucun mot n'est coupe. */
  const loupe = async (titre, quand, g, f2, L, x, y, h, l) => `<div class="vue l"><small>${titre}</small><img src="${await coupe(quand, g, f2, L, y, h, x, l)}" alt=""></div>`;
  let corps = `<div class="rang">${nom(1, "Téléphone, grossi", "À gauche le bouton du menu de l'appli. Le bouton de langue des pages avait un cadre, un vide, puis une pastille pleine : il n'a plus qu'un filet, celui du bouton du menu.")}` +
    await loupe("L'appli, le menu", "apres", "appli", "appli-explorer", 360, 276, 0, 57, 84) + await loupe("Pages, aujourd'hui", "avant", "pages", "ouverture", 360, 276, 0, 57, 84) + await loupe("Pages, après", "apres", "pages", "ouverture", 360, 276, 0, 57, 84) + `</div>`;
  corps += `<div class="rang">${nom(2, "Ordinateur, grossi", "Même chose : 44 points de haut, le même filet, les mêmes coins, le même bord droit.")}` +
    await loupe("L'appli, le menu", "apres", "appli", "appli-explorer", 1280, 1048, 16, 68, 150) + await loupe("Pages, aujourd'hui", "avant", "pages", "ouverture", 1280, 1048, 16, 68, 150) + await loupe("Pages, après", "apres", "pages", "ouverture", 1280, 1048, 16, 68, 150) + `</div>`;
  const C = (a, b, c, d) => `<tr><td class="ou">${a}</td><td>${b}</td><td>${c}</td><td>${d}</td></tr>`;
  const un = (b, g) => { const t = "haut " + p(b.y) + " | hauteur " + p(b.h) + " | bord droit " + p(b.x + b.w) + " | filet " + p(parseFloat(b.bord)) + " | coins " + p(parseFloat(b.coins)); return g ? "<b>" + t + "</b>" : t; };
  corps += `<table><tr><th>Mesuré dans le navigateur</th><th>L'appli, bouton du menu</th><th>Pages, aujourd'hui</th><th>Pages, après</th></tr>` +
    [[360, "Téléphone"], [768, "Tablette"], [1280, "Ordinateur"]].map(([L, n]) => C(n, un(A(L)), un(V(L)), un(P(L), 1))).join("") +
    C("Couleur du filet et du fond", "filet gris clair, fond de la page", V(360).bord === A(360).bord && V(360).fond === A(360).fond ? "les mêmes, avec une pastille pleine dedans" : V(360).bord + ", " + V(360).fond, [360, 768, 1280].every(L => P(L).bord === A(L).bord && P(L).fond === A(L).fond && P(L).marge === A(L).marge) ? "<b>les mêmes, sans pastille</b>" : "<b>DIFFERENT : " + P(360).bord + ", " + P(360).fond + "</b>") + `</table>`;
  corps += `<div class="rang">${nom(3, "La bulle glisse", "Sur une page à lire, un toucher sur « Jouer » : la bulle glisse d'« Explorer » à « Jouer » avec le même mouvement que dans l'appli, puis l'appli s'ouvre, la barre au même endroit et « Jouer » allumé.")}` +
    vue("Avant le toucher", await coupe("apres", "glisse", "glisse-repos", 360, 0, 104)) + vue("Juste après, avant que l'appli s'ouvre", await coupe("apres", "glisse", "glisse-jouer", 360, 0, 104)) + `</div>`;
  /* Le mouvement et la place de la bulle : mesures de mesure_bulle.js (vrai navigateur, transitions reelles). */
  const B = JSON.parse(fs.readFileSync(path.join(CAP, "lot5-bulle.json"), "utf8"));
  const C3 = (a, b, c) => `<tr><td class="ou">${a}</td><td>${b}</td><td>${c}</td></tr>`;
  const sec = ms => String(Math.round(ms / 10) / 100).replace(".", ",") + " s";
  const tr = (L, k) => { const t = B.trajets[L][k]; return "de " + p(t.depart) + " à " + p(t.fin) + " (elle dépasse jusqu'à " + p(t.loin) + ", puis revient) | posée en " + sec(t.pose); };
  const allure = t => sec(parseFloat(t.duree) * 1000) + ", courbe « ressort » : " + t.courbe.replace("cubic-bezier", "").replace(/[()]/g, "").replace(/\./g, ",").replace(/,\s/g, " | ");
  const barre = r => r && r.barre ? r.barre.map(p).join(" | ") : "absente";
  corps += `<table><tr><th>Le mouvement d'« Explorer » à « Jouer », mesuré image par image</th><th>Dans l'appli</th><th>Sur une page à lire</th></tr>` +
    [[360, "Téléphone"], [1280, "Ordinateur"]].filter(x => B.trajets[x[0]]).map(x => C3(x[1] + " : place de la bulle depuis la gauche", tr(x[0], "appli"), "<b>" + tr(x[0], "page") + "</b>")).join("") +
    C3("Durée et courbe du mouvement", allure(B.trajets[360].appli), "<b>" + allure(B.trajets[360].page) + "</b>") +
    C3("La barre d'onglets, téléphone : depuis la gauche, depuis le haut, largeur, hauteur", barre(B.trajets[360].apres) + " (à l'arrivée, « " + B.trajets[360].apres.allume + " » allumé)", "<b>" + barre(B.trajets[360].avant) + "</b> (avant le toucher)") +
    C3("Retour par « page précédente »", "", "« " + B.trajets[360].retour.allume + " » de nouveau allumé") + `</table>`;
  /* Avant : mesure du 2026-12-06 sur le site d'avant la correction (240 mesures, meme outil). */
  const vide = (L, ou) => { const v = B.vides[L + " " + ou] || {}; return ["haut", "bas", "gauche", "droite"].filter(k => v[k]).map(k => k + " " + v[k].map(p).join(" ou ")).join(" | "); };
  corps += `<div class="rang">${nom(4, "La bulle épouse son onglet", "La bulle était posée au point entier, alors qu'un onglet mesure par exemple 62,3 sur 35,4. Elle s'écartait donc un peu de son onglet. Elle est maintenant posée sur le rectangle exact, dans l'appli comme sur les pages.")}` + `<table class="cote"><tr><th>${B.mesures} mesures : ${B.langues.length} langues, ${B.largeurs.length} largeurs, une page à lire et chaque onglet de l'appli</th><th>Avant</th><th>Après</th></tr>` +
    C3("Plus grand écart entre la bulle et son onglet", "1 point (en allemand, à droite)", "<b>" + p(B.pire) + "</b>") +
    C3("Vide autour de la bulle, téléphone, dans l'appli", "haut 5 | bas 5,4 | gauche 5 | droite 5", "<b>" + vide(360, "appli") + "</b>") +
    C3("Vide autour de la bulle, téléphone, sur les pages", "haut 5 | bas 5,4 | droite 5, ou 4 en allemand", "<b>" + vide(360, "page") + "</b>") +
    C3("Vide autour de la bulle, ordinateur, appli et pages", "haut 5 | bas 5,1 | gauche 5 | droite 5", "<b>" + vide(1280, "appli") + "</b>") + `</table></div>` +
    `<p class="note">Si le téléphone demande moins de mouvement, la bulle ne glisse pas et l'appli s'ouvre tout de suite. Sur une page, l'appli s'ouvre 0,2 seconde après le toucher : la bulle est alors arrivée, elle finit de se poser pendant le chargement.</p>`;
  await planche("25-bouton-de-langue-et-bulle", "Pages à lire : même contour que le menu, et la bulle qui glisse", "Tes deux demandes : le bouton de langue avec la même épaisseur de contour et la même hauteur que le bouton du menu, et la bulle des onglets qui glisse aussi depuis une page à lire.", ins(corps), path.join(__dirname, "planches"), STYLE + ".vue img{width:360px}.vue.l img{width:300px}table.cote{margin:0}");
}
/* Planche 26 : trois boutons sur telephone (Alexandre, 2026-12-06 : « Montre avant qu'on valide »). Les deux rangements dans les dix langues, sur les deux sortes de pages qui ont trois boutons a la suite. Captures : scenes « trois- », dossier lot5-boutons. */
async function planche26() {
  const D = path.join(CAP, "lot5-boutons", "trois");
  const LANGUES = [["fr", "Français"], ["en", "Anglais"], ["es", "Espagnol"], ["pt", "Portugais"], ["de", "Allemand"], ["ru", "Russe"], ["it", "Italien"], ["tr", "Turc"], ["pl", "Polonais"], ["id", "Indonésien"]];
  const lit = (k, v, l) => JSON.parse(fs.readFileSync(path.join(D, "trois-" + k + "-" + v + "_" + l + "_360.json"), "utf8")).scene;
  const groupe = s => s.boutons.filter(b => /ctas/.test(b.groupe));
  const rangs = s => { const g = groupe(s), ys = [...new Set(g.map(b => Math.round(b.y)))]; return ys.map(y => g.filter(b => Math.round(b.y) === y).length); };
  const dit = r => r.length === 3 ? "trois lignes" : r[0] === 1 ? "un, puis deux" : "deux, puis un";
  const vueB = async (k, v, l, titre) => {
    const s = lit(k, v, l), g = groupe(s), y0 = Math.min(...g.map(b => b.y)) - 10, h = Math.max(...g.map(b => b.y + b.h)) - y0 + 10;
    const src = path.join(D, "trois-" + k + "-" + v + "_" + l + "_360.png"), dest = path.join(CAP, "lot5-coupes", ["trois", k, v, l].join("-") + ".png");
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    await sharp(src).extract({ left: 0, top: Math.round(y0 * 2), width: 720, height: Math.round(h * 2) }).toFile(dest);
    return vue(titre, url.pathToFileURL(dest).href);
  };
  let corps = "", compte = { "trois lignes": 0, "un, puis deux": 0, "deux, puis un": 0 }, faux = 0;
  for (const [l, nomL] of LANGUES) {
    const ro = rangs(lit("ouverture", "avant", l)), rl = rangs(lit("lexique", "avant", l));
    compte[dit(ro)]++; compte[dit(rl)]++;
    for (const k of ["ouverture", "lexique"]) if (rangs(lit(k, "ligne", l)).length !== 3 || lit(k, "ligne", l).page > lit(k, "ligne", l).fenetre || lit(k, "avant", l).page > lit(k, "avant", l).fenetre) faux++;
    corps += `<div class="rang">${nom(nomL.slice(0, 2).toUpperCase() === "FR" ? "FR" : l.toUpperCase(), nomL, "Comme avant : " + dit(ro) + " sur la page d'ouverture, " + dit(rl) + " sur la page du lexique.")}` +
      await vueB("ouverture", "avant", l, "B, ouverture : " + dit(ro)) + await vueB("ouverture", "ligne", l, "A, ouverture : un par ligne") +
      await vueB("lexique", "avant", l, "B, lexique : " + dit(rl)) + await vueB("lexique", "ligne", l, "A, lexique : un par ligne") + `</div>`;
  }
  const C3 = (a, b, c) => `<tr><td class="ou">${a}</td><td>${b}</td><td>${c}</td></tr>`;
  corps += `<table><tr><th>20 groupes de trois boutons : 10 langues, 2 sortes de pages, téléphone de 360 points</th><th>B, comme avant</th><th>A, un par ligne</th></tr>` +
    C3("Trois lignes", compte["trois lignes"], "<b>20</b>") +
    C3("Un bouton seul, puis deux côte à côte", compte["un, puis deux"], "<b>0</b>") +
    C3("Deux côte à côte, puis un bouton seul", compte["deux, puis un"], "<b>0</b>") +
    C3("Hauteur des boutons", "42,9", "<b>42,9</b>") +
    C3("Pages qui dépassent de l'écran", "aucune", faux ? "<b>ERREUR : " + faux + "</b>" : "<b>aucune</b>") + `</table>` +
    `<p class="note">Seules les pages d'une ouverture et d'un mot du lexique ont trois boutons à la suite. Deux boutons restent côte à côte quand ils tiennent (page d'une finale, planche 21). Sur tablette et ordinateur rien ne change : les boutons se suivent sur la ligne.</p>`;
  await planche("26-trois-boutons", "Pages à lire, téléphone : trois boutons à la suite", "A : un bouton par ligne, dans toutes les langues (ce qui est codé). B : comme avant, chaque bouton garde sa largeur et deux se mettent côte à côte quand les mots sont assez courts. Avec B, le rangement change d'une langue à l'autre et d'une page à l'autre.", ins(corps), path.join(__dirname, "planches"), STYLE + ".vue img{width:270px}.nom{width:200px}.lettre{font-size:15px!important;min-width:34px}");
}
(async () => { if (quelle === "26") await planche26(); else if (quelle === "21") await planche21(); else if (quelle === "24") await planche24(); else if (quelle === "25") await planche25(); else await planche22(); })();
