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
   Ce test lit les dictionnaires et le style de la page construite. La largeur
   de la boite (310, 318 ou 334 points selon le cadre) attend le lot des
   cadres : elle n'est pas controlee ici. */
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

console.log("\n--- La nouveaute est annoncee dans les 10 langues ---");
{
  const N = JSON.parse(fs.readFileSync(path.join(SRC, "nouveautes.json"), "utf8"));
  const e = N.find(x => x.fr && /À toi de jouer/.test(x.fr[0]));
  T("une entree « A toi de jouer »", !!e);
  const manque = Object.keys(FORMULE).filter(l => !e || !e[l] || !e[l][0].includes(FORMULE[l]));
  T("son titre porte la formule de chaque langue", !manque.length, manque.join(" "));
}

console.log("\n" + ok + " verification(s) reussie(s), " + ko + " en echec");
process.exit(ko ? 1 : 0);
