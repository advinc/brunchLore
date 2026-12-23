/* BricoLore: Home covers. Photo -> sizes -> style -> fabric amount, cut list, steps, embroidery, one printer-ready PDF. */
(()=>{
const $=s=>document.querySelector(s),NS='http://www.w3.org/2000/svg',INK='#1E1B2E';
const f1=v=>Math.round(v*10)/10;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/* ---------- what can be covered ---------- */
const ITEMS={
 seat:{label:'Chair seat cushion',dims:['w','d','t'],def:{w:16,d:16,t:2},shapes:['square','rounded','trapezoid'],styles:['elastic','elasticTies']},
 back:{label:'Chair back cover',dims:['w','h','t'],def:{w:17,h:14,t:1},shapes:['square'],styles:['hood']},
 bench:{label:'Bench cushion',dims:['w','d','t'],def:{w:40,d:14,t:2},shapes:['square','rounded'],styles:['elastic','elasticTies']},
 stool:{label:'Round stool or ottoman',dims:['dia','t'],def:{dia:14,t:2},shapes:['round'],styles:['elastic']},
 pillow:{label:'Throw pillow',dims:['w','h'],def:{w:18,h:18},shapes:['square'],styles:['envelope']},
 bin:{label:'Storage cube cover',dims:['w','h','t'],def:{w:13,h:13,t:13},shapes:['square'],styles:['hood']}};
const DIMN={w:'Width (side to side)',d:'Depth (front to back)',t:'Thickness',h:'Height',dia:'Across (diameter)'};
const DIMH={seat:{t:'How thick the cushion is.'},back:{h:'How far down the cover should hang, from the top.',t:'How thick the chair back is at the top.'},stool:{t:'How far down the sides the cover should go.'},bin:{w:'Width of the cube',h:'Height of the cube',t:'Depth of the cube'}};
const SHAPES={square:'Square or rectangle',rounded:'Rounded front (D shape)',trapezoid:'Wider at the front',round:'Round'};
const STYLES={elastic:'Elastic fitted (slips on like a shower cap)',elasticTies:'Elastic fitted, plus ties for chair posts',hood:'Slip-over hood (one folded piece)',envelope:'Envelope back (no zipper)'};
/* ---------- geometry ---------- */
function topShape(sh,w,d){if(sh==='round'){const r=w/2,P=[];for(let i=0;i<64;i++){const a=i/64*Math.PI*2;P.push([r+r*Math.cos(a),r+r*Math.sin(a)])}return P}
 if(sh==='trapezoid'){const k=w*.1;return[[k,0],[w-k,0],[w,d],[0,d]]}
 if(sh==='rounded'){const P=[[0,0],[w,0]],r=Math.min(w/2,d*.45);P.push([w,d-r]);for(let i=1;i<16;i++){const a=i/16*Math.PI/2;P.push([w-r+r*Math.cos(a),d-r+r*Math.sin(a)])}P.push([w-r,d],[r,d]);for(let i=1;i<16;i++){const a=Math.PI/2+i/16*Math.PI/2;P.push([r+r*Math.cos(a),d-r+r*Math.sin(a)])}P.push([0,d-r]);return P}
 return[[0,0],[w,0],[w,d],[0,d]]}
function hull(P){P=P.slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]);const cr=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]),lo=[],up=[];
 for(const p of P){while(lo.length>1&&cr(lo[lo.length-2],lo[lo.length-1],p)<=0)lo.pop();lo.push(p)}for(const p of P.slice().reverse()){while(up.length>1&&cr(up[up.length-2],up[up.length-1],p)<=0)up.pop();up.push(p)}return lo.slice(0,-1).concat(up.slice(0,-1))}
