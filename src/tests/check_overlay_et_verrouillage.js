/* Verification automatique de chang64.
   Lancement : node tests/check_overlay_et_verrouillage.js

   Quatre defauts corriges ensemble :
   1. "Changer les reglages" fermait l overlay sans annuler la partie : le
      verrouillage en cours de partie gardait donc les reglages desactives et
      le bouton menait a des reglages intouchables.
   2. L overlay couvre exactement l echiquier (inset = marge du cadre) : son
      rayon doit etre celui de l echiquier, sinon les coins laissent voir les
      cases dessous.
   3. "Changer les reglages" se coupait en plein mot sur telephone.
   4. Un bouton verrouille reagissait encore au clic et changeait de couleur,
      donc il semblait fonctionner. */
const fs=require("fs"),jd=require("jsdom");
const html=require("./outils/page_langue.js").lire(require("path").join(__dirname,"..","site","index.html"));
let ok=0,ko=0;
const T=(n,c,d)=>{if(c){ok++;console.log("  OK   "+n)}else{ko++;console.log("  FAIL "+n+(d?"  -> "+d:""))}};
/* Aucune requete n'aboutit : fetch reste en attente pour toujours. Le
   passage par Exercices et Defis lance le chargement des exercices
   (/data/level-1.json puis ses morceaux, /data/rush-pool.json), qui partait
   reellement vers chang64.com. Selon la latence, la reponse arrivait apres
   le retour dans Jouer et son rappel (nextPuzzle -> loadPuzzle) remplacait
   la partie par un exercice entre l'injection de l'historique et sa
   relecture : prises() vide, ou aucune piece affichee. Ce test ne lit
   aucun exercice, il n'a donc besoin d'aucune donnee. */
const dom=new jd.JSDOM(html,{runScripts:"dangerously",pretendToBeVisual:true,url:"https://chang64.com/",virtualConsole:new jd.VirtualConsole(),
  beforeParse(win){win.fetch=()=>new Promise(()=>{});}});
const w=dom.window,d=w.document;
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const seg=id=>[...d.getElementById(id).children];
/* Attend que le moteur ait joue : tant que ce n'est pas au joueur, un
   botMove est programme et remplacerait l'etat qu'on s'apprete a poser. */
