/* Verification automatique de chang64.
   Lancement : node tests/check_pied_de_page.js

   Le menu du haut ne porte que quatre entrees et deborde deja sur telephone
   (458 px pour 362 disponibles). Finales, Lexique et Pieges d ouverture
   n etaient donc atteignables depuis aucune page de contenu, ni pour le
   visiteur ni pour les moteurs de recherche : ces pages ne recevaient aucun
   lien interne. Le pied de page les porte toutes. */
const fs=require("fs"),path=require("path");
const S=require("path").join(__dirname,"..","site");
let ok=0,ko=0;
const T=(n,c,d)=>{if(c){ok++;console.log("  OK   "+n)}else{ko++;console.log("  FAIL "+n+(d?"  -> "+d:""))}};

const fr=fs.readFileSync(S+"/fr/ouvertures/defense-sicilienne.html","utf8");
const en=fs.readFileSync(S+"/openings/sicilian-defense.html","utf8");

console.log("\n--- Meme pied de page que l'application, meme ordre ---");
{
  const app=require("./outils/page_langue.js").lire(S+"/index.html");
  /* La date de mise a jour (2026-10-18) est retiree de la comparaison :
     sur les pages de contenu elle vit hors du menu, dans p.pagedate. */
  const fa=((app.match(/<footer>([\s\S]*?)<\/footer>/)||[])[1]||"")
    .replace(/<span class="footdate"[^>]*>[^<]*<\/span>/,"");
  const liste=t=>[...t.matchAll(/>([^<>]+)</g)].map(m=>m[1].trim())
    .filter(x=>x&&x!=="|"&&x.length>2&&!/no tracking/.test(x));
  const enPage=fs.readFileSync(S+"/openings/sicilian-defense.html","utf8");
  const fp=(enPage.match(/<nav class="footnav"[^>]*>([\s\S]*?)<\/nav>/)||[])[1]||"";
  const a=liste(fa), b=liste(fp);
  T("meme contenu et meme ordre", JSON.stringify(a)===JSON.stringify(b),
    a.join(" | ")+"   VS   "+b.join(" | "));
}

