/* Refonte UI, passe 2 (2026-12-06) : rendu d'une medaille hors du site, pour
   les planches de propositions. Meme dessin que bxMedaille (src/badges.js) :
   si ce dernier change, recopier ici. Ne touche a rien du site. */
const BX_METAUX = {
  bronze: { face: ["#F0B98C", "#C07A47", "#7A4321"], tranche: ["#D99566", "#6A381A"], grave: "#4A2410" },
  argent: { face: ["#FFFFFF", "#C9CFCC", "#7E8784"], tranche: ["#E4E8E6", "#5E6765"], grave: "#2F3634" },
  or: { face: ["#FFF0C2", "#E9B44C", "#9C6512"], tranche: ["#F6CF77", "#7A4C0C"], grave: "#4E3104" },
  jade: { face: ["#C9F2DC", "#5FBF92", "#1F6B4A"], tranche: ["#F6CF77", "#7A4C0C"], grave: "#0C3524" },
  ombre: { face: ["#2C3532", "#232B28", "#1A201E"], tranche: ["#2A3230", "#141917"], grave: "rgba(236,234,227,.16)" }
};
let n = 0;
/* sym : le symbole (comme dans badges-medailles.json) ; corps : dessin libre
   pose tel quel dans le masque, deja a l'echelle de la medaille (-60..60). */
function medaille(metal, sym, o) {
  o = o || {};
  const m = BX_METAUX[metal], i = "m" + (++n), gagne = metal !== "ombre";
  sym = (sym || "").replace(/var\(--oeil\)/g, "#000");
  const masque = o.corps ? o.corps : '<g transform="scale(1.45)" style="color:#fff">' + sym.replace(/currentColor/g, "#fff") + "</g>";
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-60 -60 120 120"' + (o.taille ? ' width="' + o.taille + '" height="' + o.taille + '"' : "") + (o.x != null ? ' x="' + o.x + '" y="' + o.y + '"' : "") + "><defs>" +
    '<radialGradient id="' + i + 'f" cx="35%" cy="28%" r="80%"><stop offset="0" stop-color="' + m.face[0] + '"/><stop offset=".45" stop-color="' + m.face[1] + '"/><stop offset="1" stop-color="' + m.face[2] + '"/></radialGradient>' +
    '<linearGradient id="' + i + 't" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + m.tranche[0] + '"/><stop offset="1" stop-color="' + m.tranche[1] + '"/></linearGradient>' +
    '<linearGradient id="' + i + 'r" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".75"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>' +
    '<clipPath id="' + i + 'c"><circle r="54"/></clipPath>' +
    '<mask id="' + i + 'm" maskUnits="userSpaceOnUse" x="-60" y="-60" width="120" height="120">' + masque + "</mask></defs>" +
    (gagne ? '<circle r="56" cy="3" fill="rgba(0,0,0,.45)"/>' : "") +
    '<circle r="55" fill="url(#' + i + 't)"/><circle r="47" fill="url(#' + i + 'f)"/>' +
    (o.sansFilet ? "" : '<circle r="43" fill="none" stroke="' + m.grave + '" stroke-opacity=".35" stroke-width="1"/>') +
    '<circle r="47" fill="none" stroke="#000" stroke-opacity=".25" stroke-width="1.2"/>' +
    (o.dessous || "") +
    (gagne ? '<rect x="-60" y="-60" width="120" height="120" transform="translate(0 .9)" fill="#fff" opacity=".45" mask="url(#' + i + 'm)"/>' : "") +
    '<rect x="-60" y="-60" width="120" height="120" fill="' + m.grave + '" mask="url(#' + i + 'm)"/>' +
    (gagne ? '<g clip-path="url(#' + i + 'c)"><rect x="-22" y="-80" width="30" height="160" fill="url(#' + i + 'r)" transform="rotate(22)" opacity=".7"/></g>' : "") +
    "</svg>";
}
module.exports = { medaille, BX_METAUX };
