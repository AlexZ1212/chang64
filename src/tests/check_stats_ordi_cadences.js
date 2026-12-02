/* Verification automatique de chang64.
   Lancement : node tests/check_stats_ordi_cadences.js
   Le site doit avoir ete construit au prealable : node build_site.js

   Parties contre l'ordinateur par cadence (chantier 10, 2026-12-01, choix
   d'Alexandre sur maquette, A aux quatre questions) : dans Statistiques, sur
   la barre « Tes dernieres parties », la meme rangee de pastilles qu'entre
   membres (Toutes, Bullet, Blitz, Rapide, Classique, Sans pendule), une seule
   barre, des chiffres des 1 partie, une phrase pour une cadence sans partie,
   pas d'Elo par cadence, membres seulement. Calcule dans le navigateur sur
   les parties gardees : la cadence se lit sur le « 3+2 » de chaque partie,
   le format synchronise ne change pas. */
const fs = require("fs"), path = require("path");
const { ouvrir } = require("./outils/page_langue.js");
const { CODES } = require("../langues/registre.js");
let ok = 0, ko = 0;
const T = (n, c, d) => { if (c) { ok++; console.log("  OK   " + n); } else { ko++; console.log("  FAIL " + n + (d !== undefined ? "  -> " + d : "")); } };
const attendre = ms => new Promise(r => setTimeout(r, ms));
const net = s => String(s).replace(/[  ]/g, " ").replace(/\s+/g, " ").trim();
const MEMBRE = w => w.localStorage.setItem("chang64:compte", JSON.stringify({ pseudo: "Moi", cle: "moi", version: 1, dev: "abc123", n: 0, sync: 0 }));
const P = (tc, r, x) => Object.assign({ t: 1000, k: "o", c: "w", r, tc, lvl: 2, elo: 800, m: "e2e4 e7e5 g1f3 b8c6", fen: null }, x || {});
/* Bullet 1-0-1, Blitz 2-1-1 (dont un 4+2 qui n'est plus propose), Rapide 1-0-0,
   Classique rien, Sans pendule 0-1-0 ; plus ce qui ne compte pas : une partie
   d'entrainement, une partie d'une position preparee, une partie en direct. */
const PARTIES = [
  P("1+0", "win"), P("2+1", "loss"),
  P("3+2", "win"), P("5+0", "draw"), P("3+0", "loss"), P("4+2", "win"),
  P("10+0", "win"),
  P("", "draw"),
  P("3+2", "win", { ent: 1 }), P("3+2", "loss", { fen: "4k3/8/8/8/8/8/8/3QK3 w - - 0 1" }),
  { t: 2000, k: "d", c: "w", r: "loss", tc: "3+2", adv: "Lea", m: "e2e4 e7e5 g1f3 b8c6", fen: null }
].map((g, i) => Object.assign(g, { t: 1000 + i }));

