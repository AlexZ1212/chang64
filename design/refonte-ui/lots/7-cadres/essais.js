/* Refonte UI, lot 7 « cadres » (2026-12-06) : les feuilles de style d'essai,
   posees dans le Chrome du banc seulement (scenes.js, variable CADRES_ESSAI).
   Le site n'est pas touche : c'est ce qui sert a montrer une proposition
   avant de la coder.

   Sur telephone, la boite de message prend toute la largeur de son panneau.
   Sa largeur vient donc de la marge interieure du panneau :
     Jouer    : 16 de chaque cote (la regle du site, .panel)  -> boite de 310
     Resoudre : 12 de chaque cote (resserre le 2026-10)       -> boite de 318
     Lecon    : la lecon est une seule feuille d'un bord a l'autre de
                l'ecran, sans panneau autour du texte         -> boite de 334

   m16 : 16 partout. Resoudre et Ouvertures reprennent la marge du site, a
         gauche et a droite seulement (le haut et le bas restent resserres).
   m12 : 12 partout ou il y a un echiquier. Les panneaux de Jouer (contre
         l'ordinateur, entre membres, par lien) passent a 12.
   Les variantes « -lecon » rentrent en plus le texte de la lecon pour que sa
   boite ait la meme largeur que les autres (l'echiquier ne bouge pas). */
/* Sur ordinateur, le menu de Resoudre tient dans une colonne de 760 quand les
   menus de Jouer et d'Analyser en prennent 1080 :
   r2 : 1080, deux colonnes comme aujourd'hui (cartes plus larges) ;
   r4 : 1080, quatre colonnes, le picto au-dessus du texte comme sur les cartes de Jouer. */
const R1080 = "@media(min-width:861px){#appLayout.solo:has(#solveMenu:not(.hide)){max-width:none}}";
const R16 ="@media(max-width:520px){#pane-puzzles .panel,#pane-ouvertures .panel{padding-left:16px;padding-right:16px}}";
const R12 = "@media(max-width:520px){#pane-play .panel,#pane-friend .panel{padding-left:12px;padding-right:12px}}";
const lecon = n => "@media(max-width:860px){#appLayout[data-mode=\"debut\"] .panel.debut{padding:0 " + n + "px}}";
module.exports = {
  /* La colonne etroite des ecrans a lire, sur ordinateur : 860 pour Apprendre,
     760 pour les ecrans sans echiquier (inviter, par motif). c760 : 760
     partout ; c860 : 860 partout. */
  c760: "@media(min-width:861px){#pane-apprendre{max-width:760px}}",
  c860: ".layout.solo{max-width:860px}",
  r2: R1080,
  r4: R1080 + "@media(min-width:861px){#solveMenu{grid-template-columns:repeat(4,1fr)}#solveMenu .solveCard.avec-picto{flex-direction:column}}",
  m16: R16,
  m12: R12,
  "m16-lecon": R16 + lecon(12),
  "m12-lecon": R12 + lecon(8)
};