function offset(P,e){const Q=[];for(const p of P)for(let i=0;i<24;i++){const a=i/24*Math.PI*2;Q.push([p[0]+e*Math.cos(a),p[1]+e*Math.sin(a)])}const H=hull(Q),x0=Math.min(...H.map(p=>p[0])),y0=Math.min(...H.map(p=>p[1]));return H.map(p=>[p[0]-x0,p[1]-y0])}
const per=P=>P.reduce((s,p,i)=>s+Math.hypot(P[(i+1)%P.length][0]-p[0],P[(i+1)%P.length][1]-p[1]),0);
const bb=P=>[Math.max(...P.map(p=>p[0]))-Math.min(...P.map(p=>p[0])),Math.max(...P.map(p=>p[1]))-Math.min(...P.map(p=>p[1]))];
/* ---------- the plan ---------- */
function plan(o){const{item,shape,style,n}=o,m=o.m,pieces=[],steps=[],shop=[],C=1.25;let el=0;
 if(item==='seat'||item==='bench'||item==='stool'){const w=item==='stool'?m.dia:m.w,d=item==='stool'?m.dia:m.d,t=m.t,U=Math.min(2,Math.max(1,.12*Math.min(w,d))),top=topShape(item==='stool'?'round':shape,w,d),cut=offset(top,t+U+C);
  pieces.push({name:'Cover',cut,count:n,note:'Corners are rounded so the edge can wrap under.',rect:false});
  el=Math.max(8,Math.round((per(top)-8*U)*.8+1));
  shop.push([`Elastic, 1/4 in or 3/8 in wide`,`${fmtL(el*n,o.u)} (${fmtL(el,o.u)} for each cover)`]);
  if(style==='elasticTies'){pieces.push({name:'Tie',cut:[[0,0],[2,0],[2,15],[0,15]],count:4*n,note:'Optional: 4 for each cover, for the back chair posts.',rect:true});shop.push(['Safety pin','to thread the elastic'])}
  else shop.push(['Safety pin','to thread the elastic']);
  steps.push('Pre-wash and dry the fabric so the covers won\'t shrink later.',
   'Lay the old cushion on the wrong side of the fabric. Chalk around it, then chalk a second line '+fmtL(t+U+C,o.u)+' outside the first, with rounded corners. Or pin on the printed template. Cut on the outer line.',
   'Casing: fold the edge under 1/4 in and press, then fold under 1 in more and press. Pin as you go; the curves will ripple a little, that\'s fine.',
   'Sew close to the inner fold all the way around, leaving a 2 in gap to thread the elastic.',
   'Pin a safety pin to one end of the elastic. Feed it through the casing and out the gap. Don\'t let the tail slip in.',
   'Put the cover on the cushion, pull the elastic snug, and overlap the ends 1 in. Zigzag the ends together, then sew the gap closed.',
   ...(style==='elasticTies'?['Ties: fold each strip in half the long way, then fold both raw edges into the middle, and stitch along the open edge. Sew two ties at each back corner, over the casing.']:[]),
   'Slip it on. Pull the gathers evenly so no one can tell it\'s a cover.')}
 if(item==='back'||item==='bin'){const w=item==='bin'?m.w:m.w,t=m.t,h=item==='bin'?m.h:m.h,W=w+t+1,L=item==='bin'?2*h+t+3:2*h+t+3;
  pieces.push({name:item==='bin'?'Cover body':'Hood',cut:[[0,0],[W,0],[W,L],[0,L]],count:n,note:`Fold in half the short way to find the top.`,rect:true});
  if(item==='bin')pieces.push({name:'Side panel',cut:[[0,0],[t+1,0],[t+1,h+1.5],[0,h+1.5]],count:2*n,note:'2 for each cover.',rect:true});
  steps.push('Pre-wash and dry the fabric.','Cut the pieces from the cut list. Rectangles don\'t need a template: measure and chalk straight onto the fabric.',
   item==='bin'?'Sew a side panel to each long edge of the body, right sides together, with a 1/2 in seam. Start 1/2 in from the top of each panel.':'Fold the hood in half the short way, right sides together. Sew both sides with a 1/2 in seam.',
   item==='bin'?'Turn right side out and slip over the cube.':'Box the top corners: flatten each top corner into a triangle, measure '+fmtL(t,o.u)+' across, sew straight across, and trim. This makes room for the thickness of the chair back.',
   'Hem the bottom: fold up 1/4 in, then 1 in, press and sew.','Turn right side out and slide it over the chair back.')}
 if(item==='pillow'){const w=m.w,h=m.h;pieces.push({name:'Front',cut:[[0,0],[w,0],[w,h],[0,h]],count:n,note:'Same size as the pillow form, for a plump fit.',rect:true});
  pieces.push({name:'Back',cut:[[0,0],[w,0],[w,h/2+4],[0,h/2+4]],count:2*n,note:'2 for each cover; they overlap.',rect:true});
  steps.push('Pre-wash and dry the fabric.','Cut the pieces. Rectangles don\'t need a template: measure and chalk straight onto the fabric.','On each back piece, fold one long edge under 1/2 in twice and sew. That\'s the finished opening.','Lay the front right side up. Lay the two backs on top, right sides down, hemmed edges overlapping in the middle.','Sew all the way around with a 1/2 in seam. Clip the corners.','Turn right side out through the opening, poke out the corners, and stuff in the pillow.')}
 if(o.emb!=='none')steps.push('Embroidery: trace the design onto the fabric before sewing (tape it to a sunny window with the fabric on top and use a washable marker). Stitch it in a hoop with backstitch or chain stitch.');
 // fabric layout on the bolt
 const FW=o.fw-1,list=[];for(const p of pieces){const[a,b]=bb(p.cut);for(let i=0;i<p.count;i++)list.push({p,a,b})}
 list.sort((x,y)=>Math.max(y.a,y.b)-Math.max(x.a,x.b));let x=0,y=0,rowH=0,tooWide=false;const pl=[];
 for(const it of list){let w=it.a,h=it.b;if(w>FW&&h<=FW)[w,h]=[h,w];else if(h<w&&h<=FW&&x+h<=FW&&x+w>FW)[w,h]=[h,w];if(w>FW)tooWide=true;
  if(x+w>FW){x=0;y+=rowH;rowH=0}pl.push({...it,x,y,w,h,rot:w!==it.a});x+=w+.5;rowH=Math.max(rowH,h+.5)}
 const len=y+rowH,yards=Math.ceil(len*1.1/36*8)/8;
 shop.unshift([`Fabric, ${o.fw} in wide`,`${yards} yd (${(yards*.9144).toFixed(2)} m), includes 10% for shrinking`]);
 shop.push(['Thread','all-purpose polyester, matching color']);
 if(o.emb!=='none')shop.push(['Embroidery floss','1 skein, plus a 6 in hoop and a needle']);
 return{pieces,steps,shop,el,len,yards,pl,FW,tooWide}}