console.log("\n--- Meme forme que les composants de l'application ---");
/* Les pages claires reprennent la pastille arrondie des onglets et du
   selecteur de langue. Seules les couleurs changent, prises dans les jetons
   du theme clair. Le texte sur le laiton doit etre clair et non fonce : le
   laiton du theme clair (#7E5409) est bien plus sombre que celui du theme
   sombre, et un texte fonce n'y donnerait que 2,7:1. */
{
  const css=(fr.match(/<style>([\s\S]*?)<\/style>/)||[])[1]||"";
  /* Menu refait le 2026-11-19 (choix d'Alexandre) : plus de pastille a moitie
     vide, des liens sur la ligne du logo, la rubrique en cours soulignee de
     l'accent, et un fil d'Ariane sous l'entete. */
  const regleMenu=(css.match(/\.sitenav\{[^}]*\}/)||[""])[0];
  T("menu sans pastille ni fond", regleMenu!=="" && !regleMenu.includes("border-radius:999px") && !regleMenu.includes("background-color"));
  T("rubrique en cours soulignee de l'accent, texte clair", /\.sitenav \[aria-current="page"\]\{[^}]*color:var\(--chalk\)[^}]*border-bottom-color:var\(--brass\)/.test(css));
  T("fil d'Ariane visible sous l'entete", /<\/header>\s*<\/div>\s*<div class="wrap">\s*<nav class="fil" aria-label="Fil d'Ariane"><a href="\/fr\/">Accueil<\/a>/.test(fr));
  T("indices de defilement : degrade et fleche des deux cotes", (css.match(/\.sitenav::(before|after)\{[^}]*linear-gradient/g)||[]).length===2 && css.includes('content:"‹"') && css.includes('content:"›"'));
  T("langue en pastille, meme rayon que l'application", /\.langsw\{[^}]*border-radius:var\(--r\)/.test(css));
  /* Depuis le 2026-10-25, la langue courante s'affiche seule (summary) et la
     liste des six langues s'ouvre dessous. */
  /* Refonte UI, lot 5 (2026-12-06, Alexandre : « Il faut meme epaisseur de
     contour, meme hauteur de bouton ») : dans les pages, le bouton de langue
     tient la place du bouton du menu de l'application. Il n'a donc plus de
     pastille pleine dans un cadre, mais un seul filet, comme lui ; le fond
     releve ne vient qu'au survol ou quand la liste est ouverte. Les hauteurs
     sont gardees par check_pages_a_lire.js. */
  T("bouton de langue : un seul filet, sans pastille pleine dedans", /\.langsw\{[^}]*padding:0;[^}]*border:1px solid var\(--rule\)/.test(css) && !/\.langsw summary\{(?:[^}]*;)?background(?:-color)?:/.test(css));
  T("langue ouverte ou survolee : fond releve", /\.langsw\[open\] summary\{background-color:var\(--raise\)\}/.test(css) && /@media\(hover:hover\)\{\.langsw summary:hover\{background-color:var\(--raise\)\}\}/.test(css));
  T("langue active marquee dans la liste", /\.langmenu a\[aria-current="true"\]\{[^}]*background-color:var\(--raise\)/.test(css));
  /* la meme forme dans l'application, pour verifier qu'elles ne divergent pas */
  const app=require("./outils/page_langue.js").lire(S+"/index.html");
  const cssApp=(app.match(/<style>([\s\S]*?)<\/style>/)||[])[1]||"";
  /* Le defilement horizontal exige flex:1 1 100% : avec "auto", la rangee
     reste sur la ligne du logo et s'etire au lieu de defiler. Et la regle
     generique "header nav" ne doit pas s'appliquer au menu, son flex-wrap
     annulerait le defilement. */
  T("menu en defilement horizontal", /\.sitenav\{[^}]*overflow-x:auto/.test(css));
  /* Refonte UI, lot 5 (2026-12-06, demande d'Alexandre : le meme ordre sur
     telephone et sur ordinateur) : le menu des rubriques est sous le logo et
     les onglets a toutes les largeurs, plus seulement sur ecran etroit. */
  T("le menu passe sous le logo, a toutes les largeurs", /\.sitenav\{[^}]*grid-column:1\/-1;grid-row:3/.test(css));
  T("regle generique neutralisee sur le menu", /header nav:not\(\.sitenav\)/.test(css));
  /* La langue vient juste apres le logo, comme dans l'application : l'entete
     est en space-between, donc elle se place a l'oppose. */
  const ordre=(fr.match(/<header>([\s\S]*?)<\/header>/)||[])[1]||"";
  const pLogo=ordre.indexOf('class="brand"'), pLang=ordre.indexOf('class="langsw"'), pNav=ordre.indexOf('class="sitenav"');
  T("logo, menu, puis langue a l'oppose", pLogo<pNav && pNav<pLang, "logo "+pLogo+" menu "+pNav+" langue "+pLang);
  /* Le libelle du selecteur de langue des pages reprend celui de
     .langswitch summary dans l'application : JetBrains Mono en 600, corps
     11.5px, 10px de marge de chaque cote. Ce n'est pas la police du corps de
     texte mais celle du "64" de la marque. Comparaison sur les styles
     calcules, pas sur le code.
     Depuis le lot 5 de la refonte (2026-12-06), la marge du haut,
     l'interligne et les coins ne sont plus compares : dans les pages, le
     bouton prend la hauteur et le contour du bouton du menu (voir plus haut
     et check_pages_a_lire.js). */
  {
    const jd=require("jsdom");
    const win=f=>new jd.JSDOM(fs.readFileSync(f,"utf8"),{pretendToBeVisual:true,virtualConsole:new jd.VirtualConsole()}).window;
    const wa=win(S+"/index.html"), wb=win(S+"/fr/ouvertures/index.html");
    const sa=wa.getComputedStyle(wa.document.querySelector(".langswitch summary"));
    const sb=wb.getComputedStyle(wb.document.querySelector(".langsw summary"));
    /* Socle de la refonte (2026-12-06) : l'application ecrit ses polices et
       ses tailles par variable (var(--mono)...), que jsdom ne remplace pas.
       On lit donc la valeur de la variable dans la page, et on compare les
       deux ecritures sans tenir compte des guillemets ni des espaces. */
    const variable=(w,v)=>String(v).replace(/var\((--[a-z0-9-]+)\)/g,(m,n)=>{const d=new RegExp(n+":([^;}]+)").exec(w.document.querySelector("style").textContent);return d?d[1]:m;});
    const pareil=v=>String(v).replace(/'/g,'"').replace(/\s*,\s*/g,",");
    for(const k of ["fontSize","fontFamily","fontWeight","paddingLeft"])
      T("langue, "+k+" identique", pareil(variable(wa,sa[k]))===pareil(variable(wb,sb[k])), sa[k]+" vs "+sb[k]);
    const ca=wa.getComputedStyle(wa.document.querySelector(".langswitch"));
    const cb=wb.getComputedStyle(wb.document.querySelector(".langsw"));
    for(const k of ["borderRadius"])
      T("pastille, "+k+" identique", String(ca[k])===String(cb[k]), ca[k]+" vs "+cb[k]);
    const oa=[...wa.document.querySelectorAll(".langswitch .langmenu a")].map(b=>b.textContent.trim()).join("|");
    const ob=[...wb.document.querySelectorAll(".langsw .langmenu a")].map(b=>b.textContent.trim()).join("|");
    T("meme ordre des langues", oa===ob, oa+" vs "+ob);
  }
  T("l'application a bien la meme forme d'onglets", /\.tabs\{[^}]*border-radius:999px/.test(cssApp));
  T("et le meme rayon de selecteur", /\.seg\{[^}]*border-radius:var\(--r\)/.test(cssApp));
}

