/* Refonte UI, lot 1 « A toi » (2026-12-06) : les six ecrans ou le site dit
   « a toi », captures par le banc (src/mesure_planche_ui.js).

   cd src && node mesure_planche_ui.js --scenes-de=../design/refonte-ui/lots/1-a-toi/scenes.js
        --largeurs=360 --sortie=../design/refonte-ui/captures/lot1-atoi

   Chaque ecran est pris une fois. Le dossier de sortie dit si c'est l'avant
   (site d'avant le lot) ou l'apres (site du lot) : la planche les met cote a
   cote (planche.js). Avec --maquette (variable d'environnement ATOI_MAQUETTE=1),
   l'apres est simule dans le Chrome du banc, sans toucher au site : c'est ce
   qui a servi au QCM. */
const MAQUETTE = process.env.ATOI_MAQUETTE === "1";
/* La hauteur de la boite (remarque d'Alexandre sur la planche 8 : « les blocs
   ont des hauteurs differentes »). Sur telephone, la boite des exercices et
   des finales est resserree depuis toujours (pour garder « Exercice suivant »
   a portee de pouce), pas celle des parties. ATOI_HAUTEUR=a : partout la
   boite resserree ; b : partout la boite haute. */
const HAUTEUR = { a: "@media(max-width:520px){.status{min-height:0!important;padding:7px 10px!important}}", b: ".status{min-height:42px!important;padding:9px 12px!important}" }[process.env.ATOI_HAUTEUR] || "";
const ELEPHANT = `content:"";flex:none;align-self:center;width:30px;height:23px;margin-right:10px;background-color:var(--brass);-webkit-mask:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='2 9 60 46'%3E%3Cpath fill-rule='evenodd' d='M51.5 22A12 12 0 1 0 45.5 32.39V38A12 12 0 0 0 57.5 50A3 3 0 0 0 57.5 44A6 6 0 0 1 51.5 38ZM46.5 19A2.25 2.25 0 0 1 42 19A2.25 2.25 0 0 1 46.5 19ZM25.6 14.08A24 24 0 0 0 3.5 38V54H11.5V46A8 8 0 0 1 27.5 46V54H35.5V37.49A16 16 0 0 1 25.6 14.08Z'/%3E%3C/svg%3E") center/contain no-repeat;mask:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='2 9 60 46'%3E%3Cpath fill-rule='evenodd' d='M51.5 22A12 12 0 1 0 45.5 32.39V38A12 12 0 0 0 57.5 50A3 3 0 0 0 57.5 44A6 6 0 0 1 51.5 38ZM46.5 19A2.25 2.25 0 0 1 42 19A2.25 2.25 0 0 1 46.5 19ZM25.6 14.08A24 24 0 0 0 3.5 38V54H11.5V46A8 8 0 0 1 27.5 46V54H35.5V37.49A16 16 0 0 1 25.6 14.08Z'/%3E%3C/svg%3E") center/contain no-repeat;`;
/* La maquette : l'elephant dans les autres boites, et les phrases proposees
   (francais et allemand ; les sept autres langues ne changent pas). */
const MOTS = {
  fr: {
    "Your move. {hint}": "À toi de jouer. {hint}",
    "Your move. White to play.": "À toi de jouer avec les Blancs.",
    "Your move. Black to play.": "À toi de jouer avec les Noirs.",
    "Your turn: play the next move of the idea.": "À toi de jouer. Trouve la suite de l'idée."
  },
  de: {
    "Your move. {hint}": "Du bist am Zug. {hint}",
    "Your move, then send the link.": "Du bist am Zug: zieh und schick dann den Link.",
    "Your turn: play the next move of the idea.": "Du bist am Zug. Setz die Idee fort."
  }
};
const maquette = `(function(){const s=document.createElement("style");s.textContent=${JSON.stringify(`#status::before,#directStatus::before,#debutStatus::before,#amiStatus::before{${ELEPHANT}}` + HAUTEUR)};document.head.appendChild(s);Object.assign(DICT,(${JSON.stringify(MOTS)})[LANG]||{});})()`;
/* Pose la boite a 250 points du haut de la fenetre (la planche recadre la). */
const cadrer = q => `(function(){const e=document.querySelector(${JSON.stringify(q)});if(!e)throw new Error("absent ${q}");document.body.style.paddingBottom="800px";window.scrollTo(0,window.scrollY+e.getBoundingClientRect().top-250);const s=getComputedStyle(e),b=getComputedStyle(e,"::before"),r=e.getBoundingClientRect();window.__releveScene={hauteur:r.height,largeur:r.width,marges:s.padding,hauteurMin:s.minHeight,texte:s.fontSize,interligne:s.lineHeight,graisse:s.fontWeight,filet:s.borderLeftWidth,arrondi:s.borderRadius,fond:s.backgroundColor,dessus:s.marginTop,dessous:s.marginBottom,elephant:b.content&&b.content!=="none"?b.width+" x "+b.height+", puis "+b.marginRight:"non",phrase:e.textContent};})()`;
const membres = cad => `setMode("friend");directId="aaaaaaaaaaaa";directRecu({t:"etat",id:"aaaaaaaaaaaa",n:1,cad:[${cad},0],moi:"b",b:"Sacha",nr:"Lea",coups:["e2e4","e7e5"],tb:${cad * 800},tn:${cad * 900},maj:Date.now(),h:Date.now(),phase:"jeu",fin:null,nulle:null,rev:{b:false,n:false},la:{b:true,n:true},inv:null,elo:null})`;

module.exports = (S, PARTIE) => {
  const debut = MAQUETTE ? [[maquette, 200]] : [];
  const sc = (nom, titre, profil, etapes, q) => [nom, titre, profil, [...debut, ...etapes, [cadrer(q), 600]]];
  return {
    atoi: {
      titre: "A toi : les six ecrans",
      scenes: [
        sc("1-ordinateur", "Partie contre l'ordinateur", "habitue", PARTIE, "#status"),
        sc("2-membres", "Partie entre membres", "membre", [[membres(600), 1500]], "#directStatus"),
        sc("3-correspondance", "Partie par correspondance", "membre", [[membres(259200), 1500]], "#directStatus"),
        sc("4-finale", "Finale", "habitue", [S.clic("#tab-puzzles"), S.clic("#cardSolveEndgames"), [`eg.statusKind="your-move";eg.moves=1;renderEgStatus()`, 600]], "#egStatus"),
        sc("5-lecon", "Lecon", "habitue", [S.ecran("debut"), [`(function(){const E=leconEtapes(),i=E.findIndex(x=>x.exos&&x.exos.length>1);lecon.e=i<0?0:i;lecon.x=1;debutCharger();debutStatut("",t("Your move. Find the next move of the idea."));})()`, 900]], "#debutStatus"),
        sc("6-exercice", "Exercice", "habitue", [S.ecran("puzzles", { screen: "puzzles" })], "#exStatus"),
        /* Les deux autres ecrans qui ont la meme boite (hors planche) : pour le releve. */
        sc("7-ouvertures", "Entraineur d'ouvertures", "habitue", [S.clic("#tab-puzzles"), [S.clic("#cardSolveOuvertures"), 3000], [`ouvDemarrer(Object.keys(OUV_LIGNES)[0])`, 2500]], "#ouvStatut"),
        sc("8-lien", "Partie par lien", "habitue", [S.ecran("friend")], "#amiStatus")
      ]
    }
  };
};
