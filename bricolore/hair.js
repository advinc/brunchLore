/* BricoLore hair: hairstyle drawings (window.HAIRX, used by the doll in app.js), the Hair studio
   (pick, mix and draw styles) and the braiding game. Styles are small data:
   {f: top/front, b: back/length, e: ends, a: accessory, c: color, c2: second color, d: drawn strokes} */
(()=>{const B=window.BRI;if(!B)return;const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
// A full browser skips these small notes instead of stopping the game.
const keep=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
const f=n=>(+n).toFixed(1),hex=c=>/^#[0-9a-f]{6}$/i.test(c)?c:'#3b2417';
const mix=(a,b,t)=>{a=hex(a);b=hex(b);const p=(c,i)=>parseInt(c.slice(1+2*i,3+2*i),16);return'#'+[0,1,2].map(i=>Math.round(p(a,i)+(p(b,i)-p(a,i))*t).toString(16).padStart(2,'0')).join('')};
const sh=(c,t)=>mix(c,t<0?'#000000':'#ffffff',Math.abs(t)),INK='#2a1f2e';
const esc=t=>String(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

const FRONT={smooth:'Smooth',part:'Side part',bangs:'Bangs',curly:'Curly top',cornrows:'Cornrows',zigzag:'Zigzag cornrows',flat:'Flat twists',bantu:'Bantu knots',waves:'Brushed waves',finger:'Finger waves',fade:'Fade',mohawk:'Mohawk'};
const BACK={none:'Short',afro:'Afro',puff:'One puff',puffs:'Two puffs',spacebuns:'Space buns',bun:'Bun',topknot:'Top knot',pony:'Ponytail',boxbraids:'Box braids',locs:'Locs',twists:'Twists',pigtails:'Two braids',fishtail:'Side fishtail',long:'Long straight',wavy:'Long waves',curls:'Long curls',bob:'Bob'};
const ENDS={none:'Plain',beads:'Beads',cuffs:'Gold cuffs',ribbons:'Ribbons'};
const ACC={none:'Nothing',headband:'Headband',clips:'Clips',flower:'Flower',scarf:'Hair scarf'};
const PRESETS=[
 ['Afro','curly','afro','none','none'],['Tapered fro','fade','afro','none','none'],['Two puffs','smooth','puffs','none','none'],['One high puff','smooth','puff','none','headband'],
 ['Space buns','part','spacebuns','none','none'],['Box braids','smooth','boxbraids','none','none'],['Braids with beads','smooth','boxbraids','beads','none'],['Box braids in a bun','smooth','bun','none','none'],
 ['Cornrows straight back','cornrows','none','none','none'],['Zigzag cornrows','zigzag','none','beads','none'],['Cornrows and braids','cornrows','boxbraids','beads','none'],['Cornrows into a puff','cornrows','puff','none','none'],
 ['Flat twists','flat','none','none','none'],['Flat twists and puff','flat','puff','none','none'],['Two-strand twists','curly','twists','none','none'],['Bantu knots','bantu','none','none','none'],
 ['Locs','smooth','locs','none','none'],['Locs with cuffs','smooth','locs','cuffs','none'],['Locs updo','smooth','topknot','cuffs','none'],['Brushed waves','waves','none','none','none'],
 ['Fade','fade','none','none','none'],['Mohawk','mohawk','none','none','none'],['Top knot','smooth','topknot','none','none'],['Finger waves','finger','bob','none','clips'],
 ['High ponytail','smooth','pony','none','none'],['Two braids','part','pigtails','ribbons','none'],['Side fishtail','smooth','fishtail','ribbons','none'],['Ballerina bun','smooth','bun','none','none'],
 ['Long and straight','part','long','none','none'],['Long waves','part','wavy','none','flower'],['Long curls','curly','curls','none','headband'],['Bob with bangs','bangs','bob','none','none'],
 ['Bangs and ponytail','bangs','pony','none','none'],['Hair scarf','smooth','puff','none','scarf']];
const COLORS=['#1b1210','#3b2417','#5a3820','#7a4a2a','#a0662f','#c8954f','#e3c28a','#8e3b2a','#b8b2aa','#6b3fa0','#2f72d6','#d6409f'];

/* ---------- drawing helpers ---------- */
function along(pts,t){let L=0;const seg=[];for(let i=1;i<pts.length;i++){const d=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);seg.push(d);L+=d}
 let s=t*L;for(let i=0;i<seg.length;i++){if(s<=seg[i]||i===seg.length-1){const u=seg[i]?Math.min(1,s/seg[i]):0,a=pts[i],b=pts[i+1];return[a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u,b[0]-a[0],b[1]-a[1],L]}s-=seg[i]}return[0,0,0,1,0]}
function curve(p0,p1,p2,n=14){const o=[];for(let i=0;i<=n;i++){const t=i/n,u=1-t;o.push([u*u*p0[0]+2*u*t*p1[0]+t*t*p2[0],u*u*p0[1]+2*u*t*p1[1]+t*t*p2[1]])}return o}
/* a rope of braid, twist or loc along points */
function rope(pts,w,c,kind,plain){const L=along(pts,1)[4];if(!L)return'';const ll=kind==='fish'?w*.42:kind==='loc'?w*.9:w*.62,n=Math.max(2,Math.round(L/ll));let o='';
 const fill=plain?'#fff':c,st=plain?INK:sh(c,-.42),hi=sh(c,.28);
 if(kind==='loc'){o+=`<polyline points="${pts.map(p=>f(p[0])+','+f(p[1])).join(' ')}" fill="none" stroke="${st}" stroke-width="${f(w+1.6)}" stroke-linecap="round" stroke-linejoin="round"/><polyline points="${pts.map(p=>f(p[0])+','+f(p[1])).join(' ')}" fill="none" stroke="${fill}" stroke-width="${f(w)}" stroke-linecap="round" stroke-linejoin="round"/>`;
  for(let k=1;k<n;k++){const[x,y,dx,dy]=along(pts,k/n),m=Math.hypot(dx,dy)||1,nx=-dy/m,ny=dx/m;o+=`<path d="M${f(x-nx*w*.45)},${f(y-ny*w*.45)} Q${f(x+dx/m*w*.2)},${f(y+dy/m*w*.2)} ${f(x+nx*w*.45)},${f(y+ny*w*.45)}" fill="none" stroke="${st}" stroke-width=".8" opacity=".6"/>`}
  if(!plain)o+=`<polyline points="${pts.map(p=>f(p[0]-w*.18)+','+f(p[1])).join(' ')}" fill="none" stroke="${hi}" stroke-width="${f(w*.18)}" stroke-linecap="round" opacity=".35"/>`;return o}
 for(let k=0;k<n;k++){const[x,y,dx,dy]=along(pts,(k+.5)/n),m=Math.hypot(dx,dy)||1,a=Math.atan2(dy,dx)*180/Math.PI,side=k%2?1:-1,nx=-dy/m,ny=dx/m;
  const off=kind==='twist'?0:kind==='fish'?side*w*.24:side*w*.19,tilt=kind==='twist'?38:kind==='fish'?side*55:side*32,rx=kind==='fish'?ll*.95:ll*.68,ry=kind==='fish'?w*.2:w*.3;
  o+=`<ellipse cx="${f(x+nx*off)}" cy="${f(y+ny*off)}" rx="${f(rx)}" ry="${f(ry)}" transform="rotate(${f(a+tilt)} ${f(x+nx*off)} ${f(y+ny*off)})" fill="${fill}" stroke="${st}" stroke-width=".9"/>`;
  if(!plain)o+=`<ellipse cx="${f(x+nx*off-dx/m*rx*.15)}" cy="${f(y+ny*off-dy/m*rx*.15)}" rx="${f(rx*.45)}" ry="${f(ry*.3)}" transform="rotate(${f(a+tilt)} ${f(x+nx*off)} ${f(y+ny*off)})" fill="${hi}" opacity=".5"/>`}
 return o}
function endOf(pts,w,e,c2,plain,k){if(e==='none')return'';const n=pts.length,a=pts[n-1],b=pts[n-2]||a,dx=a[0]-b[0],dy=a[1]-b[1],m=Math.hypot(dx,dy)||1,ux=dx/m,uy=dy/m;
 if(e==='beads'){const cs=['#E5484D','#F5C02B','#2A9259','#2F72D6','#ffffff',c2];let o='';for(let i=0;i<3;i++){const x=a[0]+ux*w*(.35+i*.62),y=a[1]+uy*w*(.35+i*.62);o+=`<circle cx="${f(x)}" cy="${f(y)}" r="${f(w*.34)}" fill="${plain?'#fff':cs[(i+k)%cs.length]}" stroke="${plain?INK:'#0006'}" stroke-width=".7"/>`}return o}
 if(e==='cuffs'){const x=a[0]-ux*w*1.4,y=a[1]-uy*w*1.4,ang=Math.atan2(uy,ux)*180/Math.PI;return`<rect x="${f(x-w*.32)}" y="${f(y-w*.62)}" width="${f(w*.64)}" height="${f(w*1.24)}" rx="${f(w*.2)}" transform="rotate(${f(ang)} ${f(x)} ${f(y)})" fill="${plain?'#fff':'#d9a93a'}" stroke="${plain?INK:'#8a6516'}" stroke-width=".8"/>`}
 if(e==='ribbons'){const x=a[0],y=a[1],r=w*.9,col=plain?'#fff':c2;return`<path d="M${f(x)},${f(y)} l${f(-r)},${f(-r*.6)} l0,${f(r*1.2)}z M${f(x)},${f(y)} l${f(r)},${f(-r*.6)} l0,${f(r*1.2)}z" fill="${col}" stroke="${plain?INK:sh(col,-.4)}" stroke-width=".8"/><path d="M${f(x)},${f(y)} l${f(-r*.4)},${f(r*1.4)} M${f(x)},${f(y)} l${f(r*.4)},${f(r*1.4)}" stroke="${col}" stroke-width="${f(w*.3)}" stroke-linecap="round"/>`}return''}
function cloud(cx,cy,R,n,c,plain,bump=.2){const st=plain?INK:sh(c,-.4);let d='';for(let i=0;i<=n;i++){const a=i/n*Math.PI*2,r=R*(1+(i%2?bump*.5:0));const x=cx+Math.cos(a)*r,y=cy+Math.sin(a)*r;d+=(i?'L':'M')+f(x)+','+f(y)}
 let o=`<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(R)}" fill="${plain?'#fff':c}"/>`;for(let i=0;i<n;i++){const a=i/n*Math.PI*2;o+=`<circle cx="${f(cx+Math.cos(a)*R*.97)}" cy="${f(cy+Math.sin(a)*R*.97)}" r="${f(R*bump)}" fill="${plain?'#fff':c}" stroke="${st}" stroke-width=".9"/>`}
 o+=`<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(R*.98)}" fill="${plain?'#fff':c}"/>`;
 if(!plain){for(let i=0;i<Math.round(n*1.6);i++){const a=i*2.39996,r=R*.85*Math.sqrt((i+.5)/(n*1.6)),x=cx+Math.cos(a)*r,y=cy+Math.sin(a)*r;o+=`<path d="M${f(x-3)},${f(y)} a3,3 0 1,1 4,2" fill="none" stroke="${sh(c,i%3?-.3:.25)}" stroke-width=".9" opacity=".7"/>`}}return o}
function headX(b,y){const t=(y-b.hy)/b.ry;return b.rx*Math.sqrt(Math.max(0,1-t*t))}
/* the hair that covers the top of the head */
function capD(b,k=1){const{cx,hy,rx,ry}=b,R=rx*1.06*k,T=ry*1.09*k,low=hy+ry*.12;
 return`M${f(cx-R)},${f(low)} C${f(cx-R*1.02)},${f(hy-T*.75)} ${f(cx-R*.6)},${f(hy-T)} ${f(cx)},${f(hy-T)} C${f(cx+R*.6)},${f(hy-T)} ${f(cx+R*1.02)},${f(hy-T*.75)} ${f(cx+R)},${f(low)} L${f(cx+rx*.9)},${f(low)} C${f(cx+rx*.88)},${f(hy-ry*.3)} ${f(cx+rx*.55)},${f(hy-ry*.5)} ${f(cx)},${f(hy-ry*.52)} C${f(cx-rx*.55)},${f(hy-ry*.5)} ${f(cx-rx*.88)},${f(hy-ry*.3)} ${f(cx-rx*.9)},${f(low)}Z`}

/* ---------- a style as SVG layers: back (behind the head), cap (on the head), drape (in front of the shoulders) ---------- */
function parts(b,s,plain,pre){const x=clean(s.hairX);if(!x)return{back:'',cap:'',drape:''};const{cx,hy,rx,ry,hd}=b,shY=b.shY,c=plain?'#fff':hex(x.c),c2=hex(x.c2),st=plain?INK:sh(hex(x.c),-.42),line=plain?INK:sh(hex(x.c),-.5),skin=hex(s.skin||'#c68a5c'),scalp=plain?'#fff':mix(skin,hex(x.c),.35);
 let back='',cap='',drape='';const W=Math.max(6,rx*.2);
 const hang=(sx,len,kind,k)=>{const p0=[cx+sx*rx,hy-ry*.35],p1=[cx+sx*rx*1.32,hy+ry*.9],p2=[cx+sx*rx*(1.32+Math.abs(sx)*.25),shY+len];return curve(p0,p1,p2)};
 /* back */
 const ropes=(kind,count,len,w,front)=>{let bk='',fr='';for(let i=0;i<count;i++){const sx=(i%2?1:-1)*(.62+Math.floor(i/2)*(.5/Math.ceil(count/2))),pts=hang(sx,len+((i*37)%5)*hd*.04,kind,i),col=x.m&&i%3===2&&!plain?c2:c,r=rope(pts,w,col,kind,plain)+endOf(pts,w,x.e,c2,plain,i);
  if(front&&Math.floor(i/2)>=Math.ceil(count/2)-2)fr+=r;else bk+=r}return[bk,fr]};
 switch(x.b){
  case'afro':back+=cloud(cx,hy-ry*.28,rx*1.78,22,c,plain,.2);break;
  case'puff':back+=cloud(cx,hy-ry*1.45,rx*.78,14,c,plain,.22)+`<ellipse cx="${f(cx)}" cy="${f(hy-ry*.95)}" rx="${f(rx*.32)}" ry="${f(ry*.08)}" fill="${plain?'#fff':c2}" stroke="${st}"/>`;break;
  case'puffs':for(const g of[-1,1])back+=cloud(cx+g*rx*1.0,hy-ry*.95,rx*.6,12,c,plain,.22);break;
  case'spacebuns':for(const g of[-1,1]){const X=cx+g*rx*.78,Y=hy-ry*1.08,R=rx*.46;back+=`<circle cx="${f(X)}" cy="${f(Y)}" r="${f(R)}" fill="${c}" stroke="${st}"/><path d="M${f(X-R*.7)},${f(Y)} A${f(R*.7)},${f(R*.7)} 0 1,1 ${f(X)},${f(Y+R*.7)} A${f(R*.45)},${f(R*.45)} 0 1,1 ${f(X+R*.1)},${f(Y-R*.3)}" fill="none" stroke="${line}" stroke-width="1" opacity=".7"/>`}break;
  case'bun':case'topknot':{const R=rx*(x.b==='bun'?.55:.4),Y=hy-ry*(x.b==='bun'?1.18:1.28);back+=`<circle cx="${f(cx)}" cy="${f(Y)}" r="${f(R)}" fill="${c}" stroke="${st}"/>`+[.35,.6,.82].map(k=>`<path d="M${f(cx-R*k)},${f(Y-R*(1-k)*.4)} A${f(R*k)},${f(R*k*.7)} 0 0,0 ${f(cx+R*k)},${f(Y+R*(1-k)*.3)}" fill="none" stroke="${line}" stroke-width="1" opacity=".6"/>`).join('');break}
  case'pony':{const p=curve([cx+rx*.3,hy-ry*1.05],[cx+rx*1.6,hy-ry*.9],[cx+rx*1.35,shY+hd*.55]);back+=`<path d="M${f(cx+rx*.2)},${f(hy-ry*1.1)} Q${f(cx+rx*1.9)},${f(hy-ry*1.1)} ${f(cx+rx*1.55)},${f(shY+hd*.7)} Q${f(cx+rx*1.25)},${f(shY+hd*.2)} ${f(cx+rx*1.0)},${f(hy+ry*.1)} Q${f(cx+rx*.9)},${f(hy-ry*.7)} ${f(cx+rx*.2)},${f(hy-ry*1.1)}Z" fill="${c}" stroke="${st}"/>`+[.3,.55,.8].map(k=>`<path d="M${f(cx+rx*(.5+k*.3))},${f(hy-ry*1.0)} Q${f(cx+rx*(1.4+k*.15))},${f(hy-ry*.5)} ${f(cx+rx*(1.2+k*.25))},${f(shY+hd*.5)}" fill="none" stroke="${line}" stroke-width=".9" opacity=".5"/>`).join('')+`<ellipse cx="${f(cx+rx*.45)}" cy="${f(hy-ry*1.02)}" rx="${f(rx*.14)}" ry="${f(ry*.1)}" fill="${plain?'#fff':c2}" stroke="${st}"/>`;void p;break}
  case'boxbraids':{const[bk,fr]=ropes('braid',12,hd*1.6,W*.75,true);back+=bk;drape+=fr;break}
  case'locs':{const[bk,fr]=ropes('loc',12,hd*1.5,W*.8,true);back+=bk;drape+=fr;break}
  case'twists':{const[bk,fr]=ropes('twist',12,hd*1.1,W*.8,true);back+=bk;drape+=fr;break}
  case'pigtails':for(const g of[-1,1]){const pts=curve([cx+g*rx*.95,hy-ry*.05],[cx+g*rx*1.45,shY-hd*.1],[cx+g*rx*1.35,shY+hd*1.05]);drape+=rope(pts,W*1.35,c,'braid',plain)+endOf(pts,W*1.1,x.e,c2,plain,g>0?1:0)}break;
  case'fishtail':{const pts=curve([cx+rx*.9,hy-ry*.1],[cx+rx*1.55,shY-hd*.05],[cx+rx*1.1,shY+hd*1.25]);drape+=rope(pts,W*1.6,c,'fish',plain)+endOf(pts,W*1.2,x.e,c2,plain,0);break}
  case'long':case'wavy':case'curls':case'bob':{const len=x.b==='bob'?hy+ry*1.05:shY+hd*1.3,R=rx*1.12,wv=x.b==='wavy'?rx*.12:x.b==='curls'?rx*.18:0;
   let d=`M${f(cx-R)},${f(hy-ry*.2)} `;const N=8;for(let i=0;i<=N;i++){const y=hy-ry*.2+(len-hy+ry*.2)*i/N,xx=cx-R*(1+i/N*(x.b==='bob'?.05:.35))-(i%2?wv:-wv*.4);d+=`L${f(xx)},${f(y)} `}
   d+=`Q${f(cx)},${f(len+hd*.1)} `;const R2=[];for(let i=N;i>=0;i--){const y=hy-ry*.2+(len-hy+ry*.2)*i/N,xx=cx+R*(1+i/N*(x.b==='bob'?.05:.35))+(i%2?wv:-wv*.4);R2.push(`${f(xx)},${f(y)}`)}d+=R2.shift()+' L'+R2.join(' L')+'Z';
   back+=`<path d="${d}" fill="${c}" stroke="${st}" stroke-linejoin="round"/>`;if(!plain)for(let i=-3;i<=3;i++)back+=`<path d="M${f(cx+i*rx*.3)},${f(hy-ry*.4)} Q${f(cx+i*rx*.42+wv)},${f((hy+len)/2)} ${f(cx+i*rx*.38)},${f(len-hd*.05)}" fill="none" stroke="${i%2?sh(hex(x.c),.25):line}" stroke-width="1" opacity=".45"/>`;
   if(x.b==='curls'&&!plain)for(let i=0;i<14;i++){const g=i%2?1:-1,yy=hy+ry*.4+(i>>1)*(len-hy)/8;back+=`<circle cx="${f(cx+g*R*(1.05+(i>>1)*.04))}" cy="${f(yy)}" r="${f(rx*.16)}" fill="${c}" stroke="${st}" stroke-width=".8"/>`}
   if(x.b!=='bob'){for(const g of[-1,1]){const pts=curve([cx+g*rx*.9,hy+ry*.2],[cx+g*rx*1.35,shY],[cx+g*rx*1.25,shY+hd*1.0]);drape+=`<polyline points="${pts.map(p=>f(p[0])+','+f(p[1])).join(' ')}" fill="none" stroke="${st}" stroke-width="${f(rx*.32+1.5)}" stroke-linecap="round"/><polyline points="${pts.map(p=>f(p[0])+','+f(p[1])).join(' ')}" fill="none" stroke="${c}" stroke-width="${f(rx*.32)}" stroke-linecap="round"/>`}}break}
 }
 /* top of the head */
 const capFill=(k=1)=>`<path d="${capD(b,k)}" fill="${c}" stroke="${st}" stroke-linejoin="round"/>`;
 const rows=(n,kind,zig,w)=>{let o=`<path d="${capD(b,1.01)}" fill="${scalp}" stroke="${st}" stroke-width=".8"/>`;for(let i=0;i<n;i++){const u=(i+.5)/n*2-1,x0=cx+u*rx*.82,y0=hy-ry*.5+Math.abs(u)*ry*.28+Math.abs(u)**3*ry*.2,top=[cx+u*rx*.55,hy-ry*1.04+Math.abs(u)*ry*.25];
  const pts=zig?[[x0,y0],[x0+rx*.1*(i%2?1:-1),y0-ry*.18],[x0-rx*.08*(i%2?1:-1),y0-ry*.36],top]:curve([x0,y0],[cx+u*rx*.85,hy-ry*.95],top,8);o+=rope(pts,w,c,kind,plain)}return o};
 switch(x.f){
  case'smooth':cap=capFill()+(plain?'':[-.5,-.2,.15,.45].map(k=>`<path d="M${f(cx+k*rx)},${f(hy-ry*.52)} Q${f(cx+k*rx*1.3)},${f(hy-ry*.95)} ${f(cx+k*rx*.6)},${f(hy-ry*1.06)}" fill="none" stroke="${sh(hex(x.c),.25)}" stroke-width="1" opacity=".5"/>`).join(''));break;
  case'part':cap=capFill()+`<path d="M${f(cx-rx*.35)},${f(hy-ry*.52)} Q${f(cx-rx*.32)},${f(hy-ry*.85)} ${f(cx-rx*.3)},${f(hy-ry*1.08)}" fill="none" stroke="${plain?INK:scalp}" stroke-width="1.6"/><path d="M${f(cx-rx*.33)},${f(hy-ry*.55)} Q${f(cx+rx*.3)},${f(hy-ry*.62)} ${f(cx+rx*.95)},${f(hy-ry*.05)} L${f(cx+rx*.85)},${f(hy-ry*.4)} Q${f(cx+rx*.4)},${f(hy-ry*.95)} ${f(cx-rx*.33)},${f(hy-ry*.55)}Z" fill="${c}" stroke="${st}" stroke-width=".8"/>`;break;
  case'bangs':{cap=capFill();let d=`M${f(cx-rx*.92)},${f(hy-ry*.1)} `;for(let i=0;i<=7;i++){const xx=cx-rx*.92+rx*1.84*i/7,yy=hy-ry*(i%2?.3:.22);d+=`L${f(xx)},${f(yy)} `}d+=`L${f(cx+rx*.9)},${f(hy-ry*.7)} Q${f(cx)},${f(hy-ry*1.05)} ${f(cx-rx*.9)},${f(hy-ry*.7)}Z`;cap+=`<path d="${d}" fill="${c}" stroke="${st}" stroke-linejoin="round"/>`;break}
  case'curly':cap=capFill(1.04);if(!plain)for(let i=0;i<16;i++){const a=Math.PI*(1.05+i/16*.9),xx=cx+Math.cos(a)*rx*1.04,yy=hy+Math.sin(a)*ry*1.06;cap+=`<circle cx="${f(xx)}" cy="${f(yy)}" r="${f(rx*.13)}" fill="${c}" stroke="${st}" stroke-width=".8"/>`}
   if(!plain)for(let i=0;i<18;i++){const u=((i*37)%17)/17*2-1,v=((i*53)%11)/11,xx=cx+u*rx*.75,yy=hy-ry*(.62+v*.38);cap+=`<path d="M${f(xx-2.5)},${f(yy)} a2.5,2.5 0 1,${i%2} 3.5,1.6" fill="none" stroke="${sh(hex(x.c),i%3?.2:-.3)}" stroke-width=".8" opacity=".45"/>`}break;
  case'cornrows':cap=rows(6,'braid',false,W*.85);break;
  case'zigzag':cap=rows(6,'braid',true,W*.85);break;
  case'flat':cap=rows(4,'twist',false,W*1.25);break;
  case'bantu':cap=`<path d="${capD(b,1.0)}" fill="${scalp}" stroke="${st}" stroke-width=".8"/>`+[[-.62,-.62],[0,-.78],[.62,-.62],[-.32,-1.05],[.32,-1.05],[-.95,-.15],[.95,-.15]].map(([u,v])=>{const X=cx+u*rx,Y=hy+v*ry*.95,R=rx*.24;return`<circle cx="${f(X)}" cy="${f(Y)}" r="${f(R)}" fill="${c}" stroke="${st}"/><path d="M${f(X-R*.65)},${f(Y)} A${f(R*.65)},${f(R*.65)} 0 1,1 ${f(X)},${f(Y+R*.65)} A${f(R*.4)},${f(R*.4)} 0 1,1 ${f(X+R*.1)},${f(Y-R*.25)}" fill="none" stroke="${line}" stroke-width="1"/>`}).join('');break;
  case'waves':cap=`<path d="${capD(b,.99)}" fill="${c}" stroke="${st}"/>`+(plain?'':[.2,.36,.52,.68,.84].map(k=>`<path d="M${f(cx-rx*k*1.05)},${f(hy-ry*(.35+k*.5))} Q${f(cx)},${f(hy-ry*(.5+k*.6))} ${f(cx+rx*k*1.05)},${f(hy-ry*(.35+k*.5))}" fill="none" stroke="${sh(hex(x.c),.3)}" stroke-width="1.3" opacity=".55"/>`).join(''));break;
  case'finger':cap=capFill()+(plain?'':[0,1,2,3].map(i=>`<path d="M${f(cx-rx*.9)},${f(hy-ry*(.55+i*.14))} q${f(rx*.3)},${f(-ry*.12)} ${f(rx*.6)},0 t${f(rx*.6)},0 t${f(rx*.6)},0" fill="none" stroke="${sh(hex(x.c),i%2?.35:-.35)}" stroke-width="1.6" opacity=".7"/>`).join(''));break;
  case'fade':cap=`<path d="${capD(b,.98)}" fill="${plain?'#fff':mix(skin,hex(x.c),.4)}" stroke="${st}" stroke-width=".8"/><path d="M${f(cx-rx*.85)},${f(hy-ry*.5)} C${f(cx-rx*.9)},${f(hy-ry*1.05)} ${f(cx+rx*.9)},${f(hy-ry*1.05)} ${f(cx+rx*.85)},${f(hy-ry*.5)} Q${f(cx)},${f(hy-ry*.6)} ${f(cx-rx*.85)},${f(hy-ry*.5)}Z" fill="${c}" stroke="${st}" stroke-width=".8"/>`;break;
  case'mohawk':cap=`<path d="${capD(b,.98)}" fill="${plain?'#fff':mix(skin,hex(x.c),.3)}" stroke="${st}" stroke-width=".8"/><path d="M${f(cx-rx*.3)},${f(hy-ry*.55)} L${f(cx-rx*.32)},${f(hy-ry*1.35)} L${f(cx-rx*.12)},${f(hy-ry*1.2)} L${f(cx)},${f(hy-ry*1.6)} L${f(cx+rx*.12)},${f(hy-ry*1.2)} L${f(cx+rx*.32)},${f(hy-ry*1.35)} L${f(cx+rx*.3)},${f(hy-ry*.55)}Z" fill="${c}" stroke="${st}" stroke-linejoin="round"/>`;break}
 /* accessory */
 const A=plain?'#fff':c2,As=plain?INK:sh(c2,-.4);
 if(x.a==='headband')cap+=`<path d="M${f(cx-rx*1.0)},${f(hy-ry*.25)} Q${f(cx)},${f(hy-ry*1.3)} ${f(cx+rx*1.0)},${f(hy-ry*.25)}" fill="none" stroke="${As}" stroke-width="${f(rx*.2)}" stroke-linecap="round"/><path d="M${f(cx-rx*1.0)},${f(hy-ry*.25)} Q${f(cx)},${f(hy-ry*1.3)} ${f(cx+rx*1.0)},${f(hy-ry*.25)}" fill="none" stroke="${A}" stroke-width="${f(rx*.15)}" stroke-linecap="round"/>`;
 if(x.a==='clips')cap+=[[-.55,-.62],[-.3,-.75]].map(([u,v])=>`<rect x="${f(cx+u*rx)}" y="${f(hy+v*ry)}" width="${f(rx*.34)}" height="${f(rx*.1)}" rx="${f(rx*.05)}" transform="rotate(-25 ${f(cx+u*rx)} ${f(hy+v*ry)})" fill="${A}" stroke="${As}" stroke-width=".8"/>`).join('');
 if(x.a==='flower'){const X=cx+rx*.7,Y=hy-ry*.72,r=rx*.13;cap+=[0,1,2,3,4].map(i=>{const a=i*1.2566;return`<circle cx="${f(X+Math.cos(a)*r)}" cy="${f(Y+Math.sin(a)*r)}" r="${f(r*.85)}" fill="${A}" stroke="${As}" stroke-width=".7"/>`}).join('')+`<circle cx="${f(X)}" cy="${f(Y)}" r="${f(r*.6)}" fill="${plain?'#fff':'#F5C02B'}"/>`}
 if(x.a==='scarf')cap+=`<path d="M${f(cx-rx*1.02)},${f(hy-ry*.3)} Q${f(cx)},${f(hy-ry*.75)} ${f(cx+rx*1.02)},${f(hy-ry*.3)} L${f(cx+rx*.98)},${f(hy-ry*.62)} Q${f(cx)},${f(hy-ry*1.08)} ${f(cx-rx*.98)},${f(hy-ry*.62)}Z" fill="${A}" stroke="${As}"/><path d="M${f(cx+rx*.95)},${f(hy-ry*.45)} q${f(rx*.35)},${f(-ry*.2)} ${f(rx*.4)},${f(ry*.15)} q${f(-rx*.2)},${f(ry*.1)} ${f(-rx*.4)},${f(-ry*.15)}Z" fill="${A}" stroke="${As}"/>`;
 /* hand-drawn hair */
 if(Array.isArray(x.d))for(const s2 of x.d)drape+=stroke(s2,plain);
 const id=(pre||'h')+'hx';void id;return{back,cap,drape}}
function stroke(s,plain){const c=plain?INK:hex(s.c),w=s.w||8,pts=s.p;if(!pts||pts.length<2)return'';
 if(s.k==='braid'||s.k==='twist'||s.k==='loc')return rope(pts,w,plain?'#fff':hex(s.c),s.k,plain);
 const P=pts.map(p=>f(p[0])+','+f(p[1])).join(' ');
 if(s.k==='curl'){let o='';for(let i=0;i<pts.length;i+=2){const[x,y]=pts[i];o+=`<path d="M${f(x-w*.4)},${f(y)} a${f(w*.4)},${f(w*.4)} 0 1,1 ${f(w*.5)},${f(w*.3)}" fill="none" stroke="${c}" stroke-width="${f(Math.max(1.2,w*.22))}" stroke-linecap="round"/>`}return o}
 return`<polyline points="${P}" fill="none" stroke="${plain?INK:sh(c,-.4)}" stroke-width="${f(w+1.5)}" stroke-linecap="round" stroke-linejoin="round"/><polyline points="${P}" fill="none" stroke="${c}" stroke-width="${f(w)}" stroke-linecap="round" stroke-linejoin="round"/>`+(plain?'':`<polyline points="${P}" fill="none" stroke="${sh(c,.3)}" stroke-width="${f(w*.2)}" stroke-linecap="round" opacity=".5" transform="translate(${f(-w*.2)},0)"/>`)}
const has=(o,k)=>typeof k==='string'&&Object.prototype.hasOwnProperty.call(o,k);
function clean(x,online){if(!x||typeof x!=='object')return null;const okc=c=>typeof c==='string'&&/^#[0-9a-f]{6}$/i.test(c)?c:'#3b2417';
 const o={f:has(FRONT,x.f)?x.f:'smooth',b:has(BACK,x.b)?x.b:'none',e:has(ENDS,x.e)?x.e:'none',a:has(ACC,x.a)?x.a:'none',c:okc(x.c),c2:okc(x.c2||'#E5484D'),m:!!x.m,n:online?'':String(x.n||'').slice(0,40)};
 if(!online&&Array.isArray(x.d))o.d=x.d.slice(0,80).filter(s=>s&&Array.isArray(s.p)).map(s=>({k:['strand','curl','braid','twist','loc'].includes(s.k)?s.k:'strand',c:okc(s.c),w:Math.max(2,Math.min(30,+s.w||8)),p:s.p.slice(0,300).filter(Array.isArray).map(q=>[Math.max(-50,Math.min(450,+q[0]||0)),Math.max(-50,Math.min(650,+q[1]||0))])}));
 return o}
window.HAIRX={parts:(b,s,plain,pre)=>{const p=parts(b,s,plain,pre);return{back:p.back,cap:p.cap}},drape:(b,s,plain,pre)=>parts(b,s,plain,pre).drape,clean,FRONT,BACK};

/* ================= HAIR STUDIO ================= */
let hx=JSON.parse(localStorage.getItem('bricolore-hair')||'null')||{f:'curly',b:'afro',e:'none',a:'none',c:'#1b1210',c2:'#E5484D',n:'',d:[]};
let brush='strand',drawing=false,cur=null;
const save=()=>keep('bricolore-hair',JSON.stringify(hx));
function bust(x,id){const s=B.st,b=B.body(s.doll,s.size,s.prop),d={...s,items:[],custom:'',hairX:x};const p=parts(b,d,false,id);
 const vx=b.cx-b.rx*3,vw=b.rx*6,vy=b.hy-b.ry*2.9,vh=(b.shY+b.hd*1.1)-vy;
 return{svg:`<svg viewBox="${f(vx)} ${f(vy)} ${f(vw)} ${f(vh)}" aria-hidden="true">${p.back}${B.dollOr(b,{...d,hairX:null,hair:'bald'},false,id)}${p.cap}${p.drape}</svg>`,b}}
function drawStudio(){const box=$('#hsBust');if(!box)return;box.innerHTML=bust(hx,'hs').svg;
 $$('#hsFront button').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.v===hx.f)));$$('#hsBack button').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.v===hx.b)));
 $$('#hsEnds button').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.v===hx.e)));$$('#hsAcc button').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.v===hx.a)));
 $$('#hsColors button').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.c===hx.c)));$('#hsC2').value=hx.c2;$('#hsMix').checked=!!hx.m;$('#hsName').value=hx.n||'';
 $$('#hsBrush button').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.v===brush)));$('#hsUndo').disabled=!(hx.d&&hx.d.length);save()}
