/* BricoLore: pattern grid maker for Rugs (latch hook / cross-stitch chart) and Clay (tile painter).
   Tap or drag to paint squares. Mirror mode copies each square to the matching corners, like real carpets and tiles. */
(()=>{const $=s=>document.querySelector(s);
const DYES={rug:[['#9E2B25','Madder red'],['#1F3A68','Indigo blue'],['#E0B341','Weld yellow'],['#F3EAD7','Undyed ivory'],['#5A3B26','Walnut brown'],['#2E6B4F','Green'],['#1C1A1A','Black wool'],['#C96A3B','Rust orange']],
 tile:[['#1F5FA8','Cobalt blue'],['#3BA7B8','Turquoise'],['#C0392B','Iznik red'],['#2E7D4F','Green'],['#F4F0E6','White glaze'],['#E3A82B','Amber'],['#1C1A1A','Black line'],['#7A4BA0','Manganese purple']]};
const PRE={rug:{
 'Medallion (Iran)':(x,y,n)=>{const c=(n-1)/2,d=Math.abs(x-c)+Math.abs(y-c);if(x===0||y===0||x===n-1||y===n-1)return 1;if(x===1||y===1||x===n-2||y===n-2)return 3;if(d<2)return 2;if(d<4)return 3;if(d<5)return 1;if((x===2||x===n-3)&&(y===2||y===n-3))return 1;return 0},
 'Gul (Turkmen)':(x,y,n)=>{if(x===0||y===0||x===n-1||y===n-1)return 4;const s=Math.floor(n/2),gx=x%s,gy=y%s,c=s/2-.5,d=Math.abs(gx-c)+Math.abs(gy-c);return d<1.5?3:d<3?1:d<4?6:0},
 'Diamonds (Morocco)':(x,y,n)=>{const v=(x+y)%6,w=(x-y+60)%6;return (v===0||w===0)?6:3},
 'Stripes (kilim)':(x,y,n)=>[0,0,3,1,2,1,3,0][y%8]}, tile:{
 'Star (Morocco)':(x,y,n)=>{const c=(n-1)/2,dx=Math.abs(x-c),dy=Math.abs(y-c);if(dx+dy<3||Math.max(dx,dy)<2)return 5;if(dx+dy<5)return 0;if(Math.max(dx,dy)<5)return 1;return 4},
 'Tulip (Iznik)':(x,y,n)=>{const c=(n-1)/2,dx=Math.abs(x-c);if(x===0||y===0||x===n-1||y===n-1)return 0;if(dx<1&&y>2&&y<n-2)return 3;if(y>=2&&y<=5&&dx<2.5)return 2;if(y>=6&&y<=8&&dx>=1&&dx<4&&(y-6)<(dx))return 3;return 4},
 'Blue and white (China, Delft)':(x,y,n)=>{const c=(n-1)/2,r=Math.hypot(x-c,y-c);return r<2?0:r<3?4:r<4?0:(x+y)%3===0&&r<6?0:4},
 'Plain glaze':()=>4}};
function maker(kind,host){const N=kind==='rug'?16:12,pal=DYES[kind];let g=new Array(N*N).fill(kind==='rug'?3:4),cur=0,mir=2,down=false,last=-1;
 host.innerHTML=`<div class="gm-pal" role="radiogroup" aria-label="Colors">${pal.map(([h,n],i)=>`<button class="gm-sw" role="radio" aria-checked="${i===0}" aria-label="${n}" title="${n}" style="background:${h}" data-i="${i}"></button>`).join('')}</div>
 <p class="small gm-cur">Color: <b>${pal[0][1]}</b></p>
 <div class="chips gm-mir"><button class="fchip" data-m="2" aria-pressed="true">Mirror 4 ways</button><button class="fchip" data-m="1" aria-pressed="false">Mirror left and right</button><button class="fchip" data-m="0" aria-pressed="false">No mirror</button></div>
 <div class="gm-grid" style="--n:${N}" role="application" tabindex="0" aria-roledescription="drawing grid" aria-label="Pattern grid, ${N} by ${N} squares. Arrow keys move, Space paints."></div>
 <div class="chips gm-pre">${Object.keys(PRE[kind]).map(k=>`<button class="fchip" data-p="${k}">${k}</button>`).join('')}<button class="fchip" data-p="">Clear</button></div>
 <div class="row gm-act"><button class="btn gm-save">Save chart</button><span class="small gm-count"></span></div>`;
 const grid=host.querySelector('.gm-grid');grid.innerHTML=Array.from({length:N*N},(_,i)=>`<i data-i="${i}"></i>`).join('');const cells=[...grid.children];
 const draw=()=>{cells.forEach((c,i)=>c.style.background=pal[g[i]][0]);const cnt={};g.forEach(v=>cnt[v]=(cnt[v]||0)+1);
  host.querySelector('.gm-count').textContent=kind==='rug'?Object.keys(cnt).map(v=>`${pal[v][1]}: ${cnt[v]}`).join(' · ')+' (yarn pieces for latch hook)':''};
 const line=i=>{if(last<0){paint(i);last=i;return}const x0=last%N,y0=(last/N)|0,x1=i%N,y1=(i/N)|0,n=Math.max(Math.abs(x1-x0),Math.abs(y1-y0),1);for(let k=1;k<=n;k++)paint(Math.round(y0+(y1-y0)*k/n)*N+Math.round(x0+(x1-x0)*k/n));last=i};
 const paint=i=>{const x=i%N,y=(i/N)|0,pts=[[x,y]];if(mir>=1)pts.push([N-1-x,y]);if(mir>=2)pts.push([x,N-1-y],[N-1-x,N-1-y]);pts.forEach(([a,b])=>g[b*N+a]=cur);draw()};
 const hit=e=>{const t=document.elementFromPoint(e.clientX,e.clientY);return t&&t.parentNode===grid?+t.dataset.i:-1};
 grid.addEventListener('pointerdown',e=>{e.preventDefault();down=true;grid.setPointerCapture?.(e.pointerId);last=-1;const i=hit(e);if(i>=0)line(i)});
 grid.addEventListener('pointermove',e=>{if(!down)return;const i=hit(e);if(i>=0&&i!==last)line(i)});
 addEventListener('pointerup',()=>{down=false;last=-1});
 /* Keyboard and switch use (WCAG 2.1.1): arrows move a square cursor, Space or Enter paints it */
 let kc=0;const kshow=()=>{cells.forEach((c,i)=>c.classList.toggle('kc',i===kc));const m=host.querySelector('.gm-say');if(m)m.textContent=`Row ${((kc/N)|0)+1}, column ${kc%N+1}: ${pal[g[kc]][1]}`};
 grid.addEventListener('focus',kshow);grid.addEventListener('blur',()=>cells[kc]&&cells[kc].classList.remove('kc'));
 grid.addEventListener('keydown',e=>{const x=kc%N,y=(kc/N)|0,mv={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
  if(mv){e.preventDefault();kc=Math.max(0,Math.min(N-1,y+mv[1]))*N+Math.max(0,Math.min(N-1,x+mv[0]));kshow()}
  else if(e.key===' '||e.key==='Enter'){e.preventDefault();paint(kc);kshow()}});
 grid.insertAdjacentHTML('afterend','<p class="small gm-say sr-only" aria-live="polite"></p>');
 host.querySelector('.gm-pal').addEventListener('click',e=>{const b=e.target.closest('.gm-sw');if(!b)return;cur=+b.dataset.i;host.querySelectorAll('.gm-sw').forEach(s=>s.setAttribute('aria-checked',s===b));host.querySelector('.gm-cur b').textContent=pal[cur][1]});
 host.querySelector('.gm-mir').addEventListener('click',e=>{const b=e.target.closest('[data-m]');if(!b)return;mir=+b.dataset.m;host.querySelectorAll('.gm-mir .fchip').forEach(s=>s.setAttribute('aria-pressed',s===b))});
 host.querySelector('.gm-pre').addEventListener('click',e=>{const b=e.target.closest('[data-p]');if(!b)return;const f=PRE[kind][b.dataset.p];g=g.map((_,i)=>f?f(i%N,(i/N)|0,N):(kind==='rug'?3:4));draw()});
 host.querySelector('.gm-save').addEventListener('click',()=>{const S=40,M=30,K=kind==='rug'?30:0,used=[...new Set(g)],cv=document.createElement('canvas');cv.width=N*S+M*2;cv.height=N*S+M*2+(used.length*K)+20;const x=cv.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,cv.width,cv.height);
  g.forEach((v,i)=>{x.fillStyle=pal[v][0];x.fillRect(M+(i%N)*S,M+((i/N)|0)*S,S,S)});x.strokeStyle='rgba(0,0,0,.35)';x.lineWidth=1;for(let k=0;k<=N;k++){x.beginPath();x.moveTo(M+k*S,M);x.lineTo(M+k*S,M+N*S);x.stroke();x.beginPath();x.moveTo(M,M+k*S);x.lineTo(M+N*S,M+k*S);x.stroke()}
  x.font='16px sans-serif';x.fillStyle='#222';if(K){used.forEach((v,j)=>{const yy=M+N*S+20+j*K;x.fillStyle=pal[v][0];x.fillRect(M,yy,22,22);x.strokeRect(M,yy,22,22);x.fillStyle='#222';x.fillText(`${pal[v][1]}: ${g.filter(q=>q===v).length} squares`,M+32,yy+17)})}
  cv.toBlob(b=>window.BRI&&window.BRI.saveFile(kind==='rug'?'bricolore-rug-chart.png':'bricolore-tile.png',b),'image/png')});
 draw()}
function init(){const r=$('#rugMaker'),t=$('#tileMaker');if(r&&!r.dataset.ok){r.dataset.ok=1;maker('rug',r)}if(t&&!t.dataset.ok){t.dataset.ok=1;maker('tile',t)}}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
window.GRIDMAKER={init};})();
/* Pot designer: pick a shape, clay or glaze color, a pattern band and handles. Saves a picture. */
(()=>{const $=s=>document.querySelector(s);
const SH={ // profile: [height fraction from top 0..1, half-width px]; neck to foot
 'Vase':[[0,34],[.08,30],[.25,26],[.5,70],[.75,74],[.92,50],[1,40]],
 'Bowl':[[.45,110],[.6,104],[.8,80],[.95,50],[1,46]],
 'Amphora (Greece, Rome)':[[0,26],[.15,24],[.25,40],[.45,78],[.7,64],[.9,22],[1,10]],
 'Matka water pot (India)':[[.1,34],[.17,30],[.22,46],[.5,100],[.8,86],[1,40]],
 'Olla (Pueblo)':[[.1,46],[.2,52],[.5,104],[.78,92],[1,46]],
 'Onggi jar (Korea)':[[.05,50],[.12,58],[.4,96],[.75,86],[1,62]],
 'Tagine (Morocco)':[[.15,6],[.25,10],[.35,22],[.6,70],[.8,112],[.83,118],[1,104]],
 'Mug':[[.15,58],[1,58]]};
const CLAY=[['#B5651D','Terracotta'],['#E8DCC4','Stoneware'],['#F6F4EE','Porcelain'],['#1F5FA8','Cobalt blue'],['#3BA7B8','Turquoise'],['#7FA88A','Celadon green'],['#1C1A1A','Black (San Ildefonso style)'],['#C0392B','Red']];
const PAT=['None','Stripes','Zigzag','Dots','Waves','Diamonds','Leaves'];
let s={sh:'Vase',c:0,p:'Zigzag',pc:6,band:.5,h:true};
function smooth(P){const o=[];for(let i=0;i<P.length-1;i++){const p0=P[i-1]||P[i],p1=P[i],p2=P[i+1],p3=P[i+2]||p2;for(let k=0;k<8;k++){const t=k/8,t2=t*t,t3=t2*t,f=(a,b,c,d)=>.5*(2*b+(-a+c)*t+(2*a-5*b+4*c-d)*t2+(-a+3*b-3*c+d)*t3);o.push([Math.max(4,f(p0[0],p1[0],p2[0],p3[0])),f(p0[1],p1[1],p2[1],p3[1])])}}o.push(P[P.length-1]);return o}
function svg(){const W=300,H=300,top=40,ht=220,cx=150,pf=SH[s.sh],cl=CLAY[s.c][0],pc=CLAY[s.pc][0];
 const raw=pf.map(([t,w])=>[w,top+t*ht]),pts=s.sh==='Mug'?raw:smooth(raw);const L=pts.map(([w,y])=>`${cx-w},${y}`),R=pts.slice().reverse().map(([w,y])=>`${cx+w},${y}`);
 const body=`M${L.join(' L')} L${R.join(' L')} Z`;const y0=pts[0][1],yb=pts[pts.length-1][1];const by=y0+(yb-y0)*s.band,bh=22,id='pc'+Math.random().toString(36).slice(2,7);
 let pat='';const xs=[];for(let x=20;x<=280;x+=20)xs.push(x);
 if(s.p==='Stripes')pat=`<rect x="0" y="${by-bh/2}" width="300" height="5" fill="${pc}"/><rect x="0" y="${by+bh/2-5}" width="300" height="5" fill="${pc}"/><rect x="0" y="${by-2}" width="300" height="4" fill="${pc}"/>`;
 if(s.p==='Zigzag')pat=`<polyline fill="none" stroke="${pc}" stroke-width="4" points="${xs.map((x,i)=>`${x},${by+(i%2?-bh/2:bh/2)}`).join(' ')}"/>`;
 if(s.p==='Dots')pat=xs.map(x=>`<circle cx="${x}" cy="${by}" r="5" fill="${pc}"/>`).join('');
 if(s.p==='Waves')pat=`<path fill="none" stroke="${pc}" stroke-width="4" d="M0 ${by} ${xs.map(x=>`Q${x-10} ${by-bh/2} ${x} ${by} T${x+10} ${by}`).join(' ')}"/>`;
 if(s.p==='Diamonds')pat=xs.map(x=>`<path d="M${x} ${by-bh/2}L${x+9} ${by}L${x} ${by+bh/2}L${x-9} ${by}Z" fill="${pc}"/>`).join('');
 if(s.p==='Leaves')pat=xs.map((x,i)=>`<ellipse cx="${x}" cy="${by}" rx="8" ry="4" transform="rotate(${i%2?35:-35} ${x} ${by})" fill="${pc}"/>`).join('')+`<line x1="0" y1="${by}" x2="300" y2="${by}" stroke="${pc}" stroke-width="2"/>`;
 const ws=pts.map(p=>p[0]),wm=Math.max(...ws),ym=pts[ws.indexOf(wm)][1];
 let hd='';if(s.h){if(s.sh==='Mug')hd=`<path d="M${cx+58} ${top+.35*ht} q55 10 0 ${.45*ht}" fill="none" stroke="${cl}" stroke-width="14"/>`;
  else if(s.sh==='Tagine (Morocco)')hd=`<circle cx="${cx}" cy="${y0-6}" r="12" fill="${cl}"/>`;
  else{const wAt=y=>{for(let i=1;i<pts.length;i++){const[a,ya]=pts[i-1],[b,yb2]=pts[i];if(y<=yb2){const t=yb2===ya?0:(y-ya)/(yb2-ya);return a+(b-a)*t}}return pts[pts.length-1][0]};
   const y1=y0+Math.max(6,(ym-y0)*.15),y2=y0+(ym-y0)*.85,w1=wAt(y1)-3,w2=wAt(y2)-3,out=Math.max(w1,w2)+26,mid1=y1+(y2-y1)*.1,mid2=y1+(y2-y1)*.7;
   if(ym-y0<20){const yb0=y0+10;hd=[-1,1].map(d=>`<path d="M${cx+d*(wAt(yb0)-3)} ${yb0} C${cx+d*(wAt(yb0)+26)} ${yb0-6} ${cx+d*(wAt(yb0+18)+26)} ${yb0+24} ${cx+d*(wAt(yb0+22)-3)} ${yb0+22}" fill="none" stroke="${cl}" stroke-width="9" stroke-linecap="round"/>`).join('')}
   else hd=[-1,1].map(d=>`<path d="M${cx+d*w1} ${y1} C${cx+d*out} ${mid1} ${cx+d*out} ${mid2} ${cx+d*w2} ${y2}" fill="none" stroke="${cl}" stroke-width="10" stroke-linecap="round"/>`).join('')}}
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><defs><clipPath id="${id}"><path d="${body}"/></clipPath><linearGradient id="${id}g" x1="0" x2="1"><stop offset="0" stop-color="#000" stop-opacity=".28"/><stop offset=".35" stop-color="#fff" stop-opacity=".22"/><stop offset=".7" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".35"/></linearGradient></defs>
 <ellipse cx="${cx}" cy="${yb+6}" rx="${Math.max(60,wm*.9)}" ry="8" fill="#000" opacity=".15"/>${hd}<path d="${body}" fill="${cl}"/><g clip-path="url(#${id})">${pat}<rect width="300" height="300" fill="url(#${id}g)"/></g>
 <ellipse cx="${cx}" cy="${y0}" rx="${pts[0][0]}" ry="${Math.max(3,pts[0][0]*.18)}" fill="#000" opacity=".35"/></svg>`}
function ui(host){const ch=(k,arr,lab)=>`<p class="small"><b>${lab}</b></p><div class="chips" data-k="${k}">${arr.map((v,i)=>`<button class="fchip" data-v="${k==='sh'||k==='p'?v:i}" aria-pressed="${String(s[k])===String(k==='sh'||k==='p'?v:i)}">${Array.isArray(v)?v[1]:v}</button>`).join('')}</div>`;
 host.innerHTML=`<div class="potview" role="img" aria-label="Your pot"></div>${ch('sh',Object.keys(SH),'Shape')}${ch('c',CLAY,'Clay or glaze')}${ch('p',PAT,'Pattern band')}${ch('pc',CLAY,'Pattern color')}
 <p class="small"><b>Band height</b> <input type="range" min="0.15" max="0.85" step="0.05" value="${s.band}" class="potband" aria-label="Pattern band height"></p>
 <label class="small"><input type="checkbox" class="poth" ${s.h?'checked':''}> Handles or knob</label>
 <div class="row"><button class="btn potsave">Save picture</button></div>`;
 const v=host.querySelector('.potview'),draw=()=>{v.innerHTML=svg()};
 host.addEventListener('click',e=>{const b=e.target.closest('[data-v]');if(!b)return;const k=b.parentNode.dataset.k;s[k]=(k==='sh'||k==='p')?b.dataset.v:+b.dataset.v;b.parentNode.querySelectorAll('.fchip').forEach(q=>q.setAttribute('aria-pressed',q===b));draw()});
 host.querySelector('.potband').addEventListener('input',e=>{s.band=+e.target.value;draw()});
 host.querySelector('.poth').addEventListener('change',e=>{s.h=e.target.checked;draw()});
 host.querySelector('.potsave').addEventListener('click',()=>{const img=new Image(),u=URL.createObjectURL(new Blob([svg()],{type:'image/svg+xml'}));img.onload=()=>{const c=document.createElement('canvas');c.width=c.height=900;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,900,900);x.drawImage(img,0,0,900,900);URL.revokeObjectURL(u);c.toBlob(b=>window.BRI&&window.BRI.saveFile('bricolore-pot.png',b),'image/png')};img.src=u});
 draw()}
function init(){const h=$('#potMaker');if(h&&!h.dataset.ok){h.dataset.ok=1;ui(h)}}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();})();
