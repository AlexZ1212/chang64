/* Verification automatique de chang64.
   Lancement : node tests/check_a_toi.js

   Refonte UI, lot 1 « A toi » (2026-12-06). Le message sous l'echiquier
   (« A toi de jouer. ») avait deux presentations et, en francais, en allemand
   et en anglais, deux formules. Choix d'Alexandre du 6/12 :
   - une seule formule par langue, dans toutes les phrases qui disent que
     c'est au joueur de jouer ;
   - une seule boite : 42 points de haut partout (la boite resserree des
     exercices sur telephone est retiree), l'elephant devant le texte sur
     tous les ecrans.
   Ce test lit les dictionnaires et le style de la page construite.

   Lot 7 « cadres » (2026-12-06). Sur un telephone de 360, la boite faisait
   310, 318 ou 334 de large selon l'ecran. Alexandre : « le cadre d'un bloc
   dans apprendre doit avoir la meme largeur que le bloc de la feuille de
   partie ». Un bloc va donc partout de 25 a 335 : 8 de marge de page, 1 de
   filet et 16 de marge interieure dans un panneau ; dans la lecon, qui est
   une fenetre de la largeur des cartes (8/12 : elle allait d'un bord a
   l'autre et ses coins etaient manges par le haut du telephone), 8 de page,
   1 de filet, 12 de marge et 4 de retrait.
   Sur ordinateur (planche 31, choix B d'Alexandre : « Il faut que tout soit
   coherent entre les differents menus ») : tout le contenu prend la largeur
   de la barre d'onglets, 1080, dans l'application comme dans les pages a
   lire, et commence au meme bord qu'elle. Il n'y a plus de colonne etroite
   centree (860 dans l'application, 880 dans les pages a lire) ; un bloc plus
   etroit que la page (le calendrier, l'arene d'un tournoi) se place au milieu
   de la bande de la barre (planche 33, « ca doit etre centre »).
   La largeur reelle a l'ecran se mesure avec design/refonte-ui/lots/7-cadres
   (scenes.js, scenes-alignement.js, planche.js). */
const fs = require("fs"), path = require("path");
const SRC = path.join(__dirname, "..");
let ok = 0, ko = 0;
const T = (n, c, d) => { if (c) { ok++; console.log("  OK   " + n); } else { ko++; console.log("  FAIL " + n + (d ? "  -> " + d : "")); } };

const FORMULE = { en: "Your move", fr: "À toi de jouer", es: "Te toca", pt: "Sua vez", de: "Du bist am Zug", ru: "Твой ход", it: "Tocca a te", tr: "Sıra sende", pl: "Twój ruch", id: "Giliranmu" };
/* Les phrases du message qui disent « a toi » : la cle anglaise commence par
   la formule, la traduction aussi. */
const PHRASES = ["Your move.", "Your move. {hint}", "Your move. {n} moves left.", "Your move, then send the link.",
  "Your move. White to play.", "Your move. Black to play.", "Your move. Find the next move of the idea."];
/* Les phrases a variantes (ton) : celles qui parlent du tour du joueur le
   font avec la formule ; les autres n'en parlent pas (« Juste. Continue. »). */
const VARIANTES = ["Move taken back. Your turn.", "Correct. Your move.", "Check. Your move."];
/* L'autre facon de le dire, qui ne doit plus revenir dans ces phrases. */
const AUTRE = {
  en: /your turn/i, fr: /à toi(?! de jouer)/i, es: /tu turno/i, pt: /é a sua vez|você joga/i, de: /du bist dran/i,
  ru: /твоя очередь/i, it: /il tuo turno/i, tr: /senin sıran|hamle sende/i, pl: /twoja kolej/i, id: /giliran kamu|giliran anda/i
};
const TON_EN = JSON.parse(fs.readFileSync(path.join(SRC, "ton_en.json"), "utf8"));
const dico = l => l === "en" ? null : require(path.join(SRC, "langues", l, "app.js"));
const valeurs = (l, k) => { const D = dico(l); const v = D ? D[k] : (TON_EN[k] || k); return v == null ? [] : [].concat(v); };
const debut = (v, f) => v.toLowerCase().startsWith(f.toLowerCase());

