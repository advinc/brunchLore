/* BricoLore: String crafts tab (crochet, string games, friendship bracelets, knots).
   Pictures are drawn here as SVG. Ropes carry a height (z) so crossings show the right strand on top. */
(()=>{
const NS='http://www.w3.org/2000/svg',PAPER='#FFF8EC',INK='#2B2540';
const r1=v=>Math.round(v*10)/10;
/* Catmull-Rom sampling of [x,y,z] control points */
function sample(P,per=14){const out=[],n=P.length,g=i=>P[Math.max(0,Math.min(n-1,i))];
 for(let i=0;i<n-1;i++){const p0=g(i-1),p1=g(i),p2=g(i+1),p3=g(i+2);for(let k=0;k<per;k++){const t=k/per,t2=t*t,t3=t2*t;
  out.push([0,1,2].map(d=>.5*((2*p1[d])+(-p0[d]+p2[d])*t+(2*p0[d]-5*p1[d]+4*p2[d]-p3[d])*t2+(-p0[d]+3*p1[d]-3*p2[d]+p3[d])*t3)))}}
 out.push(P[n-1].slice());return out}
const pathOf=S=>'M'+S.map(p=>r1(p[0])+','+r1(p[1])).join('L');
function hit(a,b,c,d){const den=(b[0]-a[0])*(d[1]-c[1])-(b[1]-a[1])*(d[0]-c[0]);if(Math.abs(den)<1e-9)return null;
 const t=((c[0]-a[0])*(d[1]-c[1])-(c[1]-a[1])*(d[0]-c[0]))/den,u=((c[0]-a[0])*(b[1]-a[1])-(c[1]-a[1])*(b[0]-a[0]))/den;
 return t>=0&&t<1&&u>=0&&u<1?[t,u]:null}
/* ropes: [{S:[[x,y,z]..], c:color}] already sampled. Returns svg markup. */
function ropes(R,W,H,w=9,extra=''){const st=(S,col,cap)=>`<path d="${pathOf(S)}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="${cap}" stroke-linejoin="round"/>`;
 const one=(S,col,cap,halo)=>(halo?`<path d="${pathOf(S)}" fill="none" stroke="${PAPER}" stroke-width="${w+8}" stroke-linecap="butt"/>`:'')+
  `<path d="${pathOf(S)}" fill="none" stroke="${INK}" stroke-width="${w+3}" stroke-linecap="${cap}" stroke-linejoin="round"/>`+st(S,col,cap)+
  `<path d="${pathOf(S)}" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="${w*.28}" stroke-linecap="${cap}" stroke-linejoin="round" transform="translate(-1,-1)"/>`;
 let o=`<svg viewBox="0 0 ${W} ${H}" role="img" xmlns="${NS}"><rect width="${W}" height="${H}" rx="14" fill="${PAPER}"/>`+extra;
 for(const r of R)o+=one(r.S,r.c,'round');
 const L=w*2.1;
 for(let a=0;a<R.length;a++)for(let b=a;b<R.length;b++){const A=R[a].S,B=R[b].S;
  for(let i=0;i<A.length-1;i++)for(let j=(a===b?i+3:0);j<B.length-1;j++){const h=hit(A[i],A[i+1],B[j],B[j+1]);if(!h)continue;
   const za=A[i][2]+(A[i+1][2]-A[i][2])*h[0],zb=B[j][2]+(B[j+1][2]-B[j][2])*h[1];
   const[S,k]=za>=zb?[A,i]:[B,j],col=za>=zb?R[a].c:R[b].c;
   let lo=k,hi=k+1,d=0;while(lo>0&&d<L){d+=Math.hypot(S[lo][0]-S[lo-1][0],S[lo][1]-S[lo-1][1]);lo--}d=0;while(hi<S.length-1&&d<L){d+=Math.hypot(S[hi+1][0]-S[hi][0],S[hi+1][1]-S[hi][1]);hi++}
   o+=one(S.slice(lo,hi+1),col,'butt',true)}}
 return o+'</svg>'}
const ROPE='#E8731C',ROPE2='#2F72D6',ROPE3='#2A9259';
/* knot shapes */
function closedKnot(fx,fy,fz,cut,tailA,tailB,sc,cx,cy){const S=[],N=360,g=.42;
 for(let k=0;k<=N;k++){const t=cut+g+(2*Math.PI-2*g)*k/N;S.push([cx+sc*fx(t),cy-sc*fy(t),fz(t)])}
 const a=sample([tailA,S[0],S[8]],12).slice(0,12),b=sample([S[S.length-9],S[S.length-1],tailB],12).slice(13);
 return a.concat(S,b)}
function sqk(low){const red=sample([[10,58,1],[70,58,1],[140,58,1],[172,48,0],[180,26,-1],[205,16,0],[236,70,1],[205,124,0],[180,114,-1],[172,92,0],[140,82,low],[70,82,low],[10,82,low]],14);
 const blue=sample([[290,32,0],[200,32,0],[130,32,0],[95,40,0],[80,70,0],[95,100,0],[130,108,0],[200,108,0],[290,108,0]],14);
 return ropes([{S:blue,c:ROPE2},{S:red,c:ROPE}],300,140)}
const FIG={
 overhand(){const S=closedKnot(t=>Math.sin(t)+2*Math.sin(2*t),t=>Math.cos(t)-2*Math.cos(2*t),t=>-Math.sin(3*t),Math.PI,[20,150,0],[280,150,0],30,150,72);
  return ropes([{S,c:ROPE}],300,170)},
 square(){return sqk(1)},
 fourKnot(){const base=sample([[150,8,0],[150,80,0],[150,170,0]],10);
  const work=sample([[95,8,0],[108,45,0],[150,62,1],[190,70,1],[200,92,0],[180,108,-1],[150,108,-1],[124,100,0],[126,78,0.6],[142,62,.2],[150,52,-1],[176,40,0],[200,20,0]],14);
  return ropes([{S:base,c:ROPE2},{S:work,c:'#E5484D'}],300,180,7)+''}
};
/* crochet chart: ovals = chain, X = single crochet */
function chart(){const cols=8,rows=5,dx=30,dy=30,x0=48,y0=180;let o=`<svg viewBox="0 0 340 230" role="img" xmlns="${NS}"><rect width="340" height="230" rx="14" fill="${PAPER}"/>`;
 const ov=(x,y,rot=0)=>`<ellipse cx="${x}" cy="${y}" rx="11" ry="6" transform="rotate(${rot} ${x} ${y})" fill="none" stroke="#E8731C" stroke-width="3"/>`;
 for(let c=0;c<cols;c++)o+=ov(x0+c*dx,y0+16);o+=ov(x0+cols*dx,y0+16);
 for(let r=0;r<rows;r++){const y=y0-r*dy,ltr=r%2===1;for(let c=0;c<cols;c++){const x=x0+c*dx;o+=`<path d="M${x-8},${y-8}L${x+8},${y+8}M${x+8},${y-8}L${x-8},${y+8}" stroke="${['#E5484D','#2F72D6','#2A9259','#8E4EC6','#E8731C'][r]}" stroke-width="3.2" stroke-linecap="round"/>`}
  const tx=ltr?x0-dx*.9:x0+cols*dx,ty=y-dy*.5;if(r<rows-1)o+=ov(tx,ty,90);
  o+=`<text x="${ltr?x0+cols*dx+10:x0-26}" y="${y+5}" font-size="13" font-weight="800" fill="${INK}">${r+1}</text>`}
 o+=`<text x="${x0}" y="222" font-size="12" fill="${INK}">Chain 9. Row 1 starts in the 2nd chain from the hook.</text>`;
 return o+'</svg>'}
/* chain picture */
function chainPic(){let o=`<svg viewBox="0 0 330 90" role="img" xmlns="${NS}"><rect width="330" height="90" rx="14" fill="${PAPER}"/>`;
 for(let i=0;i<8;i++){const x=40+i*32;o+=`<ellipse cx="${x}" cy="45" rx="19" ry="11" fill="none" stroke="${INK}" stroke-width="7"/><ellipse cx="${x}" cy="45" rx="19" ry="11" fill="none" stroke="${i%2?'#E8731C':'#F5A65B'}" stroke-width="4"/>`}
 o+=`<path d="M300,10 L300,70 Q300,82 290,80 Q282,78 286,70" fill="none" stroke="#8a8f99" stroke-width="6" stroke-linecap="round"/>`;
 return o+'</svg>'}
/* ---------- friendship bracelet maker ---------- */
const FLOSS=[['#E5484D','red'],['#E8731C','orange'],['#F5C02B','yellow'],['#2A9259','green'],['#12A594','teal'],['#2F72D6','blue'],['#5B5BD6','indigo'],['#8E4EC6','purple'],['#D6409F','pink'],['#FFFFFF','white'],['#1E1B2E','black'],['#8D5B3C','brown']];
let pick=['#E5484D','#F5C02B','#2A9259','#2F72D6'],style='stripe';
function bracelet(){const rows=16,AC=17,AL=24,SH=12;let knots=[];
 if(style==='stripe'){let s=pick.slice();const n=s.length;for(let r=0;r<rows;r++){const m=s[0];for(let j=1;j<n;j++)knots.push([r*AL+j*SH,j*AC,m,1]);s=s.slice(1).concat([m])}}
 else{let s=pick.concat(pick.slice().reverse());const n=s.length,h=n/2;for(let r=0;r<rows;r++){const L=s[0],R=s[n-1];
  for(let j=1;j<h;j++){knots.push([r*AL+j*SH,j*AC,L,1]);knots.push([r*AL+j*SH,(n-j)*AC,R,-1])}
  knots.push([r*AL+h*SH,h*AC,L,0]);s=s.slice(1,h).concat([R,L],s.slice(h,n-1))}}
 const W=Math.max(...knots.map(k=>k[0]))+AL,H=Math.max(...knots.map(k=>k[1]))+AC;
 let o=`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Bracelet preview" xmlns="${NS}"><rect width="${W}" height="${H}" rx="12" fill="${PAPER}"/>`;
 for(const[x,y,c,d]of knots)o+=`<ellipse cx="${r1(x)}" cy="${r1(y)}" rx="12" ry="8" transform="rotate(${d*35} ${r1(x)} ${r1(y)})" fill="${c}" stroke="#1E1B2E" stroke-opacity=".55" stroke-width="1.3"/>`;
 return o+'</svg>'}
function drawBracelet(){const host=document.getElementById('brPrev');if(host)host.innerHTML=bracelet();
 const cs=document.getElementById('brCols');if(!cs)return;cs.innerHTML='';
 pick.forEach((c,i)=>{const w=document.createElement('div');w.className='brrow';const lab=document.createElement('span');lab.textContent='Strand '+(i+1)+(style==='chevron'?' (×2)':'');w.appendChild(lab);
  FLOSS.forEach(([hex,name])=>{const b=document.createElement('button');b.type='button';b.className='sw'+(hex===c?' on':'');b.style.background=hex;b.title=name;b.setAttribute('aria-label',name+' for strand '+(i+1));
   b.addEventListener('click',()=>{pick[i]=hex;drawBracelet()});w.appendChild(b)});cs.appendChild(w)});
 const n=style==='chevron'?8:4,msg=document.getElementById('brMsg');
 if(msg)msg.textContent=style==='chevron'?`Cut 8 strands, about 32 in (80 cm) each: two of each color. Lay them out mirrored: ${pick.map(h=>FLOSS.find(f=>f[0]===h)?.[1]).join(', ')}, then back again.`:`Cut ${n} strands, about 32 in (80 cm) each, one of each color.`}
function init(){document.querySelectorAll('#v-crafts .fig[data-fig]').forEach(f=>{const k=f.dataset.fig;f.innerHTML=k==='chart'?chart():k==='chain'?chainPic():FIG[k]?FIG[k]():'';if(f.hasAttribute('aria-label')){f.setAttribute('role','img');f.querySelectorAll('svg').forEach(s=>{s.setAttribute('aria-hidden','true');s.removeAttribute('role')})}});
 const sel=document.getElementById('brStyle');if(sel)sel.addEventListener('change',()=>{style=sel.value;drawBracelet()});drawBracelet();
 document.querySelectorAll('#v-crafts a[href^="https://"]').forEach(a=>{a.target='_blank';a.rel='noopener'})}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
