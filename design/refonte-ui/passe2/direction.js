/* Refonte UI, passe 2 (2026-12-06) : la direction « meme maison, mieux
   rangee », posee sur les vrais ecrans dans le Chrome du banc seulement.
   Rien ici n'est branche dans le site.

   Les principes (voir principes.md) :
   1. un cadre ne contient jamais un autre cadre ;
   2. les memes pieces partout (en-tete, onglets, boutons, echiquier) ;
   3. le cuivre dit « a toi » ou « action », rien d'autre. */
const ELEPHANT = `content:"";flex:none;align-self:center;width:30px;height:23px;margin-right:10px;background-color:var(--brass);-webkit-mask:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='2 9 60 46'%3E%3Cpath fill-rule='evenodd' d='M51.5 22A12 12 0 1 0 45.5 32.39V38A12 12 0 0 0 57.5 50A3 3 0 0 0 57.5 44A6 6 0 0 1 51.5 38ZM46.5 19A2.25 2.25 0 0 1 42 19A2.25 2.25 0 0 1 46.5 19ZM25.6 14.08A24 24 0 0 0 3.5 38V54H11.5V46A8 8 0 0 1 27.5 46V54H35.5V37.49A16 16 0 0 1 25.6 14.08Z'/%3E%3C/svg%3E") center/contain no-repeat;mask:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='2 9 60 46'%3E%3Cpath fill-rule='evenodd' d='M51.5 22A12 12 0 1 0 45.5 32.39V38A12 12 0 0 0 57.5 50A3 3 0 0 0 57.5 44A6 6 0 0 1 51.5 38ZM46.5 19A2.25 2.25 0 0 1 42 19A2.25 2.25 0 0 1 46.5 19ZM25.6 14.08A24 24 0 0 0 3.5 38V54H11.5V46A8 8 0 0 1 27.5 46V54H35.5V37.49A16 16 0 0 1 25.6 14.08Z'/%3E%3C/svg%3E") center/contain no-repeat;`;

/* ---- l'appli : niveau « leger » (A) ---- */
const APP_A = `
/* « A toi » : son choix A, la boite et l'elephant partout */
#status::before{${ELEPHANT}}
/* Explorer : les cartes sortent du grand cadre, le titre devient un titre d'ecran */
#pane-explore>.panel{background:none!important;border:0!important;box-shadow:none!important;padding:0!important}
#pane-explore #exploreTitle{font-family:'Source Serif 4',Georgia,serif;font-size:22px;font-weight:600;letter-spacing:-.01em;text-transform:none;color:var(--chalk);margin:6px 2px 3px}
#pane-explore #exploreNote{margin:0 2px 14px!important}
/* Feuille de partie : inchangee (reponse d'Alexandre, 6/12 : « plus claire avant ») */
`;
/* ---- l'appli : niveau « franc » (B) = A + l'echiquier et les pendules sans cadre ---- */
const APP_B = APP_A + `
.board-frame{background:none!important;border:0!important;padding:0!important;box-shadow:none!important}
.board-frame .board{border-radius:6px}
.clock{background:none!important;background-image:none!important;border-color:transparent!important;padding-left:4px!important}
.clock:not(.untimed){padding-right:96px!important}
.clock time{right:4px!important}
.navscroll{background:none!important;border-color:transparent!important;padding-left:0!important}
`;

