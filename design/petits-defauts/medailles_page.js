// Page temoin : vraies medailles (badges.js + badges-medailles.json), sans le site.
// node medailles_page.js <src> <sortie.html>
const fs=require("fs"),path=require("path");
const src=process.argv[2],out=process.argv[3];
const B=fs.readFileSync(path.join(src,"badges.js"),"utf8");
const code=B.slice(B.indexOf("const BX_METAUX="),B.indexOf("/* ---------- Compteurs"));
const md=JSON.parse(fs.readFileSync(path.join(src,"badges-medailles.json"),"utf8"));
const ids=Object.keys(md).filter(k=>Array.isArray(md[k]));
const avecOeil=ids.filter(k=>/oeil/.test(md[k][1]));
const f=new Function("bxMedailles",code+";return bxMedaille;");
const bxMedaille=f(md);
const grands=avecOeil.slice(0,6);
let h='<!doctype html><meta charset="utf-8"><style>body{margin:0;background:#1d2422;padding:8px;font:11px sans-serif;color:#ccc}'+
'.g{display:grid;grid-template-columns:repeat(16,64px);gap:4px}.g svg{width:60px;height:60px}.G svg{width:130px;height:130px}</style>';
h+='<div class="G">'+grands.map(id=>bxMedaille(id,true)).join("")+'</div>';
h+='<div class="g">'+avecOeil.slice(0,96).map(id=>bxMedaille(id,true)).join("")+'</div>';
h+='<div class="g">'+avecOeil.slice(0,16).map(id=>bxMedaille(id,false)).join("")+'</div>';
fs.writeFileSync(out,h);
console.log(ids.length+" medailles, "+avecOeil.length+" avec --oeil");
