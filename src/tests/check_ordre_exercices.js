/* Verification automatique de chang64.
   Lancement : node tests/check_ordre_exercices.js
   Le site doit avoir ete construit au prealable : node build_site.js

   L'enonce d'un exercice doit venir avant les compteurs : c'est lui qui dit
   quoi faire. Les six tuiles de statistiques en tete repoussaient la consigne
   sous la ligne de flottaison sur telephone. */
const fs=require("fs"),jd=require("jsdom");
const html=require("./outils/page_langue.js").lire(require("path").join(__dirname,"..","site","index.html"));
let ok=0,ko=0;
const T=(n,c,d)=>{if(c){ok++;console.log("  OK   "+n)}else{ko++;console.log("  FAIL "+n+(d?"  -> "+d:""))}};
const dom=new jd.JSDOM(html,{runScripts:"dangerously",pretendToBeVisual:true,url:"https://chang64.com/",virtualConsole:new jd.VirtualConsole()});
const w=dom.window,d=w.document;
setTimeout(async()=>{
  d.getElementById("tab-puzzles").click();
  await new Promise(r=>setTimeout(r,500));

  console.log("\n--- L'enonce vient avant les statistiques ---");
  const pane=d.getElementById("pane-puzzles");
  const pos=id=>{const e=d.getElementById(id);let n=0,w2=d.createTreeWalker(pane,1);
    while(w2.nextNode()){n++; if(w2.currentNode===e)return n;} return 1e9;};
  T("le theme precede les compteurs", pos("exTheme")<pos("stSolved"), "theme "+pos("exTheme")+" vs stats "+pos("stSolved"));
  T("l'enonce precede les compteurs", pos("exQuest")<pos("stSolved"));
  T("le statut precede les compteurs", pos("exStatus")<pos("stSolved"));
  /* Le chronometre du sprint a quitte le panneau : il est desormais au-dessus
     de l'echiquier, comme celui des coordonnees, pour rester sous les yeux
     pendant qu'on joue plutot qu'en dessous ou il fallait le chercher. */
  /* pos() ne parcourt que le panneau : le bandeau et l'echiquier n'y sont
     plus, il faut donc comparer sur le document entier. */
  const posDoc=id=>{const e=d.getElementById(id);let n=0,wk=d.createTreeWalker(d.body,1);
    while(wk.nextNode()){n++; if(wk.currentNode===e)return n;} return 1e9;};
  T("le chronometre Sprint est au-dessus de l'echiquier",
    posDoc("rushBar")<posDoc("board"),
    "rushBar "+posDoc("rushBar")+" vs echiquier "+posDoc("board"));
  T("et hors du panneau de l'exercice",
    !d.getElementById("exPanel").contains(d.getElementById("rushBar")));
  T("la barre de niveau est passee apres", pos("ladder")>pos("exStatus"));
  T("les deux rangees de compteurs sont apres", pos("stRating")>pos("exStatus"));

  console.log("\n--- Les libelles en anglais ---");
  /* Le record de Sprint vivait ici avant d'etre deplace dans Defis (voir
     rushBestTrain) : cette section ne l'annonce plus du tout, ni sous son
     ancien nom "Rush best" ni sous "Sprint best". */
  T("plus aucune trace du record Sprint ici", !/Rush best|Sprint best/.test(html));
  T("le mot of est bien pose", d.getElementById("lvlOf") && d.getElementById("lvlOf").textContent==="of",
     d.getElementById("lvlOf")&&d.getElementById("lvlOf").textContent);

  console.log("\n--- En francais ---");
  /* Page /fr/ depuis le 2026-10-25 (une page par langue). */
  const wf=await require("./outils/page_langue.js").ouvrir("fr",{attente:1000}),df=wf.document;
  df.getElementById("tab-puzzles").click();
  await new Promise(r=>setTimeout(r,400));
  const of_=df.getElementById("lvlOf");
  T("Niveau 1 sur X, plus 'of'", of_ && of_.textContent==="sur", of_&&of_.textContent);
  /* Dix paliers desormais (voir LEVELS dans ui.js) : le nombre affiche doit
     suivre, pas rester fige a l'ancien plafond de cinq. */
  const max_=df.getElementById("lvlMax");
  T("le plafond affiche est bien 8", max_ && max_.textContent==="8", max_&&max_.textContent);
  const lab=[...df.querySelectorAll("#pane-puzzles .stat span")].map(s=>s.textContent);
  T("plus aucune trace du record Sprint ici non plus", !lab.includes("Record Sprint")&&!lab.includes("Record Rush"), lab.join(", "));

  console.log("\n--- Rien n'a disparu ---");
  /* themeFilter retire de cette liste le 2026-09-07 : le menu deroulant de
     filtre par motif n'existe plus, il est remplace par la carte "Par motif"
     et son ecran de choix (voir check_entrainement_motif.js). Ce n'est donc
     pas une disparition accidentelle, qui est ce que cette liste surveille,
     mais un deplacement volontaire. On surveille a la place le bandeau qui
     signale l'aparte, dont la disparition serait au contraire un vrai
     defaut : sans lui on ne saurait plus qu'on est dans un mode ou le
     niveau ne bouge pas. */
  for(const id of ["exTheme","exQuest","exStatus","rushBar","ladder","lvlNum","lvlName",
                   "stSolved","stStreak","stBest","stRating","stDays","motifBandeau"])
    T(id+" present", !!d.getElementById(id));

  console.log("\n=== "+ok+" OK, "+ko+" FAIL ===");
  process.exit(ko?1:0);
},1500);
