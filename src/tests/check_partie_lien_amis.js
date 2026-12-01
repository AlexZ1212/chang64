/* Verification automatique de chang64.
   Lancement : node tests/check_partie_lien_amis.js
   Le site doit avoir ete construit au prealable : node build_site.js

   Deux defauts releves le 01/12 en testant le site en ligne avec deux comptes :
   1. Apres une partie en direct finie, l'adresse gardait #partie=… dans les
      autres ecrans (Apprendre) : recharger rouvrait la partie finie et sa
      fenetre de fin (directLire -> directBrancher). Desormais, hors de l'ecran
      de la partie, une partie finie ne garde pas son adresse ; une partie en
      cours la garde (recharger y ramene), une revanche qui commence la remet.
   2. /api/compte/amis partait 2 ou 3 fois de suite : cpaCharger ne gardait la
      liste qu'une fois la reponse arrivee. Desormais une seule requete a la
      fois ; force en lance une neuve ; une erreur ne bloque pas la suivante. */
const path = require("path");
const { ouvrir } = require("./outils/page_langue.js");
let ok = 0, ko = 0;
const T = (n, c, d) => { if (c) { ok++; console.log("  OK   " + n); } else { ko++; console.log("  FAIL " + n + (d !== undefined ? "  -> " + d : "")); } };
const attendre = ms => new Promise(r => setTimeout(r, ms));
const MEMBRE = w => w.localStorage.setItem("chang64:compte", JSON.stringify({ pseudo: "Moi", cle: "moi", version: 1, dev: "abc123", n: 0, sync: 0 }));
const ID = "aaaaaaaaaaaa";
const ETAT = phase => `{phase:"${phase}",moi:"b",cad:[600,5],coups:[],id:"${ID}",n:1,la:{b:true,n:true},rev:{b:false,n:false},b:"Moi",nr:"Lea",tb:600000,tn:600000,fin:${phase === "fin" ? '{r:"0-1",m:"abandon"}' : "null"}}`;

