(function(){
  /* Lot 12 (2026-12-07) : tous les blocs a pastille glissante visibles a l'ecran.
     Releve passe au banc par --mesure (une expression, rendue apres chaque scene).
     La pastille est mesuree telle qu'elle est dessinee (::before du bloc, ou
     .tabs-marque, ou .sitetabs>i) ; son ecart au bouton choisi (delta) sert a
     placer la pastille sur le premier bouton (blanc a gauche) et le dernier
     (blanc a droite, rangee defilee jusqu'au bout). */
  const SEL=".tabs,.sitetabs,.seg,.tc-cats,.tc-chips,.chips:not(#mkOptions),.debut-pas";
  const ACTIF='[aria-current]:not([aria-current="false"]),[aria-pressed="true"],[aria-checked="true"]';
  const vu=e=>{const r=e.getBoundingClientRect();if(!r.width||!r.height)return false;for(let x=e;x;x=x.parentElement){const s=getComputedStyle(x);if(s.display==="none"||s.visibility==="hidden"||+s.opacity<0.05)return false;}return true;};
  const nom=e=>(e.id?"#"+e.id:"")+"."+String(e.className).trim().split(/\s+/).filter(c=>!/^(glisse|glisse-net|glisse-pale|donne|has-scroll)/.test(c)).join(".");
  const out=[];
  for(const c of document.querySelectorAll(SEL)){
    if(!vu(c))continue;
    const items=[...c.children].filter(b=>/^(BUTTON|A)$/.test(b.tagName)&&b.offsetWidth);
    if(!items.length)continue;
    const cs=getComputedStyle(c),rc=c.getBoundingClientRect();
    const bl=parseFloat(cs.borderLeftWidth),bt=parseFloat(cs.borderTopWidth),br=parseFloat(cs.borderRightWidth),bb=parseFloat(cs.borderBottomWidth);
    /* Bords interieurs exacts : clientWidth et clientHeight sont arrondis au point. */
    const iw=rc.width-bl-br,ih=rc.height-bt-bb;
    const garde=c.scrollLeft;
    const R=b=>{const r=b.getBoundingClientRect();return {x:r.left-rc.left-bl+c.scrollLeft,y:r.top-rc.top-bt,w:r.width,h:r.height};};
    const rs=items.map(R);
    const ia=items.findIndex(b=>b.matches(ACTIF));
    /* La pastille dessinee. */
    let p=null,sorte="";
    const marque=c.querySelector(":scope>.tabs-marque")||(c.matches(".sitetabs")?c.querySelector(":scope>i"):null);
    if(marque){const r=marque.getBoundingClientRect();if(r.width&&+getComputedStyle(marque).opacity>0.05){p={x:r.left-rc.left-bl+c.scrollLeft,y:r.top-rc.top-bt,w:r.width,h:r.height};sorte="element";}}
    if(!p&&c.classList.contains("glisse")){const b=getComputedStyle(c,"::before"),m=/matrix\(([^)]+)\)/.exec(b.transform);const t=m?m[1].split(",").map(Number):[1,0,0,1,0,0];p={x:t[4],y:t[5],w:parseFloat(b.width),h:parseFloat(b.height)};sorte="::before";}
    if(!p&&ia>=0){p=Object.assign({},rs[ia]);sorte="fond du bouton";}
    const d=p&&ia>=0?{l:p.x-rs[ia].x,t:p.y-rs[ia].y,r:(rs[ia].x+rs[ia].w)-(p.x+p.w),b:(rs[ia].y+rs[ia].h)-(p.y+p.h)}:{l:0,t:0,r:0,b:0};
    const premier=rs[0],dernier=rs[rs.length-1];
    c.scrollLeft=c.scrollWidth;
    const rd=items[items.length-1].getBoundingClientRect();
    const droiteVue=(rc.left+bl+iw)-(rd.right-d.r);
    c.scrollLeft=garde;
    const f=v=>+v.toFixed(2);
    const fond=cs.backgroundColor,contour=bt>0&&cs.borderTopStyle!=="none";
    out.push({sel:nom(c),dans:((c.parentElement&&c.parentElement.closest("[id]"))||{}).id||"",
      txt:items.map(b=>b.textContent.trim().replace(/\s+/g," ")).join("|").slice(0,140),n:items.length,actif:ia,pastille:sorte,
      contour,fond,hauteur:f(rc.height),largeur:f(rc.width),defile:c.scrollWidth>c.clientWidth+1,rangs:new Set(rs.map(r=>Math.round(r.y))).size,
      padding:[cs.paddingTop,cs.paddingRight,cs.paddingBottom,cs.paddingLeft].map(parseFloat),bord:bt,
      hBouton:f(Math.max(...rs.map(r=>r.h))),police:parseFloat(getComputedStyle(items[0]).fontSize),
      delta:[d.t,d.r,d.b,d.l].map(f),
      haut:f(Math.min(...rs.map(r=>r.y))+d.t),bas:f(ih-Math.max(...rs.map(r=>r.y+r.h))+d.b),
      gauche:f(premier.x+d.l),droite:f(droiteVue),
      pastilleActuelle:p?[p.x,p.y,p.w,p.h].map(f):null,rect:[rc.left,rc.top,rc.width,rc.height].map(f)});
  }
  return out;
})()
