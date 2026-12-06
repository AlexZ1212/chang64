/* Refonte UI, lot 1 « A toi » : les planches avant/apres (2026-12-06).

   node planche.js [dossier d'apres]     (defaut : captures/lot1-atoi-maquette)

   Planche 7 : les six ecrans en francais ; planche 8 : en allemand ;
   planche 9 : les mots, langue par langue ; planche 10 : la hauteur de la
   boite (remarque d'Alexandre : « les blocs ont des hauteurs differentes »). Les captures viennent du banc
   (scenes.js), a 360 points ; la boite « a toi » y est posee a 250 points du
   haut, la planche recadre autour. */
const path = require("path");
const { planche, coupe, RACINE } = require("../../passe2/outils/planche.js");
const CAP = path.join(RACINE, "design", "refonte-ui", "captures");
const AVANT = path.join(CAP, "lot1-atoi-avant", "atoi");
const APRES = path.resolve(process.argv[2] || path.join(CAP, "lot1-atoi-maquette"), "atoi");
const SORTIE = path.join(__dirname, "planches");
const ECRANS = [
  ["1-ordinateur", "Partie contre l'ordinateur"],
  ["2-membres", "Partie entre membres"],
  ["3-correspondance", "Partie par correspondance"],
  ["4-finale", "Finale"],
  ["5-lecon", "Leçon"],
  ["6-exercice", "Exercice"]
];
const STYLE = `
.rang{align-items:center}
.nom .lettre{width:34px}
.vue img{width:360px;outline:0;border-radius:0;-webkit-mask-image:linear-gradient(transparent,#000 26px,#000 calc(100% - 26px),transparent);mask-image:linear-gradient(transparent,#000 26px,#000 calc(100% - 26px),transparent)}
table{border-collapse:collapse;margin:6px 0 22px;font-size:15px}
th{font:600 12.5px Archivo;letter-spacing:.06em;text-transform:uppercase;color:#96A5A5;text-align:left;padding:8px 14px 8px 0;border-bottom:1px solid rgba(234,236,234,.22)}
td{padding:9px 22px 9px 0;border-bottom:1px solid rgba(234,236,234,.1);vertical-align:top;max-width:430px}
td.ou{color:#96A5A5;max-width:230px}
td.av{color:#96A5A5}
td.ap b{font-weight:600;color:#DDAE95}
h2{font:600 22px/1.2 'Source Serif 4',Georgia,serif;margin:26px 0 4px}
h2 small{font:400 14px Archivo;color:#96A5A5;margin-left:8px}
`;
const vue = (titre, src) => `<div class="vue"><small>${titre}</small><img src="${src}" alt=""></div>`;
async function ecrans(num, lang, nomLangue, intro) {
  let corps = "";
  for (let i = 0; i < ECRANS.length; i++) {
    const [f, nom] = ECRANS[i];
    const a = await coupe(path.join(AVANT, f + "_" + lang + "_360.png"), path.join(CAP, "lot1-coupes", f + "-" + lang + "-avant.png"), 108, 250);
    const b = await coupe(path.join(APRES, f + "_" + lang + "_360.png"), path.join(CAP, "lot1-coupes", f + "-" + lang + "-apres.png"), 108, 250);
    corps += `<div class="rang"><div class="nom"><i class="lettre" style="font-style:normal">${i + 1}</i><b>${nom}</b></div>${vue("Aujourd'hui", a)}${vue("Après", b)}</div>`;
  }
  corps += `<p class="note">Captures du vrai site à 360 points (un téléphone). À droite, la boîte est mesurée identique sur les six écrans : 42 points de haut, mêmes marges, fond sombre, filet cuivre, l'éléphant, puis la phrase.</p>`;
  await planche(num + "-a-toi-" + (lang === "fr" ? "francais" : "allemand"), "« À toi de jouer » : les six écrans, en " + nomLangue, intro, corps, SORTIE, STYLE);
}
const L = (ou, av, ap) => `<tr><td class="ou">${ou}</td><td class="av">${av}</td><td class="ap">${ap}</td></tr>`;
const T = lignes => `<table><tr><th>Où</th><th>Aujourd'hui</th><th>Après</th></tr>${lignes.join("")}</table>`;
async function mots() {
  const corps =
    `<h2>Français <small>la formule : « À toi de jouer. »</small></h2>` + T([
      L("Exercice", "À toi. Un seul coup suffit.", "<b>À toi de jouer.</b> Un seul coup suffit."),
      L("Leçon, quand l'idée continue", "À toi : joue la suite de l'idée.", "<b>À toi de jouer.</b> Trouve la suite de l'idée."),
      L("Erreurs à revoir", "À toi. Les Blancs jouent.", "<b>À toi de jouer</b> avec les Blancs."),
      L("Coup repris, en partie (3 phrases au hasard)", "Coup repris. Personne n'a rien vu. À toi.", "Coup repris. Personne n'a rien vu. <b>À toi de jouer.</b>"),
      L("Coup juste, dans un exercice", "Bien, l'attaque continue. À toi.", "Bien, l'attaque continue. <b>À toi de jouer.</b>"),
      L("Déjà bons, inchangés", "À toi de jouer. | À toi de jouer. Encore 15 coups. | À toi de jouer, puis envoie le lien.", "pareil")
    ]) +
    `<h2>Allemand <small>la formule : « Du bist am Zug. »</small></h2>` + T([
      L("Exercice", "Du bist dran. Ein Zug genügt.", "<b>Du bist am Zug.</b> Ein Zug genügt."),
      L("Leçon, quand l'idée continue", "Du bist dran: Spiel den nächsten Zug der Idee.", "<b>Du bist am Zug.</b> Setz die Idee fort."),
      L("Partie par lien", "Du bist dran: zieh und schick dann den Link.", "<b>Du bist am Zug:</b> zieh und schick dann den Link."),
      L("Coup repris, échec, coup juste (5 phrases)", "Zug zurückgenommen. Keiner hat was gesehen. Du bist dran.", "Zug zurückgenommen. Keiner hat was gesehen. <b>Du bist am Zug.</b>"),
      L("Déjà bons, inchangés", "Du bist am Zug. | Du bist am Zug. Noch 15 Züge.", "pareil")
    ]) +
    `<h2>Anglais <small>la formule : « Your move. »</small></h2>` + T([
      L("Coup repris, en partie (3 phrases au hasard)", "Move taken back. Nobody saw a thing. Your turn.", "Move taken back. Nobody saw a thing. <b>Your move.</b>"),
      L("Leçon, quand l'idée continue", "Your turn: play the next move of the idea.", "<b>Your move.</b> Find the next move of the idea.")
    ]) +
    `<h2>Italien, turc, polonais, indonésien <small>une phrase à aligner : la partie par lien</small></h2>` + T([
      L("Italien", "Fai la tua mossa, poi manda il link.", "<b>Tocca a te:</b> muovi, poi manda il link."),
      L("Turc", "Hamleni yap, sonra bağlantıyı gönder.", "<b>Sıra sende:</b> oyna, sonra bağlantıyı gönder."),
      L("Polonais", "Wykonaj ruch, potem wyślij link.", "<b>Twój ruch:</b> zagraj, potem wyślij link."),
      L("Indonésien", "Langkahmu, lalu kirim tautannya.", "<b>Giliranmu:</b> melangkah, lalu kirim tautannya.")
    ]) +
    `<h2>Espagnol, portugais, russe <small>déjà réguliers, rien ne change</small></h2>` + T([
      L("Espagnol", "Te toca.", "pareil"),
      L("Portugais", "Sua vez.", "pareil"),
      L("Russe", "Твой ход.", "pareil")
    ]) +
    `<p class="note">La petite pastille « À toi » de la liste des parties par correspondance reste courte : c'est une étiquette, pas une phrase.</p>`;
  await planche("9-a-toi-les-mots", "« À toi de jouer » : les mots, langue par langue", "Chaque langue garde <b>une seule formule</b>. Le français, l'allemand et l'anglais en avaient deux ; quatre autres langues l'oubliaient dans une phrase.", corps, SORTIE, STYLE);
}
/* Planche 10 : la hauteur. Deux ecrans suffisent a montrer l'ecart : une
   partie (boite haute) et un exercice (boite resserree sur telephone). */