(async () => {
  const w = await ouvrir("fr", { attente: 2400, avant: MEMBRE });
  const ev = s => w.eval(s);
  T("le compte et les parties en direct sont charges", ev("typeof cpaCharger") === "function" && ev("typeof directLienMaj") === "function" && ev("typeof directLire") === "function");

  console.log("--- 1. #partie= apres une partie ---");
  /* Une partie branchee a la main : pas de serveur ici. */
  const brancher = phase => ev(`directJeu=new Game();directSan=[];directE=null;directId="";setMode("friend");directF=null;directId="${ID}";directE=${ETAT(phase)};window.history.replaceState(null,"",location.pathname+"#partie=${ID}");1`);
  /* Ce qui rouvrait la partie : avec #partie= dans l'adresse, le chargement rebranche la partie. */
  ev(`window.__branche="";window.__vrai=directBrancher;directBrancher=id=>{window.__branche=id;};directId="";window.history.replaceState(null,"",location.pathname+"#partie=${ID}");directLire();directBrancher=window.__vrai;1`);
  T("cause : une adresse avec #partie= rebranche la partie au chargement", ev("window.__branche") === ID, ev("window.__branche"));

  brancher("fin");
  ev(`setMode("apprendre");1`); await attendre(100);
  T("partie finie, passage dans Apprendre : #partie= retire", ev("location.hash") === "", ev("location.hash"));
  ev(`window.__branche="";window.__vrai=directBrancher;directBrancher=id=>{window.__branche=id;};directId="";directLire();directBrancher=window.__vrai;1`);
  T("… et recharger ne rouvre plus la partie finie", ev("window.__branche") === "", ev("window.__branche"));

  brancher("jeu");
  ev(`setMode("apprendre");1`); await attendre(100);
  T("partie en cours, passage dans Apprendre : #partie= garde (recharger y ramene)", ev("location.hash") === "#partie=" + ID, ev("location.hash"));

  brancher("fin");
  ev(`directLienMaj();1`);
  T("partie finie, sur son ecran : #partie= garde", ev("location.hash") === "#partie=" + ID, ev("location.hash"));
  ev(`mode="apprendre";directLienMaj();1`);
  T("partie finie pendant qu'on est ailleurs (etat recu) : #partie= retire", ev("location.hash") === "", ev("location.hash"));
  ev(`directE=${ETAT("debut")};directE.n=2;directLienMaj();1`);
  T("une revanche qui commence remet #partie=", ev("location.hash") === "#partie=" + ID, ev("location.hash"));
  ev(`window.history.replaceState(null,"",location.pathname+"#line=e2e4");directLienMaj();1`);
  T("… sans ecraser un autre fragment de l'adresse", ev("location.hash") === "#line=e2e4", ev("location.hash"));
  brancher("fin");
  ev(`window.history.replaceState(null,"",location.pathname+"#partie=bbbbbbbbbbbb");setMode("apprendre");1`); await attendre(100);
  T("l'adresse d'une autre partie n'est pas touchee", ev("location.hash") === "#partie=bbbbbbbbbbbb", ev("location.hash"));
  ev(`window.history.replaceState(null,"",location.pathname);directF=null;directE=null;directId="";1`);

  console.log("--- 2. /api/compte/amis une seule fois ---");
  ev(`cp=cp||{pseudo:"Moi"};cpaListe=null;cpaEnCours=null;window.__n=0;window.__ok=[];
    cpApi=(m,r)=>{if(r!=="amis")return Promise.resolve({s:404});window.__n++;const k=window.__n;return new Promise(res=>window.__ok.push(()=>res({s:200,j:{amis:[{p:"Zoe"}],k:k}})));};1`);
  ev(`window.__r=[cpaCharger(),cpaCharger(),cpaCharger()];1`);
  T("trois demandes ensemble : une seule requete", ev("window.__n") === 1, ev("window.__n"));
  ev(`window.__ok.shift()();1`); await attendre(20);
  const memes = await w.eval(`Promise.all(window.__r).then(l=>l.every(x=>x&&x.amis&&x.amis[0].p==="Zoe"&&x===l[0]))`);
  T("… et les trois recoivent la meme liste", memes === true);
  ev(`window.__r2=cpaCharger();1`); await attendre(10);
  T("dans la minute : la liste gardee, pas de requete", ev("window.__n") === 1, ev("window.__n"));
  ev(`window.__f=cpaCharger(true);window.__g=cpaCharger();1`);
  T("force (apres un ajout) : une requete neuve, que l'appel suivant reprend", ev("window.__n") === 2 && ev("window.__f===window.__g"), ev("window.__n"));
  ev(`window.__ok.shift()();1`); await attendre(20);
  T("… et la liste gardee est la neuve", ev("cpaListe.k") === 2, ev("cpaListe&&cpaListe.k"));
  ev(`cpaListe=null;cpApi=()=>{window.__n++;return Promise.reject(new Error("reseau"));};1`);
  await w.eval(`cpaCharger().catch(()=>1)`); await attendre(10);
  ev(`cpApi=(m,r)=>{window.__n++;return Promise.resolve({s:200,j:{amis:[],k:9}});};1`);
  await w.eval(`cpaCharger()`); await attendre(10);
  T("une requete en echec ne bloque pas la suivante", ev("cpaListe&&cpaListe.k") === 9, ev("cpaListe&&cpaListe.k"));
  ev(`cpaListe=null;window.__n=0;cpApi=(m,r)=>{window.__n++;return new Promise(()=>{});};cpaCharger();cp={pseudo:"Autre"};cpaCharger();1`);
  T("changement de compte pendant la requete : une requete pour le nouveau", ev("window.__n") === 2, ev("window.__n"));

  w.close();
  console.log("\n" + ok + " OK, " + ko + " FAIL");
  process.exit(ko ? 1 : 0);
})().catch(e => { console.log("  FAIL plantage -> " + (e && e.stack || e)); console.log("\n" + ok + " OK, " + (ko + 1) + " FAIL"); process.exit(1); });
