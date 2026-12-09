const fs=require("fs");const {JSDOM}=require("jsdom");
const html=require("./tests/outils/page_langue.js").lire(require("path").join(__dirname,"site","index.html"));
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const T=(l,ok,x)=>console.log((ok?"  ok  ":" FAIL ")+l+(x?" — "+x:""));
(async()=>{
  const errors=[];
  const dom=new JSDOM(html,{runScripts:"dangerously",pretendToBeVisual:true,url:"https://chang64.com/"});
  const w=dom.window; w.addEventListener("error",e=>errors.push(e.message));
  const $=id=>w.document.getElementById(id);
  const cells=()=>$("board").children;
  const click=el=>el.dispatchEvent(new w.MouseEvent("click",{bubbles:true}));
  const isFlipped=()=>{const c=cells()[0].querySelector(".co.r");return c?c.textContent.trim()==="1":false;};
  const cellFor=sq=>{const f="abcdefgh".indexOf(sq[0]),r=8-parseInt(sq[1],10);return isFlipped()?(7-r)*8+(7-f):r*8+f;};
  const pieceCount=()=>$("board").querySelectorAll(".piece").length;
  await wait(700);
  const startGame=async(ms)=>{ if(/Start game|Lancer la partie/.test($("btnNew").textContent)){click($("btnNew"));await wait(ms||700);} };
  const restart=async(ms)=>{ click($("btnNew")); await wait(300); await startGame(ms); };
  T("app boots", errors.length===0, errors.join(" | "));

  console.log("\nENDGAME TRAINER");
  /* Les finales vivent dans Exercices, pas Defis (voir refreshCurrentMode) :
     ce test visait le mauvais onglet, et ne marchait que parce qu'un vieux
     bloc de code dans le gestionnaire de Defis demarrait une finale au
     hasard en arrivant sur cet onglet — au prix d'un vrai bug (un
     Roi+Dame contre Roi apparaissait sur l'echiquier partage sans aucune
     puce ni statut visible pour l'expliquer). Ce bloc mort a ete retire ;
     le test doit desormais demarrer une finale explicitement, comme le
     ferait vraiment un joueur. */
  click($("tab-puzzles")); await wait(600);
  T("puzzles pane shown", !$("pane-puzzles").className.includes("hide"));
  T("five endgames offered", $("egChips").children.length===5,
    Array.from($("egChips").children).map(c=>c.textContent).join(", "));
  click($("egChips").children[0]); await wait(400);
  T("position generated", pieceCount()>=3, pieceCount()+" pieces");
  /* Budgets desserres le 2026-09-06 : ils etaient cales sur le jeu parfait
     (12 pour Dame contre Roi, 34 pour Fou+Cavalier, soit l'optimum
     theorique), donc inatteignables pour qui apprend la finale. Ces deux
     nombres suivent ENDGAMES (ui3.js) et doivent etre repris ici a chaque
     changement : la constante est un const de portee script, invisible
     depuis le test. */
  T("target shown", $("egBudget").textContent==="16", $("egBudget").textContent);
  click($("egChips").children[1]); await wait(400);
  T("switching scenario works", $("egName").textContent==="Rook vs King" && $("egBudget").textContent==="26", $("egName").textContent);
  T("rook on the board", $("board").innerHTML.includes('data-p="wr"'));
  const before=pieceCount();
  click($("btnEgNew")); await wait(400);
  T("new position keeps the same material", pieceCount()===before, pieceCount()+" pieces");
  T("moves counter reset", $("egMoves").textContent==="0");

  /* Les identifiants de l'entraineur ont change : coordTime/coordTarget/
     coordScore n'existent plus, l'affichage passe par coordHud et ses champs
     chudTime, chudSquare, chudScore. Le test visait une interface disparue et
     plantait avant d'avoir rien verifie. */
  console.log("\nCOORDINATE TRAINER");
  /* Mis a jour le 2026-09-06 : le drill vivait dans Defis (tab-train), onglet
     supprime le 03/09. On y entre desormais par la carte "Coordonnees" du
     menu Resoudre, qui mene directement a l'ecran "Ready" en sautant le
     bouton intermediaire btnCoord du panneau (voir ui2.js, cardSolveCoord).
     Le clic sur tab-train rendait null et plantait avant toute verification :
     tout ce fichier a partir d'ici ne tournait plus depuis le 03/09. */
  click($("tab-puzzles")); await wait(500);
  click($("cardSolveCoord")); await wait(400);
  /* Un overlay attend le feu vert avant de lancer les trente secondes :
     perdre les deux premieres a comprendre ou on est, ca compte. */
  if(!$("readyBanner").classList.contains("hide")){click($("readyStart")); await wait(400);}
  /* 0:29 au-dessus de dix secondes, comme le Sprint (2026-12-09, coord_bandeau.js). */
  const sec=v=>v.includes(":")?(+v.split(":")[0])*60+(+v.split(":")[1]):parseFloat(v);
  T("timer started", sec($("chudTime").textContent)<30 && sec($("chudTime").textContent)>=28, $("chudTime").textContent);
  T("board emptied", pieceCount()===0, pieceCount()+" pieces");
  T("a square is asked for", /^[a-h][1-8]$/.test($("chudSquare").textContent), $("chudSquare").textContent);
  const target=$("chudSquare").textContent;
  click(cells()[cellFor(target)]); await wait(300);
  T("correct click scores", $("chudScore").textContent==="1", $("chudScore").textContent);
  const t2=$("chudSquare").textContent;
  const wrong="abcdefgh"[( "abcdefgh".indexOf(t2[0])+3)%8]+t2[1];
  click(cells()[cellFor(wrong)]); await wait(300);
  T("wrong click counted", $("chudMiss").textContent==="1", $("chudMiss").textContent);
  /* isFlipped() lit les reperes de colonnes, or l'entrainement aux
     coordonnees les masque volontairement : c'est tout son interet. On
     verifie donc le retournement par son effet observable, en cliquant la
     case demandee selon la grille inversee et en constatant que ca marque. */
  click($("coordSide").children[1]); await wait(250);
  T("side button reflects the choice",
    $("coordSide").children[1].getAttribute("aria-pressed")==="true");
  const avant=+$("chudScore").textContent;
  const cible=$("chudSquare").textContent.trim();
  const file="abcdefgh".indexOf(cible[0]), rank=+cible[1];
  const idxFlip=(rank-1)*8+(7-file);
  click(cells()[idxFlip]); await wait(300);
  T("board can be flipped mid-drill", +$("chudScore").textContent===avant+1,
    "score "+avant+" -> "+$("chudScore").textContent);
  const atteint=+$("chudScore").textContent;
  click($("btnCoord")); await wait(400);
  /* Le record doit refleter le score reellement atteint, quel qu'il soit :
     figer une valeur obligerait a retoucher le test des qu'on ajoute une
     etape en amont. */
  T("drill stops and saves", +$("coordBest").textContent===atteint,
    "record "+$("coordBest").textContent+" pour un score de "+atteint);
  T("pieces come back", pieceCount()>=3, pieceCount()+" pieces");

  console.log("\nDRAG AND DROP");
  w.eval("colorMode='w';myColor=W"); click($("tab-play")); await wait(600);   /* Blancs : au hasard par defaut depuis le 24/11 */
  await startGame();
  const rect={left:0,top:0,width:400,height:400,right:400,bottom:400};
  $("board").getBoundingClientRect=()=>rect;
  const pt=(sq)=>{const i=cellFor(sq);return {x:(i%8)*50+25,y:Math.floor(i/8)*50+25};};
  const send=(type,p)=>$("board").dispatchEvent(new w.MouseEvent(type,{bubbles:true,clientX:p.x,clientY:p.y}));
  const from=pt("e2"),to=pt("e4");
  send("pointerdown",from);
  send("pointermove",{x:from.x+20,y:from.y-20});
  send("pointermove",{x:to.x,y:to.y});
  T("ghost piece follows the pointer", w.document.querySelectorAll(".dragghost").length===1);
  send("pointerup",to);
  await wait(1200);
  T("drag played the move", $("sheet").textContent.includes("e4"), $("sheet").textContent.replace(/\s+/g," ").trim().slice(0,20));
  T("ghost removed", w.document.querySelectorAll(".dragghost").length===0);
  const sheetNow=$("sheet").textContent;
  const p1=pt("a7"),p2=pt("a5");
  send("pointerdown",p1); send("pointermove",{x:p2.x,y:p2.y}); send("pointerup",p2);
  await wait(600);
  T("cannot drag the opponent's pieces", $("sheet").textContent===sheetNow);
  T("clicking still works after dragging", (()=>{const i=cellFor("d2");click(cells()[i]);return $("board").querySelectorAll(".dot,.ring").length>0;})());

  console.log("\nSTOCKFISH");
  /* Le bouton dedie a disparu : "Analyser la partie" charge Stockfish tout
     seul au premier clic. Il faut d'abord finir la partie en cours, sinon le
     bouton reste verrouille comme le reste des commandes de jeu. */
  click($("btnResign")); await wait(200);
  click($("btnResign")); await wait(400);
  T("button present", !!$("btnAnalyse"));
  T("honest default message", /never helps you while you play/.test($("sfStatus").textContent));
  click($("btnAnalyse")); await wait(2500);
  T("failure handled gracefully", /could not start|Fetching|Downloading/.test($("sfStatus").textContent), $("sfStatus").textContent);
  T("app still alive after failure", $("board").children.length===64);

  console.log("\nINSTALL");
  T("install button hidden until the browser offers it", $("btnInstall").className.includes("hide"));

  console.log("\nJS errors:", errors.join(" | ")||"none");
  process.exit(0);
})();