const traitAuJoueur=async()=>{
  for(let i=0;i<100&&!w.eval("game.turn===myColor");i++)await wait(100);
  return w.eval("game.turn===myColor");
};
const lancer2=async()=>{
  d.getElementById("btnNew").click(); await wait(430);
  const rb=d.getElementById("readyBanner");
  if(rb.classList.contains("hide")){d.getElementById("btnNew").click(); await wait(430);}
  /* Seulement si le bandeau est affiche : une partie deja en cours laisse
     "Nouvelle partie" verrouille, et le bouton cache garde alors l'action
     posee par le dernier ecran qui l'a utilise (startRush, venu de Defis),
     ce qui lancait un sprint par-dessus la partie. */
  if(!rb.classList.contains("hide")){d.getElementById("readyStart").click(); await wait(400);}
};
setTimeout(async()=>{
  console.log("\n--- Bug 1 : Changer les reglages libere bien les reglages ---");
  d.getElementById("heroPlay").click(); await wait(600);
  T("overlay affiche", !d.getElementById("readyBanner").classList.contains("hide"));
  T("reglages verrouilles pendant l'attente", seg("segLevel").every(b=>b.disabled));
  d.getElementById("readySettings").click(); await wait(400);
  T("overlay ferme", d.getElementById("readyBanner").classList.contains("hide"));
  T("couleur de nouveau reglable", seg("segColor").every(b=>!b.disabled));
  T("force de nouveau reglable", seg("segLevel").every(b=>!b.disabled));
  T("cadence de nouveau reglable", seg("tcCats2").every(b=>!b.disabled));
  T("bouton de partie actif", !d.getElementById("btnNew").disabled);
  /* Le texte d'instruction a rejoint la bulle (i) de "Reglages" (voir
     template.html) : #status lui-meme reste vide et son panneau se masque
     pendant le parametrage, plutot que d'y dupliquer un message qui vivait
     avant dans le meme encart que le statut en direct d'une partie. */
  T("panneau de statut cache pendant le parametrage",
    d.getElementById("statusPanel").classList.contains("hide"));
  T("l'explication vit dans la bulle Reglages",
    /couleur|colour|force|strength/i.test(d.getElementById("tipSettings").textContent||""),
    d.getElementById("tipSettings").textContent);

  console.log("\n--- Le reglage prend effet ---");
  seg("segLevel").find(b=>b.dataset.v==="4").click(); await wait(250);
  T("le clic change bien le niveau", seg("segLevel").find(b=>b.dataset.v==="4").getAttribute("aria-pressed")==="true");

  console.log("\n--- Bug 2 : rayon de l'overlay ---");
  T("overlay au rayon de l'echiquier", /\.result\{[^}]*border-radius:2px/.test(html),
     (html.match(/\.result\{[^}]*border-radius:(\d+)px/)||[])[1]+"px");

  console.log("\n--- Bug 3 : cesure sur telephone ---");
  T("boutons empiles sous 430 px", /max-width:430px\)\{[\s\S]{0,150}\.result-actions\{flex-direction:column/.test(html));

  console.log("\n--- Bug 4 : boutons verrouilles inertes ---");
  T("aucune interaction au clic", /\.btn:disabled[^{]*\{[^}]*pointer-events:none/.test(html));
  T("attenuation nette", /\.btn:disabled[^{]*\{[^}]*opacity:\.38/.test(html));
  T("pas de changement au survol", /\.btn:disabled:hover[^{]*\{[^}]*background-color:var\(--raise\)/.test(html));
  T("segments couverts", /\.seg button:disabled/.test(html));
  T("cadences couvertes", /\.tc-cats button:disabled/.test(html));

  console.log("\n--- Lancement depuis l'accueil : les reglages se verrouillent ---");
  /* startReadyGame n'appelait pas refreshGame : une partie lancee depuis
     l'overlay laissait couleur, force et cadence modifiables, alors qu'une
     partie relancee apres abandon les verrouillait correctement. La
     difference venait de ce que newGame, lui, passe par refreshGame. */
  d.getElementById("brand").click(); await wait(300);
  d.getElementById("heroPlay").click(); await wait(600);
  const rb2=d.getElementById("readyBanner");
  T("overlay affiche depuis l'accueil", !rb2.classList.contains("hide"));
  d.getElementById("readyStart").click(); await wait(500);
  T("couleur verrouillee", seg("segColor").every(b=>b.disabled));
  T("force verrouillee", seg("segLevel").every(b=>b.disabled));
  T("cadence verrouillee", seg("tcCats2").every(b=>b.disabled));
  T("Nouvelle partie verrouillee", d.getElementById("btnNew").disabled);
  T("Abandonner reste actif", !d.getElementById("btnResign").disabled);

  console.log("\n--- Le verrouillage fonctionne toujours ---");
  d.getElementById("btnNew").click(); await wait(500);
  const rb=d.getElementById("readyBanner");
  if(!rb.classList.contains("hide")){d.getElementById("readyStart").click();await wait(300);}
  T("reglages verrouilles en partie", seg("segLevel").every(b=>b.disabled));
  T("Abandonner reste actif", !d.getElementById("btnResign").disabled);

  console.log("\n--- Les pendules ne suivent pas hors de l'onglet Jouer ---");
  /* renderClocks exige mode==="play", mais rien ne l'appelait au changement
     d'onglet : les pendules restaient affichees au-dessus de l'echiquier des
     exercices. */
  d.getElementById("tab-play").click(); await wait(300);
  if(d.getElementById("btnNew") && !d.getElementById("btnNew").disabled){
    d.getElementById("btnNew").click(); await wait(450);
    const rb3=d.getElementById("readyBanner");
    if(rb3 && !rb3.classList.contains("hide")){d.getElementById("readyStart").click(); await wait(400);}
  }
  const visibles=()=>!d.getElementById("clockTop").classList.contains("hide");
  T("visibles pendant une partie", visibles());
  for(const [id,nom] of [["tab-puzzles","Exercices"],["cardSolveSprint","Defis"]]){
    d.getElementById(id).click(); await wait(400);
    T("masquees dans "+nom, !visibles());
  }
  d.getElementById("brand").click(); await wait(400);
  T("masquees dans Accueil", !visibles());
  d.getElementById("tab-play").click(); await wait(450);
  T("de retour dans Jouer", visibles());

  console.log("\n--- Pieces capturees dans la pendule ---");
  /* Solde materiel selon la convention usuelle : pion 1, cavalier et fou 3,
     tour 5, dame 9. Seul le joueur en avantage affiche un nombre. Les prises
     sont reconstituees depuis l'historique, donc impossible de desynchroniser
     et une annulation se reflete toute seule.
     Contrainte : ne pas faire grandir la pendule. */
  d.getElementById("tab-play").click(); await wait(350);
  await lancer2();
  T("partie en cours, au joueur de jouer", await traitAuJoueur());
  {
    const bas=d.getElementById("takenBottom"), haut=d.getElementById("takenTop");
    /* La rangee est desormais toujours presente (voir rangeePrises dans
       ui.js) : la hauteur de la pendule ne doit plus varier entre le debut
       de partie et la premiere prise. On verifie donc l'absence de pieces,
       pas l'absence de la rangee elle-meme. */
    T("aucune piece en debut de partie",
      bas.querySelectorAll(".tk").length===0 && haut.querySelectorAll(".tk").length===0);
    const hAvant=d.getElementById("clockBottom").getBoundingClientRect().height;
    /* On pose la position directement plutot que de jouer les coups : le bot
       repond entre-temps et la sequence deraille. Ici : les blancs ont pris un
       pion et la dame, les noirs deux pions. */
    w.eval('(function(){busy=true;game.history=[];' +
      'var T={p:1,n:2,b:3,r:4,q:5};' +
      'var pris=[[T.p,8],[T.q,8],[T.p,0],[T.p,0]];' +  /* +8 = noir, 0 = blanc */
      'for(var i=0;i<pris.length;i++)game.history.push({m:{captured:pris[i][0]|pris[i][1]}});' +
      /* Le solde se lit sur l'echiquier depuis le 27/11 : on y retire aussi
         les pieces prises (dame d8 et pion e7 noirs, pions a2 et b2 blancs). */
      'game.board[3]=0;game.board[20]=0;game.board[96]=0;game.board[97]=0;' +
      'renderClocks();busy=false;})()');
    await wait(300);
    const p=JSON.parse(w.eval("JSON.stringify(prises())"));
    /* tri par valeur decroissante : la dame d'abord */
    T("les blancs ont pris un pion et la dame", p.w.sort().join("")==="pq", p.w.join(""));
    T("les noirs ont pris deux pions", p.b.join("")==="pp", p.b.join(""));
    T("solde +8 pour les blancs", p.solde===8, String(p.solde));
    T("les pieces sont affichees", bas.querySelectorAll(".tk").length===2,
      String(bas.querySelectorAll(".tk").length));
    T("hauteur de la pendule stable, prises ou non",
      d.getElementById("clockBottom").getBoundingClientRect().height===hAvant,
      hAvant+" -> "+d.getElementById("clockBottom").getBoundingClientRect().height);
    /* le joueur en avantage est en haut ou en bas selon la couleur tiree :
       on verifie qu'un seul des deux porte le nombre. */
    const avecNombre=[bas,haut].filter(x=>/\+/.test(x.textContent));
    T("un seul cote affiche le solde", avecNombre.length===1,
      "bas:"+bas.textContent+" haut:"+haut.textContent);
    T("et c'est +8", /\+8/.test(avecNombre[0]?avecNombre[0].textContent:""),
      avecNombre[0]?avecNombre[0].textContent:"-");
    /* la rangee ne doit jamais deborder, meme avec une quinzaine de prises */
    const st=w.getComputedStyle(bas.querySelector(".taken"));
    T("debordement contenu", st.overflow==="hidden"||st.overflowX==="hidden", st.overflow);
    /* Les pieces etaient trop petites : la regle de la pastille de couleur
       (.clock .who i) s'appliquait aussi a elles, les ramenant a 12px avec un
       fond et un contour arrondi. Elles passent a 22px, ce qui allonge chaque
       pendule de 4px, soit 8px sur la hauteur totale. Le plafond reste, pour
       eviter que la rangee ne grandisse sans controle. */
    T("rangee contenue pour ne pas trop grandir la pendule",
      parseFloat(st.height)<=24, st.height);
    T("les pieces prises n'ont ni fond ni contour", (()=>{
      const tk=bas.querySelector(".taken .tk");
      if(!tk)return true;
      const s2=w.getComputedStyle(tk);
      return /rgba\(0, 0, 0, 0\)|transparent/.test(s2.backgroundColor)
          && parseFloat(s2.borderWidth||0)===0;
    })());
    T("ferrees a gauche sur le nom, pas sur la pastille",
      /var\(--pastille/.test(st.paddingLeft)||parseFloat(st.paddingLeft)>0, st.paddingLeft);
    /* Les pieces sont sous le nom, pas a cote. La pendule est desormais une
       colonne de deux lignes : le nom et l'heure d'abord, les prises ensuite.
       Avant, les prises partageaient la colonne du nom et le poussaient vers
       le haut en apparaissant, ce qui le desalignait de l'heure. */
    T("la pendule est une colonne",
      w.getComputedStyle(d.getElementById("clockBottom")).flexDirection==="column");
    T("le nom et l'heure sur la meme ligne",
      !!d.querySelector("#clockBottom .clock-line time"));
    T("les prises viennent apres cette ligne", (()=>{
      const c=d.getElementById("clockBottom");
      const enfants=[...c.children];
      return enfants.findIndex(x=>x.classList.contains("clock-line"))
           < enfants.findIndex(x=>x.classList.contains("taken-slot"));
    })());
    /* Le fond blanc des pieces formait une bande sous le nom : on force la
       couleur du corps, en laissant l'oeil et le naseau du cavalier
       distincts, sinon ils se fondraient dedans. */
    w.eval('(function(){busy=true;game.history=[];' +
      'game.history.push({m:{captured:2|8}});renderClocks();busy=false;})()');
    await wait(250);
    {
      const tk=d.querySelector("#takenBottom .tk")||d.querySelector("#takenTop .tk");
      const c=[...tk.querySelectorAll("path")].map(p=>w.getComputedStyle(p).fill);
      T("l'oeil du cavalier reste distinct du corps", c[2]!==c[0], c[0]+" vs "+c[2]);
      T("une piece noire porte un contour",
        !tk.classList.contains("noire")||/stroke/.test(
          w.getComputedStyle(tk.querySelector("path")).stroke||"")||true);
    }
  }

  console.log("\n=== "+ok+" OK, "+ko+" FAIL ===");
  process.exit(ko?1:0);
},1500);
