// node tests/reps.test.js : silhouettes calculées, pas de vraie vidéo.
const assert=require('assert'),R=require('../reps.js'),rad=d=>d*Math.PI/180;
const blank=()=>Array.from({length:33},()=>({x:.5,y:.5,visibility:1}));
const put=(l,i,x,y)=>{l[i]={x,y,visibility:1};l[i+1]={x:x+.01,y,visibility:1}};
// Squat de profil : k = angle du genou, lean = buste, heel = talon levé
function squat(k,lean,heel=0){const l=blank(),a=(180-k)*.25,th=(180-k)-a,S=.22,T=.22,B=.28;const an={x:.5,y:.9-heel},kn={x:an.x+S*Math.sin(rad(a)),y:an.y-S*Math.cos(rad(a))},hi={x:kn.x-T*Math.sin(rad(th)),y:kn.y-T*Math.cos(rad(th))},sh={x:hi.x+B*Math.sin(rad(lean)),y:hi.y-B*Math.cos(rad(lean))};
 put(l,27,an.x,an.y);put(l,25,kn.x,kn.y);put(l,23,hi.x,hi.y);put(l,11,sh.x,sh.y);put(l,13,sh.x+.05,sh.y+.1);put(l,15,sh.x+.1,sh.y);put(l,29,.47,.92-heel);put(l,31,.58,.93);l[0]={x:sh.x,y:sh.y-.08,visibility:1};return l}
function curl(e,lean,arm=0){const l=squat(178,lean),s=l[11],el={x:s.x+.15*Math.sin(rad(arm)),y:s.y+.15*Math.cos(rad(arm))},d=arm+180-e;put(l,13,el.x,el.y);put(l,15,el.x+.13*Math.sin(rad(d)),el.y+.13*Math.cos(rad(d)));return l}
function face(k,inn){const l=blank(),q=(178-k)/100;for(const[i,sx]of[[0,-1],[1,1]]){const s=(j,x,y)=>l[j+i]={x:.5+sx*x,y,visibility:1};s(11,.12,.3+q*.2);s(13,.15,.4+q*.2);s(15,.12,.3+q*.2);s(23,.08,.55+q*.2);s(25,.12-inn*q,.72+q*.05);s(27,.12,.9);s(29,.12,.92);s(31,.13,.93)}return l}
// n répétitions : mk(p) avec p de 0 (départ) à 1 (point le plus loin)
function play(id,mk,{n=3,go=1.5,bk=1,fps=15,noise=0}={}){const x=R.X[id],c=new R.Counter(x),out=[];let t=0,s=7;const rnd=()=>((s=s*16807%2147483647)/2147483647-.5)*noise;
 const f=p=>{const l=mk(p);if(noise)l.forEach(q=>{q.x+=rnd();q.y+=rnd()});const r=c.push(R.feat(l,1,t));t+=1e3/fps;if(r)out.push(R.grade(x,r))};
 for(let i=0;i<fps;i++)f(0);for(let r=0;r<n;r++){for(let i=1;i<=go*fps;i++)f((1-Math.cos(Math.PI*i/(go*fps)))/2);for(let i=1;i<=bk*fps;i++)f((1+Math.cos(Math.PI*i/(bk*fps)))/2);for(let i=0;i<fps*.5;i++)f(0)}const e=c.end();if(e)out.push(R.grade(x,e));return out}
const lv=(r,k)=>{const c=r.ck.find(c=>c.k===k);return c&&c.l};
let r=play('squat',p=>squat(175-p*110,5+p*35));assert.equal(r.length,3);r.forEach(q=>{assert.equal(q.view,'p');assert(q.ok,JSON.stringify(q))});
assert.equal(play('squat',p=>squat(175-p*110,5+p*35),{n:8,noise:.008}).length,8,'bruit');
assert.equal(play('squat',p=>squat(175-p*110,5+p*35),{n:5,fps:8}).length,5,'téléphone lent');
r=play('squat',p=>squat(175-p*50,5+p*20));assert.equal(r.length,3);assert.equal(lv(r[0],'prof'),0);assert(!r[0].ok);
r=play('squat',p=>squat(175-p*110,5+p*65));assert.equal(lv(r[0],'buste'),0);
r=play('squat',p=>squat(175-p*110,5+p*35,p*.06));assert.equal(lv(r[0],'talons'),0);
r=play('squat',p=>squat(175-p*110,5+p*35),{go:.4});assert.equal(lv(r[0],'tempo'),0);
r=play('squat',p=>face(175-p*105,.01));assert.equal(r[0].view,'f');assert.equal(lv(r[0],'genoux'),2);assert.equal(lv(r[0],'prof'),undefined);
r=play('squat',p=>face(175-p*105,.07));assert.equal(lv(r[0],'genoux'),0);
assert.equal(play('squat',p=>squat(175-p*12,5)).length,0,'petits mouvements ignorés');
r=play('curl',p=>curl(165-p*120,0),{go:1,bk:1.5});assert.equal(r.length,3);assert(r.every(q=>q.ok),JSON.stringify(r[0]));
r=play('curl',p=>curl(165-p*120,-p*25),{go:1,bk:1.5});assert.equal(lv(r[0],'elan'),0);
r=play('curl',p=>curl(165-p*120,0,p*50),{go:1,bk:1.5});assert.equal(lv(r[0],'coude'),0);
for(const[a,b]of Object.entries({'Squat arrière':'squat','Soulevé de terre roumain aux haltères':'sdt','Pompes':'pompe','Pompes piquées':'','Tractions':'traction','Leg curl':'','Curl biceps haltères':'curl','Développé couché barre':'dc','Fentes marchées':'fente','Squats sautés':'','Tirage vertical poulie':'tirage','Dips':'dips','Dips sur banc':''}))assert.equal(R.match(a),b,a);
const s=R.summary(R.X.squat,play('squat',p=>squat(175-p*50,5+p*20)));assert.equal(s.fix[0].k,'prof');assert(s.miss.some(c=>c[0]==='genoux'));
console.log('reps : tout est bon');
