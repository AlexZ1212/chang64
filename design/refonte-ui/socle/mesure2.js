const fs=require("fs"),path=require("path");
const html=fs.readFileSync(path.join(__dirname,"..","..","..","src","template.html"),"utf8");
let css=[...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map(m=>m[1]).join("\n").replace(/\/\*[\s\S]*?\*\//g,"");
const su=css.replace(/url\((?:"[^"]*"|'[^']*'|[^)]*)\)/g,"url()");
/* declarations hors definitions de variables */
const decls=[];for(const m of su.matchAll(/([^{}]+)\{([^{}]*)\}/g))for(const d of m[2].split(";")){const i=d.indexOf(":");if(i<0)continue;const p=d.slice(0,i).trim(),v=d.slice(i+1).trim();decls.push([m[1].trim(),p,v]);}
const hors=decls.filter(d=>!d[1].startsWith("--"));
const cnt=(l)=>{const m=new Map();for(const x of l)m.set(x,(m.get(x)||0)+1);return [...m].sort((a,b)=>b[1]-a[1]);};
const hex=[];for(const d of hors)for(const x of d[2].matchAll(/#[0-9a-fA-F]{3,8}\b/g))hex.push(x[0].toLowerCase());
console.log("hexa hors definitions :",new Set(hex).size,"distinctes,",hex.length,"emplois");console.log(cnt(hex).map(x=>x.join(" x")).join(" | "));
const rg=[];for(const d of hors)for(const x of d[2].matchAll(/rgba?\([^)]*\)/g))rg.push(x[0].replace(/\s/g,""));
console.log("rgb/rgba hors definitions :",new Set(rg).size,"distinctes,",rg.length,"emplois");console.log(cnt(rg).slice(0,45).map(x=>x.join(" x")).join(" | "));
const ff=hors.filter(d=>d[1]==="font-family").map(d=>d[2]);console.log("font-family :",new Set(ff).size,"ecritures,",ff.length,"emplois");console.log(cnt(ff).map(x=>x.join(" x")).join(" | "));
const fo=hors.filter(d=>d[1]==="font").map(d=>d[2]);console.log("font (raccourci) :",fo.length);console.log(cnt(fo).slice(0,20).map(x=>x.join(" x")).join(" | "));
const fw=hors.filter(d=>d[1]==="font-weight").map(d=>d[2]);console.log("font-weight :",cnt(fw).map(x=>x.join(" x")).join(" | "));
const lh=hors.filter(d=>d[1]==="line-height").map(d=>d[2]);console.log("line-height :",new Set(lh).size,cnt(lh).slice(0,30).map(x=>x.join(" x")).join(" | "));
const bs=hors.filter(d=>d[1]==="box-shadow").map(d=>d[2]);console.log("box-shadow :",new Set(bs).size,"/",bs.length);
const mq=[...su.matchAll(/@media[^{]+/g)].map(m=>m[0].trim());console.log("media :",new Set(mq).size,"/",mq.length);console.log(cnt(mq).map(x=>x.join(" x")).join(" | ").slice(0,1500));
