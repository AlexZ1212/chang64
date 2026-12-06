/* Essai de « Jouer sans voir l'echiquier » dans un vrai Chrome (2026-12-06).
   node mesure_sans_voir.js <dossier des captures>      (site deja construit)
   Vraies touches (protocole DevTools) : Entree sur le lien cache, saisie dans
   le champ, Entree. Une partie contre l'ordinateur et un exercice en
   francais, puis le champ et l'aide a 360 px dans les 10 langues. */
const http = require("http"), fs = require("fs"), path = require("path");
const { ouvrir } = require("./tests/outils/chrome_sans_fenetre.js");
const R = path.join(__dirname, "site"), OUT = path.resolve(process.argv[2] || "."); fs.mkdirSync(OUT, { recursive: true });
const TY = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".json": "application/json", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2" };
const srv = http.createServer((q, r) => {
  const u = decodeURIComponent(q.url.split("?")[0]); let x = path.join(R, u);
  if (u.startsWith("/api/")) { r.writeHead(404); return r.end("{}"); }
  if (fs.existsSync(x) && fs.statSync(x).isDirectory()) x = path.join(x, "index.html");
  if (!fs.existsSync(x)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { "Content-Type": TY[path.extname(x)] || "application/octet-stream" }); fs.createReadStream(x).pipe(r);
});
let ok = 0, ko = 0;
const vu = (n, v, d) => { v ? (ok++, console.log("OK   " + n)) : (ko++, console.log("FAIL " + n + " : " + JSON.stringify(d))); };
const propre = s => String(s || "").replace(/[  ]/g, " ").trim();

