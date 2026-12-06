/* Refonte UI, lot 5 « pages a lire » (2026-12-06) : les pages construites par
   build_site.js (ouvertures, motifs, apprendre, finales, pieges, lexique, 404)
   et, pour reference, les memes elements dans l'appli.

   cd src && node mesure_planche_ui.js --scenes-de=../design/refonte-ui/lots/5-pages-a-lire/scenes.js
        --largeurs=360,768,1280 --langues=fr --sortie=../design/refonte-ui/captures/lot5-pages-avant

   Chaque scene laisse dans window.__releveScene (ecrit dans le .json de la
   capture), en points d'ecran :
   - l'en-tete : sa hauteur, s'il reste colle en haut, la place du logo, de la
     barre d'onglets, du menu des rubriques, du choix de langue ;
   - chaque echiquier : son cadre (fond, filet, marge, coins, ombre), la taille
     du plateau, les fleches et la legende (dedans ou dehors) ;
   - la ligne de coups, chaque bouton, et le debordement de la page. */
const A = `const a=x=>Math.round(x*10)/10;const larg=e=>{const r=document.createRange();r.selectNodeContents(e);return a(r.getBoundingClientRect().width);};const vis=e=>e&&e.getClientRects().length>0&&e.getBoundingClientRect().height>0;
  const bloc=e=>{if(!vis(e))return null;const r=e.getBoundingClientRect(),s=getComputedStyle(e);return {x:a(r.left),y:a(r.top+window.scrollY),w:a(r.width),h:a(r.height),fond:s.backgroundColor,bord:s.borderTopWidth+" "+s.borderTopColor,coins:s.borderTopLeftRadius,marge:s.paddingTop+" "+s.paddingRight+" "+s.paddingBottom+" "+s.paddingLeft,ombre:s.boxShadow==="none"?"":s.boxShadow,police:s.fontFamily.split(",")[0].replace(/["']/g,""),taille:s.fontSize,graisse:s.fontWeight,couleur:s.color,mots:(e.textContent||"").trim().slice(0,28)};};`;
const page = `(function(){${A}
  const q=s=>document.querySelector(s),qa=s=>[...document.querySelectorAll(s)].filter(vis);
  const tete=q(".tete"),st=tete&&getComputedStyle(tete);
  const dedans=(e,c)=>!!(e&&c&&c.contains(e));
  const echiquiers=qa(".diagram").slice(0,3).map(d=>{const g=d.querySelector("svg"),ctl=d.querySelector(".animctl"),leg=[...d.querySelectorAll("p,figcaption,.cap,.legende")].filter(vis)[0];
    /* le cadre : l'element qui porte le fond et le filet autour du plateau */
    let cadre=g;for(let p=g;p&&p!==d.parentElement;p=p.parentElement){const s=getComputedStyle(p);if(parseFloat(s.borderTopWidth)>0&&s.backgroundColor!=="rgba(0, 0, 0, 0)"){cadre=p;break;}}
    return {bloc:bloc(d),cadre:bloc(cadre),cadreEst:cadre===d?"le bloc entier":cadre===g?"le plateau":cadre.className||cadre.tagName,plateau:bloc(g),fleches:ctl?{y:a(ctl.getBoundingClientRect().top+window.scrollY),dansLeCadre:dedans(ctl,cadre),boutons:[...ctl.querySelectorAll("button")].map(b=>{const r=b.getBoundingClientRect();return a(r.width)+" sur "+a(r.height);})}:null,legende:leg?{y:a(leg.getBoundingClientRect().top+window.scrollY),dansLeCadre:dedans(leg,cadre),mots:leg.textContent.trim().slice(0,30)}:null};});
  window.__releveScene={fenetre:window.innerWidth,page:document.documentElement.scrollWidth,
    tete:tete?{h:a(tete.getBoundingClientRect().height),colle:st.position,x:a(tete.getBoundingClientRect().left),w:a(tete.getBoundingClientRect().width)}:null,
    logo:bloc(q(".tete .brand")),onglets:bloc(q(".tete .sitetabs")),ongletsUn:qa(".tete .sitetabs a").map(e=>{const b=bloc(e);return {mots:b.mots,x:b.x,w:b.w,h:b.h,taille:b.taille,graisse:b.graisse,fond:b.fond,couleur:b.couleur,ici:e.getAttribute("aria-current")||"",texte:larg(e),espace:getComputedStyle(e).letterSpacing,famille:getComputedStyle(e).fontFamily,interligne:getComputedStyle(e).lineHeight};}),
    rubriques:bloc(q(".tete .sitenav")),rubriqueIci:(q(".sitenav [aria-current]")||{}).textContent||"",langue:bloc(q(".tete .lang,.tete details,.tete select,.tete .langsel")),
    fil:bloc(q(".fil")),h1:bloc(q("h1")),echiquiers:echiquiers,
    coups:qa(".moves").slice(0,2).map(bloc),boutons:qa("a.cta").map(e=>{const b=bloc(e);return {mots:b.mots,x:b.x,y:b.y,w:b.w,h:b.h,taille:b.taille,marge:b.marge,creux:e.classList.contains("ghost"),groupe:e.parentElement.className||e.parentElement.tagName};}),
    colonne:bloc(q("main")||q(".wrap:not(.tete)"))};})()`;