/* ---- la page d'ouverture : le meme en-tete et les memes pieces que l'appli ---- */
const POLICES = `@font-face{font-family:'Source Serif 4';font-weight:600;font-display:block;src:url(/fonts/source-serif-4-v14-latin-600.woff2) format('woff2')}
@font-face{font-family:'Archivo';font-weight:400;font-display:block;src:url(/fonts/archivo-v25-latin-400.woff2) format('woff2')}
@font-face{font-family:'Archivo';font-weight:500;font-display:block;src:url(/fonts/archivo-v25-latin-500.woff2) format('woff2')}
@font-face{font-family:'Archivo';font-weight:600;font-display:block;src:url(/fonts/archivo-v25-latin-600.woff2) format('woff2')}
@font-face{font-family:'JetBrains Mono';font-weight:500;font-display:block;src:url(/fonts/jetbrains-mono-v24-latin-500.woff2) format('woff2')}`;
/* Les cadres et les boutons, communs aux deux en-tetes. */
const PAGE_CADRES = `
/* l'echiquier : le meme cadre que dans l'appli, les fleches et les legendes dehors */
.diagram{background:none!important;border:0!important;padding:0!important}
.diagram .anim>svg,.diagram>svg{box-sizing:border-box;background:var(--slate);border:1px solid var(--rule);border-radius:var(--r);padding:5px;box-shadow:0 18px 46px rgba(0,0,0,.34)}
.animctl{margin-top:10px!important}
.animctl button{height:40px!important;width:44px!important}
/* la ligne de coups : plus de cadre */
.moves{background:none!important;border:0!important;padding:0!important;font-size:15px!important;margin:4px 0 12px!important}
/* les boutons : toute la largeur, ou cote a cote quand ils tiennent a deux */
.p2-btns{display:flex;flex-wrap:wrap;gap:8px;margin:6px 0 4px}
.p2-btns .cta{flex:1 1 auto;margin:0!important;text-align:center;white-space:nowrap;font-size:13.5px!important;padding:11px 12px!important}
`;
const BOUTONS_JS = `for(const a of [...document.querySelectorAll("a.cta")]){const p=a.previousElementSibling;if(p&&p.className==="p2-btns"){p.appendChild(a);continue;}const s=a.nextElementSibling;if(s&&s.matches&&s.matches("a.cta")){const d=document.createElement("div");d.className="p2-btns";a.parentNode.insertBefore(d,a);d.appendChild(a);}}`;
/* En-tete A (6/12, apres l'objection d'Alexandre : « comment passer d'Ouvertures
   a Lexique en un clic ? ») : la barre d'onglets du site S'AJOUTE au menu des
   rubriques, elle ne le remplace pas. Un clic suffit toujours. */
const PAGE_CSS = PAGE_CADRES + `
.p2-tabs{grid-column:1/-1;grid-row:2;display:flex!important;flex-wrap:nowrap!important;gap:3px!important;background-color:var(--slate);padding:4px;border-radius:999px;border:1px solid var(--rule);margin:0 0 2px}
.p2-tabs a{flex:1 1 0;text-align:center;font-size:12.5px;font-weight:500;color:var(--sage);padding:8px 5px;border-radius:999px;white-space:nowrap;text-decoration:none}
.p2-tabs a[aria-current="page"]{background-color:var(--brass);color:#1c130e;font-weight:600}
.sitenav{grid-row:3!important}
`;
const PAGE_JS = `(function(){
  const h=document.querySelector(".tete header");if(!h||document.querySelector(".p2-tabs"))return;
  const n=document.createElement("nav");n.className="p2-tabs";n.setAttribute("aria-label","Sections");
  n.innerHTML='<a href="/fr/">Jouer</a><a href="/fr/">Apprendre</a><a href="/fr/">Résoudre</a><a href="/fr/">Analyser</a><a href="/fr/" aria-current="page">Explorer</a>';
  h.insertBefore(n,h.querySelector(".sitenav"));
  ${BOUTONS_JS}
})()`;
/* En-tete B : l'en-tete d'aujourd'hui, seuls les cadres et les boutons s'alignent. */
const PAGE_B_CSS = PAGE_CADRES;
const PAGE_B_JS = `(function(){${BOUTONS_JS}})()`;
module.exports = { APP_A, APP_B, PAGE_CSS, PAGE_JS, PAGE_B_CSS, PAGE_B_JS, POLICES, ELEPHANT };