let units='in';const fmtL=(v,u=units)=>u==='cm'?`${(v*2.54).toFixed(1)} cm`:`${(Math.round(v*8)/8).toString().replace(/\.(\d+)$/,m=>({'.125':' 1/8','.25':' 1/4','.375':' 3/8','.5':' 1/2','.625':' 5/8','.75':' 3/4','.875':' 7/8'}[m]||m))} in`;
/* ---------- embroidery designs (in a 0..100 box) ---------- */
const EMB={none:'No embroidery',monogram:'Monogram letter',sprig:'Flower sprig',heart:'Heart',star:'Star',rainbow:'Rainbow',wave:'Wave border'};
function embPaths(k){const P=[];const circ=(cx,cy,r,n=40)=>{const a=[];for(let i=0;i<=n;i++){const t=i/n*Math.PI*2;a.push([cx+r*Math.cos(t),cy+r*Math.sin(t)])}return a};
 const ell=(cx,cy,rx,ry,rot,n=30)=>{const a=[],c=Math.cos(rot),s=Math.sin(rot);for(let i=0;i<=n;i++){const t=i/n*Math.PI*2,x=rx*Math.cos(t),y=ry*Math.sin(t);a.push([cx+x*c-y*s,cy+x*s+y*c])}return a};
 if(k==='monogram'){P.push(circ(50,50,46),circ(50,50,41));for(let i=0;i<9;i++)for(const sd of[1,-1]){const a=Math.PI/2+sd*(Math.PI*(.12+.5*i/8)),r=46,cx=50+r*Math.cos(a),cy=50+r*Math.sin(a);P.push(ell(cx,cy,5,2.4,a+sd*Math.PI/2.6))}}
 if(k==='sprig'){const st=[];for(let i=0;i<=20;i++){const t=i/20;st.push([50+10*Math.sin(t*3),95-75*t])}P.push(st);
  for(const[t,s]of[[.25,-1],[.42,1],[.6,-1],[.75,1]]){const p=st[Math.round(t*20)];P.push(ell(p[0]+s*9,p[1]+2,9,4,s*-.5))}
  const top=st[20];for(let i=0;i<5;i++){const a=i/5*Math.PI*2-Math.PI/2;P.push(ell(top[0]+9*Math.cos(a),top[1]-6+9*Math.sin(a),7,4.5,a))}P.push(circ(top[0],top[1]-6,4))}
 if(k==='heart'){const a=[];for(let i=0;i<=60;i++){const t=i/60*Math.PI*2,x=16*Math.sin(t)**3,y=13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t);a.push([50+x*2.8,46-y*2.8])}P.push(a)}
 if(k==='star'){const a=[];for(let i=0;i<=10;i++){const r=i%2?19:46,t=-Math.PI/2+i/10*Math.PI*2;a.push([50+r*Math.cos(t),54+r*Math.sin(t)])}P.push(a)}
 if(k==='rainbow'){for(let j=0;j<5;j++){const r=46-j*7,a=[];for(let i=0;i<=30;i++){const t=Math.PI+i/30*Math.PI;a.push([50+r*Math.cos(t),78+r*Math.sin(t)])}P.push(a)}P.push(circ(14,80,6),circ(86,80,6))}
 if(k==='wave'){for(const yy of[40,60]){const a=[];for(let i=0;i<=80;i++){const x=i/80*100;a.push([x,yy+6*Math.sin(x/100*Math.PI*6)])}P.push(a)}}
 return P}
const embSVG=(k,x,y,s,col,letter)=>{let o=embPaths(k).map(p=>`<path d="M${p.map(q=>f1(x+q[0]*s/100)+','+f1(y+q[1]*s/100)).join('L')}" fill="none" stroke="${col}" stroke-width="${Math.max(1.2,s/45)}" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="${s/18} ${s/40}"/>`).join('');
 if(k==='monogram')o+=`<text x="${f1(x+s/2)}" y="${f1(y+s*.66)}" text-anchor="middle" font-family="Georgia,serif" font-size="${f1(s*.5)}" fill="none" stroke="${col}" stroke-width="${Math.max(1,s/60)}">${esc(letter||'A')}</text>`;return o};