function chips(id,o){$(id).innerHTML=Object.entries(o).map(([k,v])=>`<button type="button" class="fchip" data-v="${k}" aria-pressed="false">${v}</button>`).join('')}
function setupStudio(){if(!$('#hsBust'))return;
 $('#hsPresets').innerHTML=PRESETS.map((p,i)=>`<button type="button" class="hsp" data-i="${i}"><span class="hspi"></span><span>${p[0]}</span></button>`).join('');
 $$('#hsPresets .hsp').forEach((el,i)=>{const p=PRESETS[i];el.querySelector('.hspi').innerHTML=bust({f:p[1],b:p[2],e:p[3],a:p[4],c:p[2]==='bob'&&p[1]==='finger'?'#1b1210':i%5===3?'#5a3820':'#2a1a12',c2:'#E5484D'},'hp'+i).svg});
 chips('#hsFront',FRONT);chips('#hsBack',BACK);chips('#hsEnds',ENDS);chips('#hsAcc',ACC);
 $('#hsColors').innerHTML=COLORS.map(c=>`<button type="button" class="sw" data-c="${c}" style="background:${c}" aria-label="Hair color" aria-pressed="false"></button>`).join('');
 $('#hsPresets').addEventListener('click',e=>{const t=e.target.closest('.hsp');if(!t)return;const p=PRESETS[+t.dataset.i];hx={...hx,f:p[1],b:p[2],e:p[3],a:p[4],n:p[0],d:[]};drawStudio();$('#hsBust').scrollIntoView({block:'nearest',behavior:'smooth'})});
 for(const[id,k]of[['#hsFront','f'],['#hsBack','b'],['#hsEnds','e'],['#hsAcc','a']])$(id).addEventListener('click',e=>{const t=e.target.closest('[data-v]');if(!t)return;hx[k]=t.dataset.v;drawStudio()});
 $('#hsColors').addEventListener('click',e=>{const t=e.target.closest('[data-c]');if(!t)return;hx.c=t.dataset.c;drawStudio()});
 $('#hsC2').addEventListener('input',e=>{hx.c2=e.target.value;drawStudio()});$('#hsMix').addEventListener('change',e=>{hx.m=e.target.checked;drawStudio()});$('#hsName').addEventListener('input',e=>{hx.n=e.target.value.slice(0,40);save()});
 $('#hsRandom').addEventListener('click',()=>{const r=o=>{const k=Object.keys(o);return k[Math.floor(Math.random()*k.length)]};hx={...hx,f:r(FRONT),b:r(BACK),e:r(ENDS),a:Math.random()<.5?'none':r(ACC),c:COLORS[Math.floor(Math.random()*8)],c2:COLORS[8+Math.floor(Math.random()*4)],n:'',d:[]};drawStudio()});
 $('#hsWear').addEventListener('click',()=>{B.setHairX(clean(hx));B.toast('Your doll has the new hair! See it on Design.')});
 $('#hsOff').addEventListener('click',()=>{B.setHairX(null);B.toast('Back to the doll\'s first hair')});
 /* drawing hair */
 $('#hsBrush').addEventListener('click',e=>{const t=e.target.closest('[data-v]');if(!t)return;brush=t.dataset.v;drawStudio()});
 $('#hsUndo').addEventListener('click',()=>{if(hx.d&&hx.d.length){hx.d.pop();drawStudio()}});
 $('#hsClear').addEventListener('click',()=>{hx.d=[];drawStudio()});
 const bx=$('#hsBust'),pt=e=>{const sv=bx.querySelector('svg'),m=sv.getScreenCTM();if(!m)return null;const q=new DOMPoint(e.clientX,e.clientY).matrixTransform(m.inverse());return[+q.x.toFixed(1),+q.y.toFixed(1)]};
 bx.addEventListener('pointerdown',e=>{if(!$('#hsDrawOn').checked)return;const p=pt(e);if(!p)return;drawing=true;bx.setPointerCapture(e.pointerId);hx.d=hx.d||[];cur={k:brush,c:hx.c,w:+$('#hsSize').value,p:[p]};hx.d.push(cur);e.preventDefault()});
 bx.addEventListener('pointermove',e=>{if(!drawing)return;const p=pt(e),l=cur.p[cur.p.length-1];if(p&&Math.hypot(p[0]-l[0],p[1]-l[1])>2.5){cur.p.push(p);if(cur.p.length%3===0)bx.innerHTML=bust(hx,'hs').svg}});
 const end=()=>{if(!drawing)return;drawing=false;if(cur&&cur.p.length<2)hx.d.pop();cur=null;drawStudio()};bx.addEventListener('pointerup',end);bx.addEventListener('pointercancel',end);
 $('#hsDrawOn').addEventListener('change',e=>{bx.classList.toggle('drawing',e.target.checked)});
 drawStudio()}