console.log("\n--- Un seul menu, dans l'entete ---");
/* Les six sections etaient repetees en haut et en bas, avec des contenus
   differents : quatre entrees en haut, six en bas. Deux menus divergents sur
   la meme page donnent l'impression d'un site incoherent. Ils sont unifies
   dans l'entete, et le pied de page revient a son role classique, le legal.
   "Jouer" a ete retire : le logo ramene deja a l'accueil. */
{
  const nav=(fr.match(/<nav class="sitenav">([\s\S]*?)<\/nav>/)||[])[1]||"";
  const items=[...nav.matchAll(/>([^<>]+)</g)].map(m=>m[1].trim()).filter(Boolean);
  T("six sections dans l'entete", items.length===6, items.join(", "));
  T("'Jouer' retire du menu", !items.includes("Jouer"), items.join(", "));
  const pied=(fr.match(/<nav class="footnav"[^>]*>([\s\S]*?)<\/nav>/)||[])[1]||"";
  const pitems=[...pied.matchAll(/>([^<>]+)</g)].map(m=>m[1].trim()).filter(Boolean);
  T("le pied de page ne repete plus les sections", !pitems.includes("Finales"), pitems.join(", "));
  T("le pied de page porte le legal", pitems.some(x=>/gales|notice/i.test(x)), pitems.join(", "));
}