console.log("\n--- Une seule formule par langue ---");
for (const l of Object.keys(FORMULE)) {
  const f = FORMULE[l], faux = [];
  for (const k of PHRASES) {
    const V = valeurs(l, k);
    if (!V.length) faux.push(k + " : absente");
    for (const v of V) if (!debut(v, f)) faux.push(k + " : « " + v + " »");
  }
  T(l + " : les " + PHRASES.length + " phrases commencent par « " + f + " »", !faux.length, faux.join(" | "));
  const autres = [];
  let avec = 0;
  for (const k of VARIANTES) for (const v of valeurs(l, k)) {
    if (AUTRE[l].test(v)) autres.push("« " + v + " »");
    if (v.toLowerCase().includes(f.toLowerCase())) avec++;
  }
  T(l + " : aucune variante ne le dit autrement", !autres.length, autres.join(" | "));
  T(l + " : des variantes portent la formule", avec >= 2, String(avec));
}

console.log("\n--- Les cles du programme existent ---");
{
  const prog = ["ui.js", "ui2.js", "ui3.js", "corr.js", "direct_ecran.js", "analyser_erreurs.js", "ouvertures_ecran.js", "finales_jouables.js", "sprint.js"]
    .filter(f => fs.existsSync(path.join(SRC, f))).map(f => fs.readFileSync(path.join(SRC, f), "utf8")).join("\n");
  T("l'ancienne phrase de la lecon n'est plus appelee", !prog.includes("Your turn: play the next move of the idea."));
  T("la phrase de la lecon est appelee par sa nouvelle cle", prog.includes('"Your move. Find the next move of the idea."'));
  const restes = Object.keys(FORMULE).filter(l => l !== "en" && "Your turn: play the next move of the idea." in dico(l));
  T("aucun dictionnaire ne garde l'ancienne cle", !restes.length, restes.join(" "));
}

