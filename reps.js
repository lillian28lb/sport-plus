/* Sport+ : analyse de l'exécution des répétitions.
   Tout se passe sur le téléphone : aucune image n'est envoyée. Détection du corps : MediaPipe Pose (Apache 2.0), fichiers dans pose/.
   Partie 1 : calculs (sans navigateur, testés par tests/reps.test.js). Partie 2 : écran. */
(function(root){
'use strict';
/* ---------- 1. calculs ---------- */
const N=0,SH=[11,12],EL=[13,14],WR=[15,16],HI=[23,24],KN=[25,26],AN=[27,28],HE=[29,30],TO=[31,32];
const deg=r=>r*180/Math.PI,dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),mid=(a,b)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2});
const ang=(a,b,c)=>{const u=Math.atan2(a.y-b.y,a.x-b.x),v=Math.atan2(c.y-b.y,c.x-b.x);let d=Math.abs(deg(u-v));return d>180?360-d:d};
const med=a=>{const s=a.slice().sort((x,y)=>x-y);return s.length?s[s.length>>1]:0};

// Mesures d'une image. lm : 33 points normalisés, ar : largeur / hauteur de l'image.
function feat(lm,ar,t){
 const p=lm.map(q=>({x:q.x*ar,y:q.y,v:q.visibility==null?1:q.visibility})),vis=i=>p[i].v;
 const sum=s=>[SH,EL,WR,HI,KN,AN].reduce((a,g)=>a+vis(g[s]),0),s=sum(0)>=sum(1)?0:1,g=G=>p[G[s]];
 const sh=g(SH),el=g(EL),wr=g(WR),hi=g(HI),kn=g(KN),an=g(AN),he=g(HE),to=g(TO);
 const torso=dist(mid(p[11],p[12]),mid(p[23],p[24]))||1e-6;
 const f={t,s,torso,front:Math.abs(p[11].x-p[12].x)/torso,
  knee:ang(hi,kn,an),kneeL:ang(p[23],p[25],p[27]),kneeR:ang(p[24],p[26],p[28]),
  hip:ang(sh,hi,kn),line:ang(sh,hi,an),elbow:ang(sh,el,wr),elbowL:ang(p[11],p[13],p[15]),elbowR:ang(p[12],p[14],p[16]),
  arm:ang(hi,sh,el),depth:(hi.y-kn.y)/(dist(hi,kn)||1e-6),
  kneeW:Math.abs(p[25].x-p[26].x)/torso,ankW:Math.abs(p[27].x-p[28].x)/torso,
  heel:he.y/torso,shin:dist(kn,an)/torso,bar:Math.abs(wr.x-an.x)/torso,
  chin:(Math.min(p[15].y,p[16].y)-p[N].y)/torso,sym:Math.abs(p[15].y-p[16].y)/torso,
  clav:(Math.max(p[15].y,p[16].y)-(p[11].y+p[12].y)/2)/torso,
  sag:hi.y-(sh.y+(an.y-sh.y)*((hi.x-sh.x)/((an.x-sh.x)||1e-6)))};
 // inclinaison du buste : 0 = droit ; signe + vers l'avant (côté des orteils)
 const dir=Math.sign(to.x-he.x)||1;f.lean=deg(Math.atan2((sh.x-hi.x)*dir,hi.y-sh.y));
 f.see={haut:Math.min(vis(SH[s]),vis(EL[s]),vis(WR[s])),bas:Math.min(vis(HI[s]),vis(KN[s]),vis(AN[s])),tronc:Math.min(vis(SH[s]),vis(HI[s]))};
 return f}
const kMin=f=>Math.min(f.kneeL,f.kneeR);

