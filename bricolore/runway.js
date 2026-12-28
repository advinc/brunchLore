/* BricoLore runway contest: everyone styles a look for the same theme, the looks walk the runway,
   then everyone gives stars for color, creativity and theme. Most stars wins; a tie means both win.
   Ways to play: same phone (pass it around), Game Center friends (turn-based, invite only),
   Game Center nearby (live, in the same room). Online games send only the doll's choices:
   no photos, no drawings, no typed words. Everything that arrives is checked before it is drawn. */
(()=>{const B=window.BRI;if(!B)return;const $=s=>document.querySelector(s);
// A full browser skips these small notes instead of stopping the game.
const keep=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
const THEMES=['Space prom','Snow day','Red carpet','Beach party','Rainy day','Pajama party','Hero picnic','Under the sea','Jungle explorer','Royal ball','Rock star','Garden tea party','Sports day','First day of school','Spooky night','Winter holiday','Spring flowers','Desert adventure','Robot future','Fairy forest','Dino dig','Pirate ship','Camping trip','Birthday party','Museum day','Farm day','Ski trip','Carnival','Wedding guest','Twin day','All one color','Rainbow everything','Stripes and dots','Grandma\'s closet','Made from old clothes','Cozy and comfy','Fancy hats','Animal friends','Cool for summer','Things that go','Sunday best','Job of my dreams','Picnic in the park','Movie night','Music festival','Ice skating','Fall leaves','Royal knight'];
const CATS=[['color','Color'],['idea','Creativity'],['theme','Theme']],LET='ABCDEF';
const esc=t=>String(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const okC=c=>typeof c==='string'&&/^#[0-9a-fA-F]{3,8}$/.test(c)?c:'#cccccc';
const num=(v,a,b,d=0)=>{v=+v;return isFinite(v)?Math.max(a,Math.min(b,v)):d};
const has=(o,k)=>typeof k==='string'&&Object.prototype.hasOwnProperty.call(o,k);
const pick=(v,o,d)=>has(o,v)?v:d;
const ESH={almond:1,round:1,big:1,sleepy:1,cat:1};
/* A look, checked. Online looks keep only known choices; same-phone looks keep drawings and own characters too. */
function clean(s,local){s=s&&typeof s==='object'?s:{};const K=B.keys,pr={};
 if(s.prop&&typeof s.prop==='object')for(const k of['head','shoulders','arms','waist','hips','legs'])if(k in s.prop)pr[k]=num(s.prop[k],.45,2.4,1);
 const items=(Array.isArray(s.items)?s.items:[]).slice(0,40).filter(it=>it&&has(K.G,it.t)).map((it,j)=>{const o={id:j+1,t:it.t,pat:pick(it.pat,K.PATS,'solid'),c1:okC(it.c1),c2:okC(it.c2),dx:num(it.dx,-400,400),dy:num(it.dy,-700,700),strokes:[]};
  if(local){if(it.pat==='image'&&typeof it.img==='string'&&/^data:image\/(png|jpeg|webp);base64,/.test(it.img)){o.pat='image';o.img=it.img}
   if(Array.isArray(it.strokes))o.strokes=it.strokes.slice(0,200).filter(q=>q&&Array.isArray(q.p)).map(q=>({c:okC(q.c),w:num(q.w,1,40,3),p:q.p.slice(0,600).filter(Array.isArray).map(z=>[num(z[0],-50,450),num(z[1],-50,650)])}))}
  return o});
 return{doll:pick(s.doll,K.BODIES,'kidg'),size:pick(s.size,K.SIZESB,'reg'),skin:okC(s.skin),hair:pick(s.hair,K.HAIR,'short'),hairColor:okC(s.hairColor),eye:okC(s.eye),face:pick(s.face,K.FACES,'oval'),eyeShape:pick(s.eyeShape,ESH,'almond'),prop:pr,items,hairX:window.HAIRX&&s.hairX?HAIRX.clean(s.hairX,!local):null,custom:local&&typeof s.custom==='string'&&/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(s.custom)?s.custom:'',name:''}}
function cleanState(x,local){if(!x||typeof x!=='object'||x.v!==1||!Array.isArray(x.names))return null;const n=Math.min(6,x.names.length);if(n<2)return null;
 const r={v:1,theme:String(x.theme||'Free style').slice(0,60),names:x.names.slice(0,n).map((t,i)=>String(t||'Player '+(i+1)).slice(0,40)),phase:['style','vote','done'].includes(x.phase)?x.phase:'style',looks:[],stars:[],gone:[]};
 for(let i=0;i<n;i++){r.looks.push(x.looks&&x.looks[i]?clean(x.looks[i],local):null);
  const st=x.stars&&x.stars[i];let o=null;if(st&&typeof st==='object'){o={};for(let j=0;j<n;j++)if(j!==i&&Array.isArray(st[j]))o[j]=[0,1,2].map(k=>num(st[j][k],1,5,3))}r.stars.push(o)}
 r.gone=(Array.isArray(x.gone)?x.gone:[]).map(Number).filter(i=>Number.isInteger(i)&&i>=0&&i<n);return r}

/* a runway look must be a full outfit: a top and a bottom, or a dress, tunic or full-body costume */
const FULL=['dress','tunic','ghost','snowman','vehicle','bus','firetruck','train','robotbox'];
function fullOutfit(l){const t=l.items.map(i=>i.t),G=B.keys.G;return t.some(x=>FULL.includes(x))||(t.some(x=>G[x].tabs==='top')&&t.some(x=>G[x].tabs==='bottom'))}
/* ---------- the contest itself ---------- */
let S=null,M={mode:'local'},theme=localStorage.getItem('bricolore-rw-theme')||THEMES[Math.floor(Math.random()*THEMES.length)],showDone=false,stars={};
const live=i=>!S.gone.includes(i);
const players=()=>S.names.map((_,i)=>i).filter(live);
function needs(s=S){const P=s.names.map((_,i)=>i).filter(i=>!s.gone.includes(i));
 if(s.phase==='style')return P.filter(i=>!s.looks[i]);
 if(s.phase==='vote')return P.filter(i=>!s.stars[i]&&P.some(j=>j!==i&&s.looks[j]));return[]}
function advance(s){const P=s.names.map((_,i)=>i).filter(i=>!s.gone.includes(i));
 if(P.length<2&&s.phase!=='done'){s.phase='done';return s}
 if(s.phase==='style'&&!needs(s).length)s.phase='vote';
 if(s.phase==='vote'&&!needs(s).length)s.phase='done';return s}
function apply(s,i,a){s=JSON.parse(JSON.stringify(s));if(!needs(s).includes(i))return s;
 if(s.phase==='style'&&a.look)s.looks[i]=a.look;
 if(s.phase==='vote'&&a.stars){const o={};for(const j in a.stars)if(+j!==i&&s.looks[j])o[j]=a.stars[j].map(v=>num(v,1,5,3));s.stars[i]=o}
 return advance(s)}
function totals(s=S){const t=s.names.map(()=>0);s.stars.forEach((o,i)=>{if(o)for(const j in o)t[j]+=o[j].reduce((a,b)=>a+b,0)});return t}
function winners(s=S){const t=totals(s),P=s.names.map((_,i)=>i).filter(i=>s.looks[i]);if(!P.length)return[];const m=Math.max(...P.map(i=>t[i]));return P.filter(i=>t[i]===m)}
function fresh(names){return advance({v:1,theme,names,phase:'style',looks:names.map(()=>null),stars:names.map(()=>null),gone:[]})}

/* ---------- Game Center bridge (only in the iPhone and iPad app) ---------- */
const GC=!!(window.BRICO_GC&&window.webkit?.messageHandlers?.gc);
const gc=o=>{try{window.webkit.messageHandlers.gc.postMessage(o)}catch(e){}};
if(GC){document.documentElement.classList.add('gc');if(localStorage.getItem('bricolore-gc'))setTimeout(()=>gc({cmd:'auth'}),1500)}
function rec(){try{return JSON.parse(localStorage.getItem('bricolore-rw'))||{played:0,wins:0,done:[]}}catch(e){return{played:0,wins:0,done:[]}}}
function finished(){if(!S||S.phase!=='done'||M.me==null||M.mode==='local')return;const key=(M.mode==='turn'?M.id:'live-'+M.started),r=rec();r.done=r.done||[];if(r.done.includes(key))return;
 r.done.push(key);r.done=r.done.slice(-60);r.played++;if(winners().includes(M.me))r.wins++;keep('bricolore-rw',JSON.stringify(r));gc({cmd:'result',wins:r.wins,played:r.played})}
/* the local player did something */
function act(a){if(M.mode==='local'){S=apply(S,needs()[0],a);if(a.look)B.newLook();draw();return}
 const me=M.me;if(M.mode==='live'){if(M.host){S=apply(S,me,a);sendState()}else{gc({cmd:'send',data:JSON.stringify({t:'act',a})});M.sent=true}draw();return}
 /* turn-based */
 S=apply(S,me,a);passOn()}
function passOn(){const d=JSON.stringify(S);
 if(S.phase==='done'){gc({cmd:'endMatch',id:M.id,data:d,winners:winners()});M.myTurn=false;draw();return}
 const n=needs();if(n.includes(M.me)){gc({cmd:'save',id:M.id,data:d});draw();return}
 if(n.length){gc({cmd:'endTurn',id:M.id,data:d,next:n[0]});M.myTurn=false}draw()}
function sendState(){gc({cmd:'send',data:JSON.stringify({t:'state',s:S})});finished()}
window.RW={
 onRoute(v){bar()},
 gcAuth(o){if(o.ok){keep('bricolore-gc','1');if(o.multi===false)B.say('Online play is turned off','Screen Time on this device doesn\'t allow playing with others. You can still play on the same phone.')}
  else if(M.wantGC){B.say('Game Center isn\'t on','Ask a grown-up to sign in to Game Center in Settings. You can still play on the same phone.')}M.wantGC=false},
 gcError(o){B.toast(String(o&&o.msg||'Game Center had a problem').slice(0,120))},
 gcTurn(o){if(!o||typeof o.id!=='string')return;const ps=Array.isArray(o.players)?o.players:[],me=ps.findIndex(p=>p&&p.me);
  let s=null;try{s=o.data?cleanState(JSON.parse(o.data),false):null}catch(e){}
  if(!s)s=fresh(ps.map((p,i)=>String(p&&p.name||'Friend '+(i+1))));else ps.forEach((p,i)=>{if(p&&p.name&&i<s.names.length)s.names[i]=String(p.name).slice(0,40)});
  ps.forEach((p,i)=>{if(p&&p.gone&&i<s.names.length&&!s.gone.includes(i))s.gone.push(i)});advance(s);
  if(o.ended)s.phase='done';S=s;M={mode:'turn',id:o.id,me:me<0?null:me,myTurn:!!o.myTurn&&!o.ended};showDone=false;stars={};
  if(location.hash!=='#runway')location.hash='runway';
  if(M.myTurn&&S.phase==='done')passOn();else if(M.myTurn&&!needs().includes(M.me))passOn();
  finished();draw()},
 gcLive(o){const ps=Array.isArray(o&&o.players)?o.players:[],me=ps.findIndex(p=>p&&p.me);if(ps.length<2||me<0)return;
  M={mode:'live',me,host:me===0,started:Date.now(),names:ps.map((p,i)=>String(p.name||'Player '+(i+1)).slice(0,40))};showDone=false;stars={};
  if(M.host){S=fresh(M.names);sendState()}else S=null;if(location.hash!=='#runway')location.hash='runway';draw()},
 gcRecv(o){if(M.mode!=='live'||!o)return;let m=null;try{m=JSON.parse(o.data)}catch(e){return}if(!m)return;const from=+o.from;
  if(m.t==='state'&&from===0&&!M.host){const s=cleanState(m.s,false);if(s){if(M.started&&M.started_theme!==s.theme)M.started_theme=s.theme;S=s;M.sent=false;finished();draw()}}
  else if(m.t==='act'&&M.host&&S&&Number.isInteger(from)&&from>0&&from<S.names.length){const a={};if(m.a&&m.a.look)a.look=clean(m.a.look,false);if(m.a&&m.a.stars&&typeof m.a.stars==='object'){a.stars={};for(const j in m.a.stars)if(Array.isArray(m.a.stars[j]))a.stars[j]=m.a.stars[j]}
   S=apply(S,from,a);sendState();draw()}},
 gcGone(o){if(M.mode!=='live')return;const i=+o.i;if(!S){if(i===0){B.toast('The host left the contest');M={mode:'local'};draw()}return}
  if(i===0&&!M.host){B.toast('The host left the contest');S.phase='done';draw();return}
  if(M.host&&Number.isInteger(i)&&!S.gone.includes(i)){S.gone.push(i);advance(S);sendState();draw()}}
};

/* ---------- drawing ---------- */
const box=()=>$('#rwBox');
const mini=(s,pre)=>B.miniSVG(s,pre);
function starRow(j,k,v){return`<div class="rwstars" role="radiogroup" aria-label="${CATS[k][1]}"><span>${CATS[k][1]}</span>${[1,2,3,4,5].map(n=>`<button type="button" role="radio" aria-checked="${v===n}" aria-label="${n} star${n>1?'s':''}" data-j="${j}" data-k="${k}" data-n="${n}" class="${v>=n?'on':''}">★</button>`).join('')}</div>`}
function setup(){const ws=JSON.parse(localStorage.getItem('bricolore-rw-names')||'null')||['',''];
 return`<div class="rwtheme"><span class="small">This contest's theme</span><b id="rwTheme">${esc(theme)}</b><button type="button" class="btn ghost" id="rwNewTheme">New theme</button></div>
 <div class="seg wardseg" id="rwHow" role="group" aria-label="How to play"><button type="button" class="${M.how!=='gc'?'on':''}" data-h="local">Same phone</button><button type="button" class="${M.how==='gc'?'on':''}" data-h="gc">With friends</button></div>
 ${M.how==='gc'?(GC?`<p class="small">Play with your Game Center friends. Only friends you invite can join. No chat, no photos: just the looks.</p>
  <div class="kidbar rw2"><button type="button" class="btn" id="rwFriends">Invite a friend</button><button type="button" class="btn" id="rwNearby" style="background:var(--blue);border-color:var(--blue)">Play nearby</button></div>
  <p class="small">Invite a friend: you take turns, whenever you each have time. Game Center tells you when it's your turn. Play nearby: friends in the same room play together, right now.</p>
  <button type="button" class="btn ghost" id="rwMine">My contests</button>`:`<p class="small">Playing with friends online works in the BricoLore app for iPhone and iPad, through Game Center. Here you can play on the same phone or computer.</p>`)
 :`<p class="small">Pass the phone around. Each player styles a look, then everyone gives stars.</p><div id="rwNames">${ws.map((w,i)=>`<label for="rwN${i}">Player ${i+1}</label><input type="text" id="rwN${i}" maxlength="20" value="${esc(w)}" placeholder="Name or nickname">`).join('')}</div>
  <div class="row"><button type="button" class="btn ghost" id="rwAdd"${ws.length>=6?' disabled':''}>Add a player</button><button type="button" class="btn ghost" id="rwLess"${ws.length<=2?' disabled':''}>One less</button></div>
  <button type="button" class="btn" id="rwStart" style="width:100%;margin-top:10px">Start the contest</button>`}
 <p class="small" id="rwRec">${(()=>{const r=rec();return r.played?`Online contests: ${r.played} played, ${r.wins} won.`:''})()}</p>`}
function styleStep(i){const nm=esc(S.names[i]),cur=B.st;
 return`<h3 class="rwh">${nm}, it's your turn</h3><p>Style a look for <b>${esc(S.theme)}</b>. Go to Design, dress the doll, then come back here.</p>
 <div class="rwmini">${mini(cur,'rwc')}</div>
 <div class="kidbar rw2"><a class="btn ghost" href="#design" id="rwGoDesign">Style on Design</a><button type="button" class="btn" id="rwEnter">Enter this look</button></div>
 ${M.mode!=='local'?'<p class="small">Online, your look is sent without photos or drawings. Uploaded characters show as a doll.</p>':''}`}
function passStep(i){return`<h3 class="rwh">Pass the phone to ${esc(S.names[i])}</h3><p class="small">No peeking at the other looks until the runway show!</p><button type="button" class="btn" id="rwReady" style="width:100%">I'm ${esc(S.names[i])}, I'm ready</button>`}
function show(){const L=players().filter(i=>S.looks[i]);return`<div class="rwstage" id="rwStage" aria-label="Runway show">${L.map((i,k)=>`<div class="rwwalker" style="animation-delay:${k*2.6}s"><div class="rwm">${mini(S.looks[i],'rw'+i)}</div><span>Look ${LET[k]}</span></div>`).join('')}<div class="rwspot"></div></div>
 <button type="button" class="btn ghost" id="rwReplay">Watch again</button>`}
function voteStep(i){const L=players().filter(j=>S.looks[j]);stars=stars||{};
 return`<h3 class="rwh">${esc(S.names[i])}, give stars</h3><p class="small">Theme: <b>${esc(S.theme)}</b>. You don't rate your own look.</p>
 <div class="rwgrid rwvote">${L.map((j,k)=>j===i?'':`<div class="rwcard"><div class="rwm">${mini(S.looks[j],'rv'+j)}</div><b>Look ${LET[k]}</b>${[0,1,2].map(c=>starRow(j,c,(stars[j]||[])[c]||0)).join('')}</div>`).join('')}</div>
 <button type="button" class="btn" id="rwVote" style="width:100%">Send my stars</button>`}
function results(){const t=totals(),w=winners(),L=players().filter(i=>S.looks[i]).sort((a,b)=>t[b]-t[a]);
 return`<h3 class="rwh">${w.length>1?'It\'s a tie! You all win':esc(S.names[w[0]]??'')+' wins!'}</h3><p class="small">Theme: <b>${esc(S.theme)}</b></p>
 <div class="rwgrid">${L.map(i=>`<div class="rwcard${w.includes(i)?' win':''}">${w.includes(i)?'<div class="rwcrown" aria-label="Winner">♛</div>':''}<div class="rwm">${mini(S.looks[i],'rr'+i)}</div><b>${esc(S.names[i])}</b><span class="small">${t[i]} stars</span></div>`).join('')}</div>
 <div class="kidbar rw2">${M.mode==='local'?'<button type="button" class="btn" id="rwAgain">Play again</button>':''}<button type="button" class="btn ghost" id="rwExit">${M.mode==='local'?'New players':'Done'}</button></div>`}
function wait(t){return`<h3 class="rwh">${t}</h3><p class="small">Theme: <b>${esc(S?S.theme:theme)}</b></p>${M.mode==='turn'?'<p class="small">Game Center tells you when it\'s your turn. You can keep making things in the meantime.</p><button type="button" class="btn ghost" id="rwMine">My contests</button>':''}<button type="button" class="btn ghost" id="rwExit">Leave</button>`}
function draw(){const b=box();if(!b)return;let h='';
 if(!S)h=M.mode==='live'?wait('Getting the theme…'):setup();
 else if(S.phase==='done'&&!showDone)h=`<h3 class="rwh">Runway time!</h3>${show()}<button type="button" class="btn" id="rwSeeWin" style="width:100%">See who won</button>`;
 else if(S.phase==='done')h=results();
 else{const n=needs();
  if(M.mode==='local'){const i=n[0];if(S.phase==='style')h=M.ready===i?styleStep(i):passStep(i);else h=M.ready===i?voteStep(i):(M.shown?passStep(i):`<h3 class="rwh">Runway time!</h3>${show()}<button type="button" class="btn" id="rwToVote" style="width:100%">Give stars</button>`)}
  else{const me=M.me,mine=n.includes(me)&&(M.mode==='live'?!M.sent:M.myTurn);
   if(!mine){const who=n.filter(i=>i!==me).map(i=>esc(S.names[i]));h=wait(who.length?`Waiting for ${who.join(', ')}`:'Waiting…')}
   else if(S.phase==='style')h=styleStep(me);
   else h=M.shown?voteStep(me):`<h3 class="rwh">Runway time!</h3>${show()}<button type="button" class="btn" id="rwToVote" style="width:100%">Give stars</button>`}}
 b.innerHTML=h;bar()}
/* a small bar on the Design page while it's someone's turn to style */
function bar(){const r=$('#rwBar');if(!r)return;const v=location.hash.slice(1)||'design';let on=false,nm='';
 if(S&&S.phase==='style'&&v==='design'){const n=needs();if(M.mode==='local'&&M.ready===n[0]){on=true;nm=S.names[n[0]]}else if(M.mode!=='local'&&n.includes(M.me)&&(M.mode==='live'?!M.sent:M.myTurn)){on=true;nm=S.names[M.me]}}
 r.hidden=!on;if(on){r.querySelector('b').textContent=S.theme;r.querySelector('i').textContent=nm}}

/* ---------- taps ---------- */
function names(){return[...document.querySelectorAll('#rwNames input')].map(x=>x.value.trim())}
document.addEventListener('click',e=>{const t=e.target.closest('button,a');if(!t||!t.closest('#rwBox,#rwBar'))return;const id=t.id;
 if(id==='rwNewTheme'){let n;do n=THEMES[Math.floor(Math.random()*THEMES.length)];while(n===theme);theme=n;keep('bricolore-rw-theme',theme);$('#rwTheme').textContent=theme}
 else if(t.dataset.h){M.how=t.dataset.h;draw()}
 else if(id==='rwAdd'||id==='rwLess'){const w=names();if(id==='rwAdd')w.push('');else w.pop();keep('bricolore-rw-names',JSON.stringify(w));draw()}
 else if(id==='rwStart'){const w=names().map((x,i)=>x||'Player '+(i+1));keep('bricolore-rw-names',JSON.stringify(names()));M={mode:'local',how:'local'};S=fresh(w);showDone=false;stars={};B.newLook();draw()}
 else if(id==='rwFriends'||id==='rwNearby'||id==='rwMine'){M.wantGC=true;keep('bricolore-rw-theme',theme);gc({cmd:id==='rwNearby'?'nearby':'friends'})}
 else if(id==='rwReady'){M.ready=needs()[0];stars={};draw();if(S.phase==='style')B.toast('Tap "Style on Design" to make your look')}
 else if(id==='rwEnter'){const look=clean(B.st,M.mode==='local');if(!look.custom&&!fullOutfit(look)){B.say('Finish the outfit first','A runway look needs a top and a bottom, or a dress or full costume. Go to Design, finish the outfit, then tap "Enter this look".');return}M.ready=null;act({look})}
 else if(id==='rwToVote'){M.shown=true;if(M.mode==='local')M.ready=null;draw()}
 else if(id==='rwReplay'){const s=$('#rwStage');if(s){const c=s.innerHTML;s.innerHTML='';void s.offsetWidth;s.innerHTML=c}}
 else if(t.dataset.n){const j=t.dataset.j,k=+t.dataset.k;stars[j]=stars[j]||[0,0,0];stars[j][k]=+t.dataset.n;const card=t.closest('.rwstars');card.outerHTML=starRow(j,k,+t.dataset.n)}
 else if(id==='rwVote'){const i=M.mode==='local'?needs()[0]:M.me,L=players().filter(j=>S.looks[j]&&j!==i);
  if(L.some(j=>!stars[j]||stars[j].some(v=>!v))){B.say('A few stars are missing','Give every look stars for color, creativity and theme.');return}
  const a={stars:{}};L.forEach(j=>a.stars[j]=stars[j].slice());stars={};M.shown=M.mode==='local';M.ready=null;act(a);if(S.phase==='done'){showDone=false;draw()}}
 else if(id==='rwSeeWin'){showDone=true;draw();finished()}
 else if(id==='rwAgain'){S=fresh(S.names);let n;do n=THEMES[Math.floor(Math.random()*THEMES.length)];while(n===theme);theme=n;S.theme=n;M.ready=null;M.shown=false;showDone=false;B.newLook();draw()}
 else if(id==='rwExit'){if(M.mode==='live')gc({cmd:'leave'});S=null;M={mode:'local',how:M.mode==='local'?'local':'gc'};draw()}
 else if(id==='rwBarGo'){location.hash='runway'}});
draw();})();