(async () => {
  const stats = async (l, membre) => {
    const w = await ouvrir(l, { attente: 2200, avant(x) { if (membre) MEMBRE(x); x.localStorage.setItem("chang64:games", JSON.stringify(PARTIES)); } });
    w.eval("cppLire=async()=>({});menuOuvrir();menuVue('stats')"); await attendre(1900);
    return w;
  };
  let w = await stats("fr", true), d = w.document;
  const m = d.getElementById("menuOrdiBilan");
  const pastilles = () => [...m.querySelectorAll(".tc-cats button")];
  const legende = () => [...m.querySelectorAll(".stats-legende li")].map(x => net(x.textContent)).join(" | ");
  const tete = () => { const e = m.querySelector(".stats-bilan-tete"); return e ? net(e.textContent) : ""; };
  const enfoncee = () => pastilles().filter(b => b.getAttribute("aria-pressed") === "true").map(b => net(b.textContent)).join();
  const toucher = f => m.querySelector('.tc-cats button[data-f="' + f + '"]').click();

  console.log("--- La rangee, comme entre membres ---");
  T("le bloc est sous « Tes dernières parties »", !!m && net(m.previousElementSibling.textContent) === "Tes dernières parties");
  T("six pastilles dans l'ordre du choix des cadences", pastilles().map(b => net(b.textContent)).join(" | ") === "Toutes | Bullet | Blitz | Rapide | Classique | Sans pendule", pastilles().map(b => net(b.textContent)).join(" | "));
  T("de vrais boutons, dans un groupe nomme « Cadence »", pastilles().every(b => b.tagName === "BUTTON" && b.type === "button") && m.querySelector(".tc-cats").getAttribute("role") === "group" && m.querySelector(".tc-cats").getAttribute("aria-label") === "Cadence");
  T("la rangee est dans son enveloppe qui defile (une ligne, sans barre)", m.querySelector(".tc-cats").parentNode.classList.contains("defile") && m.querySelector(".tc-cats").parentNode.dataset.branche === "1");
  T("« Toutes » au depart : 8 parties qui comptent, 4-2-2", enfoncee() === "Toutes" && legende() === "4 Gagnées | 2 Nulles | 2 Perdues" && /^50% de parties gagnées$/.test(tete()), [enfoncee(), legende(), tete()].join(" / "));
  T("une seule barre, dans une zone annoncee", m.querySelectorAll(".stats-barre").length === 1 && d.getElementById("menuOrdiZone").getAttribute("aria-live") === "polite");
  T("pas d'Elo par cadence", !/Elo/.test(net(m.textContent)));

  console.log("--- Toucher une pastille ---");
  toucher("bullet");
  T("Bullet : 1-0-1, la pastille seule enfoncee", enfoncee() === "Bullet" && legende() === "1 Gagnée | 0 Nulle | 1 Perdue", enfoncee() + " / " + legende());
  toucher("blitz");
  T("Blitz : 2-1-1, le 4+2 d'avant compte en Blitz ; ni entrainement, ni position, ni direct", legende() === "2 Gagnées | 1 Nulle | 1 Perdue", legende());
  toucher("rapid");
  T("Rapide : des 1 partie, les chiffres", legende() === "1 Gagnée | 0 Nulle | 0 Perdue" && /^100% de parties gagnées$/.test(tete()), legende());
  toucher("classical");
  T("Classique, sans partie : la phrase, pas de barre", !m.querySelector(".stats-barre") && net(m.querySelector(".stats-vide").textContent) === "Aucune partie de cette sorte pour l'instant." && enfoncee() === "Classique");
  toucher("none");
  T("Sans pendule : la partie sans cadence", legende() === "0 Gagnée | 1 Nulle | 0 Perdue", legende());
  toucher("");
  T("retour a « Toutes »", enfoncee() === "Toutes" && legende() === "4 Gagnées | 2 Nulles | 2 Perdues");
  T("rangement d'une cadence : 1+1 Bullet, 5+3 Blitz, 15+10 Rapide, 30+20 Classique, 90+30 Classique, vide Sans pendule",
    ["1+1", "5+3", "15+10", "30+20", "90+30", ""].map(tc => w.statsOrdiCadence({ tc })).join() === "bullet,blitz,rapid,classical,classical,none");
  w.close();

  console.log("--- Sans compte, ou sans partie ---");
  w = await stats("fr", false);
  T("sans compte : ni barre ni pastilles, comme avant", !w.document.getElementById("menuOrdiBilan") && !w.document.querySelector("#menuStats .stats-cadences"));
  w.close();
  w = await ouvrir("fr", { attente: 2200, avant: MEMBRE });
  w.eval("history=[];cppLire=async()=>({});menuOuvrir();menuVue('stats')"); await attendre(1900);
  T("membre sans partie contre l'ordinateur : rien", !w.document.getElementById("menuOrdiBilan"));
  w.close();

  console.log("--- Les 10 langues ---");
  for (const l of CODES) {
    w = await stats(l, true);
    const b = [...w.document.querySelectorAll("#menuOrdiBilan .tc-cats button")];
    const attendu = ["All", "Bullet", "Blitz", "Rapid", "Classical", "No clock"].map(k => w.t(k));
    T(l + " : six pastilles traduites, comme dans le choix des cadences", b.length === 6 && b.map(x => net(x.textContent)).join("|") === attendu.join("|") && b.every(x => x.textContent.trim()), b.map(x => net(x.textContent)).join("|"));
    w.close();
  }

  console.log("--- La nouveaute ---");
  const n = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "nouveautes.json"), "utf8"));
  const e = n.find(x => x.en && x.en[0] === "Your results by time control");
  T("entree en tete de nouveautes.json", n[0] === e);
  T("dans les 10 langues, titre et texte", !!e && CODES.every(l => Array.isArray(e[l]) && e[l].length === 2 && e[l].every(s => s.trim())));
  T("ni « · » ni ponctuation seule", !!e && CODES.every(l => e[l].every(s => !/·/.test(s) && !/\s[:;!?]/.test(s.replace(/ [:;!?]/g, "")))));

  console.log(ok + " OK, " + ko + " FAIL");
  process.exit(ko ? 1 : 0);
})().catch(e => { console.log("  FAIL plantage -> " + (e && e.stack || e)); console.log((ok) + " OK, " + (ko + 1) + " FAIL"); process.exit(1); });
