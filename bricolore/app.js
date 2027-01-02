/* BricoLore app logic: dolls (2D + 3D), patterns, remake helper, care, lore encyclopedia, shop links. */
{
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const hex=c=>/^#[0-9a-f]{6}$/i.test(c)?c:'#cccccc';
const INK='#2a1f2e';
const lum=c=>{c=hex(c);return(parseInt(c.slice(1,3),16)*.299+parseInt(c.slice(3,5),16)*.587+parseInt(c.slice(5,7),16)*.114)/255};
const mix=(a,b,t)=>{a=hex(a);b=hex(b);const p=(c,i)=>parseInt(c.slice(1+2*i,3+2*i),16);return'#'+[0,1,2].map(i=>Math.round(p(a,i)+(p(b,i)-p(a,i))*t).toString(16).padStart(2,'0')).join('')};
const shade=(c,t)=>mix(c,t<0?'#000000':'#ffffff',Math.abs(t));
const f1=n=>(+n).toFixed(1);
const toast=m=>{const t=$('#toast');t.textContent=m;t.classList.add('show');clearTimeout(toast.t);toast.t=setTimeout(()=>t.classList.remove('show'),2600)};
const say=(t,b)=>{$('#dlgT').textContent=t;$('#dlgB').textContent=b;$('#dlg').showModal()};
$('#dlgOk').addEventListener('click',()=>$('#dlg').close());
const RAINBOW=['red','orange','yellow','green','blue','indigo','violet'];

/* ---------- capabilities ---------- */
let downloads=null,sample=null,db=null,uid=null;
const cap=n=>window.claude?.use?window.claude.use(n).catch(()=>null):Promise.resolve(null);
cap('downloads').then(d=>downloads=d);
cap('sample').then(s=>sample=s);
if(window.BRICO_NATIVE){document.documentElement.classList.add('native');addEventListener('DOMContentLoaded',()=>{const m=document.getElementById('cvAiMsg');if(m)m.textContent='Pick what it is and type the sizes.'})}
Promise.all([cap('db'),cap('user')]).then(async([d,u])=>{try{if(d&&u){uid=await u.id();db=d;loadDesigns()}}catch(e){}});
async function saveFile(name,blob){
 if(!downloads){say('Saving is not available here','Open this page on claude.ai in a browser to download files.');return false}
 try{await downloads.save({filename:name,data:blob});toast('Saved '+name);return true}
 catch(e){if(e?.code==='declined')toast('Download canceled');else if(e?.code==='host_unavailable')say('Can\'t save here','Open this page in a browser or on a computer to save the file.');else say('Could not save the file',e?.message||'Try again in a moment.');return false}
}

/* ---------- routing ---------- */
const views=['design','draw','hair','music','runway','patterns','covers','remake','crafts','clay','rugs','care','lore','learn','crossroads'];
function route(){const h=location.hash.slice(1),v=views.includes(h)?h:'design';
 views.forEach(x=>$('#v-'+x).classList.toggle('show',x===v));
 const GRP={design:['design','draw','hair','music','runway'],patterns:['patterns','covers','remake'],crafts:['crafts','clay','rugs','care'],lore:['lore','learn','crossroads']},LBL={design:'Design',draw:'Draw',hair:'Hair',music:'Music',runway:'Runway',patterns:'Patterns',covers:'Home covers',remake:'Remake',crafts:'String',clay:'Clay',rugs:'Rugs',care:'Care',lore:'Lore',learn:'Learn & shop',crossroads:'Crossroads'},g=Object.keys(GRP).find(k=>GRP[k].includes(v))||'design';
 $$('#nav a').forEach(a=>{if(a.dataset.g===g)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
 const sn=$('#subnav');sn.innerHTML=GRP[g].map(x=>`<a href="#${x}"${x===v?' aria-current="page"':''}>${LBL[x]}</a>`).join('');
 if(v==='patterns'){drawPattern();measure3D()}
 if(v==='crossroads'&&window.BricoCrossroads)BricoCrossroads.show();
 if(v==='design'&&view3)design3D();window.RW&&RW.onRoute&&RW.onRoute(v)}
addEventListener('hashchange',()=>{route();scrollTo({top:0})});

/* ================= DOLLS (2D) ================= */
const BODIES={
 little:{label:'Little kid (3–5)',heads:4.6,sw:46,ww:40,hw:43,wf:.45,cf:.57,kid:1,ht:41},
 kidg:{label:'Kid, girl (6–9)',heads:5.7,sw:48,ww:37,hw:43,wf:.43,cf:.54,kid:1,fem:1,ht:50},
 kidb:{label:'Kid, boy (6–9)',heads:5.7,sw:50,ww:39,hw:41,wf:.43,cf:.54,kid:1,ht:50},
 tweeng:{label:'Tween, girl (10–13)',heads:6.7,sw:50,ww:34,hw:46,wf:.41,cf:.52,kid:1,fem:1,ht:58},
 tweenb:{label:'Tween, boy (10–13)',heads:6.7,sw:55,ww:38,hw:42,wf:.41,cf:.52,kid:1,ht:58},
 woman:{label:'Teen or woman',heads:8.1,sw:54,ww:33,hw:52,wf:.39,cf:.50,fem:1,ht:65},
 man:{label:'Teen or man',heads:8,sw:64,ww:42,hw:47,wf:.39,cf:.50,ht:70}};
const SIZESB={slim:{label:'Slim',sw:.94,ww:.9,hw:.94,lm:.9,fc:1},reg:{label:'Regular',sw:1,ww:1,hw:1,lm:1,fc:1},plus:{label:'Plus or husky (L to XL)',sw:1.1,ww:1.3,hw:1.17,lm:1.22,fc:1.05},x2:{label:'2X',sw:1.17,ww:1.55,hw:1.3,lm:1.4,fc:1.09},x3:{label:'3X',sw:1.24,ww:1.75,hw:1.4,lm:1.55,fc:1.12}};
function body(t,size,pr){const z=SIZESB[size]||SIZESB.reg,p0=typeof t==='object'?t:(BODIES[t]||BODIES.kidg),p=typeof t==='object'?p0:{...p0,sw:p0.sw*z.sw,ww:p0.ww*z.ww,hw:p0.hw*z.hw,lm:z.lm,fc:z.fc},cx=180,top=22,H=540,hd=H/p.heads,b={...p,cx,top,H,hd};
 b.hy=top+hd*.5;b.rx=hd*(p.heads<5?.42:p.kid?(p.heads<6?.39:.37):.34);b.ry=hd*.5;b.neckY=top+hd*.98;b.shY=b.neckY+hd*.2;b.chestY=b.shY+hd*.62;
 b.waistY=top+H*p.wf;b.hipY=top+H*p.cf;b.kneeY=top+H*.75;b.ankleY=top+H*.955;b.footY=top+H;
 b.lc=p.hw*.5;b.wristY=b.hipY+hd*.05;b.armX=p.sw+24;b.nw=Math.min(hd*.2,16);b.armW=Math.max(7.5,hd*(p.heads<5?.09:p.kid?.1:p.fem?.115:.14));b.hl=hd*(p.heads<5?.46:p.kid?.52:.62);
 b.armW*=p.lm||1;b.rx*=p.fc||1;b.nw*=Math.sqrt(p.lm||1);b.kneeR=Math.max(p.hw*.23,hd*.11);b.calfR=b.kneeR*1.14;b.ankR=b.kneeR*.56;b.crotchY=b.hipY+hd*.12;
 if(pr&&typeof t!=='object'){const k=n=>Math.max(.45,Math.min(2.4,+pr[n]||1));
  if(k('shoulders')!==1){b.sw*=k('shoulders');b.armX=b.sw+24}
  if(k('waist')!==1)b.ww*=k('waist');
  if(k('hips')!==1){b.hw*=k('hips');b.lc=b.hw*.5;b.kneeR=Math.max(b.hw*.23,hd*.11)*(p.lm||1);b.calfR=b.kneeR*1.14;b.ankR=b.kneeR*.56}
  const hk=k('head');if(hk!==1){const mx=Math.max(.45,(b.waistY-hd*1.05-top)/(hd*1.02));const h2=Math.min(hk,mx);b.rx*=h2;b.ry*=h2;b.hy=top+b.ry;b.neckY=b.hy+b.ry*.96;const old=b.shY;b.shY=b.neckY+hd*.2;b.chestY=Math.min(b.waistY-hd*.2,b.chestY+b.shY-old);b.nw*=Math.sqrt(h2)}
  const lk=k('legs');if(lk!==1){const L0=b.ankleY-b.hipY;let nh=b.ankleY-L0*lk;nh=Math.max(b.chestY+hd*.55,nh);const dy=nh-b.hipY;b.waistY=Math.max(b.chestY+hd*.25,b.waistY+dy);b.hipY=nh;b.crotchY=nh+hd*.12;b.kneeY=nh+(b.ankleY-nh)*.53;b.wristY=b.hipY+hd*.05}
  const ak=k('arms');if(ak!==1)b.wristY=b.shY+(b.wristY-b.shY)*ak;b.hl*=Math.sqrt(ak)}
 return b}
const SKINS=['#ffe0c7','#f6c9a0','#e0a878','#c68a5c','#9c6640','#6e452a','#4a2e1c'];
const HAIR={short:'Short',bob:'Bob',long:'Long',pony:'Ponytail',puffs:'Puffs',curly:'Curly',buzz:'Buzz cut',bald:'No hair'};
const EYES=['#5a3a22','#2e1d14','#7a6a2e','#3f7a4a','#3f6fb0','#6f7a86'];
function armPts(b,s){return [[b.cx+s*(b.sw-8),b.shY+7],[b.cx+s*b.armX,b.wristY]]}
// Catmull-Rom spline through points, as cubic Beziers
function smooth(P,closed){const n=P.length,g=i=>closed?P[(i+n)%n]:P[Math.max(0,Math.min(n-1,i))];let d=`M${f1(P[0][0])},${f1(P[0][1])}`;
 for(let i=0;i<(closed?n:n-1);i++){const p0=g(i-1),p1=g(i),p2=g(i+1),p3=g(i+2);d+=` C${f1(p1[0]+(p2[0]-p0[0])/6)},${f1(p1[1]+(p2[1]-p0[1])/6)} ${f1(p2[0]-(p3[0]-p1[0])/6)},${f1(p2[1]-(p3[1]-p1[1])/6)} ${f1(p2[0])},${f1(p2[1])}`}
 return d+(closed?'Z':'')}
// arm width profiles along the arm (t: 0 shoulder, 1 wrist), outer = away from the body, inner = toward it
const ARMO=[[0,1.18],[.08,1.24],[.2,1.08],[.36,.95],[.5,.74],[.55,.76],[.64,.9],[.78,.74],[.92,.56],[1,.55]];
const ARMI=[[0,.95],[.12,1.0],[.28,1.06],[.42,.92],[.52,.74],[.58,.8],[.66,.86],[.8,.7],[.92,.55],[1,.54]];
const LEGO=[[0,1.0],[.1,1.03],[.24,.94],[.38,.76],[.46,.6],[.5,.56],[.55,.58],[.62,.66],[.7,.64],[.82,.44],[.93,.29],[1,.28]];
const LEGI=[[0,.9],[.12,.86],[.24,.74],[.38,.6],[.46,.5],[.5,.54],[.55,.5],[.64,.56],[.74,.6],[.86,.38],[.95,.27],[1,.25]];
const prof=(P,t)=>{if(t<=P[0][0])return P[0][1];for(let i=1;i<P.length;i++)if(t<=P[i][0]){const q=(t-P[i-1][0])/(P[i][0]-P[i-1][0]),s=q*q*(3-2*q);return P[i-1][1]+(P[i][1]-P[i-1][1])*s}return P[P.length-1][1]};
const TE=.54;// elbow position along the arm
function armGeom(b){const[a,w]=armPts(b,1),W=b.armW,dx=w[0]-a[0],dy=w[1]-a[1],L=Math.hypot(dx,dy),u0=[dx/L,dy/L],n0=[-u0[1],u0[0]];
 const e=[a[0]+dx*TE-n0[0]*W*.45,a[1]+dy*TE-n0[1]*W*.45];// elbow bends slightly out
 const C=t=>t<=TE?[a[0]+(e[0]-a[0])*t/TE,a[1]+(e[1]-a[1])*t/TE]:[e[0]+(w[0]-e[0])*(t-TE)/(1-TE),e[1]+(w[1]-e[1])*(t-TE)/(1-TE)];
 const dir=t=>{const d1=[e[0]-a[0],e[1]-a[1]],d2=[w[0]-e[0],w[1]-e[1]],m=Math.max(0,Math.min(1,(t-(TE-.08))/.16)),v=[d1[0]/Math.hypot(...d1)*(1-m)+d2[0]/Math.hypot(...d2)*m,d1[1]/Math.hypot(...d1)*(1-m)+d2[1]/Math.hypot(...d2)*m],l=Math.hypot(...v);return[v[0]/l,v[1]/l]};
 const at=(t,side)=>{const c=C(t),u=dir(t),n=[-u[1],u[0]],k=prof(side>0?ARMI:ARMO,t);return[c[0]+side*n[0]*W*k-b.cx,c[1]+side*n[1]*W*k]};
 const tx=y=>{const P=[[b.shY+b.hd*.3,b.sw-5],[b.chestY,b.sw-(b.fem?5:4)],[b.waistY,b.ww],[(b.waistY+b.hipY)/2,b.ww+(b.hw-b.ww)*.74],[b.hipY,b.hw]];if(y<=P[0][0])return P[0][1];for(let i=1;i<P.length;i++)if(y<=P[i][0]){const q=(y-P[i-1][0])/(P[i][0]-P[i-1][0]);return P[i-1][1]+(P[i][1]-P[i-1][1])*q}return b.hw};
 let ts=.6;for(let t=.1;t<=.6;t+=.01){const p=at(t,1);if(p[0]-tx(p[1])>=2){ts=t;break}}
 const fu=dir(1);return{at,ts,tx,w,e,fu,W}}
function legGeom(b){const{hipY,ankleY,hw,lc}=b,T=hw*.5,Y=u=>hipY+(ankleY-hipY)*u,X=u=>lc*(1-.2*Math.min(1,u*1.7)),m=b.fem?1:1.06;
 const out=u=>[X(u)+T*prof(LEGO,u)*(u>.5&&u<.8?m:1),Y(u)],inn=u=>[X(u)-T*prof(LEGI,u)*(u>.5&&u<.8?m:1),Y(u)];return{T,X,Y,out,inn}}
function bodyPath(b){const{cx,hy,ry,hd,nw,sw,ww,hw,shY,waistY,hipY,ankleY,footY}=b,A=armGeom(b),jy=A.at(A.ts,1)[1]+hd*.06,Lg=legGeom(b),T=Lg.T;
 const outer=[.03,.1,.2,.3,.4,.5,.55,.62,.7,.8,.9,1].map(t=>A.at(t,-1)),inner=[1,.92,.82,.72,.64,.58,.52,.45,.38,.3,.22].filter(t=>t>A.ts+.03).map(t=>A.at(t,1));
 const uc=(b.crotchY-hipY)/(ankleY-hipY)+.03,ax=Lg.X(1),fy=footY-ankleY;
 const legO=[.04,.1,.18,.26,.34,.42,.48,.52,.57,.63,.7,.78,.86,.93,1].map(Lg.out),legI=[1,.93,.86,.78,.7,.63,.57,.52,.47,.4,.32,.24,.16].filter(u=>u>uc).map(Lg.inn);
 const foot=[[ax+T*.34,ankleY+fy*.3],[ax+T*.4,ankleY+fy*.78],[ax+T*.24,footY+fy*.22],[ax+T*.03,footY+fy*.45],[ax-T*.2,footY+fy*.24],[ax-T*.34,ankleY+fy*.8],[ax-T*.3,ankleY+fy*.32]];
 const R=[[nw*.58,hy+ry*.55],[nw*.62,b.neckY+hd*.06],[nw*.95,shY-hd*.07],[sw*.5,shY-hd*.035],[sw*.8,shY-hd*.005],...outer,...inner,A.at(A.ts,1),[A.tx(jy)-.5,jy],
  ...(jy<waistY-4?[[A.tx((jy+waistY)/2),(jy+waistY)/2],[ww,waistY]]:[]),[ww+(hw-ww)*.74,(waistY+hipY)/2],[hw*.995,hipY-hd*.03],...legO,...foot,...legI];
 const P=[...R.map(p=>[cx+p[0],p[1]]),[cx,b.crotchY-hd*.02],...R.slice().reverse().map(p=>[cx-p[0],p[1]])];return smooth(P,true)}
function armLine(b){const A=armGeom(b),P=[];for(let t=.08;t<=A.ts+.001;t+=.03)P.push(A.at(t,1));if(P.length<2)return'';return[1,-1].map(g=>smooth(P.map(p=>[b.cx+g*p[0],p[1]]),false)).join(' ')}
// anatomy hint lines (soft): collarbones, elbows, knees, ankles, toes
function anatomyLines(b){const{cx,hd,nw,sw,shY}=b,A=armGeom(b),Lg=legGeom(b),T=Lg.T,f=f1;let d='';
 for(const g of[-1,1]){const X=x=>cx+g*x;
  d+=`M${f(X(nw*1.05))},${f(shY+hd*.06)} Q${f(X(sw*.35))},${f(shY+hd*.01)} ${f(X(sw*.62))},${f(shY+hd*.035)} `;
  const e=A.at(TE+.01,1);d+=`M${f(X(e[0]+A.W*.1))},${f(e[1]-A.W*.2)} q${f(-g*A.W*.25)},${f(A.W*.3)} ${f(-g*A.W*.05)},${f(A.W*.6)} `;
  const ku=.5,kx=Lg.X(ku),ky=Lg.Y(ku);d+=`M${f(X(kx-T*.32))},${f(ky-T*.08)} Q${f(X(kx))},${f(ky+T*.28)} ${f(X(kx+T*.3))},${f(ky-T*.06)} M${f(X(kx-T*.22))},${f(ky-T*.42)} Q${f(X(kx))},${f(ky-T*.58)} ${f(X(kx+T*.22))},${f(ky-T*.4)} `;
  const ax=Lg.X(1),ay=Lg.Y(1);d+=`M${f(X(ax+T*.36))},${f(ay-T*.1)} q${f(g*T*.08)},${f(T*.12)} 0,${f(T*.24)} `;
  const fy=b.footY;d+=`M${f(X(ax-T*.12))},${f(fy+.5)} l0,${f(-T*.18)} M${f(X(ax+T*.1))},${f(fy+.5)} l0,${f(-T*.16)} `}
 return d}
function handSVG(b,g,fill,s,sl){const A=armGeom(b),L=b.hl*.86,W=L*.22,q=-g,ang=Math.atan2(A.fu[1],A.fu[0])*180/Math.PI-90,wp=[b.cx+g*(A.w[0]-b.cx),A.w[1]];
 wr=b.armW*.52,P=[[-wr,-wr*1.2],[-wr*1.02,0],[-.66*W,.26*L],[-.58*W,.62*L],[-.38*W,.93*L],[-.05*W,L],[.3*W,.96*L],[.5*W,.72*L],[.6*W,.52*L],[.8*W,.42*L],[.74*W,.24*L],[wr*1.05,.06*L],[wr,-wr*1.2]].map(p=>[p[0]*q,p[1]]);
 const fl=`M${f1(-.22*W*q)},${f1(.52*L)} L${f1(-.2*W*q)},${f1(.9*L)} M${f1(.1*W*q)},${f1(.55*L)} L${f1(.12*W*q)},${f1(.93*L)} M${f1(.5*W*q)},${f1(.22*L)} Q${f1(.52*W*q)},${f1(.38*L)} ${f1(.62*W*q)},${f1(.46*L)}`;
 // the hand belongs to the arm, so mirror the arm geometry for the left side
 const ang2=g>0?ang:-ang;return`<g transform="translate(${f1(wp[0])},${f1(wp[1])}) rotate(${f1(ang2)})"><path d="${smooth(P,true)}" fill="${fill}" ${s}/></g>`}
// base clothes for every doll, clipped to the body outline: a plain crew-neck T-shirt and knee-length shorts (kid-safe)
function baseClothes(b,pre,sl,plain,items){const its=(items||[]).filter(i=>Math.abs(i.dx||0)<8&&Math.abs(i.dy||0)<8).map(i=>i.t),noSleeve=its.some(t=>G[t]&&G[t].tabs==='top'&&t!=='tie'&&t!=='apron'),noShorts=its.some(t=>t==='shorts'||t==='pants');const{cx,hd,nw,sw,shY,waistY,hipY,hw,crotchY}=b,A=armGeom(b),f=f1,cid=pre+'bc',c=plain?'#fff':'#f6f2ec',c2=plain?'#fff':'#dfe6ee';
 const arm=g=>{const pts=[];for(let t=.12;t<=A.ts+.001;t+=.04){const p=A.at(t,1);pts.push(`${f(cx+g*(p[0]-1.5))},${f(p[1])}`)}return pts};
 const strap=nw+hd*.06,neckD=hd*.08,jy=A.at(A.ts,1)[1]+hd*.04;
 const side=(g,y0,y1)=>{const o=[];for(let k=0;k<=6;k++){const y=y0+(y1-y0)*k/6;o.push(`${f(cx+g*(A.tx(y)+1.5))},${f(y)}`)}return o};
 const top=(g,yEnd)=>[`${f(cx+g*(strap+hd*.09))},${f(shY-hd*.05)}`,`${f(cx+g*(sw*.75))},${f(shY-hd*.14)}`,`${f(cx+g*(sw+hd*.35))},${f(shY-hd*.1)}`,...arm(g),...side(g,jy,yEnd)];
 const neck=`M${f(cx-strap)},${f(shY-hd*.06)} Q${f(cx)},${f(shY-hd*.06+neckD*2)} ${f(cx+strap)},${f(shY-hd*.06)}`;
 const hem=hipY-hd*.02,L=top(1,hem),Rr=top(-1,hem).reverse(),shape=`${neck} L${L.join(' L')} Q${f(cx)},${f(hem+hd*.03)} ${Rr.join(' L')} Z`;
 /* knee-length shorts: a wide panel, the body outline cuts it into two legs */
 const W=hw+2,kn=b.kneeY-hd*.02;
 const shorts=`<path d="M${f(cx-W)},${f(waistY)} L${f(cx+W)},${f(waistY)} L${f(cx+W)},${f(kn)} L${f(cx-W)},${f(kn)}Z" fill="${c2}"/><path d="M${f(cx-W)},${f(kn)} L${f(cx+W)},${f(kn)}" stroke="${sl}" stroke-width="1.6"/>`;
 /* short sleeves over the top of each arm */
 const sleeves=[-1,1].map(g=>{const[a,w]=armPts(b,g),t=.36,e=[a[0]+(w[0]-a[0])*t,a[1]+(w[1]-a[1])*t],dx=w[0]-a[0],dy=w[1]-a[1],m=Math.hypot(dx,dy),nx=-dy/m,ny=dx/m,R=b.armW*1.6;
  return`<path d="M${f(a[0]-dx/m*hd*.1)},${f(a[1]-dy/m*hd*.1)} L${f(e[0])},${f(e[1])}" stroke="${c}" stroke-width="${f(R*2)}" stroke-linecap="butt"/><path d="M${f(e[0]-nx*R)},${f(e[1]-ny*R)} L${f(e[0]+nx*R)},${f(e[1]+ny*R)}" stroke="${sl}" stroke-width="1.4"/>`}).join('');
 const seam=noSleeve?'':[-1,1].map(g=>`<path d="M${arm(g).join(' L')}" fill="none" stroke="${sl}" stroke-width="1" opacity=".35" stroke-linecap="round"/>`).join('');
 return`<path d="${armLine(b)}" fill="none" stroke="${sl}" stroke-width="1.3" opacity=".55"/><defs><clipPath id="${cid}"><path d="${bodyPath(b)}"/></clipPath></defs><g clip-path="url(#${cid})">${noShorts?'':shorts}<path d="${shape}" fill="${c}" stroke="${sl}" stroke-width="1.2" stroke-linejoin="round"/>${noSleeve?'':sleeves}${seam}</g>`}
function armPath(b,s){const[a,w]=armPts(b,s),dx=w[0]-a[0],dy=w[1]-a[1],L=Math.hypot(dx,dy),u=[dx/L,dy/L],n=[-u[1],u[0]],W=b.armW;
 const prof=[[0,1.12],[.12,1.08],[.3,.95],[.46,.8],[.58,.86],[.8,.72],[.96,.6],[1,.58]],at=(t,k)=>[a[0]+u[0]*t*L+n[0]*k,a[1]+u[1]*t*L+n[1]*k];
 const P=[[a[0]-u[0]*W*.7,a[1]-u[1]*W*.7],...prof.map(([t,k])=>at(t,W*k)),...prof.slice().reverse().map(([t,k])=>at(t,-W*k))];return{d:smooth(P,true),w,u,W}}
function hairBack(b,st,c,line){const{cx,hy,rx,ry,hd,shY}=b,f=f1,s=`stroke="${line}" stroke-width="1.4" stroke-linejoin="round"`;
 const str=a=>a.map(p=>`<path d="${p}" fill="none" stroke="${line}" stroke-width="1" opacity=".35" stroke-linecap="round"/>`).join('');
 if(st==='long'){const y2=shY+hd*1.05,W=1.5,tips=[-1.38,-1.0,-.6,-.2,.2,.6,1.0,1.38];
  // full, flowing back hair: volume at the crown, wide at the cheeks, tapered lock tips past the shoulders
  let bot='';for(let i=tips.length-1;i>=0;i--){const x=tips[i],dy=(i%2?.1:0)+Math.abs(x)*-.08;bot+=` Q${f(cx+rx*(x+.2))},${f(y2-hd*.22)} ${f(cx+rx*x)},${f(y2+hd*dy)}`}
  return`<path d="M${f(cx)},${f(hy-ry*1.24)} C${f(cx+rx*1.4)},${f(hy-ry*1.2)} ${f(cx+rx*W)},${f(hy-ry*.1)} ${f(cx+rx*1.42)},${f(hy+ry*.7)} C${f(cx+rx*1.35)},${f(shY+hd*.3)} ${f(cx+rx*1.75)},${f(shY+hd*.7)} ${f(cx+rx*1.38)},${f(y2)}${bot} C${f(cx-rx*1.75)},${f(shY+hd*.7)} ${f(cx-rx*1.35)},${f(shY+hd*.3)} ${f(cx-rx*1.42)},${f(hy+ry*.7)} C${f(cx-rx*W)},${f(hy-ry*.1)} ${f(cx-rx*1.4)},${f(hy-ry*1.2)} ${f(cx)},${f(hy-ry*1.24)}Z" fill="${c}" ${s}/>`}
 if(st==='bob')return`<path d="M${f(cx)},${f(hy-ry*1.13)} C${f(cx-rx*1.3)},${f(hy-ry*1.1)} ${f(cx-rx*1.32)},${f(hy+ry*.2)} ${f(cx-rx*1.2)},${f(hy+ry*.85)} Q${f(cx-rx*1.18)},${f(hy+ry*1.12)} ${f(cx-rx*.82)},${f(hy+ry*1.05)} L${f(cx+rx*.82)},${f(hy+ry*1.05)} Q${f(cx+rx*1.18)},${f(hy+ry*1.12)} ${f(cx+rx*1.2)},${f(hy+ry*.85)} C${f(cx+rx*1.32)},${f(hy+ry*.2)} ${f(cx+rx*1.3)},${f(hy-ry*1.1)} ${f(cx)},${f(hy-ry*1.13)}Z" fill="${c}" ${s}/>`;
 if(st==='pony')return`<path d="M${f(cx+rx*.55)},${f(hy-ry*.92)} C${f(cx+rx*2.1)},${f(hy-ry*1.0)} ${f(cx+rx*2.0)},${f(hy+ry*.6)} ${f(cx+rx*1.55)},${f(hy+ry*1.9)} C${f(cx+rx*1.4)},${f(hy+ry*1.2)} ${f(cx+rx*1.5)},${f(hy+ry*.3)} ${f(cx+rx*.95)},${f(hy-ry*.25)}Z" fill="${c}" ${s}/>`+str([`M${f(cx+rx*1.05)},${f(hy-ry*.7)} C${f(cx+rx*1.75)},${f(hy-ry*.5)} ${f(cx+rx*1.75)},${f(hy+ry*.5)} ${f(cx+rx*1.55)},${f(hy+ry*1.6)}`,`M${f(cx+rx*1.0)},${f(hy-ry*.55)} C${f(cx+rx*1.5)},${f(hy-ry*.2)} ${f(cx+rx*1.55)},${f(hy+ry*.6)} ${f(cx+rx*1.48)},${f(hy+ry*1.3)}`])+`<ellipse cx="${f(cx+rx*.98)}" cy="${f(hy-ry*.72)}" rx="${f(rx*.12)}" ry="${f(rx*.17)}" transform="rotate(35 ${f(cx+rx*.98)} ${f(hy-ry*.72)})" fill="#E5484D" stroke="${line}" stroke-width="1"/>`;
 if(st==='puffs')return[-1,1].map(g=>`<circle cx="${f(cx+g*rx*1.0)}" cy="${f(hy-ry*.92)}" r="${f(rx*.6)}" fill="${c}" ${s}/><path d="M${f(cx+g*rx*.75)},${f(hy-ry*1.2)} q${f(g*rx*.25)},${f(-ry*.12)} ${f(g*rx*.45)},${f(ry*.02)}" fill="none" stroke="#fff" stroke-width="${f(ry*.06)}" opacity=".25" stroke-linecap="round"/>`).join('');
 if(st==='curly'){let o='';for(let i=0;i<16;i++){const a=Math.PI*2*i/16,r=rx*1.2;o+=`<circle cx="${f(cx+Math.cos(a)*r)}" cy="${f(hy-ry*.1+Math.sin(a)*r*1.08)}" r="${f(rx*.42)}" fill="${c}" ${s}/>`}return o+`<ellipse cx="${cx}" cy="${f(hy-ry*.1)}" rx="${f(rx*1.25)}" ry="${f(rx*1.33)}" fill="${c}"/>`}
 if(st==='short')return`<ellipse cx="${cx}" cy="${f(hy-ry*.18)}" rx="${f(rx*1.07)}" ry="${f(ry*.98)}" fill="${c}" ${s}/>`;
 return''}
function hairFront(b,st,c,plain,line){if(st==='bald')return'';const{cx,hy,rx,ry}=b,f=f1,s=`stroke="${line}" stroke-width="1.4" stroke-linejoin="round"`;
 const strand=(d,o=.35)=>plain?'':`<path d="${d}" fill="none" stroke="${line}" stroke-width="1" opacity="${o}" stroke-linecap="round"/>`;
 const shine=(d)=>plain?'':`<path d="${d}" fill="none" stroke="#fff" stroke-width="${f(ry*.07)}" opacity=".25" stroke-linecap="round"/>`;
 const outer=k=>`M${f(cx-rx*1.03)},${f(hy+ry*.32)} C${f(cx-rx*1.16*k)},${f(hy-ry*.5)} ${f(cx-rx*.72*k)},${f(hy-ry*1.18*k)} ${f(cx)},${f(hy-ry*1.16*k)} C${f(cx+rx*.72*k)},${f(hy-ry*1.18*k)} ${f(cx+rx*1.16*k)},${f(hy-ry*.5)} ${f(cx+rx*1.03)},${f(hy+ry*.32)}`;
 if(st==='buzz')return`<path d="M${f(cx-rx*1.0)},${f(hy-ry*.1)} C${f(cx-rx*1.05)},${f(hy-ry*.85)} ${f(cx-rx*.6)},${f(hy-ry*1.06)} ${f(cx)},${f(hy-ry*1.05)} C${f(cx+rx*.6)},${f(hy-ry*1.06)} ${f(cx+rx*1.05)},${f(hy-ry*.85)} ${f(cx+rx*1.0)},${f(hy-ry*.1)} L${f(cx+rx*.9)},${f(hy-ry*.15)} Q${f(cx+rx*.8)},${f(hy-ry*.6)} ${f(cx)},${f(hy-ry*.66)} Q${f(cx-rx*.8)},${f(hy-ry*.6)} ${f(cx-rx*.9)},${f(hy-ry*.15)}Z" fill="${c}" opacity=".88" ${s}/>`;
 if(st==='short')return`<path d="M${f(cx-rx*1.02)},${f(hy-ry*.02)} C${f(cx-rx*1.14)},${f(hy-ry*.85)} ${f(cx-rx*.7)},${f(hy-ry*1.26)} ${f(cx-rx*.05)},${f(hy-ry*1.22)} C${f(cx+rx*.75)},${f(hy-ry*1.3)} ${f(cx+rx*1.18)},${f(hy-ry*.9)} ${f(cx+rx*1.03)},${f(hy-ry*.02)} L${f(cx+rx*.93)},${f(hy-ry*.12)} Q${f(cx+rx*.9)},${f(hy-ry*.7)} ${f(cx+rx*.45)},${f(hy-ry*.8)} C${f(cx+rx*.1)},${f(hy-ry*.66)} ${f(cx-rx*.35)},${f(hy-ry*.84)} ${f(cx-rx*.6)},${f(hy-ry*.7)} Q${f(cx-rx*.85)},${f(hy-ry*.62)} ${f(cx-rx*.93)},${f(hy-ry*.12)}Z" fill="${c}" ${s}/>`
  +strand(`M${f(cx-rx*.1)},${f(hy-ry*1.12)} Q${f(cx+rx*.3)},${f(hy-ry*.9)} ${f(cx+rx*.4)},${f(hy-ry*.72)}`)+strand(`M${f(cx-rx*.3)},${f(hy-ry*1.1)} Q${f(cx-rx*.2)},${f(hy-ry*.8)} ${f(cx-rx*.45)},${f(hy-ry*.62)}`)+shine(`M${f(cx-rx*.55)},${f(hy-ry*.95)} Q${f(cx)},${f(hy-ry*1.12)} ${f(cx+rx*.45)},${f(hy-ry*1.0)}`);
 const curly=st==='curly',center=st==='puffs'||curly;
 // side-swept fringe (or a center part for puffs and curls)
 const inner=center?`L${f(cx+rx*.97)},${f(hy+ry*.32)} C${f(cx+rx*.95)},${f(hy-ry*.4)} ${f(cx+rx*.5)},${f(hy-ry*.75)} ${f(cx)},${f(hy-ry*.72)} C${f(cx-rx*.5)},${f(hy-ry*.75)} ${f(cx-rx*.95)},${f(hy-ry*.4)} ${f(cx-rx*.97)},${f(hy+ry*.32)}Z`
  :`L${f(cx+rx*.97)},${f(hy+ry*.3)} C${f(cx+rx*.97)},${f(hy-ry*.3)} ${f(cx+rx*.7)},${f(hy-ry*.78)} ${f(cx+rx*.3)},${f(hy-ry*.8)} C${f(cx-rx*.05)},${f(hy-ry*.55)} ${f(cx-rx*.6)},${f(hy-ry*.5)} ${f(cx-rx*.82)},${f(hy-ry*.12)} Q${f(cx-rx*.92)},${f(hy+ry*.05)} ${f(cx-rx*.96)},${f(hy+ry*.32)}Z`;
 let o=`<path d="${outer(curly?1.12:st==='long'?1.1:1.04)} ${inner}" fill="${c}" ${s}/>`;
 if(center)return o+strand(`M${f(cx)},${f(hy-ry*1.12)} L${f(cx)},${f(hy-ry*.75)}`,.5)+shine(`M${f(cx-rx*.7)},${f(hy-ry*.9)} Q${f(cx-rx*.35)},${f(hy-ry*1.08)} ${f(cx-rx*.1)},${f(hy-ry*1.08)}`);
 return o+shine(`M${f(cx-rx*.62)},${f(hy-ry*.85)} Q${f(cx-rx*.2)},${f(hy-ry*1.06)} ${f(cx+rx*.15)},${f(hy-ry*1.04)}`)}
const FACES={oval:'Oval',round:'Round',heart:'Heart',square:'Square',long:'Long',diamond:'Diamond'};
function headPath(b,shape){const{cx,hy,rx,ry}=b,f=f1,man=!b.fem&&!b.kid,kid=b.kid;
 // cheekbone, jaw corner and chin (right half), mirrored
 let cb=kid?[1,.15]:[1,-.05],jw=kid?[.72,.8]:man?[.8,.74]:[.66,.78],ch=kid?.32:man?.34:.24,tp=.62;
 if(shape==='round'){cb=[1.03,cb[1]+.08];jw=[jw[0]+.12,jw[1]-.04];ch+=.14}
 if(shape==='heart'){cb=[1.02,cb[1]-.06];jw=[jw[0]-.13,jw[1]+.02];ch=Math.max(.12,ch-.12);tp=.7}
 if(shape==='square'){jw=[Math.max(jw[0],.84),jw[1]+.05];ch=Math.max(ch,.42)}
 if(shape==='long'){cb=[.94,cb[1]];jw=[jw[0]-.04,jw[1]+.06]}
 if(shape==='diamond'){cb=[1.05,cb[1]+.04];jw=[jw[0]-.1,jw[1]+.02];ch=Math.max(.14,ch-.08);tp=.42}
 const R=`C${f(cx+rx*tp)},${f(hy-ry)} ${f(cx+rx)},${f(hy-ry*.62)} ${f(cx+rx*cb[0])},${f(hy+ry*cb[1])} C${f(cx+rx)},${f(hy+ry*.35)} ${f(cx+rx*(jw[0]+.14))},${f(hy+ry*(jw[1]-.2))} ${f(cx+rx*jw[0])},${f(hy+ry*jw[1])} C${f(cx+rx*(jw[0]-.2))},${f(hy+ry*.96)} ${f(cx+rx*ch)},${f(hy+ry)} ${f(cx)},${f(hy+ry)}`;
 const L=`C${f(cx-rx*ch)},${f(hy+ry)} ${f(cx-rx*(jw[0]-.2))},${f(hy+ry*.96)} ${f(cx-rx*jw[0])},${f(hy+ry*jw[1])} C${f(cx-rx*(jw[0]+.14))},${f(hy+ry*(jw[1]-.2))} ${f(cx-rx)},${f(hy+ry*.35)} ${f(cx-rx*cb[0])},${f(hy+ry*cb[1])} C${f(cx-rx)},${f(hy-ry*.62)} ${f(cx-rx*tp)},${f(hy-ry)} ${f(cx)},${f(hy-ry)}`;
 return`M${f(cx)},${f(hy-ry)} ${R} ${L}Z`}
function face(b,d,plain,pre){const{cx,hy,rx,ry}=b,kid=b.kid,little=b.heads<5,fem=b.fem,man=!fem&&!kid,skin=hex(d.skin),f=f1,line=plain?INK:shade(skin,-.5),dark='#2a1d22',sd=plain?INK:shade(skin,-.28);
 // classic proportions: eyes on the middle line, one eye-width apart; nose ends halfway to the chin; mouth a third of the way from nose to chin
 const ey=hy+ry*(little?.16:kid?.1:.02),ew=rx*(little?.22:kid?.21:.2),eh=ew*(little?.56:kid?.5:.42),ex=ew*2,ny=hy+ry*(kid?.5:.48),my=hy+ry*(kid?.69:.68),mw=rx*(little?.26:kid?.3:fem?.36:.38);let o='';
 if(!plain)o+=[-1,1].map(g=>`<ellipse cx="${f(cx+g*rx*.55)}" cy="${f(hy+ry*.42)}" rx="${f(rx*.24)}" ry="${f(rx*.13)}" fill="url(#${pre}bl)" opacity="${man?.35:kid?.9:.7}"/>`).join('');
 // soft shading: eye sockets, side of nose, under lower lip
 if(!plain)o+=[-1,1].map(g=>`<ellipse cx="${f(cx+g*ex*.95)}" cy="${f(ey-eh*.5)}" rx="${f(ew*1.35)}" ry="${f(eh*1.6)}" fill="${sd}" opacity=".3" filter="url(#${pre}b2)"/>`).join('')+`<ellipse cx="${f(cx)}" cy="${f(my+mw*.62)}" rx="${f(mw*.5)}" ry="${f(mw*.16)}" fill="${sd}" opacity=".35" filter="url(#${pre}b1)"/>`;
 for(const g of[-1,1]){const x=cx+g*ex,xi=x-g*ew,xo=x+g*ew,id=pre+'e'+(g<0?'l':'r');
  const up=`M${f(xi)},${f(ey+eh*.15)} C${f(xi+g*ew*.35)},${f(ey-eh*1.15)} ${f(xo-g*ew*.45)},${f(ey-eh*1.2)} ${f(xo)},${f(ey-eh*.05)}`;
  const al=`${up} C${f(xo-g*ew*.35)},${f(ey+eh*.95)} ${f(xi+g*ew*.45)},${f(ey+eh*1.05)} ${f(xi)},${f(ey+eh*.15)}Z`,ir=eh*(kid?.95:.98);
  o+=`<defs><clipPath id="${id}"><path d="${al}"/></clipPath></defs><path d="${al}" fill="#f7f4ef"/>`;
  o+=`<g clip-path="url(#${id})">`+(plain?`<circle cx="${f(x)}" cy="${f(ey+eh*.1)}" r="${f(ir)}" fill="none" stroke="${INK}" stroke-width="1"/><circle cx="${f(x)}" cy="${f(ey+eh*.1)}" r="${f(ir*.42)}" fill="${INK}"/>`
   :`<circle cx="${f(x)}" cy="${f(ey+eh*.1)}" r="${f(ir)}" fill="url(#${pre}ir)"/><circle cx="${f(x)}" cy="${f(ey+eh*.1)}" r="${f(ir)}" fill="none" stroke="${dark}" stroke-width=".8" opacity=".6"/><circle cx="${f(x)}" cy="${f(ey+eh*.1)}" r="${f(ir*.42)}" fill="#120c10"/><path d="${up}" fill="none" stroke="#000" stroke-width="${f(eh*.7)}" opacity=".16"/>`)
   +`<circle cx="${f(x+ir*.32)}" cy="${f(ey-ir*.2)}" r="${f(Math.max(.9,ir*.2))}" fill="#fff" opacity=".9"/></g>`;
  o+=`<path d="${up}" fill="none" stroke="${dark}" stroke-width="${f(Math.max(1.2,eh*(fem?.42:.3)))}" stroke-linecap="round"/>`;
  if(fem)o+=`<path d="M${f(xo-g*ew*.02)},${f(ey-eh*.08)} q${f(g*ew*.18)},${f(-eh*.1)} ${f(g*ew*.26)},${f(-eh*.5)}" fill="none" stroke="${dark}" stroke-width="1.1" stroke-linecap="round"/>`;
  // lid crease and lower lid
  o+=`<path d="M${f(xi+g*ew*.15)},${f(ey-eh*.75)} C${f(xi+g*ew*.45)},${f(ey-eh*1.75)} ${f(xo-g*ew*.4)},${f(ey-eh*1.8)} ${f(xo-g*ew*.02)},${f(ey-eh*.65)}" fill="none" stroke="${line}" stroke-width="1.2" opacity=".35" ${plain?'':`filter="url(#${pre}b0)"`}/>`;
  o+=`<path d="M${f(xi+g*ew*.2)},${f(ey+eh*.8)} Q${f(x)},${f(ey+eh*1.25)} ${f(xo-g*ew*.12)},${f(ey+eh*.45)}" fill="none" stroke="${line}" stroke-width=".9" opacity=".28" ${plain?'':`filter="url(#${pre}b0)"`}/>`;
  // brow: follows the bone above the eye
  const by=ey-eh*(kid?2.4:2.9),bt=man?.55:fem?.32:.4,bc=plain?INK:shade(hex(d.hairColor),-.12);
  o+=`<path d="M${f(xi-g*ew*.12)},${f(by+eh*.55)} Q${f(xi+g*ew*.7)},${f(by-eh*.55)} ${f(xo+g*ew*.35)},${f(by+eh*.35)} Q${f(xi+g*ew*.7)},${f(by-eh*(.55-bt*1.6))} ${f(xi-g*ew*.08)},${f(by+eh*(.55+bt*1.6))}Z" fill="${bc}" opacity="${plain?1:.78}" ${plain?`stroke="${INK}" stroke-width=".8"`:`filter="url(#${pre}b0)"`}/>`;
  }
 // nose: bridge shadow, tip and nostril wings, about as wide as the space between the eyes
 const nw=ew*(kid?.85:1),nt=ny-eh*.6;
 o+=`<path d="M${f(cx+ew*.35)},${f(ey+eh*.2)} C${f(cx+ew*.42)},${f(ey+(ny-ey)*.5)} ${f(cx+nw*.55)},${f(nt-eh*.6)} ${f(cx+nw*.55)},${f(nt)}" fill="none" stroke="${sd}" stroke-width="${f(Math.max(1.6,ew*.32))}" opacity="${plain?.45:.4}" stroke-linecap="round" ${plain?'':`filter="url(#${pre}b1)"`}/>`;
 if(!plain)o+=`<ellipse cx="${f(cx)}" cy="${f(ny+eh*.32)}" rx="${f(nw*.95)}" ry="${f(eh*.32)}" fill="${sd}" opacity=".4" filter="url(#${pre}b1)"/>`+[-1,1].map(g=>`<ellipse cx="${f(cx+g*nw*.42)}" cy="${f(ny+eh*.12)}" rx="${f(nw*.2)}" ry="${f(eh*.13)}" fill="${shade(skin,-.6)}" opacity=".75" filter="url(#${pre}b0)"/>`).join('');
 o+=`<path d="M${f(cx-nw)},${f(ny-eh*.35)} C${f(cx-nw*1.05)},${f(ny+eh*.25)} ${f(cx-nw*.55)},${f(ny+eh*.45)} ${f(cx-nw*.3)},${f(ny+eh*.1)} Q${f(cx)},${f(ny+eh*.5)} ${f(cx+nw*.3)},${f(ny+eh*.1)} C${f(cx+nw*.55)},${f(ny+eh*.45)} ${f(cx+nw*1.05)},${f(ny+eh*.25)} ${f(cx+nw)},${f(ny-eh*.35)}" fill="none" stroke="${line}" stroke-width="${plain?1.1:.9}" opacity="${plain?.6:.35}" stroke-linecap="round" ${plain?'':`filter="url(#${pre}b0)"`}/>`;
 if(!plain)o+=`<ellipse cx="${f(cx+nw*.1)}" cy="${f(ny-eh*.45)}" rx="${f(nw*.3)}" ry="${f(eh*.24)}" fill="#fff" opacity=".3" filter="url(#${pre}b0)"/>`;
 // philtrum
 o+=`<path d="M${f(cx-mw*.12)},${f(ny+eh*.6)} L${f(cx-mw*.14)},${f(my-mw*.25)} M${f(cx+mw*.12)},${f(ny+eh*.6)} L${f(cx+mw*.14)},${f(my-mw*.25)}" stroke="${sd}" stroke-width="1.2" opacity=".28" ${plain?'':`filter="url(#${pre}b0)"`}/>`;
 // lips: upper thinner than lower, corners tucked
 const lip=plain?'#fff':mix(skin,'#a86460',kid?.32:.28),lo=plain?'#fff':shade(lip,.1),ll=plain?INK:shade(lip,-.3),uh=mw*(fem?.26:.2),lh=mw*(fem?.36:.3);
 o+=`<path d="M${f(cx-mw)},${f(my)} C${f(cx-mw*.6)},${f(my-uh*.35)} ${f(cx-mw*.32)},${f(my-uh*1.15)} ${f(cx)},${f(my-uh*.6)} C${f(cx+mw*.32)},${f(my-uh*1.15)} ${f(cx+mw*.6)},${f(my-uh*.35)} ${f(cx+mw)},${f(my)} Q${f(cx)},${f(my+uh*.35)} ${f(cx-mw)},${f(my)}Z" fill="${lip}" ${plain?`stroke="${ll}" stroke-width=".6"`:`filter="url(#${pre}b0)"`}/>`;
 o+=`<path d="M${f(cx-mw*.92)},${f(my+uh*.05)} C${f(cx-mw*.55)},${f(my+lh*1.25)} ${f(cx+mw*.55)},${f(my+lh*1.25)} ${f(cx+mw*.92)},${f(my+uh*.05)} Q${f(cx)},${f(my+uh*.35)} ${f(cx-mw*.92)},${f(my+uh*.05)}Z" fill="${lo}" ${plain?`stroke="${ll}" stroke-width=".6"`:`filter="url(#${pre}b0)"`}/>`;
 o+=`<path d="M${f(cx-mw*1.04)},${f(my-uh*.05)} Q${f(cx-mw*.5)},${f(my+uh*.3)} ${f(cx)},${f(my+uh*.22)} Q${f(cx+mw*.5)},${f(my+uh*.3)} ${f(cx+mw*1.04)},${f(my-uh*.05)}" fill="none" stroke="${plain?INK:shade(lip,-.55)}" stroke-width="1.1" stroke-linecap="round" ${plain?'':`opacity=".85" filter="url(#${pre}b0)"`}/>`;
 if(!plain)o+=`<ellipse cx="${f(cx+mw*.15)}" cy="${f(my+lh*.55)}" rx="${f(mw*.28)}" ry="${f(lh*.16)}" fill="#fff" opacity=".3" filter="url(#${pre}b0)"/>`;
 return o}
function hairTex(b,st,hc,mk,id,back){if(!mk||st==='bald')return'';const ds=[...mk.matchAll(/<path d="([^"]+)" fill="url/g)].map(m=>m[1]);if(!ds.length)return'';
 const{cx,hy,rx,ry,hd}=b,f=f1,lt=shade(hc,.32),dk=shade(hc,-.4);let o=`<clipPath id="${id}">${ds.map(x=>`<path d="${x}"/>`).join('')}</clipPath><g clip-path="url(#${id})">`;
 let seed=7;const rnd=()=>(seed=(seed*9301+49297)%233280)/233280;
 if(st==='curly'||st==='puffs'){for(let i=0;i<150;i++){const x=cx+(rnd()-.5)*rx*3.4,y=hy-ry*1.5+rnd()*(back?hd*2.6:ry*1.4),r=rx*(.05+rnd()*.06);o+=`<path d="M${f(x-r)},${f(y)} a${f(r)},${f(r)} 0 1 1 ${f(r*1.6)},${f(r*.6)}" fill="none" stroke="${rnd()<.5?lt:dk}" stroke-width=".7" opacity=".5"/>`}}
 else if(st==='buzz'){for(let i=0;i<220;i++){const x=cx+(rnd()-.5)*rx*2.3,y=hy-ry*1.15+rnd()*ry*.9;o+=`<circle cx="${f(x)}" cy="${f(y)}" r=".45" fill="${dk}" opacity=".5"/>`}}
 else{const top=hy-ry*1.12,part=cx+(st==='short'||st==='bob'?rx*.25:-rx*.18),bot=back?hy+hd*3:hy+ry*.6;
  for(let i=0;i<64;i++){const t=i/63,side=t<.5?-1:1,x1=cx+(t-.5)*rx*2.9,j=(rnd()-.5)*rx*.12;
   o+=`<path d="M${f(part+(t-.5)*rx*.3)},${f(top+ry*.06)} Q${f(x1+side*rx*.25+j)},${f(hy-ry*.55)} ${f(x1+j)},${f(bot)}" fill="none" stroke="${i%3?dk:lt}" stroke-width="${f(.45+rnd()*.5)}" opacity="${f(.25+rnd()*.3)}"/>`}}
 o+=`<ellipse cx="${f(cx-rx*.18)}" cy="${f(hy-ry*.78)}" rx="${f(rx*.75)}" ry="${f(ry*.16)}" fill="#fff" opacity=".2" transform="rotate(-8 ${f(cx)} ${f(hy-ry*.78)})" filter="url(#${id.slice(0,-2)}b2)"/>`;
 return o+'</g>'}
/* ---------- anime / comic style (cel shading, clean colored line art) ---------- */
function faceA(b,d,pre){const{cx,hy,rx,ry}=b,kid=b.kid,little=b.heads<5,fem=b.fem,man=!fem&&!kid,skin=hex(d.skin),f=f1,line=shade(skin,-.5),dark='#24161c',eye=hex(d.eye||EYES[0]),hc=hex(d.hairColor);
 const ey=hy+ry*(little?.2:kid?.15:.1),ew=rx*(little?.31:kid?.3:fem?.28:.22),eh=ew*(little?.92:kid?.82:fem?.74:.52),sp=ew*1.45;let o='';
 // blush
 o+=[-1,1].map(g=>`<ellipse cx="${f(cx+g*rx*.56)}" cy="${f(ey+eh*1.45+ry*.05)}" rx="${f(rx*.2)}" ry="${f(rx*.09)}" fill="#ff8597" opacity="${man?.12:kid?.42:.3}" filter="url(#${pre}b1)"/>`+(kid?[0,1,2].map(i=>`<path d="M${f(cx+g*rx*(.47+i*.07))},${f(ey+eh*1.6+ry*.07)} l${f(rx*.035)},${f(-rx*.06)}" stroke="#e0607a" stroke-width=".8" opacity=".6" stroke-linecap="round"/>`).join(''):'')).join('');
 for(const g of[-1,1]){const x=cx+g*sp,xi=x-g*ew,xo=x+g*ew,id=pre+'ea'+(g<0?'l':'r');
  const up=`M${f(xi)},${f(ey+eh*.15)} C${f(xi+g*ew*.25)},${f(ey-eh*.95)} ${f(xo-g*ew*.5)},${f(ey-eh*1.12)} ${f(xo+g*ew*.06)},${f(ey-eh*.28)}`;
  const shape=`${up} C${f(xo-g*ew*.1)},${f(ey+eh*.6)} ${f(x+g*ew*.1)},${f(ey+eh*1.0)} ${f(x-g*ew*.25)},${f(ey+eh*.95)} C${f(xi+g*ew*.2)},${f(ey+eh*.85)} ${f(xi)},${f(ey+eh*.5)} ${f(xi)},${f(ey+eh*.15)}Z`;
  const ix=x+g*ew*.04,iy=ey+eh*.12,irx=ew*(man?.5:.6),iry=eh*(man?.95:.98);
  o+=`<defs><clipPath id="${id}"><path d="${shape}"/></clipPath><linearGradient id="${id}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${shade(eye,-.6)}"/><stop offset=".55" stop-color="${eye}"/><stop offset="1" stop-color="${shade(eye,.45)}"/></linearGradient></defs>`;
  o+=`<path d="${shape}" fill="#fbfbff"/><g clip-path="url(#${id})"><ellipse cx="${f(ix)}" cy="${f(iy)}" rx="${f(irx)}" ry="${f(iry)}" fill="url(#${id}g)"/><ellipse cx="${f(ix)}" cy="${f(iy)}" rx="${f(irx)}" ry="${f(iry)}" fill="none" stroke="${shade(eye,-.65)}" stroke-width="${f(Math.max(.8,irx*.1))}"/>
<ellipse cx="${f(ix)}" cy="${f(iy+iry*.05)}" rx="${f(irx*.42)}" ry="${f(iry*.48)}" fill="${shade(eye,-.78)}"/>
<path d="M${f(ix-irx*.75)},${f(iy+iry*.35)} Q${f(ix)},${f(iy+iry*.85)} ${f(ix+irx*.75)},${f(iy+iry*.35)}" fill="none" stroke="${shade(eye,.6)}" stroke-width="${f(irx*.18)}" opacity=".5"/>
<path d="${up}" fill="none" stroke="#7b7fa6" stroke-width="${f(eh*.55)}" opacity=".35"/>
<ellipse cx="${f(ix-g*irx*.32)}" cy="${f(iy-iry*.42)}" rx="${f(irx*.3)}" ry="${f(iry*.22)}" fill="#fff"/><circle cx="${f(ix+g*irx*.38)}" cy="${f(iy+iry*.38)}" r="${f(irx*.12)}" fill="#fff" opacity=".9"/></g>`;
  // lash line: thick, tapered, flicked at the outer corner
  const lw=eh*(little?.26:kid?.24:fem?.26:.2);
  o+=`<path d="${up}" fill="none" stroke="${dark}" stroke-width="${f(lw)}" stroke-linecap="round"/>`;
  if(!man)o+=`<path d="M${f(xo-g*ew*.08)},${f(ey-eh*.5)} q${f(g*ew*.28)},${f(-eh*.05)} ${f(g*ew*.36)},${f(-eh*.42)} q${f(-g*ew*.12)},${f(eh*.32)} ${f(-g*ew*.3)},${f(eh*.62)}Z" fill="${dark}"/>`;
  o+=`<path d="M${f(xo+g*ew*.02)},${f(ey-eh*.1)} C${f(xo-g*ew*.15)},${f(ey+eh*.6)} ${f(x+g*ew*.2)},${f(ey+eh*.98)} ${f(x-g*ew*.1)},${f(ey+eh*.96)}" fill="none" stroke="${shade(skin,-.55)}" stroke-width=".9" opacity=".7" stroke-linecap="round"/>`;
  o+=`<path d="M${f(xi+g*ew*.25)},${f(ey-eh*1.0)} Q${f(x)},${f(ey-eh*1.42)} ${f(xo-g*ew*.1)},${f(ey-eh*.95)}" fill="none" stroke="${line}" stroke-width=".9" opacity=".55" stroke-linecap="round"/>`;
  // brow: a clean tapered stroke
  const by=ey-eh*(little?1.7:kid?1.85:fem?2.1:2.4)-ry*.02,bw=rx*(man?.05:fem&&!kid?.026:.032),bc=shade(hc,-.15);
  o+=`<path d="M${f(xi-g*ew*.05)},${f(by+eh*.35)} Q${f(x)},${f(by-eh*.35)} ${f(xo+g*ew*.25)},${f(by+eh*.15)}" fill="none" stroke="${bc}" stroke-width="${f(bw*2)}" stroke-linecap="round" opacity="${['long','bob','pony'].includes(d.hair)?.45:1}"/>`}
 // nose: a small line on the shadow side
 const ny=hy+ry*(little?.5:.47);
 o+=`<path d="M${f(cx+rx*.06)},${f(ny-ry*.1)} Q${f(cx+rx*.1)},${f(ny-ry*.01)} ${f(cx+rx*.015)},${f(ny+ry*.02)}" fill="none" stroke="${line}" stroke-width="1.1" stroke-linecap="round" opacity=".8"/><path d="M${f(cx+rx*.02)},${f(ny-ry*.16)} L${f(cx+rx*.085)},${f(ny-ry*.05)} L${f(cx+rx*.02)},${f(ny)}Z" fill="${shade(skin,-.22)}" opacity=".5"/>`;
 // mouth: small, close under the nose, a hint of smile
 const my=hy+ry*(little?.7:kid?.68:.67),mw=rx*(little?.17:kid?.19:fem?.2:.21),lipc=mix(skin,'#d8506a',fem?.55:.25);
 if(fem&&!kid)o+=`<path d="M${f(cx-mw)},${f(my)} Q${f(cx)},${f(my-mw*.25)} ${f(cx+mw)},${f(my)} Q${f(cx)},${f(my+mw*.55)} ${f(cx-mw)},${f(my)}Z" fill="${lipc}" opacity=".85"/>`;
 o+=`<path d="M${f(cx-mw)},${f(my)} Q${f(cx)},${f(my+mw*(kid?.35:.22))} ${f(cx+mw)},${f(my-mw*.05)}" fill="none" stroke="${shade(lipc,-.45)}" stroke-width="1.3" stroke-linecap="round"/>`;
 o+=`<path d="M${f(cx-mw*.45)},${f(my+mw*.6)} Q${f(cx)},${f(my+mw*.75)} ${f(cx+mw*.45)},${f(my+mw*.6)}" fill="none" stroke="${shade(skin,-.3)}" stroke-width="1" opacity=".5" stroke-linecap="round"/>`;
 return o}
function faceF(b,d,pre){const{cx,hy,rx,ry}=b,kid=b.kid,little=b.heads<5,fem=b.fem,man=!fem&&!kid,woman=fem&&!kid,skin=hex(d.skin),f=f1,line=shade(skin,-.45),dark='#21151a',eye=hex(d.eye||EYES[0]),hc=hex(d.hairColor),dk=Math.max(0,.45-lum(skin))>.2;
 const ES=d.eyeShape||'almond',ey=hy+ry*(little?.16:kid?.1:.04),ew=rx*(little?.25:kid?.24:man?.2:.235)*(ES==='big'?1.22:1),eh=ew*(little?.74:kid?.68:man?.45:.6)*(ES==='round'?1.35:ES==='big'?1.3:ES==='sleepy'?.72:ES==='cat'?.85:1),sp=ew*(little?1.85:1.9);let o='';
 // soft cheek color and eye-socket shadow
 o+=[-1,1].map(g=>`<ellipse cx="${f(cx+g*rx*.5)}" cy="${f(ey+eh*2.6)}" rx="${f(rx*.24)}" ry="${f(rx*.13)}" fill="#e46f82" opacity="${man?.08:kid?.24:.2}" filter="url(#${pre}b2)"/>`).join('');
 
 for(const g of[-1,1]){const x=cx+g*sp,xi=x-g*ew,xo=x+g*ew,id=pre+'ef'+(g<0?'l':'r');
  const oy=ES==='cat'?-eh*.55:-eh*.12,up=`M${f(xi)},${f(ey+eh*.12)} C${f(xi+g*ew*.35)},${f(ey-eh*(ES==='sleepy'?.5:.95))} ${f(xo-g*ew*.55)},${f(ey-eh*(ES==='sleepy'?.6:1.15))} ${f(xo)},${f(ey+oy)}`;
  const lo=`C${f(xo-g*ew*.3)},${f(ey+eh*.75)} ${f(xi+g*ew*.35)},${f(ey+eh*.85)} ${f(xi)},${f(ey+eh*.12)}`;
  const shape=`${up} ${lo}Z`,ix=x+g*ew*.03,iy=ey-eh*(ES==='sleepy'?-.2:.06),ir=eh*(man?1.0:kid?.86:.9)*(ES==='sleepy'?1.2:1);
  o+=`<defs><clipPath id="${id}"><path d="${shape}"/></clipPath><radialGradient id="${id}g" cx=".5" cy=".55" r=".55"><stop offset="0" stop-color="${shade(eye,.4)}"/><stop offset=".55" stop-color="${eye}"/><stop offset="1" stop-color="${shade(eye,-.55)}"/></radialGradient></defs>`;
  o+=`<path d="${shape}" fill="#f7f4f2"/><g clip-path="url(#${id})"><circle cx="${f(ix)}" cy="${f(iy)}" r="${f(ir)}" fill="url(#${id}g)"/><circle cx="${f(ix)}" cy="${f(iy)}" r="${f(ir)}" fill="none" stroke="${shade(eye,-.7)}" stroke-width="${f(ir*.12)}"/><circle cx="${f(ix)}" cy="${f(iy)}" r="${f(ir*.42)}" fill="#120c0c"/><path d="${up}" fill="none" stroke="#5a4048" stroke-width="${f(eh*.7)}" opacity=".28"/><circle cx="${f(ix-ir*.3)}" cy="${f(iy-ir*.32)}" r="${f(ir*.2)}" fill="#fff" opacity=".95"/></g>`;
  // upper lid line, heavier toward the outer corner, plus lashes
  const lw=eh*(man?.22:.24);
  o+=`<path d="${up}" fill="none" stroke="${dark}" stroke-width="${f(lw)}" stroke-linecap="round"/>`;
  // lower lid and crease
  o+=`<path d="M${f(xo-g*ew*.05)},${f(ey)} ${lo.replace('C','C')}" fill="none" stroke="${shade(skin,-.4)}" stroke-width=".8" opacity=".65"/>`;
  o+=`<path d="M${f(xi+g*ew*.2)},${f(ey-eh*1.05)} C${f(x-g*ew*.2)},${f(ey-eh*1.75)} ${f(xo-g*ew*.25)},${f(ey-eh*1.6)} ${f(xo+g*ew*.1)},${f(ey-eh*.75)}" fill="none" stroke="${line}" stroke-width=".9" opacity=".55" stroke-linecap="round"/>`;
  // brow: filled, tapered, arched two-thirds of the way out
  const by=ey-eh*(man?2.9:kid?2.6:2.75),bt=ew*(man?.22:kid?.15:.16),bc=shade(hc,-.12);
  o+=`<path d="M${f(xi+g*ew*.02)},${f(by+bt*1.6)} C${f(x-g*ew*.3)},${f(by-bt*.4)} ${f(x+g*ew*.35)},${f(by-bt*1.2)} ${f(xo+g*ew*.4)},${f(by+bt*1.3)} C${f(x+g*ew*.35)},${f(by+bt*.1)} ${f(x-g*ew*.3)},${f(by+bt*1.1)} ${f(xi+g*ew*.05)},${f(by+bt*2.9)}Z" fill="${bc}" opacity=".92"/>`}
 // nose: bridge shadow on the far side, tip, nostrils
 const ny=hy+ry*(little?.45:kid?.46:.47),nw=ew*(man?.62:.52);
 o+=`<path d="M${f(cx+ew*.55)},${f(ey-eh*.6)} C${f(cx+ew*.45)},${f(ey+eh*2)} ${f(cx+nw*1.1)},${f(ny-eh*1.6)} ${f(cx+nw*.95)},${f(ny-eh*.45)}" fill="none" stroke="${shade(skin,-.18)}" stroke-width="${f(ew*.3)}" opacity=".55" filter="url(#${pre}b1)"/>`;
 o+=`<ellipse cx="${f(cx)}" cy="${f(ny+eh*.55)}" rx="${f(nw*1.1)}" ry="${f(eh*.4)}" fill="${shade(skin,-.25)}" opacity=".35" filter="url(#${pre}b1)"/>`;
 o+=`<path d="M${f(cx-nw)},${f(ny-eh*.55)} Q${f(cx-nw*1.25)},${f(ny+eh*.25)} ${f(cx-nw*.45)},${f(ny+eh*.2)} M${f(cx+nw)},${f(ny-eh*.55)} Q${f(cx+nw*1.25)},${f(ny+eh*.25)} ${f(cx+nw*.45)},${f(ny+eh*.2)}" fill="none" stroke="${line}" stroke-width=".95" stroke-linecap="round" opacity=".85"/>`;
 o+=`<path d="M${f(cx-nw*.35)},${f(ny+eh*.3)} Q${f(cx)},${f(ny+eh*.5)} ${f(cx+nw*.35)},${f(ny+eh*.3)}" fill="none" stroke="${line}" stroke-width=".8" opacity=".5" stroke-linecap="round"/>`;
 // lips: Cupid's bow on top, fuller lower lip, one-third of the way from nose to chin
 const my=hy+ry*(little?.67:kid?.66:.655),mw=ew*(little?.85:kid?.9:man?1.0:1.02),lh=mw*(man?.24:kid?.3:.32);
 const lc=mix(skin,man?'#9a5450':'#b0605c',man?.35:.38),lcD=shade(lc,-.45);
 o+=`<path d="M${f(cx-mw)},${f(my)} C${f(cx-mw*.6)},${f(my-lh*.55)} ${f(cx-mw*.3)},${f(my-lh*1.15)} ${f(cx-mw*.12)},${f(my-lh)} Q${f(cx)},${f(my-lh*.65)} ${f(cx+mw*.12)},${f(my-lh)} C${f(cx+mw*.3)},${f(my-lh*1.15)} ${f(cx+mw*.6)},${f(my-lh*.55)} ${f(cx+mw)},${f(my)} Q${f(cx)},${f(my+lh*.2)} ${f(cx-mw)},${f(my)}Z" fill="${shade(lc,-.08)}"/>`;
 o+=`<path d="M${f(cx-mw)},${f(my)} Q${f(cx)},${f(my+lh*.2)} ${f(cx+mw)},${f(my)} C${f(cx+mw*.65)},${f(my+lh*1.65)} ${f(cx-mw*.65)},${f(my+lh*1.65)} ${f(cx-mw)},${f(my)}Z" fill="${lc}"/>`;
 o+=`<ellipse cx="${f(cx-mw*.12)}" cy="${f(my+lh*.75)}" rx="${f(mw*.3)}" ry="${f(lh*.22)}" fill="#fff" opacity=".15"/>`;
 o+=`<path d="M${f(cx-mw*1.04)},${f(my-lh*.05)} Q${f(cx)},${f(my+lh*.28)} ${f(cx+mw*1.04)},${f(my-lh*.05)}" fill="none" stroke="${lcD}" stroke-width="1" stroke-linecap="round"/>`;
 o+=`<ellipse cx="${f(cx)}" cy="${f(my+lh*2.3)}" rx="${f(mw*.5)}" ry="${f(lh*.45)}" fill="${shade(skin,-.22)}" opacity=".3" filter="url(#${pre}b1)"/>`;
 return o}
/* hair: clump lines + "angel ring" shine, clipped to the hair */
function hairTexA(b,st,hc,mk,id,back,pre){if(!mk||st==='bald')return'';const ds=[...mk.matchAll(/<path d="([^"]+)" fill="url/g)].map(m=>m[1]);if(!ds.length)return'';
 const{cx,hy,rx,ry,hd}=b,f=f1,dk=shade(hc,-.45),sh=shade(hc,-.25);let o=`<clipPath id="${id}">${ds.map(x=>`<path d="${x}"/>`).join('')}</clipPath><g clip-path="url(#${id})">`;
 // cel shadow on the shadow side and underneath
 o+=`<mask id="${id}m"><rect x="0" y="0" width="360" height="600" fill="#fff"/>${ds.map(x=>`<path d="${x}" transform="translate(${f(-rx*.14)},${f(-ry*.1)})" fill="#000"/>`).join('')}</mask><rect x="0" y="0" width="360" height="600" fill="${sh}" opacity=".7" mask="url(#${id}m)"/>`;
 if(st==='curly'||st==='puffs'||st==='buzz'){let seed=3;const rnd=()=>(seed=(seed*9301+49297)%233280)/233280;const n=st==='buzz'?0:70;
  for(let i=0;i<n;i++){const x=cx+(rnd()-.5)*rx*3.3,y=hy-ry*1.5+rnd()*(back?hd*2.4:ry*1.3),r=rx*(.07+rnd()*.06);o+=`<path d="M${f(x-r)},${f(y)} a${f(r)},${f(r)} 0 1 1 ${f(r*1.5)},${f(r*.8)}" fill="none" stroke="${dk}" stroke-width=".9" opacity=".55" stroke-linecap="round"/>`}}
 else{const top=hy-ry*1.12,bot=back?hy+hd*3:hy+ry*.4,n=back?9:5,lt=shade(hc,.35);
  for(let i=0;i<n;i++){const t=(i+.5)/n,side=t<.5?-1:1,x0=cx+(t-.5)*rx*.9,y0=top+ry*.3+(i%2)*ry*.12,x1=cx+(t-.5)*rx*(back?3.2:2.4),y1=bot-(i%3)*ry*.3,mx=x1+side*rx*.25,my=hy-ry*.4,w=rx*(back?.16:.1)*(1+(i%2)*.4);
   // a tapered lock: dark on the outside, a light ribbon beside it
   o+=`<path d="M${f(x0)},${f(y0)} Q${f(mx+w)},${f(my)} ${f(x1)},${f(y1)} Q${f(mx-w)},${f(my)} ${f(x0)},${f(y0)}Z" fill="${dk}" opacity=".3"/>`;
   if(i%2)o+=`<path d="M${f(x0+side*-w)},${f(y0+ry*.1)} Q${f(mx-side*w*1.6)},${f(my)} ${f(x1-side*w*1.4)},${f(y1-ry*.4)} Q${f(mx-side*w*2.2)},${f(my)} ${f(x0+side*-w)},${f(y0+ry*.1)}Z" fill="${lt}" opacity=".35"/>`;
   o+=`<path d="M${f(x0)},${f(y0)} Q${f(mx)},${f(my)} ${f(x1)},${f(y1)}" fill="none" stroke="${dk}" stroke-width=".7" opacity=".35" stroke-linecap="round"/>`}}
 // soft sheen where light hits the crown
 o+=`<path d="M${f(cx-rx*.95)},${f(hy-ry*.55)} Q${f(cx-rx*.35)},${f(hy-ry*1.02)} ${f(cx+rx*.35)},${f(hy-ry*.9)}" fill="none" stroke="#fff" stroke-width="${f(ry*.13)}" opacity="${st==='buzz'?.1:.28}" stroke-linecap="round" filter="url(#${pre}b2)"/>`;
 o+=`<path d="M${f(cx-rx*.8)},${f(hy-ry*.62)} Q${f(cx-rx*.35)},${f(hy-ry*.95)} ${f(cx+rx*.15)},${f(hy-ry*.9)}" fill="none" stroke="#fff" stroke-width="${f(ry*.03)}" opacity="${st==='buzz'?.1:.35}" stroke-linecap="round"/>`;
 return o+'</g>'}
function dollSVG(b,d,plain,pre='d'){const{cx,hy,rx,ry,hd,shY,waistY,hipY,ankleY,footY,ww,hw,lc,nw,kneeY,kneeR}=b;
 const skin=plain?'#fff':hex(d.skin),hc=plain?'#fff':hex(d.hairColor),sl=plain?INK:shade(skin,-.5),hl=plain?INK:shade(hc,-.5),s=plain?`stroke="${sl}" stroke-width="1.5" stroke-linejoin="round"`:`stroke="${shade(skin,-.45)}" stroke-width="1.1" stroke-linejoin="round"`;
 const fill=plain?'#fff':`url(#${pre}sk)`,hfill=plain?'#fff':`url(#${pre}hr)`;
 let o=plain?'':`<defs><linearGradient id="${pre}sk" x1="0" x2="1"><stop offset="0" stop-color="${shade(skin,-.1)}"/><stop offset=".12" stop-color="${skin}"/><stop offset=".5" stop-color="${shade(skin,.07)}"/><stop offset=".88" stop-color="${skin}"/><stop offset="1" stop-color="${shade(skin,-.12)}"/></linearGradient>
<radialGradient id="${pre}fc" cx=".46" cy=".36" r=".72"><stop offset="0" stop-color="${shade(skin,.1)}"/><stop offset=".65" stop-color="${skin}"/><stop offset="1" stop-color="${shade(skin,-.16)}"/></radialGradient>
<linearGradient id="${pre}hr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${shade(hc,.22)}"/><stop offset=".35" stop-color="${hc}"/><stop offset="1" stop-color="${shade(hc,-.3)}"/></linearGradient>
<radialGradient id="${pre}ir" cx=".5" cy=".42" r=".6"><stop offset="0" stop-color="${shade(hex(d.eye||EYES[0]),.35)}"/><stop offset=".7" stop-color="${hex(d.eye||EYES[0])}"/><stop offset="1" stop-color="${shade(hex(d.eye||EYES[0]),-.45)}"/></radialGradient>
<radialGradient id="${pre}bl"><stop offset="0" stop-color="#e8737f" stop-opacity=".32"/><stop offset="1" stop-color="#e8737f" stop-opacity="0"/></radialGradient>
<filter id="${pre}b0" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="${f1(Math.max(.25,hd*.005))}"/></filter>
<filter id="${pre}b1" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="${f1(Math.max(.5,hd*.013))}"/></filter>
<filter id="${pre}b2" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="${f1(hd*.035)}"/></filter>
<filter id="${pre}b3" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="${f1(hd*.07)}"/></filter>
<filter id="${pre}tx" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="4"/><feColorMatrix values="0 0 0 0 .5  0 0 0 0 .35  0 0 0 0 .3  0 0 0 .06 0"/><feComposite in2="SourceGraphic" operator="in"/></filter></defs>`;
 const cov=pre.startsWith('pd')?0:Math.max(0,...(d.items||[]).map(i=>G[i.t]?.cover||0));
 const thin=m=>plain?m:m.replaceAll(`stroke="${hl}" stroke-width="1.4"`,`stroke="${hl}" stroke-width="1.1"`).replace(/<path d="[^"]+" fill="none" stroke="[^"]+" stroke-width="[^"]+" opacity="\.(25|35|5)" stroke-linecap="round"\/>/g,'');
 if(cov<2){const hb=thin(hairBack(b,d.hair,hfill,hl));o+=hb;if(!plain)o+=hairTexA(b,d.hair,hc,hb,pre+'hb',true,pre)}
 for(const g of[-1,1])o+=handSVG(b,g,fill,s,sl);
 o+=`<path d="${bodyPath(b)}" fill="${fill}" ${s}/>`;
 if(!plain)o+=`<clipPath id="${pre}bc"><path d="${bodyPath(b)}"/></clipPath><mask id="${pre}bm"><rect width="360" height="600" fill="#fff"/><path d="${bodyPath(b)}" transform="translate(${f1(-hd*.045)},${f1(-hd*.01)})" fill="#000"/></mask><g clip-path="url(#${pre}bc)"><rect width="360" height="600" fill="${shade(skin,-.1)}" mask="url(#${pre}bm)"/></g>`;
 if(!plain){const sd=shade(skin,-.32);
  o+=`<path d="${anatomyLines(b)}" fill="none" stroke="${shade(skin,-.4)}" stroke-width="1" opacity=".22" stroke-linecap="round"/>`;
  o+=`<g clip-path="url(#${pre}bc)"><path d="${headPath(b,d.face)}" transform="translate(0,${f1(ry*.12)})" fill="${shade(skin,-.14)}" filter="url(#${pre}b1)"/></g>`}
 if(!plain){const A=armGeom(b),lk=lum(skin),pk=lk<.45?shade(skin,.12):'#e48a8f',po=lk<.45?.5:1;
  o+=[-1,1].map(g=>`<ellipse cx="${f1(cx+g*lc)}" cy="${f1(kneeY)}" rx="${f1(kneeR*1.1)}" ry="${f1(kneeR*1.4)}" fill="${pk}" opacity="${f1(.28*po)}" filter="url(#${pre}b2)"/><ellipse cx="${f1(cx+g*(A.e[0]-cx))}" cy="${f1(A.e[1])}" rx="${f1(b.armW*.9)}" ry="${f1(b.armW*1.4)}" fill="${pk}" opacity="${f1(.25*po)}" filter="url(#${pre}b2)"/><path d="M${f1(cx+g*nw*.6)},${f1(shY+hd*.07)} Q${f1(cx+g*(nw+b.sw*.3))},${f1(shY+hd*.03)} ${f1(cx+g*b.sw*.62)},${f1(shY+hd*.06)}" fill="none" stroke="${shade(skin,-.3)}" stroke-width="1" opacity=".45" stroke-linecap="round"/>`).join('')}
 // fitted base clothes
 o+=baseClothes(b,pre,plain?sl:shade(skin,-.15),plain,d.items);
 // head
 for(const g of[-1,1])o+=`<path d="M${f1(cx+g*rx*.95)},${f1(hy-ry*.12)} C${f1(cx+g*rx*1.22)},${f1(hy-ry*.2)} ${f1(cx+g*rx*1.2)},${f1(hy+ry*.4)} ${f1(cx+g*rx*.93)},${f1(hy+ry*.48)} Z" fill="${fill}" ${s}/><path d="M${f1(cx+g*rx*1.0)},${f1(hy-ry*.02)} q${f1(g*rx*.1)},${f1(ry*.12)} 0,${f1(ry*.32)}" fill="none" stroke="${sl}" stroke-width="1" opacity=".5"/>`;
 o+=`<path d="${headPath(b,d.face)}" fill="${plain?'#fff':`url(#${pre}fc)`}" ${s}/>`;
 if(!plain)o+=`<clipPath id="${pre}hc"><path d="${headPath(b,d.face)}"/></clipPath><mask id="${pre}hm"><rect width="360" height="600" fill="#fff"/><path d="${headPath(b,d.face)}" transform="translate(${f1(-rx*.16)},${f1(-ry*.04)})" fill="#000"/></mask><g clip-path="url(#${pre}hc)"><rect width="360" height="600" fill="${shade(skin,-.16)}" mask="url(#${pre}hm)"/>${cov?'':(()=>{const hf=hairFront(b,d.hair,'#000',false,'none'),m=hf.match(/<path d="([^"]+)" fill="#000"/);return m?`<path d="${m[1]}" transform="translate(${f1(rx*.04)},${f1(ry*.1)})" fill="${shade(skin,-.2)}"/>`:''})()}</g>`;
 if(!cov){const hf=thin(hairFront(b,d.hair,hfill,plain,hl));o+=hf;if(!plain){o+=hairTexA(b,d.hair,hc,hf,pre+'hf',false,pre)}}
 o+=plain?face(b,d,plain,pre):faceF(b,d,pre);
 return o}

function glassesP(b,dark){const{cx,hy,rx,ry,kid}=b,little=b.heads<5,f=f1,ey=hy+ry*(little?.16:kid?.1:.02),ew=rx*(little?.22:kid?.21:.2),ex=ew*2,R=ew*1.25,t=2.2;let d='';
 for(const g of[-1,1]){const x=cx+g*ex;d+=`M${f(x+R)},${f(ey)} a${f(R)},${f(R*.85)} 0 1 0 ${f(-2*R)},0 a${f(R)},${f(R*.85)} 0 1 0 ${f(2*R)},0Z `;if(!dark)d+=`M${f(x+R-t)},${f(ey)} a${f(R-t)},${f(R*.85-t)} 0 1 0 ${f(-2*(R-t))},0 a${f(R-t)},${f(R*.85-t)} 0 1 0 ${f(2*(R-t))},0Z `;
  d+=`M${f(cx+g*(ex+R*.95))},${f(ey-R*.35)} L${f(cx+g*rx*1.02)},${f(ey-R*.45)} L${f(cx+g*rx*1.02)},${f(ey-R*.45+2)} L${f(cx+g*(ex+R*.95))},${f(ey-R*.35+2)}Z `}
 const bx=ex-R*.95;d+=`M${f(cx-bx)},${f(ey-R*.3)} Q${f(cx)},${f(ey-R*.6)} ${f(cx+bx)},${f(ey-R*.3)} L${f(cx+bx)},${f(ey-R*.3+2)} Q${f(cx)},${f(ey-R*.6+2)} ${f(cx-bx)},${f(ey-R*.3+2)}Z`;
 return{d,deco:dark?[-1,1].map(g=>{const x=cx+g*ex;return`M${f(x-R*.5)},${f(ey-R*.2)} L${f(x-R*.1)},${f(ey-R*.55)}`}).join(' '):''}}
function geleRaw(b){return G.geleX.make(b)}
/* ---------- garment shapes ---------- */
function torso(b,hemY,hemHalf,nd,p=4,tank){const{cx,shY,chestY,waistY,hipY,sw,ww,hw,nw}=b,f=f1;
 const hipPt=hemY>hipY+4?` L${f(cx-hw-p)},${f(hipY)}`:'',hipPtR=hemY>hipY+4?` L${f(cx+hw+p)},${f(hipY)}`:'';
 if(tank){const st=nw+5;return`M${f(cx-st)},${f(shY-3)} L${f(cx-st-8)},${f(shY-2)} Q${f(cx-sw+8)},${f(chestY-8)} ${f(cx-sw+3-p)},${f(chestY+2)} L${f(cx-ww-p)},${f(waistY)}${hipPt} L${f(cx-hemHalf)},${f(hemY)} Q${f(cx)},${f(hemY+5)} ${f(cx+hemHalf)},${f(hemY)}${hipPtR} L${f(cx+ww+p)},${f(waistY)} L${f(cx+sw-3+p)},${f(chestY+2)} Q${f(cx+sw-8)},${f(chestY-8)} ${f(cx+st+8)},${f(shY-2)} L${f(cx+st)},${f(shY-3)} Q${f(cx)},${f(shY-3+nd*2)} ${f(cx-st)},${f(shY-3)}Z`}
 return`M${f(cx-nw-2)},${f(shY-3)} L${f(cx-sw-p)},${f(shY+3)} L${f(cx-sw+2-p*.5)},${f(chestY)} L${f(cx-ww-p)},${f(waistY)}${hipPt} L${f(cx-hemHalf)},${f(hemY)} Q${f(cx)},${f(hemY+6)} ${f(cx+hemHalf)},${f(hemY)}${hipPtR} L${f(cx+ww+p)},${f(waistY)} L${f(cx+sw-2+p*.5)},${f(chestY)} L${f(cx+sw+p)},${f(shY+3)} L${f(cx+nw+2)},${f(shY-3)} Q${f(cx)},${f(shY-3+nd*2)} ${f(cx-nw-2)},${f(shY-3)}Z`}
function sleeves(b,t,extra){let o='';for(const s of[-1,1]){const[a,w]=armPts(b,s),dx=w[0]-a[0],dy=w[1]-a[1],L=Math.hypot(dx,dy),nx=-dy/L,ny=dx/L,W=b.armW+extra,
 A=[a[0]-s*4,a[1]-6],P=[a[0]+dx*t,a[1]+dy*t],W2=W*(t>.6?.85:1);
 o+=` M${f1(A[0]+nx*W*1.2)},${f1(A[1]+ny*W*1.2)} L${f1(P[0]+nx*W2)},${f1(P[1]+ny*W2)} L${f1(P[0]-nx*W2)},${f1(P[1]-ny*W2)} L${f1(A[0]-nx*W*1.2)},${f1(A[1]-ny*W*1.2)}Z`}return o}
function pants(b,yEnd,k){const{cx,waistY,hipY,ww,hw,lc,ankleY}=b,t=Math.max(0,(yEnd-hipY)/(ankleY-hipY)),o=hw+(lc+9-hw)*t+5*k,i=Math.max(1.5,(lc-15)*t-4*k),f=f1;
 return`M${f(cx-ww-4*k)},${f(waistY-3*k)} L${f(cx-hw-5*k)},${f(hipY)} L${f(cx-o)},${f(yEnd)} L${f(cx-i)},${f(yEnd)} L${f(cx)},${f(Math.min(hipY+10,yEnd-2))} L${f(cx+i)},${f(yEnd)} L${f(cx+o)},${f(yEnd)} L${f(cx+hw+5*k)},${f(hipY)} L${f(cx+ww+4*k)},${f(waistY-3*k)}Z`}
function puffs(b){let o='';for(const s of[-1,1]){const[a,w]=armPts(b,s),dx=w[0]-a[0],dy=w[1]-a[1],c=[a[0]+dx*.1,a[1]+dy*.1],R=b.armW*1.75,f=f1;
 o+=` M${f(c[0]-R)},${f(c[1])} C${f(c[0]-R)},${f(c[1]+R*.9)} ${f(c[0]+R)},${f(c[1]+R*.9)} ${f(c[0]+R)},${f(c[1])} C${f(c[0]+R)},${f(c[1]-R*1.25)} ${f(c[0]-R)},${f(c[1]-R*1.25)} ${f(c[0]-R)},${f(c[1])}Z`}return o}
function skirtP(b,hemY,hemHalf){const{cx,waistY,hipY,ww,hw}=b;return`M${cx-ww-4},${waistY-3} L${cx-hw-6},${hipY} L${cx-hemHalf},${hemY} Q${cx},${hemY+10} ${cx+hemHalf},${hemY} L${cx+hw+6},${hipY} L${cx+ww+4},${waistY-3}Z`}
function carShape(b,kind){const{cx,shY,chestY,waistY,hipY,kneeY,sw,hw,hd,nw}=b,f=f1,W=Math.max(sw,hw)+hd*.25,C=(x,y,r)=>`M${f(x+r)},${f(y)} a${f(r)},${f(r)} 0 1 0 ${f(-2*r)},0 a${f(r)},${f(r)} 0 1 0 ${f(2*r)},0Z `,
 box=(x0,y0,x1,y1,r)=>`M${f(x0)},${f(y1)} L${f(x0)},${f(y0+r)} Q${f(x0)},${f(y0)} ${f(x0+r)},${f(y0)} L${f(x1-r)},${f(y0)} Q${f(x1)},${f(y0)} ${f(x1)},${f(y0+r)} L${f(x1)},${f(y1)}Z `,
 rect=(x,y,w,h)=>`M${f(x)},${f(y)} h${f(w)} v${f(h)} h${f(-w)}Z `;
 const L=W*(kind==='bus'?1.5:kind==='fire'?1.6:1.45),top=kind==='bus'?chestY-hd*.05:waistY-hd*.2,bot=kneeY-hd*.02,R=hd*(kind==='bus'?.36:.34),wx=L-R*1.35;
 // shoulder straps hold the box up
 const straps=[-1,1].map(g=>rect(cx+g*(nw+5)-3,shY-2,6,top-shY+4)).join('');
 const wheels=[C(cx-wx,bot,R)+C(cx+wx,bot,R),'#1E1B2E'],hubs=[C(cx-wx,bot,R*.45)+C(cx+wx,bot,R*.45),'#C9CED6'];
 if(kind==='bus'){const wt=top+hd*.18,wh=hd*.55,n=4,gap=hd*.12,ww=(2*L-hd*.9-gap*(n-1))/n;let win='';for(let i=0;i<n;i++)win+=rect(cx-L+hd*.25+i*(ww+gap),wt,ww,wh);
  return{d:straps+box(cx-L,top,cx+L,bot,hd*.3),fills:[[win,'#BFE3F5'],[rect(cx-L,wt+wh+hd*.18,2*L,hd*.1),'#1E1B2E'],[C(cx+L-hd*.18,bot-hd*.4,hd*.11),'#FFF3B0'],[rect(cx-L-hd*.08,bot-hd*.22,2*L+hd*.16,hd*.12),'#55505E'],wheels,hubs,[`M${f(cx-L+hd*.1)},${f(top+hd*.05)} h${f(hd*.18)} v${f(hd*.1)} h${f(-hd*.18)}Z M${f(cx+L-hd*.28)},${f(top+hd*.05)} h${f(hd*.18)} v${f(hd*.1)} h${f(-hd*.18)}Z`,'#E5484D']],deco:`M${f(cx-L)},${f(wt+wh+hd*.38)} H${f(cx+L)}`}}
 if(kind==='train'){const ct=chestY-hd*.35,cab=cx-L*.25,bt=top+hd*.1,st=cx+L*.55,cw=[C(cx-wx,bot,R)+C(cx-wx*.05,bot,R*.85)+C(cx+wx,bot,R*.85),'#D62D3A'];
  return{d:straps+box(cx-L,ct,cab,bot,hd*.12)+box(cab-2,bt,cx+L*.92,bot,hd*.35)+`M${f(st-hd*.16)},${f(bt+2)} L${f(st-hd*.12)},${f(bt-hd*.45)} L${f(st-hd*.26)},${f(bt-hd*.62)} h${f(hd*.52)} L${f(st+hd*.12)},${f(bt-hd*.45)} L${f(st+hd*.16)},${f(bt+2)}Z`+`M${f(cx-L-hd*.12)},${f(ct)} h${f(L*.75+hd*.24)} v${f(-hd*.14)} h${f(-(L*.75+hd*.24))}Z`,
   fills:[[rect(cx-L+hd*.15,ct+hd*.18,L*.75-hd*.3,hd*.45),'#BFE3F5'],[`M${f(cx+L*.92)},${f(bot-hd*.5)} L${f(cx+L*1.12)},${f(bot+hd*.05)} L${f(cx+L*.92)},${f(bot+hd*.05)}Z`,'#55505E'],[C(cx+L*.92,bt+hd*.35,hd*.13),'#FFF3B0'],[rect(cab,bt+hd*.42,cx+L*.92-cab,hd*.08)+rect(cab,bt+hd*.72,cx+L*.92-cab,hd*.08),'#E8B931'],cw,[C(cx-wx,bot,R*.4)+C(cx-wx*.05,bot,R*.35)+C(cx+wx,bot,R*.35),'#E8B931']],deco:`M${f(cx-wx)},${f(bot)} L${f(cx+wx)},${f(bot)}`}}
 if(kind==='fire'){const lt=top-hd*.32;let rungs='';for(let i=0;i<=8;i++)rungs+=`M${f(cx-L*.85+i*L*1.1/8)},${f(lt)} v${f(hd*.16)} `;
  return{d:straps+box(cx-L,top,cx+L,bot,hd*.2),fills:[[rect(cx-L*.85,lt,L*1.1,hd*.05)+rect(cx-L*.85,lt+hd*.14,L*1.1,hd*.05)+rect(cx-L*.75,lt+hd*.18,hd*.06,top-lt-hd*.18)+rect(cx+L*.1,lt+hd*.18,hd*.06,top-lt-hd*.18),'#E9EEF3'],[`M${f(cx+L*.45)},${f(top+hd*.1)} h${f(L*.45)} v${f(hd*.42)} h${f(-L*.45)}Z`,'#BFE3F5'],[rect(cx-L,top+hd*.72,2*L,hd*.12),'#ffffff'],[rect(cx+L*.6,top-hd*.14,hd*.3,hd*.14),'#5AB0FF'],[C(cx+L-hd*.14,bot-hd*.35,hd*.1),'#FFF3B0'],[C(cx-L*.3,top+hd*.38,hd*.2),'#E8B931'],wheels,hubs],deco:rungs}}
 // race car (default)
 const ws=`M${f(cx+W*.15)},${f(top+2)} L${f(cx+W*.4)},${f(top-hd*.5)} L${f(cx+W*.62)},${f(top-hd*.5)} L${f(cx+W*.95)},${f(top+2)}Z`;
 return{d:straps+`M${f(cx-L)},${f(bot)} L${f(cx-L)},${f(top+hd*.05)} L${f(cx-L+hd*.28)},${f(top-hd*.18)} L${f(cx-L+hd*.4)},${f(top+hd*.02)} L${f(cx+L*.55)},${f(top+hd*.02)} Q${f(cx+L)},${f(top+hd*.08)} ${f(cx+L)},${f(top+hd*.45)} L${f(cx+L)},${f(bot)}Z`,
  fills:[[ws,'rgba(190,225,255,.6)'],[rect(cx-L,top+hd*.32,2*L,hd*.12),'#ffffff'],[C(cx-W*.35,top+hd*.62,hd*.22),'#ffffff'],[C(cx+L-hd*.12,top+hd*.35,hd*.09),'#FFF3B0'],[C(cx-L+hd*.08,top+hd*.25,hd*.07),'#E5484D'],wheels,hubs],deco:`M${f(cx-W*.35)},${f(top+hd*.5)} v${f(hd*.24)} M${f(cx-W*.42)},${f(top+hd*.55)} l${f(hd*.07)},${f(-hd*.06)}`}}
const G={
 tee:{label:'T-shirt',z:3,tabs:'top',make:b=>({d:torso(b,b.waistY+b.hd*.45,b.hw+5,10)+sleeves(b,.3,4)})},
 longtee:{label:'Long sleeves',z:3,tabs:'top',make:b=>({d:torso(b,b.waistY+b.hd*.45,b.hw+5,10)+sleeves(b,.96,3)})},
 tank:{label:'Tank top',z:3,tabs:'top',make:b=>({d:torso(b,b.waistY+b.hd*.4,b.hw+4,14,4,true)})},
 tunic:{label:'Tunic',z:3,tabs:'top',make:b=>{const hem=b.hipY+(b.kneeY-b.hipY)*.5,f=f1;return{d:torso(b,hem,b.hw+12,14)+sleeves(b,.96,4),deco:`M${f(b.cx-b.ww-5)},${f(b.waistY)} Q${f(b.cx)},${f(b.waistY+5)} ${f(b.cx+b.ww+5)},${f(b.waistY)} M${f(b.cx-b.ww-5)},${f(b.waistY+5)} Q${f(b.cx)},${f(b.waistY+10)} ${f(b.cx+b.ww+5)},${f(b.waistY+5)} M${f(b.cx)},${f(b.shY+11)} L${f(b.cx)},${f(b.chestY+6)} M${f(b.cx-b.hw-10)},${f(hem-8)} Q${f(b.cx)},${f(hem-2)} ${f(b.cx+b.hw+10)},${f(hem-8)}`}}},
 dress:{label:'Dress',z:3,tabs:'top',make:b=>({d:torso(b,b.waistY+3,b.ww+4,12)+skirtP(b,b.kneeY-2,b.hw+44)+puffs(b),deco:`M${b.cx-b.ww-4},${b.waistY} Q${b.cx},${b.waistY+5} ${b.cx+b.ww+4},${b.waistY}`})},
 skirt:{label:'Skirt',z:2,tabs:'bottom',make:b=>({d:skirtP(b,b.hipY+(b.kneeY-b.hipY)*.6,b.hw+24),deco:`M${b.cx-b.ww-4},${b.waistY+5} L${b.cx+b.ww+4},${b.waistY+5}`})},
 maxi:{label:'Long skirt',z:2,tabs:'bottom',make:b=>({d:skirtP(b,b.ankleY-6,b.hw+44),deco:`M${b.cx-b.ww-4},${b.waistY+5} L${b.cx+b.ww+4},${b.waistY+5}`})},
 pants:{label:'Pants',z:2,tabs:'bottom',make:b=>({d:pants(b,b.ankleY+2,1),deco:`M${b.cx-b.ww-4},${b.waistY+5} L${b.cx+b.ww+4},${b.waistY+5} M${b.cx},${b.waistY+5} L${b.cx},${b.hipY}`})},
 shorts:{label:'Shorts',z:2,tabs:'bottom',make:b=>({d:pants(b,b.hipY+(b.kneeY-b.hipY)*.45,1.2),deco:`M${b.cx-b.ww-4},${b.waistY+5} L${b.cx+b.ww+4},${b.waistY+5}`})},
 jacket:{label:'Jacket',z:4,tabs:'top',make:b=>{const h=b.hipY+12;return{d:torso(b,h,b.hw+9,16,7)+sleeves(b,.99,6),deco:`M${b.cx-b.nw-2},${b.shY-3} L${b.cx-3},${b.chestY+12} M${b.cx+b.nw+2},${b.shY-3} L${b.cx+3},${b.chestY+12} M${b.cx},${b.chestY+12} L${b.cx},${h+4}`}}},
 elfhat:{label:'Elf hat',z:6,tabs:'hat',sec:'costume',c1:'#2A9259',make:b=>{const{cx,hy,rx,ry}=b,f=f1,y=hy-ry*.55,ty=Math.max(6,hy-ry*2.3),tx=cx+rx*1.1;
  return{d:`M${f(cx-rx*1.05)},${f(y)} Q${f(cx-rx*.5)},${f(hy-ry*1.6)} ${f(tx)},${f(ty)} Q${f(cx+rx*.35)},${f(hy-ry*1.3)} ${f(cx+rx*1.05)},${f(y)}Z`,
   fills:[[`M${f(cx-rx*1.12)},${f(y-ry*.13)} Q${f(cx)},${f(y-ry*.3)} ${f(cx+rx*1.12)},${f(y-ry*.13)} L${f(cx+rx*1.14)},${f(y+ry*.13)} Q${f(cx)},${f(y-ry*.04)} ${f(cx-rx*1.14)},${f(y+ry*.13)}Z`,'#E5484D'],[`M${f(tx+rx*.16)},${f(ty)} a${f(rx*.16)},${f(rx*.16)} 0 1 0 ${f(-rx*.32)},0 a${f(rx*.16)},${f(rx*.16)} 0 1 0 ${f(rx*.32)},0Z`,'#F5C02B']]}}},
 santahat:{label:'Santa hat',z:6,tabs:'hat',sec:'costume',c1:'#D62D3A',make:b=>{const{cx,hy,rx,ry}=b,f=f1,y=hy-ry*.55,px=cx+rx*1.3,py=hy-ry*.75,pr=rx*.22;
  return{d:`M${f(cx-rx*1.02)},${f(y)} Q${f(cx-rx*.6)},${f(Math.max(6,hy-ry*2))} ${f(cx+rx*.35)},${f(Math.max(8,hy-ry*1.75))} Q${f(px)},${f(hy-ry*1.6)} ${f(px)},${f(py)} Q${f(cx+rx*.9)},${f(hy-ry*1.15)} ${f(cx+rx*1.02)},${f(y)}Z`,
   fills:[[`M${f(cx-rx*1.15)},${f(y-ry*.16)} Q${f(cx)},${f(y-ry*.36)} ${f(cx+rx*1.15)},${f(y-ry*.16)} Q${f(cx+rx*1.25)},${f(y+ry*.06)} ${f(cx+rx*1.12)},${f(y+ry*.16)} Q${f(cx)},${f(y-ry*.02)} ${f(cx-rx*1.12)},${f(y+ry*.16)} Q${f(cx-rx*1.25)},${f(y+ry*.06)} ${f(cx-rx*1.15)},${f(y-ry*.16)}Z`,'#ffffff'],[`M${f(px+pr)},${f(py)} a${f(pr)},${f(pr)} 0 1 0 ${f(-2*pr)},0 a${f(pr)},${f(pr)} 0 1 0 ${f(2*pr)},0Z`,'#ffffff']]}}},
 witchhat:{label:'Witch hat',z:6,tabs:'hat',sec:'costume',c1:'#3B2A5A',make:b=>{const{cx,hy,rx,ry}=b,f=f1,y=hy-ry*.58,ty=Math.max(4,hy-ry*2.5);
  return{d:`M${f(cx-rx*1.9)},${f(y)} a${f(rx*1.9)},${f(ry*.2)} 0 1 0 ${f(rx*3.8)},0 a${f(rx*1.9)},${f(ry*.2)} 0 1 0 ${f(-rx*3.8)},0Z M${f(cx-rx*.78)},${f(y)} L${f(cx-rx*.25)},${f(hy-ry*1.6)} Q${f(cx+rx*.1)},${f(ty+ry*.4)} ${f(cx+rx*.75)},${f(ty)} Q${f(cx+rx*.3)},${f(hy-ry*1.4)} ${f(cx+rx*.5)},${f(hy-ry*1.1)} L${f(cx+rx*.78)},${f(y)}Z`,
   fills:[[`M${f(cx-rx*.72)},${f(y-ry*.3)} L${f(cx+rx*.72)},${f(y-ry*.3)} L${f(cx+rx*.76)},${f(y-ry*.05)} L${f(cx-rx*.76)},${f(y-ry*.05)}Z`,'#8E4EC6'],[`M${f(cx-rx*.14)},${f(y-ry*.33)} h${f(rx*.28)} v${f(ry*.31)} h${f(-rx*.28)}Z M${f(cx-rx*.07)},${f(y-ry*.26)} v${f(ry*.17)} h${f(rx*.14)} v${f(-ry*.17)}Z`,'#F5C02B']]}}},
 elfears:{label:'Pointy ears',z:7,tabs:'',sec:'costume',c1:'#f6c9a0',make:b=>{const{cx,hy,rx,ry}=b,f=f1;let d='';for(const g of[-1,1])d+=`M${f(cx+g*rx*.92)},${f(hy-ry*.12)} Q${f(cx+g*rx*1.35)},${f(hy-ry*.45)} ${f(cx+g*rx*1.7)},${f(hy-ry*.78)} Q${f(cx+g*rx*1.42)},${f(hy+ry*.1)} ${f(cx+g*rx*.95)},${f(hy+ry*.42)}Z `;return{d,deco:[-1,1].map(g=>`M${f(cx+g*rx*1.0)},${f(hy+ry*.2)} Q${f(cx+g*rx*1.3)},${f(hy-ry*.15)} ${f(cx+g*rx*1.5)},${f(hy-ry*.6)}`).join(' ')}}},
 santabelt:{label:'Santa belt',z:7,tabs:'',sec:'costume',c1:'#1E1B2E',make:b=>{const{cx,chestY,waistY,hipY,ww,hw,hd}=b,f=f1,h=hd*.13,w=ww+5,s=hd*.1,k=hd*.17;
  /* a black belt with a gold buckle, over white fur trim down the front */
  return{d:`M${f(cx-w)},${f(waistY-h)} H${f(cx+w)} V${f(waistY+h)} H${f(cx-w)}Z`,
   fills:[[`M${f(cx-s)},${f(chestY-hd*.35)} H${f(cx+s)} V${f(hipY+hd*.25)} H${f(cx-s)}Z`,'#ffffff'],[`M${f(cx-w)},${f(waistY-h)} H${f(cx+w)} V${f(waistY+h)} H${f(cx-w)}Z`,'#1E1B2E'],[`M${f(cx-k)},${f(waistY-k)} h${f(2*k)} v${f(2*k)} h${f(-2*k)}Z M${f(cx-k*.55)},${f(waistY-k*.55)} v${f(1.1*k)} h${f(1.1*k)} v${f(-1.1*k)}Z`,'#E8B931']]}}},
 beard:{label:'White beard',z:7,tabs:'',sec:'costume',c1:'#f4f4f4',make:b=>{const{cx,hy,rx,ry}=b,f=f1;
  return{d:`M${f(cx-rx*.98)},${f(hy+ry*.02)} Q${f(cx-rx*1.12)},${f(hy+ry*1.3)} ${f(cx)},${f(hy+ry*1.75)} Q${f(cx+rx*1.12)},${f(hy+ry*1.3)} ${f(cx+rx*.98)},${f(hy+ry*.02)} Q${f(cx+rx*.75)},${f(hy+ry*.5)} ${f(cx+rx*.42)},${f(hy+ry*.62)} Q${f(cx)},${f(hy+ry*.92)} ${f(cx-rx*.42)},${f(hy+ry*.62)} Q${f(cx-rx*.75)},${f(hy+ry*.5)} ${f(cx-rx*.98)},${f(hy+ry*.02)}Z`,
   fills:[[`M${f(cx)},${f(hy+ry*.56)} Q${f(cx-rx*.3)},${f(hy+ry*.46)} ${f(cx-rx*.55)},${f(hy+ry*.66)} Q${f(cx-rx*.25)},${f(hy+ry*.64)} ${f(cx)},${f(hy+ry*.63)} Q${f(cx+rx*.25)},${f(hy+ry*.64)} ${f(cx+rx*.55)},${f(hy+ry*.66)} Q${f(cx+rx*.3)},${f(hy+ry*.46)} ${f(cx)},${f(hy+ry*.56)}Z`,'#ffffff']],
   deco:`M${f(cx-rx*.6)},${f(hy+ry*.9)} q${f(rx*.1)},${f(ry*.3)} 0,${f(ry*.55)} M${f(cx)},${f(hy+ry*1.05)} q${f(rx*.1)},${f(ry*.3)} 0,${f(ry*.5)} M${f(cx+rx*.6)},${f(hy+ry*.9)} q${f(-rx*.1)},${f(ry*.3)} 0,${f(ry*.55)}`}}},
 mermaid:{label:'Mermaid tail',z:4,tabs:'bottom',sec:'costume',c1:'#1FA39A',c2:'#8FE3D6',make:b=>{const{cx,waistY,hipY,kneeY,ankleY,footY,ww,hw,hd}=b,f=f1,K=hw*.9,A=hw*.46,fy=footY+hd*.35,F=hw+hd*.35;
  const d=`M${f(cx-ww-4)},${f(waistY-2)} C${f(cx-hw-8)},${f(hipY-4)} ${f(cx-hw-6)},${f(hipY+hd*.4)} ${f(cx-K)},${f(kneeY)} C${f(cx-K+2)},${f(kneeY+hd*.4)} ${f(cx-A-2)},${f(ankleY-hd*.25)} ${f(cx-A)},${f(ankleY)} C${f(cx-F*.7)},${f(ankleY+hd*.1)} ${f(cx-F)},${f(fy-hd*.1)} ${f(cx-F*.9)},${f(fy)} Q${f(cx-F*.4)},${f(fy-hd*.22)} ${f(cx)},${f(ankleY+hd*.25)} Q${f(cx+F*.4)},${f(fy-hd*.22)} ${f(cx+F*.9)},${f(fy)} C${f(cx+F)},${f(fy-hd*.1)} ${f(cx+F*.7)},${f(ankleY+hd*.1)} ${f(cx+A)},${f(ankleY)} C${f(cx+A+2)},${f(ankleY-hd*.25)} ${f(cx+K-2)},${f(kneeY+hd*.4)} ${f(cx+K)},${f(kneeY)} C${f(cx+hw+6)},${f(hipY+hd*.4)} ${f(cx+hw+8)},${f(hipY-4)} ${f(cx+ww+4)},${f(waistY-2)} Q${f(cx)},${f(waistY+3)} ${f(cx-ww-4)},${f(waistY-2)}Z`;
  // rows of scales that narrow down the tail
  let sc='';const rows=9;for(let r=0;r<rows;r++){const t=(r+.5)/rows,y=hipY+(ankleY-hd*.2-hipY)*t,half=(hw+2)*(1-t)+A*t,n=Math.max(2,Math.round(half/7)),w=2*half/n;for(let i=0;i<n;i++){const x=cx-half+w*i+(r%2?w/2:0);if(x+w>cx+half+1)continue;sc+=`M${f(x)},${f(y)} Q${f(x+w/2)},${f(y+w*.6)} ${f(x+w)},${f(y)} `}}
  const fin=`M${f(cx)},${f(ankleY+hd*.3)} L${f(cx-F*.75)},${f(fy-hd*.02)} M${f(cx)},${f(ankleY+hd*.3)} L${f(cx+F*.75)},${f(fy-hd*.02)} M${f(cx)},${f(ankleY+hd*.3)} L${f(cx-F*.35)},${f(fy-hd*.12)} M${f(cx)},${f(ankleY+hd*.3)} L${f(cx+F*.35)},${f(fy-hd*.12)}`;
  return{d,deco:sc+fin}}},
 // ---- more costumes (all original, generic) ----
 tie:{label:'Necktie',z:4,tabs:'top',c1:'#8E1F3F',make:b=>{const{cx,shY,chestY,waistY}=b,f=f1,k=Math.max(5,b.nw*.42),y0=shY-1,y1=y0+k*1.5,bot=waistY+4;
  return{d:`M${f(cx-k*.75)},${f(y0)} L${f(cx+k*.75)},${f(y0)} L${f(cx+k*.5)},${f(y1)} L${f(cx-k*.5)},${f(y1)}Z M${f(cx-k*.45)},${f(y1+1)} L${f(cx+k*.45)},${f(y1+1)} L${f(cx+k*1.05)},${f(bot-k*1.6)} L${f(cx)},${f(bot)} L${f(cx-k*1.05)},${f(bot-k*1.6)}Z`,deco:`M${f(cx-k*.7)},${f(y1+k*2)} L${f(cx+k*.8)},${f(y1+k*1.2)} M${f(cx-k*.9)},${f(y1+k*4.4)} L${f(cx+k*.95)},${f(y1+k*3.6)}`}}},
 blazer:{label:'Blazer',z:5,tabs:'top',c1:'#2B2D33',make:b=>{const{cx,shY,chestY,waistY,hipY,nw}=b,f=f1,h=hipY+10,vy=chestY+16;
  // open V at the neck shows the shirt and tie; women's buttons sit on the wearer's left (viewer's right)
  const hole=`M${f(cx+nw+1)},${f(shY-2)} L${f(cx)},${f(vy)} L${f(cx-nw-1)},${f(shY-2)}Z`;
  const btn=(y)=>`M${f(cx+4.4)},${f(y)} a2.4,2.4 0 1 0 -4.8,0 a2.4,2.4 0 1 0 4.8,0Z`;
  return{d:torso(b,h,b.hw+8,2,6)+sleeves(b,.99,5)+hole,deco:`M${f(cx-nw-1)},${f(shY-2)} L${f(cx-nw-9)},${f(chestY-2)} L${f(cx+6)},${f(vy+2)} M${f(cx+nw+1)},${f(shY-2)} L${f(cx+nw+9)},${f(chestY-2)} L${f(cx+2)},${f(vy+2)} M${f(cx+6)},${f(vy+2)} L${f(cx+6)},${f(h+3)} M${f(cx-b.ww+2)},${f(waistY+8)} l10,0 M${f(cx+b.ww-12)},${f(waistY+8)} l10,0`,fills:[[btn(waistY-4)+btn(waistY+8),'#C9B27A']]}}},
 wings:{label:'Fairy wings',z:1,tabs:'',sec:'costume',c1:'#BFE3F5',make:b=>{const{cx,shY,chestY,waistY,hd}=b,f=f1,W=hd*.95;let d='';
  for(const g of[-1,1]){d+=`M${f(cx+g*6)},${f(chestY)} C${f(cx+g*W*.6)},${f(shY-hd*1.1)} ${f(cx+g*W*1.5)},${f(shY-hd*.6)} ${f(cx+g*W*1.15)},${f(chestY+hd*.2)} Q${f(cx+g*W*.7)},${f(chestY+hd*.4)} ${f(cx+g*6)},${f(chestY+4)}Z M${f(cx+g*6)},${f(chestY+6)} C${f(cx+g*W*.9)},${f(chestY+hd*.2)} ${f(cx+g*W*1.05)},${f(waistY+hd*.6)} ${f(cx+g*W*.55)},${f(waistY+hd*.55)} Q${f(cx+g*W*.25)},${f(waistY+hd*.3)} ${f(cx+g*6)},${f(chestY+10)}Z `}
  return{d,deco:[-1,1].map(g=>`M${f(cx+g*10)},${f(chestY+2)} Q${f(cx+g*W*.7)},${f(shY-hd*.4)} ${f(cx+g*W*1.05)},${f(chestY)} M${f(cx+g*10)},${f(chestY+8)} Q${f(cx+g*W*.6)},${f(waistY)} ${f(cx+g*W*.6)},${f(waistY+hd*.45)}`).join(' ')}}},
 cape:{label:'Cape',z:1,tabs:'',sec:'costume',c1:'#D62D3A',make:b=>{const{cx,shY,kneeY,sw,hd}=b,f=f1,y=kneeY+hd*.1;
  return{d:`M${f(cx-sw+4)},${f(shY+2)} Q${f(cx-sw-hd*.7)},${f((shY+y)/2)} ${f(cx-sw-hd*.9)},${f(y)} Q${f(cx)},${f(y+hd*.25)} ${f(cx+sw+hd*.9)},${f(y)} Q${f(cx+sw+hd*.7)},${f((shY+y)/2)} ${f(cx+sw-4)},${f(shY+2)}Z`,deco:`M${f(cx-sw-hd*.3)},${f(shY+hd*1.2)} L${f(cx-sw-hd*.55)},${f(y)} M${f(cx+sw+hd*.3)},${f(shY+hd*1.2)} L${f(cx+sw+hd*.55)},${f(y)}`}}},
 mask:{label:'Hero mask',eo:1,z:8,tabs:'',sec:'costume',c1:'#1E1B2E',make:b=>{const{cx,hy,rx,ry}=b,f=f1,ey=hy+ry*.02,ex=rx*.42,er=rx*.2;
  const hole=x=>`M${f(x+er)},${f(ey)} a${f(er)},${f(er*.8)} 0 1 1 ${f(-2*er)},0 a${f(er)},${f(er*.8)} 0 1 1 ${f(2*er)},0Z`;
  return{d:`M${f(cx-rx*1.02)},${f(ey-ry*.12)} Q${f(cx-ex)},${f(ey-ry*.4)} ${f(cx)},${f(ey-ry*.16)} Q${f(cx+ex)},${f(ey-ry*.4)} ${f(cx+rx*1.02)},${f(ey-ry*.12)} Q${f(cx+rx*.9)},${f(ey+ry*.3)} ${f(cx+ex)},${f(ey+ry*.28)} Q${f(cx)},${f(ey+ry*.2)} ${f(cx-ex)},${f(ey+ry*.28)} Q${f(cx-rx*.9)},${f(ey+ry*.3)} ${f(cx-rx*1.02)},${f(ey-ry*.12)}Z `+hole(cx-ex)+hole(cx+ex)}}},
 horn:{label:'Unicorn horn',z:7,tabs:'hat',sec:'costume',c1:'#F5C232',make:b=>{const{cx,hy,rx,ry}=b,f=f1,y=hy-ry*.78,t=Math.max(4,hy-ry*1.9);
  return{d:`M${f(cx-rx*.16)},${f(y)} L${f(cx+rx*.02)},${f(t)} L${f(cx+rx*.16)},${f(y)}Z`,deco:`M${f(cx-rx*.13)},${f(y-ry*.2)} L${f(cx+rx*.12)},${f(y-ry*.32)} M${f(cx-rx*.1)},${f(y-ry*.45)} L${f(cx+rx*.09)},${f(y-ry*.55)} M${f(cx-rx*.06)},${f(y-ry*.7)} L${f(cx+rx*.06)},${f(y-ry*.78)}`,
   fills:[[[-1,1].map(g=>`M${f(cx+g*rx*.55)},${f(hy-ry*.82)} L${f(cx+g*rx*.78)},${f(hy-ry*1.35)} L${f(cx+g*rx*.92)},${f(hy-ry*.72)}Z`).join(' '),'#ffffff'],[`M${f(cx-rx*.5)},${f(y+2)} a${f(rx*.12)},${f(rx*.12)} 0 1 0 ${f(rx*.24)},0 a${f(rx*.12)},${f(rx*.12)} 0 1 0 ${f(-rx*.24)},0Z M${f(cx+rx*.26)},${f(y+2)} a${f(rx*.12)},${f(rx*.12)} 0 1 0 ${f(rx*.24)},0 a${f(rx*.12)},${f(rx*.12)} 0 1 0 ${f(-rx*.24)},0Z`,'#F2A7B5']]}}},
 catears:{label:'Cat ears',z:7,tabs:'hat',sec:'costume',c1:'#3A3440',make:b=>{const{cx,hy,rx,ry}=b,f=f1;
  const ear=(g,s)=>`M${f(cx+g*rx*.35*s)},${f(hy-ry*(.95-.05*(1-s)))} L${f(cx+g*rx*(.55+.2*s))},${f(hy-ry*(1.0+.55*s))} L${f(cx+g*rx*(.95-.0*s))},${f(hy-ry*(.6+.05*(1-s)))}Z `;
  return{d:ear(-1,1)+ear(1,1),fills:[[ear(-1,.6)+ear(1,.6),'#F2A7B5']],deco:[-1,1].map(g=>`M${f(cx+g*rx*.35)},${f(hy+ry*.42)} l${f(g*rx*.5)},${f(-ry*.06)} M${f(cx+g*rx*.35)},${f(hy+ry*.5)} l${f(g*rx*.5)},${f(ry*.04)}`).join(' ')}}},
 bunnyears:{label:'Bunny ears',z:7,tabs:'hat',sec:'costume',c1:'#ffffff',make:b=>{const{cx,hy,rx,ry}=b,f=f1,top=Math.max(2,hy-ry*2.6);
  const ear=(g,w,t)=>`M${f(cx+g*rx*.3)},${f(hy-ry*.85)} C${f(cx+g*rx*(.3-w))},${f(hy-ry*1.4)} ${f(cx+g*rx*(.2-w))},${f(t)} ${f(cx+g*rx*.45)},${f(t)} C${f(cx+g*rx*(.7+w))},${f(t)} ${f(cx+g*rx*(.65+w))},${f(hy-ry*1.4)} ${f(cx+g*rx*.62)},${f(hy-ry*.8)}Z `;
  return{d:ear(-1,.25,top)+ear(1,.25,top),fills:[[ear(-1,.08,top+ry*.3)+ear(1,.08,top+ry*.3),'#F2A7B5']]}}},
 bearears:{label:'Bear ears',z:7,tabs:'hat',sec:'costume',c1:'#7A5230',make:b=>{const{cx,hy,rx,ry}=b,f=f1,r=rx*.34,ri=rx*.18;
  const C=(x,y,r)=>`M${f(x+r)},${f(y)} a${f(r)},${f(r)} 0 1 0 ${f(-2*r)},0 a${f(r)},${f(r)} 0 1 0 ${f(2*r)},0Z `;
  return{d:C(cx-rx*.78,hy-ry*.92,r)+C(cx+rx*.78,hy-ry*.92,r),fills:[[C(cx-rx*.78,hy-ry*.92,ri)+C(cx+rx*.78,hy-ry*.92,ri),'#D9A877']]}}},
 pupears:{label:'Puppy ears',z:7,tabs:'hat',sec:'costume',c1:'#8B5A2B',make:b=>{const{cx,hy,rx,ry}=b,f=f1;
  return{d:[-1,1].map(g=>`M${f(cx+g*rx*.55)},${f(hy-ry*.85)} C${f(cx+g*rx*1.35)},${f(hy-ry*.95)} ${f(cx+g*rx*1.45)},${f(hy+ry*.2)} ${f(cx+g*rx*1.15)},${f(hy+ry*.55)} C${f(cx+g*rx*.95)},${f(hy+ry*.4)} ${f(cx+g*rx*.95)},${f(hy-ry*.3)} ${f(cx+g*rx*.8)},${f(hy-ry*.6)}Z`).join(' '),fills:[[`M${f(cx-rx*.1)},${f(hy+ry*.26)} q${f(rx*.1)},${f(ry*.12)} ${f(rx*.2)},0 q${f(-rx*.1)},${f(-ry*.08)} ${f(-rx*.2)},0Z`,'#2a1a10']]}}},
 mane:{label:'Lion mane',z:7,tabs:'',sec:'costume',c1:'#E0912E',cover:2,eo:1,make:b=>{const{cx,hy,rx,ry}=b,f=f1,n=14,R=rx*1.55;let d='';
  for(let i=0;i<=n;i++){const a=Math.PI*2*i/n,a2=Math.PI*2*(i+.5)/n,x=cx+Math.cos(a)*R*.88,y=hy+Math.sin(a)*R*.95,x2=cx+Math.cos(a2)*R*1.12,y2=hy+Math.sin(a2)*R*1.15;d+=(i?` Q${f(x2)},${f(y2)} `:`M`)+`${f(x)},${f(y)}`}
  // face opening (reversed so it becomes a hole)
  d+=`Z M${f(cx+rx*1.0)},${f(hy)} a${f(rx*1.0)},${f(ry*1.05)} 0 1 1 ${f(-rx*2.0)},0 a${f(rx*1.0)},${f(ry*1.05)} 0 1 1 ${f(rx*2.0)},0Z`;
  return{d}}},
 tail:{label:'Tail',z:1,tabs:'',sec:'costume',c1:'#3A3440',make:b=>{const{cx,hipY,kneeY,hw,hd}=b,f=f1,x=cx+hw-2,y=hipY+4;
  return{d:`M${f(x)},${f(y)} C${f(x+hd*.9)},${f(y+hd*.2)} ${f(x+hd*.4)},${f(kneeY)} ${f(x+hd*1.0)},${f(kneeY-hd*.4)} C${f(x+hd*1.15)},${f(kneeY-hd*.5)} ${f(x+hd*1.15)},${f(kneeY-hd*.3)} ${f(x+hd*1.0)},${f(kneeY-hd*.25)} C${f(x+hd*.25)},${f(kneeY+hd*.1)} ${f(x+hd*.7)},${f(y+hd*.4)} ${f(x-2)},${f(y+hd*.18)}Z`}}},
 dinospikes:{label:'Dino spikes',z:7,tabs:'hat',sec:'costume',c1:'#F5C232',make:b=>{const{cx,hy,rx,ry,shY,hd}=b,f=f1;let d='';const n=6;
  for(let i=0;i<n;i++){const a=Math.PI*(1.05+.9*(i+.5)/n),x=cx+Math.cos(a)*rx*1.05,y=hy+Math.sin(a)*ry*1.08,nx=Math.cos(a),ny=Math.sin(a),s=rx*.22,tx=-ny,ty=nx;
   d+=`M${f(x+tx*s)},${f(y+ty*s)} L${f(x+nx*s*1.6)},${f(y+ny*s*1.6)} L${f(x-tx*s)},${f(y-ty*s)}Z `}
  return{d}}},
 dinotail:{label:'Dino tail',z:1,tabs:'',sec:'costume',c1:'#4FA35B',make:b=>{const{cx,hipY,kneeY,hw,hd}=b,f=f1,x=cx+hw-4,y=hipY-hd*.1,tx=x+hd*1.7,ty=kneeY+hd*.3;
  let sp='';for(let i=1;i<4;i++){const t=i/4,px=x+(tx-x)*t,py=y+(ty-y)*t-hd*.12*(1-t);sp+=`M${f(px-hd*.12)},${f(py-hd*.05)} L${f(px+hd*.02)},${f(py-hd*.32)} L${f(px+hd*.14)},${f(py+hd*.02)}Z `}
  return{d:`M${f(x)},${f(y)} Q${f(x+hd*1.0)},${f(y+hd*.1)} ${f(tx)},${f(ty)} Q${f(x+hd*.8)},${f(y+hd*.9)} ${f(x)},${f(y+hd*.75)}Z`,fills:[[sp,'#F5C232']]}}},
 sharkhood:{label:'Shark hood',z:8,tabs:'hat',sec:'costume',c1:'#7D8FA3',cover:2,make:b=>{const{cx,hy,rx,ry}=b,f=f1;let teeth='';const n=7;
  for(let i=0;i<n;i++){const x0=cx-rx*.9+rx*1.8*i/n,x1=x0+rx*1.8/n;teeth+=`M${f(x0)},${f(hy-ry*.55)} L${f((x0+x1)/2)},${f(hy-ry*.3)} L${f(x1)},${f(hy-ry*.55)}Z `}
  return{d:`M${f(cx-rx*1.12)},${f(hy+ry*.35)} C${f(cx-rx*1.2)},${f(hy-ry*1.3)} ${f(cx+rx*1.2)},${f(hy-ry*1.3)} ${f(cx+rx*1.12)},${f(hy+ry*.35)} L${f(cx+rx*.92)},${f(hy+ry*.3)} C${f(cx+rx*.95)},${f(hy-ry*.65)} ${f(cx-rx*.95)},${f(hy-ry*.65)} ${f(cx-rx*.92)},${f(hy+ry*.3)}Z M${f(cx-rx*.2)},${f(hy-ry*1.12)} Q${f(cx+rx*.1)},${f(hy-ry*2.0)} ${f(cx+rx*.45)},${f(hy-ry*1.95)} Q${f(cx+rx*.25)},${f(hy-ry*1.5)} ${f(cx+rx*.35)},${f(hy-ry*1.08)}Z`,fills:[[teeth,'#ffffff']]}}},
 piratehat:{label:'Pirate hat',z:6,tabs:'hat',sec:'costume',c1:'#1E1B2E',make:b=>{const{cx,hy,rx,ry}=b,f=f1,y=hy-ry*.6;
  return{d:`M${f(cx-rx*1.6)},${f(y)} Q${f(cx-rx*1.2)},${f(hy-ry*1.7)} ${f(cx)},${f(hy-ry*1.75)} Q${f(cx+rx*1.2)},${f(hy-ry*1.7)} ${f(cx+rx*1.6)},${f(y)} Q${f(cx)},${f(y-ry*.35)} ${f(cx-rx*1.6)},${f(y)}Z`,
   fills:[[`M${f(cx-rx*1.45)},${f(y-ry*.12)} Q${f(cx)},${f(y-ry*.5)} ${f(cx+rx*1.45)},${f(y-ry*.12)} L${f(cx+rx*1.5)},${f(y-ry*.02)} Q${f(cx)},${f(y-ry*.38)} ${f(cx-rx*1.5)},${f(y-ry*.02)}Z`,'#E8B931'],[`M${f(cx+rx*.16)},${f(hy-ry*1.2)} a${f(rx*.16)},${f(rx*.16)} 0 1 0 ${f(-rx*.32)},0 a${f(rx*.16)},${f(rx*.16)} 0 1 0 ${f(rx*.32)},0Z`,'#ffffff']]}}},
 eyepatch:{label:'Eye patch',z:8,tabs:'',sec:'costume',c1:'#1E1B2E',make:b=>{const{cx,hy,rx,ry}=b,f=f1,ex=cx+rx*.42,ey=hy+ry*.02;
  return{d:`M${f(ex+rx*.24)},${f(ey)} a${f(rx*.24)},${f(ry*.22)} 0 1 0 ${f(-rx*.48)},0 a${f(rx*.24)},${f(ry*.22)} 0 1 0 ${f(rx*.48)},0Z`,deco:`M${f(cx-rx*1.0)},${f(hy-ry*.45)} L${f(ex-rx*.2)},${f(ey-ry*.12)} M${f(ex+rx*.22)},${f(ey-ry*.08)} L${f(cx+rx*1.0)},${f(hy-ry*.2)}`}}},
 helmet:{label:'Space helmet',z:9,tabs:'hat',sec:'costume',c1:'#E9EEF3',make:b=>{const{cx,hy,rx,ry,shY,nw}=b,f=f1,R=Math.max(rx,ry)*1.45,y=hy+ry*.05;
  return{d:`M${f(cx-nw-14)},${f(shY+2)} Q${f(cx)},${f(shY+12)} ${f(cx+nw+14)},${f(shY+2)} L${f(cx+nw+10)},${f(shY-8)} Q${f(cx)},${f(shY)} ${f(cx-nw-10)},${f(shY-8)}Z`,
   fills:[[`M${f(cx+R)},${f(y)} a${f(R)},${f(R)} 0 1 0 ${f(-2*R)},0 a${f(R)},${f(R)} 0 1 0 ${f(2*R)},0Z`,'rgba(190,225,255,.28)'],[`M${f(cx-R*.75)},${f(y-R*.35)} Q${f(cx-R*.55)},${f(y-R*.8)} ${f(cx-R*.1)},${f(y-R*.85)} Q${f(cx-R*.5)},${f(y-R*.65)} ${f(cx-R*.62)},${f(y-R*.25)}Z`,'rgba(255,255,255,.7)']],deco:`M${f(cx+R)},${f(y)} a${f(R)},${f(R)} 0 1 0 ${f(-2*R)},0 a${f(R)},${f(R)} 0 1 0 ${f(2*R)},0`}}},
 robotbox:{label:'Robot box',z:7,tabs:'',sec:'costume',c1:'#9AA3AD',make:b=>{const{cx,shY,hipY,sw,hd}=b,f=f1,w=sw+6,y0=shY-2,y1=hipY+hd*.25;
  const C=(x,y,r)=>`M${f(x+r)},${f(y)} a${f(r)},${f(r)} 0 1 0 ${f(-2*r)},0 a${f(r)},${f(r)} 0 1 0 ${f(2*r)},0Z `;
  return{d:`M${f(cx-w)},${f(y0)} h${f(2*w)} v${f(y1-y0)} h${f(-2*w)}Z`,fills:[[`M${f(cx-w*.6)},${f(y0+hd*.25)} h${f(w*1.2)} v${f(hd*.55)} h${f(-w*1.2)}Z`,'#1E1B2E'],[C(cx-w*.35,y0+hd*.52,hd*.08),'#E5484D'],[C(cx,y0+hd*.52,hd*.08),'#F5C232'],[C(cx+w*.35,y0+hd*.52,hd*.08),'#2E9E5B']],deco:`M${f(cx-w*.6)},${f(y0+hd*1.1)} h${f(w*1.2)} M${f(cx-w*.6)},${f(y0+hd*1.3)} h${f(w*1.2)}`}}},
 robothead:{label:'Robot head',eo:1,z:9,tabs:'hat',sec:'costume',c1:'#9AA3AD',cover:2,make:b=>{const{cx,hy,rx,ry}=b,f=f1,w=rx*1.25,t=hy-ry*1.25,bt=hy+ry*1.1;
  return{d:`M${f(cx-w)},${f(t)} h${f(2*w)} v${f(bt-t)} h${f(-2*w)}Z M${f(cx-rx*.8)},${f(hy-ry*.45)} v${f(ry*1.1)} h${f(rx*1.6)} v${f(-ry*1.1)}Z M${f(cx-2)},${f(t)} v${f(-ry*.5)} h4 v${f(ry*.5)}Z`,fills:[[`M${f(cx+rx*.14)},${f(t-ry*.6)} a${f(rx*.14)},${f(rx*.14)} 0 1 0 ${f(-rx*.28)},0 a${f(rx*.14)},${f(rx*.14)} 0 1 0 ${f(rx*.28)},0Z`,'#E5484D']]}}},
 antennae:{label:'Alien antennae',z:7,tabs:'hat',sec:'costume',c1:'#7CC96B',make:b=>{const{cx,hy,rx,ry}=b,f=f1,t=Math.max(10,hy-ry*2.1);
  return{d:`M${f(cx-rx*.95)},${f(hy-ry*.55)} Q${f(cx)},${f(hy-ry*1.35)} ${f(cx+rx*.95)},${f(hy-ry*.55)} L${f(cx+rx*.9)},${f(hy-ry*.45)} Q${f(cx)},${f(hy-ry*1.2)} ${f(cx-rx*.9)},${f(hy-ry*.45)}Z`,deco:`M${f(cx-rx*.35)},${f(hy-ry*1.05)} Q${f(cx-rx*.6)},${f(t+ry*.4)} ${f(cx-rx*.55)},${f(t)} M${f(cx+rx*.35)},${f(hy-ry*1.05)} Q${f(cx+rx*.6)},${f(t+ry*.4)} ${f(cx+rx*.55)},${f(t)}`,
   fills:[[`M${f(cx-rx*.4)},${f(t)} a${f(rx*.15)},${f(rx*.15)} 0 1 0 ${f(-rx*.3)},0 a${f(rx*.15)},${f(rx*.15)} 0 1 0 ${f(rx*.3)},0Z M${f(cx+rx*.7)},${f(t)} a${f(rx*.15)},${f(rx*.15)} 0 1 0 ${f(-rx*.3)},0 a${f(rx*.15)},${f(rx*.15)} 0 1 0 ${f(rx*.3)},0Z`,'#F5C232']]}}},
 firehelmet:{label:'Fire helmet',z:6,tabs:'hat',sec:'costume',c1:'#D62D3A',make:b=>{const{cx,hy,rx,ry}=b,f=f1,y=hy-ry*.5;
  return{d:`M${f(cx-rx*1.05)},${f(y)} Q${f(cx-rx*1.0)},${f(hy-ry*1.45)} ${f(cx)},${f(hy-ry*1.5)} Q${f(cx+rx*1.0)},${f(hy-ry*1.45)} ${f(cx+rx*1.05)},${f(y)}Z M${f(cx-rx*1.5)},${f(y)} Q${f(cx)},${f(y-ry*.22)} ${f(cx+rx*1.5)},${f(y)} Q${f(cx+rx*1.6)},${f(y+ry*.22)} ${f(cx+rx*1.2)},${f(y+ry*.18)} Q${f(cx)},${f(y+ry*.02)} ${f(cx-rx*1.2)},${f(y+ry*.18)} Q${f(cx-rx*1.6)},${f(y+ry*.22)} ${f(cx-rx*1.5)},${f(y)}Z`,
   fills:[[`M${f(cx)},${f(hy-ry*1.3)} L${f(cx+rx*.32)},${f(hy-ry*1.05)} L${f(cx+rx*.25)},${f(hy-ry*.62)} L${f(cx)},${f(hy-ry*.55)} L${f(cx-rx*.25)},${f(hy-ry*.62)} L${f(cx-rx*.32)},${f(hy-ry*1.05)}Z`,'#E8B931']],deco:`M${f(cx)},${f(hy-ry*1.5)} L${f(cx)},${f(hy-ry*1.3)}`}}},
 chefhat:{label:'Chef hat',z:6,tabs:'hat',sec:'costume',c1:'#ffffff',make:b=>{const{cx,hy,rx,ry}=b,f=f1,y=hy-ry*.55,t=Math.max(4,hy-ry*2.2);
  return{d:`M${f(cx-rx*.85)},${f(y)} L${f(cx-rx*.9)},${f(hy-ry*1.25)} C${f(cx-rx*1.6)},${f(hy-ry*1.4)} ${f(cx-rx*1.2)},${f(t)} ${f(cx-rx*.5)},${f(t+ry*.25)} C${f(cx-rx*.3)},${f(t-ry*.15)} ${f(cx+rx*.3)},${f(t-ry*.15)} ${f(cx+rx*.5)},${f(t+ry*.25)} C${f(cx+rx*1.2)},${f(t)} ${f(cx+rx*1.6)},${f(hy-ry*1.4)} ${f(cx+rx*.9)},${f(hy-ry*1.25)} L${f(cx+rx*.85)},${f(y)}Z`,deco:`M${f(cx-rx*.88)},${f(hy-ry*.95)} Q${f(cx)},${f(hy-ry*1.05)} ${f(cx+rx*.88)},${f(hy-ry*.95)} M${f(cx-rx*.3)},${f(hy-ry*1.25)} L${f(cx-rx*.25)},${f(hy-ry*1.0)} M${f(cx+rx*.3)},${f(hy-ry*1.25)} L${f(cx+rx*.25)},${f(hy-ry*1.0)}`}}},
 apron:{label:'Apron',z:6,tabs:'top',sec:'costume',c1:'#ffffff',make:b=>{const{cx,chestY,waistY,kneeY,ww,hw,hd}=b,f=f1,t=chestY-hd*.15,w=ww*.75,bot=kneeY-hd*.15;
  return{d:`M${f(cx-w)},${f(t)} h${f(2*w)} L${f(cx+ww+3)},${f(waistY)} L${f(cx+hw+6)},${f(bot)} Q${f(cx)},${f(bot+6)} ${f(cx-hw-6)},${f(bot)} L${f(cx-ww-3)},${f(waistY)}Z`,deco:`M${f(cx-ww-3)},${f(waistY)} L${f(cx+ww+3)},${f(waistY)} M${f(cx-w*.7)},${f(waistY+hd*.35)} h${f(w*1.4)} v${f(hd*.35)} h${f(-w*1.4)}Z M${f(cx-w)},${f(t)} L${f(cx-b.nw)},${f(b.shY-2)} M${f(cx+w)},${f(t)} L${f(cx+b.nw)},${f(b.shY-2)}`}}},
 labcoat:{label:'Doctor coat',z:5,tabs:'top',sec:'costume',c1:'#ffffff',make:b=>{const{cx,shY,chestY,kneeY,nw,hd}=b,f=f1,h=kneeY-hd*.1,vy=chestY+8;
  return{d:torso(b,h,b.hw+16,2,7)+sleeves(b,.99,6)+`M${f(cx+nw+1)},${f(shY-2)} L${f(cx)},${f(vy)} L${f(cx-nw-1)},${f(shY-2)}Z`,deco:`M${f(cx+1)},${f(vy)} L${f(cx+1)},${f(h+3)} M${f(cx-b.hw)},${f(b.hipY)} h${f(b.hw*.6)} v${f(hd*.3)} M${f(cx+b.hw*.4)},${f(b.hipY)} h${f(b.hw*.6)} v${f(hd*.3)}`,
   fills:[[`M${f(cx-nw-2)},${f(shY+2)} C${f(cx-nw-6)},${f(chestY+hd*.5)} ${f(cx+nw*.2)},${f(chestY+hd*.7)} ${f(cx+nw*.4)},${f(chestY+hd*.35)} l3,0 C${f(cx+nw*.6)},${f(chestY+hd*.8)} ${f(cx-nw-9)},${f(chestY+hd*.6)} ${f(cx-nw-5)},${f(shY+2)}Z`,'#3B6FB6']]}}},
 tutu:{label:'Tutu',z:4,tabs:'bottom',sec:'costume',c1:'#F7C6D9',make:b=>{const{cx,waistY,hipY,hw,hd}=b,f=f1,W=hw+hd*.75,y=hipY+hd*.12;let d=`M${f(cx-b.ww-3)},${f(waistY-2)} L${f(cx+b.ww+3)},${f(waistY-2)} L${f(cx+W)},${f(y)}`;const n=10;
  for(let i=n;i>0;i--){const x0=cx-W+2*W*i/n,x1=cx-W+2*W*(i-1)/n;d+=` Q${f((x0+x1)/2)},${f(y+hd*.22)} ${f(x1)},${f(y)}`}
  return{d:d+'Z',deco:`M${f(cx-W*.8)},${f(y-hd*.15)} Q${f(cx)},${f(y-hd*.05)} ${f(cx+W*.8)},${f(y-hd*.15)}`}}},
 cowhat:{label:'Cowboy hat',z:6,tabs:'hat',sec:'costume',c1:'#A0703F',make:b=>{const{cx,hy,rx,ry}=b,f=f1,y=hy-ry*.6;
  return{d:`M${f(cx-rx*1.9)},${f(y-ry*.25)} Q${f(cx-rx*1.5)},${f(y+ry*.22)} ${f(cx)},${f(y+ry*.12)} Q${f(cx+rx*1.5)},${f(y+ry*.22)} ${f(cx+rx*1.9)},${f(y-ry*.25)} Q${f(cx+rx*1.5)},${f(y-ry*.02)} ${f(cx+rx*.8)},${f(y-ry*.06)} L${f(cx+rx*.7)},${f(hy-ry*1.45)} Q${f(cx+rx*.3)},${f(hy-ry*1.6)} ${f(cx)},${f(hy-ry*1.35)} Q${f(cx-rx*.3)},${f(hy-ry*1.6)} ${f(cx-rx*.7)},${f(hy-ry*1.45)} L${f(cx-rx*.8)},${f(y-ry*.06)} Q${f(cx-rx*1.5)},${f(y-ry*.02)} ${f(cx-rx*1.9)},${f(y-ry*.25)}Z`,fills:[[`M${f(cx-rx*.78)},${f(y-ry*.3)} L${f(cx+rx*.78)},${f(y-ry*.3)} L${f(cx+rx*.8)},${f(y-ry*.1)} L${f(cx-rx*.8)},${f(y-ry*.1)}Z`,'#5a3a22']]}}},
 wizardhat:{label:'Wizard hat',z:6,tabs:'hat',sec:'costume',c1:'#3B4FA8',make:b=>{const{cx,hy,rx,ry}=b,f=f1,y=hy-ry*.55,t=Math.max(2,hy-ry*2.7);
  const star=(x,y,r)=>{let p='';for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,rr=i%2?r*.45:r;p+=(i?'L':'M')+f(x+Math.cos(a)*rr)+','+f(y+Math.sin(a)*rr)}return p+'Z '};
  return{d:`M${f(cx-rx*1.5)},${f(y)} Q${f(cx)},${f(y+ry*.2)} ${f(cx+rx*1.5)},${f(y)} L${f(cx+rx*.8)},${f(y-ry*.1)} L${f(cx-rx*.1)},${f(t)} L${f(cx-rx*.8)},${f(y-ry*.1)}Z`,fills:[[star(cx-rx*.2,hy-ry*1.3,rx*.18)+star(cx+rx*.25,hy-ry*.85,rx*.13)+star(cx-rx*.1,hy-ry*2.0,rx*.1),'#F5C232']]}}},
 knighthelm:{label:'Knight helmet',eo:1,z:9,tabs:'hat',sec:'costume',c1:'#B9C0C8',cover:2,make:b=>{const{cx,hy,rx,ry}=b,f=f1;
  return{d:`M${f(cx-rx*1.12)},${f(hy+ry*.9)} L${f(cx-rx*1.15)},${f(hy-ry*.4)} Q${f(cx-rx*1.05)},${f(hy-ry*1.3)} ${f(cx)},${f(hy-ry*1.35)} Q${f(cx+rx*1.05)},${f(hy-ry*1.3)} ${f(cx+rx*1.15)},${f(hy-ry*.4)} L${f(cx+rx*1.12)},${f(hy+ry*.9)}Z M${f(cx-rx*.78)},${f(hy-ry*.5)} L${f(cx-rx*.78)},${f(hy+ry*.85)} L${f(cx+rx*.78)},${f(hy+ry*.85)} L${f(cx+rx*.78)},${f(hy-ry*.5)}Z`,
   fills:[[`M${f(cx-rx*.1)},${f(hy-ry*1.35)} Q${f(cx+rx*.4)},${f(hy-ry*2.2)} ${f(cx+rx*.9)},${f(hy-ry*1.9)} Q${f(cx+rx*.4)},${f(hy-ry*1.7)} ${f(cx+rx*.15)},${f(hy-ry*1.3)}Z`,'#D62D3A']],deco:`M${f(cx)},${f(hy-ry*1.35)} L${f(cx)},${f(hy-ry*.5)}`}}},
 armor:{label:'Armor',z:5,tabs:'top',sec:'costume',c1:'#B9C0C8',make:b=>{const{cx,shY,chestY,waistY,hipY,hd}=b,f=f1;
  return{d:torso(b,hipY+hd*.2,b.hw+6,6,5),deco:`M${f(cx)},${f(shY+4)} L${f(cx)},${f(hipY+hd*.15)} M${f(cx-b.ww-4)},${f(waistY)} Q${f(cx)},${f(waistY+6)} ${f(cx+b.ww+4)},${f(waistY)} M${f(cx-b.ww-6)},${f(waistY+hd*.25)} Q${f(cx)},${f(waistY+hd*.25+6)} ${f(cx+b.ww+6)},${f(waistY+hd*.25)}`,
   fills:[[`M${f(cx-hd*.22)},${f(chestY-hd*.12)} h${f(hd*.44)} v${f(hd*.3)} q${f(-hd*.22)},${f(hd*.2)} ${f(-hd*.44)},0Z`,'#D62D3A']]}}},
 ninjahood:{label:'Ninja hood',eo:1,z:9,tabs:'hat',sec:'costume',c1:'#1E1B2E',cover:2,make:b=>{const{cx,hy,rx,ry}=b,f=f1,ey=hy+ry*.02;
  return{d:`M${f(cx)},${f(hy-ry*1.18)} C${f(cx+rx*1.35)},${f(hy-ry*1.15)} ${f(cx+rx*1.3)},${f(hy+ry*1.15)} ${f(cx)},${f(hy+ry*1.12)} C${f(cx-rx*1.3)},${f(hy+ry*1.15)} ${f(cx-rx*1.35)},${f(hy-ry*1.15)} ${f(cx)},${f(hy-ry*1.18)}Z M${f(cx-rx*.9)},${f(ey-ry*.2)} Q${f(cx)},${f(ey+ry*.05)} ${f(cx+rx*.9)},${f(ey-ry*.2)} L${f(cx+rx*.88)},${f(ey+ry*.22)} Q${f(cx)},${f(ey+ry*.35)} ${f(cx-rx*.88)},${f(ey+ry*.22)}Z`,fills:[[`M${f(cx+rx*1.0)},${f(hy-ry*.6)} q${f(rx*.6)},${f(ry*.1)} ${f(rx*.8)},${f(ry*.6)} q${f(-rx*.4)},${f(-ry*.2)} ${f(-rx*.75)},${f(-ry*.25)}Z`,'#D62D3A']]}}},
 vehicle:{label:'Car costume',z:9,tabs:'',sec:'costume',c1:'#E5484D',make:b=>carShape(b,'car')},
 bus:{label:'Bus costume',z:9,tabs:'',sec:'costume',c1:'#F5C232',make:b=>carShape(b,'bus')},
 firetruck:{label:'Fire truck costume',z:9,tabs:'',sec:'costume',c1:'#D62D3A',make:b=>carShape(b,'fire')},
 train:{label:'Train costume',z:9,tabs:'',sec:'costume',c1:'#2F72D6',make:b=>carShape(b,'train')},
 ghost:{label:'Ghost sheet',z:9,tabs:'',sec:'costume',c1:'#ffffff',make:b=>{const{cx,hy,rx,ry,shY,hw,sw,kneeY,hd}=b,f=f1,W=Math.max(sw,hw)+34,hem=kneeY+hd*.25;let w='';const n=6;for(let i=0;i<n;i++){const x0=cx+W-2*W*i/n,x1=cx+W-2*W*(i+1)/n;w+=` Q${f((x0+x1)/2)},${f(hem+(i%2?-hd*.12:hd*.16))} ${f(x1)},${f(hem)}`}
  return{d:`M${f(cx)},${f(hy-ry*1.2)} C${f(cx+rx*1.6)},${f(hy-ry*1.2)} ${f(cx+rx*1.5)},${f(shY-hd*.2)} ${f(cx+sw+6)},${f(shY+hd*.2)} Q${f(cx+W+6)},${f(shY+hd*1.2)} ${f(cx+W)},${f(hem)}${w} Q${f(cx-W-6)},${f(shY+hd*1.2)} ${f(cx-sw-6)},${f(shY+hd*.2)} C${f(cx-rx*1.5)},${f(shY-hd*.2)} ${f(cx-rx*1.6)},${f(hy-ry*1.2)} ${f(cx)},${f(hy-ry*1.2)}Z`,
   fills:[[`M${f(cx-rx*.2)},${f(hy)} a${f(rx*.17)},${f(ry*.26)} 0 1 0 ${f(-rx*.34)},0 a${f(rx*.17)},${f(ry*.26)} 0 1 0 ${f(rx*.34)},0Z M${f(cx+rx*.54)},${f(hy)} a${f(rx*.17)},${f(ry*.26)} 0 1 0 ${f(-rx*.34)},0 a${f(rx*.17)},${f(ry*.26)} 0 1 0 ${f(rx*.34)},0Z M${f(cx+rx*.16)},${f(hy+ry*.6)} a${f(rx*.16)},${f(ry*.2)} 0 1 0 ${f(-rx*.32)},0 a${f(rx*.16)},${f(ry*.2)} 0 1 0 ${f(rx*.32)},0Z`,'#1E1B2E']],
   deco:`M${f(cx-W*.5)},${f(shY+hd*.6)} Q${f(cx-W*.55)},${f(kneeY-hd*.5)} ${f(cx-W*.6)},${f(hem-hd*.05)} M${f(cx+W*.45)},${f(shY+hd*.7)} Q${f(cx+W*.5)},${f(kneeY-hd*.4)} ${f(cx+W*.55)},${f(hem-hd*.05)}`}}},
 snowman:{label:'Snowman suit',z:9,tabs:'',sec:'costume',c1:'#ffffff',make:b=>{const{cx,hy,rx,ry,waistY,kneeY,ankleY,footY,hw,sw}=b,f=f1,c=(x,y,r)=>`M${f(x+r)},${f(y)} a${f(r)},${f(r)} 0 1 0 ${f(-2*r)},0 a${f(r)},${f(r)} 0 1 0 ${f(2*r)},0Z `;
  const r1=rx*1.2,r3=Math.max(hw*2.1,b.armX*1.05),y3=footY-r3+4,top2=hy+r1*.75,bot2=y3-r3*.8,r2=(bot2-top2)/2,y2=(top2+bot2)/2,w2=b.armX+14,e=(x,y,rr,ry2)=>`M${f(x+rr)},${f(y)} a${f(rr)},${f(ry2)} 0 1 0 ${f(-2*rr)},0 a${f(rr)},${f(ry2)} 0 1 0 ${f(2*rr)},0Z `;
  return{d:c(cx,y3,r3)+e(cx,y2,w2,r2)+c(cx,hy,r1),
   fills:[[c(cx-rx*.38,hy-ry*.12,rx*.1)+c(cx+rx*.38,hy-ry*.12,rx*.1)+[-.5,-.25,0,.25,.5].map(t=>c(cx+t*rx*.9,hy+ry*.45+Math.abs(t)*-ry*.25,rx*.06)).join('')+c(cx,y2-r2*.35,r2*.09)+c(cx,y2+r2*.05,r2*.09)+c(cx,y2+r2*.45,r2*.09),'#1E1B2E'],[`M${f(cx)},${f(hy+ry*.02)} L${f(cx+rx*.85)},${f(hy+ry*.2)} L${f(cx)},${f(hy+ry*.26)}Z`,'#F08A24'],[`M${f(cx-r2*.75)},${f(y2-r2*.82)} Q${f(cx)},${f(y2-r2*.6)} ${f(cx+r2*.75)},${f(y2-r2*.82)} L${f(cx+r2*.8)},${f(y2-r2*.62)} Q${f(cx)},${f(y2-r2*.4)} ${f(cx-r2*.8)},${f(y2-r2*.62)}Z M${f(cx+r2*.35)},${f(y2-r2*.6)} l${f(r2*.18)},${f(r2*.7)} l${f(r2*.22)},${f(-r2*.05)} l${f(-r2*.1)},${f(-r2*.7)}Z`,'#E5484D']]}}},
 hat:{label:'Sun hat',z:6,tabs:'hat',make:b=>{const{cx,hy,rx,hd}=b,y=hy-hd*.2;return{d:`M${cx-rx*.98},${y} Q${cx},${hy-hd*.95} ${cx+rx*.98},${y}Z M${cx-rx*1.75},${y} a${rx*1.75},${hd*.12} 0 1 0 ${rx*3.5},0 a${rx*1.75},${hd*.12} 0 1 0 ${-rx*3.5},0Z`,deco:`M${cx-rx*.92},${y-hd*.08} Q${cx},${y-hd*.16} ${cx+rx*.92},${y-hd*.08}`}}},
 beanie:{label:'Beanie',z:6,tabs:'hat',make:b=>{const{cx,hy,rx,ry}=b,y0=hy-ry*.14,y1=hy-ry*.46,f=f1;
  return{d:`M${f(cx-rx*1.06)},${f(y1)} Q${f(cx-rx*1.12)},${f(hy-ry*1.32)} ${f(cx)},${f(hy-ry*1.3)} Q${f(cx+rx*1.12)},${f(hy-ry*1.32)} ${f(cx+rx*1.06)},${f(y1)}Z M${f(cx-rx*1.12)},${f(y0)} L${f(cx-rx*1.1)},${f(y1)} L${f(cx+rx*1.1)},${f(y1)} L${f(cx+rx*1.12)},${f(y0)} Q${f(cx)},${f(y0+ry*.06)} ${f(cx-rx*1.12)},${f(y0)}Z M${f(cx-rx*.3)},${f(hy-ry*1.36)} a${f(rx*.3)},${f(rx*.3)} 0 1 0 ${f(rx*.6)},0 a${f(rx*.3)},${f(rx*.3)} 0 1 0 ${f(-rx*.6)},0Z`,
   deco:[-.8,-.5,-.2,.1,.4,.7].map(k=>`M${f(cx+rx*k)},${f(y0-2)} L${f(cx+rx*k*1.02)},${f(y1+2)}`).join(' ')}}},
 cap:{label:'Ball cap',z:6,tabs:'hat',make:b=>{const{cx,hy,rx,ry}=b,y=hy-ry*.34,f=f1;
  return{d:`M${f(cx-rx*1.05)},${f(y)} Q${f(cx-rx*1.08)},${f(hy-ry*1.28)} ${f(cx)},${f(hy-ry*1.25)} Q${f(cx+rx*1.08)},${f(hy-ry*1.28)} ${f(cx+rx*1.05)},${f(y)}Z M${f(cx-rx*1.12)},${f(y)} Q${f(cx)},${f(y+ry*.34)} ${f(cx+rx*1.12)},${f(y)} Q${f(cx)},${f(y+ry*.12)} ${f(cx-rx*1.12)},${f(y)}Z`,
   deco:`M${f(cx)},${f(hy-ry*1.25)} L${f(cx)},${f(y)} M${f(cx-rx*.6)},${f(hy-ry*1.1)} Q${f(cx-rx*.45)},${f(hy-ry*.7)} ${f(cx-rx*.5)},${f(y)} M${f(cx+rx*.6)},${f(hy-ry*1.1)} Q${f(cx+rx*.45)},${f(hy-ry*.7)} ${f(cx+rx*.5)},${f(y)}`}}},
 crown:{label:'Crown',z:6,tabs:'hat',sec:'hats',c1:'#E8B931',make:b=>{const{cx,hy,rx,ry}=b,f=f1,y0=hy-ry*.7,y1=hy-ry*1.0,top=hy-ry*1.5,w=rx*.92;
  return{d:`M${f(cx-w)},${f(y0)} L${f(cx-w*1.05)},${f(top+ry*.1)} L${f(cx-w*.55)},${f(y1)} L${f(cx-w*.28)},${f(top)} L${f(cx)},${f(y1-ry*.04)} L${f(cx+w*.28)},${f(top)} L${f(cx+w*.55)},${f(y1)} L${f(cx+w*1.05)},${f(top+ry*.1)} L${f(cx+w)},${f(y0)} Q${f(cx)},${f(y0+ry*.08)} ${f(cx-w)},${f(y0)}Z`,
   deco:`M${f(cx-w)},${f(y0-ry*.12)} Q${f(cx)},${f(y0-ry*.04)} ${f(cx+w)},${f(y0-ry*.12)} `+[-.55,0,.55].map(k=>`M${f(cx+w*k+3)},${f(y0-ry*.2)} a3,3 0 1 0 -6,0 a3,3 0 1 0 6,0`).join(' ')}}},
 tiara:{label:'Tiara',z:6,tabs:'hat',sec:'hats',c1:'#C9D3E0',make:b=>{const{cx,hy,rx,ry}=b,f=f1,y=hy-ry*.62,w=rx*.98;
  return{d:`M${f(cx-w)},${f(y+ry*.06)} Q${f(cx)},${f(hy-ry*1.02)} ${f(cx+w)},${f(y+ry*.06)} L${f(cx+w*.96)},${f(y-ry*.02)} Q${f(cx+w*.5)},${f(hy-ry*1.0)} ${f(cx+w*.2)},${f(hy-ry*1.06)} L${f(cx)},${f(hy-ry*1.36)} L${f(cx-w*.2)},${f(hy-ry*1.06)} Q${f(cx-w*.5)},${f(hy-ry*1.0)} ${f(cx-w*.96)},${f(y-ry*.02)}Z`,
   deco:`M${f(cx+3.5)},${f(hy-ry*1.12)} a3.5,3.5 0 1 0 -7,0 a3.5,3.5 0 1 0 7,0`}}},
 flowers:{label:'Flower crown',z:6,tabs:'hat',sec:'hats',c1:'#D6409F',make:b=>{const{cx,hy,rx,ry}=b,f=f1;let d='',deco='';for(let i=0;i<9;i++){const a=Math.PI*(.06+.88*i/8),x=cx-Math.cos(a)*rx*1.0,y=hy-ry*.55-Math.sin(a)*ry*.5,r=rx*(i%2?.13:.17);
   d+=`M${f(x+r)},${f(y)} a${f(r)},${f(r)} 0 1 0 ${f(-2*r)},0 a${f(r)},${f(r)} 0 1 0 ${f(2*r)},0Z `;deco+=`M${f(x+r*.35)},${f(y)} a${f(r*.35)},${f(r*.35)} 0 1 0 ${f(-r*.7)},0 a${f(r*.35)},${f(r*.35)} 0 1 0 ${f(r*.7)},0 `}return{d,deco}}},
 hijab:{label:'Hijab',z:6,tabs:'hat',sec:'wraps',cover:2,eo:1,c1:'#5B5BD6',make:b=>{const{cx,hy,rx,ry,shY,sw,hd}=b,f=f1,fx=rx*.8,fy=ry*.9,fc=hy+ry*.06,bot=shY+hd*.62,w=Math.max(sw*.92,rx*1.55);
  return{d:`M${f(cx)},${f(hy-ry*1.2)} C${f(cx+rx*.85)},${f(hy-ry*1.22)} ${f(cx+rx*1.32)},${f(hy-ry*.6)} ${f(cx+rx*1.3)},${f(hy+ry*.3)} C${f(cx+rx*1.3)},${f(hy+ry*.9)} ${f(cx+w*.9)},${f(shY-hd*.05)} ${f(cx+w)},${f(shY+hd*.25)} Q${f(cx+w*1.02)},${f(bot)} ${f(cx+w*.6)},${f(bot)} Q${f(cx)},${f(bot+hd*.14)} ${f(cx-w*.6)},${f(bot)} Q${f(cx-w*1.02)},${f(bot)} ${f(cx-w)},${f(shY+hd*.25)} C${f(cx-w*.9)},${f(shY-hd*.05)} ${f(cx-rx*1.3)},${f(hy+ry*.9)} ${f(cx-rx*1.3)},${f(hy+ry*.3)} C${f(cx-rx*1.32)},${f(hy-ry*.6)} ${f(cx-rx*.85)},${f(hy-ry*1.22)} ${f(cx)},${f(hy-ry*1.2)}Z M${f(cx+fx)},${f(fc)} a${f(fx)},${f(fy)} 0 1 0 ${f(-2*fx)},0 a${f(fx)},${f(fy)} 0 1 0 ${f(2*fx)},0Z`,
   deco:`M${f(cx-rx*.9)},${f(fc+fy*.85)} Q${f(cx)},${f(fc+fy*1.35)} ${f(cx+rx*.9)},${f(fc+fy*.85)} M${f(cx-w*.7)},${f(shY+hd*.2)} Q${f(cx-w*.3)},${f(shY+hd*.4)} ${f(cx)},${f(bot-hd*.05)} M${f(cx+w*.75)},${f(shY+hd*.15)} Q${f(cx+w*.45)},${f(shY+hd*.45)} ${f(cx+w*.2)},${f(bot)}`}}},
 turban:{label:'Turban',z:6,tabs:'hat',sec:'wraps',cover:1,c1:'#E8731C',make:b=>{const{cx,hy,rx,ry}=b,f=f1,e=hy-ry*.42;
  return{d:`M${f(cx-rx*1.12)},${f(hy-ry*.18)} C${f(cx-rx*1.3)},${f(hy-ry*1.2)} ${f(cx-rx*.6)},${f(hy-ry*1.62)} ${f(cx)},${f(hy-ry*1.6)} C${f(cx+rx*.6)},${f(hy-ry*1.62)} ${f(cx+rx*1.3)},${f(hy-ry*1.2)} ${f(cx+rx*1.12)},${f(hy-ry*.18)} Q${f(cx+rx*.6)},${f(e-ry*.1)} ${f(cx)},${f(e+ry*.04)} Q${f(cx-rx*.6)},${f(e-ry*.1)} ${f(cx-rx*1.12)},${f(hy-ry*.18)}Z`,
   deco:[.35,.6,.85].map(k=>`M${f(cx)},${f(e-ry*(k-.3)*.5)} Q${f(cx-rx*.5)},${f(hy-ry*(.55+k*.55))} ${f(cx-rx*(1.12-k*.12))},${f(hy-ry*(.3+k*.75))} M${f(cx)},${f(e-ry*(k-.1)*.9)} Q${f(cx+rx*.5)},${f(hy-ry*(.7+k*.6))} ${f(cx+rx*(1.12-k*.1))},${f(hy-ry*(.25+k*.75))}`).join(' ')}}},
 gele:{label:'Gele head wrap',z:6,tabs:'hat',sec:'wraps',cover:1,c1:'#2A9259',make:b=>{const g=geleRaw(b),lim=b.hy-b.ry,sq=q=>q.replace(/(-?[\d.]+),(-?[\d.]+)/g,(m,x,y)=>x+','+f1(+y<lim?lim-(lim-+y)*.5:+y));return{d:sq(g.d),deco:sq(g.deco)}}},
 geleX:{make:b=>{const{cx,hy,rx,ry}=b,f=f1,e=hy-ry*.45;
  return{d:`M${f(cx-rx*1.1)},${f(hy-ry*.2)} C${f(cx-rx*1.35)},${f(hy-ry*.9)} ${f(cx-rx*1.6)},${f(hy-ry*1.5)} ${f(cx-rx*1.2)},${f(hy-ry*1.8)} Q${f(cx-rx*.9)},${f(hy-ry*1.55)} ${f(cx-rx*.35)},${f(hy-ry*1.5)} Q${f(cx-rx*.2)},${f(hy-ry*1.9)} ${f(cx+rx*.3)},${f(hy-ry*1.98)} Q${f(cx+rx*.25)},${f(hy-ry*1.6)} ${f(cx+rx*.55)},${f(hy-ry*1.5)} Q${f(cx+rx*1.1)},${f(hy-ry*1.7)} ${f(cx+rx*1.55)},${f(hy-ry*1.72)} C${f(cx+rx*1.55)},${f(hy-ry*1.3)} ${f(cx+rx*1.3)},${f(hy-ry*.8)} ${f(cx+rx*1.1)},${f(hy-ry*.2)} Q${f(cx)},${f(e-ry*.18)} ${f(cx-rx*1.1)},${f(hy-ry*.2)}Z`,
   deco:`M${f(cx-rx*1.08)},${f(hy-ry*.65)} Q${f(cx)},${f(hy-ry*1.0)} ${f(cx+rx*1.08)},${f(hy-ry*.65)} M${f(cx-rx*1.12)},${f(hy-ry*1.05)} Q${f(cx)},${f(hy-ry*1.35)} ${f(cx+rx*1.15)},${f(hy-ry*1.05)} M${f(cx-rx*.35)},${f(hy-ry*1.5)} Q${f(cx-rx*.8)},${f(hy-ry*1.7)} ${f(cx-rx*1.12)},${f(hy-ry*1.72)} M${f(cx+rx*.55)},${f(hy-ry*1.5)} Q${f(cx+rx*.3)},${f(hy-ry*2.0)} ${f(cx+rx*.28)},${f(hy-ry*1.9)}`}}},
 scarf:{label:'Head scarf',z:6,tabs:'hat',sec:'wraps',cover:1,c1:'#E5484D',make:b=>{const{cx,hy,rx,ry}=b,f=f1;
  return{d:`M${f(cx-rx*1.08)},${f(hy-ry*.05)} C${f(cx-rx*1.2)},${f(hy-ry*1.25)} ${f(cx+rx*1.2)},${f(hy-ry*1.25)} ${f(cx+rx*1.08)},${f(hy-ry*.05)} L${f(cx+rx*1.22)},${f(hy+ry*.25)} L${f(cx+rx*1.55)},${f(hy+ry*.95)} L${f(cx+rx*1.3)},${f(hy+ry*1.05)} L${f(cx+rx*1.1)},${f(hy+ry*.4)} L${f(cx+rx*1.02)},${f(hy+ry*.1)} Q${f(cx)},${f(hy-ry*.72)} ${f(cx-rx*1.02)},${f(hy+ry*.1)}Z`,
   deco:`M${f(cx-rx*.9)},${f(hy-ry*.45)} Q${f(cx)},${f(hy-ry*.9)} ${f(cx+rx*.9)},${f(hy-ry*.45)} M${f(cx+rx*1.15)},${f(hy+ry*.22)} a${f(rx*.1)},${f(rx*.1)} 0 1 0 0.1,0`}}},
 bandana:{label:'Bandana band',z:6,tabs:'hat',sec:'wraps',c1:'#2F72D6',make:b=>{const{cx,hy,rx,ry}=b,f=f1,y=hy-ry*.62,h=ry*.2;
  return{d:`M${f(cx-rx*1.06)},${f(y+h*.9)} Q${f(cx)},${f(y-h*1.3)} ${f(cx+rx*1.06)},${f(y+h*.9)} L${f(cx+rx*1.02)},${f(y+h*1.9)} Q${f(cx)},${f(y-h*.2)} ${f(cx-rx*1.02)},${f(y+h*1.9)}Z M${f(cx+rx*1.02)},${f(y+h*1.2)} L${f(cx+rx*1.45)},${f(y+h*.6)} L${f(cx+rx*1.4)},${f(y+h*2.2)}Z`}}},
 hoops:{label:'Hoop earrings',z:7,tabs:'',sec:'jewel',eo:1,c1:'#E8B931',make:b=>{const{cx,hy,rx,ry}=b,f=f1,r=rx*.17,t=Math.max(1.6,r*.22);let d='';for(const g of[-1,1]){const x=cx+g*rx*1.06,y=hy+ry*.48+r;d+=`M${f(x+r)},${f(y)} a${f(r)},${f(r)} 0 1 0 ${f(-2*r)},0 a${f(r)},${f(r)} 0 1 0 ${f(2*r)},0Z M${f(x+r-t)},${f(y)} a${f(r-t)},${f(r-t)} 0 1 0 ${f(-2*(r-t))},0 a${f(r-t)},${f(r-t)} 0 1 0 ${f(2*(r-t))},0Z `}return{d}}},
 studs:{label:'Stud earrings',z:7,tabs:'',sec:'jewel',c1:'#C9D3E0',make:b=>{const{cx,hy,rx,ry}=b,f=f1,r=Math.max(2.2,rx*.065);let d='';for(const g of[-1,1]){const x=cx+g*rx*1.06,y=hy+ry*.4;d+=`M${f(x+r)},${f(y)} a${f(r)},${f(r)} 0 1 0 ${f(-2*r)},0 a${f(r)},${f(r)} 0 1 0 ${f(2*r)},0Z `}return{d}}},
 drops:{label:'Drop earrings',z:7,tabs:'',sec:'jewel',c1:'#2A9259',make:b=>{const{cx,hy,rx,ry}=b,f=f1,r=rx*.09;let d='',deco='';for(const g of[-1,1]){const x=cx+g*rx*1.06,y=hy+ry*.42,y2=y+ry*.32;d+=`M${f(x-1)},${f(y)} L${f(x+1)},${f(y)} L${f(x+1)},${f(y2-r)} L${f(x-1)},${f(y2-r)}Z M${f(x)},${f(y2-r*1.6)} Q${f(x+r*1.2)},${f(y2)} ${f(x)},${f(y2+r)} Q${f(x-r*1.2)},${f(y2)} ${f(x)},${f(y2-r*1.6)}Z `}return{d}}},
 necklace:{label:'Necklace',z:7,tabs:'',sec:'jewel',c1:'#E8B931',make:b=>{const{cx,shY,nw,hd}=b,f=f1,y=shY+hd*.2,w=nw+6,t=2.4,pr=hd*.05;
  return{d:`M${f(cx-w)},${f(shY-4)} Q${f(cx-w*.9)},${f(y)} ${f(cx)},${f(y)} Q${f(cx+w*.9)},${f(y)} ${f(cx+w)},${f(shY-4)} L${f(cx+w-t)},${f(shY-4)} Q${f(cx+w*.88-t)},${f(y-t)} ${f(cx)},${f(y-t)} Q${f(cx-w*.88+t)},${f(y-t)} ${f(cx-w+t)},${f(shY-4)}Z M${f(cx)},${f(y-1)} L${f(cx+pr)},${f(y+pr*1.1)} L${f(cx)},${f(y+pr*2.4)} L${f(cx-pr)},${f(y+pr*1.1)}Z`}}},
 beads:{label:'Bead necklace',z:7,tabs:'',sec:'jewel',c1:'#E5484D',make:b=>{const{cx,shY,nw,hd}=b,f=f1,w=nw+8,dep=hd*.24,r=Math.max(2.4,hd*.028);let d='';for(let i=0;i<=12;i++){const t=i/12,x=cx-w+2*w*t,y=shY-3+dep*Math.sin(Math.PI*t);d+=`M${f(x+r)},${f(y)} a${f(r)},${f(r)} 0 1 0 ${f(-2*r)},0 a${f(r)},${f(r)} 0 1 0 ${f(2*r)},0Z `}return{d}}},
 nosestud:{label:'Nose stud',z:7,tabs:'',sec:'jewel',c1:'#C9D3E0',make:b=>{const{cx,hy,rx,ry}=b,f=f1,r=Math.max(1.6,rx*.05),x=cx+rx*.14,y=hy+ry*(b.kid?.45:.43);return{d:`M${f(x+r)},${f(y)} a${f(r)},${f(r)} 0 1 0 ${f(-2*r)},0 a${f(r)},${f(r)} 0 1 0 ${f(2*r)},0Z`}}},
 glasses:{label:'Glasses',z:7,tabs:'',sec:'jewel',eo:1,c1:'#1E1B2E',make:b=>glassesP(b,false)},
 sunnies:{label:'Sunglasses',z:7,tabs:'',sec:'jewel',c1:'#1E1B2E',make:b=>glassesP(b,true)},
 shoes:{label:'Shoes',z:1,tabs:'',make:b=>{const y=(b.ankleY+b.footY)/2+2;let d='';for(const g of[-1,1]){const x=b.cx+g*(legGeom(b).X(1)+1),f=f1;d+=`M${f(x-g*16)},${f(y+2)} Q${f(x-g*16)},${f(y-10)} ${f(x-g*4)},${f(y-10)} L${f(x+g*6)},${f(y-9)} Q${f(x+g*17)},${f(y-7)} ${f(x+g*17)},${f(y+3)} Q${f(x+g*17)},${f(y+10)} ${f(x)},${f(y+10)} Q${f(x-g*16)},${f(y+10)} ${f(x-g*16)},${f(y+2)}Z `}
  return{d,deco:[-1,1].map(g=>{const x=b.cx+g*(legGeom(b).X(1)+1);return`M${f1(x-g*15)},${f1(y+6)} Q${f1(x)},${f1(y+8)} ${f1(x+g*16)},${f1(y+6)}`}).join(' ')}}},
 bag:{label:'Bag',z:7,tabs:'',make:b=>{const x=b.cx+b.armX,y=b.wristY+6;return{d:`M${x-17},${y} L${x+17},${y} L${x+20},${y+32} Q${x},${y+38} ${x-20},${y+32}Z`,deco:`M${x-10},${y} Q${x},${y-26} ${x+10},${y} M${x-17},${y+8} L${x+17},${y+8}`}}}};
function icon(t){const b=body('kidg'),g=G[t].make(b),m=`<path d="${g.d}" fill="${G[t].c1||'#F5C02B'}" stroke="${INK}" stroke-width="${G[t].sec==='jewel'?2:4}"${G[t].eo?' fill-rule="evenodd"':''}/>`,q=bboxOf(m),s=Math.max(q.width,q.height)+10;return`<svg viewBox="${q.x+q.width/2-s/2} ${q.y+q.height/2-s/2} ${s} ${s}" aria-hidden="true">${m}</svg>`}

/* ---------- prints ---------- */
const PATS={solid:'Solid',stripes:'Stripes',vstripes:'Pinstripe',dots:'Dots',checks:'Gingham',plaid:'Plaid',hearts:'Hearts',stars:'Stars',flowers:'Flowers',zig:'Zigzag',rainbow:'Rainbow',houndstooth:'Houndstooth',herringbone:'Herringbone',seersucker:'Seersucker',
 denim:'Denim',tweed:'Tweed',velvet:'Velvet',satin:'Satin',corduroy:'Corduroy',knit:'Knit',linen:'Linen',flannel:'Flannel',leather:'Leather',fur:'Faux fur',quilted:'Quilted',terry:'Terry cloth',eyelet:'Eyelet',lace:'Lace',sequins:'Sequins',
 paisley:'Paisley (Iran)',termeh:'Termeh (Iran)',suzani:'Suzani (Uzbekistan)',ikat:'Ikat (Central Asia)',kente:'Kente-style strips (Ghana)',mudcloth:'Mudcloth (Mali)',adire:'Adire (Nigeria)',batik:'Batik (Indonesia)',shibori:'Shibori (Japan)',sashiko:'Sashiko (Japan)',andean:'Andean steps (Peru)',fairisle:'Fair Isle (Scotland)',ajrak:'Ajrak (Pakistan)',tartan:'Tartan (Scotland)'};
const PGRP=[['Prints',['solid','stripes','vstripes','dots','checks','plaid','hearts','stars','flowers','zig','rainbow','houndstooth','herringbone','seersucker']],['Textures',['denim','tweed','velvet','satin','corduroy','knit','linen','flannel','leather','fur','quilted','terry','eyelet','lace','sequins']],['From around the world',['paisley','termeh','suzani','ikat','kente','mudcloth','adire','batik','shibori','sashiko','andean','fairisle','ajrak','tartan']]];
const PSZ={stripes:14,denim:8,tweed:12,rainbow:36,corduroy:8,knit:12,linen:8,flannel:12,leather:16,fur:12,velvet:24,satin:28,sequins:10,terry:8,paisley:28,termeh:24,suzani:32,ikat:24,kente:32,mudcloth:24,adire:24,batik:24,shibori:24,sashiko:20,andean:24,fairisle:24,ajrak:24,tartan:32,houndstooth:16,herringbone:12,seersucker:12,quilted:20,eyelet:14,lace:20};
function patInner(p,c1,c2,s){c1=hex(c1);c2=hex(c2);const r=`<rect width="${s}" height="${s}" fill="${c1}"/>`,h=s/2;
 switch(p){case'stripes':return r+`<rect width="${s}" height="${h}" fill="${c2}"/>`;
 case'vstripes':return r+`<rect width="${s*.18}" height="${s}" fill="${c2}"/>`;
 case'dots':return r+`<circle cx="${h}" cy="${h}" r="${s*.2}" fill="${c2}"/>`;
 case'checks':return r+`<rect width="${h}" height="${s}" fill="${c2}" opacity=".5"/><rect width="${s}" height="${h}" fill="${c2}" opacity=".5"/>`;
 case'plaid':return r+`<rect y="${s*.35}" width="${s}" height="${s*.3}" fill="${c2}" opacity=".55"/><rect x="${s*.35}" width="${s*.3}" height="${s}" fill="${c2}" opacity=".55"/><rect y="${s*.48}" width="${s}" height="${s*.04}" fill="${INK}" opacity=".5"/><rect x="${s*.48}" width="${s*.04}" height="${s}" fill="${INK}" opacity=".5"/>`;
 case'hearts':return r+`<path d="M${h},${s*.78} C${s*.05},${s*.45} ${s*.2},${s*.12} ${h},${s*.34} C${s*.8},${s*.12} ${s*.95},${s*.45} ${h},${s*.78}Z" fill="${c2}"/>`;
 case'stars':{let pts=[];for(let i=0;i<10;i++){const a=Math.PI/5*i-Math.PI/2,rr=i%2?s*.15:s*.36;pts.push(f1(h+rr*Math.cos(a))+','+f1(h+rr*Math.sin(a)))}return r+`<polygon points="${pts.join(' ')}" fill="${c2}"/>`}
 case'flowers':{let o=r;for(let i=0;i<5;i++){const a=Math.PI*2/5*i;o+=`<circle cx="${f1(h+Math.cos(a)*s*.17)}" cy="${f1(h+Math.sin(a)*s*.17)}" r="${s*.13}" fill="${c2}"/>`}return o+`<circle cx="${h}" cy="${h}" r="${s*.09}" fill="#F5C02B"/>`}
 case'denim':return r+`<path d="M0,${s} L${s},0 M${-h},${h} L${h},${-h} M${h},${s+h} L${s+h},${h}" stroke="${c2}" stroke-width="${s*.08}" opacity=".5"/>`;
 case'zig':return r+`<path d="M0,${s*.6} L${s*.25},${s*.3} L${s*.5},${s*.6} L${s*.75},${s*.3} L${s},${s*.6}" fill="none" stroke="${c2}" stroke-width="${s*.12}"/>`;
 case'tweed':{const d=shade(c1,-.3),l=shade(c1,.25);let o=r;for(let y=0;y<s;y+=3)for(let x=0;x<s;x+=3){const k=((x/3)+(y/3))%2,c=k?d:l;o+=`<path d="M${x},${y+(k?0:3)} l3,${k?3:-3}" stroke="${c}" stroke-width="1.1" opacity=".55"/>`}return o+`<rect x="${s*.2}" y="${s*.15}" width="1.6" height="1.2" fill="${c2}"/><rect x="${s*.65}" y="${s*.55}" width="1.4" height="1.4" fill="${c2}"/><rect x="${s*.4}" y="${s*.8}" width="1.2" height="1.4" fill="${d}"/><rect x="${s*.85}" y="${s*.3}" width="1.2" height="1.2" fill="${l}"/>`}
 case'rainbow':return['#E5484D','#E8731C','#F5C02B','#2A9259','#2F72D6','#8E4EC6'].map((c,i)=>`<rect y="${f1(i*s/6)}" width="${s}" height="${f1(s/6+.3)}" fill="${c}"/>`).join('');
 case'houndstooth':return r+`<path d="M0,0 h${h} l${h},${h} v${h} h${-h} l${-h},${-h}z M${h},0 l${h*.5},0 l${-h*.5},${-h*.5}z" fill="${c2}"/><path d="M${h},${h} l${h*.5},${-h*.5} v${h*.5}z M0,${h} l${-h*.5},${h*.5} h${h*.5}z" fill="${c2}"/>`;
 case'herringbone':return r+`<path d="M0,0 L${h},${h} L0,${s} M${h},0 L${s},${h} L${h},${s}" fill="none" stroke="${c2}" stroke-width="${s*.14}" opacity=".7"/>`;
 case'seersucker':return r+`<rect x="0" width="${s*.42}" height="${s}" fill="${c2}"/><path d="M${s*.21},0 v${s}" stroke="#fff" stroke-width="1" opacity=".35" stroke-dasharray="2 2"/>`;
 case'velvet':return`<rect width="${s}" height="${s}" fill="${shade(c1,-.18)}"/><path d="M0,${s*.25} Q${h},${s*.05} ${s},${s*.25} L${s},${s*.65} Q${h},${s*.45} 0,${s*.65}z" fill="${shade(c1,.12)}" opacity=".55"/><rect width="${s}" height="${s}" fill="${c1}" opacity=".35"/>`;
 case'satin':return r+`<path d="M0,${s*.3} L${s},0 L${s},${s*.2} L0,${s*.5}z" fill="#fff" opacity=".28"/><path d="M0,${s*.85} L${s},${s*.55} L${s},${s*.62} L0,${s*.92}z" fill="#fff" opacity=".14"/>`;
 case'corduroy':return r+`<rect width="${s*.35}" height="${s}" fill="${shade(c1,-.22)}"/><rect x="${s*.5}" width="${s*.2}" height="${s}" fill="${shade(c1,.15)}" opacity=".6"/>`;
 case'knit':return r+`<path d="M${s*.08},${s*.15} L${s*.25},${s*.8} L${s*.42},${s*.15} M${s*.58},${s*.15} L${s*.75},${s*.8} L${s*.92},${s*.15}" fill="none" stroke="${shade(c1,-.28)}" stroke-width="${s*.1}" stroke-linecap="round"/>`;
 case'linen':return r+`<path d="M0,1.5 h${s} M0,5.5 h${s*.6} M1.5,0 v${s} M5.5,${s*.3} v${s*.7}" stroke="${shade(c1,-.12)}" stroke-width=".8" opacity=".8"/><path d="M3,0 v${s}" stroke="${shade(c1,.2)}" stroke-width=".6"/>`;
 case'flannel':return r+`<rect y="${s*.4}" width="${s}" height="${s*.2}" fill="${c2}" opacity=".35"/><rect x="${s*.4}" width="${s*.2}" height="${s}" fill="${c2}" opacity=".35"/>`+[[2,3],[8,9],[5,6],[10,2]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r=".8" fill="#fff" opacity=".3"/>`).join('');
 case'leather':return r+`<path d="M2,4 q3,-2 5,1 M9,11 q2,-3 5,-1 M3,13 q2,1 3,-1 M11,3 q1,2 3,1" fill="none" stroke="${shade(c1,-.3)}" stroke-width=".7" opacity=".7"/><circle cx="12" cy="7" r=".6" fill="${shade(c1,-.35)}"/>`;
 case'fur':{let o=r;for(let i=0;i<8;i++){const x=(i*5)%s,y=(i*7)%s;o+=`<path d="M${x},${y} q2,3 1,6" fill="none" stroke="${i%2?shade(c1,.3):shade(c1,-.25)}" stroke-width="1.2" stroke-linecap="round"/>`}return o}
 case'quilted':return r+`<path d="M0,0 L${s},${s} M${s},0 L0,${s}" stroke="${shade(c1,-.35)}" stroke-width="1" stroke-dasharray="2 1.5"/><path d="M${h},${s*.1} L${s*.9},${h} L${h},${s*.9} L${s*.1},${h}z" fill="#fff" opacity=".12"/>`;
 case'terry':{let o=r;for(let y=2;y<s;y+=4)for(let x=2;x<s;x+=4)o+=`<circle cx="${x}" cy="${y}" r="1.3" fill="none" stroke="${shade(c1,-.18)}" stroke-width=".8"/>`;return o}
 case'eyelet':return r+`<ellipse cx="${h}" cy="${s*.3}" rx="${s*.12}" ry="${s*.18}" fill="${c2}" stroke="${shade(c1,-.3)}" stroke-width=".6"/><circle cx="${s*.15}" cy="${s*.8}" r="${s*.08}" fill="${c2}" stroke="${shade(c1,-.3)}" stroke-width=".6"/><circle cx="${s*.85}" cy="${s*.8}" r="${s*.08}" fill="${c2}" stroke="${shade(c1,-.3)}" stroke-width=".6"/>`;
 case'lace':return r+`<circle cx="${h}" cy="${h}" r="${s*.3}" fill="none" stroke="${c2}" stroke-width="1.4"/>`+[0,1,2,3,4,5].map(i=>{const a=i*Math.PI/3;return`<circle cx="${f1(h+Math.cos(a)*s*.3)}" cy="${f1(h+Math.sin(a)*s*.3)}" r="${s*.07}" fill="${c2}"/>`}).join('')+`<path d="M0,0 L${s*.2},${s*.2} M${s},0 L${s*.8},${s*.2} M0,${s} L${s*.2},${s*.8} M${s},${s} L${s*.8},${s*.8}" stroke="${c2}" stroke-width="1"/>`;
 case'sequins':return r+`<circle cx="${s*.25}" cy="${s*.25}" r="${s*.24}" fill="${c2}" opacity=".85" stroke="${shade(c2,-.3)}" stroke-width=".5"/><circle cx="${s*.75}" cy="${s*.75}" r="${s*.24}" fill="${c2}" opacity=".85" stroke="${shade(c2,-.3)}" stroke-width=".5"/><circle cx="${s*.2}" cy="${s*.2}" r="${s*.07}" fill="#fff" opacity=".7"/><circle cx="${s*.7}" cy="${s*.7}" r="${s*.07}" fill="#fff" opacity=".7"/>`;
 case'paisley':{const bo=(x,y,k,c)=>`<path d="M${x},${y} c${-5*k},${-2*k} ${-6*k},${-9*k} 0,${-10*k} c${5*k},${0} ${6*k},${6*k} ${2*k},${10*k} c${-1*k},${1*k} ${-2*k},${3*k} ${-1*k},${5*k} c${-2*k},${-1*k} ${-2*k},${-3*k} ${-1*k},${-5*k}z" fill="${c}" stroke="${shade(c,-.35)}" stroke-width=".6"/>`;return r+bo(s*.32,s*.55,1.25,c2)+`<circle cx="${s*.3}" cy="${s*.33}" r="1.6" fill="${c1}"/>`+bo(s*.82,s*1.02,.8,shade(c2,.25))}
 case'termeh':return r+`<path d="M0,${s*.12} h${s} M0,${s*.88} h${s}" stroke="${c2}" stroke-width="1.2" opacity=".7"/><path d="M${h},${s*.75} c-4,-1 -5,-6 0,-8 c3,0 4,4 1,6 c-.5,.6 -1,1.4 -1,2z" fill="${c2}"/><circle cx="${h}" cy="${s*.45}" r="1.2" fill="${shade(c2,.4)}"/><circle cx="0" cy="${h}" r="1.4" fill="${c2}"/><circle cx="${s}" cy="${h}" r="1.4" fill="${c2}"/>`;
 case'suzani':return r+`<circle cx="${h}" cy="${h}" r="${s*.32}" fill="${c2}"/><circle cx="${h}" cy="${h}" r="${s*.22}" fill="${c1}"/><circle cx="${h}" cy="${h}" r="${s*.12}" fill="${c2}"/>`+[0,1,2,3,4,5,6,7].map(i=>{const a=i*Math.PI/4;return`<ellipse cx="${f1(h+Math.cos(a)*s*.4)}" cy="${f1(h+Math.sin(a)*s*.4)}" rx="${s*.06}" ry="${s*.035}" transform="rotate(${i*45} ${f1(h+Math.cos(a)*s*.4)} ${f1(h+Math.sin(a)*s*.4)})" fill="${shade(c2,-.2)}"/>`}).join('');
 case'ikat':return r+`<path d="M${h},${s*.05} L${s*.85},${h} L${h},${s*.95} L${s*.15},${h}z" fill="${c2}"/><path d="M${h},${s*.22} L${s*.68},${h} L${h},${s*.78} L${s*.32},${h}z" fill="${c1}"/><path d="M${s*.13},${h} h3 M${s*.85},${h} h-3 M${h},${s*.05} v2" stroke="${c2}" stroke-width="2" opacity=".6"/><path d="M${h-3},${s*.3} h6 M${h-4},${s*.7} h8" stroke="${c1}" stroke-width="1.2" opacity=".6"/>`;
 case'kente':return r+`<rect width="${h}" height="${h}" fill="#F5C02B"/><rect x="${h}" y="${h}" width="${h}" height="${h}" fill="#F5C02B"/><rect x="${h}" width="${h}" height="${h}" fill="${c2}"/><rect y="${h}" width="${h}" height="${h}" fill="#2A9259"/>`+[2,5,8,11].map(y=>`<rect y="${y}" width="${h}" height="1.4" fill="${c1}" opacity=".9"/><rect x="${h}" y="${y+h}" width="${h}" height="1.4" fill="${c1}" opacity=".9"/>`).join('');
 case'mudcloth':return r+`<path d="M0,${s*.2} h${s} M0,${s*.8} h${s}" stroke="${c2}" stroke-width="1.6"/><path d="M${s*.15},${s*.4} l3,4 l3,-4 l3,4 l3,-4 l3,4" fill="none" stroke="${c2}" stroke-width="1.4"/>`+[4,10,16,22].map(x=>`<circle cx="${x}" cy="${s*.08}" r="1" fill="${c2}"/><circle cx="${x+3}" cy="${s*.92}" r="1" fill="${c2}"/>`).join('');
 case'adire':return r+`<circle cx="${h}" cy="${h}" r="${s*.3}" fill="none" stroke="${c2}" stroke-width="2.2"/><circle cx="${h}" cy="${h}" r="${s*.12}" fill="${c2}"/><circle cx="0" cy="0" r="${s*.14}" fill="${c2}" opacity=".7"/><circle cx="${s}" cy="${s}" r="${s*.14}" fill="${c2}" opacity=".7"/><circle cx="${s}" cy="0" r="${s*.14}" fill="${c2}" opacity=".7"/><circle cx="0" cy="${s}" r="${s*.14}" fill="${c2}" opacity=".7"/>`;
 case'batik':return r+`<path d="M2,3 l4,3 l5,-2 l6,5 l4,-1 M1,14 l5,2 l3,5 l6,-1 M12,12 l3,-4 l6,3" fill="none" stroke="${c2}" stroke-width=".8" opacity=".6"/><circle cx="${h}" cy="${h}" r="${s*.18}" fill="${c2}" opacity=".75"/><circle cx="${h}" cy="${h}" r="${s*.07}" fill="${c1}"/>`;
 case'shibori':return r+`<circle cx="${h}" cy="${h}" r="${s*.34}" fill="none" stroke="${c2}" stroke-width="1.4" opacity=".8" stroke-dasharray="3 1.5"/><circle cx="${h}" cy="${h}" r="${s*.2}" fill="none" stroke="${c2}" stroke-width="1.2" opacity=".7"/><circle cx="${h}" cy="${h}" r="${s*.06}" fill="${c2}" opacity=".7"/>`;
 case'sashiko':return r+`<path d="M0,${h} L${h},0 L${s},${h} L${h},${s}z" fill="none" stroke="${c2}" stroke-width="1" stroke-dasharray="2 1.5"/><path d="M${h},0 v${s} M0,${h} h${s}" stroke="${c2}" stroke-width=".8" stroke-dasharray="2 1.5" opacity=".7"/>`;
 case'andean':return r+`<path d="M0,${s*.7} h${s*.2} v${-s*.15} h${s*.15} v${-s*.15} h${s*.3} v${s*.15} h${s*.15} v${s*.15} h${s*.2} v${s*.1} h${-s}z" fill="${c2}"/><rect y="${s*.88}" width="${s}" height="${s*.06}" fill="#F5C02B"/><rect y="${s*.1}" width="${s}" height="${s*.06}" fill="#E5484D"/>`;
 case'fairisle':return r+`<rect y="${s*.42}" width="${s}" height="${s*.16}" fill="${c2}"/><path d="M${h},${s*.06} l3,4 l-3,4 l-3,-4z M0,${s*.06} l3,4 l-3,4 M${s},${s*.06} l-3,4 l3,4" fill="${c2}"/><path d="M${s*.25},${s*.72} l2,2.5 l-2,2.5 l-2,-2.5z M${s*.75},${s*.72} l2,2.5 l-2,2.5 l-2,-2.5z" fill="${c2}"/>`;
 case'ajrak':return r+`<rect x="${s*.1}" y="${s*.1}" width="${s*.8}" height="${s*.8}" fill="none" stroke="${c2}" stroke-width="1"/><circle cx="${h}" cy="${h}" r="${s*.22}" fill="${c2}"/>`+[0,1,2,3].map(i=>{const a=i*Math.PI/2+Math.PI/4;return`<circle cx="${f1(h+Math.cos(a)*s*.3)}" cy="${f1(h+Math.sin(a)*s*.3)}" r="${s*.06}" fill="#E5484D"/>`}).join('')+`<circle cx="${h}" cy="${h}" r="${s*.08}" fill="${c1}"/>`;
 case'tartan':return r+`<rect y="${s*.3}" width="${s}" height="${s*.4}" fill="${c2}" opacity=".5"/><rect x="${s*.3}" width="${s*.4}" height="${s}" fill="${c2}" opacity=".5"/><rect y="${s*.48}" width="${s}" height="${s*.04}" fill="#F5C02B" opacity=".8"/><rect x="${s*.48}" width="${s*.04}" height="${s}" fill="#F5C02B" opacity=".8"/><rect y="${s*.1}" width="${s}" height="${s*.03}" fill="${INK}" opacity=".5"/><rect x="${s*.1}" width="${s*.03}" height="${s}" fill="${INK}" opacity=".5"/>`;
 default:return r}}
const okImg=u=>/^data:image\/(jpeg|png);base64,[A-Za-z0-9+/=]+$/.test(u||'');
function fillFor(it,pre,plain){if(plain)return['','#fff'];const id=pre+'f'+it.id;
 if(it.pat==='image'&&okImg(it.img))return[`<pattern id="${id}" width="70" height="70" patternUnits="userSpaceOnUse"><image href="${it.img}" width="70" height="70" preserveAspectRatio="xMidYMid slice"/></pattern>`,`url(#${id})`];
 if(!it.pat||it.pat==='solid')return['',hex(it.c1)];
 const s=PSZ[it.pat]||16;return[`<pattern id="${id}" width="${s}" height="${s}" patternUnits="userSpaceOnUse">${patInner(it.pat,it.c1,it.c2,s)}</pattern>`,`url(#${id})`]}
function itemInner(it,b,pre,plain){const g=G[it.t].make(b),[def,fill]=fillFor(it,pre,plain),cid=pre+'c'+it.id,sid=pre+'h'+it.id;
 const strokes=(it.strokes||[]).map(s=>`<polyline points="${s.p.map(q=>f1(q[0])+','+f1(q[1])).join(' ')}" fill="none" stroke="${plain?INK:hex(s.c)}" stroke-width="${+s.w||3}" stroke-linecap="round" stroke-linejoin="round"/>`).join('');
 const sh=plain?'':`<linearGradient id="${sid}" x1="0" x2="1"><stop offset="0" stop-color="#000" stop-opacity=".22"/><stop offset=".2" stop-color="#000" stop-opacity="0"/><stop offset=".45" stop-color="#fff" stop-opacity=".12"/><stop offset=".62" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".24"/></linearGradient>`;
 const fr=G[it.t].eo?' fill-rule="evenodd" clip-rule="evenodd"':'',sw=G[it.t].sec==='jewel'?1.2:2;
 return`<defs>${def}${sh}<clipPath id="${cid}"><path d="${g.d}"${fr}/></clipPath></defs><path d="${g.d}" fill="${fill}" stroke="${plain?INK:shade(hex(it.c1),-.45)}" stroke-width="${plain?sw:sw*.55}" stroke-linejoin="round"${fr}/>${plain?'':`<path d="${g.d}" fill="url(#${sid})" pointer-events="none"${fr}/>`}${strokes?`<g clip-path="url(#${cid})">${strokes}</g>`:''}${(g.fills||[]).map(([fd,fc])=>`<path d="${fd}" fill="${plain?'#fff':fc}" stroke="${plain?INK:shade(fc,-.35)}" stroke-width="${plain?1.5:.8}" pointer-events="none"/>`).join('')}${g.deco?`<path d="${g.deco}" fill="none" stroke="${plain?INK:shade(hex(it.c1),-.5)}" stroke-width="${plain?1.5:1}" opacity="${plain?.7:.6}"/>`:''}`}

/* ---------- state ---------- */
let st={doll:'kidg',size:'reg',skin:SKINS[1],hair:'long',hairColor:'#3b2417',eye:EYES[0],face:'oval',items:[],name:''},sel=null,mode='move',clip=null,undo=[],redo=[],nid=1,view3=false;
const snap=()=>JSON.stringify(st);
function push(){undo.push(snap());if(undo.length>60)undo.shift();redo=[]}
function restore(s){st=JSON.parse(s);nid=Math.max(1,...st.items.map(i=>i.id+1));if(!st.items.some(i=>i.id===sel))sel=null;syncDollUI();render()}
const cur=()=>st.items.find(i=>i.id===sel);

const svg=$('#stage');
const HND=[['head','Head','#8E4EC6'],['shoulders','Shoulders','#2F72D6'],['arms','Arms','#12A594'],['waist','Waist','#2A9259'],['hips','Hips','#E8731C'],['legs','Legs','#E5484D']];
function handlePos(b,k){const{cx}=b;return k==='head'?[cx,b.hy+b.ry]:k==='shoulders'?[cx+b.sw,b.shY+4]:k==='arms'?[cx+b.armX+4,b.wristY]:k==='waist'?[cx-b.ww-6,b.waistY]:k==='hips'?[cx-b.hw-6,b.hipY]:[cx,b.hipY+(b.ankleY-b.hipY)*.25]}
function handlesSVG(b){return HND.map(([k,l,c])=>{const[x,y]=handlePos(b,k),left=k==='waist'||k==='hips',lx=left?x-16:x+16;return`<g class="hnd" data-k="${k}" style="cursor:grab"><circle cx="${f1(x)}" cy="${f1(y)}" r="16" fill="${c}" opacity=".18"/><circle cx="${f1(x)}" cy="${f1(y)}" r="9" fill="${c}" stroke="#fff" stroke-width="2.5"/><text x="${f1(lx)}" y="${f1(y+4)}" text-anchor="${left?'end':'start'}" font-size="12" font-weight="800" fill="${c}" stroke="#fff" stroke-width="3" paint-order="stroke" font-family="Inter,sans-serif">${l}</text></g>`}).join('')}
function propFrom(k,p){const pr={...(st.prop||{}),[k]:1},b0=body(st.doll,st.size,pr),cx=b0.cx;let v=1;
 if(k==='head')v=(p.y-b0.top)/(2*b0.ry);else if(k==='shoulders')v=(p.x-cx)/b0.sw;else if(k==='waist')v=(cx-p.x-6)/b0.ww;else if(k==='hips')v=(cx-p.x-6)/b0.hw;
 else if(k==='arms')v=(p.y-b0.shY)/(b0.wristY-b0.shY);else if(k==='legs')v=(b0.ankleY-p.y)/((b0.ankleY-b0.hipY)*.75);
 return Math.round(Math.max(.45,Math.min(2.4,v))*100)/100}
function render(){const b=body(st.doll,st.size,st.prop);
 let o=`<rect width="360" height="600" fill="#fff"/>`+dollOr(b,st,false,'s');
 for(const it of st.items){if(!G[it.t])continue;o+=`<g class="item" data-id="${it.id}" transform="translate(${it.dx||0},${it.dy||0})" style="cursor:${mode==='draw'?'crosshair':'grab'}">${itemInner(it,b,'s',false)}</g>`}
 o+=`<g pointer-events="none">${hairDrape(b,st,'s')}</g>`;
 const c=cur();if(c)o+=`<path d="${G[c.t].make(b).d}" transform="translate(${c.dx||0},${c.dy||0})" fill="none" stroke="#2F72D6" stroke-width="3" stroke-dasharray="7 5" pointer-events="none"/>`;
 if(mode==='body')o+=handlesSVG(b);
 svg.innerHTML=o;
 /* VoiceOver reads what is on the doll (WCAG 1.1.1). Base tee and knee shorts are always on. */
 {const on=st.items.filter(x=>G[x.t]).map(x=>G[x.t].label.toLowerCase()),who=st.custom?'Your own character':st.name&&!/^My /.test(st.name)?st.name:((BODIES[st.doll]||{}).label||'Paper doll');svg.setAttribute('role','img');svg.setAttribute('aria-label',who+(on.length?', wearing '+on.join(', '):', in a plain tee and knee shorts')+(c?'. Picked: '+G[c.t].label:''))}
 $('#selName').textContent=c?'Picked: '+G[c.t].label:'Pick a piece of clothing on the doll.';
 if(c){$('#c1').value=hex(c.c1);$('#c2').value=hex(c.c2)}
 $$('#pats button').forEach(x=>x.classList.toggle('on',!!c&&x.dataset.p===(c.pat||'solid')));
 ['bCopy','bDup','bFwd','bBack','bDel','bSnap'].forEach(i=>$('#'+i).disabled=!c);$('#bPaste').disabled=!clip;
 $('#bUndo').disabled=!undo.length;$('#bRedo').disabled=!redo.length;
 if(view3)design3D();
 window.claude?.hot?.snapshot?.(()=>({st,nid,meas,view3,form:FORM.map(i=>[i,$('#'+i).value])}))}
const FORM=['pType','pGroup','pSize','pUnit','pPaper','paper','copies','rWhat','rFor','rWant','desName','ebQ','loreQ'];
function addItem(t,extra){push();const it={id:nid++,t,pat:'solid',c1:G[t].c1||$('#c1').value,c2:$('#c2').value,dx:0,dy:0,strokes:[],...extra};
 let i=st.items.findIndex(x=>(G[x.t]?.z||0)>G[t].z);if(i<0)i=st.items.length;st.items.splice(i,0,it);sel=it.id;render()}

/* pointer */
const pt=e=>{const p=svg.createSVGPoint();p.x=e.clientX;p.y=e.clientY;const m=svg.getScreenCTM();return m?p.matrixTransform(m.inverse()):{x:0,y:0}};
let drag=null;
svg.addEventListener('pointerdown',e=>{const g=e.target.closest('.item'),p=pt(e);
 if(mode==='body'){const h=e.target.closest('.hnd');if(!h)return;push();drag={hk:h.dataset.k,moved:false};svg.setPointerCapture(e.pointerId);e.preventDefault();return}
 if(mode==='draw'){const c=cur();if(!c){toast('Pick a piece of clothing first (press Move, then tap it)');return}
  push();const s={c:$('#penColor').value,w:+$('#penSize').value,p:[[p.x-(c.dx||0),p.y-(c.dy||0)]]};c.strokes=c.strokes||[];c.strokes.push(s);
  const live=document.createElementNS('http://www.w3.org/2000/svg','polyline');live.setAttribute('fill','none');live.setAttribute('stroke',hex(s.c));live.setAttribute('stroke-width',s.w);live.setAttribute('stroke-linecap','round');live.setAttribute('transform',`translate(${c.dx||0},${c.dy||0})`);svg.appendChild(live);
  drag={draw:s,live};svg.setPointerCapture(e.pointerId);return}
 if(!g){sel=null;render();return}
 const id=+g.dataset.id;sel=id;const c=cur();push();drag={c,x:p.x,y:p.y,dx:c.dx||0,dy:c.dy||0,moved:false};render();svg.setPointerCapture(e.pointerId)});
let rafB=0;svg.addEventListener('pointermove',e=>{if(!drag)return;const p=pt(e);
 if(drag.hk){st.prop={...(st.prop||{}),[drag.hk]:propFrom(drag.hk,p)};drag.moved=true;if(!rafB)rafB=requestAnimationFrame(()=>{rafB=0;render()});return}
 if(drag.draw){const c=cur();drag.draw.p.push([p.x-(c.dx||0),p.y-(c.dy||0)]);drag.live.setAttribute('points',drag.draw.p.map(q=>q.join(',')).join(' '));return}
 drag.c.dx=drag.dx+p.x-drag.x;drag.c.dy=drag.dy+p.y-drag.y;drag.moved=true;const g=svg.querySelector(`.item[data-id="${drag.c.id}"]`);if(g)g.setAttribute('transform',`translate(${drag.c.dx},${drag.c.dy})`);const so=svg.lastElementChild;if(so&&so.tagName==='path'&&so.getAttribute('pointer-events'))so.setAttribute('transform',`translate(${drag.c.dx},${drag.c.dy})`)});
const endDrag=()=>{if(!drag)return;if(drag.hk){if(!drag.moved)undo.pop();drag=null;render();return}if(!drag.draw&&!drag.moved)undo.pop();if(drag.draw&&drag.draw.p.length<2)drag.draw.p.push([drag.draw.p[0][0]+.5,drag.draw.p[0][1]+.5]);drag=null;render()};
svg.addEventListener('pointerup',endDrag);svg.addEventListener('pointercancel',endDrag);

function setMode(m){mode=m;$('#bodyReset').hidden=m!=='body';for(const[id,on]of[['mMove',m==='move'],['mDraw',m==='draw'],['mBody',m==='body']]){$('#'+id).classList.toggle('on',on);$('#'+id).classList.toggle('ghost',!on)}
 $('#stageHint').textContent=m==='body'?'Drag the colored dots to stretch the body. Go realistic or go silly!':m==='draw'?'Drawing on the picked piece. Press Move to pick something else.':'Tap clothes to pick them. Drag to move.';render()}
$('#mMove').addEventListener('click',()=>setMode('move'));
$('#mDraw').addEventListener('click',()=>setMode('draw'));
const copy=()=>{const c=cur();if(c){clip=JSON.parse(JSON.stringify(c));toast('Copied '+G[c.t].label);render()}};
const paste=()=>{if(!clip)return;push();const it={...JSON.parse(JSON.stringify(clip)),id:nid++,dx:(clip.dx||0)+16,dy:(clip.dy||0)+16};clip.dx=it.dx;clip.dy=it.dy;st.items.push(it);sel=it.id;render()};
const del=()=>{if(!cur())return;push();st.items=st.items.filter(i=>i.id!==sel);sel=null;render()};
$('#bCopy').addEventListener('click',copy);$('#bPaste').addEventListener('click',paste);
$('#bDup').addEventListener('click',()=>{copy();paste()});
$('#bDel').addEventListener('click',del);
$('#bFwd').addEventListener('click',()=>{const c=cur();if(!c)return;push();st.items=st.items.filter(i=>i!==c);st.items.push(c);render()});
$('#bBack').addEventListener('click',()=>{const c=cur();if(!c)return;push();st.items=st.items.filter(i=>i!==c);st.items.unshift(c);render()});
$('#bSnap').addEventListener('click',()=>{const c=cur();if(!c)return;push();c.dx=0;c.dy=0;render()});
$('#bUndo').addEventListener('click',()=>{if(!undo.length)return;redo.push(snap());restore(undo.pop())});
$('#bRedo').addEventListener('click',()=>{if(!redo.length)return;undo.push(snap());restore(redo.pop())});
addEventListener('keydown',e=>{if(!$('#v-design').classList.contains('show')||/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName)||$('#dlg').open)return;const k=e.key.toLowerCase(),m=e.ctrlKey||e.metaKey;
 if(m&&k==='c'){copy();e.preventDefault()}else if(m&&k==='v'){paste();e.preventDefault()}else if(m&&k==='d'){copy();paste();e.preventDefault()}
 else if(m&&k==='z'){$(e.shiftKey?'#bRedo':'#bUndo').click();e.preventDefault()}else if(m&&k==='y'){$('#bRedo').click();e.preventDefault()}
 else if(k==='delete'||k==='backspace'){if(cur()){del();e.preventDefault()}}});

/* doll controls */
$('#dollType').innerHTML=Object.entries(BODIES).map(([k,v])=>`<option value="${k}">${v.label}</option>`).join('');
$('#hairStyle').innerHTML=Object.entries(HAIR).map(([k,v])=>`<option value="${k}">${v}</option>`).join('');
$('#skins').innerHTML=SKINS.map((c,i)=>`<button class="sw" data-c="${c}" style="background:${c}" aria-label="Skin tone ${i+1} of ${SKINS.length}"></button>`).join('');
function syncDollUI(){$('#dollType').value=st.doll;$('#eyeShape').value=st.eyeShape||'almond';$('#bodySize').value=st.size||'reg';$('#hairStyle').value=st.hair;$('#hairColor').value=hex(st.hairColor);$('#eyeColor').value=st.eye||EYES[0];$('#faceShape').value=st.face||'oval';$$('#skins .sw').forEach(x=>x.classList.toggle('on',x.dataset.c===st.skin))}
$('#dollType').addEventListener('change',e=>{push();st.doll=e.target.value;render()});
$('#bodySize').innerHTML=Object.entries(SIZESB).map(([k,v])=>`<option value="${k}">${v.label}</option>`).join('');$('#bodySize').value='reg';
$('#bodySize').addEventListener('change',e=>{push();st.size=e.target.value;render()});
$('#eyeShape').addEventListener('change',e=>{push();st.eyeShape=e.target.value;render()});
$('#hairStyle').addEventListener('change',e=>{push();st.hair=e.target.value;delete st.hairX;render()});
$('#hairColor').addEventListener('change',e=>{push();st.hairColor=e.target.value;render()});
$('#eyeColor').addEventListener('change',e=>{push();st.eye=e.target.value;render()});
$('#faceShape').innerHTML=Object.entries(FACES).map(([k,v])=>`<option value="${k}">${v}</option>`).join('');
$('#faceShape').addEventListener('change',e=>{push();st.face=e.target.value;render()});
$('#skins').addEventListener('click',e=>{const c=e.target.closest('.sw');if(!c)return;push();st.skin=c.dataset.c;syncDollUI();render()});
for(const[id,sec]of[['ward','clothes'],['wardHats','hats'],['wardWraps','wraps'],['wardJewel','jewel'],['wardCostume','costume']]){const w=$('#'+id),ks=Object.entries(G).filter(([k,v])=>v.label&&(v.sec||(v.tabs==='hat'?'hats':'clothes'))===sec);
 w.innerHTML=ks.map(([k,v])=>`<button data-t="${k}">${icon(k)}${v.label}</button>`).join('');
 w.addEventListener('click',e=>{const b=e.target.closest('button');if(b){setMode('move');addItem(b.dataset.t)}})}
$('#pats').innerHTML=PGRP.map(([g,ks])=>`<div class="patgrp">${g}</div>`+ks.map(k=>{const v=PATS[k],z=PSZ[k]||16,c1=['velvet','satin','corduroy','knit','linen','flannel','leather','fur','quilted','terry'].includes(k)?'#8E4EC6':['paisley','termeh','suzani','ikat','mudcloth','adire','batik','shibori','sashiko','ajrak'].includes(k)?(['mudcloth'].includes(k)?'#5a3820':['adire','shibori','sashiko','batik','ajrak'].includes(k)?'#1f3a6e':'#8e2234'):'#2F72D6',c2=k==='mudcloth'||k==='adire'||k==='shibori'||k==='sashiko'?'#f3ead8':k==='termeh'||k==='paisley'||k==='suzani'?'#e6b84a':'#ffffff';return`<button class="patbtn" type="button" data-p="${k}" title="${v}" aria-label="${v}"><svg viewBox="0 0 48 32" preserveAspectRatio="xMidYMid slice"><defs><pattern id="pp${k}" width="${z}" height="${z}" patternUnits="userSpaceOnUse">${patInner(k,c1,c2,z)}</pattern></defs><rect width="48" height="32" fill="url(#pp${k})"/></svg><span>${v.replace(/ \(.*\)/,'')}</span></button>`}).join('')).join('');
$('#pats').addEventListener('click',e=>{const b=e.target.closest('button'),c=cur();if(!b)return;if(!c){toast('Pick a piece of clothing first');return}push();c.pat=b.dataset.p;render()});
for(const id of['c1','c2'])$('#'+id).addEventListener('change',e=>{const c=cur();if(!c)return;push();c[id]=e.target.value;render()});
$('#fabFile').addEventListener('change',async e=>{const f=e.target.files[0],c=cur();if(!f)return;if(!c){toast('Pick a piece of clothing first');e.target.value='';return}
 try{const url=await shrink(f,220,.8);push();c.pat='image';c.img=url;render()}catch(x){toast('Could not read that picture')}e.target.value=''});
function shrink(file,max,q){return new Promise((res,rej)=>{const im=new Image(),u=URL.createObjectURL(file);im.onload=()=>{const k=Math.min(1,max/Math.max(im.width,im.height)),cv=document.createElement('canvas');cv.width=Math.round(im.width*k);cv.height=Math.round(im.height*k);const x=cv.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,cv.width,cv.height);x.drawImage(im,0,0,cv.width,cv.height);URL.revokeObjectURL(u);res(cv.toDataURL('image/jpeg',q))};im.onerror=()=>{URL.revokeObjectURL(u);rej()};im.src=u})}

/* 2D / 3D switch */
function setView(three){view3=three;$('#v2d').classList.toggle('on',!three);$('#v3d').classList.toggle('on',three);
 $('#stage2').hidden=three;$('#stage3').hidden=!three;$('#tools2').hidden=three;$('#viewName').textContent=three?'in 3D':'on paper';
 $('#stageHint').textContent=three?'Drag to turn your doll around.':mode==='draw'?'Drawing on the picked piece. Press Move to pick something else.':'Tap clothes to pick them. Drag to move.';
 if(three)design3D()}
$('#v2d').addEventListener('click',()=>setView(false));
$('#v3d').addEventListener('click',()=>setView(true));

/* ---------- samples ---------- */
const SAMPLES=[
 {name:'Winter tweed suit',season:'winter',doll:'woman',hair:'bob',hairColor:'#3b2417',skin:'#c68a5c',items:[['pants','tweed','#2B2D33','#C24A4A'],['longtee','solid','#ffffff'],['tie','solid','#8E1F3F'],['blazer','tweed','#2B2D33','#C24A4A'],['shoes','solid','#1E1B2E'],['studs','solid','#E8B931']]},
 {name:'Spring tweed suit',season:'spring',doll:'woman',hair:'bob',hairColor:'#3b2417',skin:'#c68a5c',items:[['pants','tweed','#B9AE9C','#C9487A'],['longtee','solid','#ffffff'],['tie','dots','#C9487A','#ffffff'],['blazer','tweed','#B9AE9C','#C9487A'],['shoes','solid','#5a3a22'],['studs','solid','#E8B931']]},
 {name:'Summer tweed suit',season:'summer',doll:'woman',hair:'bob',hairColor:'#3b2417',skin:'#c68a5c',items:[['pants','tweed','#ECE4D4','#1FA39A'],['longtee','solid','#BFE3F5'],['tie','solid','#1FA39A'],['blazer','tweed','#ECE4D4','#1FA39A'],['shoes','solid','#7A5230'],['studs','solid','#E8B931']]},
 {name:'Autumn tweed suit',season:'fall',doll:'woman',hair:'bob',hairColor:'#3b2417',skin:'#c68a5c',items:[['pants','tweed','#5A3E2B','#E0912E'],['longtee','solid','#F5EBDD'],['tie','solid','#B5532A'],['blazer','tweed','#5A3E2B','#E0912E'],['shoes','solid','#2a1a10'],['studs','solid','#E8B931']]},
 {name:'Winter tunic',doll:'kidg',hair:'bald',hairColor:'#3b2417',skin:'#c68a5c',items:[['pants','solid','#1E1B2E'],['tunic','solid','#2C6E6A'],['shoes','solid','#5a3a22'],['hoops','solid','#E8B931']]},
 {name:'Mermaid',doll:'kidg',hair:'bald',hairColor:'#3b2417',skin:'#c68a5c',items:[['tank','solid','#F2A7B5'],['mermaid','solid','#1FA39A','#8FE3D6'],['studs','solid','#E8B931']]},
 {name:'Skate day',doll:'kidb',hair:'short',hairColor:'#2a1a10',items:[['tee','stripes','#2A9259','#ffffff'],['shorts','denim','#3b5ba5','#ffffff'],['cap','solid','#E8731C'],['shoes','solid','#E5484D']]},
 {name:'1950s swing dress',doll:'woman',hair:'bob',hairColor:'#1d1410',items:[['dress','dots','#1f3a8a','#ffffff'],['shoes','solid','#E5484D'],['bag','solid','#F5C02B']]},
 {name:'Rainy day',doll:'little',hair:'puffs',hairColor:'#1b120c',items:[['pants','denim','#3b5ba5','#ffffff'],['jacket','solid','#F5C02B'],['shoes','solid','#E5484D']]},
 {name:'Garden party',doll:'man',hair:'short',hairColor:'#4b3426',items:[['longtee','solid','#ffffff'],['pants','solid','#22315a'],['jacket','plaid','#c9b18a','#7a3b2e'],['shoes','solid','#5a3a22']]},
 {name:'Starry night',doll:'tweeng',hair:'curly',hairColor:'#2b1a12',items:[['longtee','solid','#F5C02B'],['maxi','stars','#1c2a5a','#F5C02B'],['shoes','solid','#1c2a5a']]},
 {name:'Snow day',doll:'tweenb',hair:'buzz',hairColor:'#2a1a10',items:[['longtee','solid','#ffffff'],['pants','solid','#2A9259'],['jacket','zig','#5B5BD6','#F5C02B'],['beanie','stripes','#E5484D','#ffffff'],['shoes','solid','#5a3a22']]},
 {name:'Rainbow skirt',doll:'kidg',hair:'long',hairColor:'#c9822e',items:[['tank','solid','#ffffff'],['skirt','rainbow','#E5484D','#ffffff'],['shoes','solid','#8E4EC6']]},
 {name:'Eid best',doll:'tweeng',hair:'long',hairColor:'#2b1a12',face:'heart',items:[['dress','solid','#2A9259'],['maxi','dots','#1f5f3f','#F5C02B'],['hijab','solid','#F5C02B'],['shoes','solid','#F5C02B']]},
 {name:'Party gele',doll:'woman',hair:'curly',hairColor:'#1b120c',face:'round',items:[['dress','zig','#E8731C','#5B5BD6'],['gele','solid','#8E4EC6'],['hoops','solid','#E8B931'],['beads','solid','#E5484D'],['shoes','solid','#8E4EC6']]},
 {name:'Birthday royalty',doll:'kidb',hair:'short',hairColor:'#2a1a10',face:'square',items:[['longtee','solid','#ffffff'],['pants','solid','#22315a'],['jacket','solid','#8E4EC6'],['crown','solid','#E8B931'],['glasses','solid','#1E1B2E'],['shoes','solid','#1E1B2E']]}];
function sampleState(s,i){return{doll:s.doll,skin:s.skin||SKINS[(i*2+1)%SKINS.length],hair:s.hair,hairColor:s.hairColor,eye:EYES[i%EYES.length],face:s.face||'oval',name:s.name,items:s.items.map((x,j)=>({id:j+1,t:x[0],pat:x[1],c1:x[2],c2:x[3]||'#ffffff',dx:0,dy:0,strokes:[]}))}}
function hairDrape(b,s,pre){if(s.hairX&&window.HAIRX){if(s.custom||(s.items||[]).some(i=>G[i.t]?.cover))return'';return HAIRX.drape(b,s,false,pre)}
 if(s.custom||s.hair!=='long'||(s.items||[]).some(i=>G[i.t]?.cover))return'';const{cx,hy,rx,ry,hd,shY}=b,f=f1,hc=hex(s.hairColor||'#3b2417'),dk=shade(hc,-.45),lt=shade(hc,.3),line=shade(hc,-.5);
 // two long locks that fall in front of the shoulders, like a fashion illustration
 return[-1,1].map(g=>{const X=k=>f(cx+g*rx*k),y0=hy+ry*.55,y1=shY+hd*.95;
  return`<path d="M${X(.95)},${f(y0)} C${X(1.25)},${f(hy+ry*.95)} ${X(1.45)},${f(shY-hd*.05)} ${X(1.62)},${f(shY+hd*.3)} C${X(1.78)},${f(shY+hd*.65)} ${X(1.5)},${f(y1-hd*.15)} ${X(1.38)},${f(y1)} Q${X(1.36)},${f(y1-hd*.2)} ${X(1.18)},${f(y1-hd*.06)} Q${X(1.2)},${f(y1-hd*.25)} ${X(.98)},${f(y1-hd*.12)} Q${X(1.0)},${f(y1-hd*.3)} ${X(.8)},${f(y1-hd*.26)} C${X(.98)},${f(shY+hd*.35)} ${X(.86)},${f(shY+hd*.02)} ${X(.88)},${f(hy+ry*1.0)} Z" fill="url(#${pre}hr)" stroke="${line}" stroke-width="1.1" stroke-linejoin="round"/>`
  +[[1.1,1.42,1.3,.09,dk,.35],[1.0,1.15,1.05,.06,dk,.3],[1.2,1.55,1.45,.05,lt,.45],[.95,1.0,.92,.04,lt,.35]].map(([a,m,e,w,c,op])=>`<path d="M${X(a)},${f(hy+ry*1.0)} C${X(m)},${f(shY+hd*.05)} ${X(m+.1)},${f(shY+hd*.5)} ${X(e)},${f(y1-hd*.14)}" fill="none" stroke="${c}" stroke-width="${f(rx*w)}" opacity="${op}" stroke-linecap="round"/>`).join('')
}).join('')}
function dollOr(b,s,plain,pre){if(s.custom&&/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(s.custom))return`<image href="${s.custom}" x="20" y="${b.top}" width="320" height="${b.H+8}" preserveAspectRatio="xMidYMax meet"/>`;if(s.hairX&&window.HAIRX){const h=(s.items||[]).some(i=>G[i.t]?.cover)?{back:'',cap:''}:HAIRX.parts(b,s,plain,pre);return h.back+dollSVG(b,{...s,hair:'bald'},plain,pre)+h.cap}return dollSVG(b,s,plain,pre)}
function miniSVG(s,pre){const b=body(s.doll,s.size,s.prop);return`<svg viewBox="40 0 280 600" aria-hidden="true">${dollOr(b,s,false,pre)}${s.items.map(it=>G[it.t]?`<g transform="translate(${it.dx||0},${it.dy||0})">${itemInner(it,b,pre,false)}</g>`:'').join('')}${hairDrape(b,s,pre)}</svg>`}
$('#samples').innerHTML=SAMPLES.map((s,i)=>`<button data-i="${i}">${miniSVG(sampleState(s,i),'m'+i)}${esc(s.name)}</button>`).join('');
$('#samples').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;push();st=sampleState(SAMPLES[+b.dataset.i],+b.dataset.i);nid=st.items.length+1;sel=null;syncDollUI();render();$('#v-design').scrollIntoView({behavior:'smooth'})});

/* ---------- my designs (saved) ---------- */
let mine=[];
const LS='pds-designs';
function lsGet(){try{return JSON.parse(localStorage.getItem(LS)||'[]')}catch(e){return[]}}
function lsSet(v){try{localStorage.setItem(LS,JSON.stringify(v));return true}catch(e){return false}}
async function loadDesigns(){
 if(db&&uid){const tm=setTimeout(()=>{$('#saveMsg').textContent='Still loading your saved designs…'},10000);
  try{const q=await db.collection('data/users/'+uid+'/designs').get();clearTimeout(tm);mine=q.docs.map(d=>({key:d.id,...d.data()}));$('#saveMsg').textContent=''}catch(e){clearTimeout(tm);mine=lsGet();$('#saveMsg').textContent='Saved on this device only.'}}
 else mine=lsGet();
 drawMine()}
function drawMine(){mine.sort((a,b)=>(b.at||0)-(a.at||0));$('#mydes').innerHTML=mine.length?mine.map((d,i)=>`<span class="row" style="gap:2px"><button class="btn sm ghost" data-i="${i}">${esc(d.name||'Untitled')}</button><button class="btn sm ghost" data-del="${i}" aria-label="Delete ${esc(d.name||'design')}" title="Delete">×</button></span>`).join(''):'<span class="hint">Nothing saved yet. Name your design and press Save.</span>'}
let lastDel=null,lastDelTimer=null;
function showUndoDel(){
 const m=$('#saveMsg');if(!m)return;
 m.setAttribute('role','status');m.setAttribute('aria-live','polite');
 if(!lastDel){m.textContent='';return}
 const nm=lastDel.name||'Untitled';
 m.innerHTML=`<span>Deleted \u201C${esc(nm)}\u201D. </span><button type="button" class="btn sm" id="bUndoDel" aria-label="Undo deleting ${esc(nm)}">Undo</button>`;
 const ub=$('#bUndoDel');
 if(ub){ub.focus();ub.addEventListener('click',async()=>{
  if(!lastDel)return;const rec=lastDel;lastDel=null;clearTimeout(lastDelTimer);
  if(db&&uid&&rec.key){try{const {key,...body}=rec;await db.doc('data/users/'+uid+'/designs/'+key).set(body)}catch(x){}}
  if(!mine.some(x=>x.key===rec.key&&x.at===rec.at))mine.push(rec);
  if(!(db&&uid))lsSet(mine);
  drawMine();
  m.textContent=`Restored \u201C${rec.name||'Untitled'}\u201D.`;
  const idx=mine.findIndex(x=>x.key===rec.key&&x.at===rec.at);
  const btn=idx>=0&&$(`#mydes button[data-i="${idx}"]`);if(btn)btn.focus();
 })}
}
$('#mydes').addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;
 if(b.dataset.del!=null){const d=mine[+b.dataset.del];if(!d)return;lastDel={...d};mine.splice(+b.dataset.del,1);if(db&&uid&&d.key){try{await db.doc('data/users/'+uid+'/designs/'+d.key).delete()}catch(x){}}else lsSet(mine);drawMine();showUndoDel();clearTimeout(lastDelTimer);lastDelTimer=setTimeout(()=>{lastDel=null;const m=$('#saveMsg');if(m&&$('#bUndoDel'))m.textContent=''},15000);return}
 const d=mine[+b.dataset.i];try{push();restore(d.state);$('#desName').value=d.name||''}catch(x){toast('Could not open that design')}});
$('#bSave').addEventListener('click',async()=>{const name=$('#desName').value.trim()||'My design '+(mine.length+1);st.name=name;
 const ex=mine.find(d=>d.name===name),key=ex?.key||('d'+Date.now()),rec={name,state:snap(),at:Date.now()};
 if(rec.state.length>700000){say('Design too big','Your fabric pictures make this design too big to save. Try fewer photo fabrics.');return}
 if(db&&uid){try{await db.doc('data/users/'+uid+'/designs/'+key).set(rec)}catch(x){say('Could not save','Try again in a moment.');return}}
 const old=ex&&{...ex};if(ex)Object.assign(ex,rec);else mine.push({key,...rec});
 if(!(db&&uid)&&!lsSet(mine.map(({key,...r})=>({key,...r})))){if(ex)Object.assign(ex,old);else mine.pop();say('Could not save','This browser is out of room for saved designs. Delete a few old designs, or use fewer photo fabrics, then press Save again.');return}
 drawMine();toast('Saved “'+name+'”')});
const CGRP=['Holidays','Fairy tales','Animals','Sea and space','Heroes and jobs','Things that go'];
const CHARS={
 elf:{label:'Elf',grp:'Holidays',doll:'kidg',skin:'#f6c9a0',hair:'long',hairColor:'#a0522d',items:[['dress','solid','#2A9259'],['elfhat','solid','#2A9259'],['elfears','solid','@skin'],['shoes','solid','#E5484D']]},
 santa:{label:'Santa',grp:'Holidays',doll:'man',skin:'#f6c9a0',hair:'short',hairColor:'#e8e8e8',items:[['jacket','solid','#D62D3A'],['pants','solid','#D62D3A'],['santabelt','solid','#1E1B2E'],['santahat','solid','#D62D3A'],['beard','solid','#f4f4f4'],['shoes','solid','#1E1B2E']]},
 snow:{label:'Snowman',grp:'Holidays',doll:'kidb',skin:'#f6c9a0',hair:'short',hairColor:'#3b2417',items:[['snowman','solid','#ffffff'],['beanie','stripes','#2F72D6','#ffffff']]},
 witch:{label:'Witch',grp:'Holidays',doll:'woman',skin:'#e0a878',hair:'long',hairColor:'#1d1410',items:[['dress','solid','#3B2A5A'],['witchhat','solid','#3B2A5A'],['shoes','solid','#1E1B2E']]},
 ghost:{label:'Ghost',grp:'Holidays',doll:'kidb',skin:'#f6c9a0',hair:'short',hairColor:'#3b2417',items:[['ghost','solid','#ffffff']]},
 goblin:{label:'Goblin',grp:'Holidays',doll:'kidb',skin:'#8DB86B',hair:'short',hairColor:'#33401f',items:[['tee','solid','#7A5230'],['shorts','solid','#4E5A2E'],['elfears','solid','@skin']]},
 pumpkin:{label:'Pumpkin',grp:'Holidays',doll:'little',skin:'#c68a5c',hair:'short',hairColor:'#1b120c',items:[['pants','solid','#1E1B2E'],['tunic','stripes','#E8731C','#F59A45'],['beanie','solid','#2A9259'],['shoes','solid','#1E1B2E']]},
 bunnyE:{label:'Spring bunny',grp:'Holidays',doll:'kidg',skin:'#9c6640',hair:'puffs',hairColor:'#1b120c',items:[['dress','dots','#BFE3F5','#ffffff'],['bunnyears','solid','#ffffff'],['shoes','solid','#F2A7B5']]},
 cupid:{label:'Cupid',grp:'Holidays',doll:'little',skin:'#ffe0c7',hair:'curly',hairColor:'#c9a35a',items:[['wings','solid','#ffffff'],['tee','hearts','#F2A7B5','#E5484D'],['shorts','solid','#ffffff']]},
 clover:{label:'Lucky leprechaun',grp:'Holidays',doll:'man',skin:'#ffe0c7',hair:'short',hairColor:'#C0562B',items:[['pants','solid','#2A9259'],['longtee','solid','#ffffff'],['jacket','solid','#2A9259'],['hat','solid','#1E6B3F'],['beard','solid','#C0562B'],['shoes','solid','#1E1B2E']]},
 princess:{label:'Princess',grp:'Fairy tales',doll:'kidg',skin:'#6e452a',hair:'curly',hairColor:'#1b120c',items:[['dress','solid','#F2A7B5'],['crown','solid','#E8B931'],['necklace','solid','#E8B931'],['shoes','solid','#E8B931']]},
 prince:{label:'Prince',grp:'Fairy tales',doll:'kidb',skin:'#e0a878',hair:'short',hairColor:'#2a1a10',items:[['cape','solid','#3B4FA8'],['pants','solid','#ffffff'],['jacket','solid','#3B4FA8'],['crown','solid','#E8B931'],['shoes','solid','#1E1B2E']]},
 queen:{label:'Queen',grp:'Fairy tales',doll:'woman',skin:'#4a2e1c',hair:'long',hairColor:'#1b120c',items:[['cape','solid','#8E4EC6'],['dress','solid','#E8B931'],['crown','solid','#E8B931'],['drops','solid','#E8B931'],['shoes','solid','#8E4EC6']]},
 king:{label:'King',grp:'Fairy tales',doll:'man',skin:'#c68a5c',hair:'short',hairColor:'#1d1410',items:[['cape','solid','#B3242F'],['pants','solid','#1E1B2E'],['jacket','solid','#B3242F'],['crown','solid','#E8B931'],['beard','solid','#2a1a10'],['shoes','solid','#1E1B2E']]},
 fairy:{label:'Fairy',grp:'Fairy tales',doll:'kidg',skin:'#ffe0c7',hair:'long',hairColor:'#e0b46a',items:[['wings','solid','#BFE3F5'],['dress','flowers','#B9E4C9','#ffffff'],['flowers','solid','#E5484D'],['shoes','solid','#2A9259']]},
 unicorn:{label:'Unicorn',grp:'Fairy tales',doll:'kidg',skin:'#f6c9a0',hair:'long',hairColor:'#c58bd8',items:[['tail','solid','#c58bd8'],['dress','rainbow','#ffffff'],['horn','solid','#F5C232'],['shoes','solid','#ffffff']]},
 knight:{label:'Knight',grp:'Fairy tales',doll:'kidb',skin:'#9c6640',hair:'short',hairColor:'#1b120c',items:[['cape','solid','#D62D3A'],['pants','solid','#55505E'],['armor','solid','#B9C0C8'],['knighthelm','solid','#B9C0C8'],['shoes','solid','#55505E']]},
 wizard:{label:'Wizard',grp:'Fairy tales',doll:'man',skin:'#ffe0c7',hair:'long',hairColor:'#e8e8e8',items:[['maxi','stars','#3B4FA8','#F5C232'],['longtee','solid','#3B4FA8'],['wizardhat','solid','#3B4FA8'],['beard','solid','#f4f4f4']]},
 dragon:{label:'Dragon',grp:'Fairy tales',doll:'kidb',skin:'#e0a878',hair:'short',hairColor:'#2a1a10',items:[['wings','solid','#8E4EC6'],['dinotail','solid','#8E4EC6'],['pants','solid','#8E4EC6'],['longtee','solid','#8E4EC6'],['dinospikes','solid','#F5C232'],['shoes','solid','#5B2E86']]},
 kitty:{label:'Kitty',grp:'Animals',doll:'kidg',skin:'#f6c9a0',hair:'bob',hairColor:'#1d1410',items:[['tail','solid','#3A3440'],['pants','solid','#3A3440'],['longtee','solid','#3A3440'],['catears','solid','#3A3440'],['shoes','solid','#F2A7B5']]},
 tiger:{label:'Tiger',grp:'Animals',doll:'kidb',skin:'#c68a5c',hair:'short',hairColor:'#1b120c',items:[['tail','solid','#E8731C'],['pants','solid','#E8731C'],['longtee','stripes','#E8731C','#1E1B2E'],['catears','solid','#E8731C'],['shoes','solid','#1E1B2E']]},
 lion:{label:'Lion',grp:'Animals',doll:'kidb',skin:'#6e452a',hair:'short',hairColor:'#1b120c',items:[['tail','solid','#C98A2E'],['shorts','solid','#C98A2E'],['tee','solid','#E0B15A'],['mane','solid','#C0702A'],['shoes','solid','#7A5230']]},
 puppy:{label:'Puppy',grp:'Animals',doll:'little',skin:'#e0a878',hair:'short',hairColor:'#2a1a10',items:[['tail','solid','#8B5A2B'],['shorts','solid','#8B5A2B'],['tee','dots','#F5EBDD','#8B5A2B'],['pupears','solid','#8B5A2B'],['shoes','solid','#E5484D']]},
 bunny:{label:'Bunny',grp:'Animals',doll:'kidg',skin:'#ffe0c7',hair:'pony',hairColor:'#7a4a28',items:[['pants','solid','#ffffff'],['longtee','solid','#ffffff'],['bunnyears','solid','#ffffff'],['shoes','solid','#F2A7B5']]},
 bear:{label:'Bear',grp:'Animals',doll:'kidb',skin:'#9c6640',hair:'short',hairColor:'#1b120c',items:[['pants','solid','#7A5230'],['longtee','solid','#7A5230'],['bearears','solid','#7A5230'],['shoes','solid','#3a2414']]},
 panda:{label:'Panda',grp:'Animals',doll:'little',skin:'#ffe0c7',hair:'buzz',hairColor:'#1d1410',items:[['pants','solid','#1E1B2E'],['longtee','solid','#ffffff'],['bearears','solid','#1E1B2E'],['shoes','solid','#1E1B2E']]},
 monkey:{label:'Monkey',grp:'Animals',doll:'kidb',skin:'#e0a878',hair:'short',hairColor:'#2a1a10',items:[['tail','solid','#6B4426'],['shorts','solid','#6B4426'],['tee','solid','#B5845A'],['bearears','solid','#6B4426'],['shoes','solid','#2A9259']]},
 dino:{label:'Dinosaur',grp:'Animals',doll:'kidb',skin:'#f6c9a0',hair:'short',hairColor:'#7a4a28',items:[['dinotail','solid','#4FA35B'],['pants','solid','#4FA35B'],['longtee','solid','#4FA35B'],['dinospikes','solid','#F5C232'],['shoes','solid','#2F6B37']]},
 trex:{label:'T. rex',grp:'Animals',doll:'kidg',skin:'#4a2e1c',hair:'puffs',hairColor:'#1b120c',items:[['dinotail','solid','#E5484D'],['pants','solid','#E5484D'],['tee','solid','#E5484D'],['dinospikes','solid','#F5C232'],['shoes','solid','#8E1F3F']]},
 shark:{label:'Shark',grp:'Animals',doll:'kidb',skin:'#c68a5c',hair:'short',hairColor:'#1b120c',items:[['pants','solid','#7D8FA3'],['longtee','solid','#7D8FA3'],['sharkhood','solid','#7D8FA3'],['shoes','solid','#2F72D6']]},
 mermaid:{label:'Mermaid',grp:'Sea and space',doll:'kidg',skin:'#c68a5c',hair:'long',hairColor:'#8E4EC6',items:[['tank','solid','#F2A7B5'],['mermaid','solid','#1FA39A','#8FE3D6'],['flowers','solid','#F2A7B5']]},
 merman:{label:'Merman',grp:'Sea and space',doll:'kidb',skin:'#6e452a',hair:'curly',hairColor:'#1b120c',items:[['mermaid','solid','#2F72D6','#8FC7FF'],['necklace','solid','#E8B931']]},
 pirate:{label:'Pirate',grp:'Sea and space',doll:'kidb',skin:'#e0a878',hair:'long',hairColor:'#2a1a10',items:[['pants','solid','#1E1B2E'],['tee','stripes','#ffffff','#D62D3A'],['piratehat','solid','#1E1B2E'],['eyepatch','solid','#1E1B2E'],['hoops','solid','#E8B931'],['shoes','solid','#5a3a22']]},
 piratess:{label:'Pirate captain',grp:'Sea and space',doll:'woman',skin:'#9c6640',hair:'long',hairColor:'#1b120c',items:[['pants','solid','#5a3a22'],['longtee','solid','#ffffff'],['jacket','solid','#B3242F'],['piratehat','solid','#1E1B2E'],['hoops','solid','#E8B931'],['shoes','solid','#1E1B2E']]},
 astro:{label:'Astronaut',grp:'Sea and space',doll:'kidg',skin:'#6e452a',hair:'puffs',hairColor:'#1b120c',items:[['pants','solid','#E9EEF3'],['longtee','solid','#E9EEF3'],['helmet','solid','#E9EEF3'],['shoes','solid','#55505E']]},
 alien:{label:'Alien',grp:'Sea and space',doll:'little',skin:'#8DD18A',hair:'bald',hairColor:'#33401f',items:[['pants','solid','#B9C0C8'],['longtee','stars','#B9C0C8','#ffffff'],['antennae','solid','#5DBB63'],['shoes','solid','#8E4EC6']]},
 robot:{label:'Robot',grp:'Sea and space',doll:'kidb',skin:'#f6c9a0',hair:'short',hairColor:'#3b2417',items:[['pants','solid','#9AA3AD'],['robotbox','solid','#9AA3AD'],['robothead','solid','#9AA3AD'],['shoes','solid','#55505E']]},
 hero:{label:'Caped hero',grp:'Heroes and jobs',doll:'kidb',skin:'#9c6640',hair:'short',hairColor:'#1b120c',items:[['cape','solid','#D62D3A'],['pants','solid','#2F72D6'],['longtee','solid','#2F72D6'],['mask','solid','#D62D3A'],['shoes','solid','#D62D3A']]},
 heroine:{label:'Hero girl',grp:'Heroes and jobs',doll:'kidg',skin:'#f6c9a0',hair:'pony',hairColor:'#1d1410',items:[['cape','solid','#8E4EC6'],['pants','solid','#1E1B2E'],['tee','stars','#8E4EC6','#F5C232'],['mask','solid','#8E4EC6'],['shoes','solid','#F5C232']]},
 ninja:{label:'Ninja',grp:'Heroes and jobs',doll:'kidb',skin:'#e0a878',hair:'short',hairColor:'#1b120c',items:[['pants','solid','#1E1B2E'],['longtee','solid','#1E1B2E'],['ninjahood','solid','#1E1B2E'],['shoes','solid','#1E1B2E']]},
 fire:{label:'Firefighter',grp:'Heroes and jobs',doll:'kidg',skin:'#4a2e1c',hair:'puffs',hairColor:'#1b120c',items:[['pants','solid','#C9A227'],['jacket','solid','#C9A227'],['firehelmet','solid','#D62D3A'],['shoes','solid','#1E1B2E']]},
 doctor:{label:'Doctor',grp:'Heroes and jobs',doll:'woman',skin:'#c68a5c',hair:'bob',hairColor:'#1d1410',items:[['pants','solid','#2C6E6A'],['tee','solid','#2C6E6A'],['labcoat','solid','#ffffff'],['glasses','solid','#1E1B2E'],['shoes','solid','#ffffff']]},
 scientist:{label:'Scientist',grp:'Heroes and jobs',doll:'kidb',skin:'#ffe0c7',hair:'curly',hairColor:'#C0562B',items:[['pants','solid','#1E1B2E'],['longtee','solid','#2F72D6'],['labcoat','solid','#ffffff'],['glasses','solid','#1E1B2E'],['shoes','solid','#5a3a22']]},
 chef:{label:'Chef',grp:'Heroes and jobs',doll:'man',skin:'#6e452a',hair:'short',hairColor:'#1b120c',items:[['pants','checks','#ffffff','#1E1B2E'],['longtee','solid','#ffffff'],['apron','solid','#ffffff'],['chefhat','solid','#ffffff'],['shoes','solid','#1E1B2E']]},
 ballet:{label:'Ballerina',grp:'Heroes and jobs',doll:'kidg',skin:'#9c6640',hair:'puffs',hairColor:'#1b120c',items:[['tank','solid','#F7C6D9'],['tutu','solid','#F7C6D9'],['tiara','solid','#E8B931'],['shoes','solid','#F7C6D9']]},
 cowpoke:{label:'Cowpoke',grp:'Heroes and jobs',doll:'kidg',skin:'#e0a878',hair:'pony',hairColor:'#7a4a28',items:[['pants','denim','#3b5ba5','#ffffff'],['longtee','plaid','#D62D3A','#ffffff'],['cowhat','solid','#A0703F'],['shoes','solid','#7A5230']]},
 builder:{label:'Builder',grp:'Heroes and jobs',doll:'man',skin:'#9c6640',hair:'short',hairColor:'#1b120c',items:[['pants','denim','#3b5ba5','#ffffff'],['tee','solid','#E8731C'],['cap','solid','#F5C232'],['shoes','solid','#7A5230']]},
 racecar:{label:'Race car',grp:'Things that go',doll:'kidb',skin:'#c68a5c',hair:'short',hairColor:'#1b120c',items:[['pants','solid','#1E1B2E'],['tee','solid','#ffffff'],['vehicle','solid','#E5484D'],['cap','solid','#E5484D']]},
 taxi:{label:'Taxi',grp:'Things that go',doll:'kidg',skin:'#f6c9a0',hair:'pony',hairColor:'#3b2417',items:[['pants','solid','#1E1B2E'],['tee','solid','#1E1B2E'],['vehicle','solid','#F5C232'],['cap','solid','#1E1B2E']]},
 police:{label:'Police car',grp:'Things that go',doll:'kidb',skin:'#4a2e1c',hair:'short',hairColor:'#1b120c',items:[['pants','solid','#1E1B2E'],['tee','solid','#2F72D6'],['vehicle','solid','#2F72D6'],['cap','solid','#1E3A7A']]},
 bus:{label:'School bus',grp:'Things that go',doll:'kidg',skin:'#6e452a',hair:'puffs',hairColor:'#1b120c',items:[['pants','solid','#1E1B2E'],['tee','solid','#ffffff'],['bus','solid','#F5C232']]},
 icecream:{label:'Ice cream truck',grp:'Things that go',doll:'little',skin:'#ffe0c7',hair:'curly',hairColor:'#e0b46a',items:[['pants','solid','#ffffff'],['tee','solid','#F2A7B5'],['bus','solid','#F7C6D9']]},
 firetruck:{label:'Fire truck',grp:'Things that go',doll:'kidb',skin:'#e0a878',hair:'short',hairColor:'#2a1a10',items:[['pants','solid','#1E1B2E'],['tee','solid','#ffffff'],['firetruck','solid','#D62D3A'],['firehelmet','solid','#D62D3A']]},
 train:{label:'Train',grp:'Things that go',doll:'kidg',skin:'#c68a5c',hair:'pony',hairColor:'#1b120c',items:[['pants','denim','#3b5ba5','#ffffff'],['tee','stripes','#ffffff','#2F72D6'],['train','solid','#2F72D6'],['cap','stripes','#2F72D6','#ffffff']]}};
function setChar(k){const c=CHARS[k];if(!c)return;push();st={...st,doll:c.doll,skin:c.skin,hair:c.hair,hairColor:c.hairColor,custom:'',prop:{},size:'reg',name:c.label,items:c.items.map((x,j)=>({id:j+1,t:x[0],pat:x[1],c1:x[2]==='@skin'?c.skin:x[2],c2:x[3]||'#ffffff',dx:0,dy:0,strokes:[]}))};nid=st.items.length+1;sel=null;syncDollUI();render();whoUI('char')}
const SWAP={kidg:'kidb',tweeng:'tweenb',woman:'man',kidb:'kidg',tweenb:'tweeng',man:'woman'};
function whoUI(w){$$('#who button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.w===w)));$('#charPick').hidden=w!=='char'}
let cgrp=CGRP[0];function drawCharPick(){$('#charPick').innerHTML=`<div class="chips cgrow" role="group" aria-label="Kind of character">${CGRP.map(g=>`<button type="button" class="fchip" data-g="${g}" aria-pressed="${g===cgrp}">${g}</button>`).join('')}</div><div class="chips cgchars">${Object.entries(CHARS).filter(([k,v])=>v.grp===cgrp).map(([k,v])=>`<button type="button" class="fchip" data-c="${k}" aria-pressed="${st.name===v.label}">${v.label}</button>`).join('')}</div>`}
drawCharPick();
$('#charPick').addEventListener('click',e=>{const g=e.target.closest('[data-g]');if(g){cgrp=g.dataset.g;drawCharPick();return}const b=e.target.closest('[data-c]');if(b){setChar(b.dataset.c);drawCharPick()}});
$('#who').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const w=b.dataset.w;
 if(w==='girl'||w==='boy'){push();const fem=!!BODIES[st.doll]?.fem,want=w==='girl';let d=st.doll;if(d==='little'){}else if(fem!==want)d=SWAP[d]||(want?'kidg':'kidb');
  const costume=st.items.some(i=>G[i.t]?.sec==='costume');let items=costume?[]:st.items;if(!want&&items.some(i=>['dress','skirt','maxi'].includes(i.t))){const k=items.find(i=>['dress','skirt','maxi'].includes(i.t));items=items.filter(i=>!['dress','skirt','maxi','tiara','flowers'].includes(i.t));if(!items.some(i=>['tee','longtee','tank','jacket'].includes(i.t)))items.push({...k,id:nid++,t:'tee'});items.push({id:nid++,t:'shorts',pat:'denim',c1:'#3b5ba5',c2:'#ffffff',dx:0,dy:0,strokes:[]})}
  st={...st,doll:d,custom:'',hair:want?(st.hair==='short'||st.hair==='buzz'?'long':st.hair):(['long','pony','puffs','bob'].includes(st.hair)?'short':st.hair),items,hairColor:(costume||!SKINS.includes(st.skin))?'#3b2417':st.hairColor,skin:SKINS.includes(st.skin)?st.skin:SKINS[1]};sel=null;syncDollUI();render();whoUI(w)}
 else if(w==='char')whoUI('char');else if(w==='own')$('#ownPic').click()});
// your own character: a drawing or photo; plain paper around a drawing turns see-through
function cutWhite(url){return new Promise((res,rej)=>{const im=new Image();im.onload=()=>{const k=Math.min(1,700/Math.max(im.width,im.height)),W=Math.round(im.width*k),H=Math.round(im.height*k),cv=document.createElement('canvas');cv.width=W;cv.height=H;const x=cv.getContext('2d');x.drawImage(im,0,0,W,H);
  const D=x.getImageData(0,0,W,H),p=D.data,seen=new Uint8Array(W*H),q=[];const light=i=>p[i*4]>215&&p[i*4+1]>215&&p[i*4+2]>215;
  for(let i=0;i<W;i++){q.push(i,(H-1)*W+i)}for(let j=0;j<H;j++){q.push(j*W,j*W+W-1)}
  let n=0;while(q.length){const i=q.pop();if(seen[i]||!light(i))continue;seen[i]=1;p[i*4+3]=0;n++;const cx=i%W,cy=(i/W)|0;if(cx>0)q.push(i-1);if(cx<W-1)q.push(i+1);if(cy>0)q.push(i-W);if(cy<H-1)q.push(i+W)}
  x.putImageData(D,0,0);res(cv.toDataURL('image/png'))};im.onerror=rej;im.src=url})}
$('#ownPic').addEventListener('change',async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{const u=await shrink(f,900,.9),c=await cutWhite(u);push();st={...st,custom:c,items:[],prop:{}};sel=null;render();whoUI('own');toast('Your character is on the stage! Add clothes, hats and more.')}catch(x){toast('Could not read that picture')}});
$('#wardSeg').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;$$('#wardSeg button').forEach(x=>x.classList.toggle('on',x===b));for(const id of['ward','wardHats','wardJewel','wardCostume'])$('#'+id).hidden=id!==b.dataset.g;$('#wardWrapsBox').hidden=b.dataset.g!=='wardWraps'});
// fold several cards into one card with tabs, so pages stay short
function tabify(sec,list,title,color){const cards=list.map(([t])=>[...$$(sec+' details.card')].find(d=>d.querySelector(':scope>summary')?.textContent.trim().startsWith(t))).filter(Boolean);if(cards.length<2)return;
 const d=el('details',null,'card c-'+color);d.appendChild(el('summary',title));const body=el('div',null,'body'),seg=el('div',null,'seg wardseg');seg.setAttribute('role','group');body.appendChild(seg);d.appendChild(body);
 cards.forEach((c,i)=>{const p=c.querySelector(':scope>.body');p.classList.add('tabpanel');p.hidden=i>0;const b=el('button',list[i][1]);b.type='button';if(!i)b.classList.add('on');b.addEventListener('click',()=>{[...seg.children].forEach(x=>x.classList.toggle('on',x===b));[...body.querySelectorAll(':scope>.tabpanel')].forEach(x=>x.hidden=x!==p)});seg.appendChild(b);body.appendChild(p)});
 cards[0].replaceWith(d);cards.slice(1).forEach(c=>c.parentNode.removeChild(c));return d}
function showPanelFor(node){const p=node.closest('.tabpanel'),d=node.closest('details.card');if(d)d.open=true;if(p&&p.hidden){const i=[...p.parentNode.querySelectorAll(':scope>.tabpanel')].indexOf(p);p.parentNode.querySelector('.wardseg').children[i]?.click()}}
{const mk=tabify('#v-design',[['Pick your doll','Doll'],['Wardrobe','Wardrobe'],['Fabric','Fabric'],['Draw on clothes','Draw']],'Make it yours','orange');if(mk&&matchMedia('(min-width:760px) and (hover:hover)').matches&&!window.BRICO_NATIVE)mk.open=true}
tabify('#v-design',[['Print it','Print'],['My designs','My designs'],['Sample outfits','Samples']],'Print, save and samples','violet');
tabify('#v-crafts',[['Crochet 1','Chain'],['Crochet 2','Square']],'Crochet','orange');
tabify('#v-crafts',[["Cat's cradle",'Cat\'s cradle'],['String games around','Around the world']],'String games','yellow');
tabify('#v-crafts',[['Friendship bracelets','Forward knot'],['Bracelet maker','Bracelet maker']],'Friendship bracelets','green');
tabify('#v-crafts',[['Knots: the square','Square'],['Knots: overhand','Overhand, 8'],['Knots: hitches','Hitches'],['Knots: bowline','Bowline']],'Knots','blue');
tabify('#v-clay',[['Salt dough','Salt dough'],['Baking-soda clay','Soda clay']],'Make your own clay','orange');
tabify('#v-clay',[['Pinch pot','Pinch'],['Coil pot','Coil'],['Slab box','Slab'],['Pottery wheel','Wheel'],['Kilns','Kilns']],'How to make pots','green');
tabify('#v-clay',[['Clay ovens: how','How they\'re built'],['Clay ovens around','Bread and pizza']],'Clay ovens','red');
tabify('#v-clay',[['Pots and what','Pots and uses'],['Clay around the world','Historic sites']],'Clay history','indigo');
tabify('#v-clay',[['Design your own pot','Pot'],['Tile painter','Tile']],'Design your own','violet');
tabify('#v-rugs',[['Braided rag rug','Rag rug'],['Cardboard loom','Loom'],['Latch hook','Latch hook']],'Make a rug','orange');
tabify('#v-rugs',[['How real carpets','How they\'re made'],['Rugs around the world','Historic sites']],'Rug history','indigo');
tabify('#v-care',[['Read the care label','Label'],['Fabric cheat sheet','Fabrics'],['Stains','Stains'],['Make whites','Whites']],'Laundry know-how','blue');
tabify('#v-care',[['Homemade laundry soap','Laundry soap'],['Dye with plants','Plant dyes']],'Make your own','green');
{const cv=tabify('#v-covers',[['1. Snap','1 Snap'],['2. Pick','2 Look'],['3. How much','3 Buy'],['4. Cut','4 Sew'],['5. Print','5 Print']],'Cover it in 5 steps','red');
 if(cv){cv.open=true;const seg=cv.querySelector('.wardseg');seg.classList.add('steps5');cv.closest('.view')?.querySelector('.openall')?.setAttribute('hidden','');let ps=[...cv.querySelectorAll(':scope>.body>.tabpanel')];
  ps.forEach((p,i)=>{if(i<ps.length-1){const n=el('button',`Next: ${seg.children[i+1].textContent.replace(/^\d /,'')}`,'btn nextstep');n.type='button';n.addEventListener('click',()=>{seg.children[i+1].click();cv.scrollIntoView({block:'start',behavior:'smooth'})});p.appendChild(n)}})}}
$('#mBody').addEventListener('click',()=>setMode(mode==='body'?'move':'body'));
$('#bodyReset').addEventListener('click',()=>{push();st.prop={};render();toast('Back to a normal body')});
async function dollPNG(){const s=svg.cloneNode(true);s.querySelectorAll('.hnd').forEach(x=>x.remove());s.querySelectorAll('[stroke="#2F72D6"][stroke-dasharray]').forEach(x=>x.remove());s.setAttribute('xmlns','http://www.w3.org/2000/svg');s.setAttribute('width','720');s.setAttribute('height','1200');
 const url=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(s)],{type:'image/svg+xml'}));
 try{const im=await new Promise((r,j)=>{const i=new Image();i.onload=()=>r(i);i.onerror=j;i.src=url});const cv=document.createElement('canvas');cv.width=720;cv.height=1200;const x=cv.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,720,1200);x.drawImage(im,0,0,720,1200);
  return await new Promise(r=>cv.toBlob(r,'image/png'))}finally{URL.revokeObjectURL(url)}}
const dollName=()=>(($('#desName').value.trim()||st.name||'my doll')+'').replace(/[^\w -]+/g,'').trim().replace(/\s+/g,'-')||'my-doll';
$('#kPrint').addEventListener('click',()=>{showPanelFor($('#bPrint'));$('#bPrint').click()});
$('#kSave').addEventListener('click',async()=>{$('#bSave').click();try{const bl=await dollPNG();if(bl)await saveFile('BricoLore-'+dollName()+'.png',bl)}catch(x){}});
$('#kShare').addEventListener('click',async()=>{let bl;try{bl=await dollPNG()}catch(x){}if(!bl){toast('Could not make the picture');return}
 const file=new File([bl],'BricoLore-'+dollName()+'.png',{type:'image/png'});
 try{if(navigator.canShare&&navigator.canShare({files:[file]})){await navigator.share({files:[file],title:'My BricoLore doll',text:'Look what I made in BricoLore!'});return}}catch(x){if(x&&x.name==='AbortError')return}
 await saveFile(file.name,bl);toast('Saved the picture. Send it from your Photos or Files.')});
$('#bNew').addEventListener('click',()=>{push();st={...st,items:[],name:''};sel=null;$('#desName').value='';render()});

/* ---------- print sheet ---------- */
function bboxOf(markup){const m=$('#meas-svg');m.innerHTML=`<g>${markup}</g>`;const bb=m.firstChild.getBBox();m.innerHTML='';return bb}
function tabsFor(it,b){const T=G[it.t].tabs,f=(x,y,w,h)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="#fff" stroke="${INK}" stroke-width="1.5"/>`;
 if(T==='top')return f(b.cx-b.sw+2,b.shY-17,14,16)+f(b.cx+b.sw-16,b.shY-17,14,16)+f(b.cx-b.ww-22,b.waistY-8,16,14)+f(b.cx+b.ww+6,b.waistY-8,16,14);
 if(T==='bottom')return f(b.cx-b.ww-20,b.waistY-6,16,14)+f(b.cx+b.ww+4,b.waistY-6,16,14)+f(b.cx-b.hw-22,b.hipY-6,16,14)+f(b.cx+b.hw+6,b.hipY-6,16,14);
 if(T==='hat')return f(b.cx-b.rx*1.2,b.hy-b.hd*.05,14,14)+f(b.cx+b.rx*1.2-14,b.hy-b.hd*.05,14,14);return''}
$('#bPrint').addEventListener('click',async()=>{const btn=$('#bPrint');btn.disabled=true;$('#printMsg').textContent='Making your sheet…';
 try{const blob=await makeSheet();if(blob)await saveFile((st.name||'paper-doll').replace(/[^\w -]+/g,'').trim().replace(/\s+/g,'-')+'.pdf',blob)}catch(e){say('Could not make the sheet',String(e.message||e))}
 btn.disabled=false;$('#printMsg').textContent='Cut on the black lines. Fold the white tabs back over the doll.'});
async function makeSheet(){const jsPDF=window.jspdf?.jsPDF;if(!jsPDF)throw new Error('The PDF maker is still loading. Try again in a few seconds.');
 const b=body(st.doll,st.size,st.prop),plain=$('#coloring').checked,a4=$('#paper').value==='a4',PW=a4?794:816,PH=a4?1123:1056,M=40,K=1.3,copies=+$('#copies').value;
 const pieces=[];const stand=`<path d="M${b.cx-55},${b.footY+4} L${b.cx+55},${b.footY+4} L${b.cx+70},${b.footY+58} L${b.cx-70},${b.footY+58}Z" fill="#fff" stroke="${INK}" stroke-width="2"/><line x1="${b.cx-55}" y1="${b.footY+4}" x2="${b.cx+55}" y2="${b.footY+4}" stroke="${INK}" stroke-dasharray="6 4"/><text x="${b.cx}" y="${b.footY+36}" font-size="13" text-anchor="middle" font-family="sans-serif" fill="${INK}">fold back to stand</text>`;
 const dm=stand+dollOr(b,st,plain,'pd');pieces.push({m:dm,bb:bboxOf(dm)});
 st.items.forEach((it,j)=>{const m=tabsFor(it,b)+itemInner({...it,dx:0,dy:0},b,'p'+j+'_',plain);const bb=bboxOf(m);for(let c=0;c<copies;c++)pieces.push({m:m.replaceAll(`p${j}_`,`p${j}_${c}_`),bb})});
 const pages=[[]],W=PW-M,H=PH-M,d0=pieces.shift(),dw=(d0.bb.width+12)*K,dh=(d0.bb.height+12)*K;pages[0].push({...d0,x:M,y:M+30});
 const left=()=>pages.length===1&&y<M+30+dh?M+dw+10:M;let y=M+30,x=left(),rowH=0;
 for(const p of pieces){const w=(p.bb.width+12)*K,h=(p.bb.height+12)*K;if(x+w>W&&x>left()){y+=rowH+10;rowH=0;x=left()}if(y+h>H){pages.push([]);y=M+30;rowH=0;x=left()}pages[pages.length-1].push({...p,x,y});x+=w+10;rowH=Math.max(rowH,h)}
 const pdf=new jsPDF({unit:'px',format:[PW,PH],hotfixes:['px_scaling']});
 for(let i=0;i<pages.length;i++){$('#printMsg').textContent=`Drawing page ${i+1} of ${pages.length}…`;
  const body_=pages[i].map(p=>`<g transform="translate(${p.x},${p.y}) scale(${K}) translate(${-p.bb.x+6},${-p.bb.y+6})">${p.m}</g>`).join('');
  const s=`<svg xmlns="http://www.w3.org/2000/svg" width="${PW}" height="${PH}" viewBox="0 0 ${PW} ${PH}"><rect width="${PW}" height="${PH}" fill="#fff"/><text x="${M}" y="${M+8}" font-family="sans-serif" font-size="15" font-weight="bold" fill="${INK}">${esc(st.name||'My paper doll')} · page ${i+1} of ${pages.length}</text><text x="${PW-M}" y="${M+8}" text-anchor="end" font-family="sans-serif" font-size="12" fill="#666">BricoLore · cut on the lines, fold tabs back</text>${body_}</svg>`;
  const img=await svgToJpeg(s,PW,PH);if(i)pdf.addPage([PW,PH]);pdf.addImage(img,'JPEG',0,0,PW,PH)}
 return pdf.output('blob')}
function svgToJpeg(s,w,h){return new Promise((res,rej)=>{const u=URL.createObjectURL(new Blob([s],{type:'image/svg+xml'})),im=new Image();im.onload=()=>{const cv=document.createElement('canvas'),k=2;cv.width=w*k;cv.height=h*k;const x=cv.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,cv.width,cv.height);x.drawImage(im,0,0,cv.width,cv.height);URL.revokeObjectURL(u);res(cv.toDataURL('image/jpeg',.92))};im.onerror=()=>{URL.revokeObjectURL(u);rej(new Error('Could not draw the page'))};im.src=u})}

/* ================= 3D ================= */
const threeReady=new Promise(res=>{if(window.THREE)return res(window.THREE);let n=0;const t=setInterval(()=>{if(window.THREE||++n>100){clearInterval(t);res(window.THREE||null)}},100)});
const ELL=(()=>{const a=1,b=.72;return Math.PI*(3*(a+b)-Math.sqrt((3*a+b)*(a+3*b)))})(); // ellipse perimeter per unit half-width, depth ratio .72
function viewer(host){const T=window.THREE;if(!T)return null;
 let R;try{R=new T.WebGLRenderer({antialias:true,alpha:true})}catch(e){return null}
 R.setPixelRatio(Math.min(2,devicePixelRatio||1));R.outputEncoding=T.sRGBEncoding;host.prepend(R.domElement);R.domElement.setAttribute('aria-label','3D view. Drag or use arrow keys to turn.');R.domElement.tabIndex=0;
 const S=new T.Scene(),C=new T.PerspectiveCamera(28,1,.1,5000);
 S.add(new T.HemisphereLight(0xffffff,0x9d90b6,.8));const d1=new T.DirectionalLight(0xffffff,.75);d1.position.set(40,80,100);S.add(d1);const d2=new T.DirectionalLight(0xffe7d6,.35);d2.position.set(-80,30,-60);S.add(d2);
 const root=new T.Group();S.add(root);
 const v={T,R,S,C,root,yaw:.45,pitch:.06,zoom:1,box:null,dirty:true,visible:false,raf:0,auto:!matchMedia('(prefers-reduced-motion: reduce)').matches};
 const kick=()=>{v.dirty=true;if(v.visible&&!v.raf)v.raf=requestAnimationFrame(frame)};v.kick=kick;
 function place(){if(!v.box)return;const c=v.box.getCenter(new T.Vector3()),sz=v.box.getSize(new T.Vector3()),t=Math.tan(C.fov*Math.PI/360);
  const dist=Math.max(sz.y/(2*t),Math.max(sz.x,sz.z)/(2*t*C.aspect))*1.18/v.zoom+Math.max(sz.x,sz.z)*.5;
  C.position.set(c.x+Math.sin(v.yaw)*Math.cos(v.pitch)*dist,c.y+Math.sin(v.pitch)*dist,c.z+Math.cos(v.yaw)*Math.cos(v.pitch)*dist);C.near=dist/50;C.far=dist*10;C.updateProjectionMatrix();C.lookAt(c)}
 function frame(){v.raf=0;if(!v.visible)return;if(v.auto&&!v.ptr.size){v.yaw+=.005;v.dirty=true}if(v.dirty){place();R.render(S,C);v.dirty=false}if(v.auto)v.raf=requestAnimationFrame(frame)}
 v.set=obj=>{for(const c of[...root.children]){root.remove(c);c.traverse(o=>{o.geometry?.dispose();const m=o.material;(Array.isArray(m)?m:m?[m]:[]).forEach(x=>{x.map?.dispose();x.dispose()})})}root.add(obj);v.box=new T.Box3().setFromObject(obj);kick()};
 const size=()=>{const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;R.setSize(w,h,false);C.aspect=w/h;C.updateProjectionMatrix();kick()};
 new ResizeObserver(size).observe(host);size();
 new IntersectionObserver(e=>{v.visible=e[e.length-1].isIntersecting;if(v.visible)kick()}).observe(host);
 v.ptr=new Map();let pinch=0;const cv=R.domElement;
 cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);v.ptr.set(e.pointerId,[e.clientX,e.clientY]);v.auto=false;if(v.ptr.size===2){const[a,b]=[...v.ptr.values()];pinch=Math.hypot(a[0]-b[0],a[1]-b[1])}});
 cv.addEventListener('pointermove',e=>{const p=v.ptr.get(e.pointerId);if(!p)return;const nx=e.clientX,ny=e.clientY;
  if(v.ptr.size===1){v.yaw-=(nx-p[0])*.01;v.pitch=Math.max(-.7,Math.min(.9,v.pitch+(ny-p[1])*.006))}
  v.ptr.set(e.pointerId,[nx,ny]);if(v.ptr.size===2){const[a,b]=[...v.ptr.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pinch)v.zoom=Math.max(.6,Math.min(4,v.zoom*d/pinch));pinch=d}kick()});
 const up=e=>{v.ptr.delete(e.pointerId);pinch=0};cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
 cv.addEventListener('wheel',e=>{e.preventDefault();v.zoom=Math.max(.6,Math.min(4,v.zoom*Math.exp(-e.deltaY*.0012)));v.auto=false;kick()},{passive:false});
 cv.addEventListener('keydown',e=>{const k=e.key;if(!/^Arrow|^[+-]$/.test(k))return;e.preventDefault();v.auto=false;if(k==='ArrowLeft')v.yaw+=.2;if(k==='ArrowRight')v.yaw-=.2;if(k==='ArrowUp')v.pitch=Math.min(.9,v.pitch+.1);if(k==='ArrowDown')v.pitch=Math.max(-.7,v.pitch-.1);if(k==='+')v.zoom=Math.min(4,v.zoom*1.15);if(k==='-')v.zoom=Math.max(.6,v.zoom/1.15);kick()});
 return v}
const mat=(c,o={})=>new THREE.MeshStandardMaterial({color:new THREE.Color(hex(c)).convertSRGBToLinear(),roughness:.7,metalness:0,side:THREE.DoubleSide,...o});
// lathe from [radius, height] pairs (bottom to top), smoothed
function lathe(prof,seg=40){const T=THREE,pts=new T.SplineCurve(prof.map(p=>new T.Vector2(Math.max(.001,p[0]),p[1]))).getPoints(Math.max(24,prof.length*8));return new T.LatheGeometry(pts,seg)}
function interp(prof,y){// prof: [[r,y]] any order by y
 const P=prof.slice().sort((a,b)=>a[1]-b[1]);if(y<=P[0][1])return P[0][0];for(let i=1;i<P.length;i++)if(y<=P[i][1]){const t=(y-P[i-1][1])/(P[i][1]-P[i-1][1]||1);return P[i-1][0]+(P[i][0]-P[i-1][0])*t}return P[P.length-1][0]}
/* Body model. b = 2D anchors, s = world units per px, o = overrides (half-widths/radii in world units) */
function bodyModel(b,s,o={}){const T=THREE,g=new T.Group(),Y=y=>(b.footY-y)*s,Z=.72,skin=mat(o.skin||SKINS[1],{roughness:.55});
 const shA=o.shA??b.sw*s,chA=o.chA??(b.sw-5)*s,waA=o.waA??b.ww*s,hiA=o.hiA??b.hw*s,neA=o.neA??b.nw*.66*s,cr=b.crotchY;
 const rh=o.rh??b.rx*s,ky=o.ky??b.ry/b.rx,kz=1.08,hcY=Y(b.top)-rh*ky;
 const tor=[[.001,cr],[hiA*.8,cr-b.hd*.03],[hiA*.98,b.hipY+b.hd*.03],[hiA,b.hipY-b.hd*.04],[waA+(hiA-waA)*.45,(b.hipY+b.waistY)/2],[waA,b.waistY],[chA*.98,(b.waistY+b.chestY)/2],[chA,b.chestY],[shA*.97,b.shY+b.hd*.2],[shA*.82,b.shY+b.hd*.03],[neA*1.9,b.shY-b.hd*.04],[neA*1.08,b.shY-b.hd*.1],[neA,b.neckY],[neA*.95,b.top+b.hd*.85],[.001,b.top+b.hd*.85]];
 const torso=new T.Mesh(lathe(tor.map(p=>[p[0],Y(p[1])]),48),skin);torso.scale.z=Z;g.add(torso);
 // legs
 const thR=o.thR??hiA*.5,lc=o.lc??(hiA-thR*.98),kR=o.kR??thR*.56,caR=kR*1.12,anR=kR*.62;
 const legProf=[[.001,b.footY-anR*1.3/s],[anR,b.ankleY],[anR*1.08,b.ankleY-(b.ankleY-b.kneeY)*.12],[caR,b.kneeY+(b.ankleY-b.kneeY)*.3],[kR,b.kneeY],[kR*1.05,b.kneeY-(b.kneeY-cr)*.15],[thR*.86,b.kneeY-(b.kneeY-cr)*.6],[thR,cr],[thR*.9,b.hipY],[.001,b.hipY-b.hd*.02]];
 const legs=[];for(const side of[-1,1]){const L=new T.Mesh(lathe(legProf.map(p=>[p[0],Y(p[1])]),32),skin);L.position.x=side*lc;L.scale.z=.92;g.add(L);legs.push(L);
  const ft=new T.Mesh(new T.SphereGeometry(1,20,14),skin);ft.scale.set(anR*1.4,anR*1.05,anR*2.7);ft.position.set(side*(lc+anR*.15),anR*1.0,anR*1.0);g.add(ft)}
 // modest underclothes: tee (crew neck, short sleeves) + knee-length shorts, always on
 const um=mat('#f4efe8',{roughness:.9}),pp=b.hd*.012*s;
 {const sh=(prof,z)=>{const m=new T.Mesh(lathe(prof.map(q=>[q[0]+pp,Y(q[1])]),40),um);m.scale.z=z;g.add(m)},hw=(b.hipY+b.waistY)/2;
  sh([[waA+(hiA-waA)*.45,hw],[waA,b.waistY],[chA*.98,(b.waistY+b.chestY)/2],[chA,b.chestY],[shA*.97,b.shY+b.hd*.2],[shA*.82,b.shY+b.hd*.03],[neA*1.9,b.shY-b.hd*.04],[neA*1.3,b.shY-b.hd*.085]],Z);
  sh([[.001,cr+b.hd*.03],[hiA*.8,cr-b.hd*.03],[hiA*.98,b.hipY+b.hd*.03],[hiA,b.hipY-b.hd*.04],[waA+(hiA-waA)*.45,hw],[waA,b.waistY-b.hd*.02]],Z);
  const sl=[[kR*1.12,b.kneeY-(b.kneeY-cr)*.1],[kR*1.05,b.kneeY-(b.kneeY-cr)*.15],[thR*.86,b.kneeY-(b.kneeY-cr)*.6],[thR,cr],[thR*.9,b.hipY]];
  for(const side of[-1,1]){const m=new T.Mesh(lathe(sl.map(q=>[q[0]+pp*1.4,Y(q[1])]),28),um);m.position.x=side*lc;m.scale.z=.92;g.add(m)}}
 // arms on pivots
 const arR=o.arR??b.armW*1.05*s,[a,w]=armPts(b,1),dx=(w[0]-a[0])*s,dy=(w[1]-a[1])*s,Lm=Math.hypot(dx,dy),ang=Math.atan2(dx,dy),arms=[];
 const armProf=[[.001,arR*.7],[arR*.95,0],[arR,-Lm*.12],[arR*.85,-Lm*.3],[arR*.74,-Lm*.47],[arR*.8,-Lm*.58],[arR*.68,-Lm*.8],[arR*.55,-Lm*.98],[.001,-Lm*1.01]];
 for(const side of[-1,1]){const p=new T.Group();p.position.set(side*(o.armX??(b.sw-8)*s),Y(b.shY+7),0);p.rotation.z=side*ang;
  const A=new T.Mesh(lathe(armProf,28),skin);A.scale.z=.92;p.add(A);const SL=new T.Mesh(lathe([[arR*.55,arR*.62],[arR*.95,0],[arR,-Lm*.12],[arR*.92,-Lm*.27]].map(q=>[q[0]+pp*1.4,q[1]]),28),um);SL.scale.z=.92;p.add(SL);const hd=new T.Mesh(new T.SphereGeometry(1,16,12),skin);hd.scale.set(arR*.42,arR*1.35,arR*.75);hd.position.y=-Lm-arR*1.05;p.add(hd);g.add(p);arms.push(p)}
 // head
 const H=new T.Group();H.position.set(0,hcY,0);g.add(H);const head=new T.Mesh(new T.SphereGeometry(rh,40,30),skin);head.scale.set(1,ky,kz);H.add(head);
 for(const side of[-1,1]){const e=new T.Mesh(new T.SphereGeometry(rh*.16,12,10),skin);e.scale.set(.6,1.3,1);e.position.set(side*rh*.98,rh*.05,0);H.add(e)}
 const fz=(x,y)=>kz*rh*Math.sqrt(Math.max(0,1-(x/rh)**2-(y/(rh*ky))**2));
 const eyeC=o.eye||EYES[0],white=mat('#ffffff',{roughness:.3}),iris=mat(eyeC,{roughness:.3}),pup=mat('#111111',{roughness:.2});
 for(const side of[-1,1]){const x=side*rh*.36,y=rh*.08,z=fz(x,y);
  const wht=new T.Mesh(new T.SphereGeometry(rh*.15,16,12),white);wht.scale.set(1.15,.72,.45);wht.position.set(x,y,z-rh*.035);H.add(wht);
  const ir=new T.Mesh(new T.SphereGeometry(rh*.085,16,12),iris);ir.scale.set(1,1,.4);ir.position.set(x,y,z+rh*.03);H.add(ir);
  const pp=new T.Mesh(new T.SphereGeometry(rh*.042,12,10),pup);pp.scale.set(1,1,.4);pp.position.set(x,y,z+rh*.05);H.add(pp);
  const br=new T.Mesh(new T.CylinderGeometry(rh*.028,rh*.028,rh*.26,8),mat(shade(hex(o.hairColor||'#3b2417'),-.2)));br.rotation.z=Math.PI/2-side*.12;br.position.set(x,y+rh*.24*ky*.8,fz(x,y+rh*.25)+rh*.01);H.add(br)}
 const nose=new T.Mesh(new T.SphereGeometry(rh*.075,12,10),skin);nose.scale.set(.9,1,.9);nose.position.set(0,-rh*.2,fz(0,-rh*.2)+rh*.01);H.add(nose);
 const lipC=mix(o.skin||SKINS[1],'#c2455a',.45),lip=new T.Mesh(new T.SphereGeometry(rh*.13,16,10),mat(lipC,{roughness:.45}));lip.scale.set(1.25,.38,.4);lip.position.set(0,-rh*.5,fz(0,-rh*.5));H.add(lip);
 // hair
 if(o.hair&&o.hair!=='bald'){const hm=mat(o.hairColor||'#3b2417',{roughness:.85}),st=o.hair,add=(geo,fn)=>{const m=new T.Mesh(geo,hm);fn&&fn(m);H.add(m);return m};
  const cap=(th,sc=1.07)=>add(new T.SphereGeometry(rh*sc,40,20,0,Math.PI*2,0,Math.PI*th),m=>{m.scale.set(1,ky,kz);m.rotation.x=-.42});
  if(st==='curly'){add(new T.IcosahedronGeometry(rh*1.3,2),m=>{m.material=mat(o.hairColor,{roughness:.95,flatShading:true});m.scale.set(1,ky*.92,kz);m.position.set(0,rh*.12,-rh*.18)})}
  else cap(st==='buzz'?.5:.55,st==='buzz'?1.025:1.07);
  if(st==='bob'||st==='long'){add(new T.SphereGeometry(rh*1.1,40,20,Math.PI/2+1.05,Math.PI*2-2.1,.2*Math.PI,.62*Math.PI),m=>{m.scale.set(1,ky,kz);m.rotation.x=-.1})}
  if(st==='long'){const h=hcY-Y(b.shY+b.hd*1.05);add(new T.CylinderGeometry(rh*1.08,rh*1.25,h,32,1,true,1.1,Math.PI*2-2.2),m=>{m.scale.z=.85;m.position.y=-h/2})}
  if(st==='pony'){add(new T.SphereGeometry(rh*.3,16,12),m=>m.position.set(0,rh*.55*ky,-rh*.95));add(new T.ConeGeometry(rh*.32,rh*2.2,16),m=>{m.rotation.x=Math.PI+.35;m.position.set(0,-rh*.35,-rh*1.3)})}
  if(st==='puffs'){for(const side of[-1,1])add(new T.SphereGeometry(rh*.62,24,18),m=>m.position.set(side*rh*1.0,rh*.82*ky*.8,-rh*.1))}}
 g.userData={Y,s,b,shA,chA,waA,hiA,neA,thR,lc,arR,Lm,ang,arms,legs,rh,ky,kz,hcY,legProf,Z};return g}
/* garments in 3D */
const texCache=new Map();
function fabricTex(it,cb){const T=THREE,key=it.pat==='image'?it.img:it.pat+it.c1+it.c2;if(texCache.has(key)){cb(texCache.get(key));return}
 const im=new Image();im.onload=()=>{const cv=document.createElement('canvas');cv.width=cv.height=128;const x=cv.getContext('2d');x.drawImage(im,0,0,128,128);const t=new T.CanvasTexture(cv);t.wrapS=t.wrapT=T.RepeatWrapping;t.encoding=T.sRGBEncoding;texCache.set(key,t);cb(t)};
 if(it.pat==='image'&&okImg(it.img))im.src=it.img;
 else{const s=32,svgS=`<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128"><defs><pattern id="p" width="${s}" height="${s}" patternUnits="userSpaceOnUse">${patInner(it.pat,it.c1,it.c2,s)}</pattern></defs><rect width="128" height="128" fill="url(#p)"/></svg>`;im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svgS)}}
function garmentMat(it,rep,v){const solid=!it.pat||it.pat==='solid'||(it.pat==='image'&&!okImg(it.img));const m=mat(solid?it.c1:'#ffffff',{roughness:.85});
 if(!solid)fabricTex(it,t=>{const tt=t.clone();tt.needsUpdate=true;tt.repeat.set(rep[0],rep[1]);m.map=tt;m.needsUpdate=true;v?.kick()});return m}
function garment3D(it,M,v){const T=THREE,u=M.userData,{b,Y,s,Z}=u,g=new T.Group(),pad=b.hd*.055*s,t=it.t;
 const shell=(prof,rep,zs=Z,seg=48)=>{const m=new T.Mesh(lathe(prof.map(p=>[p[0]+pad,Y(p[1])]),seg),garmentMat(it,rep,v));m.scale.z=zs;g.add(m);return m};
 const torsoUp=(hemY,hemHalf,extra=0)=>{const lv=[[u.hiA,b.hipY],[u.waA+(u.hiA-u.waA)*.5,(b.hipY+b.waistY)/2],[u.waA,b.waistY],[u.chA,b.chestY],[u.shA*.97,b.shY+b.hd*.2],[u.shA*.82,b.shY+b.hd*.03],[u.neA*1.9,b.shY-b.hd*.03]].filter(p=>p[1]<hemY-2);
  return[[hemHalf*s,hemY],...lv.map(p=>[p[0]+extra*s,p[1]])]};
 const sleeve=(frac,extra=0,taper=1)=>{const L=u.Lm*frac,r=u.arR+pad+extra*s;for(const p of u.arms){const m=new T.Mesh(lathe([[r*(frac>.6?.78*taper:1.02),-L],[r*(frac>.6?.85:1.02),-L*.6],[r*1.06,-L*.15],[r*1.06,0],[r*.85,u.arR*.6],[.001,u.arR*.95]],28),garmentMat(it,[1,1],v));m.scale.z=.95;
  const w=new T.Object3D();w.add(m);w.position.copy(p.position);w.rotation.copy(p.rotation);g.add(w)}};
 const legTubes=(yEnd,loose)=>{for(const side of[-1,1]){const prof=[];const n=8,cr=b.crotchY;for(let i=0;i<=n;i++){const y=b.hipY+(yEnd-b.hipY)*i/n;prof.push([interp(u.legProf,y)+pad*(1+loose*i/n),y])}
  const m=new T.Mesh(lathe(prof.reverse().map(p=>[p[0],Y(p[1])]),32),garmentMat(it,[1,3],v));m.position.x=side*u.lc;m.scale.z=.92;g.add(m)}};
 const hipTop=(k=1)=>shell([[.001,b.crotchY+b.hd*.03],[u.hiA*.82,b.crotchY],[u.hiA+k*s,b.hipY],[u.waA+4*k*s,b.waistY-3*k]],[3,1]);
 switch(t){
  case'tee':shell(torsoUp(b.waistY+b.hd*.45,b.hw+5),[3,2]);sleeve(.3);break;
  case'longtee':shell(torsoUp(b.waistY+b.hd*.45,b.hw+5),[3,2]);sleeve(.96);break;
  case'tank':{const p=torsoUp(b.waistY+b.hd*.4,b.hw+4).filter(q=>q[1]>b.shY+b.hd*.1);p.push([u.chA*.78,b.shY+b.hd*.02]);shell(p,[3,2]);break}
  case'dress':shell(torsoUp(b.kneeY-4,b.hw+34),[4,3]);sleeve(.2);break;
  case'jacket':shell(torsoUp(b.hipY+12,b.hw+9,3).map(p=>[p[0]+pad*.8,p[1]]),[3,2]);sleeve(.99,2.5);break;
  case'skirt':shell([[(b.hw+24)*s,b.hipY+(b.kneeY-b.hipY)*.6],[u.hiA+6*s,b.hipY],[u.waA+4*s,b.waistY-3]],[4,2],.82);break;
  case'maxi':shell([[(b.hw+44)*s,b.ankleY-6],[u.hiA+6*s,b.hipY],[u.waA+4*s,b.waistY-3]],[5,4],.85);break;
  case'pants':hipTop(1);legTubes(b.ankleY+2,1);break;
  case'shorts':hipTop(1.2);legTubes(b.hipY+(b.kneeY-b.hipY)*.45,1.2);break;
  case'hat':case'beanie':case'cap':{const H=new T.Group();H.position.set(0,u.hcY,0);const rh=u.rh,m=garmentMat(it,[3,1],v);
   if(t==='hat'){const br=new T.Mesh(new T.CylinderGeometry(rh*1.8,rh*1.8,rh*.05,48),m);br.position.y=rh*.55;H.add(br);const cr=new T.Mesh(new T.SphereGeometry(rh*1.08,40,16,0,Math.PI*2,0,Math.PI*.5),m);cr.scale.set(1,ky1(u),u.kz);cr.position.y=rh*.5;H.add(cr);const band=new T.Mesh(new T.CylinderGeometry(rh*1.09,rh*1.09,rh*.2,48,1,true),mat(shade(hex(it.c1),-.35)));band.scale.z=u.kz;band.position.y=rh*.65;H.add(band)}
   if(t==='beanie'){const cr=new T.Mesh(new T.SphereGeometry(rh*1.1,40,20,0,Math.PI*2,0,Math.PI*.56),m);cr.scale.set(1,u.ky,u.kz);cr.rotation.x=-.25;H.add(cr);const band=new T.Mesh(new T.TorusGeometry(rh*1.08,rh*.12,12,48),m);band.rotation.x=Math.PI/2-.25;band.scale.set(1,u.kz,1);band.position.set(0,rh*.32,-rh*.08);H.add(band);const pom=new T.Mesh(new T.SphereGeometry(rh*.3,16,12),m);pom.position.set(0,rh*u.ky*1.1,-rh*.28);H.add(pom)}
   if(t==='cap'){const cr=new T.Mesh(new T.SphereGeometry(rh*1.08,40,20,0,Math.PI*2,0,Math.PI*.52),m);cr.scale.set(1,u.ky*.95,u.kz);cr.rotation.x=-.3;H.add(cr);const bill=new T.Mesh(new T.CylinderGeometry(rh*1.75,rh*1.75,rh*.05,40,1,false,-Math.PI/2,Math.PI),m);bill.scale.z=1.15;bill.position.set(0,rh*.38,0);bill.rotation.x=.12;H.add(bill)}
   g.add(H);break}
  case'crown':case'tiara':case'flowers':{const H=new T.Group();H.position.set(0,u.hcY,0);const rh=u.rh,m=garmentMat(it,[3,1],v);
   if(t==='crown'){const c=new T.Mesh(new T.CylinderGeometry(rh*.92,rh*.88,rh*.55,10,1,true),m);c.position.y=rh*1.0;c.scale.z=u.kz;H.add(c);for(let i=0;i<5;i++){const a=i/5*Math.PI*2,p=new T.Mesh(new T.ConeGeometry(rh*.14,rh*.35,8),m);p.position.set(Math.sin(a)*rh*.9,rh*1.42,Math.cos(a)*rh*.9*u.kz);H.add(p)}}
   if(t==='tiara'){const c=new T.Mesh(new T.TorusGeometry(rh*.98,rh*.05,8,32,Math.PI),m);c.rotation.x=-Math.PI/2+.5;c.rotation.z=Math.PI;c.position.y=rh*.62;c.scale.y=u.kz;H.add(c);const p=new T.Mesh(new T.ConeGeometry(rh*.12,rh*.32,6),m);p.position.set(0,rh*1.0,rh*.82*u.kz);H.add(p)}
   if(t==='flowers')for(let i=0;i<12;i++){const a=i/12*Math.PI*2,fl=new T.Mesh(new T.SphereGeometry(rh*.16,12,8),i%2?m:mat(shade(hex(it.c1),.3)));fl.position.set(Math.sin(a)*rh*1.0,rh*.72,Math.cos(a)*rh*1.0*u.kz);H.add(fl)}
   g.add(H);break}
  case'hijab':case'turban':case'gele':case'scarf':case'bandana':{const H=new T.Group();H.position.set(0,u.hcY,0);const rh=u.rh,m=garmentMat(it,[3,1],v);
   if(t==='hijab'){const cr=new T.Mesh(new T.SphereGeometry(rh*1.13,40,24,Math.PI*.22,Math.PI*1.56,0,Math.PI*.78),m);cr.scale.set(1,u.ky*1.02,u.kz*1.04);cr.rotation.y=Math.PI;H.add(cr);
    const top=new T.Mesh(new T.SphereGeometry(rh*1.13,40,12,0,Math.PI*2,0,Math.PI*.3),m);top.scale.set(1,u.ky*1.02,u.kz*1.04);H.add(top);
    const dr=new T.Mesh(new T.CylinderGeometry(rh*1.0,u.shA*1.02,rh*1.5,40,1,true),m);dr.scale.z=u.kz*.9;dr.position.y=-rh*1.35;H.add(dr)}
   if(t==='turban'||t==='gele'||t==='scarf'){const cr=new T.Mesh(new T.SphereGeometry(rh*1.14,40,20,0,Math.PI*2,0,Math.PI*.6),m);cr.scale.set(1,u.ky*(t==='turban'?1.25:1.05),u.kz*1.05);cr.rotation.x=-.2;H.add(cr);
    if(t==='gele'){for(const sd of[-1,1]){const w=new T.Mesh(new T.ConeGeometry(rh*.5,rh*1.1,16),m);w.position.set(sd*rh*.6,rh*1.6,-rh*.1);w.rotation.z=-sd*.6;H.add(w)}}
    if(t==='turban'){const k=new T.Mesh(new T.TorusGeometry(rh*1.05,rh*.12,10,40),m);k.rotation.x=Math.PI/2-.3;k.scale.set(1,u.kz,1);k.position.y=rh*.45;H.add(k)}}
   if(t==='bandana'){const k=new T.Mesh(new T.TorusGeometry(rh*1.06,rh*.1,10,40),m);k.rotation.x=Math.PI/2-.35;k.scale.set(1,u.kz,1);k.position.y=rh*.5;H.add(k)}
   g.add(H);break}
  case'hoops':case'studs':case'drops':case'nosestud':case'glasses':case'sunnies':{const H=new T.Group();H.position.set(0,u.hcY,0);const rh=u.rh,m=mat(hex(it.c1));
   if(t==='hoops'||t==='studs'||t==='drops')for(const sd of[-1,1]){const e=t==='hoops'?new T.Mesh(new T.TorusGeometry(rh*.17,rh*.03,8,24),m):new T.Mesh(new T.SphereGeometry(rh*(t==='studs'?.06:.09),12,8),m);e.position.set(sd*rh*1.0,-rh*(t==='hoops'?.6:t==='drops'?.62:.4),0);if(t==='hoops')e.rotation.y=Math.PI/2;H.add(e)}
   if(t==='nosestud'){const e=new T.Mesh(new T.SphereGeometry(rh*.045,10,8),m);e.position.set(rh*.12,-rh*.4,rh*u.kz*1.02);H.add(e)}
   if(t==='glasses'||t==='sunnies'){for(const sd of[-1,1]){const l=new T.Mesh(new T.TorusGeometry(rh*.22,rh*.035,8,24),m);l.position.set(sd*rh*.36,-rh*.02,rh*u.kz*1.0);H.add(l);if(t==='sunnies'){const gl=new T.Mesh(new T.CircleGeometry(rh*.22,24),mat('#111'));gl.position.copy(l.position);gl.position.z+=.01;H.add(gl)}
     const arm=new T.Mesh(new T.CylinderGeometry(rh*.025,rh*.025,rh*.95,6),m);arm.rotation.x=Math.PI/2;arm.position.set(sd*rh*.6,-rh*.02,rh*u.kz*.55);H.add(arm)}}
   g.add(H);break}
  case'beads':case'necklace':{const k=new T.Mesh(new T.TorusGeometry(u.neA*1.5,b.hd*.022*s,8,32),mat(hex(it.c1)));k.rotation.x=Math.PI/2+.35;k.position.set(0,Y(b.shY+b.hd*.03),u.neA*.3);g.add(k);break}
  case'shoes':for(const side of[-1,1]){const an=u.legProf[1][0],sh=new T.Mesh(new T.SphereGeometry(1,24,16),garmentMat(it,[1,1],v));sh.scale.set(an*1.65,an*1.25,an*3.0);sh.position.set(side*(u.lc+an*.15),an*1.05,an*1.05);g.add(sh)}break;
  case'bag':{const p=u.arms[1],m=garmentMat(it,[1,1],v),w=new T.Group();w.position.copy(p.position);w.rotation.copy(p.rotation);const bx=new T.Mesh(new T.BoxGeometry(b.hd*.38*s,b.hd*.32*s,b.hd*.12*s),m);bx.position.set(u.arR*.4,-u.Lm-b.hd*.25*s,u.arR*.6);bx.rotation.z=-p.rotation.z;w.add(bx);const hdl=new T.Mesh(new T.TorusGeometry(b.hd*.11*s,b.hd*.012*s,8,24,Math.PI),m);hdl.position.set(u.arR*.4,-u.Lm-b.hd*.09*s,u.arR*.6);hdl.rotation.z=-p.rotation.z;w.add(hdl);g.add(w);break}}
 return g}
function ky1(u){return Math.min(u.ky,1.05)}
let V3D=null,tm3=0;
function design3D(){clearTimeout(tm3);tm3=setTimeout(async()=>{const T=await threeReady,host=$('#stage3');if(!view3)return;
 if(!T){host.querySelector('.msg').textContent='3D needs a newer browser, or it is still loading. Try again in a moment.';return}
 if(!V3D)V3D=viewer(host);if(!V3D){host.querySelector('.msg').textContent='3D is not available on this device. The paper view still works.';return}
 const b=body(st.doll,st.size,st.prop),s=.1,cov3=Math.max(0,...st.items.map(i=>G[i.t]?.cover||0)),M=bodyModel(b,s,{skin:st.skin,hair:cov3>=2?'bald':cov3===1&&/long|pony|braid/.test(st.hair)?'bob':st.hair,hairColor:st.hairColor,eye:st.eye}),grp=new T.Group();grp.add(M);
 for(const it of st.items)if(G[it.t])grp.add(garment3D(it,M,V3D));V3D.set(grp)},60)}

/* measure viewer */
let VM=null,tmM=0;
const MCOL={head:'#8E4EC6',neck:'#5B5BD6',chest:'#2F72D6',waist:'#2A9259',hip:'#F5C02B',thigh:'#E8731C',upperArm:'#E5484D'};
function label3D(text,color,h){const T=THREE,cv=document.createElement('canvas'),x=cv.getContext('2d'),fs=44;x.font=`700 ${fs}px Inter, sans-serif`;const w=Math.ceil(x.measureText(text).width)+40;cv.width=w;cv.height=fs+28;
 x.font=`700 ${fs}px Inter, sans-serif`;x.fillStyle=color;const r=cv.height/2;x.beginPath();x.moveTo(r,0);x.arcTo(w,0,w,cv.height,r);x.arcTo(w,cv.height,0,cv.height,r);x.arcTo(0,cv.height,0,0,r);x.arcTo(0,0,w,0,r);x.fill();
 x.fillStyle=color==='#F5C02B'?'#2B2118':'#ffffff';x.textBaseline='middle';x.fillText(text,20,cv.height/2+2);
 const t=new T.CanvasTexture(cv);t.encoding=T.sRGBEncoding;const sp=new T.Sprite(new T.SpriteMaterial({map:t,depthTest:false,transparent:true}));sp.scale.set(h*w/cv.height,h,1);sp.renderOrder=10;return sp}
function measure3D(){clearTimeout(tmM);tmM=setTimeout(async()=>{const T=await threeReady,host=$('#measure3');if(!$('#v-patterns').classList.contains('show'))return;
 if(!T){host.querySelector('.msg').textContent='The 3D measuring guide is still loading.';return}
 if(!VM)VM=viewer(host);if(!VM){host.querySelector('.msg').textContent='3D is not available on this device.';return}
 const grp=$('#pGroup').value,m=meas,ht=m.height||60,kids=grp.startsWith('kids'),p=kids?{...BODIES.kidg,heads:4.6+Math.max(0,Math.min(1,(ht-35)/28.5))*1.8,fem:0}:grp==='men'?BODIES.man:BODIES.woman;
 const b=body(p),s=ht/b.H,ell=c=>c/ELL;
 const o={skin:SKINS[2],hair:'buzz',hairColor:'#4a3426',chA:ell(m.chest),waA:ell(m.waist),hiA:ell(m.hip),neA:ell(m.neck),shA:Math.max(m.shoulder/2*1.08,ell(m.chest)*1.04),thR:m.thigh/(2*Math.PI),arR:m.upperArm/(2*Math.PI),rh:m.head/(2*Math.PI*1.06),ky:1.2};
 o.lc=o.hiA-o.thR*.95;o.armX=o.shA-o.arR*.2;
 const M=bodyModel(b,s,o),u=M.userData,G3=new T.Group();G3.add(M);
 M.traverse(x=>{if(x.material&&x.material.color){x.material.transparent=true;x.material.opacity=.9}});
 const tube=ht*.006,un=U(),fmtv=v=>un===1?(+v).toFixed(1)+' in':Math.round(v*2.54)+' cm',lh=ht*.032;
 const ring=(k,a,zr,y,x=0,parent=G3,lx=1,ly=0)=>{const r=new T.Mesh(new T.TorusGeometry(a+tube,tube,10,64),mat(MCOL[k],{roughness:.4,emissive:new T.Color(MCOL[k]).multiplyScalar(.25)}));r.rotation.x=Math.PI/2;r.scale.set(1,zr,1);r.position.set(x,y,0);parent.add(r);
  const sp=label3D(MF.find(f=>f[0]===k)[1]+' '+fmtv(m[k]),MCOL[k],lh);sp.position.set(x+lx*(a+lh*2.6),y+ly,0);parent.add(sp)};
 ring('head',u.rh*1.03,u.kz,u.hcY+u.rh*.25,0,G3,1);
 ring('neck',u.neA*1.02,u.Z,u.Y(b.neckY+(b.shY-b.neckY)*.25),0,G3,-1);
 ring('chest',u.chA,u.Z,u.Y(b.chestY),0,G3,1);
 ring('waist',u.waA,u.Z,u.Y(b.waistY),0,G3,-1);
 ring('hip',u.hiA,u.Z,u.Y(b.hipY),0,G3,1);
 const ty=b.crotchY+b.hd*.15;ring('thigh',interp(u.legProf,ty),.92,u.Y(ty),u.lc,G3,1,-lh*.6);
 {const p=u.arms[0],w=new T.Group();w.position.copy(p.position);w.rotation.copy(p.rotation);G3.add(w);const r=new T.Mesh(new T.TorusGeometry(u.arR*1.02+tube,tube,10,48),mat(MCOL.upperArm,{roughness:.4}));r.rotation.x=Math.PI/2;r.scale.set(1,.92,1);r.position.y=-u.Lm*.2;w.add(r);
  const sp=label3D(MF.find(f=>f[0]==='upperArm')[1]+' '+fmtv(m.upperArm),MCOL.upperArm,lh);const wp=new T.Vector3(0,-u.Lm*.2,0);w.updateMatrixWorld();wp.applyMatrix4(w.matrixWorld);sp.position.set(wp.x-u.arR-lh*2.6,wp.y-lh*.8,0);G3.add(sp)}
 VM.set(G3)},120)}

/* ================= PATTERNS ================= */
// typical pattern-industry body charts, inches: [chest/bust, waist, hip, height, back waist length]
const CHART={kids:{'2':[21,20,22,35,8.5],'3':[22,20.5,23,38,9],'4':[23,21,24,41,9.5],'5':[24,21.5,25,44,10],'6':[25,22,26,47,10.5],'7':[26,23,27,50,11.5],'8':[27,23.5,28,52,12],'10':[28.5,24.5,30,56,12.75],'12':[30,25.5,32,58.5,13.5],'14':[32,26.5,34,61,14.25],'16':[34,27.5,36,63.5,15]},
 kidsplus:{'8½':[30,28,33,52,12.5],'10½':[31,29,34,56,13.25],'12½':[32.5,30,35.5,58.5,14],'14½':[34,31,37,61,14.75],'16½':[35.5,32,38.5,63.5,15.25],'18½':[37,33.5,40,64,15.5],'2X (20½)':[39,35.5,42,64.5,15.75]},
 misses:{'6':[30.5,23,32.5,65,15.5],'8':[31.5,24,33.5,65,15.75],'10':[32.5,25,34.5,65,16],'12':[34,26.5,36,65,16.25],'14':[36,28,38,65,16.5],'16':[38,30,40,65,16.75],'18':[40,32,42,65,17],'20':[42,34,44,65,17.25]},
 plus:{'18W':[40,33,42,65,17.25],'20W':[42,35,44,65,17.38],'22W':[44,37,46,65,17.5],'24W':[46,39,48,65,17.63],'26W':[48,41.5,50,65,17.75]},
 men:{}};
for(let c=34;c<=48;c+=2)CHART.men['Chest '+c]=[c,c-6,c+1,70,18];
const MF=[['chest','Chest / bust'],['waist','Waist'],['hip','Hip'],['head','Head'],['neck','Neck'],['upperArm','Upper arm'],['thigh','Thigh'],['shoulder','Shoulder width'],['arm','Arm length'],['bodyLen','Shirt length'],['dressLen','Dress length'],['skirtLen','Skirt length'],['rise','Crotch depth'],['outseam','Waist to ankle'],['height','Height']];
const NEED={tee:['chest','shoulder','arm','bodyLen'],longtee:['chest','shoulder','arm','bodyLen'],tunic:['chest','shoulder','arm','bodyLen'],dress:['chest','shoulder','arm','dressLen'],skirt:['waist','hip','skirtLen'],gathered:['waist','hip','skirtLen'],pants:['waist','hip','rise','outseam'],shorts:['waist','hip','rise','outseam'],hat:['head'],tote:[]};
let meas={};const U=()=>$('#pUnit').value==='cm'?2.54:1;
function fillSizes(){const g=$('#pGroup').value;$('#pSize').innerHTML=Object.keys(CHART[g]).map(k=>`<option>${k}</option>`).join('');$('#pSize').selectedIndex=Math.min(3,$('#pSize').options.length-1);fromChart()}
function chartMeas(g,size){const[c,w,h,ht,bw]=CHART[g][size],head=g.startsWith('kids')?19+(ht-35)*.08:g==='men'?22.75:g==='plus'?22.25:22,r=v=>+v.toFixed(1);
 return{chest:c,waist:w,hip:h,head:r(head),neck:r(c*.4),upperArm:r(c*.3),thigh:r(h*.58),shoulder:r(c*.42),arm:r(ht*.335),bodyLen:r(bw*1.55),dressLen:r(ht*.54),skirtLen:r(ht*.25),rise:r(h*.29),outseam:r(ht*.6),height:ht}}
function fromChart(){meas=chartMeas($('#pGroup').value,$('#pSize').value);drawMeas();drawPattern();measure3D()}
function drawMeas(){const u=U(),need=NEED[$('#pType').value]||[],order=[...MF.filter(m=>need.includes(m[0])),...MF.filter(m=>!need.includes(m[0]))];
 $('#meas').innerHTML=order.map(([k,l])=>`<div class="${need.includes(k)?'used':''}"><label for="m-${k}">${l} (${u===1?'in':'cm'})</label><input type="number" step="0.25" min="1" id="m-${k}" data-k="${k}" value="${+((meas[k]||0)*u).toFixed(1)}"></div>`).join('')+($('#pType').value==='tote'?'<p class="hint" style="grid-column:1/-1">The tote is one size: about 13 × 15 in (33 × 38 cm), with two straps.</p>':'')}
$('#meas').addEventListener('input',e=>{const k=e.target.dataset.k,v=parseFloat(e.target.value);if(k&&v>0){meas[k]=v/U();drawPattern();measure3D()}});
$('#pGroup').addEventListener('change',fillSizes);$('#pSize').addEventListener('change',fromChart);
$('#pType').addEventListener('change',()=>{drawMeas();drawPattern()});$('#pUnit').addEventListener('change',()=>{drawMeas();drawPattern();measure3D()});
const HOWM=[['head','Head','Around the head, just above the eyebrows and ears. This is your hat size.'],['neck','Neck','Around the bottom of the neck, where a collar sits.'],['chest','Chest / bust','Around the fullest part of the chest, under the arms. Keep the tape level across the back.'],['waist','Waist','Around the natural waist, the narrowest part. Bend sideways: the crease is your waist. For little kids, measure where pants sit.'],['hip','Hip','Around the fullest part of the hips and bottom, feet together.'],['thigh','Thigh','Around the fullest part of one thigh, near the top.'],['upperArm','Upper arm','Around the fullest part of the upper arm, with the arm relaxed.']];
$('#howMeasure').innerHTML=HOWM.map(([k,l,t])=>`<li><span style="display:inline-block;width:12px;height:12px;border-radius:50%;background:${MCOL[k]};margin-right:6px;vertical-align:middle"></span><b>${l}:</b> ${t}</li>`).join('')+'<li><b>Tips:</b> Stand tall and breathe normally. Keep the tape snug but not tight: one finger should slide under it. Ask someone to help you read it.</li>';

// geometry helpers (inches)
const cub=(a,b,c,d,n=18)=>{const o=[];for(let i=0;i<=n;i++){const t=i/n,u=1-t;o.push([u*u*u*a[0]+3*u*u*t*b[0]+3*u*t*t*c[0]+t*t*t*d[0],u*u*u*a[1]+3*u*u*t*b[1]+3*u*t*t*c[1]+t*t*t*d[1]])}return o};
const len=p=>p.reduce((s,q,i)=>i?s+Math.hypot(q[0]-p[i-1][0],q[1]-p[i-1][1]):0,0);
const arc=(r,a0,a1,n=36)=>Array.from({length:n+1},(_,i)=>{const a=a0+(a1-a0)*i/n;return[r*Math.cos(a),r*Math.sin(a)]});
function offsetPiece(segs){const outs=segs.map(s=>{const p=s.pts,o=[];for(let i=0;i<p.length;i++){const a=p[Math.max(0,i-1)],b=p[Math.min(p.length-1,i+1)],dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy)||1;o.push([p[i][0]+dy/L*s.sa,p[i][1]-dx/L*s.sa])}return o});
 const res=[];for(let i=0;i<outs.length;i++){const A=outs[i],B=outs[(i+1)%outs.length];res.push(...A.slice(0,-1));
  const p1=A[A.length-2],p2=A[A.length-1],p3=B[0],p4=B[1],d=(p1[0]-p2[0])*(p3[1]-p4[1])-(p1[1]-p2[1])*(p3[0]-p4[0]);
  if(Math.abs(d)>1e-6){const t=((p1[0]-p3[0])*(p3[1]-p4[1])-(p1[1]-p3[1])*(p3[0]-p4[0]))/d,X=[p1[0]+t*(p2[0]-p1[0]),p1[1]+t*(p2[1]-p1[1])];
   if(Math.hypot(X[0]-p2[0],X[1]-p2[1])<3)res.push(X);else res.push(p2,p3)}else res.push(p2)}
 return res}
// winding: pieces are defined clockwise in screen coords (y down) so normal (dy,-dx) points outward
const SA=.375,HEM=1;
function teePieces(m,kind){const c=m.chest,N=c*.065+.4,SH=Math.max(m.shoulder/2,N+1.5),drop=.55+c*.015,AH=c/8+2.25,W=Math.max(c*1.12/4,SH+1),L=kind==='dress'?m.dressLen:m.bodyLen*(kind==='tunic'?1.3:1),
 flare=kind==='dress'?(L-AH)*.18:kind==='tunic'?1:.25,hh=W+flare;
 const body=(nd,name)=>{const neck=cub([0,nd],[N*.55,nd],[N,nd*.45],[N,0]),arm=cub([SH,drop],[SH-.35,drop+(AH-drop)*.55],[SH+(W-SH)*.15,AH-.05],[W,AH]);
  return{name,cut:'Cut 1 on fold',fold:true,segs:[{pts:neck,sa:SA},{pts:[[N,0],[SH,drop]],sa:SA},{pts:arm,sa:SA},{pts:[[W,AH],[hh,L]],sa:SA},{pts:[[hh,L],[0,L]],sa:HEM},{pts:[[0,L],[0,nd]],sa:0,fold:1}],grain:[[1.2,AH],[1.2,L-2]],label:[W*.35,AH+2.2],armLen:len(arm)}};
 const F=body(N+.6,'Front'),B=body(.75,'Back');
 const CH=AH*.45,target=(F.armLen+B.armLen)/2+.2;let lo=1,hi=20,w=5,cap;for(let i=0;i<40;i++){w=(lo+hi)/2;cap=cub([0,0],[w*.35,0],[w*.6,CH*.85],[w,CH]);if(len(cap)>target)hi=w;else lo=w}
 const long=kind==='longtee',SL=long?m.arm+.5:Math.max(3,m.arm*.22),ww=long?Math.max(w*.55,3):w*.9,capR=cub([0,0],[w*.35,0],[w*.6,CH*.85],[w,CH]),capL=capR.map(p=>[-p[0],p[1]]).reverse();
 const sl={name:'Sleeve',cut:'Cut 2',segs:[{pts:capL,sa:SA},{pts:capR,sa:SA},{pts:[[w,CH],[ww,SL]],sa:SA},{pts:[[ww,SL],[-ww,SL]],sa:HEM},{pts:[[-ww,SL],[-w,CH]],sa:SA}],grain:[[0,CH+1],[0,SL-1.5]],label:[-w*.45,CH+1.8]};
 return[F,B,sl]}
function skirtPieces(m,kind){const L=m.skirtLen,C=1.25;
 if(kind==='gathered'){const hw=Math.max(m.hip*1.6,m.waist*1.8)/4;return[{name:'Skirt panel',cut:'Cut 2 on fold',fold:true,segs:[{pts:[[0,-C],[hw,-C]],sa:SA},{pts:[[hw,-C],[hw,L]],sa:SA},{pts:[[hw,L],[0,L]],sa:HEM},{pts:[[0,L],[0,-C]],sa:0,fold:1}],grain:[[1.2,1],[1.2,L-2]],label:[hw*.3,2]}]}
 const T=(m.hip*1.06+1)/4,Hh=T+L*.3;return[{name:'Skirt panel',cut:'Cut 2 on fold',fold:true,segs:[{pts:[[0,-C],[T,-C]],sa:SA},{pts:[[T,-C],[Hh,L]],sa:SA},{pts:[[Hh,L],[0,L]],sa:HEM},{pts:[[0,L],[0,-C]],sa:0,fold:1}],grain:[[1.2,1],[1.2,L-2]],label:[T*.3,2]}]}
function pantsPieces(m,kind){const H=m.hip*1.1,R=m.rise,C=1.25,L=kind==='shorts'?R+(m.outseam-R)*.3:m.outseam,k=kind==='shorts'?1:.78;
 const mk=(name,FW,ext,cb)=>{const c=(FW-ext)/2,hw=(FW+ext)/2*k,crotch=cub([-ext,R],[-ext*.35,R],[0,R-ext*.6],[0,R*.62]);
  return{name,cut:'Cut 2',segs:[{pts:[[0,-C-cb],[FW,-C]],sa:SA},{pts:[[FW,-C],[FW,R*.5],[c+hw,L]],sa:SA},{pts:[[c+hw,L],[c-hw,L]],sa:HEM},{pts:[[c-hw,L],[-ext,R]],sa:SA},{pts:crotch,sa:SA},{pts:[[0,R*.62],[0,-C-cb]],sa:SA}],grain:[[c,R+1],[c,L-2]],label:[FW*.15,1.2]}};
 return[mk('Front',H/4-.25,m.hip*.065,0),mk('Back',H/4+.25,m.hip*.11,.75)]}
function hatPieces(m){const kid=$('#pGroup').value.startsWith('kids'),C=m.head+.5,r=C/(2*Math.PI),bh=kid?2.5:3,bw=kid?2:2.5,ro=r+bw,Lh=C/2;
 const lx=-r*.45,ly=Math.sqrt(r*r-lx*lx)+.55;
 return[{name:'Crown',cut:'Cut 2 (outside + lining)',segs:[{pts:arc(r,0,Math.PI),sa:SA},{pts:arc(r,Math.PI,2*Math.PI),sa:SA}],grain:[[0,-r+.5],[0,r-.5]],label:[-r*.62,-r*.25]},
  {name:'Side band',cut:'Cut 2 on fold',fold:true,segs:[{pts:[[0,0],[Lh,0]],sa:SA},{pts:[[Lh,0],[Lh,bh]],sa:SA},{pts:[[Lh,bh],[0,bh]],sa:SA},{pts:[[0,bh],[0,0]],sa:0,fold:1}],grain:[[Lh-1.2,.4],[Lh-1.2,bh-.4]],label:[.5,.75]},
  {name:'Brim',cut:'Cut 4 (2 outside, 2 lining)',segs:[{pts:arc(ro,0,Math.PI,40),sa:SA},{pts:[[-ro,0],[-r,0]],sa:SA},{pts:arc(r,Math.PI,0,40),sa:SA},{pts:[[r,0],[ro,0]],sa:SA}],grain:[[r*.15,r+.3],[r*.15,ro-.3]],label:[lx-.2,ly]}]}
function totePieces(){return[{name:'Bag',cut:'Cut 2',segs:[{pts:[[0,0],[13,0]],sa:HEM},{pts:[[13,0],[13,15]],sa:SA},{pts:[[13,15],[0,15]],sa:SA},{pts:[[0,15],[0,0]],sa:SA}],grain:[[6.5,3],[6.5,12]],label:[2,5]},{name:'Strap',cut:'Cut 2',segs:[{pts:[[0,0],[3,0]],sa:SA},{pts:[[3,0],[3,22]],sa:SA},{pts:[[3,22],[0,22]],sa:SA},{pts:[[0,22],[0,0]],sa:SA}],grain:[[1.5,3],[1.5,19]],label:[.2,1.5]}]}
function pieces(){const t=$('#pType').value,m=meas;
 const P=t==='tee'||t==='longtee'||t==='tunic'||t==='dress'?teePieces(m,t):t==='skirt'||t==='gathered'?skirtPieces(m,t):t==='tote'?totePieces():t==='hat'?hatPieces(m):pantsPieces(m,t);
 let x=0,y=0,rowH=0;const maxW=Math.max(29,...P.map(p=>bb(p).w));
 for(const p of P){p.cut_=offsetPiece(p.segs);p.stitch=p.segs.flatMap((s,i)=>i?s.pts.slice(1):s.pts);const b=bb(p);if(x&&x+b.w>maxW){x=0;y+=rowH+.6;rowH=0}p.ox=x-b.x;p.oy=y-b.y;x+=b.w+.6;rowH=Math.max(rowH,b.h)}
 const W=Math.max(...P.map(p=>p.ox+bb(p).x+bb(p).w)),Ht=Math.max(...P.map(p=>p.oy+bb(p).y+bb(p).h));return{P,W,H:Ht,t}}
function bb(p){const pts=p.cut_||offsetPiece(p.segs);const xs=pts.map(q=>q[0]),ys=pts.map(q=>q[1]),x=Math.min(...xs),y=Math.min(...ys);return{x,y,w:Math.max(...xs)-x,h:Math.max(...ys)-y}}
const HOW={tee:['Use stretchy knit fabric (like an old T-shirt) so it pulls over the head.','Sew front to back at the shoulders.','Pin each sleeve into the armhole, matching the middle of the sleeve top to the shoulder seam, and sew.','Sew each side from sleeve end to hem in one line.','Fold the neck edge in 3/8 in and stitch, or add a strip of ribbing. Hem sleeves and bottom.'],
 skirt:['Sew the two panels together at the sides.','Fold the top down 1/4 in, then 1 in, and stitch close to the edge, leaving a 2 in gap.','Thread elastic (your waist minus 2 in) through with a safety pin. Overlap the ends and stitch.','Sew the gap closed, then fold and stitch the hem.'],
 pants:['Sew each front to a back at the inner leg (inseam).','Turn one leg right side out and slide it inside the other. Sew the crotch curve in one long seam.','Sew the side seams.','Fold the top down 1/4 in, then 1 in, and stitch, leaving a gap. Thread elastic, stitch ends, close the gap.','Hem the legs.'],
 hat:['Use woven cotton, denim or canvas. You make two hats, an outside and a lining, then join them.','Sew the short ends of a side band together to make a loop. Sew two brim halves together at their short ends to make a ring.','Pin the crown circle to the top edge of the band, matching quarter points. Clip into the seam allowance so the curve lies flat, then sew.','Sew the inner edge of the brim to the bottom of the band.','Make the lining the same way. Put one hat inside the other, right sides together, and sew around the outer brim edge, leaving a 3 in gap.','Turn it right side out through the gap. Press, then sew rings around the brim 1/2 in apart. That closes the gap and stiffens the brim.'],
 tote:['Sew the two bag pieces together on the sides and bottom.','Fold each strap in half the long way, right sides together, sew, and turn right side out.','Fold the top edge down 1 in and stitch.','Sew the strap ends inside the top, 3 in from each side seam. Sew a box for strength.']};
function howFor(t){return HOW[t==='longtee'||t==='tunic'||t==='dress'?'tee':t==='gathered'?'skirt':t==='shorts'?'pants':t]||HOW.tee}
function fmt(n){const u=U();return u===1?n.toFixed(1)+' in':(n*2.54).toFixed(0)+' cm'}
function drawPattern(){if(!$('#v-patterns').classList.contains('show'))return;const{P,W,H,t}=pieces(),pad=.6,S=40;
 const pl=a=>a.map(q=>f1(q[0]*S)+','+f1(q[1]*S)).join(' ');
 let o=`<svg viewBox="${-pad*S} ${-pad*S} ${(W+2*pad)*S} ${(H+2*pad)*S}" style="max-height:70vh" role="img" aria-label="Pattern pieces preview">`;
 for(const p of P){o+=`<g transform="translate(${p.ox*S},${p.oy*S})"><polygon points="${pl(p.cut_)}" fill="#FFF8EC" stroke="#1E1B2E" stroke-width="3"/><polyline points="${pl(p.stitch)}" fill="none" stroke="#E8731C" stroke-width="2" stroke-dasharray="10 7"/>`;
  if(p.fold)o+=`<line x1="${-4}" y1="${p.segs[p.segs.length-1].pts[0][1]*S}" x2="-4" y2="${p.segs[p.segs.length-1].pts[1][1]*S}" stroke="#2A9259" stroke-width="6"/>`;
  const[g1,g2]=p.grain;o+=`<line x1="${g1[0]*S}" y1="${g1[1]*S}" x2="${g2[0]*S}" y2="${g2[1]*S}" stroke="#1E1B2E" stroke-width="2.5" marker-start="url(#ar)" marker-end="url(#ar)"/>`;
  o+=`<text x="${p.label[0]*S}" y="${p.label[1]*S}" font-family="Space Grotesk,sans-serif" font-weight="700" font-size="${Math.min(30,S*.75)}" fill="#1E1B2E">${p.name}</text><text x="${p.label[0]*S}" y="${p.label[1]*S+28}" font-family="Inter,sans-serif" font-size="20" fill="#1E1B2E">${p.cut}</text>${p.fold?(()=>{const f=p.segs[p.segs.length-1].pts,my=(f[0][1]+f[1][1])/2*S;return `<text x="${16}" y="${my}" transform="rotate(-90 16 ${my})" text-anchor="middle" font-family="Inter,sans-serif" font-size="14" font-weight="600" fill="#2A9259">place on fold</text>`})():''}</g>`}
 o+=`<defs><marker id="ar" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10Z" fill="#1E1B2E"/></marker></defs></svg>`;
 const a4=$('#pPaper').value==='a4',pw=(a4?8.27:8.5)-.7,ph=(a4?11.69:11)-.7,cols=Math.ceil((W+1)/pw),rows=Math.ceil((H+1)/ph);
 const big=$('#pPaper').value==='big';$('#pview').innerHTML=o+`<p class="hint" style="color:#5E5970;margin:6px 4px 0">Full size: ${fmt(W)} × ${fmt(H)}. ${big?'Copy-shop PDF: one big sheet about '+fmt(W+1)+' × '+fmt(H+3)+', with the test square on it.':'Prints on '+(cols*rows)+' pages plus a cover page with the test square.'}</p>`;
 $('#howto').innerHTML=howFor(t).map(s=>`<li>${esc(s)}</li>`).join('')}
$('#pPaper').addEventListener('change',drawPattern);
$('#bPat').addEventListener('click',async()=>{const jsPDF=window.jspdf?.jsPDF;if(!jsPDF){say('One moment','The PDF maker is still loading. Try again in a few seconds.');return}
 if($('#pPaper').value==='big')return bigPDF(jsPDF);
 const{P,W,H,t}=pieces(),a4=$('#pPaper').value==='a4',PW=a4?8.27:8.5,PH=a4?11.69:11,m=.35,tw=PW-2*m,th=PH-2*m,off=.5,cols=Math.ceil((W+2*off)/tw),rows=Math.ceil((H+2*off)/th);
 const pdf=new jsPDF({unit:'in',format:a4?'a4':'letter'}),title=$('#pType').selectedOptions[0].text,size=$('#pGroup').selectedOptions[0].text.split(' (')[0]+' · size '+$('#pSize').value;
 const sq=(x,y)=>{pdf.setLineWidth(.02);pdf.setLineDashPattern([],0);pdf.rect(x,y,1,1);pdf.rect(x+1.3,y,5/2.54,5/2.54);pdf.setFontSize(9);pdf.text('1 inch',x,y+1.2);pdf.text('5 cm',x+1.3,y+5/2.54+.2)};
 pdf.setFontSize(22);pdf.text('BricoLore pattern',m+.2,m+.6);pdf.setFontSize(14);pdf.text(title+'  ·  '+size,m+.2,m+1);
 pdf.setFontSize(11);const lines=['1. Print at 100% / "Actual size". Turn OFF "Fit to page".','2. Measure the test squares below. The square must be exactly 1 inch (and 5 cm).','   If not, check the print setting and print again before you cut anything.',`3. Trim and tape the ${cols*rows} pages in a grid: ${rows} row(s) × ${cols} column(s).`,'   Each page is labeled with its row and column. Match the little crosses.','4. Solid line = cut. Dashed line = sew (3/8 in / 1 cm in from the edge).','5. Line the grain arrow up with the long straight edge (selvage) of the fabric.','   A thick edge marked FOLD goes on the fabric fold. Do not cut it.','',...howFor(t).map((s,i)=>'Sew '+(i+1)+'. '+s)];
 let yy=m+1.5;for(const l of lines){const w=pdf.splitTextToSize(l,tw-.4);pdf.text(w,m+.2,yy);yy+=.22*w.length}
 sq(m+.2,yy+.3);pdf.setFontSize(9);const used=NEED[t]||[];pdf.text(used.length?'Measurements used (inches): '+used.map(k=>MF.find(x=>x[0]===k)[1]+' '+meas[k].toFixed(1)).join(', '):'One size.',m+.2,PH-m-.2);
 const mx=m+3.6,my=yy+.3,cs=Math.min(.6,(PW-mx-m)/cols,3/rows);pdf.setFontSize(Math.max(6,Math.min(9,cs*16)));pdf.text('How the pages fit (row-column):',mx,my-.08);for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){pdf.rect(mx+c*cs,my+r*cs,cs,cs);pdf.text(`${r+1}-${c+1}`,mx+c*cs+.04,my+r*cs+cs*.55)}
 const draw=patDraw(pdf,P,title,size);
 for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){pdf.addPage();pdf.saveGraphicsState();pdf.rect(m,m,tw,th,null);pdf.clip();pdf.discardPath();
  draw(m+off-c*tw,m+off-r*th);pdf.restoreGraphicsState();
  pdf.setLineDashPattern([],0);pdf.setLineWidth(.01);pdf.setDrawColor(150);pdf.rect(m,m,tw,th);pdf.setDrawColor(0);
  for(const[x,y]of[[m,m],[m+tw,m],[m,m+th],[m+tw,m+th]]){pdf.setLineWidth(.015);pdf.line(x-.2,y,x+.2,y);pdf.line(x,y-.2,x,y+.2)}
  pdf.setFontSize(10);pdf.text(`Row ${r+1}  Column ${c+1}   (${title}, ${size})`,m,PH-m+.22)}
 $('#patMsg').textContent='Making the PDF…';await saveFile((title+' '+$('#pSize').value).replace(/[^\w -]+/g,'').trim().replace(/\s+/g,'-')+'.pdf',pdf.output('blob'));$('#patMsg').textContent=''});

function patDraw(pdf,P,title,size){return(dx,dy)=>{for(const p of P){const X=q=>q[0]+p.ox+dx,Y=q=>q[1]+p.oy+dy;
  pdf.setLineDashPattern([],0);pdf.setLineWidth(.025);const c=p.cut_;for(let i=0;i<c.length;i++){const a=c[i],b=c[(i+1)%c.length];pdf.line(X(a),Y(a),X(b),Y(b))}
  pdf.setLineWidth(.012);pdf.setLineDashPattern([.1,.07],0);const s=p.stitch;for(let i=0;i<s.length;i++){const a=s[i],b=s[(i+1)%s.length];pdf.line(X(a),Y(a),X(b),Y(b))}
  pdf.setLineDashPattern([],0);if(p.fold){const f=p.segs[p.segs.length-1].pts;pdf.setLineWidth(.06);pdf.line(X(f[0])-.06,Y(f[0]),X(f[1])-.06,Y(f[1]));pdf.setFontSize(12);pdf.text('PLACE ON FOLD',X(f[0])+.15,(Y(f[0])+Y(f[1]))/2+(Math.abs(Y(f[0])-Y(f[1]))<3?.8:0),{angle:90})}
  const[g1,g2]=p.grain;pdf.setLineWidth(.02);pdf.line(X(g1),Y(g1),X(g2),Y(g2));for(const[g,sgn]of[[g1,1],[g2,-1]]){pdf.line(X(g),Y(g),X(g)-.12,Y(g)+.2*sgn);pdf.line(X(g),Y(g),X(g)+.12,Y(g)+.2*sgn)}
  pdf.setFontSize(16);pdf.text(p.name,X(p.label),Y(p.label));pdf.setFontSize(11);pdf.text([p.cut,title,size],X(p.label),Y(p.label)+.25)}}}
/* Copy-shop PDF: the whole pattern on one big sheet for a wide-format (plotter) printer */
async function bigPDF(jsPDF){const{P,W,H,t}=pieces(),off=.5,head=2.6,PW=Math.max(11,W+2*off),PH=H+2*off+head;
 const pdf=new jsPDF({unit:'in',format:[PW,PH],orientation:PW>PH?'landscape':'portrait'}),title=$('#pType').selectedOptions[0].text,size=$('#pGroup').selectedOptions[0].text.split(' (')[0]+' · size '+$('#pSize').value;
 pdf.setFontSize(20);pdf.text('BricoLore pattern: '+title+'  ·  '+size,off,off+.3);pdf.setFontSize(11);
 pdf.text(['For a copy shop or print shop: print this one big sheet at 100% ("actual size") on a wide-format printer.',`Sheet size: ${(PW).toFixed(1)} × ${(PH).toFixed(1)} in (${(PW*2.54).toFixed(0)} × ${(PH*2.54).toFixed(0)} cm). It fits a ${Math.min(PW,PH)<=23?24:Math.min(PW,PH)<=35?36:42} in (${Math.min(PW,PH)<=23?61:Math.min(PW,PH)<=35?91:107} cm) roll. Black and white is fine.`,'Measure the test squares before cutting: exactly 1 inch and 5 cm. Solid line = cut. Dashed line = sew (3/8 in / 1 cm).'],off,off+.7);
 pdf.setLineWidth(.02);pdf.rect(PW-off-3.2,off+.6,1,1);pdf.rect(PW-off-1.9,off+.6,5/2.54,5/2.54);pdf.setFontSize(9);pdf.text('1 inch',PW-off-3.2,off+1.8);pdf.text('5 cm',PW-off-1.9,off+.6+5/2.54+.2);
 const used=NEED[t]||[];pdf.text(used.length?'Measurements used (inches): '+used.map(k=>MF.find(x=>x[0]===k)[1]+' '+meas[k].toFixed(1)).join(', '):'One size.',off,off+1.75);
 patDraw(pdf,P,title,size)(off,off+head);
 $('#patMsg').textContent='Making the PDF…';await saveFile((title+' '+$('#pSize').value+' copy-shop').replace(/[^\w -]+/g,'').trim().replace(/\s+/g,'-')+'.pdf',pdf.output('blob'));$('#patMsg').textContent=''}

/* ================= REMAKE ================= */
let photos=[];
$('#rPhoto').addEventListener('change',async e=>{photos=[];$('#rThumbs').innerHTML='';for(const f of[...e.target.files].slice(0,3)){try{const u=await shrink(f,1024,.85);photos.push(u);const im=new Image();im.src=u;im.alt='Your clothes photo';$('#rThumbs').appendChild(im)}catch(x){}}});
const PATNAMES={tee:'T-shirt',longtee:'Long-sleeve top',tunic:'Tunic',dress:'T-shirt dress',skirt:'A-line skirt',gathered:'Gathered skirt',pants:'Pull-on pants',shorts:'Pull-on shorts',hat:'Bucket hat',tote:'Tote bag'};
const dataBlob=u=>{const[h,b]=u.split(','),bin=atob(b),a=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)a[i]=bin.charCodeAt(i);return new Blob([a],{type:h.slice(5,h.indexOf(';'))})};
function el(tag,txt,cls){const e=document.createElement(tag);if(txt!=null)e.textContent=txt;if(cls)e.className=cls;return e}
/* A picture's credit. `link` is the picture's own page, and its name (the words before the first comma or period) carries the link. */
function imgCredit(box,img){const c=String(img.credit||''),n=c.split(/[,.]/)[0];if(!/^https:\/\//.test(img.link||'')){box.textContent=c;return box}
 const a=el('a',n);a.href=img.link;a.target='_blank';a.rel='noopener noreferrer';box.append(a,c.slice(n.length));return box}
function list(items,ordered){const l=el(ordered?'ol':'ul');(Array.isArray(items)?items:[]).filter(Boolean).forEach(s=>l.appendChild(el('li',String(s))));return l}
function card(title,color,open=true){const d=el('details',null,'card c-'+color);d.open=open;d.appendChild(el('summary',title));const b=el('div',null,'body');d.appendChild(b);return[d,b]}
function openPattern(p){$('#pType').value=p;drawMeas();location.hash='patterns'}
$('#bRemake').addEventListener('click',async()=>{const out=$('#rOut');
 if(!photos.length&&!$('#rWhat').value.trim()){say('Add a photo','Take a picture of the clothes laid flat, or type what they are.');return}
 if(!sample){say('Not available here','The remake helper needs Claude. Open this page on claude.ai while signed in. Meanwhile, try the classic remakes below.');return}
 const btn=$('#bRemake');btn.disabled=true;$('#rMsg').textContent='Looking at your clothes…';out.innerHTML='';const[w,wb]=card('Thinking of ideas…','blue');wb.innerHTML='<div class="prog"><i></i></div>';out.appendChild(w);
 let web=$('#rLinks').checked;try{const lim=await sample.limits?.();if(web&&!lim?.webSearch)web=false;if(photos.length&&lim&&!lim.images){say('Photos not available','This view can\'t send pictures. Type what the clothes are instead.');btn.disabled=false;out.innerHTML='';return}}catch(x){}
 const prompt=`You help a child (about 7 to 13) remake old clothes into new things, kindly and safely. The photos show clothes laid flat.
Clothing: ${$('#rWhat').value.trim()||'(see photo)'}
Make it into something for: ${$('#rFor').value}
Ideas the kid likes: ${$('#rWant').value.trim()||'(none given)'}
Give 3 remake ideas suited to this garment's size, fabric and condition. If it looks stained or dingy, include a short cleaning or whitening tip first; anything with bleach, borax, hot water or dye must say "with a grown-up". Mark any cutting with big scissors, ironing or rotary cutters as grown-up help. Steps: short, simple words, max 6 each.
For each idea give three versions: noSew (fabric glue, knots, iron-on hem tape), handSew (needle and thread), machine (sewing machine).
If a basic pattern helps, set pattern to one of: tee, longtee, tunic, dress, skirt, gathered, pants, shorts, hat, tote, or "none".
${web?'Search for 1 to 3 real beginner tutorials from reputable sites (extension services, 4-H, museums, well-known sewing brands or makers) and include them in links with exact https URLs.':'Leave links empty.'}
Reply ONLY with JSON: {"item":"what it is","fabric":"best guess","condition":"short note","cleanFirst":["tip"],"ideas":[{"title":"","why":"","difficulty":"easy|medium|tricky","time":"","pattern":"","supplies":[""],"noSew":[""],"handSew":[""],"machine":[""]}],"links":[{"title":"","url":"https://..."}]}`;
 try{const opts={modelTier:'default',images:photos.map(dataBlob)};if(web)opts.webSearch=true;if(!photos.length)delete opts.images;
  const r=await sample.json(prompt,opts);showRemake(r)}
 catch(e){out.innerHTML='';say('Could not get ideas',e?.code==='rate_limited'?'Too many asks right now. Wait a minute and try again.':e?.code==='not_granted'?'Claude was not allowed for this page.':'Something went wrong. Try again, or use the classic remakes below.')}
 btn.disabled=false;$('#rMsg').textContent='Ask a grown-up before cutting up clothes.'});
function versions(id){const v=el('div',null,'vers');for(const[k,l]of[['noSew','No-sew'],['handSew','Hand-sew'],['machine','Sewing machine']]){if(!Array.isArray(id[k])||!id[k].length)continue;const d=el('div');d.appendChild(el('b',l));d.appendChild(list(id[k],true));v.appendChild(d)}return v}
function remakeIntro(){const out=$('#rOut');out.innerHTML='';const[c,b]=card('Your remake ideas show up here','blue');b.appendChild(list(['Add up to 3 photos of the clothes laid flat, or just type what they are.','Pick who the new thing is for and any ideas you like.','Press Show me how. You get 3 ideas, each with a no-sew, a hand-sew and a sewing-machine way.','If an idea needs a pattern, you can open it in life-size Patterns.'],true));b.firstChild.className='steps';const p=el('p','Cutting, ironing, bleach and dye steps are always marked for a grown-up.','small');b.appendChild(p);out.appendChild(c)}
remakeIntro();
function showRemake(r){const out=$('#rOut');out.innerHTML='';if(!r||typeof r!=='object'){out.appendChild(el('p','No ideas came back. Try again.','hint'));return}
 const[h,hb]=card(String(r.item||'Your clothes'),'blue');hb.appendChild(el('p',[r.fabric&&('Fabric: '+r.fabric),r.condition].filter(Boolean).join(' · ')));
 if(Array.isArray(r.cleanFirst)&&r.cleanFirst.length){hb.appendChild(el('b','Clean it first'));hb.appendChild(list(r.cleanFirst));const a=el('a','Fabric care tips');a.href='#care';hb.appendChild(a)}
 out.appendChild(h);
 (r.ideas||[]).slice(0,4).forEach((id,i)=>{const[c,cb]=card(String(id.title||'Idea'),['orange','violet','red','indigo'][i%4],i===0);
  const tags=el('p');[id.difficulty,id.time].filter(Boolean).forEach(t=>tags.appendChild(el('span',String(t),'tagp')));cb.appendChild(tags);if(id.why)cb.appendChild(el('p',String(id.why)));
  if(Array.isArray(id.supplies)&&id.supplies.length){cb.appendChild(el('b','You need'));cb.appendChild(list(id.supplies))}
  cb.appendChild(versions(id));
  if(PATNAMES[id.pattern]){const b=el('button','Open the '+PATNAMES[id.pattern]+' pattern','btn go');b.style.marginTop='10px';b.addEventListener('click',()=>openPattern(id.pattern));cb.appendChild(b)}
  out.appendChild(c)});
 const links=(r.links||[]).filter(l=>/^https:\/\//.test(l?.url||''));if(links.length){const[c,cb]=card('Tutorials from the web','yellow');const u=el('ul',null,'links');links.forEach(l=>{const li=el('li'),a=el('a',String(l.title||l.url));a.href=l.url;a.target='_blank';a.rel='noopener';li.appendChild(a);u.appendChild(li)});cb.appendChild(u);out.appendChild(c)}}
const CLASSICS=[
 {t:'T-shirt → tote bag',p:'tote',noSew:['Cut off the sleeves and widen the neck hole: those are the handles.','Turn it inside out. Cut 3 in fringe strips along the bottom.','Tie front and back fringe strips together in knots.','Turn right side out. Done!'],handSew:['Cut off sleeves and neck as above.','Turn inside out and sew the bottom closed with a backstitch.'],machine:['Cut off sleeves and neck.','Sew the bottom closed twice for strength.']},
 {t:'Jeans → shorts or a skirt',p:'gathered',noSew:['Try them on and chalk the length (add 1 in).','A grown-up cuts straight across.','Wash and dry for a frayed edge, or glue the hem with fabric glue.'],handSew:['Cut as above.','Fold the edge up twice and hem with small stitches.'],machine:['For a skirt: unpick the inner leg seams, lay the crotch flat and stitch it down.','Fill the triangle gaps with leftover denim.']},
 {t:'Big button shirt → dress or apron',p:'dress',noSew:['Button it up and put it on backwards as a smock.','Tie the sleeves around the waist as a belt.'],handSew:['Use the T-shirt dress pattern, lining the button band up with the center.','Sew sides and hem by hand.'],machine:['Cut the T-shirt dress pattern with the front on the button band.','Reuse the shirt\'s hem as your hem.']},
 {t:'Old jeans or a shirt → bucket hat',p:'hat',noSew:['Cut a big circle from a T-shirt, gather it with a ribbon tie: a slouchy cap.'],handSew:['Print the bucket hat pattern in your head size.','Cut it from the legs of old jeans and sew with backstitch.'],machine:['Cut the bucket hat pattern from jeans (outside) and a shirt (lining).','Sew rows around the brim to make it stiff.']},
 {t:'Sweater → hat, mittens or pillow',p:'none',noSew:['A grown-up felts wool sweaters in a hot wash so they don\'t fray.','Cut the sleeve cuff off and tie the top closed with yarn: instant hat.'],handSew:['Trace your hand like a mitten, add 1/2 in, cut two, and blanket-stitch around.'],machine:['Cut two squares, sew three sides, stuff, sew closed: pillow!']},
 {t:'Scraps → scrunchies and doll clothes',p:'none',noSew:['Tie scrap strips around a hair tie for a rag scrunchie.','Glue scraps onto your printed paper doll clothes!'],handSew:['Sew a 4 × 20 in tube, thread elastic through, stitch closed.'],machine:['Same tube, sewn on the machine in a minute.']}];
CLASSICS.forEach((c,i)=>{const[d,b]=card(c.t,['red','orange','green','blue','indigo','violet'][i%6],false);b.appendChild(versions(c));if(PATNAMES[c.p]){const x=el('button','Open the '+PATNAMES[c.p]+' pattern','btn ghost sm');x.style.marginTop='10px';x.addEventListener('click',()=>openPattern(c.p));b.appendChild(x)}$('#classics').appendChild(d)});

/* ================= CARE ================= */
const tub=(inner)=>`<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="3" aria-hidden="true"><path d="M8,20 L14,54 L50,54 L56,20"/><path d="M8,20 q6,-6 12,0 q6,6 12,0 q6,-6 12,0 q6,6 12,0"/>${inner||''}</svg>`;
const sq=(inner)=>`<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="3" aria-hidden="true"><rect x="8" y="8" width="48" height="48"/>${inner||''}</svg>`;
const dots=(n,y=40,c=32)=>Array.from({length:n},(_,i)=>`<circle cx="${c+(i-(n-1)/2)*9}" cy="${y}" r="3" fill="currentColor" stroke="none"/>`).join('');
const X='<path d="M8,8 L56,56 M56,8 L8,56" stroke-width="3"/>';
const tri=i=>`<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="3" aria-hidden="true"><path d="M32,8 L58,54 L6,54Z"/>${i||''}</svg>`,iron=i=>`<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="3" aria-hidden="true"><path d="M10,46 L54,46 L54,30 Q54,20 42,20 L22,20 Q14,30 10,46Z"/>${i}</svg>`;
const SYM=[['Machine wash cold',tub(dots(1))],['Wash warm',tub(dots(2))],['Wash hot',tub(dots(3))],['Hand wash',tub('<path d="M24,44 q4,-12 10,-8 l6,4" />')],['Do not wash',tub(X)],
 ['Any bleach OK',tri()],['Non-chlorine bleach only',tri('<path d="M26,50 L38,24 M34,50 L44,30"/>')],['Do not bleach',tri(X)],
 ['Tumble dry low',sq('<circle cx="32" cy="32" r="18"/>'+dots(1,32))],['Tumble dry medium',sq('<circle cx="32" cy="32" r="18"/>'+dots(2,32))],['Line dry',sq('<path d="M8,18 Q32,34 56,18"/>')],['Dry flat',sq('<path d="M16,32 L48,32"/>')],['Do not tumble dry',sq('<circle cx="32" cy="32" r="18"/>'+X)],
 ['Iron low',iron(dots(1,37))],['Iron hot',iron(dots(3,37))],['Dry clean',`<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="3" aria-hidden="true"><circle cx="32" cy="32" r="24"/></svg>`]];
$('#symbols').innerHTML=SYM.map(([l,s])=>`<div>${s}${l}</div>`).join('');
const FAB=[['Cotton & T-shirts','Warm or cold','Tumble low or hang','Shrinks in hot water and dryers. Wash new fabric before you sew it.'],['Denim','Cold, inside out','Hang or low','Wash with darks: new denim bleeds blue.'],['Polyester & fleece','Cold or warm','Low heat','Hot irons melt it. Fleece doesn\'t fray: great for no-sew projects.'],['Wool sweaters','Hand wash cold','Dry flat','Hot water and rubbing make wool shrink and felt. (Felting on purpose? Great for crafts!)'],['Silk & rayon','Hand wash cold, gentle soap','Hang or dry flat','Delicate when wet. No chlorine bleach.'],['Linen','Warm','Hang','Wrinkles easily. Iron while a little damp.']];
const FH=['Fabric','Wash','Dry','Good to know'];
$('#fabrics').innerHTML=FAB.map(r=>`<tr>${r.map((c,i)=>`<td data-l="${FH[i]}">${esc(c)}</td>`).join('')}</tr>`).join('');
const DYES=[['#f29bb4','Pink: red onion skins, strawberries'],['#c43d6b','Rose: beets'],['#7a4f9a','Purple: red cabbage, grapes'],['#5562a8','Blue-purple: blueberries'],['#f2c84b','Yellow: yellow onion skins, carrots, marigolds'],['#8a5a35','Brown: walnut hulls, acorns'],['#6f9a45','Green: spinach, collards']];
$('#dyes').innerHTML=DYES.map(([c,l])=>`<span><i style="background:${c}"></i>${l}</span>`).join('');

/* ================= LORE ENCYCLOPEDIA ================= */
const LORE=Array.isArray(window.LORE)?window.LORE:[];
const RCOL={Africa:'orange',Americas:'green',Asia:'red',Europe:'blue','Middle East':'yellow',Worldwide:'violet'};
const ERAS=[[-1e9,'Before writing'],[-3500,'The ancient world'],[500,'500 to 1499'],[1500,'1500s to 1700s'],[1800,'The 1800s'],[1900,'1900 to 1949'],[1950,'1950 to 1999'],[2000,'2000 to today']];
let loreRegion='All',loreOrder='time',loreTopic='All';
const TOPICS={All:'violet',History:'indigo',Styles:'red',Fabrics:'green','Makeup and perfume':'pink','Brands and ethics':'orange','Silk Road and textiles':'teal'};
$('#loreTopics').innerHTML=Object.keys(TOPICS).map(r=>`<button class="fchip" data-t="${esc(r)}" aria-pressed="${r==='All'}" style="--c:var(--${TOPICS[r]})">${esc(r==='All'?'All topics':r)}</button>`).join('');
$('#loreTopics').addEventListener('click',e=>{const b=e.target.closest('.fchip');if(!b)return;loreTopic=b.dataset.t;$$('#loreTopics .fchip').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));drawLore()});
$('#loreRegions').innerHTML=['All',...Object.keys(RCOL)].map(r=>`<button class="fchip" data-r="${esc(r)}" aria-pressed="${r==='All'}" style="--c:var(--${RCOL[r]||'indigo'})">${esc(r)}</button>`).join('');
$('#loreRegions').addEventListener('click',e=>{const b=e.target.closest('.fchip');if(!b)return;loreRegion=b.dataset.r;$$('#loreRegions .fchip').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));drawLore()});
$('#lTime').addEventListener('click',()=>{loreOrder='time';drawLore()});$('#lAZ').addEventListener('click',()=>{loreOrder='az';drawLore()});
$('#loreQ').addEventListener('input',()=>drawLore());
function loreCard(e){const c=RCOL[e.region]||'indigo',d=el('details',null,'card entry c-'+c);d.id='lore-'+e.id;const s=el('summary');s.appendChild(el('span',String(e.title)));s.appendChild(el('span',String(e.when||''),'when'));d.appendChild(s);
 const b=el('div',null,'body');const p=el('p');p.appendChild(el('span',String(e.kind||'Entry'),'kind'));p.appendChild(el('span',String(e.region||''),'small'));b.appendChild(p);
 if(e.img&&/^img\/lore\/[a-z0-9-]+\.jpg$/.test(e.img.src||'')){const fg=el('figure',null,'loreimg'),im=el('img');im.src=e.img.src;im.alt=String(e.img.alt||'');im.loading='lazy';fg.appendChild(im);fg.appendChild(imgCredit(el('figcaption','','small'),e.img));b.appendChild(fg)}
 (e.text||[]).forEach(t=>b.appendChild(el('p',String(t))));
 if(e.draw){const k=el('div',null,'know');k.style.borderColor='var(--red)';k.appendChild(el('b','How to draw it: '));k.appendChild(document.createTextNode(String(e.draw)));b.appendChild(k)}
 if(e.know){const k=el('div',null,'know');k.appendChild(el('b','Did you know? '));k.appendChild(document.createTextNode(String(e.know)));b.appendChild(k)}
 const src=(e.src||[]).filter(x=>/^https:\/\//.test(x?.[1]||''));if(src.length){const sp=el('p',null,'src');sp.style.marginTop='10px';sp.appendChild(el('b','Sources'));const u=el('ul',null,'links src');src.forEach(([t,url])=>{const li=el('li'),a=el('a',String(t));a.href=url;a.target='_blank';a.rel='noopener';li.appendChild(a);u.appendChild(li)});b.appendChild(sp);b.appendChild(u)}
 d.appendChild(b);return d}
const AZR=[['#','0123456789'],['A to C','ABC'],['D to H','DEFGH'],['I to M','IJKLM'],['N to R','NOPQR'],['S to Z','STUVWXYZ']];
function drawLore(){const q=$('#loreQ').value.trim().toLowerCase(),out=$('#loreList');$('#lTime').classList.toggle('on',loreOrder==='time');$('#lAZ').classList.toggle('on',loreOrder==='az');
 let L=LORE.filter(e=>(loreTopic==='All'||(e.topic||'History')===loreTopic)&&(loreRegion==='All'||e.region===loreRegion)&&(!q||[e.title,e.when,e.region,e.kind,e.topic,e.know,e.draw,...(e.text||[])].join(' ').toLowerCase().includes(q)));
 const key=e=>String(e.title).replace(/^The /,'');
 L=loreOrder==='time'?L.slice().sort((a,b)=>a.y-b.y):L.slice().sort((a,b)=>key(a).localeCompare(key(b)));
 out.innerHTML='';$('#loreLetters').hidden=true;$('#loreCount').textContent=L.length===LORE.length?`${LORE.length} entries in ${loreOrder==='time'?'time periods':'letter groups'}. Tap a group to open it.`:`${L.length} of ${LORE.length} entries match`;
 if(!L.length){out.appendChild(el('p','Nothing matches yet. Try another word, or pick All.','hint'));return}
 const groups=new Map();for(const e of L){const g=loreOrder==='time'?ERAS.filter(x=>e.y>=x[0]).pop()[1]:(AZR.find(r=>r[1].includes(key(e).charAt(0).toUpperCase()))||AZR[5])[0];if(!groups.has(g))groups.set(g,[]);groups.get(g).push(e)}
 const filtered=!!q||loreRegion!=='All'||loreTopic!=='All';let n=0;
 for(const[g,es]of groups){const[d,b]=card(`${g} (${es.length})`,RAINBOW[n++%7],filtered&&L.length<=8);d.classList.add('group');es.forEach(e=>b.appendChild(loreCard(e)));out.appendChild(d)}}

/* ================= GATE + EBAY ================= */
let ga=0;function newGate(){const a=6+Math.floor(Math.random()*7),b=6+Math.floor(Math.random()*7);ga=a*b;$('#gateQ').textContent=`What is ${a} × ${b}?`}newGate();
$('#gateGo').addEventListener('click',()=>{if(+$('#gateA').value===ga){$('#gate').hidden=true;$('#shop').hidden=false}else{$('#gateMsg').textContent='Not quite. Ask a grown-up to help.';newGate();$('#gateA').value=''}});
$('#gateA').addEventListener('keydown',e=>{if(e.key==='Enter')$('#gateGo').click()});
const CH=['beginner sewing machine','kids sewing machine','cotton fabric lot','vintage sewing patterns','fabric scissors','sewing kit beginner','thread lot','flannel shirt lot'];
$('#ebChips').innerHTML=CH.map((c,i)=>`<button class="fchip" data-q="${c}" style="--c:var(--${RAINBOW[i%7]})">${c}</button>`).join('');
function ebay(){const q=$('#ebQ').value.trim()||'beginner sewing machine',p=new URLSearchParams({_nkw:q});if($('#ebUsed').checked)p.set('LH_ItemCondition','3000');if($('#ebBin').checked)p.set('LH_BIN','1');if($('#ebCheap').checked)p.set('_sop','15');const a=$('#ebGo');a.href='https://www.ebay.com/sch/i.html?'+p;a.target='_blank';a.rel='noopener';a.textContent='Search eBay for “'+q+'”'}
$('#ebChips').addEventListener('click',e=>{const b=e.target.closest('button');if(b){$('#ebQ').value=b.dataset.q;ebay()}});
['ebQ','ebUsed','ebBin','ebCheap'].forEach(i=>$('#'+i).addEventListener('input',ebay));ebay();
$$('#v-learn a[href^="https://"],#v-care a[href^="https://"],#v-patterns a[href^="https://"]').forEach(a=>{a.target='_blank';a.rel='noopener'});

/* ================= PAGE HELPERS ================= */
{const tt=$('#toTop');let on=false;addEventListener('scroll',()=>{const v=scrollY>500;if(v!==on){on=v;tt.hidden=!v}},{passive:true});
 tt.addEventListener('click',()=>{const se=document.scrollingElement||document.documentElement;se.scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
  /* the app's web view can ignore a smooth scroll; jump the rest of the way if it did not move */
  setTimeout(()=>{if(se.scrollTop>0&&scrollY>0){se.scrollTop=0;scrollTo(0,0)}},700);$('#nav a[aria-current]')?.focus({preventScroll:true})})}
$$('section.view').forEach(sec=>{const lead=sec.querySelector('.lead');if(!lead||sec.querySelectorAll('details.card:not(.entry)').length<2)return;const bar=el('div',null,'pagebar'),b=el('button','Open all cards','btn sm ghost');bar.appendChild(b);lead.after(bar);
 b.addEventListener('click',()=>{const cards=[...sec.querySelectorAll('details.card')].filter(d=>!d.classList.contains('entry')),open=!cards.every(d=>d.open);cards.forEach(d=>d.open=open);b.textContent=open?'Close all cards':'Open all cards'})});

/* ================= BOOT ================= */
function start(d){if(d?.st){st=d.st;st.eye=st.eye||EYES[0];nid=d.nid||1}else{const m=new Date().getMonth(),sea=m<2||m===11?'winter':m<5?'spring':m<8?'summer':'fall',pool=SAMPLES.map((x,i)=>[x,i]).filter(([x])=>x.season===sea),pk=pool.length?pool[Math.floor(Math.random()*pool.length)]:[SAMPLES[0],0];st=sampleState(pk[0],pk[1]);st.name='';nid=st.items.length+1}
 syncDollUI();fillSizes();
 if(Array.isArray(d?.form)){for(const[i,v]of d.form){const e=$('#'+i);if(e&&typeof v==='string'){e.value=v;if(i==='pGroup')fillSizes()}}if(d.meas&&d.meas.head)meas=d.meas;drawMeas();ebay()}
 drawLore();route();render();if(d?.view3)setView(true);if(!db)loadDesigns()}
window.claude?.hot?.ready?window.claude.hot.ready(start):start(window.claude?.hot?.data??{});
window.BRI={saveFile,shrink,dataBlob,say,toast,get sample(){return sample},get st(){return st},miniSVG,keys:{G,PATS,BODIES,HAIR,FACES,SIZESB},body,dollOr,hex,shade,setHairX(x){push();if(x)st.hairX=x;else delete st.hairX;render()},newLook(){push();st={...st,items:[],name:''};sel=null;$('#desName').value='';render()}};
/* name story: tap the logo */
{const dlg=$('#aboutDlg');$('#aboutOk').addEventListener('click',()=>dlg.close());dlg.addEventListener('click',e=>{if(e.target===dlg)dlg.close()})}
/* first-launch intro: 3 swipeable cards (name, widget, what you can make) + optional tour.
   The website has its own welcome screen instead (welcome.js) and leaves these cards out. */
if($('#intro')){const D=$('#intro'),tr=$('#introTrack'),dots=$$('#introDots i'),N=3,KEY='bricolore-intro-1';let i=0;
 const go=k=>{i=Math.max(0,Math.min(N-1,k));tr.style.transform=`translateX(${-100*i}%)`;dots.forEach((d,j)=>d.classList.toggle('on',j===i));$('#introBack').style.visibility=i?'visible':'hidden';$('#introNext').style.visibility=i<N-1?'visible':'hidden'};
 const done=()=>{try{localStorage.setItem(KEY,'1')}catch(e){}if(D.open)D.close()};
 const open=()=>{go(0);if(!D.open)D.showModal()};
 $('#logoBtn').addEventListener('click',open);
 $('#introNext').addEventListener('click',()=>go(i+1));$('#introBack').addEventListener('click',()=>go(i-1));
 $('#introSkip').addEventListener('click',done);$('#introGo').addEventListener('click',done);D.addEventListener('cancel',()=>{try{localStorage.setItem(KEY,'1')}catch(e){}});
 let x0=null,dx=0;const W=()=>tr.parentNode.clientWidth||1;
 tr.addEventListener('pointerdown',e=>{if(e.target.closest('button'))return;x0=e.clientX;dx=0;tr.classList.add('drag')});
 window.addEventListener('pointermove',e=>{if(x0==null)return;dx=e.clientX-x0;tr.style.transform=`translateX(calc(${-100*i}% + ${dx}px))`});
 window.addEventListener('pointerup',()=>{if(x0==null)return;tr.classList.remove('drag');const t=dx<-W()*.18?i+1:dx>W()*.18?i-1:i;x0=null;go(t)});
 /* tour */
 const STEPS=[['#nav [data-g=design]','Design is where you dress a doll, draw, and make songs.','design'],['#who','Pick a girl, a boy, or one of 54 characters, from a T. rex to a school bus.','design'],['#wardSeg','Tap clothes, hats, wraps, jewelry and costumes to put them on the doll.','design'],['#stage2','Drag clothes to move them, and draw right on them.','design'],['#kPrint','Print your doll to cut out, or save and share it.','design'],['#nav [data-g=patterns]','Sew has real patterns in your size, covers for chairs, and remakes of old clothes.',null],['#nav [data-g=crafts]','Craft has bracelets, knots, string games, plus homemade soap and dyes.',null],['#nav [data-g=lore]','Lore has fashion history, styles and fabrics from around the world.',null],['#logoBtn','Tap the logo any time to see the welcome cards again. Have fun making!',null]];
 const T=$('#tour'),hole=$('#tourHole'),tip=$('#tourTip');let s=0;
 const place=()=>{const st=STEPS[s],el=$(st[0]);if(!el)return next();const r=el.getBoundingClientRect(),p=6;Object.assign(hole.style,{left:r.left-p+'px',top:r.top-p+'px',width:r.width+2*p+'px',height:r.height+2*p+'px'});
  $('#tourText').textContent=st[1];$('#tourN').textContent=(s+1)+' of '+STEPS.length;$('#tourNext').textContent=s===STEPS.length-1?'Done':'Next';
  const below=r.bottom+p+12,th=tip.offsetHeight||130;tip.style.top=(below+th<innerHeight-8?below:Math.max(8,r.top-p-12-th))+'px'};
 const show=()=>{const st=STEPS[s];if(st[2]&&location.hash.slice(1)!==st[2])location.hash=st[2];const el=$(st[0]);if(el&&!st[0].startsWith('#nav')&&st[0]!=='#logoBtn'&&typeof showPanelFor==='function')showPanelFor(el);if(el)el.scrollIntoView({block:st[0].startsWith('#nav')||st[0]==='#logoBtn'?'nearest':'center'});setTimeout(place,st[0]==='#logoBtn'?50:350)};
 const next=()=>{s++;if(s>=STEPS.length)return end();show()};const end=()=>{T.hidden=true;window.scrollTo(0,0)};
 $('#tourNext').addEventListener('click',next);$('#tourEnd').addEventListener('click',end);addEventListener('resize',()=>{if(!T.hidden)place()});
 $('#introTour').addEventListener('click',()=>{done();s=0;T.hidden=false;show()});
 let seen=false;try{seen=!!localStorage.getItem(KEY)}catch(e){}
 if(!seen&&!/[?&]nointro/.test(location.search))setTimeout(open,500)}

/* Headings never skip a level for VoiceOver's heading list (WCAG 1.3.1). Cards fold, so the page's own
   levels can jump from the page title to a card's h3; give those the level they read as. */
{let q=0;const fix=()=>{q=0;document.querySelectorAll('main section[id^=v-]').forEach(s=>{let last=1;s.querySelectorAll('h1,h2,h3,h4').forEach(h=>{const n=+h.tagName[1],want=n>last+1?last+1:n;if(want!==n)h.setAttribute('aria-level',want);else h.removeAttribute('aria-level');last=want})})};
 new MutationObserver(()=>{if(!q)q=requestAnimationFrame(fix)}).observe(document.querySelector('main')||document.body,{childList:true,subtree:true});fix()}
}
