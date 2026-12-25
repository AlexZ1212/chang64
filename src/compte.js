/* ==========================================================
   COMPTE : PSEUDO + CODE (2026-11-16)
   ========================================================== */
/* Un compte facultatif pour retrouver sa progression sur plusieurs appareils
   (serveur : functions/api/compte/[[route]].js). Colle apres webapp.js par
   build_site.js. Quatre parties :
   1. le pseudo (memes regles que le serveur, bloc recopie) et le code, etire
      ici avant tout envoi : le serveur ne voit jamais le code choisi ;
   2. la fusion de deux progressions (cpFusion, fonction pure, testee par
      tests/check_compte_fusion.js) ;
   3. la synchronisation (cpSynchro) ;
   4. les ecrans de la vue "Mon compte" du menu.
   Rien ne change pour qui n'a pas de compte : sans session, ce module ne
   fait aucune requete. */

/* PSEUDO-DEBUT : ce bloc est recopie a l'identique dans compte.js (le
   navigateur s'en sert pour verifier le pseudo pendant la saisie et pour
   saler l'etirement du code) ; check_compte_serveur.js compare les deux. */
const PSEUDO_MIN = 3, PSEUDO_MAX = 20;
const PSEUDO_SOSIES = { "а": "a", "в": "b", "е": "e", "к": "k", "м": "m", "н": "h", "о": "o", "р": "p", "с": "c", "т": "t", "у": "y", "х": "x", "ѕ": "s", "і": "i", "ј": "j", "һ": "h", "ԁ": "d", "ԛ": "q", "ԝ": "w", "ı": "i", "ł": "l", "ø": "o", "đ": "d", "α": "a", "ο": "o", "ρ": "p", "ν": "v", "τ": "t", "ι": "i", "κ": "k" };
const PSEUDO_ECRITURES = ["Latin", "Cyrillic", "Greek", "Arabic", "Hebrew", "Thai", "Devanagari", "Hangul", "Han", "Hiragana", "Katakana"];
const PSEUDO_RESERVES = ["chang64", "admin", "moderat", "support", "officiel", "official", "staff", "systeme", "system"];
const PSEUDO_INTERDITS = ["fuck", "shit", "bitch", "cunt", "nigg", "fagg", "whore", "slut", "porn", "sex", "penis", "vagin", "hitler", "nazi", "pedoph", "rapist",
  "pute", "salop", "connard", "connasse", "encul", "nique", "merde", "batard", "pedale", "tapette", "bougnoul", "negro",
  "puta", "mierda", "pendej", "maricon", "cabron", "polla", "caralh", "foda", "buceta", "viado",
  "fotze", "schlampe", "arschloch", "wichser", "hurensohn", "schwuchtel",
  "cazzo", "stronz", "vaffancul", "puttana", "troia", "frocio",
  "kurwa", "chuj", "pizd", "jeban", "pierdol",
  "orospu", "siktir", "yarrak", "amcik",
  "bangsat", "kontol", "memek", "ngentot", "anjing",
  "хуй", "хуе", "пизд", "бляд", "блят", "ебат", "ебан", "сука", "пидор", "мудак", "говн"];
const PSEUDO_INTERDITS_EXACTS = ["rape", "bite", "con", "cul", "pd", "ass", "dick", "cock", "anal", "anus", "tits", "nique", "zob", "fdp", "ntm"];
/* Rend {ok:true, pseudo, cle} ou {ok:false, raison} ; raison vaut
   "longueur", "caracteres", "melange" ou "interdit". */
function pseudoValider(brut) {
  if (typeof brut !== "string") return { ok: false, raison: "caracteres" };
  const pseudo = brut.normalize("NFC").trim();
  const n = Array.from(pseudo).length;
  if (n < PSEUDO_MIN || n > PSEUDO_MAX) return { ok: false, raison: "longueur" };
  if (!/^[\p{L}0-9_-]+$/u.test(pseudo) || !/[\p{L}0-9]/u.test(pseudo)) return { ok: false, raison: "caracteres" };
  /* Une seule ecriture par pseudo : pas de lettre cyrillique glissee dans un
     mot latin pour imiter quelqu'un. Le japonais melange les siennes. */
  const vues = new Set();
  for (const c of pseudo) {
    if (!/\p{L}/u.test(c)) continue;
    const e = PSEUDO_ECRITURES.find(x => new RegExp("\\p{Script=" + x + "}", "u").test(c));
    if (!e) return { ok: false, raison: "caracteres" };
    vues.add(e === "Hiragana" || e === "Katakana" ? "Han" : e);
  }
  if (vues.size > 1) return { ok: false, raison: "melange" };
  const bas = pseudo.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase();
  const cle = Array.from(bas).map(c => PSEUDO_SOSIES[c] || c).join("");
  const nu = s => s.replace(/[_-]/g, "").replace(/0/g, "o").replace(/1/g, "i").replace(/3/g, "e").replace(/4/g, "a").replace(/5/g, "s").replace(/7/g, "t").replace(/8/g, "b");
  for (const s of [nu(bas), nu(cle), bas.replace(/[_-]/g, "")]) {
    if (PSEUDO_INTERDITS_EXACTS.includes(s)) return { ok: false, raison: "interdit" };
    if (PSEUDO_RESERVES.some(m => s.includes(m)) || PSEUDO_INTERDITS.some(m => s.includes(m))) return { ok: false, raison: "interdit" };
  }
  return { ok: true, pseudo, cle };
}
/* PSEUDO-FIN */

/* ---------- Le code ---------- */
/* Au moins 6 chiffres, et pas un code que tout le monde essaierait en
   premier : les pseudos sont publics (classement), un code evident ne
   tiendrait pas cinq essais. Rend "" si le code convient, sinon la raison :
   "chiffres", "court", "long" ou "facile". */
const CP_CODES_FACILES=["123123","112233","111222","121212","123321","101010","147258","258369","159753","789456","456789","654321","696969","102030","131313","246810","135790","112358","314159","420420","007007"];
function cpCodeDefaut(c){
  if(!/^\d*$/.test(c))return "chiffres";
  if(c.length<6)return "court";
  if(c.length>12)return "long";
  const d=Array.from(c,Number);
  if(d.every(x=>x===d[0]))return "facile";
  for(const pas of [1,9])if(d.every((x,i)=>!i||x===(d[i-1]+pas)%10))return "facile";
  for(const n of [1,2,3])if(c.length%n===0&&c.length>n&&c===c.slice(0,n).repeat(c.length/n))return "facile";
  if(CP_CODES_FACILES.includes(c))return "facile";
  return "";
}
/* Etirement : PBKDF2-SHA256, sale par le pseudo. Un voleur de la base doit
   refaire ce calcul pour chaque code essaye ; le serveur, lui, ne recoit que
   le resultat. Ne JAMAIS changer ces parametres : plus personne ne pourrait
   se connecter. Une evolution passerait par un nouveau prefixe de version. */
const CP_TOURS=150000;
async function cpEtirer(cle,code){
  const e=new TextEncoder();
  const k=await crypto.subtle.importKey("raw",e.encode(code),"PBKDF2",false,["deriveBits"]);
  const bits=await crypto.subtle.deriveBits({name:"PBKDF2",hash:"SHA-256",salt:e.encode("chang64-compte-v1:"+cle),iterations:CP_TOURS},k,256);
  let s="";for(const o of new Uint8Array(bits))s+=String.fromCharCode(o);
  return btoa(s).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
}

/* ---------- Fusion de deux progressions ---------- */
/* Une "enveloppe" reunit ce qui suit le joueur d'un appareil a l'autre :
     {v:1, t:{nom: date du dernier changement}, vv:{appareil: numero d'envoi},
      progress, prefs, debut, games, friendgames, duels, duelNom}
   cpFusion(local, distant, base) rend l'enveloppe fusionnee. base est le
   dernier etat que cet appareil sait partage avec le serveur : avec lui, deux
   appareils qui ont chacun avance s'additionnent (local + distant - base) ;
   sans lui (premiere connexion d'un appareil), on prend le plus grand, pour
   ne jamais compter deux fois. Regles :
   - compteurs (exercices resolus, par motif, victoires, defis) : additionnes ;
   - records (Sprint, Coordonnees, meilleure suite, meilleur jour) : le
     meilleur ; finales : le moins de coups ; exercice le plus rapide : le
     plus court ;
   - ensembles (badges, jours joues, exercices du jour, ouvertures, lecons) :
     reunis ; date d'un badge : la plus ancienne ;
   - journaux (classement, reussites, parties) : reunis, tries, plafonnes ;
   - serie de jours : les deux series sont raboutees si elles se touchent ;
   - etat du moment (niveau, classement, suite en cours, preferences, etape de
     Je debute) : celui de l'appareil qui a joue en dernier ;
   - un champ inconnu (ajoute plus tard) : celui de l'appareil le plus recent ;
   - remise a zero : la plus recente efface tout ce qui la precede, partout. */
