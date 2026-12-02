// Fenetre Bravo figee : medaille 3D a plusieurs instants de bxEntree/bxPivote, reflet au milieu.
const fs=require("fs"),path=require("path");const src=process.argv[2],out=process.argv[3];
const B=fs.readFileSync(path.join(src,"badges.js"),"utf8");
const code=B.slice(B.indexOf("const BX_METAUX="),B.indexOf("/* ---------- Compteurs"));
const md=JSON.parse(fs.readFileSync(path.join(src,"badges-medailles.json"),"utf8"));
const bxMedaille=new Function("bxMedailles",code+";return bxMedaille;")(md);
const T=fs.readFileSync(path.join(src,"template.html"),"utf8").split("\n");
const css=T.filter(l=>/^\.bx-(socle|rayons|halo|piece3d)|^\.bx-medaille \.bx-reflet/.test(l)).join("\n");
const etats=["none","rotateY(-60deg) scale(.8)","rotateY(-120deg) scale(.6)","rotateY(-200deg) scale(.7)","translateY(-30px) scale(.5) rotateY(-400deg)"];
const reflets=["translateX(-140px)","translateX(0px)","translateX(-30px)","translateX(30px)","translateX(0px)"];
const ids=["jeu_niv6","solved_1","_profil","streak_7"].filter(k=>md[k]);
let h='<!doctype html><meta charset="utf-8"><style>body{margin:0;background:#1d2422;padding:10px}'+css+'.l{display:flex;gap:10px;flex-wrap:wrap}.bx-rayons,.bx-halo{opacity:1}</style>';
for(const id of ids){h+='<div class="l">';etats.forEach((e,i)=>{h+='<div class="bx-socle" style="margin:0"><div class="bx-rayons"></div><div class="bx-halo"></div><div class="bx-piece3d" style="transform:'+e+'">'+bxMedaille(id,true).replace('class="bx-reflet"','class="bx-reflet" style="transform:'+reflets[i]+'"')+'</div></div>';});h+='</div>';}
fs.writeFileSync(out,h);console.log(ids, css.split("\n").length+" regles");
