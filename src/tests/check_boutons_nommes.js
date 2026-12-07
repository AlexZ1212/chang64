/* Verification automatique de chang64.
   Lancement : node tests/check_boutons_nommes.js

   Boutons sans nom (2026-12-07). WAVE (wave.webaim.org) relevait 4 erreurs
   « Empty button » sur https://chang64.com/fr/ : quatre boutons caches que le
   programme remplit plus tard (interrupteur et « Voir comment » des
   notifications, cartes du tournoi du week-end et du tournoi de classe)
   etaient vides dans la page. Un lecteur d'ecran, comme WAVE, lit la page
   telle qu'elle arrive : chaque bouton doit y porter un nom, dans les 10
   langues. Ce test lit la page construite de chaque langue, sans executer
   le programme. */
const fs = require("fs"), path = require("path");
const { JSDOM } = require("jsdom");
const SRC = path.join(__dirname, "..");
const lire = require("./outils/page_langue.js").lire;
let ok = 0, ko = 0;
const T = (n, c, d) => { if (c) { ok++; console.log("  OK   " + n); } else { ko++; console.log("  FAIL " + n + (d ? "  -> " + d : "")); } };

const LANGUES = ["en", "fr", "es", "pt", "de", "ru", "it", "tr", "pl", "id"];
const nom = (doc, b) => {
  if ((b.getAttribute("aria-label") || "").trim()) return true;
  const lb = (b.getAttribute("aria-labelledby") || "").split(/\s+/).filter(Boolean);
  if (lb.some(id => { const e = doc.getElementById(id); return e && e.textContent.trim(); })) return true;
  if ((b.getAttribute("title") || "").trim()) return true;
  if (b.textContent.trim()) return true;
  if ([...b.querySelectorAll("img")].some(i => (i.getAttribute("alt") || "").trim())) return true;
  if ((b.getAttribute("value") || "").trim()) return true;
  return false;
};

for (const l of LANGUES) {
  const f = l === "en" ? path.join(SRC, "site", "index.html") : path.join(SRC, "site", l, "index.html");
  if (!fs.existsSync(f)) { T(l + " : page construite", false, f); continue; }
  const doc = new JSDOM(lire(f)).window.document;
  const tous = [...doc.querySelectorAll("button, [role=button], input[type=button], input[type=submit]")];
  /* Un bouton marque « hidden » (l attribut, pas la classe « hide ») est hors
     de la page pour un lecteur d ecran comme pour WAVE : le carre des parties
     (#carreParties) recoit son nom (aria-label) au moment ou il s affiche. */
  const vides = tous.filter(b => !b.closest("[hidden]") && !nom(doc, b)).map(b => "#" + (b.id || "?") + " ." + (b.className || ""));
  T(l + " : les " + tous.length + " boutons de la page ont un nom", !vides.length, vides.join(" | "));
}

/* Les quatre boutons du releve de WAVE, en francais : leur nom est traduit. */
{
  const doc = new JSDOM(lire(path.join(SRC, "site", "fr", "index.html"))).window.document;
  const tx = id => (doc.getElementById(id) || { textContent: "" }).textContent.replace(/ /g, " ").trim();
  T("fr : l'interrupteur des notifications", tx("notifsBascule") === "Me prévenir quand c'est à moi de jouer", tx("notifsBascule"));
  T("fr : « Voir comment »", tx("notifsIosVoir") === "Voir comment", tx("notifsIosVoir"));
  T("fr : la carte du tournoi", tx("tnCarte") === "Tournoi", tx("tnCarte"));
  T("fr : la carte du tournoi de classe", tx("tnCarteClasse") === "Tournoi de la classe", tx("tnCarteClasse"));
}

/* Erreur de contraste de WAVE sur /fr/ouvertures/ (2026-12-07) : le texte
   d'aide du champ de recherche gardait le gris du navigateur (3,7 pour 1).
   Il prend le gris-vert du site, dans l'appli comme dans les pages a lire. */
{
  const regle = /::placeholder\{color:var\(--sage\);opacity:1\}/;
  const app = lire(path.join(SRC, "site", "fr", "index.html"));
  const ouv = fs.readFileSync(path.join(SRC, "site", "fr", "ouvertures", "index.html"), "utf8");
  T("appli : le texte d'aide des champs prend le gris-vert du site", regle.test(app));
  T("page Ouvertures : idem", regle.test(ouv));
}

/* Alerte « Missing fieldset » de WAVE (2026-12-07) : les quatre raisons de
   « Signaler » sont des boutons radio ; leur groupe se dit radiogroup. */
{
  const doc = new JSDOM(lire(path.join(SRC, "site", "fr", "index.html"))).window.document;
  const g = doc.getElementById("signalerChoix");
  T("Signaler : les raisons forment un groupe de boutons radio nomme", !!g && g.getAttribute("role") === "radiogroup" && !!doc.getElementById(g.getAttribute("aria-labelledby")));
}

console.log("\n=== " + ok + " OK, " + ko + " FAIL ===");
process.exit(ko ? 1 : 0);