/* ================= BRAIDING GAME ================= */
const LV=[
 {k:'twist',name:'Two-strand twist',n:2,moves:10,step:['R','L',true],how:'Take the RIGHT strand over the LEFT one. Keep going. That twists the two strands around each other.',real:'In real hair, twist each strand a little to the right as you cross it to the left, so the twist holds.'},
 {k:'braid',name:'Three-strand braid',n:3,moves:12,cycle:[['R','M',true],['L','M',true]],how:'Right strand OVER the middle. Then left strand OVER the middle. Repeat.',real:'Hold one strand in each hand and the middle one with your fingers. Keep it snug, not tight.'},
 {k:'french',name:'French braid',n:3,moves:12,add:true,cycle:[['R','M',true],['L','M',true]],how:'Before each cross, sweep a little new hair into the outside strand. Then cross it OVER the middle.',real:'Start at the top of the head with a small section. Add hair from the side each time you cross.'},
 {k:'dutch',name:'Dutch braid',n:3,moves:12,add:true,cycle:[['R','M',false],['L','M',false]],how:'Same as French, but each strand goes UNDER the middle. The braid pops up on top.',real:'Dutch braids are also called inside-out or reverse French braids.'},
 {k:'cornrow',name:'Cornrow',n:3,moves:14,add:true,cycle:[['R','M',false],['L','M',false]],how:'An underhand braid close to the scalp. Add a little hair with every cross.',real:'Part a straight row first. Small, even sections make neat rows. Gentle tension only.'},
 {k:'fish',name:'Fishtail',n:2,moves:14,fish:true,cycle:[['R','L',true],['L','R',true]],how:'Take a thin piece from the OUTSIDE of one half and cross it over to the other half. Switch sides.',real:'Thinner pieces make a finer fishtail. It takes longer, but looks amazing.'},
 {k:'coil',name:'Comb coil (starting locs)',n:1,moves:6,coil:true,how:'Draw circles on the strand, like twirling a comb. Each circle makes a coil.',real:'Comb coils are one way to start locs. Locs form over months as the coils lock together.'},
 {k:'bantu',name:'Bantu knot',n:1,moves:8,coil:true,knot:true,how:'Draw circles to twist the strand. Then keep circling to wrap it around itself into a knot.',real:'Twist the section, then wrap it around its base and tuck the end in.'},
 {k:'head',name:'Braid a whole head',n:3,moves:8,add:true,head:true,cycle:[['R','M',false],['L','M',false]],how:'Tap a row, then braid it with underhand crosses. Fill every row on the head!',real:'Braiders often work from the front hairline to the back. Take breaks. Ask before touching anyone\'s hair.'}];
