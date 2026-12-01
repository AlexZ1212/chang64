const sharp=require("C:/Users/Alexandre Callot/Desktop/Chang64/src/node_modules/sharp");
(async()=>{const [a,b]=await Promise.all(process.argv.slice(2,4).map(f=>sharp(f).removeAlpha().raw().toBuffer({resolveWithObject:true})));
if(a.info.width!==b.info.width||a.info.height!==b.info.height){console.log("tailles",a.info,b.info);return;}
let n=0,gros=0,max=0;for(let i=0;i<a.data.length;i+=3){const d=Math.max(Math.abs(a.data[i]-b.data[i]),Math.abs(a.data[i+1]-b.data[i+1]),Math.abs(a.data[i+2]-b.data[i+2]));if(d>0)n++;if(d>40)gros++;if(d>max)max=d;}
console.log(process.argv[2].split(/[\/]/).pop(),"vs",process.argv[3].split(/[\/]/).pop(),": pixels differents",n,"| ecart > 40 :",gros,"| ecart max",max,"| sur",a.data.length/3);})();