/* L'appli, pour reference : la barre d'onglets, l'en-tete, le cadre de l'echiquier, un bouton plein et un creux. */
const appli = `(function(){${A}
  const q=s=>document.querySelector(s),qa=s=>[...document.querySelectorAll(s)].filter(vis);
  const tete=q("header"),st=getComputedStyle(tete),nav=q("#tabsNav");
  window.__releveScene={fenetre:window.innerWidth,page:document.documentElement.scrollWidth,
    tete:{h:a(tete.getBoundingClientRect().height),colle:st.position,x:a(tete.getBoundingClientRect().left),w:a(tete.getBoundingClientRect().width),marge:st.paddingTop+" "+st.paddingBottom},
    logo:bloc(q("header .brand")),onglets:bloc(nav),ongletsUn:qa("#tabsNav button").map(e=>{const b=bloc(e);return {mots:b.mots,x:b.x,w:b.w,h:b.h,taille:b.taille,graisse:b.graisse,fond:b.fond,couleur:b.couleur,marge:b.marge,ici:e.getAttribute("aria-current")||"",texte:larg(e),espace:getComputedStyle(e).letterSpacing,famille:getComputedStyle(e).fontFamily,interligne:getComputedStyle(e).lineHeight};}),
    menu:bloc(q(".burger")),cadre:bloc(q(".board-frame")),plateau:bloc(q("#board")),
    boutons:qa(".btn").slice(0,6).map(e=>{const b=bloc(e);return {mots:b.mots,w:b.w,h:b.h,taille:b.taille,graisse:b.graisse,marge:b.marge,coins:b.coins,plein:e.classList.contains("primary")};})};})()`;
/* Les pages declarent leurs polices en font-display:optional : a la premiere visite (celle du banc) le navigateur garde la police de secours, et tout se mesure faux (un onglet « Jouer » de 31 au lieu de 32,8). Le banc charge donc les vraies polices avant de mesurer, comme les voit un visiteur qui revient. */
const { POLICES } = require("../../passe2/direction.js");
const style = css => `(function(){const s=document.createElement("style");s.textContent=${JSON.stringify(css)};document.head.appendChild(s);})()`;
const P = [["ouvertures-index", "/fr/ouvertures/"], ["ouverture", "/fr/ouvertures/partie-italienne"], ["lexique-index", "/fr/lexique/"], ["lexique", "/fr/lexique/clouage"],
  ["pieges-index", "/fr/pieges/"], ["piege", "/fr/pieges/attaque-fegatello"], ["finales-index", "/fr/finales/"], ["finale", "/fr/finales/dame-contre-roi"],
  ["motifs-index", "/fr/exercices/"], ["motif", "/fr/exercices/clouage"], ["apprendre-index", "/fr/apprendre/"], ["apprendre", "/fr/apprendre/le-roque"], ["introuvable", "/404.html"]];
