/* Refonte UI, lot 5 (2026-12-06) : la bulle des onglets, mesuree dans un vrai
   navigateur, transitions reelles (le banc de captures les raccourcit a 1 ms).

     cd src && node ../design/refonte-ui/lots/5-pages-a-lire/mesure_bulle.js [largeurs] [langues]

   Deux mesures, sur le site construit (src/site), servi par serveur_local.js :

   1. Le trajet. Sur une page a lire puis dans l'application, un toucher sur
      « Jouer » depuis « Explorer » : la place de la bulle image par image
      pendant 600 ms. Puis le vrai depart (la page s'ouvre dans l'application :
      meme barre, meme onglet allume) et le retour par « page precedente ».
      Demande d'Alexandre : « Il doit glisser en micro animation comme partout
      ailleurs ».

   2. La bulle et son onglet. Dans les 10 langues et aux trois largeurs, sur
      une page a lire et pour chaque onglet de l'application : l'ecart entre le
      rectangle de la bulle et celui de l'onglet allume, et le vide entre la
      bulle et le bord de la barre. Demande d'Alexandre : « un espacement
      identique autour de la bulle ».

   Le resultat va dans design/refonte-ui/captures/lot5-bulle.json (lu par
   planche.js, planche 25) et un resume s'affiche. Sortie en erreur si un ecart
   depasse 0,05 point. */
const fs = require("fs"), path = require("path"), { spawn } = require("child_process");
const RACINE = path.join(__dirname, "..", "..", "..", ".."), SRC = path.join(RACINE, "src");
const LARG = (process.argv[2] || "360,768,1280").split(",").map(Number), LANGS = (process.argv[3] || "fr,en,es,pt,de,ru,it,tr,pl,id").split(",");
const { ouvrir } = require(path.join(SRC, "tests", "outils", "chrome_sans_fenetre.js"));
const HAUT = { 360: 740, 768: 1024, 1280: 800 };
const serveur = () => new Promise((ok, ko) => {
  const p = spawn(process.execPath, [path.join(SRC, "serveur_local.js"), "0"], { cwd: SRC, stdio: ["ignore", "pipe", "inherit"] });
  let t = "";
  p.stdout.on("data", d => { t += d; const m = /localhost:(\d+)/.exec(t); if (m && t.includes("\n")) ok({ port: +m[1], stop: () => p.kill() }); });
  p.on("exit", c => ko(new Error("serveur_local.js s'est arrete (" + c + ")")));
});
const ALLUME = '[aria-current],[aria-selected="true"],[aria-pressed="true"]';
const TOUCHER = `document.querySelector(".sitetabs a").dispatchEvent(new MouseEvent("click",{bubbles:true,cancelable:true,button:0}))`;
/* Le trajet : le depart vers l'application (setTimeout de 200 ms) est retenu le temps de la mesure. */
const suivi = (selMarque, clic) => `new Promise(ok=>{const m=document.querySelector(${JSON.stringify(selMarque)}),pts=[],t0=performance.now();let delai=null;const st=window.setTimeout;window.setTimeout=function(f,d){if(d===200){delai=d;return 0;}return st.apply(window,arguments);};
  ${clic};
  const pas=()=>{const r=m.getBoundingClientRect();pts.push([Math.round(performance.now()-t0),Math.round(r.left*10)/10,Math.round(r.width*10)/10]);if(performance.now()-t0<600)requestAnimationFrame(pas);else{window.setTimeout=st;const s=getComputedStyle(m);ok({pts,delai,duree:s.transitionDuration.split(",")[0].trim(),courbe:(s.transitionTimingFunction.match(/cubic-bezier\\([^)]*\\)/)||[""])[0]});}};requestAnimationFrame(pas);})`;
