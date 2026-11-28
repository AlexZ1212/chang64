#!/usr/bin/env node
/* chang64 - tirer la paire de cles des notifications (2026-11-28)
 *
 * Usage : node worker-parties/cles_vapid.js
 *
 * Affiche une paire de cles VAPID neuve (courbe P-256), a poser comme
 * secrets du Worker chang64-parties :
 *   VAPID_PUBLIQUE   87 signes, donnee aux navigateurs des membres
 *   VAPID_PRIVEE     43 signes, ne sort jamais de Cloudflare
 * Rien n'est ecrit sur le disque et rien n'est envoye : les deux lignes
 * s'affichent une fois, a copier tout de suite dans Cloudflare. A ne lancer
 * qu'une fois : changer de paire oblige chaque appareil a se reabonner (la
 * page le fait toute seule a la visite suivante, voir notifsAbonnement).
 */
const { generateKeyPairSync } = require("crypto");
const jwk = generateKeyPairSync("ec", { namedCurve: "P-256" }).privateKey.export({ format: "jwk" });
const publique = Buffer.concat([Buffer.from([4]), Buffer.from(jwk.x, "base64url"), Buffer.from(jwk.y, "base64url")]).toString("base64url");
console.log("VAPID_PUBLIQUE = " + publique);
console.log("VAPID_PRIVEE   = " + jwk.d);