const OK=2,MOY=1,BAD=0;
const lvl=(v,ok,mo,lower)=>lower?(v<=ok?OK:v<=mo?MOY:BAD):(v>=ok?OK:v>=mo?MOY:BAD);
const mx=(a,k)=>Math.max(...a.map(f=>f[k])),mn=(a,k)=>Math.min(...a.map(f=>f[k])),rg=(a,k)=>mx(a,k)-mn(a,k);
// Contrôle : [clé, titre, vue ('p' profil, 'f' face, '' les deux), poids, r => [niveau, conseil]]. r : {fr, down, up, pk, first, last, ecc, con}
const tempo=(s=1)=>['tempo','Descente contrôlée','',1,r=>[lvl(r.ecc,s,s*.6),`Freine la descente : ${r.ecc.toFixed(1).replace('.',',')} s, vise au moins ${String(s).replace('.',',')} s.`]];
const X={
 squat:{n:'Squat',see:'bas',view:'p',sig:f=>f.knee,dir:-1,amp:35,ecc1:true,cam:'De profil, téléphone à hauteur de hanches, corps entier visible. De face pour contrôler les genoux.',ck:[
  ['prof','Profondeur','p',3,r=>[lvl(mx(r.fr,'depth'),-.08,-.35),'Descends plus bas, jusqu’à avoir les cuisses parallèles au sol.']],
  ['buste','Buste gainé','p',2,r=>[lvl(mx(r.fr,'lean'),50,62,1),'Garde la poitrine plus haute, ton buste penche trop.']],
  ['remontee','Remontée en bloc','p',2,r=>[lvl(mx(r.up,'lean')-r.pk.lean,9,16,1),'Pousse avec tout le corps, tes fesses remontent avant tes épaules.']],
  ['talons','Talons au sol','p',2,r=>[lvl((r.first.heel-mn(r.fr,'heel'))/r.first.shin,.1,.18,1),'Garde les talons au sol, pousse dans tout le pied.']],
  ['genoux','Genoux dans l’axe','f',3,r=>{const b=r.first.kneeW/(r.first.ankW||1e-6),w=Math.min(...r.fr.map(f=>f.kneeW/(f.ankW||1e-6)));return[lvl(w/(b||1e-6),.85,.7),'Écarte les genoux, ils rentrent vers l’intérieur.']}],
  ['verrou','Extension complète','p',1,r=>[lvl(r.last.knee,160,148),'Termine debout, jambes tendues.']],tempo(1)]},
 sdt:{n:'Soulevé de terre',see:'bas',view:'p',sig:f=>f.hip,dir:-1,amp:35,ecc1:true,cam:'De profil, corps entier et barre visibles.',ck:[
  ['verrou','Hanches verrouillées en haut','p',3,r=>[lvl(r.last.hip,165,153),'Termine bien debout, serre les fessiers.']],
  ['barre','Charge près du corps','p',3,r=>[lvl(r.pk.bar,.4,.6,1),'Garde la charge collée aux jambes.']],
  ['hanche','Mouvement de hanches','p',2,r=>[lvl(r.pk.knee,95,80),'Recule les hanches au lieu de t’accroupir.']],
  ['remontee','Buste et hanches ensemble','p',2,r=>[lvl(mx(r.up,'lean')-r.pk.lean,8,15,1),'Tes hanches montent avant ton buste. Pousse le sol avec les jambes.']],tempo(1)]},
 fente:{n:'Fente',see:'bas',view:'p',sig:kMin,dir:-1,amp:35,ecc1:true,cam:'De profil, les deux jambes visibles.',ck:[
  ['prof','Profondeur','',3,r=>[lvl(kMin(r.pk),108,122,1),'Descends plus bas, genou avant proche de 90°.']],
  ['buste','Buste droit','p',2,r=>[lvl(mx(r.fr,'lean'),28,40,1),'Redresse le buste.']],
  ['verrou','Retour complet','',1,r=>[lvl(kMin(r.last),152,140),'Remonte complètement avant la suivante.']],tempo(.9)]},
 pompe:{n:'Pompes',see:'haut',view:'p',sig:f=>f.elbow,dir:-1,amp:35,ecc1:true,cam:'De profil, téléphone posé bas, de la tête aux pieds.',ck:[
  ['prof','Amplitude','',3,r=>[lvl(r.pk.elbow,98,112,1),'Descends la poitrine plus près du sol.']],
  ['ligne','Corps gainé','p',3,r=>{const w=r.fr.reduce((a,f)=>f.line<a.line?f:a);return[lvl(w.line,162,150),w.sag>0?'Serre le ventre et les fessiers, ton bassin s’affaisse.':'Baisse les fesses, garde le corps aligné.']}],
  ['verrou','Bras tendus en haut','',1,r=>[lvl(r.last.elbow,152,140),'Remonte jusqu’à tendre les bras.']],tempo(.8)]},
 dc:{n:'Développé couché',see:'haut',view:'p',sig:f=>f.elbow,dir:-1,amp:35,ecc1:true,cam:'De profil, téléphone à hauteur du banc, bras bien visibles.',ck:[
  ['prof','Amplitude','',3,r=>[lvl(r.pk.elbow,95,110,1),'Descends plus près de la poitrine, sans rebond.']],
  ['verrou','Bras tendus en haut','',2,r=>[lvl(r.last.elbow,152,140),'Pousse jusqu’à l’extension des bras.']],tempo(1)]},
 dm:{n:'Développé militaire',see:'haut',view:'f',sig:f=>f.elbow,dir:1,amp:45,ecc1:false,cam:'De face pour la symétrie, ou de profil pour le dos.',ck:[
  ['verrou','Bras tendus en haut','',3,r=>[lvl(r.pk.elbow,158,145),'Pousse jusqu’à tendre les bras au-dessus de la tête.']],
  ['bas','Descente complète','',2,r=>[lvl(r.last.elbow,98,115,1),'Redescends jusqu’à hauteur d’épaules.']],
  ['dos','Dos non cambré','p',3,r=>[lvl(-mn(r.fr,'lean'),12,20,1),'Serre abdos et fessiers, tu te penches en arrière.']],
  ['sym','Bras symétriques','f',2,r=>[lvl(r.pk.sym,.12,.22,1),'Un bras monte plus haut que l’autre.']],tempo(.9)]},
 curl:{n:'Curl biceps',see:'haut',view:'p',sig:f=>f.elbow,dir:-1,amp:45,ecc1:false,cam:'De profil, des hanches à la tête.',ck:[
  ['haut','Contraction complète','',2,r=>[lvl(r.pk.elbow,65,82,1),'Monte plus haut, contracte le biceps.']],
  ['ext','Bras tendus en bas','',2,r=>[lvl(r.last.elbow,148,132),'Redescends jusqu’à tendre presque les bras.']],
  ['coude','Coudes fixes','p',3,r=>[lvl(rg(r.fr,'arm'),25,40,1),'Garde les coudes collés au corps.']],
  ['elan','Sans élan','p',3,r=>[lvl(rg(r.fr,'lean'),10,18,1),'Ne balance pas le dos, prends plus léger si besoin.']],tempo(1.2)]},
 traction:{n:'Tractions',see:'haut',view:'f',sig:f=>f.elbow,dir:-1,amp:40,ecc1:false,cam:'De face ou de dos, mains et corps visibles.',ck:[
  ['haut','Menton à la barre','',3,r=>[lvl(mx(r.fr,'chin'),-.05,-.25),'Tire plus haut, menton au niveau des mains.']],
  ['ext','Bras tendus en bas','',3,r=>[lvl(r.last.elbow,150,135),'Redescends bras tendus à chaque répétition.']],
  ['elan','Sans balancement','p',2,r=>[lvl(rg(r.fr,'lean'),18,30,1),'Serre les abdos pour ne pas te balancer.']],tempo(1)]},
 tirage:{n:'Tirage vertical',see:'haut',view:'f',sig:f=>f.elbow,dir:-1,amp:40,ecc1:false,cam:'De profil pour le buste, ou de face. Mains et hanches visibles.',ck:[
  ['haut','Barre aux clavicules','',3,r=>[lvl(mx(r.fr,'clav'),-.18,-.38),'Tire jusqu’aux clavicules et contracte le dos en bas.']],
  ['ext','Bras tendus en haut','',2,r=>[lvl(r.last.elbow,148,132),'Laisse remonter jusqu’à tendre presque les bras.']],
  ['elan','Poitrine sortie, sans élan','p',3,r=>[lvl(rg(r.fr,'lean'),15,25,1),'Sors la poitrine et garde le buste fixe, sans te jeter en arrière.']],tempo(1.2)]},
 dips:{n:'Dips (répulsions)',see:'haut',view:'p',sig:f=>f.elbow,dir:-1,amp:35,ecc1:true,cam:'De profil, de la tête aux hanches au minimum.',ck:[
  ['prof','Amplitude','',3,r=>[lvl(r.pk.elbow,102,118,1),'Descends jusqu’à l’angle droit, pas plus si l’épaule tire.']],
  ['verrou','Bras tendus en haut','',2,r=>[lvl(r.last.elbow,152,140),'Remonte jusqu’à tendre les bras.']],tempo(.9)]},
 rowing:{n:'Rowing buste penché',see:'haut',view:'p',sig:f=>f.elbow,dir:-1,amp:35,ecc1:false,cam:'De profil, corps entier visible.',ck:[
  ['haut','Tirage complet','',3,r=>[lvl(r.pk.elbow,100,115,1),'Tire les coudes plus loin derrière toi.']],
  ['buste','Buste penché','p',2,r=>[lvl(med(r.fr.map(f=>f.lean)),35,22),'Penche davantage le buste, dos plat.']],
  ['elan','Buste immobile','p',3,r=>[lvl(rg(r.fr,'lean'),13,22,1),'Garde le buste immobile, sans élan.']],
  ['ext','Bras tendus en bas','',1,r=>[lvl(r.last.elbow,148,132),'Laisse les bras se tendre en bas.']],tempo(.9)]},
 hipt:{n:'Hip thrust',see:'bas',view:'p',sig:f=>f.hip,dir:1,amp:28,ecc1:false,cam:'De profil, téléphone à hauteur du banc.',ck:[
  ['haut','Extension des hanches','p',3,r=>[lvl(r.pk.hip,163,150),'Monte plus haut et serre les fessiers.']],
  ['tibia','Tibias verticaux en haut','p',2,r=>[Math.min(lvl(r.pk.knee,75,62),lvl(r.pk.knee,110,125,1)),r.pk.knee<75?'Éloigne un peu les pieds.':'Rapproche un peu les pieds.']],tempo(.9)]}
};