/* ---------- preview ---------- */
const PRINTS={solid:'Solid',stripes:'Stripes',gingham:'Gingham',dots:'Dots',floral:'Little flowers',ticking:'Ticking'};
function printDef(id,p,c1,c2){if(p==='solid')return['',c1];let s='';
 if(p==='stripes')s=`<rect width="16" height="16" fill="${c1}"/><rect width="8" height="16" fill="${c2}"/>`;
 if(p==='ticking')s=`<rect width="16" height="16" fill="${c2}"/><rect x="2" width="2" height="16" fill="${c1}"/><rect x="6" width="1" height="16" fill="${c1}"/>`;
 if(p==='gingham')s=`<rect width="16" height="16" fill="#fff"/><rect width="8" height="16" fill="${c1}" opacity=".55"/><rect width="16" height="8" fill="${c1}" opacity=".55"/>`;
 if(p==='dots')s=`<rect width="16" height="16" fill="${c1}"/><circle cx="4" cy="4" r="2" fill="${c2}"/><circle cx="12" cy="12" r="2" fill="${c2}"/>`;
 if(p==='floral')s=`<rect width="16" height="16" fill="${c1}"/>${[[4,4],[12,12]].map(([x,y])=>[0,1,2,3,4].map(i=>`<circle cx="${f1(x+2*Math.cos(i*1.256))}" cy="${f1(y+2*Math.sin(i*1.256))}" r="1.3" fill="${c2}"/>`).join('')+`<circle cx="${x}" cy="${y}" r=".9" fill="#F5C02B"/>`).join('')}`;
 return[`<pattern id="${id}" width="16" height="16" patternUnits="userSpaceOnUse">${s}</pattern>`,`url(#${id})`]}
function preview(o,r){const W=320,H=220;let s=`<svg viewBox="0 0 ${W} ${H}" xmlns="${NS}" role="img" aria-label="Preview of the finished cover"><rect width="${W}" height="${H}" rx="14" fill="#F3EDE2"/>`;
 const[def,fill]=printDef('cvp',o.print,o.c1,o.c2);s+=`<defs>${def}<linearGradient id="cvs" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".25"/><stop offset="1" stop-color="#000" stop-opacity=".18"/></linearGradient></defs>`;
 const it=o.item;let top='',emb=[160,95,60];
 if(it==='seat'||it==='bench'||it==='stool'){const w=it==='bench'?240:it==='stool'?150:170,d=it==='stool'?60:70,cx=160,cy=110,k=it==='stool'?0:(o.shape==='trapezoid'?14:0);
  // seat seen at an angle: top face then front band with gathers
  const back=cy-d/2,front=cy+d/2,band=22;
  if(it==='stool'||o.shape==='rounded'){top=`M${cx-w/2},${front} C${cx-w/2},${back-6} ${cx+w/2},${back-6} ${cx+w/2},${front} Z`;s+=`<path d="M${cx-w/2},${front} L${cx-w/2},${front+band} Q${cx},${front+band+16} ${cx+w/2},${front+band} L${cx+w/2},${front} Q${cx},${front+16} ${cx-w/2},${front}Z" fill="${fill}" stroke="${INK}" stroke-width="2"/>`;top=`M${cx-w/2},${front} C${cx-w/2},${back-10} ${cx+w/2},${back-10} ${cx+w/2},${front} Q${cx},${front+16} ${cx-w/2},${front}Z`}
  else{s+=`<path d="M${cx-w/2},${front} L${cx-w/2},${front+band} Q${cx},${front+band+4} ${cx+w/2},${front+band} L${cx+w/2},${front}Z" fill="${fill}" stroke="${INK}" stroke-width="2"/>`;top=`M${cx-w/2+28-k},${back} L${cx+w/2-28+k},${back} L${cx+w/2},${front} L${cx-w/2},${front}Z`}
  s+=`<path d="${top}" fill="${fill}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/><path d="${top}" fill="url(#cvs)"/>`;
  for(let i=0;i<9;i++){const x=cx-w/2+8+i*(w-16)/8;s+=`<path d="M${x},${front+band-8} l0,8" stroke="${INK}" stroke-width="1" opacity=".35"/>`}
  emb=[cx-22,back+6,44];if(it==='bench')emb=[cx-22,back+6,44]}
 if(it==='back'||it==='bin'){const w=it==='bin'?140:150,h=it==='bin'?140:120,x=160-w/2,y=it==='bin'?40:30;top=`M${x},${y+12} Q${x},${y} ${x+12},${y} L${x+w-12},${y} Q${x+w},${y} ${x+w},${y+12} L${x+w},${y+h} L${x},${y+h}Z`;
  if(it==='back')s+=`<rect x="${x+14}" y="${y+h-4}" width="10" height="70" fill="#8D5B3C"/><rect x="${x+w-24}" y="${y+h-4}" width="10" height="70" fill="#8D5B3C"/>`;
  s+=`<path d="${top}" fill="${fill}" stroke="${INK}" stroke-width="2"/><path d="${top}" fill="url(#cvs)"/><path d="M${x},${y+h-10} L${x+w},${y+h-10}" stroke="${INK}" stroke-dasharray="4 3" opacity=".5"/>`;emb=[160-28,y+h/2-30,56]}
 if(it==='pillow'){const x=90,y=40,w=140,h=140;top=`M${x},${y} Q${x+w/2},${y+10} ${x+w},${y} Q${x+w-10},${y+h/2} ${x+w},${y+h} Q${x+w/2},${y+h-10} ${x},${y+h} Q${x+10},${y+h/2} ${x},${y}Z`;s+=`<path d="${top}" fill="${fill}" stroke="${INK}" stroke-width="2"/><path d="${top}" fill="url(#cvs)"/>`;emb=[160-30,110-30,60]}
 if(o.emb!=='none')s+=embSVG(o.emb,emb[0],emb[1],emb[2],o.ec,o.letter);
 return s+'</svg>'}