const CP_NOMS=["progress","prefs","debut","chemin","games","friendgames","duels","duelNom"];
function cpNombre(x){return typeof x==="number"&&isFinite(x)?x:0;}
function cpObjet(x){return x&&typeof x==="object"&&!Array.isArray(x)?x:{};}
function cpListe(x){return Array.isArray(x)?x:[];}
/* JSON a cles triees : deux objets egaux donnent le meme texte. */
function cpTexte(x){
  if(Array.isArray(x))return "["+x.map(cpTexte).join(",")+"]";
  if(x&&typeof x==="object")return "{"+Object.keys(x).filter(k=>x[k]!==undefined).sort().map(k=>JSON.stringify(k)+":"+cpTexte(x[k])).join(",")+"}";
  return JSON.stringify(x===undefined?null:x);
}
function cpUnion(a,b){const vus=new Set(),out=[];for(const x of cpListe(a).concat(cpListe(b))){const k=typeof x==="string"?x:cpTexte(x);if(!vus.has(k)){vus.add(k);out.push(x);}}return out;}
function cpCles(a,b){return Array.from(new Set(Object.keys(cpObjet(a)).concat(Object.keys(cpObjet(b)))));}
function cpJour(k){return Math.round(new Date(k+"T12:00:00Z").getTime()/864e5);}
/* Addition a trois voies, jamais en dessous du plus grand des deux. */
function cpPlus(l,d,b,avecBase){const x=cpNombre(l),y=cpNombre(d);return avecBase?Math.max(x,y,x+y-cpNombre(b)):Math.max(x,y);}
function cpSerie(l,d){
  const a={n:cpNombre(l.days),k:typeof l.lastDay==="string"?l.lastDay:""},c={n:cpNombre(d.days),k:typeof d.lastDay==="string"?d.lastDay:""};
  if(!a.k)return c;if(!c.k)return a;
  const x=cpJour(a.k)>=cpJour(c.k)?a:c,y=x===a?c:a;
  if(a.k===c.k)return {n:Math.max(a.n,c.n),k:a.k};
  const dx=cpJour(x.k)-Math.max(1,x.n)+1,dy=cpJour(y.k)-Math.max(1,y.n)+1;
  /* La plus recente commence au plus tard le lendemain de la fin de
     l'autre : c'est une seule et meme serie. */
  if(dx<=cpJour(y.k)+1)return {n:cpJour(x.k)-Math.min(dx,dy)+1,k:x.k};
  return x;
}
/* Elo contre l'ordinateur (2026-11-21). Avec une base (appareil deja relie),
   chaque cote apporte ses parties jouees depuis : les variations et les
   comptes s'additionnent. Sans base (premiere connexion, "Fusionner"), on ne
   prend PAS le plus haut, trop facile a gonfler : on garde le classement qui
   repose sur le plus de parties classees. Les courbes sont reunies. */
