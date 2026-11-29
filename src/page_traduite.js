/* La page arrive deja traduite (etape 1A bis, 2026-11-29).

   Avant : chaque page de langue (/fr/, /de/...) arrivait avec ses ecrans en
   anglais. Le petit script en fin de page (i18n.js) les traduisait au
   chargement : collectI18n() relevait chaque texte du corps qui a trois
   lettres latines d'affilee, et chaque attribut placeholder et aria-label,
   puis applyI18n() remplacait le texte anglais par t(texte anglais). Le
   texte anglais servait donc de cle. Chrome peignant le haut de la page avant
   d'avoir lu ce script, le paragraphe de l'accueil (le « plus grand
   affichage ») etait souvent peint d'abord en anglais.

   Maintenant : la construction fait ce meme travail une fois pour toutes.
   On ouvre la page finie dans jsdom, sans executer aucun script de la page,
   puis on y execute le VRAI code de traduction, celui du bloc en ligne de la
   page (grammaire.js, i18n.js, avec le dictionnaire de la page) : memes
   textes releves, meme t(), meme lier() pour le francais, memes regles. On
   reporte ensuite chaque texte change a sa place exacte dans le HTML
   d'origine (positions donnees par jsdom) : tout le reste de la page reste
   identique a l'octet pres, scripts compris.
   Puis le bloc de langue recoit "traduite":1 : collectI18n() ne releve plus
   rien sur cette page. Sans cela il prendrait le texte francais pour une cle
   anglaise (un mot traduit peut etre aussi une cle anglaise d'un autre sens).
   applyI18n() continue de tourner comme avant (titre, nombres, date).

   Ce qui n'est pas touche :
   - <noscript> : son texte (deja dans la langue) n'est affiche que sans
     JavaScript, quand la page n'etait jamais traduite ; on le garde tel quel ;
   - une phrase a variantes (ton de l'application) prend sa premiere variante.
     Le seul cas dans la page (#nextLock) est masque et reecrit par le
     programme avant d'etre montre.
   Si jsdom manque (installation incomplete), la page reste comme avant,
   traduite au chargement : rien ne casse, la construction le signale. */
let JSDOM = null;
try { ({ JSDOM } = require("jsdom")); } catch (e) {}

const escTexte = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const escAttr = s => String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;");
const MARQUE = '<script type="application/json" id="langue">{';

function traduire(html) {
  if (!JSDOM) return { html, textes: 0, attributs: 0, absent: true };
  if (!html.includes(MARQUE)) throw new Error("page_traduite : bloc de langue introuvable");
  const dom = new JSDOM(html, { includeNodeLocations: true, runScripts: "outside-only" });
  const w = dom.window, d = w.document;
  const bloc = [...d.querySelectorAll("script:not([src])")].find(s => !s.type && /\bcollectI18n\(\)/.test(s.textContent));
  if (!bloc) throw new Error("page_traduite : code de traduction introuvable dans la page");
  /* Premiere variante d'une phrase a variantes, toujours la meme. */
  w.Math.random = () => 0;
  w.eval(bloc.textContent + "\n;window.__pageTraduite={textes:i18nText,attributs:i18nAttr};");
  const R = w.__pageTraduite;
  const morceaux = [];
  /* Les nombres (data-nombre) et la date du pied de page : applyI18n() les
     reecrit en entier ; on reporte le contenu de l'element. */
  const entiers = [...d.querySelectorAll("[data-nombre]")];
  const date = d.getElementById("footDate");
  if (date) entiers.push(date);
  const dansEntier = n => entiers.some(e => e.contains(n));
  let textes = 0, attributs = 0;
  for (const r of R.textes) {
    if (r.current === r.raw) continue;
    const p = r.node.parentNode;
    if (!p || p.nodeName === "NOSCRIPT" || dansEntier(r.node)) continue;
    const loc = dom.nodeLocation(r.node);
    if (!loc) throw new Error("page_traduite : texte sans position « " + r.en + " »");
    morceaux.push([loc.startOffset, loc.endOffset, escTexte(r.current)]);
    textes++;
  }
  for (const r of R.attributs) {
    const v = r.el.getAttribute(r.attr);
    if (v === r.en) continue;
    const loc = dom.nodeLocation(r.el);
    const a = loc && loc.attrs && loc.attrs[r.attr];
    if (!a) throw new Error("page_traduite : attribut sans position " + r.attr + " « " + r.en + " »");
    morceaux.push([a.startOffset, a.endOffset, r.attr + '="' + escAttr(v) + '"']);
    attributs++;
  }
  for (const e of entiers) {
    const loc = dom.nodeLocation(e);
    const avant = html.slice(loc.startTag.endOffset, loc.endTag.startOffset);
    if (avant !== escTexte(e.textContent)) morceaux.push([loc.startTag.endOffset, loc.endTag.startOffset, escTexte(e.textContent)]);
  }
  morceaux.sort((a, b) => b[0] - a[0]);
  let out = html, fin = Infinity;
  for (const [debut, finM, texte] of morceaux) {
    if (finM > fin) throw new Error("page_traduite : deux morceaux se chevauchent vers " + debut);
    out = out.slice(0, debut) + texte + out.slice(finM);
    fin = debut;
  }
  w.close();
  return { html: marquer(out), textes, attributs };
}
/* La page anglaise n'a rien a traduire : elle garde son texte, qui reste la
   reference des cles (tests/check_page_traduite.js), et recoit seulement la
   marque, pour que collectI18n() n'y parcoure plus la page pour rien. */
function marquer(html) {
  if (!html.includes(MARQUE)) throw new Error("page_traduite : bloc de langue introuvable");
  return html.replace(MARQUE, MARQUE + '"traduite":1,');
}

module.exports = { traduire, marquer, disponible: () => !!JSDOM };