function layoutSVG(r){const sc=Math.min(300/(r.FW+1),Math.max(2,520/Math.max(r.len,1)));const W=f1((r.FW+1)*sc+20),H=f1(r.len*sc+40);
 let s=`<svg viewBox="0 0 ${W} ${H}" xmlns="${NS}" role="img" aria-label="Cutting layout on the fabric"><rect x="10" y="20" width="${f1((r.FW+1)*sc)}" height="${f1(r.len*sc)}" fill="#FFF8EC" stroke="${INK}"/>`;
 const cols=['#E5484D','#E8731C','#2A9259','#2F72D6','#8E4EC6'];
 for(const p of r.pl){const ci=r.pieces.indexOf(p.p);s+=`<rect x="${f1(10+(p.x+.5)*sc)}" y="${f1(20+p.y*sc)}" width="${f1(p.w*sc)}" height="${f1(p.h*sc)}" rx="${p.p.rect?1:8}" fill="${cols[ci%5]}" fill-opacity=".25" stroke="${cols[ci%5]}" stroke-width="1.5"/>${p.w*sc>34&&p.h*sc>14?`<text x="${f1(10+(p.x+.5+p.w/2)*sc)}" y="${f1(20+(p.y+p.h/2)*sc+4)}" text-anchor="middle" font-size="${Math.max(8,Math.min(12,p.w*sc/6))}" fill="${INK}">${esc(p.p.name)}</text>`:''}`}
 return s+'</svg>'}
/* ---------- state + UI ---------- */
const S={item:'seat',shape:'square',style:'elastic',n:4,fw:54,m:{...ITEMS.seat.def},print:'gingham',c1:'#2F72D6',c2:'#ffffff',emb:'none',ec:'#E5484D',letter:'',photo:null};
function buildDims(){const box=$('#cvDims');box.innerHTML='';const it=ITEMS[S.item];
 for(const k of it.dims){const wrap=document.createElement('div'),lab=document.createElement('label'),inp=document.createElement('input');lab.htmlFor='cvd_'+k;lab.textContent=(DIMH[S.item]?.[k]&&S.item==='bin'?DIMH[S.item][k]:DIMN[k])+(units==='cm'?' (cm)':' (in)');
  inp.type='number';inp.id='cvd_'+k;inp.inputMode='decimal';inp.step='0.25';inp.min='0';inp.value=units==='cm'?(S.m[k]*2.54).toFixed(1):S.m[k];
  inp.addEventListener('input',()=>{const v=parseFloat(inp.value);if(v>0){S.m[k]=units==='cm'?v/2.54:v;draw()}});wrap.appendChild(lab);wrap.appendChild(inp);
  if(DIMH[S.item]?.[k]&&S.item!=='bin'){const h=document.createElement('p');h.className='small';h.textContent=DIMH[S.item][k];wrap.appendChild(h)}box.appendChild(wrap)}
 const sh=$('#cvShape');sh.innerHTML=it.shapes.map(k=>`<option value="${k}">${SHAPES[k]}</option>`).join('');if(!it.shapes.includes(S.shape))S.shape=it.shapes[0];sh.value=S.shape;sh.closest('div').hidden=it.shapes.length<2;
 const sy=$('#cvStyle');sy.innerHTML=it.styles.map(k=>`<option value="${k}">${STYLES[k]}</option>`).join('');if(!it.styles.includes(S.style))S.style=it.styles[0];sy.value=S.style}
