/* ==========================================================
   0c. SECOURS DU PROGRAMME (2026-11-28)
   ========================================================== */
/* Le programme est servi a part (fichiers /prog/, nommes par l'empreinte de
   leur contenu, voir programme_build.js). Une page gardee longtemps (onglet
   rouvert, cache du navigateur) peut citer des fichiers qu'une publication a
   remplaces depuis : le navigateur ne les trouve plus, et la page resterait
   affichee sans reagir. On la recharge alors une fois, pour prendre la
   version en ligne. Une fois par fichier et par onglet : si le fichier manque
   encore (hors ligne, par exemple), on n'insiste pas.
   Ecoute en phase de capture : l'erreur de chargement d'un script ne remonte
   pas jusqu'a window. Ce bloc reste dans la page, en ligne : il doit etre en
   place avant que le navigateur ne tente les fichiers du programme. */
window.addEventListener("error",function(e){
  var s=e&&e.target;
  if(!s||s.tagName!=="SCRIPT"||!/\/prog\//.test(s.src||""))return;
  /* Un lot charge a la demande (lots.js, 2026-11-29) a son propre repli : pas
     de rechargement, qui ferait perdre l'ecran en cours. */
  if(s.hasAttribute("data-lot"))return;
  try{
    var k="chang64:prog-recharge";
    if(sessionStorage.getItem(k)===s.src)return;
    sessionStorage.setItem(k,s.src);
  }catch(x){return;}
  location.reload();
},true);
