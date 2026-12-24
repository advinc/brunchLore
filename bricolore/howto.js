/* BricoLore how-to clips: "Sewing tips: how to fix a hole" (Remake page) and tying clips for the Knots card (String crafts).
   Each clip is drawn here, so it plays with no internet. Links to filmed lessons open outside the app, behind the grown-up check.
   Loads after app.js and crafts.js. It adds its own cards, so index.html only needs the script tag. */
(()=>{
const NS='http://www.w3.org/2000/svg',PAPER='#FFF8EC',INK='#2B2540',W=320;
const r1=v=>Math.round(v*10)/10,clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),span=(t,a,b)=>clamp((t-a)/(b-a)),ease=t=>t*t*(3-2*t);
const line=P=>'M'+P.map(p=>r1(p[0])+','+r1(p[1])).join('L');

/* ---------- ropes: control points are [x, y, layer]; a higher layer lies on top ---------- */
function rope(pts,c,w=9){const S=[],n=pts.length,g=i=>pts[clamp(i,0,n-1)],per=12;
 for(let i=0;i<n-1;i++)for(let k=0;k<per;k++){const t=k/per,a=g(i-1),b=g(i),d=g(i+1),e=g(i+2),f=j=>.5*(2*b[j]+(d[j]-a[j])*t+(2*a[j]-5*b[j]+4*d[j]-e[j])*t*t+(3*b[j]-a[j]-3*d[j]+e[j])*t*t*t);
  S.push([f(0),f(1),t<.5?b[2]:d[2]])}
 S.push(pts[n-1].slice());const L=[0];for(let i=1;i<S.length;i++)L.push(L[i-1]+Math.hypot(S[i][0]-S[i-1][0],S[i][1]-S[i-1][1]));
 return{S,L,len:L[L.length-1],c,w}}
/* list: [rope, how much is showing 0..1]; extra: [layer, svg] shapes such as a pole */
function drawRopes(list,extra=[]){const bits=extra.slice();
 for(const[R,f]of list){if(f<=0)continue;const end=f*R.len;let n=0;while(n<R.S.length&&R.L[n]<=end)n++;if(n<2)continue;
  const st=(P,col,w,cap)=>`<path d="${line(P)}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="${cap}" stroke-linejoin="round"/>`;
  for(let i=0;i<n;){let j=i;while(j<n&&R.S[j][2]===R.S[i][2])j++;
   const P=R.S.slice(Math.max(0,i-1),Math.min(n,j+1));if(P.length<2){i=j;continue}
   const cap=(i===0||j>=n)?[R.S[i===0?0:n-1]]:[];
   if(i===0&&j>=n)cap.push(R.S[n-1]);
   bits.push([R.S[i][2],cap.map(p=>R.flat?'':`<circle cx="${r1(p[0])}" cy="${r1(p[1])}" r="${R.w/2+1.5}" fill="${INK}"/>`).join('')+st(P,INK,R.w+3,'butt')+st(P,R.c,R.w,'butt')+cap.map(p=>R.flat?'':`<circle cx="${r1(p[0])}" cy="${r1(p[1])}" r="${R.w/2}" fill="${R.c}"/>`).join('')+(R.flat?'':st(P,'#ffffff66',R.w*.25,'butt'))]);
   i=j}}
 return bits.map((b,i)=>[b[0],i,b[1]]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]).map(b=>b[2]).join('')}