const trajet = r => {
  const pts = r.pts, dep = pts[0][1], fin = pts[pts.length - 1][1];
  const pose = pts.find((p, i) => pts.slice(i).every(q => Math.abs(q[1] - fin) < 0.6)), a200 = pts.filter(p => p[0] <= 200).pop();
  return { depart: dep, fin, largeur: pts[pts.length - 1][2], a200: a200[1], fait200: Math.round((a200[1] - dep) / (fin - dep) * 100), pose: pose[0], loin: Math.min(...pts.map(p => p[1])), images: pts.length, delai: r.delai, duree: r.duree, courbe: r.courbe };
};
const rectBarre = sel => `(function(){const n=document.querySelector(${JSON.stringify(sel)});if(!n)return null;const b=n.getBoundingClientRect(),a=n.querySelector(${JSON.stringify(ALLUME)}),m=n.querySelector("i,.tabs-marque"),r=m&&m.getBoundingClientRect(),k=x=>Math.round(x*10)/10;return {adresse:location.pathname+location.hash,barre:[b.left,b.top,b.width,b.height].map(k),allume:a?a.textContent.trim():"",bulle:r?[r.left,r.top,r.width,r.height].map(k):null};})()`;
/* La bulle et son onglet, au centieme de point. */
const fine = (selBarre, selMarque) => `(function(){const a=x=>Math.round(x*100)/100,n=document.querySelector(${JSON.stringify(selBarre)});if(!n)return null;const m=n.querySelector(${JSON.stringify(selMarque)}),c=n.querySelector(${JSON.stringify(ALLUME)});if(!m||!c)return {manque:(m?"":"la bulle ")+(c?"":"l'onglet allume")};
  const B=n.getBoundingClientRect(),M=m.getBoundingClientRect(),C=c.getBoundingClientRect();
  return {mots:c.textContent.trim(),dg:a(M.left-C.left),dd:a(M.right-C.right),dh:a(M.top-C.top),db:a(M.bottom-C.bottom),g:a(M.left-B.left),d:a(B.right-M.right),h:a(M.top-B.top),b:a(B.bottom-M.bottom),barre:[a(B.left),a(B.top),a(B.width),a(B.height)].join(" | "),defile:n.scrollWidth>n.clientWidth+1};})()`;