function cpEloValide(e){return !!(e&&typeof e==="object"&&typeof e.r==="number"&&isFinite(e.r)&&typeof e.n==="number"&&e.n>=0);}
function cpFusionElo(l,d,b,distantRecent){
  const vl=cpEloValide(l),vd=cpEloValide(d);
  if(!vl&&!vd)return undefined;
  const borne=r=>Math.max(100,Math.min(3000,Math.round(r)));
  const pts=e=>cpListe(e&&e.h).filter(x=>Array.isArray(x)&&typeof x[0]==="number"&&typeof x[1]==="number");
  const vus=new Map();
  for(const x of pts(distantRecent?l:d).concat(pts(distantRecent?d:l)))vus.set(x[0],x);
  const h=Array.from(vus.values()).sort((x,y)=>x[0]-y[0]).slice(-50);
  const pic=e=>typeof e.pic==="number"?e.pic:e.r;
  if(!vl||!vd){const s=vl?l:d;return {r:borne(s.r),n:Math.floor(s.n),pic:borne(Math.max(pic(s),s.r)),h:h};}
  if(cpEloValide(b)&&l.n>=b.n&&d.n>=b.n){
    const r=borne(l.r+d.r-b.r);
    return {r:r,n:Math.floor(l.n+d.n-b.n),pic:borne(Math.max(pic(l),pic(d),r)),h:h};
  }
  const fin=e=>{const p=pts(e);return p.length?p[p.length-1][0]:0;};
  const s=l.n!==d.n?(l.n>d.n?l:d):fin(l)!==fin(d)?(fin(l)>fin(d)?l:d):(distantRecent?d:l);
  return {r:borne(s.r),n:Math.floor(s.n),pic:borne(Math.max(pic(s),s.r)),h:h};
}
function cpFusionProg(l,d,b,distantRecent){
  l=cpObjet(l);d=cpObjet(d);
  /* Remise a zero ("Recommencer la progression") : elle porte une date, raz.
     Le cote dont la remise a zero est la plus recente l'emporte en entier,
     sinon l'ancienne progression reviendrait par un autre appareil. */
  /* Seulement pour un appareil deja relie au compte (il a une base) : un
     appareil qui se connecte pour la premiere fois garde ce qu'il apporte. */
  const avecBase=!!b;b=cpObjet(b);
  if(avecBase&&cpNombre(l.raz)!==cpNombre(d.raz))return JSON.parse(JSON.stringify(cpNombre(l.raz)>cpNombre(d.raz)?l:d));
  const R=distantRecent?d:l,A=distantRecent?l:d;
  const o=Object.assign({},A,R);
  const max=k=>{if(typeof l[k]==="number"||typeof d[k]==="number")o[k]=Math.max(cpNombre(l[k]),cpNombre(d[k]));};
  o.solved=cpPlus(l.solved,d.solved,b.solved,avecBase);
  ["best","rushBest","coordBest","bestDay","raz"].forEach(max);
  const vit=[l.fastestSolveMs,d.fastestSolveMs].filter(x=>typeof x==="number"&&x>0);
  if(vit.length)o.fastestSolveMs=Math.min.apply(null,vit);else delete o.fastestSolveMs;
  if(l.usedHint||d.usedHint)o.usedHint=true;
  /* Classement : celui dont le dernier point du journal est le plus recent. */
  const hl=cpListe(l.ratingHistory),hd=cpListe(d.ratingHistory);
  const fin=h=>h.length?cpNombre(h[h.length-1].t):0;
  if(hl.length||hd.length){
    o.ratingHistory=cpUnion(hl,hd).filter(x=>x&&typeof x.t==="number").sort((x,y)=>x.t-y.t).slice(-500);
    const src=fin(hl)===fin(hd)?R:fin(hd)>fin(hl)?d:l;
    if(typeof src.rating==="number")o.rating=src.rating;
  }
  if(l.solveLog||d.solveLog)o.solveLog=Array.from(new Set(cpListe(l.solveLog).concat(cpListe(d.solveLog)).filter(x=>typeof x==="number"))).sort((x,y)=>x-y).slice(-500);
  /* Badges : reunis, dans l'ordre ou ils ont ete gagnes. */
  if(l.badges||d.badges){
    o.badgeDates={};
    for(const k of cpCles(l.badgeDates,d.badgeDates)){const v=[cpObjet(l.badgeDates)[k],cpObjet(d.badgeDates)[k]].filter(x=>typeof x==="number");if(v.length)o.badgeDates[k]=Math.min.apply(null,v);}
    const rang={};cpListe(R.badges).concat(cpListe(A.badges)).forEach((id,i)=>{if(rang[id]===undefined)rang[id]=i;});
    o.badges=cpUnion(R.badges,A.badges).filter(x=>typeof x==="string").sort((x,y)=>(o.badgeDates[x]||0)-(o.badgeDates[y]||0)||rang[x]-rang[y]);
  }
  if(l.dailyLog||d.dailyLog)o.dailyLog=Object.assign({},cpObjet(l.dailyLog),cpObjet(d.dailyLog));
  /* Jours sauves par un gel (2026-12-01) : reunis, tries, les 60 derniers. */
  if(l.gelJours||d.gelJours)o.gelJours=cpUnion(l.gelJours,d.gelJours).filter(x=>typeof x==="string"&&/^\d{4}-\d\d-\d\d$/.test(x)).sort().slice(-60);
  {
    const x=l.dailyRes,y=d.dailyRes;
    if(x&&y&&x.k&&y.k)o.dailyRes=x.k!==y.k?(x.k>y.k?x:y):(cpNombre(x.f)-cpNombre(y.f)||cpNombre(x.i)-cpNombre(y.i))<=0?x:y;
  }
  if(l.themeSolved||d.themeSolved){
    o.themeSolved={};
    for(const k of cpCles(l.themeSolved,d.themeSolved))o.themeSolved[k]=cpPlus(cpObjet(l.themeSolved)[k],cpObjet(d.themeSolved)[k],cpObjet(b.themeSolved)[k],avecBase);
  }
  /* Finales a jouer jusqu'au bout reussies (2026-12-06) : reunies, la date la plus ancienne. */
  if(l.fjReussies||d.fjReussies){
    o.fjReussies={};
    for(const k of cpCles(l.fjReussies,d.fjReussies)){const v=[cpObjet(l.fjReussies)[k],cpObjet(d.fjReussies)[k]].filter(x=>typeof x==="number");if(v.length)o.fjReussies[k]=Math.min.apply(null,v);}
  }
  if(l.endgames||d.endgames){
    o.endgames={};
    for(const k of cpCles(l.endgames,d.endgames)){const v=[cpObjet(l.endgames)[k],cpObjet(d.endgames)[k]].filter(x=>typeof x==="number");if(v.length)o.endgames[k]=Math.min.apply(null,v);}
  }
  /* File des erreurs a revoir : une entree sortie de la file sur un appareil
     (cinq reussites espacees) ne revient pas par l'autre. */
  if(l.mistakeQueue||d.mistakeQueue){
    const par=q=>{const m=new Map();for(const e of cpListe(q))if(e&&e.id!==undefined)m.set(String(e.id),e);return m;};
    const ml=par(l.mistakeQueue),md=par(d.mistakeQueue),mb=par(b.mistakeQueue),out=[];
    for(const id of new Set(Array.from(ml.keys()).concat(Array.from(md.keys())))){
      const x=ml.get(id),y=md.get(id);
      if(avecBase&&mb.has(id)&&(!x||!y))continue;
      out.push(!x?y:!y?x:(cpNombre(x.box)-cpNombre(y.box)||cpNombre(x.due)-cpNombre(y.due))>=0?x:y);
    }
    o.mistakeQueue=out.sort((x,y)=>cpNombre(x.ts)-cpNombre(y.ts)).slice(-200);
  }
  {
    const e=cpFusionElo(l.eloOrdi,d.eloOrdi,avecBase?b.eloOrdi:null,distantRecent);
    if(e)o.eloOrdi=e;else delete o.eloOrdi;
    /* Elo Blitz et Classique contre l'ordinateur (2026-12-08, elo.js) : meme
       fusion, famille par famille. */
    const F=x=>x&&typeof x==="object"&&!Array.isArray(x)?x:{},ef={};
    for(const k of ["b","c"]){const x=cpFusionElo(F(l.eloOrdiF)[k],F(d.eloOrdiF)[k],avecBase?F(b.eloOrdiF)[k]:null,distantRecent);if(x)ef[k]=x;}
    if(Object.keys(ef).length)o.eloOrdiF=ef;else delete o.eloOrdiF;
  }
  const s=cpSerie(l,d);
  if(s.k){o.days=s.n;o.lastDay=s.k;}
  /* Compteur du jour : meme jour des deux cotes, on additionne. */
  if(l.dayCountDate&&l.dayCountDate===d.dayCountDate)o.dayCount=cpPlus(l.dayCount,d.dayCount,b.dayCountDate===l.dayCountDate?b.dayCount:0,avecBase);
  else if(l.dayCountDate||d.dayCountDate){const src=String(l.dayCountDate||"")>=String(d.dayCountDate||"")?l:d;o.dayCount=cpNombre(src.dayCount);o.dayCountDate=src.dayCountDate;}
  if(typeof o.dayCount==="number")o.bestDay=Math.max(cpNombre(o.bestDay),o.dayCount);
  /* Compteurs des badges (badges.js) : f = faits acquis, j = jours joues,
     c = compteurs et etats (objectif du jour, gels, defis de la semaine). */
  if(l.bx||d.bx){
    const xl=cpObjet(l.bx),xd=cpObjet(d.bx),xb=cpObjet(b.bx),cl=cpObjet(xl.c),cd=cpObjet(xd.c),cb=cpObjet(xb.c);
    const cR=distantRecent?cd:cl,cA=distantRecent?cl:cd,c=Object.assign({},cA,cR);
    for(const k of ["vic","defisFaits","semParfaites","errSues"])if(typeof cl[k]==="number"||typeof cd[k]==="number")c[k]=cpPlus(cl[k],cd[k],cb[k],avecBase);
    if(typeof cl.defaite==="number"||typeof cd.defaite==="number")c.defaite=Math.max(cpNombre(cl.defaite),cpNombre(cd.defaite));
    if(cl.perduNiv||cd.perduNiv)c.perduNiv=Object.assign({},cpObjet(cl.perduNiv),cpObjet(cd.perduNiv));
    for(const k of ["langues","ouvFam"])if(cl[k]||cd[k])c[k]=cpUnion(cl[k],cd[k]);
    /* Badges des parties entre membres (2026-11-22) : parties tirees au hasard (les 20 dernieres), ligues ouvertes. */
    if(cl.hasard||cd.hasard)c.hasard=cpUnion(cl.hasard,cd.hasard).filter(x=>typeof x==="string").slice(-20);
    if(cl.ligues||cd.ligues)c.ligues=1;
    if(cl.tournois||cd.tournois)c.tournois=1;
    if(cl.jour&&cl.jour===cd.jour)c.jourN=cpPlus(cl.jourN,cd.jourN,cb.jour===cl.jour?cb.jourN:0,avecBase);
    else if(cl.jour||cd.jour){const src=String(cl.jour||"")>=String(cd.jour||"")?cl:cd;c.jour=src.jour;c.jourN=cpNombre(src.jourN);}
    /* Gels : gagnes et depenses s'additionnent quand on connait la base.
       Sans base (premiere connexion d'un appareil, « Fusionner »), le plus
       grand des deux (2026-11-21, signale par Alexandre : l'appareil, plus
       recent mais a 0 gel, effacait les 2 gels du compte). */
    if(avecBase&&typeof cl.gels==="number"&&typeof cd.gels==="number")c.gels=Math.max(0,Math.min(2,cl.gels+cd.gels-cpNombre(cb.gels)));
    else if(!avecBase&&(typeof cl.gels==="number"||typeof cd.gels==="number"))c.gels=Math.min(2,Math.max(cpNombre(cl.gels),cpNombre(cd.gels)));
    if(cl.objDernier||cd.objDernier){
      const src=String(cl.objDernier||"")===String(cd.objDernier||"")?(cpNombre(cl.objSerie)>=cpNombre(cd.objSerie)?cl:cd):String(cl.objDernier||"")>String(cd.objDernier||"")?cl:cd;
      c.objDernier=src.objDernier;c.objSerie=cpNombre(src.objSerie);
    }
    /* Defis de la semaine : la semaine la plus recente ; meme semaine, le
       meilleur de chaque defi. */
    const dl=cl.defis,dd=cd.defis;
    if(dl&&dd&&dl.lundi&&dd.lundi){
      if(dl.lundi!==dd.lundi)c.defis=dl.lundi>dd.lundi?dl:dd;
      else c.defis={lundi:dl.lundi,p:[0,1,2].map(i=>Math.max(cpNombre(cpListe(dl.p)[i]),cpNombre(cpListe(dd.p)[i]))),
        ok:[0,1,2].map(i=>!!(cpListe(dl.ok)[i]||cpListe(dd.ok)[i])),jours:cpUnion(dl.jours,dd.jours),objJours:cpUnion(dl.objJours,dd.objJours),
        /* Jours de l'exercice du jour et finales deja comptees : sans eux, une synchronisation les oubliait (2026-11-18). */
        jourJours:cpUnion(dl.jourJours,dd.jourJours),fin:cpUnion(dl.fin,dd.fin)};
      /* La liste des defis (la meme des deux cotes, tiree du lundi) : sans elle la fiche ne la montre plus (2026-12-25). */
      if(dl.lundi===dd.lundi&&(Array.isArray(dl.l)||Array.isArray(dd.l)))c.defis.l=Array.isArray(dl.l)?dl.l:dd.l;
    }
    o.bx={f:Object.assign({},cpObjet(xl.f),cpObjet(xd.f)),j:Object.assign({},cpObjet(xl.j),cpObjet(xd.j)),c:c};
  }
  return o;
}
function cpFusion(L,D,B){
  if(!D||typeof D!=="object")return L;
  if(!L||typeof L!=="object")return D;
  const tl=cpObjet(L.t),td=cpObjet(D.t),recent=n=>cpNombre(td[n])>cpNombre(tl[n]);
  const out={v:1,t:{},vv:{}};
  for(const n of cpCles(tl,td))out.t[n]=Math.max(cpNombre(tl[n]),cpNombre(td[n]));
  for(const a of cpCles(L.vv,D.vv))out.vv[a]=Math.max(cpNombre(cpObjet(L.vv)[a]),cpNombre(cpObjet(D.vv)[a]));
  const base=B&&typeof B==="object"&&B.progress?B.progress:null;
  if(L.progress||D.progress)out.progress=cpFusionProg(L.progress,D.progress,base,recent("progress"));
  for(const n of ["prefs","duelNom"]){
    const v=recent(n)?(D[n]!==undefined?D[n]:L[n]):(L[n]!==undefined?L[n]:D[n]);
    if(v!==undefined)out[n]=v;
  }
  if(L.debut||D.debut){
    const R=recent("debut")?D.debut||L.debut:L.debut||D.debut,x=cpObjet(L.debut),y=cpObjet(D.debut);
    out.debut=Object.assign({},R,{f:cpUnion(x.f,y.f).filter(Number.isInteger).sort((p,q)=>p-q)});
  }
  /* Chemin d'apprentissage (apprendre.js, 2026-11-22) : les etapes reussies
     s'additionnent, l'endroit ou l'on est suit l'appareil le plus recent, le
     test de placement le plus recent l'emporte. Les parties perdues contre un
     boss (b) : le plus grand des deux nombres. Une progression ecrite avant
     que le boss n'ouvre la suite (v different de 2) garde ouverts les
     chapitres qui l'etaient (cheminHerite, apprendre.js). */
  if(L.chemin||D.chemin){
    const l=cpObjet(L.chemin),d=cpObjet(D.chemin),R=recent("chemin")?d:l,A=recent("chemin")?l:d,c={};
    for(const id of cpCles(l.c,d.c)){
      const x=cpObjet(cpObjet(R.c)[id]),y=cpObjet(cpObjet(A.c)[id]),src=cpObjet(R.c)[id]?x:y;
      c[id]={e:cpNombre(src.e),x:cpNombre(src.x),f:cpUnion(x.f,y.f).filter(Number.isInteger).sort((p,q)=>p-q)};
      const perdues=Math.max(cpNombre(x.b),cpNombre(y.b));
      if(perdues>0)c[id].b=Math.min(3,Math.floor(perdues));
    }
    const herite=o=>typeof cheminHerite==="function"?cheminHerite(o):[];
    const pl=cpObjet(l.p),pd=cpObjet(d.p),p=cpNombre(pd.t)>cpNombre(pl.t)?d.p:cpNombre(pl.t)>cpNombre(pd.t)?l.p:(R.p||A.p);
    out.chemin={v:2,c:c,o:cpUnion(cpUnion(l.o,d.o),cpUnion(herite(l),herite(d))).filter(x=>typeof x==="string")};
    if(p)out.chemin.p=p;
  }
  for(const n of ["games","friendgames"])if(L[n]||D[n])out[n]=cpUnion(L[n],D[n]).filter(g=>g&&typeof g==="object").sort((x,y)=>cpNombre(y.t)-cpNombre(x.t)).slice(0,30);
  if(L.duels||D.duels)out.duels=cpUnion(D.duels,L.duels).slice(-20);
  return out;
}
/* Meme contenu ? Les dates et les numeros d'envoi ne comptent pas. */
function cpContenu(e){const c=Object.assign({},e);delete c.t;delete c.vv;return cpTexte(c);}

