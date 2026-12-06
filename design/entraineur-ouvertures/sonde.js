/* Sonde : les meilleurs coups apres une suite (node sonde.js "e4 d5 ..." [prof]) */
const path=require("path");const SRC=path.join(__dirname,"..","..","src");
const {Game}=require(path.join(SRC,"engine.js"));const {ouvrir}=require(path.join(SRC,"tests","outils","stockfish_node.js"));
const p=s=>s.replace(/[+#]/g,"");
(async()=>{const sf=await ouvrir("sonde");const g=new Game(),u=[];for(const s of process.argv[2].split(" ").filter(Boolean)){const m=g.moves().find(x=>p(g.san(x))===p(s));u.push(g.uci(m));g.makeMove(m);}
const L=await sf.coups(Game,new Game().fen(),+(process.argv[3]||14),u);console.log(process.argv[2],"=>",L.slice(0,7).map(x=>g.san(g.moves().find(y=>g.uci(y)===x.uci))+":"+x.cp).join(" "));sf.fermer();process.exit(0);})();