// Compteur : suit l'angle principal, repère départ, point le plus loin et retour. Les répétitions trop courtes sont comptées puis notées.
class Counter{
 constructor(x){this.x=x;this.buf=[];this.h=[];this.st='rest';this.base=null;this.n=0}
 val(f){this.h.push(this.x.sig(f)*this.x.dir);if(this.h.length>3)this.h.shift();return med(this.h)}
 push(f){const A=this.x.amp,v=this.val(f);let out=null;f.sv=v;
  if(this.base===null)this.base=v;this.buf.push(f);
  if(this.st==='rest'){if(v<=this.base+A*.15){this.base=Math.min(this.base,v);this.buf=this.buf.slice(-3)}
   if(v>this.base+A*.5){this.st='go';this.pk=v;this.newPeak=true}}
  else if(this.st==='go'){if(v>=this.pk){this.pk=v;this.newPeak=true}else this.newPeak=false;
   if(v<this.pk-.5*(this.pk-this.base)){this.st='ret';this.low=v;this.li=this.buf.length-1}}
  else{this.newPeak=false;const a=this.pk-this.base;if(v<this.low){this.low=v;this.li=this.buf.length-1}
   const stall=this.buf[this.buf.length-1].t-this.buf[this.li].t>=250;
   if(v>this.low+a*.2||(stall&&v<=this.base+a*.45)||v<=this.base+a*.04)out=this.close()}
  if(this.buf.length>1500)this.reset();
  return out}
 close(){const a=this.pk-this.base,all=this.buf,fr=all.slice(0,this.li+1),rest=all.slice(this.li);this.st='rest';this.base=this.low;this.buf=rest;
  if(a<this.x.amp||fr.length<5||fr[fr.length-1].t-fr[0].t<700)return null;let i=0;fr.forEach((f,k)=>{if(f.sv>fr[i].sv)i=k});
  if(i<1||i>=fr.length-1)return null;return this.rep(fr,i)}
 rep(fr,i){const pk=fr[i],b0=fr[0].sv,b1=fr[fr.length-1].sv,top=pk.sv;let s=0,e=fr.length-1;
  while(s<i&&fr[s+1].sv<=b0+(top-b0)*.08)s++;while(e>i&&fr[e-1].sv<=b1+(top-b1)*.08)e--;
  const go=(pk.t-fr[s].t)/1e3,bk=(fr[e].t-pk.t)/1e3,L=fr[fr.length-1],pre=fr.slice(0,i+1),post=fr.slice(i);
  return{n:++this.n,fr,pk,first:fr[0],last:L,up:this.x.ecc1?post:pre,down:this.x.ecc1?pre:post,ecc:this.x.ecc1?go:bk,con:this.x.ecc1?bk:go}}
 end(){if(this.st==='ret'&&this.low<=this.base+(this.pk-this.base)*.45)return this.close();return null}
 reset(){this.buf=[];this.st='rest';this.base=null;this.h=[]}}