const SC=['#E5484D','#2F72D6','#F5C02B'];
let G={lv:0,done:0,slot:null,ord:null,lobes:[],add:false,row:-1,rows:[],ang:0,last:null,phase:0,yarn:true};
const cfg=()=>LV[G.lv];
function moveNow(){const L=cfg();if(L.coil)return null;if(L.step)return L.step;return L.cycle[G.done%L.cycle.length]}
const SX={1:{M:180},2:{L:140,R:220},3:{L:115,M:180,R:245}};
function resetLevel(keepHead){const L=cfg();G.done=0;G.lobes=[];G.ang=0;G.last=null;G.phase=0;G.add=!!L.add;G.anim=null;
 G.ord=L.n===3?{L:0,M:1,R:2}:L.n===2?{L:0,R:1}:{M:0};if(L.head&&!keepHead){G.rows=[0,0,0,0,0];G.row=-1}drawGame()}
function hairCol(i){return G.yarn?SC[i%3]:['#2a1a12','#3b2417','#4a2e1c'][i%3]}
function gameSVG(){const L=cfg();if(L.head&&G.row<0)return headSVG();
 const top=70,ly=17,n=G.lobes.length,by=top+n*ly,end=420,X=SX[L.n];let o=`<rect width="360" height="460" rx="18" fill="#1E1B2E"/>`;
 o+=`<path d="M40,0 Q180,90 320,0Z" fill="${G.yarn?'#efe6d6':'#3b2417'}" opacity=".9"/><text x="180" y="22" text-anchor="middle" fill="${G.yarn?'#7a6a5a':'#e9dccb'}" font-size="12" font-family="system-ui">${G.yarn?'tape here':'scalp'}</text>`;
 if(L.coil){const c=hairCol(0),coils=G.done,x=180;o+=`<path d="M${x},${top-20} L${x},${end-60}" stroke="${sh(c,-.4)}" stroke-width="26" stroke-linecap="round"/><path d="M${x},${top-20} L${x},${end-60}" stroke="${c}" stroke-width="22" stroke-linecap="round"/>`;
  if(L.knot&&G.phase===1){for(let i=0;i<G.done-4;i++)o+=`<circle cx="${x}" cy="${top+30}" r="${24+i*9}" fill="none" stroke="${sh(c,-.3)}" stroke-width="13"/><circle cx="${x}" cy="${top+30}" r="${24+i*9}" fill="none" stroke="${c}" stroke-width="10"/>`}
  else for(let i=0;i<coils;i++){const y=top+i*50;o+=`<ellipse cx="${x}" cy="${y+20}" rx="22" ry="12" fill="none" stroke="${sh(c,-.45)}" stroke-width="5"/><ellipse cx="${x-3}" cy="${y+16}" rx="16" ry="7" fill="none" stroke="${sh(c,.35)}" stroke-width="2"/>`}
  o+=`<circle cx="${x}" cy="${end-60}" r="56" fill="none" stroke="#F5C02B" stroke-width="2" stroke-dasharray="6 6" opacity=".8" class="glow"/><text x="${x}" y="${end-4}" text-anchor="middle" fill="#fff" font-size="14" font-family="system-ui">Draw circles here</text>`;
  return o}
 /* finished braid */
 const kind=L.fish?'fish':L.k==='twist'?'twist':'braid';
 for(let i=0;i<n;i++){const y=top+i*ly,c=G.lobes[i].c,side=G.lobes[i].s,rot=kind==='twist'?38:kind==='fish'?side*55:side*32,cx=180+(kind==='twist'?0:side*(kind==='fish'?6:5));
  o+=`<ellipse cx="${cx}" cy="${y+ly/2}" rx="${kind==='fish'?17:15}" ry="${kind==='fish'?6:10}" transform="rotate(${90+rot} ${cx} ${y+ly/2})" fill="${c}" stroke="${sh(c,-.45)}" stroke-width="1.2"/>`;if(L.k==='dutch'||L.k==='cornrow'||L.k==='head')o+=`<ellipse cx="${cx-2}" cy="${y+ly/2-2}" rx="4" ry="2" fill="#fff" opacity=".35"/>`}
 /* hanging strands */
 const mv=moveNow(),slots=Object.keys(G.ord);
 const strand=(slot,hl,dx,dy)=>{const i=G.ord[slot],c=hairCol(i),x=X[slot]+(dx||0),y=end+(dy||0);const w=L.fish?20:16;
  return`<g class="strand${hl?' glow':''}" data-slot="${slot}"><path d="M180,${by} C180,${by+50} ${x},${y-120} ${x},${y}" fill="none" stroke="${sh(c,-.45)}" stroke-width="${w+4}" stroke-linecap="round"/><path d="M180,${by} C180,${by+50} ${x},${y-120} ${x},${y}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>${hl?`<circle cx="${x}" cy="${y}" r="24" fill="none" stroke="#fff" stroke-width="3" class="pulse"/>`:''}<circle cx="${x}" cy="${y}" r="30" fill="transparent"/></g>`};
 const mover=mv&&!G.add?mv[0]:null;
 /* draw under-strands first so "under" moves look right */
 const order=slots.filter(s=>s!==mover);for(const s of order)o+=strand(s,false);
 if(mover){const d=G.drag;o+=strand(mover,true,d?d[0]:0,d?d[1]:0);if(!mv[2]&&d){const mid=mv[1];o+=`<g opacity=".95">${strand(mid,false)}</g>`}
  const tx=X[mv[1]];o+=`<path d="M${X[mover]},${end-40} Q${(X[mover]+tx)/2},${end-90} ${tx},${end-46}" fill="none" stroke="#fff" stroke-width="2" stroke-dasharray="5 6" marker-end="url(#rwArr)" opacity=".8"/>`}
 if(G.add){const sd=mv[0],x=sd==='R'?320:40;o+=`<g class="strand glow" data-add="1"><path d="M${x},20 Q${x},140 ${x+(sd==='R'?-10:10)},230" stroke="${sh(hairCol(5),-.4)}" stroke-width="12" fill="none" stroke-linecap="round"/><path d="M${x},20 Q${x},140 ${x+(sd==='R'?-10:10)},230" stroke="${hairCol(G.ord[sd])}" stroke-width="9" fill="none" stroke-linecap="round"/><circle cx="${x+(sd==='R'?-10:10)}" cy="230" r="22" fill="none" stroke="#fff" stroke-width="3" class="pulse"/><circle cx="${x+(sd==='R'?-10:10)}" cy="230" r="30" fill="transparent"/></g>`}
 return`<defs><marker id="rwArr" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,0 L10,5 L0,10z" fill="#fff"/></marker></defs>`+o}