/* ---------- Etat local ---------- */
/* chang64:compte       {pseudo, cle, version, dev, n, sync} : la session vue
                        d'ici (le jeton, lui, est dans un cookie illisible) ;
   chang64:compteMaj    {nom: date} : dernier changement de chaque morceau ;
   chang64:compteBase   {cle, env} : dernier etat partage avec le serveur ;
   chang64:compteEnvois [{n, env}] : envois dont la reponse n'est pas arrivee. */
const CP_STOCK={"chang64:progress":"progress","chang64:prefs":"prefs","chang64:debut":"debut","chang64:chemin":"chemin","chang64:games":"games","chang64:friendgames":"friendgames","chang64:duels":"duels","chang64:duelNom":"duelNom"};
let cp=null,cpMaj={},cpSilence=false,cpEnCours=false,cpEncore=false,cpMinuteur=0,cpEtatSync="",cpDernier={};
function cpLire(k){try{const v=localStorage.getItem(k);return v===null?null:JSON.parse(v);}catch(e){return null;}}
function cpEcrire(k,v){try{if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,JSON.stringify(v));return true;}catch(e){return false;}}
function cpSauver(){cpEcrire("chang64:compte",cp);}
function cpBase(){const b=cpLire("chang64:compteBase");return cp&&b&&b.cle===cp.cle?b.env:null;}
/* Le quota du navigateur peut refuser la base : on s'en passe (la fusion
   prend alors le plus grand au lieu d'additionner). */
function cpBaseEcrire(env){if(cp&&!cpEcrire("chang64:compteBase",{cle:cp.cle,env:env}))cpEcrire("chang64:compteBase",null);}
/* Tout changement d'un morceau suivi est date et declenche un envoi. */
{
  const av=window.storage.set;
  window.storage.set=function(k,v){
    const nom=CP_STOCK[k];
    if(nom&&!cpSilence){
      const s=typeof v==="string"?v:JSON.stringify(v);
      let brut=s;try{brut=cpTexte(JSON.parse(s));}catch(e){}
      if(cpDernier[k]!==undefined&&cpDernier[k]!==brut){cpMaj[nom]=Date.now();cpEcrire("chang64:compteMaj",cpMaj);cpPlanifier(20000);}
      cpDernier[k]=brut;
    }
    return av.apply(this,arguments);
  };
}
function cpStockLire(k){
  let v=null;try{v=localStorage.getItem(k);}catch(e){}
  if(v===null||v===undefined)return undefined;
  if(k==="chang64:duelNom")return v;
  try{return JSON.parse(v);}catch(e){return undefined;}
}
/* L'etat de cet appareil, pret a etre fusionne ou envoye. */
function cpEnveloppe(){
  const b=cpBase(),e={v:1,t:Object.assign({},cpMaj),vv:Object.assign({},b&&b.vv)};
  for(const k in CP_STOCK){
    const v=k==="chang64:progress"?JSON.parse(JSON.stringify(prog)):cpStockLire(k);
    if(v!==undefined&&v!==null)e[CP_STOCK[k]]=v;
  }
  return e;
}
/* Pose une enveloppe sur cet appareil, sans que cela compte pour un
   changement local. */
function cpAppliquer(env){
  cpSilence=true;
  try{
    cpMaj=Object.assign({},cpObjet(env.t));cpEcrire("chang64:compteMaj",cpMaj);
    for(const k in CP_STOCK){
      const nom=CP_STOCK[k],v=env[nom];
      if(v===undefined||v===null)continue;
      if(nom==="progress"){
        const avant=prog.badges?prog.badges.length:0;
        prog=JSON.parse(JSON.stringify(v));
        if(typeof migrerNiveau==="function")prog=migrerNiveau(prog);
        ensureProgFields();
        /* Les badges venus de l'autre appareil sont deja gagnes : le bilan de
           seance ne les compte pas, aucune fenetre ne les annonce. */
        if(typeof bilanS!=="undefined"&&bilanS)bilanS.badges+=Math.max(0,prog.badges.length-avant);
        saveProg();
        /* Un Elo contre l'ordinateur venu de l'autre appareil peut meriter des paliers : ils entrent sans fenetre. */
        try{if(typeof bxAdopterLocal==="function")bxAdopterLocal();}catch(e){}
      }else{
        window.storage.set(k,nom==="duelNom"?String(v):JSON.stringify(v));
        if(nom==="games"&&typeof history!=="undefined"&&Array.isArray(history))history=v;
        /* Le chemin et « Je debute » se relisent tout de suite : l'onglet
           Apprendre et le bouton de l'accueil suivent sans recharger. */
        if(nom==="chemin"&&typeof cheminAdopter==="function")cheminAdopter(v);
        if(nom==="debut"&&typeof debutAdopter==="function")debutAdopter(v);
        if(nom==="friendgames"&&typeof amiHistory!=="undefined"&&Array.isArray(amiHistory))amiHistory=v;
      }
      cpDernier[k]=nom==="duelNom"?String(v):cpTexte(nom==="progress"?prog:v);
    }
  }finally{cpSilence=false;}
  try{if(typeof renderProgress==="function")renderProgress();}catch(e){}
  try{if(typeof objMaj==="function")objMaj(false);}catch(e){}
  try{if(typeof menuResume==="function")menuResume();}catch(e){}
}

/* ---------- Serveur ---------- */
async function cpApi(methode,route,corps,garder){
  try{
    const o={method:methode,credentials:"same-origin",cache:"no-store",headers:{}};
    if(corps!==undefined){o.headers["Content-Type"]="application/json";o.body=JSON.stringify(corps);if(garder&&o.body.length<60000)o.keepalive=true;}
    const r=await fetch("/api/compte/"+route,o);
    let j=null;try{j=await r.json();}catch(e){}
    return {s:r.status,j:j||{}};
  }catch(e){return {s:0,j:{}};}
}
function cpEtat(e){cpEtatSync=e;if(e==="ok"&&cp){cp.sync=Date.now();cpSauver();}cpPoint();if(cpVueOuverte()&&cpEcran==="connecte")cpVue("connecte");}
/* Un envoi dont la reponse s'est perdue a pu arriver quand meme : si l'etat
   du serveur porte son numero, il devient la base. Sans cela, ce qu'il
   contenait serait additionne une seconde fois. */
function cpConfirmer(distant){
  const envois=cpListe(cpLire("chang64:compteEnvois")),vu=cpNombre(cpObjet(distant&&distant.vv)[cp.dev]);
  const arrives=envois.filter(x=>x.n<=vu).sort((x,y)=>y.n-x.n);
  if(arrives.length)cpBaseEcrire(arrives[0].env);
  cpEcrire("chang64:compteEnvois",envois.filter(x=>x.n>vu));
}
/* Synchronise : lit le serveur si demande (tirer), fusionne, envoie. Si un
   autre appareil a ecrit entre-temps (409), on fusionne avec ce qu'il a
   laisse et on recommence. Rend true si tout est a jour. */
async function cpSynchro(o){
  if(!cp)return false;
  if(cpEnCours){cpEncore=true;return false;}
  cpEnCours=true;clearTimeout(cpMinuteur);
  try{
    let distant=null,version=cp.version,lu=false;
    if((o&&o.tirer)||!Number.isInteger(version)){
      const r=await cpApi("GET","synchro");
      if(r.s===401){cpSessionPerdue();return false;}
      if(r.s!==200){cpEtat("hors-ligne");return false;}
      distant=r.j.donnees;version=r.j.version;lu=true;
      cpPseudoRecu(r.j.pseudo);
    }
    for(let essai=0;essai<4;essai++){
      const local=cpEnveloppe();
      let fusion=local;
      if(distant){
        cpConfirmer(distant);
        fusion=cpFusion(local,distant,cpBase());
        if(cpContenu(fusion)!==cpContenu(local))cpAppliquer(fusion);
        if(cpContenu(fusion)===cpContenu(distant)){cp.version=version;cpBaseEcrire(distant);cpEcrire("chang64:compteEnvois",null);cpEtat("ok");return true;}
      }else if(!lu){
        const b=cpBase();
        if(b&&cpContenu(b)===cpContenu(local)){cpEtat("ok");return true;}
      }
      cp.n=(cp.n||0)+1;cpSauver();
      fusion.vv=Object.assign({},fusion.vv);fusion.vv[cp.dev]=cp.n;
      const envois=cpListe(cpLire("chang64:compteEnvois")).slice(-1);envois.push({n:cp.n,env:fusion});
      if(!cpEcrire("chang64:compteEnvois",envois))cpEcrire("chang64:compteEnvois",null);
      const r=await cpApi("PUT","synchro",{version:version,donnees:fusion},o&&o.garder);
      if(r.s===200){cp.version=r.j.version;cpBaseEcrire(fusion);cpEcrire("chang64:compteEnvois",null);cpEtat("ok");return true;}
      if(r.s===409){distant=r.j.donnees;version=r.j.version;lu=true;continue;}
      if(r.s===401){cpSessionPerdue();return false;}
      /* Trop gros : on allege (parties les plus anciennes) et on reessaie
         au prochain changement. */
      if(r.s===413){cpAlleger();}
      cpEtat("hors-ligne");return false;
    }
    cpEtat("hors-ligne");return false;
  }finally{
    cpEnCours=false;
    if(cpEncore){cpEncore=false;cpPlanifier(5000);}
  }
}
/* Le serveur donne le pseudo a chaque lecture : s'il a change sur un autre
   appareil, celui-ci le reprend, avec sa cle (le sel du code en depend). */