// Vue : largeur des épaules comparée au buste.
const viewOf=fr=>{const m=med(fr.map(f=>f.front));return m>.6?'f':m<.42?'p':'m'};
function grade(x,r){const v=viewOf(r.fr),ck=x.ck.filter(c=>!c[2]||c[2]===v).map(c=>{const[l,m]=c[4](r);return{k:c[0],n:c[1],w:c[3],l,m:l===OK?'':m}});
 const W=ck.reduce((a,c)=>a+c.w,0),sc=W?Math.round(100*ck.reduce((a,c)=>a+c.w*c.l/2,0)/W):0,bad=ck.filter(c=>c.l<OK).sort((a,b)=>a.l-b.l||b.w-a.w);
 return{n:r.n,view:v,ck,sc,top:bad[0]||null,ok:!ck.some(c=>c.l===BAD)&&sc>=75,t:r.pk.t,ecc:r.ecc,con:r.con}}
function summary(x,reps){const by={};reps.forEach(r=>r.ck.forEach(c=>{const b=by[c.k]=by[c.k]||{k:c.k,n:c.n,w:c.w,g:0,t:0,m:''};b.t++;if(c.l===OK)b.g++;else if(!b.m||c.l===BAD)b.m=c.m}));
 const seen=Object.values(by),miss=x.ck.filter(c=>!by[c[0]]);
 return{n:reps.length,ok:reps.filter(r=>r.ok).length,sc:reps.length?Math.round(reps.reduce((a,r)=>a+r.sc,0)/reps.length):0,ck:seen,miss,fix:seen.filter(c=>c.m).sort((a,b)=>(1-b.g/b.t)*b.w-(1-a.g/a.t)*a.w).slice(0,3)}}