function draw(){const r=plan({...S,u:units});$('#cvPrev').innerHTML=preview(S,r);$('#cvLayout').innerHTML=layoutSVG(r);
 const sh=$('#cvShop');sh.innerHTML='';for(const[a,b]of r.shop){const li=document.createElement('li'),bb_=document.createElement('b');bb_.textContent=a+': ';li.appendChild(bb_);li.appendChild(document.createTextNode(b));sh.appendChild(li)}
 const cl=$('#cvCut');cl.innerHTML='';for(const p of r.pieces){const[a,b]=bb(p.cut),li=document.createElement('li');li.textContent=`${p.name}: ${fmtL(a)} × ${fmtL(b)}${p.rect?'':' (rounded corners)'}, cut ${p.count}. ${p.note}`;cl.appendChild(li)}
 $('#cvWarn').hidden=!r.tooWide;
 const st=$('#cvSteps');st.innerHTML='';r.steps.forEach(x=>{const li=document.createElement('li');li.textContent=x;st.appendChild(li)});
 $('#cvYd').textContent=`${r.yards} yd`;$('#cvEl').textContent=r.el?fmtL(r.el*S.n):'none';
 $('#cvLetterRow').hidden=S.emb!=='monogram';
 const tp=r.pieces.find(p=>!p.rect),tl=$('#cvTplLab'),tc=$('#cvTemplate');if(tp){const[A,Bh]=bb(tp.cut),pg=Math.ceil((A+.8)/7.6)*Math.ceil((Bh+.8)/10.1);tl.textContent=`Add a life-size template for the ${tp.name.toLowerCase()} (${pg} pages to tape together)`;tc.disabled=false}else{tl.textContent='No template needed: every piece is a rectangle';tc.checked=false;tc.disabled=true}}
