/* Verification automatique de chang64.
   Lancement : node tests/check_nulle_revanche.js
   Le site doit avoir ete construit au prealable : node build_site.js

   Partie en direct, ecran etroit (2026-12-01, choix d'Alexandre) : la nulle
   proposee et la revanche etaient sous l'echiquier, invisibles sans defiler.
   - nulle : une rangee « X propose la nulle. [Accepter] [Refuser] » sous la
     pendule de l'adversaire ; ses boutons font ce que font ceux du panneau ;
   - fin (2026-12-02) : « X te propose une revanche. » avec Accepter et Refuser,
     « Tu as propose une revanche. », « X a refuse la revanche. » ou « X a
     quitte la partie. » dans la fenetre de fin, et jamais deux fois : sous
     l'echiquier seulement quand la fenetre est masquee ;
   - rien de tout ca contre l'ordinateur, dans un tournoi ni par
     correspondance. La mise en page a 360 et 768 px, dans les 10 langues :
     mesure_nulle_revanche.js (vrai Chrome). */
const { ouvrir } = require("./outils/page_langue.js");
let ok = 0, ko = 0;
const T = (n, c, d) => { if (c) { ok++; console.log("  OK   " + n); } else { ko++; console.log("  FAIL " + n + (d !== undefined ? "  -> " + d : "")); } };
const attendre = ms => new Promise(r => setTimeout(r, ms));
const MEMBRE = w => w.localStorage.setItem("chang64:compte", JSON.stringify({ pseudo: "Moi", cle: "moi", version: 1, dev: "abc123", n: 0, sync: 0 }));
const ETAT = (phase, rev, la, plus) => `(function(){directJeu=new Game();directSan=[];setMode("friend");directId="aaaaaaaaaaaa";resultDismissed=false;
  directE=Object.assign({phase:"${phase}",moi:"b",cad:[600,5],coups:[],id:"aaaaaaaaaaaa",n:1,la:${la},rev:${rev},b:"Moi",nr:"Lea",nulle:"",tb:600000,tn:600000,fin:${phase === "fin" ? '{r:"0-1",m:"abandon"}' : "null"}},${plus || "{}"});
  directMontrer();return 1})()`;