// Exercice de l'appli -> mouvement analysable
const RX=[['tirage',/tirage vertical|lat pull/],['dips',/^dips$|repulsion/],['traction',/^tractions?\b|pull.?up|chin.?up/],['hipt',/hip.?thrust/],['sdt',/souleve de terre|deadlift|roumain/],['fente',/fente|lunge/],['dc',/developpe couche|bench/],['dm',/developpe (militaire|epaules|haltere.*debout)|push press|shoulder press/],['curl',/flexions? des biceps|curl(?!.*(jamb|ischio|nordi|leg))/],['rowing',/rowing|tirage buste/],['pompe',/^pompes?\b(?!.*(piq|plong|appui|genoux|sureleve))|push.?up/],['squat',/squat(?!.*(saut|jump|bulgare|une jambe|pistol))/]];
const match=n=>{const s=String(n).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();if(/assis(e)? au mur|chaise|leg curl/.test(s))return'';const h=RX.find(r=>r[1].test(s));return h?h[0]:''};
const core={feat,X,Counter,grade,summary,viewOf,match};
if(typeof module!=='undefined'&&module.exports){module.exports=core;return}

/* ---------- 2. écran ---------- */
const BASE=new URL('.',document.currentScript.src).href,HK='sp-reps';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const BONES=[[11,12],[11,13],[13,15],[12,14],[14,16],[11,23],[12,24],[23,24],[23,25],[25,27],[24,26],[26,28],[27,31],[28,32]];
let g,lmk,loading,run=0,stream,wl,voice=true,face='environment',ex='squat',lastTs=0,url='';
const css=`#rep{width:100%;max-width:100%;height:100dvh;max-height:100dvh;margin:0;border-radius:0;padding:0}
#rep .rw{max-width:620px;margin:auto;padding:calc(14px + env(safe-area-inset-top,0px)) 16px calc(24px + env(safe-area-inset-bottom,0px))}
#rep .rx{width:48px;padding:0;font-size:24px}#rep .rg{display:grid;gap:10px;margin-top:16px}#rep .rv{position:relative;background:#000;border-radius:6px;overflow:hidden;margin-top:12px;display:grid;place-items:center;min-height:240px}
#rep .rv video,#rep .rv canvas{grid-area:1/1;max-width:100%;max-height:66dvh;display:block}#rep .mir{transform:scaleX(-1)}
#rep .rn{position:absolute;left:10px;top:10px;background:#000b;color:#fff;border-radius:6px;padding:6px 14px;font:900 italic 44px/1 var(--fh)}#rep .rn small{font:600 13px var(--fb);color:#fff;margin-left:6px}
#rep .rm{position:absolute;left:10px;right:10px;bottom:10px;background:#000c;color:#fff;border-radius:6px;padding:10px 14px;font-weight:700;font-size:18px}#rep .rm.g{background:#1c6b3a}#rep .rm.b{background:#b3050f}
#rep .rs{display:flex;gap:18px;align-items:flex-end;margin:14px 0}#rep .rs b{font:900 italic 64px/1 var(--fh)}
#rep .rc1{display:grid;grid-template-columns:1fr auto;gap:4px 12px;padding:12px 0;border-top:1px solid var(--line)}#rep .rc1 p{grid-column:1/-1;font-size:15px;color:var(--mut)}
#rep .ri{border-top:1px solid var(--line);padding:12px 0;display:grid;grid-template-columns:84px 1fr;gap:14px}#rep .ri img{width:84px;border-radius:4px;display:block}#rep .ri ul{margin:6px 0 0;padding:0;list-style:none;font-size:15px}
#rep .l2{color:#1c6b3a;font-weight:700}#rep .l1{color:#8a5a00;font-weight:700}#rep .l0{color:#b3050f;font-weight:700}`;
const $=s=>g.querySelector(s),wait=ms=>new Promise(r=>setTimeout(r,ms));
const say=t=>{if(!voice||!window.speechSynthesis)return;try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);u.lang='fr-FR';u.rate=1.1;speechSynthesis.speak(u)}catch(e){}};
const lock=async on=>{try{if(on&&!wl&&navigator.wakeLock)wl=await navigator.wakeLock.request('screen');else if(!on&&wl){const w=wl;wl=null;await w.release()}}catch(e){}};
const hist=()=>{try{return JSON.parse(localStorage.getItem(HK))||[]}catch(e){return[]}};
function stop(){run++;if(stream){stream.getTracks().forEach(t=>t.stop());stream=null}lock(false);if(url){URL.revokeObjectURL(url);url=''}try{speechSynthesis.cancel()}catch(e){}}
async function model(){if(lmk)return lmk;if(loading)return loading;
 loading=(async()=>{const M=await import(BASE+'pose/vision_bundle.mjs'),fs={wasmLoaderPath:BASE+'pose/vision_wasm_internal.js',wasmBinaryPath:BASE+'pose/vision_wasm_internal.wasm'};
  const mk=d=>M.PoseLandmarker.createFromOptions(fs,{baseOptions:{modelAssetPath:BASE+'pose/pose_landmarker_full.task',delegate:d},runningMode:'VIDEO',numPoses:1,minPoseDetectionConfidence:.5,minTrackingConfidence:.5});
  try{lmk=await mk('GPU')}catch(e){lmk=await mk('CPU')}return lmk})();
 try{return await loading}finally{loading=null}}