(async () => {
  const s = await serveur(), base = "http://localhost:" + s.port;
  const R = { quand: new Date().toISOString(), largeurs: LARG, langues: LANGS, trajets: {}, mesures: 0, pire: 0, vides: {}, barres: {}, ecarts: [] };
  try {
    for (const L of LARG) {
      const c = await ouvrir({ largeur: L, hauteur: HAUT[L] || 800, echelle: 1 });
      try {
        /* 1. Le trajet, en francais */
        const T = R.trajets[L] = {};
        await c.aller(base + "/fr/ouvertures/partie-italienne"); await c.attendre(800);
        T.page = trajet(await c.js(suivi(".sitetabs i", TOUCHER)));
        await c.aller(base + "/fr/#onglet=explore"); await c.attendre(1600);
        T.appli = trajet(await c.js(suivi("#tabsNav .tabs-marque", `document.querySelector("#tab-jouer").click()`)));
        await c.aller(base + "/fr/ouvertures/partie-italienne"); await c.attendre(800);
        T.avant = await c.js(rectBarre(".sitetabs"));
        await c.js(TOUCHER); await c.attendre(2500);
        T.apres = await c.js(rectBarre("#tabsNav")) || { adresse: await c.js("location.href"), barre: null };
        const h = await c.cdp("Page.getNavigationHistory"), i = h.entries.map(e => /partie-italienne/.test(e.url)).lastIndexOf(true);
        await c.cdp("Page.navigateToHistoryEntry", { entryId: h.entries[i].id }); await c.attendre(1500);
        T.retour = await c.js(rectBarre(".sitetabs"));
        /* 2. La bulle et son onglet, dans chaque langue */
        const alt = await c.js(`(function(){const o={};for(const l of document.querySelectorAll('link[rel="alternate"][hreflang]'))o[l.hreflang]=new URL(l.href).pathname;return o})()`);
        const voir = (lang, ou, r) => {
          if (!r || r.manque) { R.ecarts.push([L, lang, ou, r ? "il manque " + r.manque : "barre absente"].join(" | ")); return; }
          R.mesures++;
          const e = Math.max(Math.abs(r.dg), Math.abs(r.dd), Math.abs(r.dh), Math.abs(r.db)); R.pire = Math.max(R.pire, e);
          const k = L + " " + ou.split(" ")[0];
          (R.vides[k] = R.vides[k] || {}); for (const [n, v] of [["haut", r.h], ["bas", r.b]]) (R.vides[k][n] = R.vides[k][n] || []).includes(v) || R.vides[k][n].push(v);
          const bord = /appli 0|page/.test(ou) && r.g < 20 ? ["gauche", r.g] : r.d < 20 ? ["droite", r.d] : null;
          if (bord) (R.vides[k][bord[0]] = R.vides[k][bord[0]] || []).includes(bord[1]) || R.vides[k][bord[0]].push(bord[1]);
          (R.barres[k] = R.barres[k] || []).includes(r.barre) || R.barres[k].push(r.barre);
          if (e > 0.05 || r.defile) R.ecarts.push([L, lang, ou, r.mots, "bulle moins onglet : gauche " + r.dg + ", droite " + r.dd + ", haut " + r.dh + ", bas " + r.db, r.defile ? "la barre defile" : ""].join(" | "));
        };
        for (const lang of LANGS) {
          const page = alt[lang];
          if (!page) R.ecarts.push([L, lang, "page", "adresse inconnue"].join(" | "));
          else { await c.aller(base + page); await c.attendre(500); await c.aller(base + page); await c.attendre(700); voir(lang, "page", await c.js(fine(".sitetabs", "i"))); }
          await c.aller(base + (lang === "en" ? "/" : "/" + lang + "/")); await c.attendre(1600);
          const nb = await c.js(`document.querySelectorAll("#tabsNav > button").length`);
          for (let n = 0, vu = 0; n < nb; n++) {
            const mots = await c.js(`(function(){const b=document.querySelectorAll("#tabsNav > button")[${n}];if(!b.offsetWidth)return "";b.click();return b.textContent.trim()})()`);
            if (!mots) continue;
            await c.attendre(650);
            const r = await c.js(fine("#tabsNav", ".tabs-marque"));
            if (r && r.mots === mots) voir(lang, "appli " + vu++, r);
          }
        }
      } finally { await c.fermer(); }
    }
  } finally { s.stop(); }
  const sortie = path.join(RACINE, "design", "refonte-ui", "captures", "lot5-bulle.json");
  fs.mkdirSync(path.dirname(sortie), { recursive: true }); fs.writeFileSync(sortie, JSON.stringify(R, null, 1));
  for (const L of LARG) { const T = R.trajets[L];
    for (const k of ["page", "appli"]) console.log(L + " trajet " + k + " : de " + T[k].depart + " a " + T[k].fin + " | a 200 ms : " + T[k].a200 + " (" + T[k].fait200 + " %) | posee a " + T[k].pose + " ms | le plus loin " + T[k].loin + " | " + T[k].duree + " " + T[k].courbe + (T[k].delai ? " | depart demande a " + T[k].delai + " ms" : ""));
    console.log(L + " depart : page " + T.avant.barre.join(" ") + " → " + T.apres.adresse + " " + (T.apres.barre || []).join(" ") + " allume " + T.apres.allume + " | retour : " + T.retour.adresse + " allume " + T.retour.allume);
  }
  console.log(R.mesures + " mesures | plus grand ecart entre la bulle et son onglet : " + R.pire);
  for (const k in R.vides) console.log("vide autour de la bulle, " + k + " : " + Object.keys(R.vides[k]).map(n => n + " " + R.vides[k][n].join(" ou ")).join(" | ") + " || barre : " + R.barres[k].join(" OU "));
  console.log(R.ecarts.length + " ecart(s)"); for (const e of R.ecarts) console.log("  " + e);
  process.exit(R.ecarts.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
