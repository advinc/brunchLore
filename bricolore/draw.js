/* BricoLore: How to draw. Step-by-step lessons drawn line by line, plus "Draw anything" (type, speak, upload or snap).
   Each step adds shapes. g:1 = light guide line you erase later. Shapes: c circle, e ellipse, l line, p path, t text. */
(()=>{const $=s=>document.querySelector(s);const NS='http://www.w3.org/2000/svg';
const mir=(d)=>d; // paths below are written out in full for both sides
const L={
anime:{title:'Anime or comic face',color:'red',vb:'0 0 200 225',steps:[
 ['Draw a circle for the top of the head. Draw lightly: these are guide lines you will erase.',[{t:'c',x:100,y:90,r:60,g:1}]],
 ['Draw a line down the middle and one across, a little below the middle of the circle. The eyes sit on that line.',[{t:'l',x1:100,y1:24,x2:100,y2:205,g:1},{t:'l',x1:36,y1:112,x2:164,y2:112,g:1}]],
 ['Add the jaw. Come down from the sides of the circle and meet in a soft point for the chin.',[{t:'p',d:'M41 102 Q44 150 72 174 Q90 192 100 196 Q110 192 128 174 Q156 150 159 102'}]],
 ['Draw the eyes ON the cross line, one eye-width apart. Anime eyes are big: a thick top lash line, then a tall oval iris.',[{t:'p',d:'M53 108 Q68 95 88 104',sw:4},{t:'p',d:'M147 108 Q132 95 112 104',sw:4},{t:'e',x:72,y:117,rx:10,ry:13},{t:'e',x:128,y:117,rx:10,ry:13},{t:'e',x:72,y:119,rx:5,ry:7,f:1},{t:'e',x:128,y:119,rx:5,ry:7,f:1},{t:'p',d:'M60 131 Q71 134 82 130'},{t:'p',d:'M140 131 Q129 134 118 130'}]],
 ['Nose: just a tiny tick, halfway between the eyes and chin. Mouth: a small curve close under it.',[{t:'p',d:'M101 145 l-3 6 l4 1'},{t:'p',d:'M92 168 Q100 172 108 168'}]],
 ['Ears go between the eye line and the nose. Add the neck: two lines down from under the ears.',[{t:'p',d:'M41 108 q-9 3 -5 19 q3 9 9 9'},{t:'p',d:'M159 108 q9 3 5 19 q-3 9 -9 9'},{t:'p',d:'M80 182 L79 222'},{t:'p',d:'M120 182 L121 222'}]],
 ['Hair sits ABOVE the circle, because hair has volume. Draw the outline, then bangs as pointy clumps.',[{t:'p',d:'M33 118 Q24 22 100 20 Q176 22 167 118'},{t:'p',d:'M40 100 L50 62 L62 94 L76 56 L90 92 L103 50 L116 92 L131 58 L141 94 L152 64 L161 102'}]],
 ['Finish: brows above the eyes, white shine dots in the eyes, a little blush. Erase the guide lines. Done!',[{t:'p',d:'M58 91 Q70 85 83 89'},{t:'p',d:'M142 91 Q130 85 117 89'},{t:'c',x:76,y:112,r:3.5,w:1},{t:'c',x:132,y:112,r:3.5,w:1},{t:'e',x:66,y:146,rx:9,ry:4,pink:1},{t:'e',x:134,y:146,rx:9,ry:4,pink:1}]]]},
real:{title:'Realistic face proportions',color:'orange',vb:'0 0 200 240',steps:[
 ['Draw an egg shape, wider at the top. Draw a line down the middle.',[{t:'e',x:100,y:115,rx:62,ry:85,g:1},{t:'l',x1:100,y1:25,x2:100,y2:205,g:1}]],
 ['The eyes are HALFWAY down the head, not near the top. Most people draw them too high!',[{t:'l',x1:34,y1:115,x2:166,y2:115,g:1}]],
 ['The face is five eyes wide. Eyes go in the 2nd and 4th spaces, so there is one eye-width between them.',[{t:'l',x1:63,y1:109,x2:63,y2:121,g:1},{t:'l',x1:88,y1:109,x2:88,y2:121,g:1},{t:'l',x1:112,y1:109,x2:112,y2:121,g:1},{t:'l',x1:137,y1:109,x2:137,y2:121,g:1},{t:'p',d:'M63 115 Q75 106 88 115 Q75 121 63 115'},{t:'p',d:'M112 115 Q125 106 137 115 Q125 121 112 115'},{t:'c',x:75,y:114,r:4,f:1},{t:'c',x:125,y:114,r:4,f:1}]],
 ['The bottom of the nose is halfway between the eyes and the chin. It is about as wide as the space between the eyes.',[{t:'l',x1:60,y1:158,x2:140,y2:158,g:1},{t:'p',d:'M95 122 L93 148'},{t:'p',d:'M90 151 Q86 158 94 159 Q100 163 106 159 Q114 158 110 151'}]],
 ['The mouth is one third of the way from the nose to the chin. The corners line up under the middle of each eye.',[{t:'l',x1:70,y1:172,x2:130,y2:172,g:1},{t:'p',d:'M78 172 Q90 167 100 170 Q110 167 122 172'},{t:'p',d:'M78 172 Q100 184 122 172'}]],
 ['Ears go from the brow line down to the bottom of the nose. Brows sit just above the eyes.',[{t:'p',d:'M39 104 q-10 2 -8 24 q2 26 10 30'},{t:'p',d:'M161 104 q10 2 8 24 q-2 26 -10 30'},{t:'p',d:'M60 102 Q74 94 90 100'},{t:'p',d:'M140 102 Q126 94 110 100'}]],
 ['Hair starts about a third of the way down from the top. Add the jaw and a neck almost as wide as the jaw. Erase guides.',[{t:'p',d:'M38 120 Q32 30 100 26 Q170 30 162 120 Q150 70 100 62 Q52 66 38 120'},{t:'p',d:'M41 150 Q50 185 80 196 Q100 202 120 196 Q150 185 159 150'},{t:'p',d:'M72 194 L70 236'},{t:'p',d:'M128 194 L130 236'}]]]},
figure:{title:'Fashion figure (9 heads tall)',color:'yellow',vb:'0 0 160 300',steps:[
 ['Fashion drawings are 9 heads tall (real people are about 7½). Mark 10 lines, one head apart.',[...[...Array(10)].map((_,i)=>({t:'l',x1:20,y1:15+i*30,x2:140,y2:15+i*30,g:1})),...[...Array(9)].map((_,i)=>({t:'t',x:8,y:34+i*30,s:String(i+1)}))]],
 ['Head in the first space. Shoulders are 2 heads wide, a little below line 2.',[{t:'e',x:80,y:30,rx:11,ry:15},{t:'p',d:'M75 44 L75 52 M85 44 L85 52'},{t:'p',d:'M52 58 Q80 50 108 58'}]],
 ['Chest at line 3. The waist is the narrowest part, at line 4. Hips are as wide as the shoulders, at line 5.',[{t:'p',d:'M52 58 Q56 80 63 105 Q58 122 56 140 Q80 148 104 140 Q102 122 97 105 Q104 80 108 58'},{t:'l',x1:56,y1:75,x2:104,y2:75,g:1}]],
 ['Legs are half the drawing! Knees at line 7, ankles near line 9, feet reach the bottom.',[{t:'p',d:'M58 140 Q60 170 66 195 Q64 230 70 268 L64 284'},{t:'p',d:'M79 148 Q76 172 74 195 Q74 232 74 268 L78 284'},{t:'p',d:'M81 148 Q84 172 86 195 Q86 232 86 268 L82 284'},{t:'p',d:'M102 140 Q100 170 94 195 Q96 230 90 268 L96 284'}]],
 ['Arms: elbows at the waist, wrists at the hips, fingertips halfway down the thigh.',[{t:'p',d:'M52 60 Q46 82 47 105 Q46 125 50 145 L52 160'},{t:'p',d:'M108 60 Q114 82 113 105 Q114 125 110 145 L108 160'},{t:'c',x:47,y:105,r:3,g:1},{t:'c',x:113,y:105,r:3,g:1}]],
 ['Balance line: a straight line from the neck down. It must land on the standing foot, or your figure will look like it is falling.',[{t:'l',x1:80,y1:52,x2:80,y2:288,g:1,dash:1},{t:'p',d:'M60 286 L72 286 M88 286 L100 286'}]]]},
hands:{title:'Hands (the mitten trick)',color:'green',vb:'0 0 200 210',steps:[
 ['Start with the palm: a rounded square.',[{t:'p',d:'M62 110 Q60 168 80 180 L118 180 Q138 168 136 110 Z',g:1}]],
 ['Draw a mitten shape on top. Fingers are about as long as the palm.',[{t:'p',d:'M62 110 Q60 40 99 38 Q138 40 136 110',g:1}]],
 ['Split it into 4 fingers. The middle finger is longest, the pinky is shortest. Round the tips.',[{t:'p',d:'M62 110 L62 64 Q70 54 78 64 L80 110'},{t:'p',d:'M80 110 L80 46 Q89 34 98 46 L99 110'},{t:'p',d:'M99 110 L99 42 Q108 30 117 42 L118 110'},{t:'p',d:'M118 110 L119 56 Q127 46 135 56 L136 110'}]],
 ['The thumb grows from the side of the palm, low down, and reaches the first knuckle of the pointer finger.',[{t:'p',d:'M136 150 Q160 138 170 112 Q172 100 162 100 Q150 112 136 118'}]],
 ['Add knuckle creases in a curved line, then the palm side. Erase guides.',[{t:'p',d:'M64 84 Q100 70 134 82',g:1},{t:'p',d:'M66 88 l10 0 M83 78 l12 0 M102 76 l12 0 M121 84 l10 0'},{t:'p',d:'M70 112 Q100 108 128 116 M92 180 Q96 150 128 120'}]]]},
folds:{title:'Clothes folds',color:'blue',vb:'0 0 200 200',steps:[
 ['Pipe folds: fabric hanging from one edge (a skirt or curtain) makes tubes. Draw long lines that spread out at the bottom.',[{t:'p',d:'M20 20 L80 20'},{t:'p',d:'M20 20 L12 90 Q22 96 30 90 Q40 98 50 90 Q60 98 70 90 Q80 96 88 90 L80 20'},{t:'p',d:'M33 22 L30 88 M50 22 L50 88 M67 22 L70 88'}]],
 ['Zigzag folds: where fabric bunches (inside an elbow or a scrunched sleeve), draw Z shapes stacked up.',[{t:'p',d:'M120 20 L120 92 M180 20 L180 92'},{t:'p',d:'M124 34 L176 44 L130 54 L174 64 L128 74 L170 84'}]],
 ['Spiral folds: fabric wrapped around an arm or leg makes curves that wrap around the shape.',[{t:'p',d:'M20 120 L20 190 M78 112 L74 192'},{t:'p',d:'M22 130 Q50 122 76 140 M22 150 Q50 142 76 160 M22 170 Q50 162 75 180'}]],
 ['Drop or drape folds: fabric held at two points (a cowl neck, a scarf) hangs in U-shaped curves.',[{t:'c',x:120,y:120,r:3,f:1},{t:'c',x:182,y:120,r:3,f:1},{t:'p',d:'M120 120 Q151 175 182 120 M126 122 Q151 160 176 122 M132 124 Q151 146 170 124'}]],
 ['Tip: folds start at pull points (shoulders, elbows, knees, belts). Shade the inside of each fold a little darker.',[]]]},
hair:{title:'Anime hair',color:'indigo',vb:'0 0 200 210',steps:[
 ['Draw the head circle and a part line on top. Hair grows from the part.',[{t:'c',x:100,y:100,r:58,g:1},{t:'p',d:'M100 42 L84 46',g:1}]],
 ['Draw the hair outline OUTSIDE the circle, so the hair has volume.',[{t:'p',d:'M34 120 Q22 24 100 26 Q178 24 166 120',g:1}]],
 ['Think in big clumps, like leaves or flames, all starting at the part.',[{t:'p',d:'M84 44 Q58 50 46 112 L58 86 Q66 70 84 44'},{t:'p',d:'M84 44 Q80 70 74 104 L90 82 Q92 62 84 44'},{t:'p',d:'M84 44 Q110 56 116 100 L126 82 Q118 56 84 44'},{t:'p',d:'M84 44 Q140 36 156 112 L142 86 Q130 60 84 44'}]],
 ['Add the outside edge and long side locks that fall past the cheeks.',[{t:'p',d:'M84 44 Q30 30 34 120 Q36 160 46 186 L52 150 Q48 128 46 112'},{t:'p',d:'M84 44 Q170 30 166 120 Q164 160 154 186 L148 150 Q152 128 156 112'}]],
 ['Add a few smaller clumps and a zigzag shine band across the top. Erase guides.',[{t:'p',d:'M100 70 L96 92 M132 66 L136 90 M62 74 L60 96'},{t:'p',d:'M54 66 L62 60 L68 68 L76 60 L84 68 L94 60 L102 68 L112 60 L120 68 L130 60 L138 66 L146 62'}]]]}};
const ORDER=['anime','real','figure','hands','folds','hair'];
/* ---- player ---- */
function mk(tag,at){const e=document.createElementNS(NS,tag);for(const k in at)e.setAttribute(k,at[k]);return e}
const num=v=>typeof v==='number'&&isFinite(v)&&v>-50&&v<400;
const okD=d=>typeof d==='string'&&d.length<2000&&/^[MmLlHhVvCcSsQqTtAaZz0-9 ,.\-]+$/.test(d);
function shapeEl(s,state){let e;const ink=state==='new'?'var(--red)':'currentColor';
 if(s.t==='c'&&num(s.x)&&num(s.y)&&num(s.r))e=mk('circle',{cx:s.x,cy:s.y,r:s.r});
 else if(s.t==='e'&&num(s.x)&&num(s.y)&&num(s.rx)&&num(s.ry))e=mk('ellipse',{cx:s.x,cy:s.y,rx:s.rx,ry:s.ry});
 else if(s.t==='l'&&num(s.x1)&&num(s.y1)&&num(s.x2)&&num(s.y2))e=mk('line',{x1:s.x1,y1:s.y1,x2:s.x2,y2:s.y2});
 else if(s.t==='p'&&okD(s.d))e=mk('path',{d:s.d});
 else if(s.t==='t'&&num(s.x)&&num(s.y)){e=mk('text',{x:s.x,y:s.y,'font-size':11,'font-weight':700,fill:'var(--muted,#888)'});e.textContent=String(s.s||'').slice(0,20);return e}
 if(!e)return null;
 const guide=!!s.g;e.setAttribute('fill',s.w?'#fff':s.pink?'rgba(255,120,150,.35)':s.f?ink:'none');
 e.setAttribute('stroke',s.pink?'none':s.w?'none':guide?'#7FB2E5':ink);e.setAttribute('stroke-width',guide?1.2:(num(s.sw)&&s.sw<8?s.sw:2.2));
 e.setAttribute('stroke-linecap','round');e.setAttribute('stroke-linejoin','round');if(guide&&(s.dash||state!=='new'))e.setAttribute('stroke-dasharray','4 4');
 if(state==='new'&&!s.f&&!s.w&&!s.pink){e.setAttribute('pathLength','1');e.setAttribute('class','drawin')}
 return e}
function player(lesson,host){host.innerHTML='';let i=0;const n=lesson.steps.length;
 const svg=mk('svg',{viewBox:lesson.vb||'0 0 200 200',role:'img','aria-label':lesson.title,class:'drawsvg'});
 const cap=document.createElement('p');cap.className='drawcap';cap.setAttribute('aria-live','polite');
 const row=document.createElement('div');row.className='row';
 const bk=document.createElement('button');bk.className='btn sm ghost';bk.textContent='Back';
 const nx=document.createElement('button');nx.className='btn sm';nx.textContent='Next step';
 const cl=document.createElement('label');cl.className='small';const cb=document.createElement('input');cb.type='checkbox';cl.append(cb,' Hide guide lines');
 row.append(bk,nx,cl);host.append(svg,cap,row);
 function render(){svg.innerHTML='';svg.appendChild(mk('rect',{x:-50,y:-50,width:500,height:500,fill:'#fff'}));
  lesson.steps.slice(0,i+1).forEach((st,k)=>(st[1]||[]).forEach(s=>{if(cb.checked&&s.g)return;const e=shapeEl(s,k===i?'new':'old');if(e)svg.appendChild(e)}));
  cap.textContent=`Step ${i+1} of ${n}: ${lesson.steps[i][0]}`;bk.disabled=i===0;nx.textContent=i===n-1?'Start over':'Next step'}
 bk.addEventListener('click',()=>{if(i>0){i--;render()}});nx.addEventListener('click',()=>{i=i===n-1?0:i+1;cb.checked=i===n-1?cb.checked:false;render()});cb.addEventListener('change',render);
 render();return{svg}}
/* ---- lessons into cards ---- */
function init(){const box=$('#drawLessons');if(!box)return;
 const pick=$('#drawPick');const show=k=>{player(L[k],box);[...pick.children].forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.k===k)))};
 ORDER.forEach(k=>{const c=document.createElement('button');c.type='button';c.className='fchip';c.dataset.k=k;c.style.setProperty('--c',`var(--${L[k].color})`);c.textContent=L[k].title;c.addEventListener('click',()=>show(k));pick.appendChild(c)});show(ORDER[0]);
 const q=$('#drawQ'),go=$('#drawGo'),ph=$('#drawPhoto'),th=$('#drawThumb'),msg=$('#drawMsg'),out=$('#drawOut'),mic=$('#drawMic');let photo=null;
 $$('#drawIdeas button').forEach(b=>b.addEventListener('click',()=>{q.value=b.textContent==='a whole body'?'a whole human body standing':'human '+b.textContent;go.click()}));
 ph.addEventListener('change',async e=>{const f=e.target.files[0];if(!f)return;try{photo=await window.BRI.shrink(f,1024,.85);th.src=photo;th.hidden=false;$('#drawClear').hidden=false}catch(x){window.BRI.toast('Could not read that picture')}e.target.value=''});
 $('#drawClear').addEventListener('click',()=>{photo=null;th.hidden=true;$('#drawClear').hidden=true});
 const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
 mic.addEventListener('click',()=>{if(!SR){window.BRI.say('Talk to type','Tap the text box, then tap the microphone on your keyboard and say what you want to draw.');q.focus();return}
  try{const r=new SR();r.lang='en-US';r.interimResults=false;mic.disabled=true;mic.textContent='Listening…';r.onresult=ev=>{q.value=ev.results[0][0].transcript;go.click()};r.onend=()=>{mic.disabled=false;mic.textContent='Speak'};r.onerror=()=>{window.BRI.toast('Try the microphone on your keyboard instead')};r.start()}catch(x){mic.disabled=false;window.BRI.toast('Try the microphone on your keyboard instead')}});
 go.addEventListener('click',async()=>{const B=window.BRI,sample=B.sample,what=q.value.trim().slice(0,200);
  if(!what&&!photo){B.toast('Type what to draw, or add a picture');return}
  if(!sample){B.say('Not available here','Draw anything needs Claude. Open this page on claude.ai while signed in. The lessons above work anywhere.');return}
  if(photo){try{const lim=await sample.limits?.();if(lim&&!lim.images){B.say('Pictures not available','This view can\'t send pictures. Type what you want to draw instead.');return}}catch(x){}}
  go.disabled=true;msg.textContent='Planning your steps…';out.innerHTML='';
  const prompt=`You are a friendly drawing teacher for kids. Teach how to draw ${what?JSON.stringify(what):'the main thing in the photo'}${photo?' (use the photo as the reference)':''} in ${$('#drawStyle').value} style, step by step, starting with simple guide shapes and ending with finished lines.
If it is a human body part (eyes, nose, lips, ears, hands, feet, arms, legs, a body), use correct human anatomy and proportions and name the parts in the steps (for example knuckles, heel, Cupid's bow). Keep bodies clothed or in simple underwear shapes. If the request is unsafe or not for kids, draw a cute cat instead.
Reply with JSON only: {"title": short title, "steps": [5 to 8 steps, each {"say": one short sentence for a kid, "shapes": [shapes added in this step]}], "tip": one short tip}.
Coordinates are in a 200 by 200 box, (0,0) top left. Shapes: {"t":"c","x","y","r"} circle; {"t":"e","x","y","rx","ry"} ellipse; {"t":"l","x1","y1","x2","y2"} line; {"t":"p","d": SVG path using only M L Q C Z commands and numbers}. Add "g":1 to light guide shapes that get erased. Add "f":1 to fill a small shape solid (pupils, nose). Use 1 to 6 shapes per step. Keep everything inside the box and make the final drawing recognisable and well proportioned.`;
  try{const opts={modelTier:'default'};if(photo)opts.images=[B.dataBlob(photo)];const res=await sample.json(prompt,opts);
   const steps=(Array.isArray(res?.steps)?res.steps:[]).slice(0,10).map(s=>[String(s?.say||'').slice(0,200),(Array.isArray(s?.shapes)?s.shapes:[]).slice(0,12)]).filter(s=>s[1].length||s[0]);
   if(!steps.length)throw 0;
   const h=document.createElement('h3');h.textContent=String(res.title||what||'Your drawing').slice(0,80);out.appendChild(h);
   const host=document.createElement('div');out.appendChild(host);const p=player({title:h.textContent,vb:'0 0 200 200',steps},host);
   if(res.tip){const t=document.createElement('p');t.className='small';t.textContent='Tip: '+String(res.tip).slice(0,200);out.appendChild(t)}
   const sv=document.createElement('button');sv.className='btn sm ghost';sv.textContent='Save drawing';sv.addEventListener('click',()=>{const c=p.svg.cloneNode(true);c.setAttribute('xmlns',NS);c.setAttribute('width','800');c.setAttribute('height','800');c.querySelectorAll('[stroke="var(--red)"]').forEach(e=>e.setAttribute('stroke','#222'));c.querySelectorAll('[fill="var(--red)"]').forEach(e=>e.setAttribute('fill','#222'));c.querySelectorAll('[stroke="currentColor"]').forEach(e=>e.setAttribute('stroke','#222'));c.querySelectorAll('[fill="currentColor"]').forEach(e=>e.setAttribute('fill','#222'));B.saveFile('BricoLore-drawing.svg',new Blob([c.outerHTML],{type:'image/svg+xml'}))});out.appendChild(sv);
   msg.textContent='Tap Next step to see each line. Draw along on paper!'}
  catch(e){msg.textContent=e?.code==='rate_limited'?'Claude is busy. Try again in a minute.':'Couldn\'t make steps for that. Try different words.'}
  go.disabled=false});
 q.addEventListener('keydown',e=>{if(e.key==='Enter')go.click()})}
const $$=s=>[...document.querySelectorAll(s)];
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
window.BRI_DRAW={L,player};
})();
