/* Verification automatique de chang64.
   Lancement : node tests/check_tournois_relecture.js

   Relecture du serveur des tournois avant le premier vrai essai (samedi
   5/12/2026, trois joueurs). Le serveur des parties (worker-parties/index.js
   et arene.js) execute tel quel sur le faux Cloudflare, sur une base SQLite
   en memoire, comme dans check_tournois_arene.js.

   Ce que ce test garde :
   - le tournoi de samedi, a trois : celui qui attend joue la partie suivante,
     chacun rencontre les deux autres, personne n'attend plus longtemps que la
     partie en cours ; hors de la liste de l'interrupteur, le tournoi n'existe
     pas ;
   - le message « revanche-non » (2026-12-02) ne change rien a une partie de
     tournoi, et n'y ecrit rien ;
   - LA BASE REFUSE D'ECRIRE A LA FIN (panne, limite du jour atteinte) : le
     classement n'est pas perdu. L'arene reessaie six fois en deux minutes,
     puis toutes les dix minutes tant qu'elle existe ; des que la base revient
     le classement est garde, une seule fois, et les badges suivent ;
   - LE CONTROLE DE LA MINUTE : un compte supprime, une fiche passee en prive,
     sans revenir sur la page du tournoi, sortent du classement en direct en
     une minute (avant : seulement a la fin). Une partie en cours va a son
     terme. Une lecture de la base par minute. Apres la fin aussi, des que
     quelqu'un rouvre l'ecran de fin. */
const path = require("path"), { pathToFileURL } = require("url"), crypto = require("crypto");
process.removeAllListeners("warning"); process.on("warning", () => {});

let ok = 0, ko = 0;
const T = (n, c, d) => { if (c) { ok++; console.log("  OK   " + n); } else { ko++; console.log("  FAIL " + n + (d !== undefined ? "  -> " + d : "")); } };
const dit = x => JSON.stringify(x);

const { fausseD1 } = require("../serveur_local.js");
const { fauxCloudflare } = require("../worker-parties/faux_cloudflare.js");
/* Samedi 5 decembre 2026, 16 h 40 a Paris. L'heure n'avance que par passer(). */
let horloge = Date.UTC(2026, 11, 5, 15, 40, 0);
Date.now = () => horloge;
const MIN = 60e3;