function cpPseudoRecu(pseudo){
  if(!cp||typeof pseudo!=="string"||pseudo===cp.pseudo)return;
  const v=pseudoValider(pseudo);if(!v.ok)return;
  const b=cpLire("chang64:compteBase");
  if(b&&b.cle===cp.cle){b.cle=v.cle;cpEcrire("chang64:compteBase",b);}
  cp.pseudo=v.pseudo;cp.cle=v.cle;cpSauver();cpPoint();
}
function cpAlleger(){
  cpSilence=true;
  try{for(const k of ["chang64:games","chang64:friendgames"]){const l=cpStockLire(k);if(Array.isArray(l)&&l.length>5)window.storage.set(k,JSON.stringify(l.slice(0,Math.floor(l.length/2))));}}
  finally{cpSilence=false;}
}
function cpPlanifier(ms){
  if(!cp||cpEtatSync==="session")return;
  clearTimeout(cpMinuteur);
  cpMinuteur=setTimeout(()=>{cpSynchro();},ms);
}
/* La session a expire ou a ete fermee ailleurs (changement de code) : la
   progression reste sur l'appareil, on propose de se reconnecter. */
/* cpVue est dans le lot « compte » : la vue de Mon compte peut etre ouverte
   sur « Chargement… » avant son arrivee. */
function cpSessionPerdue(){cpEtatSync="session";cpPoint();if(cpVueOuverte()&&typeof cpVue==="function")cpVue("connecte");}
/* Remplace l'etat du serveur par celui de cet appareil, sans fusion : apres
   "Recommencer la progression", sinon l'ancienne reviendrait. */
async function cpEcraser(){
  if(!cp)return;
  const r=await cpApi("GET","synchro");
  if(r.s!==200)return;
  cpMaj.progress=Date.now();cpEcrire("chang64:compteMaj",cpMaj);
  prog.raz=Date.now();cpSilence=true;try{saveProg();}finally{cpSilence=false;}
  const env=cpEnveloppe();
  env.vv=Object.assign({},cpObjet(r.j.donnees&&r.j.donnees.vv));
  const w=await cpApi("PUT","synchro",{version:r.j.version,donnees:env});
  if(w.s===200){cp.version=w.j.version;cpBaseEcrire(env);cpEcrire("chang64:compteEnvois",null);cpEtat("ok");}
}
/* Ouvre la session locale apres une creation ou une connexion reussie. */
function cpOuvrir(pseudo,version){
  const v=pseudoValider(pseudo),ancien=cpLire("chang64:compte");
  cp={pseudo:pseudo,cle:v.ok?v.cle:pseudo.toLowerCase(),version:version,dev:(ancien&&ancien.dev)||Math.random().toString(36).slice(2,8),n:(ancien&&ancien.n)||0,sync:0};
  cpEtatSync="";cpSauver();cpPoint();cpRedessiner();
  /* Badges deja merites sur ce compte : apres la premiere synchronisation (badges_membres.js). */
  if(typeof bxmRattraper==="function")setTimeout(bxmRattraper,2500);
}
/* Ferme la session locale. effacer : retire aussi la progression de cet
   appareil (appareil partage). */
function cpFermer(effacer){
  cp=null;clearTimeout(cpMinuteur);cpEtatSync="";
  cpEcrire("chang64:compte",null);cpEcrire("chang64:compteEnvois",null);
  if(effacer){
    cpEcrire("chang64:compteBase",null);cpEcrire("chang64:compteMaj",null);
    cpSilence=true;
    for(const k in CP_STOCK)try{window.storage.delete(k);}catch(e){}
    try{window.storage.delete("chang64:play");window.storage.delete("chang64:friend");}catch(e){}
    location.reload();
  }
  cpPoint();cpRedessiner();
}

/* ---------- Ecrans ---------- */
let cpEcran="",cpBrouillon={},cpPseudoMinuteur=0,cpLienMinuteur=0;
function cpVueOuverte(){const v=$("menuCompteVue"),r=$("menuTiroir");return !!(v&&r&&!r.hidden&&!v.hidden);}
/* Le point du bouton de menu signale aussi une session a rouvrir. */
/* Redessine ce qui change selon qu'on est connecte ou non (historique,
   graphes, collection de badges, themes) : sans cela une connexion ou une
   deconnexion laissait l'ecran dans l'etat d'avant (2026-11-19). */
function cpRedessiner(){
  [typeof renderHistory==="function"&&renderHistory,typeof renderBadges==="function"&&renderBadges,
   typeof drawRatingGraph==="function"&&drawRatingGraph,typeof rendreThemes==="function"&&rendreThemes]
    .forEach(f=>{if(f)try{f();}catch(e){}});
  /* Les copies du menu, meme ferme : sinon une invitation d'avant y restait. */
  try{const g=$("menuBadgeGrid");if(g&&g.firstChild)renderBadges(g);}catch(e){}
  try{const g=$("menuRatingGraph");if(g&&g.firstChild)drawRatingGraph(g);}catch(e){}
}
function cpPoint(){
  const d=$("menuCompteDetail");
  if(d)d.textContent=cp?cp.pseudo:"";
  const p=$("menuComptePoint");if(p)p.hidden=cpEtatSync!=="session";
}
const cpE=s=>echapper(t(s));
/* Adresse de la page qui explique le compte, dans la langue en cours. */
const CP_PAGES=__COMPTE_PAGES__;
function cpPage(){return CP_PAGES[typeof LANG==="string"?LANG:"en"]||CP_PAGES.en||"/";}

/* ---------- Les ecrans du compte, charges a la demande ----------
   (2026-11-29, etape 1C du plan « capacite a grandir », deuxieme lot)
   Ce fichier ne garde que le « socle du compte » : la session, la
   synchronisation, le suivi des ecritures (window.storage.set), cp, et ce
   que d'autres fichiers lisent (cppLire, cpaCharger, cpQr...). Les ecrans
   (Mon compte, Meilleurs joueurs, Mes amis, fiche d'un membre, duels entre
   membres, presentation du compte, enquete) sont dans compte_ecrans.js, le
   lot « compte » (lots_build.js), que la page ne fait venir qu'au besoin :
   - a l'ouverture du menu (en fond : le lot est en general la avant le
     premier appui sur une de ses lignes) ;
   - a l'ouverture d'une de ses vues du menu, si le lot n'est pas encore la :
     la vue s'ouvre sur « Chargement… », puis se dessine ; sans reseau, elle
     dit « Pas de connexion » (abonne « compte_lot » de menu:vue, ci-dessous) ;
   - pour un membre connecte, quatre secondes apres le demarrage, avec les
     duels entre membres (plus bas) : la fin d'un duel, le bilan et le menu le
     trouvent deja la ;
   - quand la presentation du compte est due (cpiProposer, plus bas) ;
   - quand le bilan doit poser l'enquete a un membre (plus bas).
   Le lot ne remplace aucune fonction : il s'abonne a l'aiguillage. */
function cpLot(){return typeof lotCharger==="function"?lotCharger("compte"):Promise.resolve(false);}
function cpLotPret(){return typeof lotPret==="function"&&lotPret("compte");}
/* L'onglet du tableau des joueurs (« Mes amis » l'ouvre sur les amis). */
let cpjPar="semaine";
/* Vues du menu tenues par le lot : [bloc, titre]. Mon compte garde le titre
   « Menu », comme le dessine l'abonne « compte » du lot. */
const CP_LOT_VUES={compte:["menuCompteVue",""],joueurs:["menuJoueursVue","Top players"],defisMembres:["menuDefisMembresVue","Member duels"]};
/* Point « menu:vue » : tant que le lot n'est pas la, ses trois vues
   s'ouvrent ici, de la meme facon que ses abonnes les ouvrent (les autres
   abonnes et le coeur voient « accueil »), sur « Chargement… ». Le lot venu,
   la vue est redemandee et le lot la dessine (le titre affiche reste : « Mes
   amis » le change apres coup). Une fois le lot la, cet abonne ne fait plus rien. */
