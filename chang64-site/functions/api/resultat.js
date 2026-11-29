/* chang64 - mesure de la difficulte reelle des exercices (2026-10-25)
 *
 * Copyright (C) 2026 AlexZ1212 - GNU GPL v3 ou ulterieure, voir /LICENSE
 *
 * Recoit {id:"p123", ok:0|1} quand un joueur termine (ok:1, reussi du
 * premier coup) ou rate (ok:0) un exercice, et incremente deux compteurs
 * pour cet exercice dans la base D1 liee au projet sous le nom DB. Rien
 * d'autre n'est lu ni garde : ni adresse IP, ni date, ni en-tete, ni lien
 * entre deux envois. La page Confidentialite le decrit.
 *
 * Envoi groupe (2026-11-29, lot 5A, resultats_lot.js) : la page envoie
 * desormais les resultats d'une seance en une fois, a sa sortie :
 *   {l:"k3m9x2a7bq0", r:[["p123",1],["p45",0],...]}
 * au plus LOT_MAX resultats. Les deux formes sont acceptees : des visiteurs
 * garderont l'ancienne page en cache quelques jours. l, tire au hasard par
 * la page, ne designe personne : il sert seulement a ne pas compter deux
 * fois un lot recu deux fois. Il est note un jour dans le cache de
 * Cloudflare du centre qui l'a recu (aucune ecriture en base) ; un lot
 * renvoye arrive par le meme chemin et trouve la note. Un meme exercice
 * cite deux fois dans un lot n'est compte qu'une fois.
 * Ecriture : une requete D1 pour 50 resultats (100 valeurs liees, la limite
 * de D1), donc deux au plus par lot, et les memes lignes ecrites qu'avant.
 *
 * Table (creee une fois depuis la console D1) :
 *   CREATE TABLE resultats (id TEXT PRIMARY KEY,
 *     essais INTEGER NOT NULL DEFAULT 0, reussites INTEGER NOT NULL DEFAULT 0);
 *
 * Fonction Pages Functions : ce fichier est copie dans chang64-site/functions
 * par build_site.js, et _routes.json limite les fonctions a /api/*. */
const LOT_MAX = 100, PAR_REQUETE = 50;
const ID = /^p\d{1,7}$/, LOT = /^[a-z0-9]{6,24}$/;

export async function onRequestPost({ request, env }) {
  const texte = await request.text();
  /* Un envoi seul fait une trentaine d'octets, un lot plein moins de 2 000. */
  if (texte.length > 4000) return new Response(null, { status: 413 });
  let d;
  try { d = JSON.parse(texte); } catch (e) { return new Response(null, { status: 400 }); }
  if (d && Array.isArray(d.r)) return lot(d, request, env);
  if (texte.length > 200) return new Response(null, { status: 413 });
  const id = d && typeof d.id === "string" ? d.id : "";
  if (!ID.test(id) || (d.ok !== 0 && d.ok !== 1)) return new Response(null, { status: 400 });
  if (!env.DB) return new Response(null, { status: 503 });
  await env.DB.prepare(
    "INSERT INTO resultats (id, essais, reussites) VALUES (?1, 1, ?2) " +
    "ON CONFLICT(id) DO UPDATE SET essais = essais + 1, reussites = reussites + ?2"
  ).bind(id, d.ok).run();
  return new Response(null, { status: 204 });
}

async function lot(d, request, env) {
  if (typeof d.l !== "string" || !LOT.test(d.l) || !d.r.length) return new Response(null, { status: 400 });
  if (d.r.length > LOT_MAX) return new Response(null, { status: 413 });
  const vus = new Map();
  for (const x of d.r) {
    if (!Array.isArray(x) || x.length !== 2 || typeof x[0] !== "string" || !ID.test(x[0]) || (x[1] !== 0 && x[1] !== 1)) return new Response(null, { status: 400 });
    if (!vus.has(x[0])) vus.set(x[0], x[1]);
  }
  if (!env.DB) return new Response(null, { status: 503 });
  /* Deja recu : rien a ecrire. La note est posee avant l'ecriture, pour
     qu'un double qui arrive pendant celle-ci la trouve deja. */
  const cache = typeof caches !== "undefined" && caches.default ? caches.default : null;
  const cle = new Request(new URL("/api/resultat/lot/" + d.l, request.url).toString());
  if (cache) {
    try {
      if (await cache.match(cle)) return new Response(null, { status: 204 });
      await cache.put(cle, new Response("1", { headers: { "Cache-Control": "public, s-maxage=86400" } }));
    } catch (e) {}
  }
  const liste = [...vus], requetes = [];
  for (let k = 0; k < liste.length; k += PAR_REQUETE) {
    const part = liste.slice(k, k + PAR_REQUETE);
    requetes.push(env.DB.prepare(
      "INSERT INTO resultats (id, essais, reussites) VALUES " + part.map(() => "(?, 1, ?)").join(", ") +
      " ON CONFLICT(id) DO UPDATE SET essais = essais + 1, reussites = reussites + excluded.reussites"
    ).bind(...part.flat()));
  }
  try { await env.DB.batch(requetes); }
  catch (e) {
    /* Rien n'est ecrit (un batch D1 est une seule transaction) : la note est
       retiree, pour qu'un nouvel essai soit compte. */
    if (cache) try { await cache.delete(cle); } catch (x) {}
    return new Response(null, { status: 503 });
  }
  return new Response(null, { status: 204 });
}
