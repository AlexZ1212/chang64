/* Verification automatique de chang64.
   Lancement : node tests/<fichier>.js  (depuis la racine des sources)
   Le site doit avoir ete construit au prealable : node build_site.js */
const SITE = require("path").join(__dirname, "..", "site");
const BASE = process.env.CHANG64_BASELINE || "";   /* site deja en ligne, facultatif */
const fs=require("fs"),jd=require("jsdom");
const html=require("./outils/page_langue.js").lire(""+SITE+"/index.html");
let ok=0,ko=0;
const T=(n,c,d)=>{if(c){ok++;console.log("  OK   "+n)}else{ko++;console.log("  FAIL "+n+(d?"  -> "+d:""))}};
const dom=new jd.JSDOM(html,{runScripts:"dangerously",pretendToBeVisual:true,url:"https://chang64.com/",virtualConsole:new jd.VirtualConsole()});
const w=dom.window,d=w.document;
setTimeout(async()=>{
  console.log("\n--- Le mot Accessibilite est visible dans le pied de page ---");
  const fa=d.getElementById("footAccess");
  T("lien present", !!fa);
  T("libelle explicite", (fa.textContent||"").trim()==="Accessibility", fa.textContent);

  console.log("\n--- Il mene bien a la section ---");
  fa.click();
  await new Promise(r=>setTimeout(r,150));
  T("panneau ouvert", !d.getElementById("pane-prefs").classList.contains("hide"));
  const h=d.getElementById("accessibilite");
  T("titre de section present", !!h && (h.textContent||"").trim().length>0, h&&h.textContent);
  T("la section prend le focus", d.activeElement===h, d.activeElement&&d.activeElement.id);
  T("focusable par programme uniquement", h.getAttribute("tabindex")==="-1");

  console.log("\n--- Les reglages sont bien dans cette section ---");
  const pos=t=>html.indexOf(t);
  T("annonces apres le titre", pos('id="segAnnounce"')>pos('id="accessibilite"'));
  T("clavier apres le titre", pos('id="kbdHelp"')>pos('id="accessibilite"'));
  T("themes avant le titre (hors accessibilite)", pos('id="boardThemes"')<pos('id="accessibilite"'));

  console.log("\n--- En francais ---");
  /* La page francaise /fr/ depuis le 2026-10-25 (une page par langue). */
  const wf=await require("./outils/page_langue.js").ouvrir("fr",{attente:800}),df=wf.document;
  df.getElementById("footAccess").click();
  await new Promise(r=>setTimeout(r,200));
  T("lien traduit", (df.getElementById("footAccess").textContent||"").trim()==="Accessibilité",
     df.getElementById("footAccess").textContent);
  T("titre traduit", (df.getElementById("accessibilite").textContent||"").trim()==="Accessibilité",
     df.getElementById("accessibilite").textContent);
  T("intro traduite", (df.getElementById("prefsA11yIntro").textContent||"").includes("sans souris"),
     df.getElementById("prefsA11yIntro").textContent);
  T("Preferences traduit aussi", (df.getElementById("footPrefs").textContent||"").trim()==="Préférences",
     df.getElementById("footPrefs").textContent);
  wf.close();

  console.log("\n--- Reperes de structure pour les lecteurs d'ecran ---");
/* Un lecteur d'ecran permet de sauter directement au contenu si la page
   declare ses reperes. Sans <main>, il faut parcourir toute la navigation a
   chaque page. Le lien d'evitement rend ce saut possible au clavier. */
T("landmark principal present", /<main[\s>]/.test(html));
T("landmark principal ferme", /<\/main>/.test(html));
T("navigation identifiee", /<nav[\s>]/.test(html));
T("navigation nommee", /<nav[^>]*aria-label=/.test(html));
T("lien d'evitement present", /class="skiplink"/.test(html));
T("il pointe vers le contenu", /href="#contenu"/.test(html) && /id="contenu"/.test(html));
T("invisible tant qu'il n'a pas le focus", /\.skiplink\{[^}]*left:-9999px/.test(html));
T("visible au focus", /\.skiplink:focus\{[^}]*left:0/.test(html));

console.log("\n--- Les textes a lire font au moins 12px ---");
/* WAVE signale tout texte sous 12px. La regle est pertinente pour ce qui se
   lit (notes, pied de page, descriptions de sections, verdicts d'analyse) et
   ne l'est pas pour les reperes tres courts poses dans un espace contraint :
   coordonnees de l'echiquier, numeros de coups, libelles sous un grand
   chiffre. Les agrandir degraderait l'echiquier sans rien apporter. */
{
  const css=(html.match(/<style>([\s\S]*?)<\/style>/)||[])[1]||"";
  /* On cherche la regle par son texte exact plutot que par une expression
     construite : plus simple et plus sur. */
  const taille=cle=>{
    const i=css.indexOf(cle);
    if(i<0)return null;
    /* Socle de la refonte (2026-12-06) : la taille peut passer par une
       variable de l'echelle (var(--t2)...) ; on lit alors sa valeur. */
    const m=css.slice(i,i+300).match(/font-size:\s*(?:([\d.]+)px|var\((--[a-z0-9-]+)\))/);
    if(m&&m[2]){const d=new RegExp(m[2]+":([\\d.]+)px").exec(css);return d?parseFloat(d[1]):null;}
    return m?parseFloat(m[1]):null;
  };
  for(const [sel,nom] of [
    [".note{","notes explicatives"],
    ["footer{margin-top:30px","pied de page"],
    [".explore a span{","descriptions de sections"],
    [".plyinfo .verdict{","verdicts d'analyse"]
  ]){
    const t=taille(sel);
    T(nom+" : "+t+"px", t!==null&&t>=12, String(t));
  }
}

console.log("\n=== "+ok+" OK, "+ko+" FAIL ===");
  process.exit(ko?1:0);
},1500);