if(typeof abonner==="function")abonner("menu:vue","compte_lot",{
  avant(ev){
    if(cpLotPret())return;
    const f=CP_LOT_VUES[ev.args[0]];
    if(!f){for(const k in CP_LOT_VUES){const v=$(CP_LOT_VUES[k][0]);if(v)v.hidden=true;}return;}
    const nom=ev.args[0];
    ev.args=["accueil"];
    return {nom:nom,v:$(f[0]),titre:f[1]};
  },
  apres(ev,g){
    if(!g)return;
    const v=g.v,tiroir=$("menuTiroir");
    for(const e of document.querySelectorAll("#menuTiroir .tiroir-vue"))e.hidden=e!==v;
    $("menuRetour").hidden=false;
    if(g.titre)$("menuTitre").textContent=t(g.titre);
    if(v){poserHtml(v,'<p class="cp-note cp-centre">'+cpE("Loading…")+"</p>");v.scrollTop=0;}
    ev.resultat=undefined;
    cpLot().then(ok=>{
      if(!v||v.hidden||!tiroir||tiroir.hidden)return;
      if(!ok){poserHtml(v,'<p class="cp-msg">'+cpE("No connection. Check your network and try again.")+"</p>");return;}
      const ti=$("menuTitre"),titre=ti.textContent;
      menuVue(g.nom);
      ti.textContent=titre;
    });
  }
});
/* Point « menu:ouvrir » : le menu ouvert, le lot vient en fond. */
if(typeof abonner==="function")abonner("menu:ouvrir","compte_lot",()=>{cpLot();});
/* Les lignes du menu (et les boutons « Creer un compte » des autres
   ecrans) : ici et non dans le lot, pour qu'un appui avant son arrivee
   ouvre la vue qui l'attend. */
document.addEventListener("click",e=>{
  if(e.target.closest("[data-vue-compte]")){menuVue("compte");return;}
  if(e.target.closest("[data-vue-joueurs]")){menuVue("joueurs");return;}
  /* « Mes amis » du menu (2026-11-19) : la meme vue, ouverte sur la liste d'amis. */
  if(e.target.closest("[data-vue-amis]")){cpjPar=cp?"amis":"semaine";menuVue("joueurs");if(cp)$("menuTitre").textContent=t("My friends");return;}
  if(e.target.closest("[data-vue-defis-membres]")){menuVue("defisMembres");return;}
});
/* "Recommencer la progression" efface aussi celle du compte. */
{const b=$("btnReset");if(b){const av=b.onclick;b.onclick=function(){const r=av&&av.apply(this,arguments);if(cp)setTimeout(cpEcraser,300);return r;};}}
/* Invitation discrete dans le bilan de seance, au plus une fois tous les
   14 jours, jamais en meme temps que celle de l'app. */
const CP_SUGG_CLE="chang64:suggestionCompte";
/* Point « bilan:ouvrir » (aiguillage.js, 2026-11-29) : apres le coeur et
   apres la suggestion de l'app, comme l'ancienne enveloppe. */
if(typeof abonner==="function")abonner("bilan:ouvrir","compte",()=>{
  const z=$("bilanCompte"),autre=$("bilanApp");if(!z)return;
  let dernier=0;try{dernier=+(localStorage.getItem(CP_SUGG_CLE)||0);}catch(e){}
  const montrer=!cp&&!(autre&&!autre.hidden)&&(prog.solved||0)>=20&&Date.now()-dernier>14*864e5;
  z.hidden=!montrer;
  if(montrer){
    try{localStorage.setItem(CP_SUGG_CLE,String(Date.now()));}catch(e){}
    $("bilanCompteTexte").textContent=t("Keep your progress on all your devices: create a free account.");
    const b=$("bilanCompteBouton");b.textContent=t("Create an account");
    b.onclick=()=>{bilanFermer();menuOuvrir();menuVue("compte");};
  }
});
/* Demarrage : session locale, premiere synchronisation, lien d'appareil
   recu par QR (#lier=pseudo~code), retour apres rechargement. */
function cpDemarrer(){
  cpMaj=cpObjet(cpLire("chang64:compteMaj"));
  for(const k in CP_STOCK){const v=cpStockLire(k);cpDernier[k]=v===undefined?"null":k==="chang64:duelNom"?v:cpTexte(k==="chang64:progress"?prog:v);}
  const c=cpLire("chang64:compte");
  if(c&&typeof c.pseudo==="string"&&typeof c.cle==="string"){cp=c;cpPoint();cpSynchro({tirer:true});}
  const m=/^#lier=(.+)~([A-Za-z0-9]{6})$/.exec(location.hash||"");
  if(m){
    let pseudo=m[1];try{pseudo=decodeURIComponent(m[1]);}catch(e){}
    try{window.history.replaceState(null,"",location.pathname+location.search);}catch(e){}
    if(!cp&&pseudoValider(pseudo).ok){cpBrouillon.lien={pseudo:pseudo,code:m[2].toUpperCase()};menuOuvrir();menuVue("compte");}
  }
  let retour=false;try{retour=sessionStorage.getItem("chang64:compteRetour")==="1";sessionStorage.removeItem("chang64:compteRetour");}catch(e){}
  if(retour&&cp){menuOuvrir();menuVue("compte");}
  /* Retour sur l'onglet apres une absence : on relit le compte. En le
     quittant : on envoie ce qui attend. */
  let cache=0;
  document.addEventListener("visibilitychange",()=>{
    if(!cp)return;
    if(document.hidden){cache=Date.now();cpSynchro({garder:true});}
    else if(Date.now()-cache>5*60e3||cpEtatSync==="hors-ligne")cpSynchro({tirer:true});
  });
  window.addEventListener("online",()=>{if(cp)cpSynchro({tirer:true});});
}
{const l=$("menuCompteTexte");if(l)l.textContent=t("My account");}
setTimeout(cpDemarrer,1200);

/* Le serveur ne compte que les 1 000 joueurs devant (2026-11-28, lot A de
   la base) : au-dela, il rend 1001 et la page ecrit « 1000+ ». */
const CPP_RANG_MAX=1000;
function cppRang(r){r=cpNombre(r);return r>CPP_RANG_MAX?CPP_RANG_MAX+"+":String(r);}
/* Le texte et la fenetre sont dans le lot « compte » ; ici, quand elle est
   due et quand se montrer. */
const CPI_FOIS=2,CPI_ECART=14*864e5,CPI_EXERCICES=5;
let cpiAttente=false;
function cpiEtat(){const e=cpLire("chang64:compteInvite");return e&&typeof e==="object"&&!Array.isArray(e)?e:{n:0,t:0};}
function cpiDue(){
  if(cp)return false;
  const e=cpiEtat();
  return cpNombre(e.n)<CPI_FOIS&&!(cpNombre(e.t)&&Date.now()-cpNombre(e.t)<CPI_ECART);
}
/* Apres la fin d'un exercice ou d'une partie : on laisse d'abord passer les
   felicitations, le bilan et les defis, puis on se montre si rien n'occupe l'ecran.
   La fenetre vit dans le lot « compte », demande des que l'invitation est
   due : tant qu'il n'est pas la, on attend comme pour un ecran occupe ; s'il
   ne vient pas, l'invitation ne se montre pas cette fois (elle n'est pas
   comptee). */
function cpiTenter(essais){
  if(!cpiAttente)return;
  if(!cpiDue()){cpiAttente=false;return;}
  const br=$("bravo"),an=document.getElementById("objAnnonce"),bi=$("bilan"),ti=$("menuTiroir");
  const occupe=(typeof bravoOccupe==="function"&&bravoOccupe())||(br&&!br.hidden)||(typeof bravoFile!=="undefined"&&bravoFile&&bravoFile.length)||(an&&an.classList.contains("visible"))||
    (typeof objFile!=="undefined"&&objFile.length)||(bi&&!bi.hidden)||(typeof duelOuvert==="function"&&duelOuvert())||(typeof duel!=="undefined"&&duel)||(typeof rush!=="undefined"&&rush)||(ti&&!ti.hidden)||
    !cpLotPret();
  if(occupe){if((essais||0)<40)setTimeout(()=>cpiTenter((essais||0)+1),1500);else cpiAttente=false;return;}
  cpiAttente=false;cpiOuvrir();
}
function cpiProposer(){
  if(cpiAttente||!cpiDue())return;
  cpiAttente=true;cpLot();setTimeout(()=>cpiTenter(0),2500);
}
/* compte.js est aussi lu hors de la page par des tests : pas d'aiguillage la-bas. */
if(typeof abonner==="function")abonner("exercice:fini","compte",e=>{if(e.args[0]&&typeof prog!=="undefined"&&cpNombre(prog.solved)>=CPI_EXERCICES)cpiProposer();});
if(typeof saveFinishedGame==="function"&&typeof abonner==="function")abonner("partie:enregistree","compte",{
  avant(){return typeof gameSaved!=="undefined"&&gameSaved;},
  apres(e,avant){if(!avant&&typeof gameSaved!=="undefined"&&gameSaved)cpiProposer();}
});
/* ---------- Badges de membre ---------- */
/* Cinq badges lies au compte (2026-11-18) : avoir un compte, envoyer un defi
   a un membre, ajouter un ami, entrer dans les 10 premiers d'un tableau,
   repondre a une question. Ici on ne fait que les noter : l'annonce attend la
   fin du prochain exercice ou de la prochaine partie, comme toute recompense
   (checkBadges y est appele), jamais au milieu d'un menu. */
function cpBadge(id){
  if(typeof bxEtat!=="function")return;
  const f=bxEtat().f;
  if(!f[id]){f[id]=1;saveProg();}
}
/* Point « badges:verifier » (aiguillage.js) : avant la detection. */
if(typeof abonner==="function")abonner("badges:verifier","compte",{avant(){if(cp)bxEtat().f.mb_compte=1;}});