function headSVG(){let o=`<rect width="360" height="460" rx="18" fill="#1E1B2E"/><ellipse cx="180" cy="230" rx="140" ry="170" fill="#9c6640"/><ellipse cx="180" cy="230" rx="132" ry="162" fill="#6e452a"/>`;
 for(let r=0;r<5;r++){const x=180+(r-2)*48,done=G.rows[r];o+=`<g class="hrow" data-row="${r}" style="cursor:pointer"><path d="M${x},${88+Math.abs(r-2)*16} Q${x+(r-2)*10},230 ${x+(r-2)*16},${380-Math.abs(r-2)*20}" fill="none" stroke="${done?'transparent':'#c9a27a'}" stroke-width="${done?1:3}" stroke-dasharray="${done?0:'2 6'}"/>`;
  if(done)o+=rope(curve([x,88+Math.abs(r-2)*16],[x+(r-2)*10,230],[x+(r-2)*16,380-Math.abs(r-2)*20],12),20,G.yarn?SC[r%3]:'#2a1a12','braid',false)+(G.beads?endOf(curve([x,88],[x,230],[x+(r-2)*16,380-Math.abs(r-2)*20],12),18,'beads','#E5484D',false,r):'');
  else o+=`<rect x="${x-24}" y="80" width="48" height="310" fill="transparent"/><text x="${x}" y="${238}" text-anchor="middle" fill="#fff" font-size="13" font-family="system-ui" transform="rotate(90 ${x} 238)">Tap to braid</text>`;o+='</g>'}
 if(G.rows.every(Boolean))o+=`<text x="180" y="440" text-anchor="middle" fill="#F5C02B" font-size="18" font-weight="700" font-family="system-ui">You braided the whole head!</text>`;return o}