/* Les trois facons de tenir l'en-tete en haut de la page (question posee a
   Alexandre, planche 22). Le site construit porte la facon « tout reste
   colle » ; les deux autres sont posees ici, a la capture, pour etre montrees
   avant d'etre codees.
   - LOGO_DEFILE : sous 900 (rubriques sous les onglets), la ligne du logo
     defile, les onglets et les rubriques restent ;
   - COMME_APPLI : l'en-tete ne garde que le logo et les onglets (celui de
     l'application), les rubriques passent dessous et defilent avec la page ;
   - LANGUE_HAUTE : le bouton de langue garde sa hauteur d'avant sur telephone
     (la barre d'onglets est alors 10 points plus bas que dans l'application). */
const LOGO_DEFILE = style(`@media(max-width:599px){.tete{top:-40px}}@media(min-width:600px) and (max-width:900px){.tete{top:-60px}}`);
const COMME_APPLI = `(function(){const n=document.querySelector(".tete .sitenav"),t=document.querySelector(".tete"),d=document.createElement("div");d.className="wrap rubs";t.after(d);d.appendChild(n);
  const s=document.createElement("style");s.textContent=".tete{margin-bottom:18px}.tete header{padding-bottom:10px}.tete .langsw{grid-column:-2;justify-self:end}.rubs{max-width:1080px;margin:0 auto 22px}.rubs .sitenav{justify-content:flex-start}@media(max-width:599px){.tete{margin-bottom:8px}.tete header{padding-bottom:4px}.rubs{margin-bottom:18px;padding:0!important}}";document.head.appendChild(s);})()`;
const LANGUE_HAUTE = style(`@media(max-width:599px){header{grid-template-rows:auto}.langsw summary{padding:7px 10px;line-height:inherit}header .brand{align-self:start}.sitetabs{margin-top:0}}`);
/* Trois boutons sur telephone (question posee a Alexandre, planche 26). Le
   site construit les met un par ligne ; COMME_AVANT repose la seule regle
   d'avant (chaque bouton garde sa largeur, deux tiennent cote a cote quand
   les mots sont courts), pour montrer les deux rangements dans les dix
   langues. */
const COMME_AVANT = style(`@media(max-width:599px){.ctas .cta{flex-basis:auto!important}}`);
const BAS = [`window.scrollTo(0,620)`, 500];
const T = (k, avant) => [["tete-" + k + "-haut", k + ", haut de page", "neuf", [[style(POLICES), 900], ...avant, [page, 400]], { page: "/fr/ouvertures/partie-italienne" }],
  ["tete-" + k + "-bas", k + ", page descendue", "neuf", [[style(POLICES), 900], ...avant, BAS, [page, 400]], { page: "/fr/ouvertures/partie-italienne" }]];
/* L'espace autour d'une bulle (demande d'Alexandre du 2026-12-06 : « un
   espacement identique autour de la bulle ») : pour chaque rangee en pastille
   visible, l'ecart entre le bord de la pastille et le premier element en haut,
   en bas et a gauche, et le dernier a droite. « defile » : la rangee depasse,
   l'ecart de droite n'a alors pas de sens. */
const bulles = `(function(){const a=x=>Math.round(x*10)/10;const vis=e=>e&&e.getClientRects().length>0&&e.getBoundingClientRect().height>0;
  const R=[];for(const sel of ["#tabsNav",".sitetabs",".tc-cats",".seg",".langswitch",".langsw"]){for(const c of document.querySelectorAll(sel)){if(!vis(c))continue;const k=[...c.children].filter(vis);if(!k.length)continue;
    const r=c.getBoundingClientRect(),B=k.map(e=>e.getBoundingClientRect()),p=B[0];
    R.push({ou:sel+(c.id&&sel[0]!=="#"?"#"+c.id:""),haut:a(p.top-r.top),bas:a(r.bottom-p.bottom),gauche:a(Math.min(...B.map(x=>x.left))-r.left),droite:a(r.right-Math.max(...B.map(x=>x.right))),defile:c.scrollWidth>c.clientWidth+1});}}
  window.__releveScene={bulles:R};})()`;
/* La bulle qui glisse sur une page a lire (2026-12-06) : la marque avant le
   toucher, puis apres un toucher sur « Jouer ». Le depart vers l'application
   est retenu (setTimeout neutralise) pour pouvoir mesurer la page. */