const detect=(m,src)=>{lastTs=Math.max(lastTs+1,Math.round(performance.now()));const r=m.detectForVideo(src,lastTs);return r.landmarks&&r.landmarks[0]};
const head=t=>`<div class="row sp"><h2 id="repT">${t}</h2><button class="btn o rx" data-r="x" aria-label="Fermer">×</button></div>`;
const html=h=>{g.innerHTML=`<div class="rw">${h}</div>`;g.scrollTop=0};
function home(err){stop();const x=X[ex],h=hist().filter(r=>r.ex===ex).slice(-5).reverse();
 html(`${head('Analyser mes reps')}<p style="margin-top:8px">Filme ta série : je compte tes répétitions et je te dis si elles sont bien faites.</p>${err?`<p class="note" role="alert">${esc(err)}</p>`:''}
 <label style="display:block;margin-top:16px;font-weight:600">Exercice<select id="repX">${Object.entries(X).map(([k,v])=>`<option value="${k}" ${k===ex?'selected':''}>${v.n}</option>`).join('')}</select></label>
 <div class="note"><b>Où poser le téléphone</b><p>${x.cam}</p><p class="s" style="margin-top:8px">Contrôlé : ${x.ck.map(c=>c[1].toLowerCase()+(c[2]==='p'?' (profil)':c[2]==='f'?' (face)':'')).join(', ')}.</p></div>
 <div class="rg"><button class="btn y" data-r="cam">Filmer en direct</button><button class="btn o" data-r="file">Analyser une vidéo de mon téléphone</button><input type="file" accept="video/*" id="repF" hidden></div>
 <label style="display:flex;gap:10px;align-items:center;margin-top:14px"><input type="checkbox" id="repV" ${voice?'checked':''} style="width:22px;height:22px"> Conseils à voix haute</label>
 ${h.length?`<h3 style="margin-top:22px">Mes dernières analyses</h3>${h.map(r=>`<div class="rc1"><span>${new Date(r.at).toLocaleDateString('fr-FR',{day:'numeric',month:'short'})} · ${r.ok} bonne${r.ok>1?'s':''} sur ${r.n}</span><b>${r.sc}/100</b>${r.fix?`<p>${esc(r.fix)}</p>`:''}</div>`).join('')}`:''}
 <p class="s" style="margin-top:18px">Ta vidéo reste sur ton téléphone. La première fois, l’outil se télécharge (environ 25 Mo, mieux en Wi-Fi). C’est une aide : la caméra ne voit pas un dos qui s’arrondit et ne remplace pas un coach. En cas de douleur, arrête.</p>`);
 $('#repX').onchange=e=>{ex=e.target.value;home()};$('#repV').onchange=e=>voice=e.target.checked;
 $('#repF').onchange=e=>{const f=e.target.files[0];if(f)file(f)}}
function stage(live){html(`${head(X[ex].n)}<div class="rv"><video playsinline muted></video><canvas></canvas><div class="rn" aria-live="off">0<small>rép.</small></div><div class="rm" role="status">Préparation de l’outil…</div></div><div class="row" style="margin-top:14px">${live?'<button class="btn y" data-r="end">Terminer</button><button class="btn o" data-r="flip">Changer de caméra</button>':'<button class="btn o" data-r="home">Annuler</button>'}</div>`);
 return{v:$('video'),c:$('canvas'),n:$('.rn'),m:$('.rm')}}
const msg=(u,t,k='')=>{u.m.textContent=t;u.m.className='rm '+k};
function draw(c,v,lm,col){const w=v.videoWidth,h=v.videoHeight;if(c.width!==w||c.height!==h){c.width=w;c.height=h}const q=c.getContext('2d');q.clearRect(0,0,w,h);if(!lm)return;q.lineWidth=Math.max(3,w/130);q.lineCap='round';q.strokeStyle=col;q.fillStyle='#fff';
 BONES.forEach(([a,b])=>{if((lm[a].visibility??1)<.4||(lm[b].visibility??1)<.4)return;q.beginPath();q.moveTo(lm[a].x*w,lm[a].y*h);q.lineTo(lm[b].x*w,lm[b].y*h);q.stroke()});
 [...new Set(BONES.flat())].forEach(i=>{if((lm[i].visibility??1)<.4)return;q.beginPath();q.arc(lm[i].x*w,lm[i].y*h,q.lineWidth,0,7);q.fill()})}
