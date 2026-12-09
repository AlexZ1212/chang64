/* ==========================================================
   WEB APP : TUTORIEL ET SUGGESTION D'INSTALLATION (2026-11-16)
   ========================================================== */
/* Une ligne "Installer l'app" dans le menu ouvre une vue qui en explique
   les benefices et les etapes, en commencant par l'appareil du visiteur
   (iPhone et iPad, Android, ordinateur). Quand le navigateur le permet
   (beforeinstallprompt, voir ui3.js), un bouton installe directement.
   Une suggestion discrete apparait dans le bilan de seance (fin de serie,
   jamais pendant le jeu), au plus une fois tous les 14 jours, sur
   telephone et si l'app n'est pas deja installee. Colle apres themes.js. */
function appPlateforme(){
  const ua=navigator.userAgent||"";
  if(/iPhone|iPad|iPod/.test(ua)||(/Macintosh/.test(ua)&&navigator.maxTouchPoints>1))return "ios";
  if(/Android/.test(ua))return "android";
  return "ordi";
}
function appEtapes(p){
  const li=l=>"<ol class=\"app-etapes\">"+l.map(x=>"<li>"+echapper(t(x))+"</li>").join("")+"</ol>";
  if(p==="ios")return "<h4>"+echapper(t("On iPhone and iPad (Safari)"))+"</h4>"+li(["Tap the Share button (the square with an arrow pointing up).","Choose “Add to Home Screen”.","Tap “Add”."]);
  if(p==="android")return "<h4>"+echapper(t("On Android (Chrome)"))+"</h4>"+li(["Open the Chrome menu (⋮).","Choose “Install app” or “Add to Home screen”."]);
  return "<h4>"+echapper(t("On a computer (Chrome, Edge)"))+"</h4>"+li(["Click the install icon at the right of the address bar."]);
}
function appVue(){
  const v=$("menuAppVue");if(!v)return;
  const p=appPlateforme(),deja=typeof estDejaInstallee==="function"&&estDejaInstallee();
  const avantages=["Full screen, without the browser bar.","An icon on your home screen, one tap away.","Works offline for what is already loaded.","Nothing to update: always the latest version."];
  /* Sur iPhone et iPad, les notifications de la correspondance n'existent que dans l'app installee (notifs.js). */
  if(p==="ios")avantages.push("Be notified when it's your turn in a correspondence game: on iPhone and iPad, only the installed app can do that.");
  let h='<p class="app-intro">'+echapper(t("chang64 installs like an app, for free, without going through a store."))+"</p>"+
    '<ul class="app-avantages">'+avantages.map(x=>"<li>"+echapper(t(x))+"</li>").join("")+"</ul>";
  if(deja)h+='<p class="app-deja">'+echapper(t("Already installed. Thanks!"))+"</p>";
  else{
    h+='<p class="tiroir-section">'+echapper(t("How to install it"))+"</p>";
    if(installEvent)h+='<button type="button" class="btn primary app-installer" data-app-installer>'+echapper(t("Install now"))+"</button>";
    h+='<div class="app-bloc">'+appEtapes(p)+"</div>";
    h+='<details class="app-autres"><summary>'+echapper(t("Other devices"))+"</summary>"+["ios","android","ordi"].filter(x=>x!==p).map(appEtapes).join("")+"</details>";
  }
  poserHtml(v,h);
}
{
  /* Vue « app » du menu (point « menu:vue », aiguillage.js). */
  abonner("menu:vue","webapp",{avant(ev){
    const nom=ev.args[0];
    const v=$("menuAppVue");
    if(nom!=="app"){if(v)v.hidden=true;return;}
    for(const e of document.querySelectorAll("#menuTiroir .tiroir-vue"))e.hidden=e!==v;
    $("menuTitre").textContent=t("Install the app");
    $("menuRetour").hidden=false;
    appVue();
    if(v){v.scrollTop=0;if(!mouvementCalme()&&v.animate)v.animate([{opacity:0,transform:"translateX(18px)"},{opacity:1,transform:"none"}],{duration:260,easing:"cubic-bezier(.22,.7,.3,1)"});}
    ev.remplacer(undefined);
  }});
}
document.addEventListener("click",e=>{
  if(e.target.closest("[data-vue-app]")){menuVue("app");return;}
  if(e.target.closest("[data-app-installer]")&&installEvent){
    installEvent.prompt();
    Promise.resolve(installEvent.userChoice).catch(()=>{}).then(()=>{installEvent=null;appVue();});
  }
});
/* Ligne du menu : masquee dans l'app deja installee. */
{const l=$("menuAppLigne");if(l&&typeof estDejaInstallee==="function"&&estDejaInstallee())l.hidden=true;}
/* Suggestion dans le bilan de seance. */
const APP_SUGG_CLE="chang64:suggestionApp",APP_SUGG_DELAI=14*864e5;
/* Point « bilan:ouvrir » (aiguillage.js, 2026-11-29) : apres le coeur, comme
   l'ancienne enveloppe. */
abonner("bilan:ouvrir","webapp",()=>{
  const z=$("bilanApp");if(!z)return;
  let dernier=0;try{dernier=+(localStorage.getItem(APP_SUGG_CLE)||0);}catch(e){}
  const montrer=appPlateforme()!=="ordi"&&!(typeof estDejaInstallee==="function"&&estDejaInstallee())&&Date.now()-dernier>APP_SUGG_DELAI;
  z.hidden=!montrer;
  if(montrer){
    try{localStorage.setItem(APP_SUGG_CLE,String(Date.now()));}catch(e){}
    $("bilanAppTexte").textContent=t("Play faster: install the app on your phone.");
    const b=$("bilanAppBouton");b.textContent=t("Install the app");
    b.onclick=()=>{bilanFermer();menuOuvrir();menuVue("app");};
  }
});
/* Accessibilite : l'adresse pour signaler un obstacle. */
{const c=$("a11yContact");if(c)c.textContent=t("Something gets in your way? Write to us at {email}.",{email:"contact@chang64.com"});}
/* Rechargement au retour apres une longue absence (2026-12-09, choix
   d'Alexandre : 30 minutes). Sur iPhone, une web app laissee en
   arriere-plan puis rouverte ne repond parfois plus aux touchers (defaut
   connu de Safari, bugs WebKit 226848 et 211018) ; seule une relance la
   remet en route. Apres plus de 30 minutes d'absence, on recharge donc la
   page au retour : la progression est deja enregistree, la partie contre
   l'ordinateur aussi (savePlay, ui2.js), une partie en direct se rouvre par
   son adresse. Seulement dans l'app installee (estDejaInstallee, ui3.js),
   jamais hors ligne. */
const APP_RETOUR_MAX=30*60e3;
let appCacheeDepuis=0;
function appRetour(){
  const depuis=appCacheeDepuis;appCacheeDepuis=0;
  if(!depuis||Date.now()-depuis<APP_RETOUR_MAX)return false;
  if(!(typeof estDejaInstallee==="function"&&estDejaInstallee()))return false;
  if(navigator.onLine===false)return false;
  location.reload();
  return true;
}
document.addEventListener("visibilitychange",()=>{if(document.hidden)appCacheeDepuis=Date.now();else appRetour();});