/* ---------- Recherche de membres ---------- */
/* Les premieres lettres suffisent (2026-11-18, demande d'Alexandre : il
   fallait saisir le pseudo en entier). Reservee aux joueurs connectes ; le
   serveur rend huit pseudos au plus. Sert au champ "Chercher un membre" de
   Meilleurs joueurs et aux suggestions du champ d'envoi d'un defi. */
let cpmMinuteur=0,cpmDernier="";
async function cpmChercher(q){
  q=String(q||"").trim();
  if(!cp||Array.from(q).length<2)return [];
  const r=await cpApi("GET","membres?q="+encodeURIComponent(q));
  return r.s===200?cpListe(r.j.membres).filter(p=>typeof p==="string"):[];
}
document.addEventListener("input",e=>{
  const c=e.target;
  if(!c||(c.id!=="cpjCherche"&&c.id!=="duelMembre"&&c.id!=="directPseudo"))return;
  clearTimeout(cpmMinuteur);
  const q=c.value;
  cpmMinuteur=setTimeout(async()=>{
    cpmDernier=q;
    const l=await cpmChercher(q);
    if(cpmDernier!==q)return;
    /* 2026-11-22 (demande d'Alexandre) : les membres trouves s'affichent en
       pastilles sous le champ, pour inviter a une partie comme pour envoyer
       un duel. La liste native (datalist) ne se voyait pas sur tous les
       navigateurs. Un appui sur une pastille remplit le champ (plus bas). */
    if(c.id==="duelMembre"||c.id==="directPseudo"){
      const z=$(c.id==="duelMembre"?"duelTrouves":"directTrouves");
      if(!z)return;
      const saisi=q.trim().toLowerCase();
      poserHtml(z,Array.from(q.trim()).length<2?"":l.length?l.filter(p=>!(l.length===1&&p.toLowerCase()===saisi)).map(p=>'<button type="button" class="chip" data-p="'+echapper(p)+'">'+echapper(p)+"</button>").join(""):
        '<p class="note">'+cpE("No member found.")+"</p>");
      return;
    }
    const z=$("cpjTrouves");if(!z)return;
    poserHtml(z,Array.from(q.trim()).length<2?"":l.length?l.map(p=>'<li><span class="cpj-nom"><button type="button" class="cpj-joueur" data-cpp="'+echapper(p)+'">'+echapper(p)+"</button></span></li>").join(""):
      '<li><span class="cpj-nom">'+cpE("No member found.")+"</span></li>");
  },250);
});

/* Un membre trouve par la recherche : un appui remplit le champ voisin. */
document.addEventListener("click",e=>{
  const b=e.target&&e.target.closest?e.target.closest(".membres-trouves button[data-p]"):null;
  if(!b)return;
  const z=b.closest(".membres-trouves"),champ=$(z.dataset.pour);
  if(!champ)return;
  champ.value=b.dataset.p;poserHtml(z,"");cpmDernier=b.dataset.p;
  if(typeof champ.oninput==="function")champ.oninput();
  try{champ.focus();}catch(x){}
});

/* ---------- Fiche d'un membre ---------- */
/* Toucher un pseudo dans les tableaux ouvre sa fiche (2026-11-18) : le mois
   de creation du compte, les six chiffres des tableaux et le rang dans
   chacun, lus dans /api/compte/profil. Rien de plus que ce que les tableaux
   montrent deja, mais pour n'importe quel membre et pas seulement les 50
   premiers ; c'est aussi la qu'un joueur trouve son rang au-dela du 50e.
   Un joueur connecte peut defier le membre depuis sa fiche. */
let cppCache={};
async function cppLire(pseudo){
  const k=String(pseudo).toLowerCase(),c=cppCache[k];
  if(c&&Date.now()-c.t<60000)return c.j;
  const r=await fetch("/api/compte/profil?p="+encodeURIComponent(pseudo));
  if(r.status!==200){
    /* Fiche privee (2026-11-24) : le serveur le dit, la fiche l'affiche. */
    let e=null;try{e=await r.json();}catch(x){}
    const err=new Error("statut");if(r.status===403&&e&&e.erreur==="prive")err.prive=true;
    throw err;
  }
  const j=await r.json();
  cppCache[k]={t:Date.now(),j:j};
  if(cp&&j&&j.p===cp.pseudo&&Object.values(cpObjet(j.rangs)).some(r=>cpNombre(r)>=1&&cpNombre(r)<=10))cpBadge("mb_top10");
  return j;
}
/* ---------- Amis ---------- */
/* Une liste privee de joueurs (2026-11-18), tenue par le serveur (routes amis,
   ami-ajouter, ami-retirer). On ajoute un joueur depuis sa fiche, sans
   demande : il n'est pas prevenu et personne d'autre ne voit la liste. Elle
   donne le tableau "Mes amis" de Meilleurs joueurs. Gardee une minute ici. */
let cpaListe=null,cpaT=0,cpaPour="",cpaEnCours=null,cpaEnCoursPour="";
/* Une seule requete a la fois (2026-12-01) : le minuteur de 6 s, le menu et
   le panneau des parties en direct demandaient la liste ensemble, avant que
   la premiere reponse soit gardee, et /api/compte/amis partait 2 ou 3 fois
   a quelques millisecondes d'ecart. Un appel ordinaire reprend la requete
   en cours ; force (apres un ajout ou un retrait) en lance une neuve, que les
   suivants reprennent. */
function cpaCharger(force){
  if(!cp)return Promise.resolve(null);
  /* La requete en cours d'abord : apres un ajout (force), elle est plus fraiche que la liste gardee. */
  if(!force&&cpaEnCours&&cpaEnCoursPour===cp.pseudo)return cpaEnCours;
  if(!force&&cpaListe&&cpaPour===cp.pseudo&&Date.now()-cpaT<60000)return Promise.resolve(cpaListe);
  const p=cpaDemander();
  cpaEnCours=p;cpaEnCoursPour=cp.pseudo;
  const fini=()=>{if(cpaEnCours===p)cpaEnCours=null;};
  p.then(fini,fini);
  return p;
}
async function cpaDemander(){
  const r=await cpApi("GET","amis");
  if(r.s!==200||!cp)return null;
  cpaListe=r.j;cpaT=Date.now();cpaPour=cp.pseudo;
  /* Cinq amis : le badge est note ici (badges_membres.js). */
  if(typeof bxmAmis==="function")bxmAmis(cpaListe);
  cpaPoint();
  return cpaListe;
}
/* Ami reciproque : l'autre joueur m'a ajoute lui aussi (m rendu par le serveur). */
function cpaReciproque(pseudo){return !!(cp&&cpaListe&&cpaPour===cp.pseudo&&cpListe(cpaListe.amis).some(x=>x.p===pseudo&&x.m));}
function cpaEst(pseudo){return !!(cp&&cpaListe&&cpaPour===cp.pseudo&&cpListe(cpaListe.amis).some(x=>x.p===pseudo));}
/* Demandes d'amis (2026-11-19) : celles que j'ai envoyees, celles que j'ai recues. */
function cpaEnvoyee(pseudo){return !!(cp&&cpaListe&&cpaPour===cp.pseudo&&cpListe(cpaListe.envoyees).includes(pseudo));}
function cpaRecue(pseudo){return !!(cp&&cpaListe&&cpaPour===cp.pseudo&&cpListe(cpaListe.demandes).includes(pseudo));}
function cpaDemandes(){return cp&&cpaListe&&cpaPour===cp.pseudo?cpListe(cpaListe.demandes).filter(x=>typeof x==="string"):[];}
/* Le nombre de demandes recues, a droite de « Mes amis », et le point du menu. */
function cpaPoint(){
  const n=cpaDemandes().length,d=$("menuAmisDetail"),p=$("btnMenuPoint");
  if(d)d.textContent=n?String(n):"";
  if(p&&n)p.hidden=false;
  if(typeof corrCarre==="function")corrCarre();
}
setTimeout(()=>{if(cp)cpaCharger();},6000);
/* ---------- Defis entre membres ---------- */
/* Le defi par lien (duel.js) sans le lien (2026-11-17) : apres ses cinq
   exercices, un joueur connecte peut envoyer le defi a un membre, par son
   pseudo. Le destinataire le trouve dans "Defis entre membres" du menu, le
   releve (memes exercices, score a battre), et les deux voient le resultat.
   Serveur : routes defis / defi-envoyer / defi-repondre / defi-supprimer de
   functions/api/compte/[[route]].js. Aucun texte libre ne circule.
   Le point du menu signale un defi a relever ou une reponse pas encore vue
   (chang64:defisVus garde les reponses deja vues sur cet appareil). */