// Analyse commune au direct et à la vidéo
function engine(u,live){const x=X[ex],ct=new Counter(x),reps=[],sn=document.createElement('canvas');let img='',lost=0,col='#fff',said='';
 const done=r=>{if(!r)return;const q=grade(x,r);q.img=img;img='';reps.push(q);u.n.firstChild.textContent=reps.length;col=q.ok?'#37d67a':'#ff3b45';
  const t=q.top?q.top.m:'Belle répétition !';msg(u,`Rép. ${q.n} : ${t}`,q.ok?'g':'b');if(live){say(q.top&&(q.top.k!==said||q.n%3===0)?`${q.n}. ${t.split(' : ')[0]}`:String(q.n));said=q.top?q.top.k:''}};
 return{reps,frame(v,lm,t){if(!lm||feat(lm,1,0).see[x.see]<.5){draw(u.c,v,null);if(++lost===12){ct.reset();msg(u,x.see==='bas'?'Je ne vois pas tout ton corps : recule ou décale le téléphone.':'Je ne vois pas bien tes bras : décale le téléphone.')}return}
   if(lost>=12)msg(u,'C’est bon, je te vois. À toi !');lost=0;const r=ct.push(feat(lm,v.videoWidth/v.videoHeight,t));draw(u.c,v,lm,col);
   if(ct.newPeak){const s=200/Math.max(v.videoWidth,v.videoHeight);sn.width=v.videoWidth*s;sn.height=v.videoHeight*s;const q=sn.getContext('2d');q.drawImage(v,0,0,sn.width,sn.height);q.drawImage(u.c,0,0,sn.width,sn.height)}
   else if(ct.st==='ret'&&!img)img=sn.toDataURL('image/jpeg',.7);
   if(r)done(r);else if(ct.st==='rest')img=''},end(){done(ct.end())}}}
let cur=null;
async function cam(){stop();const id=run,u=stage(true);say(' ');
 try{if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia)throw Object.assign(Error(),{name:'NoCam'});
  const st=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:face,width:{ideal:1280},height:{ideal:720},frameRate:{ideal:30}}});
  if(id!==run){st.getTracks().forEach(t=>t.stop());return}stream=st;
  u.v.srcObject=st;await u.v.play()}catch(e){if(id===run)home(e.name==='NotAllowedError'?'L’accès à la caméra est refusé. Autorise-la dans les réglages du navigateur, ou analyse une vidéo déjà filmée.':'La caméra ne s’ouvre pas ici. Tu peux analyser une vidéo déjà filmée.');return}
 if(face==='user'){u.v.classList.add('mir');u.c.classList.add('mir')}lock(true);
 let m;try{m=await model()}catch(e){if(id===run)home('L’outil n’a pas pu se télécharger. Vérifie ta connexion et réessaie.');return}
 for(let i=5;i>0;i--){if(id!==run)return;msg(u,`Mets-toi en place… ${i}`);if(i<4)say(String(i));await wait(1000)}
 if(id!==run)return;msg(u,'À toi !');say('À toi');const en=cur=engine(u,true);let last=-1;
 const tick=()=>{if(id!==run)return;if(u.v.currentTime!==last&&u.v.videoWidth){last=u.v.currentTime;try{en.frame(u.v,detect(m,u.v),performance.now())}catch(e){home('L’analyse s’est interrompue. Réessaie.');return}}requestAnimationFrame(tick)};tick()}