console.log("\n--- Une seule boite ---");
{
  const page = require("./outils/page_langue.js").lire(path.join(SRC, "site", "index.html"));
  const css = [...page.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map(m => m[1]).join("\n");
  const regles = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(m => [m[1].trim(), m[2]]);
  const base = regles.filter(r => r[0] === ".status");
  T("une seule regle .status", base.length === 1, String(base.length));
  const corps = base.length ? base[0][1] : "";
  T("42 points de haut au moins", /min-height:42px/.test(corps), corps);
  T("marges interieures de 9 et 12 points", /padding:9px 12px/.test(corps), corps);
  T("texte de 13,5 points", /font-size:13\.5px/.test(corps), corps);
  const el = regles.filter(r => /::before$/.test(r[0]) && /signe|mask/.test(r[1]) && /status/i.test(r[0]));
  T("l'elephant est pose sur toute boite de message non vide", el.length === 1 && el[0][0] === ".status:not(:empty):not(.direct-nulle)::before", el.map(r => r[0]).join(" | "));
  T("l'elephant : 30 sur 23 points, 10 points avant le texte", el.length === 1 && /width:30px;height:23px;margin-right:10px/.test(el[0][1]), el.length ? el[0][1].slice(0, 160) : "");
  /* Aucune regle ne refait la boite d'un ecran : ni hauteur, ni marges
     interieures, ni taille du texte. Seule exception, le Chang Sprint, dont
     l'ecran a sa presentation propre validee le 2/12 (sprint.js). */
  const touche = /(^|;)\s*(min-height|height|padding|padding-inline|padding-block|font-size|line-height|border-left|border-radius)\s*:/;
  const boite = /(\.status(?![\w-])|#(status|exStatus|egStatus|debutStatus|directStatus|amiStatus|ouvStatut)(?![\w-]))(?!\s*[+~>]|\s+\S|::?[\w-]+\s*\S)/;
  const ecarts = regles.filter(r => r[0].split(",").some(s => {
    s = s.trim();
    if (s === ".status" || /\.direct-nulle/.test(s) || /data-entrainement="sprint"/.test(s)) return false;
    /* La regle vise la boite elle-meme (dernier element du selecteur). */
    return /(\.status|#(status|exStatus|egStatus|debutStatus|directStatus|amiStatus|ouvStatut))(\.[\w-]+|:not\([^)]*\))*$/.test(s);
  }) && touche.test(r[1]));
  T("aucun ecran ne refait la boite (hauteur, marges, taille du texte)", !ecarts.length, ecarts.map(r => r[0] + "{" + r[1] + "}").join(" | ").slice(0, 400));
  void boite;
  T("la boite resserree des exercices sur telephone est retiree", !/#pane-puzzles \.status[^{]*\{[^}]*min-height:0/.test(css));
}

console.log("\n--- La meme largeur partout (lot 7 « cadres ») ---");
{
  const page = require("./outils/page_langue.js").lire(path.join(SRC, "site", "index.html"));
  const css = [...page.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map(m => m[1]).join("\n");
  const regles = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(m => [m[1].replace(/\/\*[\s\S]*?\*\//g, "").trim(), m[2]]);
  const cran = {}; for (const m of css.matchAll(/--s([1-5]):(\d+)px/g)) cran["var(--s" + m[1] + ")"] = +m[2];
  const px = v => v in cran ? cran[v] : /^-?[\d.]+px$/.test(v) ? parseFloat(v) : v === "0" ? 0 : NaN;
  /* Les quatre cotes d'une declaration padding ou margin : haut, droite, bas, gauche. */
  const cotes = (corps, quoi) => { const m = new RegExp("(?:^|;)\\s*" + quoi + "\\s*:\\s*([^;]+)").exec(corps); if (!m) return null;
    const v = m[1].trim().split(/\s+/).map(px); return v.length === 1 ? [v[0], v[0], v[0], v[0]] : v.length === 2 ? [v[0], v[1], v[0], v[1]] : v.length === 3 ? [v[0], v[1], v[2], v[1]] : v; };
  const seule = sel => regles.filter(r => r[0] === sel);

  const panneau = seule(".panel").filter(r => /padding/.test(r[1]));
  const mp = panneau.length === 1 ? cotes(panneau[0][1], "padding") : null;
  T("un panneau a 16 de marge interieure", !!mp && mp[1] === 16 && mp[3] === 16, panneau.map(r => r[1]).join(" | "));
  /* Toute regle qui refait la marge d'un panneau garde 16 a gauche et a droite. */
  const refaites = regles.filter(r => r[0] !== ".panel" && r[0].split(",").some(s => /\.panel$/.test(s.trim())) && /(^|;)\s*padding\s*:/.test(r[1]));
  const fausses = refaites.filter(r => { const c = cotes(r[1], "padding"); return !c || c[1] !== 16 || c[3] !== 16; });
  T("les panneaux de Resoudre et des ouvertures sont resserres en haut et en bas seulement", refaites.length >= 2 && refaites.every(r => /#pane-puzzles \.panel/.test(r[0]) && /#pane-ouvertures \.panel/.test(r[0])), refaites.map(r => r[0]).join(" | "));
  T("aucune regle ne change la marge de gauche ou de droite d'un panneau", !fausses.length, fausses.map(r => r[0] + "{" + r[1] + "}").join(" | ").slice(0, 300));
  T("ni par padding-left, padding-right ou padding-inline", !regles.some(r => r[0].split(",").some(s => /\.panel$/.test(s.trim())) && /(^|;)\s*padding-(left|right|inline)\s*:/.test(r[1])));

  /* Le bord gauche d'un bloc : dans un panneau, puis dans la lecon. */
  const corpsPage = regles.filter(r => r[0] === "body" && /padding-left:8px;padding-right:8px/.test(r[1]));
  T("sur telephone la page a 8 de marge", corpsPage.length === 1, String(corpsPage.length));
  const filet = panneau.length === 1 && /border:1px solid/.test(panneau[0][1]) ? 1 : NaN;
  const dansPanneau = 8 + filet + (mp ? mp[3] : NaN);
  T("un bloc de panneau commence a 25 du bord", dansPanneau === 25, String(dansPanneau));
  const fenetre = regles.filter(r => r[0] === '#appLayout[data-mode="debut"]' && /margin:/.test(r[1]) && /border:1px solid/.test(r[1]));
  const texte = seule('#appLayout[data-mode="debut"] .panel.debut');
  const mf = fenetre.length === 1 ? cotes(fenetre[0][1], "margin") : null, pf = fenetre.length === 1 ? cotes(fenetre[0][1], "padding") : null, pt = texte.length === 1 ? cotes(texte[0][1], "padding") : null;
  T("la lecon : une fenetre de la largeur des cartes, pas d'un bord a l'autre", !!mf && mf.every(v => v === 0), fenetre.map(r => r[1]).join(" | ").slice(0, 200));
  const dansLecon = mf && pf && pt ? 8 + mf[3] + 1 + pf[3] + pt[3] : NaN;
  T("un bloc de la lecon commence a 25 du bord, comme dans un panneau", dansLecon === 25 && !!pt && pt[1] === pt[3] && pt[0] === 0 && pt[2] === 0, String(dansLecon));

  /* Ordinateur : tout le contenu a la largeur de la barre d'onglets, et commence a son bord gauche. */
  const largeurDe = sel => { const r = seule(sel).filter(x => /(?:^|;)\s*max-width:/.test(x[1])); return r.length === 1 ? (/(?:^|;)\s*max-width:([^;]+)/.exec(r[0][1]) || [])[1] : r.length + " regles"; };
  T("la colonne du site fait 1080", largeurDe(".wrap") === "1080px", largeurDe(".wrap"));
  T("plus de colonne etroite : la variable a disparu", !/--col-lire/.test(css));
  const solo = seule(".layout.solo");
  T("ecrans sans echiquier : toute la largeur du site, sans centrage", solo.length === 1 && !/max-width|margin/.test(solo[0][1]), solo.map(r => r[1]).join(" | "));
  const retrecit = regles.filter(r => r[0].split(",").some(x => /\.layout\.solo(?:[:.\[][^ ]*)?$/.test(x.trim())) && /max-width/.test(r[1]));
  T("aucune regle ne retrecit ces ecrans", !retrecit.length, retrecit.map(r => r[0] + "{" + r[1] + "}").join(" | ").slice(0, 300));
  T("Apprendre : toute la largeur du site", !regles.some(r => r[0].split(",").map(x => x.trim()).includes("#pane-apprendre") && /max-width|margin-inline|margin-left/.test(r[1])));
  /* Un bloc plus etroit que la page se place au milieu de la bande de la barre d'onglets
     (Alexandre, planche 32 : « ca doit etre centre ») : marges gauche et droite « auto ». */
  for (const [nom, sel, large] of [["le calendrier", "#pane-calendar .panel", "420px"], ["l'arene d'un tournoi", ".tn-arene", "560px"], ["l'avertissement de stockage", ".storagewarn", "640px"]]) {
    const r = seule(sel).filter(x => /max-width/.test(x[1])), mm = r.length === 1 ? /(?:^|;)\s*margin\s*:\s*([^;]+)/.exec(r[0][1]) : null;
    const v = mm ? mm[1].trim().split(/\s+/) : [], droite = v.length === 1 ? v[0] : v[1], gauche = v.length === 4 ? v[3] : droite;
    T(nom + " : " + large + " au plus, au milieu", r.length === 1 && largeurDe(sel) === large && gauche === "auto" && droite === "auto" && !/margin-(left|right|inline)/.test(r[0][1]), r.map(x => x[1]).join(" | ").slice(0, 160));
  }
  T("ces trois blocs n'ont qu'une regle de marge", !regles.some(r => /(^|,)\s*(#pane-calendar \.panel|\.tn-arene|\.storagewarn)\s*(,|$)/.test(r[0]) && /margin/.test(r[1]) && !/max-width/.test(r[1])));
  /* Les pages a lire : leur feuille de style est ecrite par build_site.js. */
  {
    const lire = fs.readFileSync(path.join(SRC, "site", "fr", "ouvertures", "index.html"), "utf8");
    const cssLire = [...lire.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map(m => m[1]).join("\n");
    const rl = [...cssLire.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(m => [m[1].replace(/\/\*[\s\S]*?\*\//g, "").trim(), m[2]]);
    const lw = sel => rl.filter(r => r[0] === sel && /max-width/.test(r[1])).map(r => (/max-width:([^;]+)/.exec(r[1]) || [])[1]);
    T("pages a lire : le contenu a la largeur de la barre, 1080", lw(".wrap").join() === "1080px" && lw(".tete").join() === "1080px", lw(".wrap").join() + " et " + lw(".tete").join());
    T("pages a lire : plus de colonne de 880", !/max-width:880px/.test(cssLire));
    T("pages a lire : les paragraphes gardent des lignes courtes", rl.some(r => r[0].split(",").map(x => x.trim()).includes("p") && /max-width:66ch/.test(r[1])));
  }
  /* Le menu de Resoudre : ses huit cartes sur deux colonnes, le picto a gauche (planche 29). */
  const grille = seule("#solveMenu").filter(r => /grid-template-columns/.test(r[1]));
  T("ses cartes restent sur deux colonnes", grille.some(r => /grid-template-columns:repeat\(2,1fr\)/.test(r[1])), grille.map(r => r[1]).join(" | "));

  /* « Par motif » : ses tuiles restent sur trois colonnes (neuf motifs, trois mats), dites en clair sur
     ordinateur ou l'ecran fait 1080 ; en dessous de 861, la largeur minimale d'une tuile les donne. */
  const motifsOrdi = [...css.matchAll(/@media ?\(min-width:861px\) ?\{ ?#solveMotifsScreen \.motif-grille ?\{([^}]*)\}/g)].map(m => m[1]);
  T("« Par motif » : trois colonnes sur ordinateur", motifsOrdi.length === 1 && /^grid-template-columns:repeat\(3,1fr\)$/.test(motifsOrdi[0].trim()), motifsOrdi.join(" | "));
  const tuiles = seule("#solveMotifsScreen .motif-grille").filter(r => /minmax/.test(r[1])), mini = tuiles.length === 1 ? +(/minmax\(min\(100%,(\d+)px\),1fr\)/.exec(tuiles[0][1]) || [])[1] : NaN;
  const grilleBase = seule(".motif-grille"), pas = grilleBase.length === 1 && /gap:var\(--s2\)/.test(grilleBase[0][1]) ? cran["var(--s2)"] : NaN;
  const dedans = 860 - 2 * (filet + (mp ? mp[3] : NaN)), colonnes = Math.floor((dedans + pas) / (mini + pas));
  T("« Par motif » garde trois colonnes a 860 de large, juste sous la regle d'ordinateur", colonnes === 3, colonnes + " colonnes, tuile de " + mini + " au moins dans " + dedans);

  /* L'enonce d'un exercice sur telephone : l'espacement des titres de panneau, pour que
     « Les Blancs jouent et gagnent du materiel. » tienne sur une ligne dans un bloc de 310. */
  const enonce = seule("#pane-puzzles .quest"), titre = regles.filter(r => r[0].split(",").map(s => s.trim()).includes(".panel h2"));
  const esp = c => (/(?:^|;)\s*letter-spacing:([^;]+)/.exec(c) || [])[1];
  T("l'enonce d'un exercice a l'espacement des titres de panneau", enonce.length === 1 && titre.length >= 1 && !!esp(enonce[0][1]) && titre.some(r => esp(r[1]) === esp(enonce[0][1])), enonce.map(r => r[1]).join(" | "));

  /* Le bandeau du duel, sur telephone : ses marges et son ecart rendent les 8 que le bloc a
     perdus, son titre garde la place qu'il avait (deux textes sur une ligne en francais). */
  const bandeau = seule(".duel-bandeau"), bandeauTel = seule("#pane-puzzles .duel-bandeau");
  const pb = bandeau.length === 1 ? cotes(bandeau[0][1], "padding") : null, pbt = bandeauTel.length === 1 ? cotes(bandeauTel[0][1], "padding") : null;
  const eb = bandeau.length === 1 ? +(/(?:^|;)\s*gap:\d+px (\d+)px/.exec(bandeau[0][1]) || [])[1] : NaN, ebt = bandeauTel.length === 1 ? +(/(?:^|;)\s*column-gap:(\d+)px/.exec(bandeauTel[0][1]) || [])[1] : NaN;
  const avantLot = pb ? pb[1] + pb[3] + eb : NaN, apresLot = pbt ? pbt[1] + pbt[3] + ebt : NaN;
  T("le bandeau du duel rend les 8 que le bloc a perdus sur telephone", avantLot - apresLot === 8, avantLot + " puis " + apresLot);

  /* Le « i » d'un petit titre ne tombe jamais seul a la ligne : sa marge de droite annule sa
     place (sa largeur et son ecart), et le titre garde cette place en reserve a droite. */
  const aide = seule(".info-tip"), colle = seule(".eyebrow>.info-tip"), reserve = seule(".eyebrow:has(>.info-tip)");
  const place = aide.length === 1 ? +(/(?:^|;)\s*width:(\d+)px/.exec(aide[0][1]) || [])[1] + +(/(?:^|;)\s*margin-left:(\d+)px/.exec(aide[0][1]) || [])[1] : NaN;
  T("le « i » d'un petit titre reste colle a son dernier mot", place === 30 && colle.length === 1 && colle[0][1].trim() === "margin-right:-" + place + "px" && reserve.length === 1 && reserve[0][1].trim() === "padding-right:" + place + "px",
    place + " | " + colle.map(r => r[1]).join(" ") + " | " + reserve.map(r => r[1]).join(" "));

  /* La barre des coups : le voile de defilement rend sa largeur et l'ecart entre deux coups. */
  const barre = seule(".navscroll"), voile = seule(".navscroll::before,.navscroll::after"), av = seule(".navscroll::before"), ap2 = seule(".navscroll::after");
  const ecart = barre.length === 1 ? (/(?:^|;)\s*gap:(\d+)px/.exec(barre[0][1]) || [])[1] : null, large = voile.length === 1 ? (/(?:^|;)\s*width:(\d+)px/.exec(voile[0][1]) || [])[1] : null;
  const rendu = "-" + (+ecart + +large) + "px";
  T("barre des coups : le premier et le dernier coup a la marge de la barre", !!ecart && !!large && av.length === 1 && ap2.length === 1 && av[0][1].includes("margin-right:" + rendu) && ap2[0][1].includes("margin-left:" + rendu), rendu);

  const N = JSON.parse(fs.readFileSync(path.join(SRC, "nouveautes.json"), "utf8"));
  const e = N.find(x => x.fr && x.fr[0] === "Des blocs de la même largeur");
  T("la nouveaute des cadres est annoncee dans les 10 langues", !!e && Object.keys(FORMULE).every(l => Array.isArray(e[l]) && e[l].length === 2 && e[l][0] && e[l][1]));
}

console.log("\n--- La nouveaute est annoncee dans les 10 langues ---");
{
  const N = JSON.parse(fs.readFileSync(path.join(SRC, "nouveautes.json"), "utf8"));
  const e = N.find(x => x.fr && /À toi de jouer/.test(x.fr[0]));
  T("une entree « A toi de jouer »", !!e);
  const manque = Object.keys(FORMULE).filter(l => !e || !e[l] || !e[l][0].includes(FORMULE[l]));
  T("son titre porte la formule de chaque langue", !manque.length, manque.join(" "));
}

console.log("\n=== " + ok + " OK, " + ko + " FAIL ===");
process.exit(ko ? 1 : 0);