console.log("\n--- Selecteur de langue, comme dans l'application ---");
/* Six langues depuis le 2026-10-25 : la langue courante en pastille, les
   autres dans une liste depliable, chacune vers la meme page dans sa langue. */
{
  const sw=(fr.match(/<details class="langsw"[^>]*>([\s\S]*?)<\/details>/)||[])[1]||"";
  T("selecteur present", sw.length>0);
  T("la langue courante est affichee", /<summary[^>]*>FR<\/summary>/.test(sw), (sw.match(/<summary[^>]*>[^<]*/)||[])[0]);
  T("les six langues sont proposees", ["English","Français","Español","Português","Deutsch","Русский"].every(n=>sw.includes(">"+n+"<")));
  T("la langue courante est marquee", /aria-current="true"[^>]*>Français</.test(sw));
  const swEn=(en.match(/<details class="langsw"[^>]*>([\s\S]*?)<\/details>/)||[])[1]||"";
  const lienFr=(swEn.match(/href="([^"]+)"[^>]*hreflang="fr"/)||[])[1];
  T("depuis l'anglais, FR mene a la page francaise", /^\/fr\//.test(lienFr||""), lienFr);
  const lienEn=(sw.match(/href="([^"]+)"[^>]*hreflang="en"/)||[])[1];
  T("depuis le francais, EN mene a la page anglaise", !/^\/fr\//.test(lienEn||""), lienEn);
}

console.log("\n--- Toutes les sections sont atteignables ---");
for(const [href,nom] of [["/fr/ouvertures/","Ouvertures"],["/fr/exercices/","Exercices"],
  ["/fr/apprendre/","Apprendre"],["/fr/finales/","Finales"],["/fr/pieges/","Pièges"],["/fr/lexique/","Lexique"]])
  T(nom+" liee depuis une page FR", fr.includes('href="'+href+'"')||fr.includes(">"+nom));
for(const href of ["/openings/","/puzzles/","/learn/","/endgames/","/traps/","/glossary/"])
  T(href+" liee depuis une page EN", en.includes('href="'+href+'"')||en.includes('aria-current'));

console.log("\n--- Les cibles existent vraiment ---");
const cibles=[...fr.matchAll(/<nav class="footnav"[\s\S]*?<\/nav>/g)][0][0];
const liens=[...cibles.matchAll(/href="([^"]+)"/g)].map(m=>m[1]);
/* Les liens legaux pointent vers des fragments (/#legal, /#privacy) : ces
   panneaux sont ouverts par l'application au chargement, pas par des pages
   distinctes. On verifie donc la page cible, sans le fragment. */
const morts=liens.filter(h=>{
  const p=h.split("#")[0]||"/";
  return !fs.existsSync(S+p+"index.html")&&!fs.existsSync(S+p);
});
T(liens.length+" liens verifies, aucun mort", morts.length===0, morts.join(", "));

console.log("\n--- La page courante n'est pas un lien vers elle-meme ---");
T("section courante marquee", /aria-current="page"/.test(fr), (fr.match(/<span aria-current="page">([^<]*)/)||[])[1]);

console.log("\n--- Present sur toutes les pages de contenu ---");
let sans=[],vus=0;
for(const dir of ["/openings","/fr/ouvertures","/learn","/fr/apprendre","/endgames","/glossary","/traps","/puzzles"]){
  if(!fs.existsSync(S+dir))continue;
  for(const f of fs.readdirSync(S+dir).filter(x=>x.endsWith(".html")).slice(0,40)){
    vus++;
    if(!fs.readFileSync(S+dir+"/"+f,"utf8").includes('class="footnav"'))sans.push(dir+"/"+f);
  }
}
T(vus+" pages verifiees, toutes avec le pied de page", sans.length===0, sans.slice(0,3).join(", "));

console.log("\n--- Accessibilite et style ---");
T("le menu est annonce comme navigation", /<nav class="footnav" aria-label="/.test(fr));
T("style applique", /\.footnav\{/.test(fr));
T("aucun tiret cadratin", !fr.includes("\u2014"), (fr.match(/.{20}\u2014.{20}/)||[])[0]||"");

console.log("\n--- Le dernier lien n'est jamais seul sur sa ligne ---");
/* Sur telephone, "Accessibilite" se retrouvait seul sur sa propre ligne, des
   deux cotes du site. Les deux derniers liens sont regroupes dans un
   .foot-pair insecable : ils passent a la ligne ensemble ou pas du tout. */
{
  const app=require("./outils/page_langue.js").lire(S+"/index.html");
  const fa=(app.match(/<footer>([\s\S]*?)<\/footer>/)||[])[1]||"";
  const pied=(fr.match(/<nav class="footnav"[^>]*>([\s\S]*?)<\/nav>/)||[])[1]||"";
  const paire=t=>(t.match(/<span class="foot-pair">([\s\S]*?)<\/span>/)||[])[1]||"";
  T("application : les deux derniers liens sont lies",
    /footPrefs/.test(paire(fa))&&/footAccess/.test(paire(fa)), paire(fa).slice(0,60));
  T("pages claires : les deux derniers liens sont lies",
    /prefs/.test(paire(pied))&&/accessibilite/.test(paire(pied)), paire(pied).slice(0,60));
  T("le groupe est bien le DERNIER du pied", /<\/span>\s*$/.test(pied.trim()), pied.trim().slice(-40));
  const jd=require("jsdom");
  const win=f=>new jd.JSDOM(fs.readFileSync(f,"utf8"),{pretendToBeVisual:true,virtualConsole:new jd.VirtualConsole()}).window;
  const wa=win(S+"/index.html"), wb=win(S+"/fr/ouvertures/index.html");
  for(const [nom,wx] of [["application",wa],["pages claires",wb]]){
    const el=wx.document.querySelector(".foot-pair");
    T(nom+" : le groupe est insecable", el&&wx.getComputedStyle(el).whiteSpace==="nowrap",
      el?wx.getComputedStyle(el).whiteSpace:"absent");
  }

  console.log("\n--- Meme aspect sur fond clair et sur fond fonce ---");
  /* Les deux pieds de page divergeaient : 13px contre 12.5px, pas
     d'interlettrage ni d'interlignage cote clair, et surtout une mise en
     page differente (rangee flex a gouttieres d'un cote, liens en ligne
     separes par des points medians de l'autre). */
  const sa=wa.getComputedStyle(wa.document.querySelector("footer"));
  const sb=wb.getComputedStyle(wb.document.querySelector("footer"));
  for(const k of ["fontSize","letterSpacing","lineHeight","textAlign"])
    T("pied de page, "+k+" identique", String(sa[k])===String(sb[k]), sa[k]+" vs "+sb[k]);
  /* Les liens se comparent sur les declarations et non sur les styles
     calcules : jsdom ne sait pas resoudre le raccourci "font:inherit" de
     .linkbtn et rend une taille heritee au lieu des 11.5px declares. */
  /* Extraction ancree sur un DEBUT de regle, commentaires retires au
     prealable. Sans l'ancrage, ".linkbtn{" tombait sur
     ".startline .linkbtn{font-size:13.5px}" declare plus haut ; sans le
     retrait des commentaires, une regle precedee d'un commentaire n'etait
     plus reconnue du tout et la comparaison passait sur du vide. */
  const sansCom=t=>t.replace(/\/\*[\s\S]*?\*\//g,"");
  const regle=(css,sel)=>((sansCom(css).match(new RegExp("(?:^|[};])\\s*"+sel.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")+"\\{([^}]*)\\}"))||[])[1]||"");
  const cssApp=(app.match(/<style>([\s\S]*?)<\/style>/)||[])[1]||"";
  const cssClair=(fr.match(/<style>([\s\S]*?)<\/style>/)||[])[1]||"";
  const rApp=regle(cssApp,".linkbtn"), rClair=regle(cssClair,".footnav a");
  T("les deux regles de lien ont bien ete trouvees", rApp.length>0&&rClair.length>0,
    "app "+rApp.length+" car., clair "+rClair.length+" car.");
  for(const [quoi,motif] of [["taille",/font-size:11\.5px/],["soulignement",/text-decoration:underline/]])
    T("liens, meme "+quoi, motif.test(rApp)&&motif.test(rClair), rApp+"  VS  "+rClair);
  T("liens, aucune graisse ajoutee sur fond clair", !/font-weight:[5-9]/.test(rClair), rClair);
  T("pas de rangee flex a gouttieres sur fond clair",
    !/\.footnav\{[^}]*display:flex/.test(cssClair), regle(cssClair,".footnav"));
  /* Barres verticales depuis le 2026-11-18 (demande d'Alexandre), plus de points medians. */
  T("des barres verticales separent les liens, comme dans l'application",
    (pied.match(/\|/g)||[]).length===4&&!/&middot;/.test(pied)&&!/&middot;/.test(fa), String((pied.match(/\|/g)||[]).length));
}

console.log("\n=== "+ok+" OK, "+ko+" FAIL ===");
process.exit(ko?1:0);