const evt=(e,n,ms)=>new Promise((ok,ko)=>{const c=()=>{clearTimeout(t);e.removeEventListener(n,a);e.removeEventListener('error',b)},a=()=>{c();ok(true)},b=()=>{c();ko(Error('media'))},t=setTimeout(()=>{c();ok(false)},ms);e.addEventListener(n,a);e.addEventListener('error',b)});
async function file(f){stop();const id=run,u=stage(false),v=u.v;
 try{url=URL.createObjectURL(f);const rd=evt(v,'loadeddata',15000);v.preload='auto';v.src=url;v.load();v.play().then(()=>v.pause()).catch(()=>{});if(!await rd||!v.videoWidth)throw Error('media')}catch(e){if(id===run)home('Cette vidéo ne se lit pas ici. Essaie avec une autre, filmée avec l’appareil photo du téléphone.');return}
 if(id!==run)return;let m;try{m=await model()}catch(e){if(id===run)home('L’outil n’a pas pu se télécharger. Vérifie ta connexion et réessaie.');return}
 if(id!==run)return;lock(true);v.pause();const T=Math.min(v.duration||0,90),en=cur=engine(u,false),dt=1/15;let shown=0;
 try{for(let t=0;t<T;t+=dt){if(id!==run)return;const w=evt(v,'seeked',3000);v.currentTime=t;await w;if(id!==run)return;const n0=en.reps.length;en.frame(v,detect(m,v),t*1e3);if(en.reps.length!==n0)shown=t;if(!en.reps.length||t-shown>1.5)msg(u,`Analyse… ${Math.round(t/T*100)} %`);await wait(0)}}
 catch(e){if(id===run)home('L’analyse de cette vidéo a échoué. Essaie avec une vidéo plus courte.');return}
 if(id===run)result(v.duration>90)}
const LB=['À corriger','Presque','Bien'];
function result(cut){const en=cur;if(!en)return home();en.end();cur=null;stop();const x=X[ex],R=en.reps,s=summary(x,R);
 if(!s.n)return home('Je n’ai pas repéré de répétition complète. Vérifie l’exercice choisi, et que ton corps est visible en entier.');
 try{localStorage.setItem(HK,JSON.stringify(hist().concat({ex,at:Date.now(),n:s.n,ok:s.ok,sc:s.sc,fix:s.fix[0]?s.fix[0].m:''}).slice(-60)))}catch(e){}
 if(s.fix[0])say(`${s.n} répétitions, ${s.ok} bonnes. ${s.fix[0].m.split(' : ')[0]}`);
 const vs=[...new Set(s.miss.map(c=>c[2]))];
 html(`${head('Ton bilan')}<p class="s">${x.n}${cut?' · 90 premières secondes':''}</p><div class="rs"><b>${s.sc}</b><span>sur 100<br><strong>${s.ok} bonne${s.ok>1?'s':''} répétition${s.ok>1?'s':''} sur ${s.n}</strong></span></div>
 <h3>${s.fix.length?'À travailler':'Rien à corriger'}</h3>${s.fix.length?`<ol>${s.fix.map(c=>`<li style="margin:6px 0">${esc(c.m)}</li>`).join('')}</ol>`:'<p>Belle série, garde cette technique.</p>'}
 <h3 style="margin-top:20px">Point par point</h3>${s.ck.map(c=>`<div class="rc1"><span>${c.n}</span><b class="${c.g===c.t?'l2':c.g>=c.t/2?'l1':'l0'}">${c.g} sur ${c.t}</b></div>`).join('')}
 ${s.miss.length?`<p class="note">Pas contrôlé avec cet angle : ${s.miss.map(c=>c[1].toLowerCase()).join(', ')}. Refilme-toi ${vs.length>1?'bien de profil ou bien de face':vs[0]==='f'?'de face':'bien de profil'}.</p>`:''}
 <h3 style="margin-top:20px">Rép. par rép.</h3>${R.map(r=>`<div class="ri">${r.img?`<img src="${r.img}" alt="Répétition ${r.n}, position la plus basse ou la plus haute">`:'<span></span>'}<div><b>Rép. ${r.n} · ${r.sc}/100</b><p class="s">Descente ${r.ecc.toFixed(1).replace('.',',')} s, montée ${r.con.toFixed(1).replace('.',',')} s</p><ul>${r.ck.map(c=>`<li><span class="l${c.l}">${LB[c.l]}</span> ${c.n.toLowerCase()}</li>`).join('')}</ul></div></div>`).join('')}
 <div class="rg"><button class="btn y" data-r="home">Analyser une autre série</button><button class="btn o" data-r="x">Fermer</button></div>`)}
function openReps(k){if(!g){const st=document.createElement('style');st.textContent=css;document.head.append(st);g=document.createElement('dialog');g.id='rep';g.setAttribute('aria-labelledby','repT');document.body.append(g);
  g.addEventListener('close',()=>{cur=null;stop();g.innerHTML=''});
  g.addEventListener('click',e=>{const b=e.target.closest('[data-r]');if(!b)return;const a=b.dataset.r;if(a==='x')g.close();else if(a==='home'){cur=null;home()}else if(a==='cam')cam();else if(a==='file')$('#repF').click();else if(a==='flip'){face=face==='user'?'environment':'user';cur=null;cam()}else if(a==='end'){if(cur)result();else home()}});
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&stream&&g.open){if(cur)result();else home()}})}
 if(X[k])ex=k;if(!g.open)g.showModal();home()}
root.Reps={...core,open:openReps};
})(typeof window!=='undefined'?window:globalThis);