async function hauteur() {
  const BAS = path.join(CAP, "lot1-atoi-hauteur-a", "atoi");
  const lignes = [
    ["=", AVANT, "Aujourd'hui", "Sur téléphone, deux hauteurs : 42 points dans les parties et les leçons, 37 dans les exercices et les finales.", true],
    ["A", APRES, "Une seule boîte, 42 points", "La même partout, sur téléphone comme sur ordinateur. L'exercice gagne 5 points de haut sur téléphone."],
    ["B", BAS, "Une seule boîte, 37 points sur téléphone", "La boîte basse partout sur téléphone. Sur ordinateur elle reste à 42 : il y a donc encore deux hauteurs, selon l'appareil."]
  ];
  let corps = "";
  for (const [lettre, dossier, nom, texte, gris] of lignes) {
    const k = lettre === "=" ? "0" : lettre.toLowerCase();
    const p = await coupe(path.join(dossier, "1-ordinateur_fr_360.png"), path.join(CAP, "lot1-coupes", "hauteur-partie-" + k + ".png"), 196, 124);
    const e = await coupe(path.join(dossier, "6-exercice_fr_360.png"), path.join(CAP, "lot1-coupes", "hauteur-exercice-" + k + ".png"), 196, 124);
    corps += `<div class="rang"><div class="nom"><i class="lettre${gris ? " gris" : ""}" style="font-style:normal">${lettre}</i><b>${nom}</b><span>${texte}</span></div>${vue("Dans une partie", p)}${vue("Dans un exercice", e)}</div>`;
  }
  const C = (a, b, c, d) => `<tr><td class="ou">${a}</td><td class="av">${b}</td><td>${c}</td><td>${d}</td></tr>`;
  corps += `<h2>Les mesures <small>hauteur de la boîte, en points, relevée dans le navigateur</small></h2><table><tr><th>Écran, sur téléphone</th><th>Aujourd'hui</th><th>A</th><th>B</th></tr>` +
    C("Partie contre l'ordinateur", "42", "42", "37") + C("Partie entre membres", "42", "42", "37") + C("Partie par correspondance", "42", "42", "37") + C("Partie par lien", "42", "42", "37") +
    C("Leçon", "42", "42", "37") + C("Finale", "<b style='color:#DDAE95'>37</b>", "42", "37") + C("Exercice", "<b style='color:#DDAE95'>37</b>", "42", "37") +
    C("Sur ordinateur, tous les écrans", "42", "42", "42") + `</table>` +
    `<p class="note">D'où vient l'écart : la boîte des exercices avait été resserrée sur téléphone pour garder le bouton « Exercice suivant » à l'écran. Depuis, ce bouton est fixé en bas de l'écran : le resserrage ne sert plus. Tout le reste est déjà identique partout (texte de 13,5 points, filet de 3 points, mêmes arrondis).</p>`;
  await planche("10-a-toi-la-hauteur", "« À toi de jouer » : une seule hauteur de boîte", "Ta remarque : les boîtes n'ont pas la même hauteur d'un écran à l'autre. Voici l'écart d'aujourd'hui, mesuré, et les deux façons de le gommer.", corps, SORTIE, STYLE);
}
(async () => {
  const quoi = process.argv[3] || "tout";
  if (quoi === "tout" || quoi === "fr") await ecrans(7, "fr", "français", "À gauche, le site d'aujourd'hui : l'éléphant n'est que dans les exercices et les finales, et la phrase change d'un écran à l'autre. À droite, <b>la même boîte (même hauteur, mêmes marges), l'éléphant et les mêmes mots partout</b>.");
  if (quoi === "tout" || quoi === "de") await ecrans(8, "de", "allemand", "Les mêmes six écrans dans la page allemande, la plus longue. Aujourd'hui l'allemand dit « Du bist dran. » dans les exercices et « Du bist am Zug. » en partie ; à droite, <b>« Du bist am Zug. » partout, dans la même boîte</b>.");
  if (quoi === "tout" || quoi === "mots") await mots();
  if (quoi === "tout" || quoi === "hauteur") await hauteur();
})();
