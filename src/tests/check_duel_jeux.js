/* Verification automatique de chang64.
   Lancement : node tests/check_duel_jeux.js
   Le site doit avoir ete construit au prealable : node build_site.js

   Duel de Sprint et de Coordonnees (2026-12-12, choix A d'Alexandre,
   duel_jeux.js) : la serie part dans le lien, l'ami joue la meme dans le
   meme ordre ; le plus de reussites gagne, a egalite le moins d'erreurs ;
   ni le record du Sprint ni celui des Coordonnees ne bougent pendant un
   duel. Le parcours complet dans un vrai navigateur (fenetre de fin, lien,
   depart, resultat) a ete fait le 12/12 en francais, allemand et russe. */
const path = require("path"), fs = require("fs"), jd = require("jsdom");
const SITE = path.join(__dirname, "..", "site");
let ok = 0, ko = 0;
const T = (n, c, d) => { if (c) { ok++; console.log("  OK   " + n); } else { ko++; console.log("  FAIL " + n + (d !== undefined ? "  -> " + d : "")); } };
const attendre = ms => new Promise(r => setTimeout(r, ms));

function ouvrir(page, hash) {
  const html = require("./outils/page_langue.js").lire(path.join(SITE, page));
  return new jd.JSDOM(html, { runScripts: "dangerously", pretendToBeVisual: true, url: "https://chang64.com/" + page.replace(/index\.html$/, "") + (hash || ""),
    virtualConsole: new jd.VirtualConsole(),
    beforeParse(w) {
      w.fetch = (u, o) => {
        const url = new URL(u, "https://chang64.com/");
        if (url.pathname.startsWith("/api/")) return Promise.resolve({ ok: false, status: 401, json: () => Promise.resolve({ erreur: "session" }) });
        if (o && o.method === "POST") return Promise.resolve({ ok: true, status: 204 });
        const f = path.join(SITE, url.pathname);
        if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) return Promise.resolve({ ok: false, status: 404 });
        return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(JSON.parse(fs.readFileSync(f, "utf8"))) });
      };
      w.navigator.sendBeacon = () => true;
    } }).window;
}
async function charge(w, cond, max) { for (let i = 0; i < (max || 80); i++) { try { if (w.eval(cond)) return true; } catch (e) {} await attendre(100); } return false; }