const O='#E8731C',B='#2F72D6';
const pole=(x,y,w,h)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="#B98A5E" stroke="${INK}" stroke-width="2"/><path d="M${x+6},${y+h*.35}h${w-12}M${x+14},${y+h*.68}h${w-30}" stroke="#8D5B3C" stroke-width="1.5" fill="none"/>`;
/* two strands twisted three half turns: a half knot. over = which slant lies on top */
function twist(x0,x1,yc,A,rising,over){const out=[];for(let i=0;i<=6;i++){const u=i/6,s=rising?1:-1,y=yc+s*A*Math.cos(3*Math.PI*u);
  const up=(i===1||i===5)===rising;out.push([x0+(x1-x0)*u,y,i%2?(up===(over==='/')?3:1):2])}return out}
const K={};
{const a=twist(95,225,85,24,true,'/'),b=twist(95,225,85,24,false,'/').reverse();/* a: left to right, low to high */
 /* start top left, travel right, round the bottom, then weave right again */
 const first=b.slice().reverse();
 K.overhand={H:200,r:[rope([[20,40,2],[60,48,2],...first,[262,128,2],[230,176,2],[160,186,2],[90,176,2],[58,132,2],...a,[262,50,2],[300,40,2]],O)],w:[[0,.92]],
  cap:[[0,'Lay the rope across, then curve the end around to make a loop.'],[.52,'Bring the end over the rope, around the back, and through the loop.'],[.92,'Pull both ends. Done!']]};}
K.figure8={H:210,r:[rope([[12,118,1],[72,116,2],[115,114,1],[160,102,0],[205,72,1],[245,88,1],[254,118,2],[235,148,1],[210,152,1],[185,132,0],[160,102,2],[115,72,1],[84,84,1],[72,116,0],[88,146,1],[120,155,1],[150,148,1],[185,132,2],[220,121,1],[254,118,0],[308,116,1]],O)],w:[[0,.92]],
 cap:[[0,'Make a loop with the end of the rope.'],[.42,'Cross over the rope and go around behind it. See the 8?'],[.7,'Tuck the end through the first loop.'],[.92,'Pull both ends snug.']]};
{const a1=twist(105,215,158,17,true,'\\'),b1=twist(105,215,158,17,false,'\\').reverse(),a2=twist(105,215,82,17,false,'/').reverse(),b2=twist(105,215,82,17,true,'/');
 /* a1 goes left to right, then a2 comes back right to left. b is the other rope */
 const up=(p,hi)=>p.map(q=>[q[0],hi?q[1]:q[1],q[2]]);
 const A=[[30,218,2],[66,196,2],...a1,[246,128,2],...twist(105,215,82,17,false,'/').reverse().map(q=>q),[70,48,2],[36,24,2]];
 const Bp=[[290,218,2],[254,196,2],...b1,[74,128,2],...b2,[250,48,2],[284,24,2]];
 K.square={H:236,r:[rope(Bp,B),rope(A,O)],w:[[0,.44],[.04,.48]],two:[[.5,.92],[.54,.94]],
  cap:[[0,'Right over left, and tuck it under.'],[.5,'Now left over right, and tuck it under.'],[.94,'Pull. The two ends of each rope lie side by side.']]};}
/* hitches: the pole is layer 1; behind it is layer 0 */
const bar=[1,pole(20,34,280,30)];
K.halfhitch={H:240,x:[bar],r:[rope([[112,232,3],[112,150,3],[112,92,3],[112,48,3],[118,26,3],[140,18,0],[162,26,0],[172,48,0],[172,82,3],[156,104,3],[112,122,5],[86,116,3],[88,98,3],[112,94,2],[132,100,2],[146,111,5],[164,126,3],[156,144,3],[112,164,5],[86,158,3],[88,140,3],[112,136,2],[132,141,2],[146,152,5],[188,176,3]],O)],w:[[0,.94]],
 cap:[[0,'Pass the end up, over the pole, and down the back.'],[.42,'Cross over the long rope, go behind it, and come out through the gap. That is one half hitch.'],[.72,'Do the same thing again just below.'],[.94,'Slide the two hitches snug.']]};
K.tautline={H:300,x:[bar],r:[rope([[112,292,3],[112,200,3],[112,92,3],[112,48,3],[118,26,3],[146,16,0],[176,26,0],[188,48,0],[190,82,3],[180,122,3],[156,152,3],[112,170,5],[84,164,3],[86,148,3],[112,146,2],[134,142,3],[134,128,3],[112,124,5],[86,118,3],[88,102,3],[112,99,2],[142,104,3],[172,133,5],[194,168,3],[172,206,3],[112,226,5],[84,220,3],[86,202,3],[112,199,2],[136,203,2],[154,214,5],[204,240,3]],O)],w:[[0,.95]],
 cap:[[0,'Pass the end around the pole and bring it back down.'],[.34,'Wrap it around the long rope twice, inside the loop.'],[.68,'Come outside the loop. Wrap once more below, and tuck the end through.'],[.95,'Slide the knot up or down to make the line tight or loose.']]};
K.clove={H:220,x:[[1,pole(20,92,280,34)]],r:[rope([[136,214,3],[136,160,3],[136,109,3],[132,84,3],[118,74,0],[104,88,0],[96,109,0],[88,132,0],[92,150,3],[112,138,3],[150,112,5],[192,86,5],[210,72,3],[214,66,0],[204,88,0],[190,109,0],[176,132,0],[170,146,3],[166,128,3],[164,105,3],[164,60,3],[166,12,3]],O)],w:[[0,.95]],
 cap:[[0,'Bring the end up the front, over the pole, and down the back.'],[.3,'Cross over your first wrap and go around again.'],[.68,'Tuck the end up under the crossing.'],[.95,'Pull both ends to lock it.']]};
/* bowline and sheet bend are the same shape, seen from opposite sides */
const hitch=(o,u)=>[[150,8,2],[150,54,o],[150,82,2],[150,106,u],[154,118,2],[172,130,u],[198,138,2],[200,154,2],[172,163,o],[130,163,o],[100,154,2],[100,134,2],[130,122,u],[150,106,o],[172,95,u]];
K.bowline={H:270,r:[rope([...hitch(4,1),[222,100,2],[270,150,2],[256,218,2],[200,254,2],[148,242,2],[130,206,2],[130,163,1.5],[130,122,3],[130,82,2],[138,58,2],[150,52,1],[163,58,2],[172,82,2],[172,95,3],[172,130,3],[172,163,1.5],[172,214,2]],O)],w:[[0,.95]],
 cap:[[0,'The long rope is the tree. Make a small loop. That is the rabbit hole.'],[.42,'Go around to make the big loop. The end is the rabbit.'],[.68,'The rabbit comes up out of the hole and runs behind the tree.'],[.84,'It goes back down the hole.'],[.95,'Hold the rabbit and pull the tree to tighten.']]};
K.sheetbend={H:230,r:[rope([[130,224,2],[130,163,2],[130,122,2],[130,82,2],[136,60,2],[150,53,2],[165,60,2],[172,82,2],[172,95,2],[172,130,2],[172,163,2],[172,224,2]],B,13),rope([...hitch(1,4).slice(0,-1).map(p=>p[0]===150&&p[1]===106?p:p),[172,95,3],[232,82,2]].map((p,i)=>i===13?[150,106,1.5]:i===3?[150,106,3]:p),O,8)],w:[[0,.25],[.27,.95]],
 cap:[[0,'Fold the thicker rope into a U.'],[.27,'Bring the thin rope up through the U from behind.'],[.5,'Wrap it around behind both sides of the U.'],[.8,'Tuck it under itself.'],[.95,'Pull the ropes apart to tighten.']]};

/* ---------- necktie, as you see yourself in a mirror ---------- */
const TIE='#5B5BD6',TIE2='#7C7BE8';
const narrow=rope([[126,34,2],[143,68,2],[160,98,2],[168,150,2],[170,214,2]],TIE2,12),wide=rope([[194,34,2],[177,68,2],[158,98,4],[120,116,4],[100,124,4],[108,132,1],[160,128,1],[206,118,1],[218,110,1],[208,102,6],[160,104,6],[116,108,6],[104,106,1],[122,92,1],[148,76,1],[153,58,1],[158,46,5],[165,56,5],[166,80,5],[166,110,5],[165,170,5],[164,262,5]],TIE,22);
const hang=rope([[194,34,3],[180,68,3],[176,150,3],[178,284,3]],TIE,22);narrow.flat=wide.flat=hang.flat=true;
const shirt=`<path d="M60,300V96Q66,74 108,58L160,86L212,58Q254,74 260,96V300Z" fill="#fff" stroke="${INK}" stroke-width="2"/><path d="M160,96V300" stroke="#C9C3D6" stroke-width="1.5"/>`,collar=`<path d="M124,24L104,58L140,92L160,72Z M196,24L216,58L180,92L160,72Z" fill="#F1EEF7" stroke="${INK}" stroke-width="2" stroke-linejoin="round" fill-opacity=".0" stroke-opacity=".25"/>`;
const band=`<path d="M124,26L160,78L196,26L206,40L168,88H152L114,40Z" fill="${TIE2}" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>`,folded=collar.replace('fill-opacity=".0" stroke-opacity=".25"','').replace('#F1EEF7','#fff');
const neat=band+folded+`<path d="M148,106L172,106L186,250L160,282L134,250Z" fill="${TIE}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/><path d="M140,74L180,72L172,108L149,108Z" fill="${TIE}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/><path d="M160,112V140" stroke="${INK}" stroke-opacity=".35" stroke-width="2"/>`;
K.necktie={H:300,custom(t){if(t>=.93)return shirt+neat;if(t<.13)return shirt+collar+drawRopes([[narrow,1],[hang,1]]);const w=.17+.83*span(t,.12,.92);
  return shirt+collar+drawRopes([[narrow,1],[wide,w]])},
 cap:[[0,'Hang the tie around your collar. The wide end hangs lower. This is how it looks in a mirror.'],[.13,'Cross the wide end over the narrow end.'],[.28,'Take it behind the narrow end.'],[.42,'Bring it across the front again.'],[.54,'Go up behind, through the loop at your neck.'],[.67,'Tuck it down through the front band.'],[.93,'Hold the narrow end and slide the knot up. Leave room for two fingers.']]};
function knotSvg(k,t){const c=K[k];if(c.custom)return c.custom(t);
 return drawRopes(c.r.map((R,i)=>{let f=span(t,...c.w[i]);if(c.two){const h=.5;f=t<c.two[i][0]?h*f:h+(1-h)*span(t,...c.two[i])}return[R,f]}),c.x||[])}

/* ---------- sewing ---------- */
const needle=(x,y,a)=>`<g transform="translate(${r1(x)} ${r1(y)}) rotate(${r1(a)})"><path d="M0,-2.2L34,-1.6L44,0L34,1.6L0,2.2Q-5,0 0,-2.2Z" fill="#C9CEDA" stroke="${INK}" stroke-width="1.2"/><ellipse cx="4" cy="0" rx="3" ry=".9" fill="${INK}"/></g>`;
/* G: [x1,y1,x2,y2,onTop,color?]. Thread under the cloth is a faint dotted line. */
function sew(G,f,o={}){const col=o.c||'#D42B4B',w=o.w||3.6,map=o.map||(p=>p),L=G.map(g=>Math.hypot(g[2]-g[0],g[3]-g[1])),T=L.reduce((a,b)=>a+b,0);let left=f*T,s='',tip=null;
 for(let i=0;i<G.length&&left>0;i++){const g=G[i],u=L[i]?Math.min(1,left/L[i]):1,a=map([g[0],g[1]]),b=map([g[0]+(g[2]-g[0])*u,g[1]+(g[3]-g[1])*u]);left-=L[i];
  s+=g[4]?`<path d="${line([a,b])}" stroke="${INK}" stroke-opacity=".45" stroke-width="${w+1.6}" stroke-linecap="round"/><path d="${line([a,b])}" stroke="${g[5]||col}" stroke-width="${w}" stroke-linecap="round"/>`:o.hide?'':`<path d="${line([a,b])}" stroke="${g[5]||col}" stroke-opacity=".5" stroke-width="2" stroke-dasharray="2 4" stroke-linecap="round"/>`;
  tip=[b[0],b[1],Math.atan2(g[3]-g[1],g[2]-g[0])*180/Math.PI]}
 return s+(tip&&f<1?needle(...tip):'')}
const cloth=(c,h=210)=>`<rect x="8" y="8" width="304" height="${h-16}" rx="12" fill="${c}"/>`;
const weaveTex=(h=210)=>{let s='';for(let x=14;x<310;x+=9)s+=`M${x},10V${h-10}`;for(let y=14;y<h-10;y+=9)s+=`M10,${y}H310`;return`<path d="${s}" stroke="#fff" stroke-opacity=".13" stroke-width="1.4"/>`};
const DEN='#6E94CF';
const S={
 hidden:{H:210,cap:[[0,'Fold both raw edges under. Hide your knot inside one fold.'],[.1,'Slide the needle inside the top fold, a little way along.'],[.25,'Go straight across and slide through the other fold. Keep going, like a ladder.'],[.72,'Pull the thread gently. The gap closes and the stitches hide.'],[.92,'Tie a small knot and tuck the tail inside.']],
  svg(t){const p=ease(span(t,.72,.9)),a=105-22*(1-p),b=105+22*(1-p),G=[];let x=40,top=true;while(x<270){const y=top?83:127;G.push([x,y,x+20,y,false]);x+=20;G.push([x,y,x,top?127:83,true]);top=!top}
   const map=q=>[q[0],105+(q[1]-105)*(1-p)];
   return`<rect x="8" y="8" width="304" height="194" rx="12" fill="#4A4060"/><path d="M20,8H300Q312,8 312,20V${a}H8V20Q8,8 20,8Z" fill="#F2A7B5"/><path d="M8,${b}H312V190Q312,202 300,202H20Q8,202 8,190Z" fill="#F2A7B5"/><path d="M8,${a-12}H312M8,${b+12}H312" stroke="#D9808F" stroke-width="1.5" stroke-dasharray="5 5"/><path d="M8,${a}H312M8,${b}H312" stroke="${INK}" stroke-width="${2-p}"/>`+sew(G,span(t,.06,.7),{map:map,hide:p>=1,c:'#7A2FA0'}).replace(/^/,p>=1?'<g opacity="0">':'<g>')+'</g>'}},
 toy:{H:230,cap:[[0,'Push the stuffing back in. Start just below the tear.'],[.1,'Take a small stitch up the left side, close to the tear.'],[.22,'Go straight across. Take the same size stitch up the right side.'],[.35,'Keep going until you are a little past the end of the tear.'],[.72,'Pull the thread tight. The tear closes up.'],[.92,'Tie a knot and hide the tail inside. All better!']],
  svg(t){const p=ease(span(t,.72,.9)),e=y=>y<62||y>168?0:17*Math.sin(Math.PI*(y-62)/106),G=[];let y=178,l=true;while(y>54){const x=(y,l)=>160+(l?-1:1)*(e(y)+9);G.push([x(y,l),y,x(y-12,l),y-12,false]);y-=12;G.push([x(y,l),y,x(y,!l),y,true]);l=!l}
   const pt=[];for(let y=62;y<=168;y+=5)pt.push([160-e(y)*(1-p),y]);for(let y=168;y>=62;y-=5)pt.push([160+e(y)*(1-p),y]);
   return`<ellipse cx="78" cy="96" rx="24" ry="46" transform="rotate(28 78 96)" fill="#D9A23A" stroke="${INK}" stroke-width="2"/><ellipse cx="242" cy="96" rx="24" ry="46" transform="rotate(-28 242 96)" fill="#D9A23A" stroke="${INK}" stroke-width="2"/><ellipse cx="160" cy="120" rx="92" ry="104" fill="#EDBB55" stroke="${INK}" stroke-width="2"/><path d="${line(pt)}Z" fill="#fff" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>`+(p>=1?`<circle cx="160" cy="52" r="3.5" fill="#D42B4B" stroke="${INK}"/>`:sew(G,span(t,.06,.7),{map:q=>[160+(q[0]-160)*(1-.93*p),q[1]]}))}},
 star:{H:220,cap:[[0,'Draw six dots around the hole, like a star. Trim loose threads first.'],[.1,'Come up at one dot. Go down two dots over. Do it three times to make a triangle.'],[.24,'Make a second triangle the other way. Now you have a star!'],[.36,'Go around again. Each time, start just inside your last stitch.'],[.93,'Stop when the hole is covered. Knot it on the back.']],
  svg(t){const pt=(i,r)=>{const a=-Math.PI/2+i*Math.PI/3;return[160+r*Math.cos(a),110+r*Math.sin(a)]},G=[],col=['#E5484D','#F5C02B','#2A9259','#E8731C','#8E4EC6','#12A594'];
   for(let k=0;k<15;k++){const r=62-4.2*k;for(const s of[0,1])for(let j=0;j<3;j++){const a=pt(s+2*j,r),b=pt(s+2*j+2,r);G.push([...a,...b,true,col[(k+j+3*s)%6]])}}
   let d='';for(let i=0;i<6;i++){const q=pt(i,62);d+=`<circle cx="${r1(q[0])}" cy="${r1(q[1])}" r="3" fill="#fff"/>`}
   /* the first two triangles are slow, the rest speeds up */
   const T=G.map(g=>Math.hypot(g[2]-g[0],g[3]-g[1])),all=T.reduce((a,b)=>a+b),two=T.slice(0,6).reduce((a,b)=>a+b)/all,f=t<.36?two*span(t,.08,.36):two+(1-two)*span(t,.36,.93);
   return cloth(DEN,220)+weaveTex(220)+`<path d="M146,100Q150,92 160,94Q172,92 175,104Q179,116 168,124Q156,129 147,120Q141,110 146,100Z" fill="#26324A" stroke="#DCE7FA" stroke-width="2.5" stroke-dasharray="3 2"/>`+d+sew(G,f,{w:3.4})}},
 seam:{H:210,cap:[[0,'A popped seam is just missing its thread. The cloth is fine.'],[.1,'Start a few stitches before the gap, right on the old line.'],[.24,'Backstitch: go back one stitch on top, then forward two underneath.'],[.45,'Keep to the old needle holes all the way across the gap.'],[.88,'Go a few stitches past the gap, then knot it on the inside.']],
  svg(t){const f=span(t,.1,.88),G=[];for(let x=60;x<=250;x+=14){G.push([x+14,105,x,105,true]);if(x<246)G.push([x,105,x+28,105,false])}
   const tip=clamp(60+204*f,102,218),pt=[];const am=x=>x<102||x>218?0:15*Math.sin(Math.PI*(x-102)/116)*clamp((x-tip)/22);
   for(let x=tip;x<=218;x+=4)pt.push([x,105-am(x)]);for(let x=218;x>=tip;x-=4)pt.push([x,105+am(x)]);
   let old='';for(let x=14;x<306;x+=14)if(x<96||x>216)old+=`M${x},105h9`;
   return cloth(DEN)+weaveTex()+(pt.length>4&&tip<216?`<path d="${line(pt)}Z" fill="#26324A" stroke="#DCE7FA" stroke-width="1.5"/>`:'')+`<path d="M10,105H310" stroke="#3F5F93" stroke-width="1.5" stroke-opacity=".6"/><path d="${old}" stroke="#F0C36A" stroke-width="3.4" stroke-linecap="round"/>`+sew(G,f)}},
 knit:{H:230,cap:[[0,'Use yarn or thread that matches the sweater. Start at the bottom of the opening.'],[.1,'Catch one little loop on the left edge.'],[.2,'Go straight across and catch the loop next to it on the right edge.'],[.32,'Move up one loop and do it again. Snug it as you go, but not too tight.'],[.92,'Knot it on the inside and weave in the tail.']],
  svg(t){const f=span(t,.08,.92),tip=204-168*f,gap=y=>y>tip-4?3:3+Math.min(30,(tip-y)*.32),G=[];for(let y=200;y>=40;y-=12){const g=3+Math.min(30,0);G.push([146,y,174,y,true]);if(y>40)G.push([174,y,146,y-12,false])}
   let v='';for(let y=16;y<222;y+=12){const g=gap(y);for(let i=0;i<11;i++){const a=160-g-6-i*14,b=160+g+6+i*14;if(a>16)v+=`M${r1(a-5)},${y-4}l5,7l5,-7`;if(b<304)v+=`M${r1(b-5)},${y-4}l5,7l5,-7`}}
   const pt=[];for(let y=8;y<=204;y+=6)pt.push([160-gap(y),y]);for(let y=204;y>=8;y-=6)pt.push([160+gap(y),y]);
   return cloth('#D9493A',230)+`<path d="${v}" fill="none" stroke="#A92F24" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><path d="${line(pt)}Z" fill="#4A2430"/><path d="${line(pt)}Z" fill="none" stroke="#8E241B" stroke-width="2.5"/>`+sew(G,f,{c:'#FFD1C2',w:3.8})}},
 darn:{H:230,cap:[[0,'Trim the fuzz around the hole. Slip a ball or a jar lid underneath to keep it flat.'],[.08,'Sew up and down in rows. Start and stop well outside the hole.'],[.46,'Turn it sideways. Weave over one thread and under the next.'],[.6,'Next row, do the opposite: under, then over.'],[.93,'You just wove a tiny patch. Weave in the tail on the back.']],
  svg(t){const xs=[],ys=[];for(let i=0;i<10;i++){xs.push(106+i*12);ys.push(61+i*12)}
   const A=[];xs.forEach((x,i)=>{A.push(i%2?[x,176,x,54,true]:[x,54,x,176,true]);if(i<9)A.push([x,i%2?54:176,x+12,i%2?54:176,true])});
   const Bx=[];ys.forEach((y,i)=>{Bx.push(i%2?[222,y,98,y,true]:[98,y,222,y,true]);if(i<9)Bx.push([i%2?98:222,y,i%2?98:222,y+12,true])});
   const f=span(t,.06,.45),g=span(t,.47,.93),n=g*10;let top='';ys.forEach((y,i)=>xs.forEach((x,j)=>{const at=i+(i%2?9.5-j:j+.5)/10;if((i+j)%2&&n>at)top+=`M${x},${y-4.8}v9.6`}));
   return cloth('#8FBF9B',230)+weaveTex(230)+`<path d="M136,92Q150,78 170,84Q192,90 192,112Q194,138 172,146Q146,152 134,134Q126,110 136,92Z" fill="#2E3B33" stroke="#E4F2E7" stroke-width="2.5" stroke-dasharray="4 2"/>`+sew(A,f,{c:'#E8731C',w:7.5})+(g>0?sew(Bx,g,{c:'#F5C02B',w:7.5}):'')+`<path d="${top||'M0,0'}" stroke="#E8731C" stroke-width="7.5"/>`}},
 patch:{H:230,cap:[[0,'Trim loose threads around the hole.'],[.1,'Cut a patch about 1 inch (2.5 cm) bigger than the hole on every side.'],[.24,'Lay the patch over the hole and pin it flat.'],[.36,'Sew around the edge: up, down, up, down. This is a running stitch.'],[.86,'Go around once more, a little inside, to make it strong.'],[.97,'Take out the pins and knot it on the back.']],
  svg(t){const a=ease(span(t,.12,.28)),ring=(x0,y0,x1,y1)=>{const G=[],n=9;const side=(x,y,X,Y)=>{for(let i=0;i<n;i++)G.push([x+(X-x)*i/n,y+(Y-y)*i/n,x+(X-x)*(i+1)/n,y+(Y-y)*(i+1)/n,i%2===0])};side(x0,y0,x1,y0);side(x1,y0,x1,y1);side(x1,y1,x0,y1);side(x0,y1,x0,y0);return G};
   let dots='';for(let y=64;y<170;y+=18)for(let x=110;x<215;x+=18)dots+=`<circle cx="${x}" cy="${y}" r="3.4" fill="#fff" fill-opacity=".8"/>`;
   const pin=(x,y)=>`<path d="M${x-9},${y+9}L${x+9},${y-9}" stroke="#8a8f99" stroke-width="2.4"/><circle cx="${x+10}" cy="${y-10}" r="4.5" fill="#F5C02B" stroke="${INK}"/>`;
   return cloth(DEN,230)+weaveTex(230)+`<path d="M128,96L146,82L172,88L190,84L196,112L188,140L160,148L136,138L124,118Z" fill="#26324A" stroke="#DCE7FA" stroke-width="3" stroke-dasharray="5 2"/>`+(a>0?`<g transform="translate(${r1(150*(1-a))} ${r1(-20*(1-a))})" opacity="${r1(Math.min(1,a*3))}"><rect x="94" y="50" width="132" height="132" rx="8" fill="#E5679A" stroke="${INK}" stroke-width="2"/>${dots}</g>`:'')+(a>=1&&t<.97?pin(112,116)+pin(208,116):'')+(t>.36?sew(ring(101,57,219,175),span(t,.36,.85),{c:'#FFF3C4',w:3.4}):'')+(t>.86?sew(ring(109,65,211,167),span(t,.86,.97),{c:'#FFF3C4',w:3.4}):'')}}
};

/* ---------- the little player ---------- */
const mk=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!=null)n.textContent=txt;return n};
function player(name,label){const knot=!!K[name],C=knot?K[name]:S[name],secs=knot?(name==='necktie'?24:C.cap.length*3.2+3):C.cap.length*3.8;
 const box=mk('div','hw'),pic=mk('div','hwpic'),cap=mk('p','hwcap'),row=mk('div','hwrow'),b=mk('button','btn sm go'),r=mk('input'),step=mk('button','btn sm ghost','Next step');
 b.type=step.type='button';r.type='range';r.min=0;r.max=1000;r.value=1000;r.setAttribute('aria-label','Move through the clip: '+label);cap.setAttribute('aria-live','polite');pic.setAttribute('role','img');pic.setAttribute('aria-label','Drawn clip: '+label);
 let t=1,on=false,last=0,shown=-1;
 const paint=()=>{pic.innerHTML=`<svg viewBox="0 0 ${W} ${C.H}" xmlns="${NS}" aria-hidden="true"><rect width="${W}" height="${C.H}" rx="14" fill="${PAPER}"/>${knot?knotSvg(name,t):C.svg(t)}</svg>`;
  let i=0;while(i<C.cap.length-1&&t>=C.cap[i+1][0])i++;if(i!==shown){shown=i;cap.textContent=(i+1)+'. '+C.cap[i][1]}r.value=Math.round(t*1000)};
 const lab=()=>{b.textContent=on?'Pause':t>=1?'Play':'Keep playing'};
 const stop=()=>{on=false;lab()};
 const tick=n=>{if(!on)return;if(!box.isConnected||!box.offsetParent){stop();return}t=Math.min(1,t+Math.min(.1,(n-last)/1000)/secs);last=n;paint();if(t>=1)stop();else requestAnimationFrame(tick)};
 b.addEventListener('click',()=>{if(on){stop();return}if(t>=1)t=0;on=true;last=performance.now();lab();requestAnimationFrame(tick)});
 r.addEventListener('input',()=>{on=false;t=r.value/1000;paint();lab()});
 /* shows each step finished, for anyone who wants no motion */
 step.addEventListener('click',()=>{on=false;const e=C.cap.map((c,i)=>i<C.cap.length-1?C.cap[i+1][0]-.002:1);t=t>=1?e[0]:(e.find(x=>x>t+.003)??1);paint();lab()});
 row.append(b,step,r);box.append(pic,cap,row);paint();lab();return box}
function links(list){const d=mk('div','hwlinks');d.appendChild(mk('b',null,'See a real person do it'));d.appendChild(mk('span','tagp adult','With a grown-up'));const u=mk('ul','links');for(const[t,h,n]of list){const li=mk('li'),a=mk('a',null,t);a.href=h;a.target='_blank';a.rel='noopener';li.append(a,n?' ('+n+')':'');u.appendChild(li)}d.appendChild(u);return d}

const REEL=['Sewing tips reel','https://www.instagram.com/reel/Dem5AmdzJnG/','fashionmastery_ on Instagram'];
const SEW=[
 ['hidden','Gap in a seam or pillow','Hidden stitch','For a pillow, a lining or a hem that came open. Also called a ladder stitch, because it looks like a ladder until you pull it.',[['Ladder stitch for softies','https://www.shinyhappyworld.com/2011/02/how-to-ladder-stitch-the-invisible-way-to-stitch-up-softies.html','Shiny Happy World'],REEL]],
 ['toy','Torn stuffed animal','Closing stitch','For a rip in a stuffed animal. It is the hidden stitch, worked up both sides of the tear.',[['Ladder stitch for softies','https://www.shinyhappyworld.com/2011/02/how-to-ladder-stitch-the-invisible-way-to-stitch-up-softies.html','Shiny Happy World'],REEL]],
 ['star','Small hole','Star stitch','For a small round hole in jeans or a jacket. The mend turns into a star flower. Try thread that changes color.',[REEL]],
 ['seam','Popped seam','Seam-repair stitch','For pants, sleeves or a shirt side where the thread broke but the cloth did not rip.',[['Repair a damaged seam','https://www.professorpincushion.com/professorpincushion/repair-a-damaged-seam/','Professor Pincushion'],REEL]],
 ['knit','Sweater opening','Joining stitch','For a sweater edge that came apart. You can also use it to turn a button-up sweater into a pullover.',[REEL]],
 ['darn','Round hole in a sock','Darning','For socks, sweaters and elbows. You weave new cloth right over the hole.',[['Woven darning, step by step','https://www.ifixit.com/Guide/Woven+Darn+a+Hole+in+a+Knit/185402','iFixit, photos and short clips']]],
 ['patch','Big hole','Patch','For a hole wider than about two fingers, like a jeans knee.',[['Hand stitch a patch','https://www.ifixit.com/Guide/How+to+Hand+Stitch+a+Patch+to+Clothing/172554','iFixit, photos'],['Running stitch and other hand stitches','https://mellysews.com/?p=727','Melly Sews']]]];
const SL='https://scoutlife.org/',AOM='https://www.artofmanliness.com/skills/outdoors/7-basic-knots-every-man-should-know/';
const KN=[
 [['square','Square knot']],
 [['overhand','Overhand knot'],['figure8','Figure 8']],
 [['halfhitch','Two half hitches'],['clove','Clove hitch'],['tautline','Taut-line hitch']],
 [['bowline','Bowline'],['sheetbend','Sheet bend']]];
const KL={square:[['Square knot',SL+'outdoors/outdoorarticles/147528/how-to-tie-a-square-knot/','Scout Life']],
 overhand:[['Overhand knot','https://www.animatedknots.com/overhand-knot','Animated Knots']],
 figure8:[['Figure 8 knot','https://www.animatedknots.com/figure-8-knot','Animated Knots'],['Seven basic knots, with figure 8',AOM,'The Art of Manliness']],
 halfhitch:[['Two half hitches',SL+'video-audio/147948/how-to-tie-the-two-half-hitches-knot/','Scout Life']],
 clove:[['Clove hitch',SL+'video-audio/147842/how-to-tie-the-clove-hitch/','Scout Life']],
 tautline:[['Taut-line hitch',SL+'video-audio/147978/how-to-tie-a-taut-line-hitch/','Scout Life']],
 bowline:[['Bowline',SL+'video-audio/147687/how-to-tie-the-bowline-knot/','Scout Life']],
 sheetbend:[['Sheet bend',SL+'video-audio/147829/how-to-tie-the-sheet-bend-knot/','Scout Life']],
 necktie:[['How to tie a tie: four-in-hand, half Windsor and Windsor','https://www.artofmanliness.com/style/clothing/how-to-tie-a-tie/','The Art of Manliness']]};

function sewingTips(){const v=document.getElementById('v-remake');if(!v)return;
 const d=mk('details','card c-red');d.id='sewingTips';d.appendChild(mk('summary',null,'Sewing tips: how to fix a hole'));const body=mk('div','body');d.appendChild(body);
 const p=mk('p');p.append(mk('span','tagp adult','With a grown-up'),' Needles and scissors are sharp. Count your needles and pins when you finish.');body.append(p,mk('p','small','What kind of hole is it?'));
 const seg=mk('div','seg wardseg');seg.setAttribute('role','group');seg.setAttribute('aria-label','Kind of hole');body.appendChild(seg);
 SEW.forEach(([k,tab,title,why,ls],i)=>{const pn=mk('div','tabpanel');pn.hidden=i>0;pn.append(mk('h3',null,title),mk('p',null,why),player(k,title),links(ls));body.appendChild(pn);
  const b=mk('button',i?null:'on',tab);b.type='button';b.setAttribute('aria-pressed',String(!i));b.addEventListener('click',()=>{[...seg.children].forEach(x=>{x.classList.toggle('on',x===b);x.setAttribute('aria-pressed',String(x===b))});body.querySelectorAll(':scope>.tabpanel').forEach(x=>x.hidden=x!==pn)});seg.appendChild(b)});
 const lead=v.querySelector('.lead');lead?lead.after(d):v.prepend(d)}
function knots(){const d=[...document.querySelectorAll('#v-crafts details.card')].find(x=>x.querySelector(':scope>summary')?.textContent.trim()==='Knots');if(!d)return;
 const body=d.querySelector('.body'),seg=body.querySelector('.wardseg');const ps=[...body.querySelectorAll(':scope>.tabpanel')];
 ps.forEach((p,i)=>{for(const[k,l]of KN[i]||[]){p.append(mk('h3',null,'Watch: '+l),player(k,l),links(KL[k]))}});
 const pn=mk('div','tabpanel');pn.hidden=true;pn.append(mk('h3',null,'How to tie a tie'),mk('p',null,'This is the four-in-hand, the easiest necktie knot. It ends up a little lopsided, and that is how it should look.'));
 const w=mk('p');w.append(mk('span','tagp adult','With a grown-up'),' Practice around a chair back first. Only tie a tie on yourself, and never pull a tie someone is wearing. Take it off before you run, climb or sleep.');pn.append(w,player('necktie','How to tie a tie'),links(KL.necktie));
 const tips=mk('ul');for(const s of['Too long or too short? Start again with the wide end a little higher or lower. The tip should reach your belt.','To take it off, hold the knot and pull the narrow end back out.'])tips.appendChild(mk('li',null,s));pn.append(tips);body.appendChild(pn);
 const b=mk('button',null,'Necktie');b.type='button';seg.appendChild(b);
 b.addEventListener('click',()=>{[...seg.children].forEach(x=>x.classList.toggle('on',x===b));body.querySelectorAll(':scope>.tabpanel').forEach(x=>x.hidden=x!==pn)});
 /* the older tabs only know about their own panels, but they hide every .tabpanel in the card, ours included */
}
const css=mk('style');css.textContent='.hw{max-width:460px;margin:10px auto 14px}#v-remake .pagebar{margin-top:10px}.hwpic svg{display:block;width:100%;height:auto;border:1px solid var(--line);border-radius:14px}.hwcap{font-weight:600;margin:10px 0;min-height:3em}.hwrow{display:flex;flex-wrap:wrap;gap:8px;align-items:center}.hwrow input[type=range]{flex:1 1 140px;min-width:120px;min-height:40px;accent-color:var(--indigo)}.hwlinks{margin:0 0 18px}.hwlinks b{margin-right:8px}';
document.head.appendChild(css);
window.BL_HOWTO={K,S,rope,knotSvg};
const init=()=>{sewingTips();knots()};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