/* ---------- PDF ---------- */
async function makePDF(){const B=window.BRI,jsPDF=window.jspdf?.jsPDF;if(!jsPDF){B.say('One moment','The PDF maker is still loading. Try again in a few seconds.');return}
 const r=plan({...S,u:units}),a4=$('#cvPaper').value==='a4',PW=a4?8.27:8.5,PH=a4?11.69:11,m=.45,pdf=new jsPDF({unit:'in',format:a4?'a4':'letter'}),it=ITEMS[S.item];
 const title=`${it.label}: ${STYLES[S.style].split(' (')[0]}`;let y=m+.35;
 const line=(t,size=11,bold=false,gap=.2)=>{pdf.setFont('helvetica',bold?'bold':'normal');pdf.setFontSize(size);const w=pdf.splitTextToSize(t,PW-2*m);if(y+w.length*gap>PH-m){pdf.addPage();y=m+.3}pdf.text(w,m,y);y+=w.length*gap};
 line('BricoLore cover plan',20,true,.32);line(title+`  ·  ${S.n} ${S.n===1?'cover':'covers'}`,13,false,.3);
 line('Sizes: '+it.dims.map(k=>DIMN[k].split(' (')[0]+' '+fmtL(S.m[k])).join(', '),10,false,.2);y+=.08;
 line('Your 10-minute plan',13,true,.26);
 ['Minute 0 to 2: check the sizes above with a tape measure. Pre-washed fabric is best.','Minute 2 to 4: print page 1. Measure the test square: it must be exactly 1 inch.','Minute 4 to 8: lay out the fabric like the layout below and chalk the pieces from the cut list.','Minute 8 to 10: cut, then go to the machine and follow the steps.'].forEach(t=>line('•  '+t,10,false,.19));y+=.08;
 line('Shopping list',13,true,.26);r.shop.forEach(([a,b])=>line(`•  ${a}: ${b}`,10,false,.19));y+=.08;
 line('Cut list',13,true,.26);r.pieces.forEach(p=>{const[a,b]=bb(p.cut);line(`•  ${p.name}: ${fmtL(a)} × ${fmtL(b)}${p.rect?'':' (rounded corners, see template)'}. Cut ${p.count}. ${p.note}`,10,false,.19)});
 if(r.tooWide)line('Some pieces are wider than this fabric. Pick a wider fabric, or join two widths with a 1/2 in seam.',10,true,.19);
 // layout drawing + test square
 y+=.1;const sc=Math.min((PW-2*m-1.6)/(r.FW+1),3.2/Math.max(1,r.len));if(y+r.len*sc+.4>PH-m){pdf.addPage();y=m+.3}
 pdf.setFontSize(9);pdf.text(`Cutting layout (fabric ${r.FW+1} in wide, about ${Math.ceil(r.len)} in used)`,m,y);y+=.12;pdf.setLineWidth(.01);pdf.rect(m,y,(r.FW+1)*sc,r.len*sc);
 for(const p of r.pl){pdf.setLineWidth(.015);pdf.roundedRect(m+(p.x+.5)*sc,y+p.y*sc,p.w*sc,p.h*sc,p.p.rect?.01:.06,p.p.rect?.01:.06);pdf.setFontSize(7);pdf.text(p.p.name,m+(p.x+.5+p.w/2)*sc,y+(p.y+p.h/2)*sc,{align:'center'})}
 const tx=PW-m-1.3;pdf.setLineWidth(.02);pdf.rect(tx,y,1,1);pdf.setFontSize(8);pdf.text('Test square: 1 inch',tx,y+1.15);y+=Math.max(1.3,r.len*sc+.2);
 line('Sew it',13,true,.26);r.steps.forEach((t,i)=>line(`${i+1}.  ${t}`,10,false,.19));
 // life-size template for curved pieces
 const tp=r.pieces.find(p=>!p.rect);if(tp&&$('#cvTemplate').checked){const P=tp.cut,[A,Bh]=bb(P),off=.4,tw=PW-2*m,th=PH-2*m,cols=Math.ceil((A+2*off)/tw),rows=Math.ceil((Bh+2*off)/th),C=1.25;
  for(let rr=0;rr<rows;rr++)for(let cc=0;cc<cols;cc++){pdf.addPage();pdf.saveGraphicsState();pdf.rect(m,m,tw,th,null);pdf.clip();pdf.discardPath();
   const dx=m+off-cc*tw,dy=m+off-rr*th;pdf.setLineWidth(.025);pdf.setLineDashPattern([],0);for(let i=0;i<P.length;i++){const p=P[i],q=P[(i+1)%P.length];pdf.line(p[0]+dx,p[1]+dy,q[0]+dx,q[1]+dy)}
   const In=offset(topShape(S.item==='stool'?'round':S.shape,S.item==='stool'?S.m.dia:S.m.w,S.item==='stool'?S.m.dia:S.m.d),0),sh=[(A-bb(In)[0])/2,(Bh-bb(In)[1])/2];pdf.setLineWidth(.012);pdf.setLineDashPattern([.12,.08],0);for(let i=0;i<In.length;i++){const p=In[i],q=In[(i+1)%In.length];pdf.line(p[0]+sh[0]+dx,p[1]+sh[1]+dy,q[0]+sh[0]+dx,q[1]+sh[1]+dy)}
   pdf.setLineDashPattern([],0);pdf.setFontSize(14);pdf.text(`${tp.name}: cut ${tp.count}`,A/2+dx,Bh/2+dy-.2,{align:'center'});pdf.setFontSize(10);pdf.text('Solid line = cut. Dashed line = top of the cushion (place it here).',A/2+dx,Bh/2+dy+.1,{align:'center'});
   pdf.restoreGraphicsState();pdf.setLineWidth(.01);pdf.setDrawColor(150);pdf.rect(m,m,tw,th);pdf.setDrawColor(0);
   for(const[x,yy]of[[m,m],[m+tw,m],[m,m+th],[m+tw,m+th]]){pdf.line(x-.2,yy,x+.2,yy);pdf.line(x,yy-.2,x,yy+.2)}
   pdf.setFontSize(9);pdf.text(`Template page row ${rr+1}, column ${cc+1} of ${rows}×${cols}. Tape pages edge to edge, matching the crosses.`,m,PH-m+.25)}}
 // embroidery template, life size
 if(S.emb!=='none'){pdf.addPage();pdf.setFontSize(16);pdf.text('Embroidery design (actual size)',m,m+.3);pdf.setFontSize(10);pdf.text(pdf.splitTextToSize('Tape this page to a sunny window, tape your fabric on top and trace with a washable marker. Backstitch or chain stitch the lines.',PW-2*m),m,m+.6);
  const sz=+$('#cvEmbSize').value,x0=(PW-sz)/2,y0=m+1.2;pdf.setLineWidth(.02);for(const p of embPaths(S.emb)){for(let i=0;i<p.length-1;i++)pdf.line(x0+p[i][0]*sz/100,y0+p[i][1]*sz/100,x0+p[i+1][0]*sz/100,y0+p[i+1][1]*sz/100)}
  if(S.emb==='monogram'){pdf.setFont('times','normal');pdf.setFontSize(sz*72*.62);pdf.text((S.letter||'A').slice(0,2),PW/2,y0+sz*.68,{align:'center',renderingMode:'stroke'})}}
 await B.saveFile(('BricoLore '+it.label+' cover').replace(/[^\w -]+/g,'').trim().replace(/\s+/g,'-')+'.pdf',pdf.output('blob'))}