(async () => {
  await new Promise(k => srv.listen(8079, k));
  const c = await ouvrir({ largeur: 360, hauteur: 900, echelle: 1.5 });
  const touche = async (key, code) => {
    await c.cdp("Input.dispatchKeyEvent", { type: "keyDown", key, code: code || key, windowsVirtualKeyCode: key === "Enter" ? 13 : key === "Tab" ? 9 : 0, text: key === "Enter" ? "\r" : undefined });
    await c.cdp("Input.dispatchKeyEvent", { type: "keyUp", key, code: code || key, windowsVirtualKeyCode: key === "Enter" ? 13 : key === "Tab" ? 9 : 0 });
  };
  const taper = async txt => { await c.cdp("Input.insertText", { text: txt }); await touche("Enter"); await c.attendre(250); };
  const lu = async () => propre(await c.js("document.getElementById('srAnnounce').textContent"));
  const rep = async () => propre(await c.js("document.getElementById('svReponse').textContent"));

  await c.aller("http://127.0.0.1:8079/fr/"); await c.attendre(800);
  await c.js("colorMode='w';myColor=W;tcCat='rapid';tcIdx=0;setMode('play',{fresh:true});0"); await c.attendre(400);
  await c.js("(()=>{const r=document.getElementById('readyBanner');if(r&&!r.classList.contains('hide'))document.getElementById('readyStart').click()})();0"); await c.attendre(400);
  /* Le lien cache : hors ecran, il apparait au focus. */
  const lien = await c.js("(()=>{const l=document.getElementById('svLien');l.focus();const r=l.getBoundingClientRect();return {nom:l.textContent,cache:l.hidden,gauche:Math.round(r.left),focus:document.activeElement===l}})()");
  vu("le lien cache apparait au focus, a l'ecran", lien.focus && !lien.cache && lien.gauche >= 0 && lien.nom === "Jouer sans voir l'échiquier", lien);
  await c.capture(path.join(OUT, "fr-lien-360.png"));
  await touche("Enter"); await c.attendre(300);
  const allume = await c.js("({on:sansVoir,focus:document.activeElement&&document.activeElement.id,bloc:!document.getElementById('svBloc').classList.contains('hide')})");
  vu("Entree sur le lien allume le mode et met le focus dans le champ", allume.on && allume.focus === "svChamp" && allume.bloc, allume);
  await taper("e4");
  vu("e4 tape au clavier est joue", await c.js("game.history.length>=1&&game.uci(game.history[0].m)==='e2e4'"), await c.js("game.history.length"));
  await c.attendre(3500);
  const adv = await lu();
  vu("le coup de l'ordinateur est lu en toutes lettres", /^Adversaire : /.test(adv) && !/[NBRQK]x?[a-h][1-8]/.test(adv), adv);
  await taper("Cf3"); await c.attendre(3500);
  vu("Cf3 est joue", await c.js("game.history.length>=3&&game.uci(game.history[2].m)==='g1f3'"), await c.js("game.history.map(h=>game.uci(h.m)).join(' ')"));
  await taper("p");
  vu("p : les pieces", /^Blancs : Roi e1\./.test(await rep()), await rep());
  await taper("t");
  vu("t : la pendule", /^Toi \d+ minutes?/.test(await rep()), await rep());
  await taper("a");
  const m = await c.js("({deborde:document.documentElement.scrollWidth-document.documentElement.clientWidth,focus:document.activeElement.id,h:Math.round(document.getElementById('svBloc').getBoundingClientRect().height)})");
  vu("le focus reste dans le champ, rien ne deborde a 360 px", m.focus === "svChamp" && m.deborde <= 0, m);
  await c.js("document.getElementById('svBloc').scrollIntoView({block:'center'});0"); await c.attendre(200);
  await c.capture(path.join(OUT, "fr-partie-360.png"));

  /* Un vrai exercice de la banque. */
  await c.js("setMode('puzzles',{screen:'puzzles'});0");
  for (let i = 0; i < 40 && !(await c.js("!!puzzle&&!!puzzle.fen")); i++) await c.attendre(250);
  const ex = await c.js("({p:!!puzzle,role:document.getElementById('exStatus').getAttribute('role'),bloc:!document.getElementById('svBloc').classList.contains('hide')})");
  vu("dans un exercice, le champ est la et le statut est lu", ex.p && ex.role === "status" && ex.bloc, ex);
  await c.js("document.getElementById('svChamp').focus();0");
  await taper("zz9");
  vu("un coup impossible le dit", /n'est pas possible ici/.test(await rep()), await rep());
  const sol = await c.js("(()=>{const g=new Game(puzzle.fen),m=g.moves().find(x=>g.uci(x)===puzzle.sol[0]);return g.san(m)})()");
  await taper(sol); await c.attendre(1500);
  vu("la solution tapee en notation anglaise (" + sol + ") est acceptee", await c.js("puzzleDone||puzzleSolPly>=1"), propre(await c.js("document.getElementById('exStatus').textContent")));
  await c.js("document.getElementById('svBloc').scrollIntoView({block:'center'});0"); await c.attendre(200);
  await c.capture(path.join(OUT, "fr-exercice-360.png"));

  /* Les 10 langues a 360 px : champ, bouton, aide. */
  for (const lg of "en fr es pt de ru it tr pl id".split(" ")) {
    await c.aller("http://127.0.0.1:8079/" + (lg === "en" ? "" : lg + "/")); await c.attendre(700);
    await c.js("svAllumer(true);setMode('puzzles',{screen:'puzzles'});0"); await c.attendre(1500);
    await c.js("document.getElementById('svChamp').focus();0");
    await taper("?");
    const r = await c.js(`(()=>{const b=document.getElementById('svBloc'),bt=document.getElementById('svJouer'),champ=document.getElementById('svChamp');
      return {deborde:document.documentElement.scrollWidth-document.documentElement.clientWidth,
        dehors:[...b.querySelectorAll('*')].filter(e=>e.getBoundingClientRect().right>b.getBoundingClientRect().right+.5).map(e=>e.id),
        bouton:Math.round(bt.getBoundingClientRect().height),champ:Math.round(champ.getBoundingClientRect().width),aide:document.getElementById('svReponse').textContent.length,
        ponct:/(^|\\n)[ ]*[:;!?]/.test(document.getElementById('svReponse').innerText)}})()`);
    vu(lg + " : rien ne deborde, bouton sur une ligne, aide lue", r.deborde <= 0 && !r.dehors.length && r.bouton < 50 && r.champ > 150 && r.aide > 60 && !r.ponct, r);
    if (["de", "ru"].includes(lg)) { await c.js("document.getElementById('svBloc').scrollIntoView({block:'center'});0"); await c.attendre(200); await c.capture(path.join(OUT, lg + "-aide-360.png")); }
  }
  await c.fermer(); srv.close();
  console.log("\n" + ok + " OK, " + ko + " FAIL");
  process.exit(ko ? 1 : 0);
})().catch(e => { console.log("FAIL exception : " + (e && e.stack || e)); process.exit(1); });