(async () => {
  const w = await ouvrir("fr", { attente: 2400, avant: MEMBRE });
  const ev = s => w.eval(s), d = w.document, $ = id => d.getElementById(id);
  const cache = id => $(id).classList.contains("hide");
  const texte = id => $(id).textContent.replace(/[  ]/g, " ");
  T("la rangee et la ligne existent, la rangee juste apres la pendule de l'adversaire", !!$("directNulleRangee") && !!$("resultRevanche") && $("clockTop").nextElementSibling === $("directNulleRangee"));
  T("la ligne de revanche est au-dessus des boutons de la fenetre de fin", !!($("resultRevanche").compareDocumentPosition($("resultNew")) & 4));

  console.log("--- Nulle ---");
  ev(`window.__oui=0;window.__non=0;directF={nulle(){window.__oui++},nulleNon(){window.__non++},fermer(){},reste(){return 600000}};1`);
  ev(ETAT("jeu", "{b:false,n:false}", "{b:true,n:true}", '{nulle:"n"}').replace("directMontrer();", "directF=directF;directMontrer();"));
  T("nulle proposee par l'adversaire : rangee visible, avec son nom", !cache("directNulleRangee") && texte("directNulleTexte") === "Lea propose la nulle.", texte("directNulleTexte"));
  T("boutons Accepter et Refuser traduits", texte("btnDirectNulleOui") === "Accepter" && texte("btnDirectNulleNon") === "Refuser", texte("btnDirectNulleOui") + " / " + texte("btnDirectNulleNon"));
  $("btnDirectNulleOui").click(); $("btnDirectNulleNon").click();
  T("ses boutons acceptent et refusent comme ceux du panneau", ev("window.__oui") === 1 && ev("window.__non") === 1, ev("window.__oui") + "/" + ev("window.__non"));
  ev(`directE.nulle="b";directMontrer();1`);
  T("nulle proposee par moi : pas de rangee", cache("directNulleRangee"));
  ev(`directE.nulle="";directMontrer();1`);
  T("pas de nulle : pas de rangee", cache("directNulleRangee"));

  console.log("--- Revanche dans la fenetre de fin ---");
  ev(ETAT("fin", "{b:false,n:true}", "{b:true,n:true}")); await attendre(50);
  T("l'adversaire propose une revanche : la ligne le dit", !cache("resultRevanche") && texte("resultRevanche") === "Lea te propose une revanche.", texte("resultRevanche"));
  T("Accepter et Refuser a la place de Revanche", !cache("resultRevancheDuo") && cache("resultNew") && texte("resultRevancheOui") === "Accepter" && texte("resultRevancheNon") === "Refuser");
  T("rien n'est repete sous l'echiquier : ni message ni Revanche, Quitter reste", cache("directStatus") && cache("btnDirectRevanche") && cache("btnDirectRevancheNon") && !cache("btnDirectQuitter"));
  ev(`window.__oui=0;window.__non=0;directF={revanche(){window.__oui++},revancheNon(){window.__non++},fermer(){},reste(){return 600000}};1`);
  $("resultRevancheOui").click(); $("resultRevancheNon").click();
  T("Accepter et Refuser partent au serveur", ev("window.__oui") === 1 && ev("window.__non") === 1, ev("window.__oui") + "/" + ev("window.__non"));
  $("resultClose").click(); await attendre(50);
  T("fenetre masquee : le message et ses deux boutons sont sous l'echiquier", !cache("directStatus") && texte("directStatus") === "Lea te propose une revanche." && !cache("btnDirectRevanche") && texte("btnDirectRevanche") === "Accepter" && !cache("btnDirectRevancheNon") && cache("btnDirectQuitter"), texte("directStatus") + " / " + texte("btnDirectRevanche"));
  $("btnDirectRevanche").click(); $("btnDirectRevancheNon").click();
  T("ses boutons repondent aussi", ev("window.__oui") === 2 && ev("window.__non") === 2);
  ev(ETAT("fin", "{b:false,n:false}", "{b:true,n:true}", '{revNon:"b"}')); await attendre(50);
  T("j'ai refuse : la fenetre redevient ordinaire", cache("resultRevanche") && cache("resultRevancheDuo") && !cache("resultNew") && texte("resultNew") === "Revanche" && !$("resultNew").disabled);
  ev(ETAT("fin", "{b:false,n:false}", "{b:true,n:true}", '{revNon:"n"}')); await attendre(50);
  T("l'adversaire a refuse : c'est dit, et on ne redemande pas", texte("resultRevanche") === "Lea a refusé la revanche." && cache("resultNew") && cache("resultRevancheDuo"), texte("resultRevanche"));
  $("resultClose").click(); await attendre(50);
  T("refus, fenetre masquee : dit sous l'echiquier, sans Revanche, Quitter la", texte("directStatus") === "Lea a refusé la revanche." && cache("btnDirectRevanche") && !cache("btnDirectQuitter"));
  T("la rangee de nulle n'est plus la en fin de partie", cache("directNulleRangee"));
  ev(ETAT("fin", "{b:true,n:false}", "{b:true,n:true}")); await attendre(50);
  T("j'ai propose la revanche : la phrase, et le bouton attend", texte("resultRevanche") === "Tu as proposé une revanche." && $("resultNew").disabled && texte("resultNew") === "En attente de Lea", texte("resultRevanche") + " / " + texte("resultNew"));
  ev(ETAT("fin", "{b:true,n:false}", "{b:true,n:false}")); await attendre(50);
  T("l'adversaire est parti : la ligne le dit", /^Lea a quitté la partie/.test(texte("resultRevanche")), texte("resultRevanche"));
  ev(ETAT("fin", "{b:false,n:false}", "{b:true,n:true}")); await attendre(50);
  T("personne ne demande rien : pas de ligne", cache("resultRevanche"));
  ev(ETAT("fin", "{b:false,n:true}", "{b:true,n:true}", '{ar:"t1"}')); await attendre(50);
  T("partie d'un tournoi : pas de ligne (pas de revanche)", cache("resultRevanche"));
  ev(ETAT("fin", "{b:false,n:true}", "{b:true,n:true}", "{cad:[259200,0]}")); await attendre(50);
  T("par correspondance : pas de ligne", cache("resultRevanche"));

  console.log("--- Ailleurs ---");
  ev(ETAT("fin", "{b:false,n:true}", "{b:true,n:true}")); await attendre(50);
  ev(`directQuitter(true);setMode("play");1`); await attendre(50);
  T("quitter la partie : ni rangee ni ligne, et le bouton de la fenetre est remis", cache("directNulleRangee") && cache("resultRevanche") && cache("resultRevancheDuo") && !cache("resultNew") && !$("resultNew").disabled);
  ev(ETAT("jeu", "{b:false,n:false}", "{b:true,n:true}", '{nulle:"n"}'));
  ev(`setMode("apprendre");1`); await attendre(50);
  T("autre ecran pendant une nulle proposee : la rangee ne suit pas", cache("directNulleRangee"));
  ev(`directF=null;directQuitter(true);1`);

  w.close();
  console.log("\n" + ok + " OK, " + ko + " FAIL");
  process.exit(ko ? 1 : 0);
})().catch(e => { console.log("  FAIL plantage -> " + (e && e.stack || e)); console.log("\n" + ok + " OK, " + (ko + 1) + " FAIL"); process.exit(1); });