function drawGame(){const svg=$('#bgStage');if(!svg)return;const L=cfg();svg.innerHTML=gameSVG();
 $('#bgHow').textContent=L.head&&G.row<0?'Tap a row on the head to braid it. Rows you finish show up on the head.':G.add?'Add hair first: drag the glowing new section into the outside strand (or tap it).':L.how;
 $('#bgReal').textContent=L.real;const total=L.moves;$('#bgProg').style.width=Math.min(100,G.done/total*100)+'%';
 $('#bgCount').textContent=L.head&&G.row<0?`${G.rows.filter(Boolean).length} of 5 rows`:`${Math.min(G.done,total)} of ${total}`;
 $$('#bgLevels button').forEach((x,i)=>x.setAttribute('aria-pressed',String(i===G.lv)));
 const best=JSON.parse(localStorage.getItem('bricolore-braid')||'{}');$$('#bgLevels button').forEach((x,i)=>x.classList.toggle('won',!!best[LV[i].k]));
 $('#bgBeads').hidden=!(L.head&&G.row<0&&G.rows.every(Boolean));$('#bgYarn').checked=G.yarn}
function win(){const L=cfg(),best=JSON.parse(localStorage.getItem('bricolore-braid')||'{}');
 if(L.head&&G.row>=0){G.rows[G.row]=1;G.row=-1;G.done=0;G.lobes=[];drawGame();if(G.rows.every(Boolean)){best.head=1;keep('bricolore-braid',JSON.stringify(best));B.toast('Every row is braided! Add beads if you like.')}else B.toast('Row done! Pick the next row.');return}
 best[L.k]=1;keep('bricolore-braid',JSON.stringify(best));drawGame();B.say('You did it!',`${L.name}: done. ${L.real}`)}