(async () => {
  const dossier = path.join(__dirname, "..", "functions", "api");
  const mod = await import(pathToFileURL(path.join(__dirname, "..", "worker-parties", "index.js")).href);
  const A = (await import(pathToFileURL(path.join(__dirname, "..", "worker-parties", "arene.js")).href))._essai;
  const tournoi = await import(pathToFileURL(path.join(dossier, "tournoi", "[[route]].js")).href);
  const R = await import(pathToFileURL(path.join(dossier, "tournoi", "regles.js")).href);
  const env = { DB: fausseD1(), TOURNOIS: "AlexZ1212, BlunderGuy,Songkran17" };
  const faux = fauxCloudflare(mod.Partie, env);
  env.PARTIES = faux.espace;
  const lignes = (q, ...a) => env.DB.brut.prepare(q).all(...a);
  const sql = (q, ...a) => env.DB.brut.prepare(q).run(...a);
  async function passer(ms, pas) {
    pas = pas || 500;
    for (let t = 0; t < ms; t += pas) { horloge += Math.min(pas, ms - t); await faux.sonner(horloge); }
  }
  const jusqua = async (quand, pas) => { if (quand > horloge) await passer(quand - horloge, pas); };
  const J = {};
  let numero = 0;
  function membre(pseudo, elo) {
    const jeton = crypto.randomBytes(32).toString("base64url"), id = ++numero;
    sql("INSERT INTO comptes (id, cle, pseudo, pin_hash, secours_hash, cree, vu, elo_blitz, elo_blitz_n) VALUES (?, ?, ?, 'x', 'x', ?, ?, ?, ?)", id, pseudo.toLowerCase(), pseudo, horloge, horloge, elo || 0, elo ? 30 : 0);
    sql("INSERT INTO jetons (hash, compte_id, cree, vu) VALUES (?, ?, ?, ?)", crypto.createHash("sha256").update(jeton).digest("base64url"), id, horloge, horloge);
    J[pseudo] = { id, k: "__Secure-c64=" + jeton, a: null };
  }
  const appel = async (route, qui) => {
    const r = await mod.default.fetch(new Request("https://chang64.com/api/partie/" + route, { headers: { Origin: "https://chang64.com", Cookie: J[qui].k } }), env);
    let j = null; try { j = await r.json(); } catch (e) {}
    return { s: r.status, j };
  };
  async function entrer(p, id) {
    const r = await mod.default.fetch(new Request("https://chang64.com/api/partie/tournoi-ws?id=" + id, { headers: { Upgrade: "websocket", Origin: "https://chang64.com", Cookie: J[p].k } }), env);
    if (r.status === 101) J[p].a = r.webSocket;
    return r.status;
  }
  const vue = p => { const ws = J[p].a; for (let i = ws.recus.length - 1; i >= 0; i--) { const m = JSON.parse(ws.recus[i]); if (m.t === "arene") return m; } return null; };
  let AR = "";
  const garde = cle => { const o = faux.objets.get(AR), x = o && o.donnees.get(cle); return x ? JSON.parse(x) : null; };
  const fiche = p => garde("j:" + J[p].id);
  const fermer = async p => { if (J[p].a) { await faux.quitter(AR, J[p].a); J[p].a = null; } };
  const parties = noms => {
    const m = {};
    for (const p of noms) { const f = fiche(p); if (f && f.g) (m[f.g] = m[f.g] || { id: f.g })[f.gc] = p; }
    return Object.values(m);
  };
  async function ouvrirPartie(id, p) {
    const r = await mod.default.fetch(new Request("https://chang64.com/api/partie/ws?id=" + id, { headers: { Upgrade: "websocket", Origin: "https://chang64.com", Cookie: J[p].k } }), env);
    return r.webSocket || null;
  }
  async function coups(g, liste) {
    if (!g.B) { g.B = await ouvrirPartie(g.id, g.b); g.N = await ouvrirPartie(g.id, g.n); g.nc = 0; }
    for (const c of liste.split(" ")) await faux.envoyer(g.id, g.nc++ % 2 ? g.N : g.B, { t: "coup", c });
  }
  /* Les Blancs gagnent (mat du berger), ou les Noirs (mat du lion). */
  const gagne = (g, p) => coups(g, p === g.b ? "e2e4 e7e5 d1h5 b8c6 f1c4 g8f6 h5f7" : "f2f3 e7e5 g2g4 d8h4");
  const paire = g => [g.b, g.n].sort().join("-");

  /* ------------------------------------------------------------------ */
  console.log("\n--- Samedi, a trois ---");
  const NOMS = ["AlexZ1212", "BlunderGuy", "Songkran17"];
  membre("AlexZ1212", 900); membre("BlunderGuy", 0); membre("Songkran17", 850); membre("Curieux", 800);
  const SAM = R.tournoiParId("2026-12-05-17");
  AR = "arene-" + SAM.id;
  await jusqua(SAM.inscription + MIN);
  T("l'interrupteur nomme trois pseudos (majuscules et espaces sans effet) : eux voient le tournoi", (await appel("tournoi", "AlexZ1212")).j.actif === 1 && (await appel("tournoi", "BlunderGuy")).j.actif === 1 && (await appel("tournoi", "Songkran17")).j.actif === 1);
  T("...un autre membre ne voit rien et n'entre pas (404)", dit(Object.keys((await appel("tournoi", "Curieux")).j).sort()) === dit(["actif", "h"]) && (await entrer("Curieux", SAM.id)) === 404);
  for (const p of NOMS) await entrer(p, SAM.id);
  await passer(4000);
  T("les trois sont inscrits, rien n'est encore apparie", NOMS.every(fiche) && parties(NOMS).length === 0 && vue("BlunderGuy").nb === 3 && vue("BlunderGuy").phase === "avant");
  faux.dormir();
  await jusqua(SAM.debut + 1000);
  let g = parties(NOMS)[0];
  const banc1 = NOMS.find(p => p !== g.b && p !== g.n);
  T("17 h : une partie, le troisieme attend", parties(NOMS).length === 1 && !fiche(banc1).g && vue(banc1).moi.partie === null && vue(banc1).jeu === 1, dit(parties(NOMS)));
  const vues = [paire(g)];
  /* Trois parties de quatre minutes : le banc tourne. */
  const bancs = [banc1];
  let attente = 0;
  for (let tour = 0; tour < 3; tour++) {
    await coups(g, tour % 2 ? "g1f3 g8f6" : "b1c3 b8c6");
    await passer(4 * MIN);
    faux.dormir();
    const debutAttente = horloge;
    await coups(g, tour % 2 ? "f3g1 f6g8 f2f3 e7e5 g2g4 d8h4" : "c3b1 c6b8 e2e4 e7e5 d1h5 b8c6 f1c4 g8f6 h5f7");
    if (tour === 0) {
      /* « revanche-non » (2026-12-02) dans une partie de tournoi : rien. */
      const avant = faux.ecrituresDe(g.id);
      await faux.envoyer(g.id, g.N, { t: "revanche-non" }); await faux.envoyer(g.id, g.B, { t: "revanche" }); await faux.envoyer(g.id, g.N, { t: "revanche-non" });
      const e = g.B.dernier();
      T("revanche et revanche-non dans une partie de tournoi : rien ne change, rien n'est ecrit", faux.ecrituresDe(g.id) === avant && e.phase === "fin" && e.n === 1 && dit(e.rev) === dit({ b: false, n: false }) && e.revNon === null && e.ar === SAM.id, dit(e));
    }
    const sortants = [g.b, g.n];
    for (let i = 0; i < 40 && parties(NOMS).length === 0; i++) await passer(500);
    attente = Math.max(attente, horloge - debutAttente);
    g = parties(NOMS)[0];
    if (!g) break;
    const banc = NOMS.find(p => p !== g.b && p !== g.n);
    T("tour " + (tour + 2) + " : celui qui attendait joue, contre un des deux autres ; le banc change", (g.b === bancs[bancs.length - 1] || g.n === bancs[bancs.length - 1]) && sortants.includes(banc) && paire(g) !== vues[vues.length - 1], dit([g, bancs]));
    vues.push(paire(g)); bancs.push(banc);
  }
  T("en trois tours chacun a rencontre les deux autres, et chacun a attendu une fois", new Set(vues.slice(0, 3)).size === 3 && new Set(bancs.slice(0, 3)).size === 3, dit([vues, bancs]));
  T("la partie suivante part 5 secondes apres la fin de la precedente (jamais plus de 6)", attente <= A.REPOS + 1000, attente);
  await gagne(g, g.b);
  await passer(2500);
  T("le classement compte bien quatre parties", NOMS.reduce((n, p) => n + fiche(p).parties, 0) === 8 && NOMS.reduce((n, p) => n + fiche(p).pts, 0) === 8, dit(NOMS.map(fiche).map(x => [x.p, x.pts, x.parties])));
  T("rien dans la base des tournois avant la fin", lignes("SELECT COUNT(*) AS n FROM tournois")[0].n === 0);

  /* ------------------------------------------------------------------ */
  console.log("\n--- 17 h 30 : la base refuse d'ecrire, puis revient ---");
  await jusqua(SAM.fin - 20e3);
  for (const x of parties(NOMS)) await gagne(x, x.b);
  /* La limite du jour de la base est atteinte : toute ecriture groupee est refusee. */
  const vraiLot = env.DB.batch.bind(env.DB);
  let refus = 0;
  env.DB.batch = async () => { refus++; throw new Error("D1_ERROR: limite du jour"); };
  await jusqua(SAM.fin + 3 * MIN);
  let m = garde("ar");
  T("le classement est arrete, affiche, mais pas garde : six essais en deux minutes", m.phase === "fini" && m.ecrit === 0 && m.essais === A.ECRITURE_ESSAIS && refus === A.ECRITURE_ESSAIS && vue("AlexZ1212").arrete === 1 && vue("AlexZ1212").garde === 0 && vue("AlexZ1212").moi.cpt === null, dit([m, refus]));
  T("...l'arene n'a pas abandonne : un essai est prevu dans les dix minutes", m.essaiA > horloge && m.essaiA <= horloge + A.ECRITURE_LENT, dit(m));
  const ecrAvant = faux.ecrituresDe(AR);
  faux.dormir();
  await passer(35 * MIN, 5000);
  T("la base toujours fermee : un essai toutes les dix minutes, pas plus (sommeil de l'objet compris)", refus >= A.ECRITURE_ESSAIS + 3 && refus <= A.ECRITURE_ESSAIS + 4 && garde("ar").ecrit === 0, refus);
  T("...pour quelques lignes ecrites par essai", faux.ecrituresDe(AR) - ecrAvant <= 4 * 3, faux.ecrituresDe(AR) - ecrAvant);
  /* Minuit en temps universel : la limite se leve. */
  env.DB.batch = vraiLot;
  await passer(11 * MIN, 5000);
  m = garde("ar");
  const tj = lignes("SELECT compte_id AS c, rang, points, v, n, d FROM tournois_joueurs WHERE tournoi_id = ? ORDER BY compte_id", SAM.id);
  T("la base revient : le classement est garde dans les dix minutes", m.ecrit === 1 && lignes("SELECT joueurs FROM tournois WHERE id = ?", SAM.id)[0].joueurs === 3 && tj.length === 3, dit([m, tj]));
  T("...tel que l'arene l'a arrete", tj.every(x => { const f = NOMS.map(fiche).find(y => y.id === x.c); return f && f.pts === x.points && f.v === x.v && f.d === x.d; }), dit(tj));
  T("...les joueurs restes sur la page recoivent « garde » et leurs compteurs de badges", vue("AlexZ1212").garde === 1 && dit(vue("AlexZ1212").moi.cpt) === dit([1, 0, 0]) && dit(vue("Songkran17").moi.cpt) === dit([1, 0, 0]), dit(vue("AlexZ1212")));
  await fermer("BlunderGuy");
  await entrer("BlunderGuy", SAM.id);
  T("...celui qui revient plus tard aussi", vue("BlunderGuy").garde === 1 && dit(vue("BlunderGuy").moi.cpt) === dit([1, 0, 0]));
  const r = await tournoi.onRequest({ request: new Request("https://chang64.com/api/tournoi/liste", { headers: { Cookie: J.AlexZ1212.k } }), env, params: { route: ["liste"] } });
  const liste = await r.json();
  T("« Mes tournois » montre le tournoi", liste.miens.length === 1 && liste.miens[0].id === SAM.id && liste.compteurs.n === 1, dit(liste.miens));
  await passer(25 * MIN, 5000);
  T("une fois garde, plus aucun essai ; chaque joueur compte un tournoi, pas deux", lignes("SELECT valeur FROM stats WHERE cle = 'tournoi.n'").every(x => x.valeur === 1) && lignes("SELECT COUNT(*) AS n FROM stats WHERE cle = 'tournoi.n'")[0].n === 3);

  /* ------------------------------------------------------------------ */
  console.log("\n--- Dimanche : un compte supprime, une fiche passee en prive, sans revenir sur la page ---");
  env.TOURNOIS = "1";
  const DEUX = ["Dora", "Elio", "Fanny", "Gus", "Hugo"];
  for (const p of DEUX) membre(p, 900);
  const DIM = R.tournoiParId("2026-12-06-17");
  await jusqua(DIM.inscription + MIN, 60e3);
  AR = "arene-" + DIM.id;
  for (const p of DEUX) await entrer(p, DIM.id);
  await jusqua(DIM.debut + 1000);
  const finirTout = async () => { for (const x of parties(DEUX)) if (x.b && x.n) await gagne(x, x.b); };
  for (let i = 0; i < 6 && !DEUX.every(p => fiche(p).parties > 0); i++) { await finirTout(); await passer(8000); }
  await finirTout();
  await passer(2500);
  const dansLeTop = p => vue("Hugo").top.some(x => x[1] === p);
  T("cinq joueurs classes", DEUX.every(p => fiche(p).parties > 0) && DEUX.every(dansLeTop), dit(vue("Hugo").top));
  /* Dora ferme la page et supprime son compte ; Elio ferme la page et passe sa fiche en prive. */
  await fermer("Dora"); await fermer("Elio");
  sql("DELETE FROM jetons WHERE compte_id = ?", J.Dora.id); sql("DELETE FROM comptes WHERE id = ?", J.Dora.id);
  sql("UPDATE comptes SET prive = 1 WHERE id = ?", J.Elio.id);
  const ptsAvant = DEUX.map(p => fiche(p).pts);
  for (let i = 0; i < 3; i++) { await passer(25e3); await finirTout(); }
  await passer(2500);
  T("une minute plus tard, ni l'un ni l'autre n'est plus dans le classement en direct", !dansLeTop("Dora") && !dansLeTop("Elio") && fiche("Dora").sorti === 1 && fiche("Elio").sorti === 1, dit(vue("Hugo").top));
  T("...les autres y sont toujours, avec leurs points (ceux gagnes contre eux compris)", ["Fanny", "Gus", "Hugo"].every(dansLeTop) && ["Fanny", "Gus", "Hugo"].every(p => fiche(p).pts >= ptsAvant[DEUX.indexOf(p)]) && vue("Hugo").n === 3, dit(vue("Hugo").top));

  console.log("\n--- En pleine partie, et quand la base ne repond pas ---");
  await finirTout();
  let g2 = null;
  for (let i = 0; i < 80 && !(g2 = parties(DEUX).find(x => x.b && x.n)); i++) await passer(500);
  await coups(g2, "g1f3 g8f6");
  const sortant = g2.n, gagnant = g2.b, ptsG = fiche(gagnant).pts;
  const vraiePrep = env.DB.prepare.bind(env.DB);
  let lectures = 0, muette = true;
  env.DB.prepare = q => { if (/c\.prive = 0/.test(q)) { lectures++; if (muette) throw new Error("D1_ERROR"); } return vraiePrep(q); };
  sql("UPDATE comptes SET prive = 1 WHERE id = ?", J[sortant].id);
  await passer(70e3);
  T("la base ne repond pas : personne ne sort, et on lui a redemande", fiche(sortant).sorti === 0 && dansLeTop(sortant) && lectures >= 1, lectures);
  muette = false;
  await passer(70e3);
  T("la base repond : " + "celui dont la fiche est devenue privee sort du classement, sa partie continue", fiche(sortant).sorti === 1 && !dansLeTop(sortant) && fiche(sortant).g === g2.id && fiche(gagnant).g === g2.id, dit(fiche(sortant)));
  await coups(g2, "f3g1 f6g8 e2e4 e7e5 d1h5 b8c6 f1c4 g8f6 h5f7");
  await passer(2500);
  T("...son adversaire gagne la partie et ses 2 points", fiche(gagnant).pts === ptsG + 2 && !fiche(sortant).g, dit([fiche(gagnant).pts, ptsG]));
  await passer(40e3);
  T("...et il n'est plus apparie, page ouverte ou non", !fiche(sortant).g && fiche(sortant).sorti === 1);
  /* Ce que coute le controle : une lecture par minute, pas plus. */
  await finirTout();
  let g3 = null;
  for (let i = 0; i < 80 && !(g3 = parties(DEUX).find(x => x.b && x.n)); i++) await passer(500);
  await coups(g3, "g1f3 g8f6");
  await passer(5000);
  lectures = 0;
  const reveils = faux.ecrituresDe(AR);
  await passer(4 * MIN, 1000);
  T("deux joueurs en partie, rien d'autre ne bouge : une lecture de la base par minute", lectures >= 3 && lectures <= 5, lectures);
  T("...et une ou deux lignes ecrites par minute (le reveil)", faux.ecrituresDe(AR) - reveils <= 10, faux.ecrituresDe(AR) - reveils);
  env.DB.prepare = vraiePrep;

  console.log("\n--- Apres la fin ---");
  await gagne(g3, g3.b);
  await jusqua(DIM.fin + 1000, 1000);
  await finirTout();
  await passer(5000);
  const restants = DEUX.filter(p => !fiche(p).sorti);
  const ecrits = lignes("SELECT compte_id AS c FROM tournois_joueurs WHERE tournoi_id = ?", DIM.id).map(x => x.c).sort((a, b) => a - b);
  T("le classement garde ne contient que ceux qui restent", garde("ar").ecrit === 1 && dit(ecrits) === dit(restants.map(p => J[p].id).sort((a, b) => a - b)) && restants.length === 2, dit([ecrits, restants]));
  /* Un des deux supprime son compte le soir ; l'autre rouvre l'ecran de fin dix minutes plus tard. */
  const parti = restants[0], reste = restants[1];
  await fermer(parti); await fermer(reste);
  sql("DELETE FROM jetons WHERE compte_id = ?", J[parti].id); sql("DELETE FROM comptes WHERE id = ?", J[parti].id);
  await passer(10 * MIN, 10e3);
  await entrer(reste, DIM.id);
  await passer(2500);
  T("apres la fin aussi : un compte supprime disparait de l'ecran de fin des qu'on le rouvre", vue(reste).arrete === 1 && !vue(reste).top.some(x => x[1] === parti) && vue(reste).top.some(x => x[1] === reste), dit(vue(reste).top));

  console.log("\n" + ok + " OK, " + ko + " FAIL");
  process.exit(ko ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