let cpdListe=null,cpdT=0,cpdEnvoi=null,cpdRevanche="";
function cpdVus(){const v=cpLire("chang64:defisVus");return Array.isArray(v)?v:[];}
function cpdNouveaux(){
  if(!cp||!cpdListe)return 0;
  const vus=cpdVus();
  return cpListe(cpdListe.recus).filter(x=>x.r2===null).length+cpListe(cpdListe.envoyes).filter(x=>x.r2!==null&&!vus.includes(x.id)).length;
}
function cpdPoint(){
  const n=cpdNouveaux(),d=$("menuDefisMembresDetail"),p=$("btnMenuPoint");
  if(d)d.textContent=n?String(n):"";
  if(p&&n)p.hidden=false;
}
async function cpdCharger(force){
  if(!cp||cpEtatSync==="session")return cpdListe;
  if(!force&&cpdListe&&Date.now()-cpdT<60000)return cpdListe;
  const r=await cpApi("GET","defis");
  if(r.s===200&&r.j&&Array.isArray(r.j.recus)){cpdListe=r.j;cpdT=Date.now();cpdPoint();}
  return cpdListe;
}
/* Le point du bouton de menu : une nouveaute OU un defi qui attend. */
/* Point « menu:point » (aiguillage.js) : apres le coeur. */
if(typeof abonner==="function")abonner("menu:point","compte_duels",()=>{cpdPoint();});
/* Point « menu:ouvrir » (aiguillage.js) : apres le coeur. */
if(typeof abonner==="function")abonner("menu:ouvrir","compte_duels",()=>{cpdCharger().then(()=>{if(typeof menuPoint==="function")menuPoint();});});
/* Au demarrage, une fois la session lue : y a-t-il un defi a relever ? Pour
   un membre connecte, les ecrans du compte viennent au meme moment (lot
   « compte », voir plus haut). */
setTimeout(()=>{if(cp)cpLot();cpdCharger().then(()=>{if(typeof menuPoint==="function")menuPoint();});},4000);

/* Point « bilan:ouvrir » : apres le coeur, la suggestion de l'app et celle
   du compte. L'enquete (cpeProposer) est dans le lot « compte », deja venu
   pour un membre connecte ; sinon on le fait venir. Elle commence par se
   cacher : on le fait ici, pour tous. */
if(typeof abonner==="function")abonner("bilan:ouvrir","compte_enquete",()=>{
  const z=$("bilanEnquete");if(!z)return;
  z.hidden=true;
  if(!cp)return;
  if(cpLotPret())cpeProposer();else cpLot().then(ok=>{if(ok)cpeProposer();});
});
/* ---------- QR code ---------- */
/* Encodeur minimal : mode octets, correction L, versions 1 a 6 (134 octets),
   de quoi porter l'adresse d'ajout d'appareil. Rend un SVG. Verifie par
   tests/check_compte_qr.js. */
function cpQrMatrice(texte){
  const octets=Array.from(new TextEncoder().encode(texte));
  /* [octets de donnees par bloc, octets de correction par bloc, blocs] */
  const V=[null,[19,7,1],[34,10,1],[55,15,1],[80,20,1],[108,26,1],[68,18,2]];
  let ver=0;
  for(let v=1;v<=6;v++)if(octets.length+2<=V[v][0]*V[v][2]){ver=v;break;}
  if(!ver)throw new Error("trop long");
  const [nd,ne,nb]=V[ver],total=nd*nb,bits=[];
  const pousser=(val,n)=>{for(let i=n-1;i>=0;i--)bits.push(val>>i&1);};
  pousser(4,4);pousser(octets.length,8);octets.forEach(o=>pousser(o,8));
  pousser(0,Math.min(4,total*8-bits.length));
  while(bits.length%8)bits.push(0);
  const data=[];for(let i=0;i<bits.length;i+=8)data.push(parseInt(bits.slice(i,i+8).join(""),2));
  for(let i=0;data.length<total;i++)data.push(i%2?17:236);
  /* Reed-Solomon sur GF(256), polynome 0x11d. */
  const EXP=[],LOG=[];for(let i=0,x=1;i<255;i++){EXP[i]=x;LOG[x]=i;x<<=1;if(x&256)x^=0x11d;}
  const mul=(a,b)=>a&&b?EXP[(LOG[a]+LOG[b])%255]:0;
  let gen=[1];for(let i=0;i<ne;i++){const g=new Array(gen.length+1).fill(0);gen.forEach((c,j)=>{g[j]^=c;g[j+1]^=mul(c,EXP[i]);});gen=g;}
  const blocs=[],corr=[];
  for(let b=0;b<nb;b++){
    const d=data.slice(b*nd,(b+1)*nd),r=d.concat(new Array(ne).fill(0));
    for(let i=0;i<d.length;i++){const f=r[i];if(f)for(let j=1;j<gen.length;j++)r[i+j]^=mul(gen[j],f);}
    blocs.push(d);corr.push(r.slice(d.length));
  }
  const flux=[];
  for(let i=0;i<nd;i++)blocs.forEach(b=>flux.push(b[i]));
  for(let i=0;i<ne;i++)corr.forEach(c=>flux.push(c[i]));
  const n=17+4*ver,m=[],fixe=[];
  for(let i=0;i<n;i++){m.push(new Array(n).fill(0));fixe.push(new Array(n).fill(false));}
  const poser=(r,c,v)=>{if(r>=0&&r<n&&c>=0&&c<n){m[r][c]=v?1:0;fixe[r][c]=true;}};
  const repere=(r0,c0)=>{for(let r=-1;r<=7;r++)for(let c=-1;c<=7;c++){const dans=r>=0&&r<=6&&c>=0&&c<=6;poser(r0+r,c0+c,dans&&(r===0||r===6||c===0||c===6||(r>=2&&r<=4&&c>=2&&c<=4)));}};
  repere(0,0);repere(0,n-7);repere(n-7,0);
  if(ver>1){const p=n-7;for(let r=-2;r<=2;r++)for(let c=-2;c<=2;c++)poser(p+r,p+c,Math.max(Math.abs(r),Math.abs(c))!==1);}
  for(let i=8;i<n-8;i++){poser(6,i,i%2===0);poser(i,6,i%2===0);}
  poser(n-8,8,1);
  /* Zones du format, reservees avant de placer les donnees. */
  for(let i=0;i<9;i++){if(!fixe[8][i])poser(8,i,0);if(!fixe[i][8])poser(i,8,0);}
  for(let i=0;i<8;i++){poser(8,n-1-i,0);if(!fixe[n-1-i][8])poser(n-1-i,8,0);}
  /* Placement en zigzag, de bas en haut, colonne 6 sautee. */
  const fb=[];flux.forEach(o=>{for(let i=7;i>=0;i--)fb.push(o>>i&1);});
  let k=0,haut=true;
  for(let c=n-1;c>0;c-=2){
    if(c===6)c--;
    for(let i=0;i<n;i++){
      const r=haut?n-1-i:i;
      for(const cc of [c,c-1])if(!fixe[r][cc]){m[r][cc]=k<fb.length?fb[k]:0;k++;}
    }
    haut=!haut;
  }
  const MASQUES=[(r,c)=>(r+c)%2===0,(r,c)=>r%2===0,(r,c)=>c%3===0,(r,c)=>(r+c)%3===0,(r,c)=>(Math.floor(r/2)+Math.floor(c/3))%2===0,(r,c)=>r*c%2+r*c%3===0,(r,c)=>(r*c%2+r*c%3)%2===0,(r,c)=>((r+c)%2+r*c%3)%2===0];
  const format=masque=>{
    const d=(1<<3)|masque;let x=d<<10;   /* niveau L = 01 */
    for(let i=14;i>=10;i--)if(x>>i&1)x^=0x537<<(i-10);
    return ((d<<10)|x)^0x5412;
  };
  const fabriquer=masque=>{
    const g=m.map(l=>l.slice());
    for(let r=0;r<n;r++)for(let c=0;c<n;c++)if(!fixe[r][c]&&MASQUES[masque](r,c))g[r][c]^=1;
    const f=format(masque),bit=i=>f>>i&1;
    for(let i=0;i<=5;i++)g[8][i]=bit(14-i);
    g[8][7]=bit(8);g[8][8]=bit(7);g[7][8]=bit(6);
    for(let i=0;i<=5;i++)g[5-i][8]=bit(9+i);
    for(let i=0;i<=6;i++)g[n-1-i][8]=bit(14-i);
    for(let i=0;i<=7;i++)g[8][n-8+i]=bit(7-i);
    return g;
  };
  /* Penalites de la norme : suites, carres, faux reperes, equilibre. */
  const penalite=g=>{
    let p=0,noirs=0;
    const ligne=l=>{let s=0,run=1;for(let i=1;i<=l.length;i++){if(i<l.length&&l[i]===l[i-1])run++;else{if(run>=5)s+=run-2;run=1;}}
      const t2=l.join("");for(const motif of ["10111010000","00001011101"]){let i=-1;while((i=t2.indexOf(motif,i+1))>=0)s+=40;}return s;};
    for(let r=0;r<n;r++){p+=ligne(g[r]);p+=ligne(g.map(l=>l[r]));for(let c=0;c<n;c++)noirs+=g[r][c];}
    for(let r=0;r<n-1;r++)for(let c=0;c<n-1;c++)if(g[r][c]===g[r][c+1]&&g[r][c]===g[r+1][c]&&g[r][c]===g[r+1][c+1])p+=3;
    return p+Math.floor(Math.abs(noirs*100/(n*n)-50)/5)*10;
  };
  let mieux=null,score=Infinity;
  for(let i=0;i<8;i++){const g=fabriquer(i),s=penalite(g);if(s<score){score=s;mieux=g;}}
  return mieux;
}
function cpQr(texte){
  const g=cpQrMatrice(texte),n=g.length,marge=4;
  let d="";
  for(let r=0;r<n;r++)for(let c=0;c<n;c++)if(g[r][c])d+="M"+(c+marge)+" "+(r+marge)+"h1v1h-1z";
  return '<svg viewBox="0 0 '+(n+2*marge)+" "+(n+2*marge)+'" shape-rendering="crispEdges" aria-hidden="true"><rect width="100%" height="100%" fill="#fff"/><path d="'+d+'" fill="#000"/></svg>';
}