/* ---------- photo helper ---------- */
async function analyze(){const B=window.BRI,sample=B.sample,msg=$('#cvAiMsg');if(!S.photo){B.toast('Add a photo first');return}
 if(!sample){B.say('Not available here','The photo helper needs Claude. Open this page on claude.ai while signed in. You can still type the sizes.');return}
 try{const lim=await sample.limits?.();if(lim&&!lim.images){B.say('Photos not available','This view can\'t send pictures. Pick the item and type the sizes instead.');return}}catch(x){}
 const btn=$('#cvAi');btn.disabled=true;msg.textContent='Looking at your photo…';
 const prompt=`You help a parent make a quick fabric cover for home furniture. Look at the photo. Reply with JSON only:
{"item": one of ${JSON.stringify(Object.keys(ITEMS))}, "shape": one of ["square","rounded","trapezoid","round"], "style": one of ${JSON.stringify(Object.keys(STYLES))},
 "estimate_in": {"w":number,"d":number,"t":number,"h":number,"dia":number} (rough sizes in inches; use any object of known size in the photo, otherwise typical sizes for that item),
 "what": short description of what you see (under 15 words), "fabric": [2 or 3 short fabric suggestions that are washable and kid-proof],
 "designs": [3 short simple design ideas: a print, a color combo, an embroidery], "tip": one short tip for hiding stains or making it fit well}.`;
 try{const res=await sample.json(prompt,{modelTier:'default',images:[B.dataBlob(S.photo)]});
  if(res&&ITEMS[res.item]){S.item=res.item;$('#cvItem').value=res.item;const it=ITEMS[S.item];S.m={...it.def};for(const k of it.dims){const v=+res.estimate_in?.[k];if(v>0&&v<200)S.m[k]=Math.round(v*4)/4}
   if(it.shapes.includes(res.shape))S.shape=res.shape;if(it.styles.includes(res.style))S.style=res.style;buildDims();draw()}
  const out=$('#cvAiOut');out.innerHTML='';const add=(h,list)=>{if(!list?.length)return;const b=document.createElement('p');b.innerHTML='<b></b>';b.firstChild.textContent=h;out.appendChild(b);const u=document.createElement('ul');list.slice(0,4).forEach(x=>{const li=document.createElement('li');li.textContent=String(x);u.appendChild(li)});out.appendChild(u)};
  if(res?.what){const p=document.createElement('p');p.textContent='I see: '+String(res.what);out.appendChild(p)}
  add('Fabric ideas',res?.fabric);add('Design ideas',res?.designs);if(res?.tip){const p=document.createElement('p');p.className='small';p.textContent='Tip: '+String(res.tip);out.appendChild(p)}
  msg.textContent='Sizes below are estimates from the photo. Check them with a tape measure (1 minute).'}
 catch(e){msg.textContent=e?.code==='rate_limited'?'Claude is busy. Try again in a minute, or type the sizes.':'Couldn\'t read the photo. Pick the item and type the sizes instead.'}
 btn.disabled=false}
function init(){if(!$('#v-covers'))return;
 $('#cvItem').innerHTML=Object.entries(ITEMS).map(([k,v])=>`<option value="${k}">${v.label}</option>`).join('');
 $('#cvEmb').innerHTML=Object.entries(EMB).map(([k,v])=>`<option value="${k}">${v}</option>`).join('');
 $('#cvPrint').innerHTML=Object.entries(PRINTS).map(([k,v])=>`<option value="${k}">${v}</option>`).join('');$('#cvPrint').value=S.print;
 $('#cvItem').addEventListener('change',e=>{S.item=e.target.value;S.m={...ITEMS[S.item].def};S.n=S.item==='seat'||S.item==='back'?4:1;$('#cvN').value=S.n;buildDims();draw()});
 $('#cvShape').addEventListener('change',e=>{S.shape=e.target.value;draw()});$('#cvStyle').addEventListener('change',e=>{S.style=e.target.value;draw()});
 $('#cvN').addEventListener('input',e=>{S.n=Math.max(1,Math.min(20,parseInt(e.target.value)||1));draw()});
 $('#cvFw').addEventListener('change',e=>{S.fw=+e.target.value;draw()});
 $('#cvUnits').addEventListener('change',e=>{units=e.target.value;buildDims();draw()});
 for(const[id,k]of[['cvPrint','print'],['cvC1','c1'],['cvC2','c2'],['cvEmb','emb'],['cvEc','ec'],['cvLetter','letter']])$('#'+id).addEventListener('input',e=>{S[k]=e.target.value;draw()});
 $('#cvPhoto').addEventListener('change',async e=>{const f=e.target.files[0];if(!f)return;try{S.photo=await window.BRI.shrink(f,1024,.85);const im=$('#cvThumb');im.src=S.photo;im.hidden=false;$('#cvAi').disabled=false}catch(x){window.BRI.toast('Could not read that picture')}});
 $('#cvAi').addEventListener('click',analyze);$('#cvPdf').addEventListener('click',makePDF);
 buildDims();draw()}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