function doMove(){const L=cfg(),mv=moveNow();if(!mv)return;if(G.add){G.add=false;G.drag=null;drawGame();return}
 const a=mv[0],m=mv[1];const ia=G.ord[a];if(!L.fish){G.ord[a]=G.ord[m];G.ord[m]=ia}G.lobes.push({c:hairCol(ia),s:a==='R'?1:-1});G.done++;G.drag=null;
 if(L.add)G.add=true;if(G.done>=L.moves){G.add=false;drawGame();win();return}drawGame()}
function setupGame(){const svg=$('#bgStage');if(!svg)return;
 $('#bgLevels').innerHTML=LV.map((l,i)=>`<button type="button" class="fchip" data-i="${i}" aria-pressed="false">${l.name}</button>`).join('');
 $('#bgLevels').addEventListener('click',e=>{const t=e.target.closest('[data-i]');if(!t)return;G.lv=+t.dataset.i;resetLevel()});
 $('#bgRestart').addEventListener('click',()=>resetLevel());$('#bgYarn').addEventListener('change',e=>{G.yarn=e.target.checked;drawGame()});
 $('#bgBeads').addEventListener('click',()=>{G.beads=!G.beads;drawGame()});
 const pt=e=>{const m=svg.getScreenCTM();if(!m)return[0,0];const q=new DOMPoint(e.clientX,e.clientY).matrixTransform(m.inverse());return[q.x,q.y]};
 let start=null;
 svg.addEventListener('pointerdown',e=>{const L=cfg(),p=pt(e);
  if(L.head&&G.row<0){const r=e.target.closest('.hrow');if(r&&!G.rows[+r.dataset.row]){G.row=+r.dataset.row;G.done=0;G.lobes=[];G.ord={L:0,M:1,R:2};G.add=true;drawGame()}return}
  if(L.coil){start=p;G.last=Math.atan2(p[1]-360,p[0]-180);svg.setPointerCapture(e.pointerId);e.preventDefault();return}
  const g=e.target.closest('.strand');if(!g){return}
  if(!g.classList.contains('glow')){g.classList.add('nope');setTimeout(()=>g.classList.remove('nope'),400);B.toast(G.add?'First add the glowing new hair':'Try the glowing strand');return}
  start=p;svg.setPointerCapture(e.pointerId);e.preventDefault()});
 svg.addEventListener('pointermove',e=>{if(!start)return;const L=cfg(),p=pt(e);
  if(L.coil){const a=Math.atan2(p[1]-360,p[0]-180);let d=a-G.last;if(d>Math.PI)d-=2*Math.PI;if(d<-Math.PI)d+=2*Math.PI;G.last=a;if(Math.hypot(p[0]-180,p[1]-360)>8)G.ang+=d;
   if(Math.abs(G.ang)>=Math.PI*2){G.ang=0;G.done++;if(L.knot&&G.done===5)G.phase=1;if(G.done>=L.moves){start=null;drawGame();win();return}drawGame();if(L.knot&&G.done===5)B.toast('Twisted! Now keep circling to wrap it into a knot.')}return}
  if(G.add)return;G.drag=[p[0]-start[0],p[1]-start[1]];$('#bgStage').innerHTML=gameSVG()});
 const up=e=>{if(!start)return;const L=cfg(),p=pt(e),d=Math.hypot(p[0]-start[0],p[1]-start[1]);start=null;if(L.coil)return;
  if(G.add){doMove();return}
  const mv=moveNow(),X=SX[L.n],tx=X[mv[1]]-X[mv[0]];
  /* a tap, or a drag that ends near the target, makes the move */
  if(d<10||Math.abs((G.drag?G.drag[0]:0)-tx)<45)doMove();else{G.drag=null;drawGame();B.toast('Almost! Bring it all the way across')}};
 /* The same moves without dragging, for a keyboard, Switch Control or VoiceOver (WCAG 2.5.7, 2.1.1) */
 $('#bgStep').addEventListener('click',()=>{const L=cfg();
  if(L.head&&G.row<0){const r=G.rows.findIndex(x=>!x);if(r<0)return;G.row=r;G.done=0;G.lobes=[];G.ord={L:0,M:1,R:2};G.add=true;drawGame();return}
  if(L.coil){G.ang=0;G.done++;if(L.knot&&G.done===5){G.phase=1;B.toast('Twisted! Now keep circling to wrap it into a knot.')}if(G.done>=L.moves){drawGame();win();return}drawGame();return}
  doMove()});
 svg.addEventListener('pointerup',up);svg.addEventListener('pointercancel',()=>{start=null;G.drag=null;drawGame()});
 resetLevel()}

addEventListener('DOMContentLoaded',()=>{});
setupStudio();setupGame();
window.addEventListener('hashchange',()=>{if(location.hash==='#hair')drawStudio()});
})();