(async () => {
  const w = ouvrir("fr/index.html");
  T("la page se charge", await charge(w, "typeof djSerie==='function'&&typeof startRush==='function'"));
  const ev = s => w.eval(s);

  console.log("--- La serie et le score ---");
  const ids = Array.from({ length: 120 }, (_, i) => "p" + (1000 + i * 7));
  const code = ev("djSprintCode(" + JSON.stringify(ids) + ")");
  T("Sprint : s + 120 x 4 caracteres", /^s[0-9a-z]{480}$/.test(code));
  T("relue, la serie redonne les memes exercices dans le meme ordre", JSON.stringify(ev("djSerie(" + JSON.stringify(code) + ").ids")) === JSON.stringify(ids));
  T("Coordonnees : graine et vue", JSON.stringify(ev("(function(){const s=djSerie('c0a1b2cb');return [s.k,s.graine,s.vue]})()")) === '["c","0a1b2c","b"]');
  T("une serie de duel d'exercices (20 caracteres) n'est pas un duel de Sprint", ev("djSerie('000a000b000c000d000e')") === null);
  T("le plus de reussites gagne", ev("djComparer({n:14,e:3},{n:12,e:0})") > 0);
  T("a egalite, le moins d'erreurs gagne", ev("djComparer({n:12,e:2},{n:12,e:1})") < 0 && ev("djComparer({n:9,e:0},{n:9,e:0})") === 0);

  console.log("--- Le lien ---");
  const lien = ev("djLien(djSerie(" + JSON.stringify(code) + "),{n:12,e:2,nom:'Anna'},null)");
  T("lien : #duel=s...&r=12-2&n=Anna", /#duel=s[0-9a-z]{480}&r=12-2&n=Anna$/.test(lien), lien.slice(-30));
  const lu = ev("JSON.stringify(djLire(" + JSON.stringify(lien.slice(lien.indexOf("#"))) + "))");
  T("lu : la serie, 12 reussites, 2 erreurs, Anna", /"n":12,"e":2,"nom":"Anna"/.test(lu) && /"b":null/.test(lu), lu.slice(-60));
  T("le duel d'exercices ne prend pas ce lien pour le sien", ev("duelLire(" + JSON.stringify(lien.slice(lien.indexOf("#"))) + ")") === null);
  const rep = ev("djLien(djSerie('c0a1b2cw'),{n:18,e:1,nom:''},{n:18,e:0,nom:'Boris'})");
  T("reponse : &r=18-1&r2=18-0&n2=Boris", /#duel=c0a1b2cw&r=18-1&r2=18-0&n2=Boris$/.test(rep), rep);
  T("reponse lue", ev("(function(){const d=djLire(" + JSON.stringify(rep.slice(rep.indexOf("#"))) + ");return d.b.n===18&&d.b.e===0&&d.b.nom==='Boris'&&d.a.e===1})()") === true);

  console.log("--- Les Coordonnees tirees d'une graine ---");
  const serie = g => ev("(function(){const sauve=coord;coord={alea:coordAlea('" + g + "')};const o=[];for(let i=0;i<30;i++)o.push(coordSquareName());coord=sauve;return o.join(',')})()");
  T("meme graine, memes cases dans le meme ordre", serie("0a1b2c") === serie("0a1b2c"));
  T("autre graine, autres cases", serie("0a1b2c") !== serie("zz9y8x"));
  T("des cases valides, de a1 a h8", serie("0a1b2c").split(",").every(c => /^[a-h][1-8]$/.test(c)));
  T("une graine neuve a 6 caracteres", /^[0-9a-z]{6}$/.test(ev("coordGraine()")));

  console.log("--- Ni record ni « Rejouer » pendant un duel ---");
  await charge(w, "(loadRushPool(),!!RUSH_POOL)", 100);
  const pool = ev("RUSH_POOL.slice(0,6).map(p=>p.id)");
  ev("prog.rushBest=5;trainView='sprint';setMode('train')");
  ev("djAttente={serie:djSerie(djSprintCode(" + JSON.stringify(pool) + ")),adv:{n:3,e:1,nom:'Anna'}};startRush()");
  T("le Sprint du duel suit la serie recue", ev("puzzle.id") === pool[0] && JSON.stringify(ev("rush.queue.slice(0,5).map(p=>p.id)")) === JSON.stringify(pool.slice(1)));
  ev("rush.score=9;rush.strikes=0;rushEnd('x')");
  T("9 reussites en duel : le record reste a 5", ev("prog.rushBest") === 5);
  T("la fenetre du resultat : tu gagnes, 9 contre 3", !ev("document.getElementById('duel').hidden") && /Tu gagnes/.test(ev("document.getElementById('duelTitre').textContent")));
  T("aucun « Defier un ami » sur un duel", ev("document.getElementById('resultDefier').classList.contains('hide')"));
  ev("duelFermer();prog.rushBest=5;startRush()");
  T("le Sprint d'apres n'est plus un duel", !ev("rush.duel"));
  ev("rush.score=7;rush.strikes=3;rushEnd('x')");
  T("un Sprint ordinaire bat le record", ev("prog.rushBest") === 7);
  T("et propose « Défier un ami »", !ev("document.getElementById('resultDefier').classList.contains('hide')") && ev("document.getElementById('resultDefier').textContent").replace(/\s/g, " ") === "Défier un ami", JSON.stringify(ev("document.getElementById('resultDefier').textContent")));
  ev("document.getElementById('resultDefier').click()");
  T("le duel pret porte ces exercices et 7-3", /#duel=s[0-9a-z]+&r=7-3/.test(ev("document.getElementById('duelLienChamp').value")));
  ev("duelFermer();prog.coordBest=4;trainView='coord';setMode('train')");
  ev("djAttente={serie:djSerie('c0a1b2cw'),adv:{n:2,e:0,nom:''}};startCoord()");
  T("les Coordonnees du duel partent de la graine recue", ev("coord.graine") === "0a1b2c" && ev("coord.target") === serie("0a1b2c").split(",")[0]);
  ev("coord.score=8;stopCoord()");
  T("8 cases en duel : le record reste a 4", ev("prog.coordBest") === 4);
  T("en quittant l'ecran de depart, un duel non commence est oublie", ev("(function(){djAttente={serie:djSerie('c0a1b2cw'),adv:{n:1,e:0}};setMode('home');return djAttente===null})()") === true);

  console.log("\n=== " + ok + " OK, " + ko + " FAIL ===");
  process.exit(ko ? 1 : 0);
})();