const glisse = `(function(){const a=x=>Math.round(x*10)/10,r=e=>{if(!e)return null;const b=e.getBoundingClientRect();return {x:a(b.left),y:a(b.top),w:a(b.width),h:a(b.height)};};
  const b=document.querySelector(".sitetabs"),m=b&&b.querySelector("i"),c=b&&b.querySelector("[aria-current]");
  window.__releveScene={glisse:!!(b&&b.classList.contains("glisse")),marque:r(m),allume:c?c.textContent:"",onglet:r(c),fondOnglet:c?getComputedStyle(c).backgroundColor:"",fondMarque:m?getComputedStyle(m).backgroundColor:"",transition:m?getComputedStyle(m).transitionDuration+" "+getComputedStyle(m).transitionTimingFunction:""};})()`;
const toucher = `window.setTimeout=function(){return 0;};document.querySelector(".sitetabs a").dispatchEvent(new MouseEvent("click",{bubbles:true,cancelable:true,button:0}))`;
module.exports = (S) => ({
  glisse: {
    titre: "La bulle qui glisse sur une page a lire",
    scenes: [
      ["glisse-repos", "Avant le toucher", "neuf", [[style(POLICES), 900], [glisse, 300]], { page: "/fr/ouvertures/partie-italienne" }],
      ["glisse-jouer", "Apres un toucher sur Jouer", "neuf", [[style(POLICES), 900], [toucher, 700], [glisse, 300]], { page: "/fr/ouvertures/partie-italienne" }]
    ]
  },
  bulles: {
    titre: "L'espace autour des bulles",
    scenes: [
      ["bulle-jouer", "Onglet Jouer", "habitue", [S.clic("#tab-jouer"), [bulles, 400]]],
      ["bulle-explorer", "Onglet Explorer", "habitue", [S.clic("#tab-explore"), [bulles, 400]]],
      ["bulle-partie", "Contre l'ordinateur, les reglages", "habitue", [S.ecran("play"), [bulles, 600]]],
      ["bulle-ami", "Contre un ami, les reglages", "habitue", [S.ecran("friend"), [bulles, 600]]],
      ["bulle-page", "Une page a lire", "neuf", [[style(POLICES), 900], [bulles, 300]], { page: "/fr/ouvertures/partie-italienne" }]
    ]
  },
  tetes: {
    titre: "L'en-tete, trois facons",
    scenes: [...T("tout", []), ...T("logodefile", [[LOGO_DEFILE, 300]]), ...T("commeappli", [[COMME_APPLI, 300]]), ...T("languehaute", [[LANGUE_HAUTE, 300]]),
      ["tete-appli-haut", "L'appli, Explorer", "habitue", [S.clic("#tab-explore"), [appli, 500]]],
      ["tete-appli-bas", "L'appli, Explorer descendu", "habitue", [S.clic("#tab-explore"), BAS, [appli, 500]]]]
  },
  pages: {
    titre: "Les pages a lire",
    scenes: P.map(([k, adresse]) => [k, k, "neuf", [[style(POLICES), 900], [page, 500]], { page: adresse, entier: true }])
  },
  trois: {
    titre: "Trois boutons sur telephone",
    scenes: [["ouverture", "/fr/ouvertures/partie-italienne"], ["lexique", "/fr/lexique/clouage"]].flatMap(([k, adresse]) => [
      ["trois-" + k + "-ligne", k + ", un par ligne", "neuf", [[style(POLICES), 900], [page, 500]], { page: adresse, entier: true }],
      ["trois-" + k + "-avant", k + ", comme avant", "neuf", [[style(POLICES), 900], [COMME_AVANT, 300], [page, 500]], { page: adresse, entier: true }]])
  },
  appli: {
    titre: "L'appli, pour reference",
    scenes: [
      ["appli-explorer", "Explorer", "habitue", [S.clic("#tab-explore"), [appli, 500]]],
      ["appli-partie", "Exercice du jour, l'echiquier", "habitue", [S.ecran("puzzles", { screen: "daily" }), [appli, 900]]]
    ]
  }
});
