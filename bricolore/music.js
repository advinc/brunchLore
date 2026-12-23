/* BricoLore Music: make an ORIGINAL instrumental in the style of a song you like,
   then add words (a Bible verse, your own, or a topic) and sing along.
   Everything is synthesized here with Web Audio; no song is copied or downloaded. */
(function(){
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const B=()=>window.BRI;

/* ----- styles: tempo, swing, chord progression (scale degrees), drum patterns (16 steps) ----- */
const STYLES={
 pop:{label:'Pop',bpm:112,minor:false,prog:[1,5,6,4],kick:'x...x...x...x...',snare:'....x.......x...',hat:'x.x.x.x.x.x.x.x.',lead:'tri',pad:'saw',bass:'8th'},
 hiphop:{label:'Hip-hop',bpm:88,swing:.12,minor:true,prog:[1,6,3,7],kick:'x.....x...x.....',snare:'....x.......x...',hat:'x.x.x.x.x.xxx.x.',lead:'sine',pad:'tri',bass:'long'},
 gospel:{label:'Gospel',bpm:96,swing:.15,minor:false,prog:[1,4,1,5],kick:'x.....x.x.......',snare:'....x.......x...',hat:'x.xxx.xxx.xxx.xx',lead:'organ',pad:'organ',bass:'walk'},
 lullaby:{label:'Lullaby',bpm:68,minor:false,prog:[1,4,1,5],kick:'',snare:'',hat:'',lead:'box',pad:'sine',bass:'long'},
 rock:{label:'Rock',bpm:126,minor:false,prog:[1,7,4,1],flat7:true,kick:'x.x.....x.x.....',snare:'....x.......x...',hat:'x.x.x.x.x.x.x.x.',lead:'saw',pad:'saw',bass:'8th'},
 country:{label:'Country',bpm:104,minor:false,prog:[1,4,5,1],kick:'x.......x.......',snare:'....x.......x...',hat:'..x...x...x...x.',lead:'pluck',pad:'tri',bass:'boom'},
 latin:{label:'Latin',bpm:100,minor:true,prog:[1,4,5,1],kick:'x..x..x.x..x..x.',snare:'...x..x....x..x.',hat:'x.x.x.x.x.x.x.x.',lead:'pluck',pad:'tri',bass:'tumbao'},
 lofi:{label:'Lo-fi',bpm:76,swing:.18,minor:false,prog:[2,5,1,6],sevenths:true,kick:'x......x..x.....',snare:'....x.......x...',hat:'x.x.x.x.x.x.x.x.',lead:'sine',pad:'tri',bass:'long',vinyl:true}};
const KEYS={C:0,'C#':1,D:2,Eb:3,E:4,F:5,'F#':6,G:7,Ab:8,A:9,Bb:10,B:11};
const VERSES=[
 ['Psalm 118:24','This is the day which the Lord hath made; we will rejoice and be glad in it.'],
 ['Philippians 4:13','I can do all things through Christ which strengtheneth me.'],
 ['Psalm 23:1','The Lord is my shepherd; I shall not want.'],
 ['Joshua 1:9','Be strong and of a good courage; be not afraid, neither be thou dismayed: for the Lord thy God is with thee whithersoever thou goest.'],
 ['Psalm 150:6','Let every thing that hath breath praise the Lord. Praise ye the Lord.'],
 ['Proverbs 3:5','Trust in the Lord with all thine heart; and lean not unto thine own understanding.'],
 ['Psalm 136:1','O give thanks unto the Lord; for he is good: for his mercy endureth for ever.'],
 ['Matthew 5:14','Ye are the light of the world. A city that is set on an hill cannot be hid.'],
 ['1 John 4:19','We love him, because he first loved us.'],
 ['Psalm 46:10','Be still, and know that I am God.'],
 ['Isaiah 40:31','They that wait upon the Lord shall renew their strength; they shall mount up with wings as eagles; they shall run, and not be weary; and they shall walk, and not faint.'],
 ['John 3:16','For God so loved the world, that he gave his only begotten Son, that whosoever believeth in him should not perish, but have everlasting life.']];
const TOPICS=['Friendship','My family','Being brave','Kindness','Sewing and making','The ocean','Snow days','My pet','Trying again','Summer'];
const NATIVE=!!window.BRICO_NATIVE;

const READY={
 'Friendship':['Side by side we walk to school','Sharing snacks and sharing rules','When you laugh, I laugh along','Every day we both get strong','You and me, a team of two','I\'ve got me, and I\'ve got you','You and me, we stick like glue','Friends forever, through and through'],
 'My family':['Breakfast noise and dinner cheer','Hugs at night when you are near','Big or small or far away','Family helps me every day','We are home, we are home','Under one roof, never alone','We are home, we are home','Love is the place where we have grown'],
 'Being brave':['My knees are shaking, that\'s okay','I\'ll take one step anyway','A little scared but standing tall','Brave is trying after all','I can do it, one more try','Lift my chin up to the sky','I can do it, here I go','Brave is something I can grow'],
 'Kindness':['Hold the door and share a smile','Sit with someone for a while','Little words like please and thanks','Fill the world like river banks','Kind is cool, kind is strong','Kindness helps us get along','Kind is cool, pass it on','Spread it out from dusk to dawn'],
 'Sewing and making':['Thread the needle, in and out','Snip the scraps, there is no doubt','Old blue jeans become a bag','Make a flag from one old rag','Stitch by stitch, I make it new','Something old, a dream come true','Stitch by stitch, I make it mine','Hats off to what I have this time'],
 'The ocean':['Waves roll in and waves roll out','Whales are singing, hear them shout','Shells and sand between my toes','Where the sea breeze always blows','Deep blue sea, deep blue sea','Splash and swim along with me','Deep blue sea, so wide and free','The ocean is a friend to me'],
 'Snow days':['Flakes are falling, school is out','Boots and mittens all about','Build a snowman, round and tall','Throw a snowball at the wall','Snow day, snow day, cocoa cup','Sled down fast and climb back up','Snow day, snow day, cheeks so red','Then a blanket and to bed'],
 'My pet':['Wagging tail or fluffy fur','Little bark or happy purr','Waiting by the door for me','Best friend that I\'ll ever see','My pet, my pet, you\'re the best','Snuggle up and take a rest','My pet, my pet, I love you so','Everywhere I go, you go'],
 'Trying again':['I fell down, I missed the shot','Tied my shoe into a knot','Messed it up, I didn\'t quit','Practice makes me better at it','Try again, try again','Count it up from one to ten','Try again, and then once more','That\'s what second chances are for'],
 'Summer':['Sun is high and days are long','Bike rides with a summer song','Popsicles that drip and run','Splashing in the summer sun','Summertime, summertime','Lemonade and climbing vines','Summertime, the sky is blue','So much fun for me and you']};
const S={style:'pop',bpm:112,key:'C',mood:'happy',words:'none',lines:[],title:'',verse:0,buf:null,src:null,ctx:null,t0:0,raf:0,voice:false,dirty:true};

/* ----- tiny helpers ----- */
const midiHz=m=>440*Math.pow(2,(m-69)/12);
function chordFor(deg,minor,flat7,sev){const sc=minor?[0,2,3,5,7,8,10]:[0,2,4,5,7,9,11],get=i=>sc[i%7]+12*Math.floor(i/7),i=deg-1;
 if(flat7&&deg===7)return[10,14,17];const t=[get(i),get(i+2),get(i+4)];if(sev)t.push(get(i+6));return t}
function noiseBuf(ctx){const b=ctx.createBuffer(1,ctx.sampleRate*.5,ctx.sampleRate),d=b.getChannelData(0);let s=7;for(let i=0;i<d.length;i++){s=(s*16807)%2147483647;d[i]=(s/2147483647)*2-1}return b}

/* ----- render the whole song into an AudioBuffer ----- */
async function renderSong(){
 const st=STYLES[S.style],bpm=+S.bpm,spb=60/bpm,step=spb/4,bar=spb*4,key=KEYS[S.key]||0;
 const lines=S.words==='none'?[]:S.lines.filter(Boolean),bars=Math.min(48,2+Math.max(8,lines.length*2)+2);
 const sr=22050,ctx=new OfflineAudioContext(2,Math.ceil(sr*(bars*bar+2)),sr),noise=noiseBuf(ctx);
 const master=ctx.createGain();master.gain.value=.8;
 const comp=ctx.createDynamicsCompressor();master.connect(comp);comp.connect(ctx.destination);
 const sw=i=>i%2?step*(st.swing||0):0;
 const env=(g,t,a,peak,d)=>{g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(peak,t+a);g.gain.exponentialRampToValueAtTime(.0008,t+a+d)};
 function kick(t){const o=ctx.createOscillator(),g=ctx.createGain();o.frequency.setValueAtTime(150,t);o.frequency.exponentialRampToValueAtTime(42,t+.14);env(g,t,.003,.9,.22);o.connect(g).connect(master);o.start(t);o.stop(t+.3)}
 function snare(t){const n=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain();n.buffer=noise;f.type='highpass';f.frequency.value=1600;env(g,t,.002,.35,.16);n.connect(f).connect(g).connect(master);n.start(t);n.stop(t+.25);
  const o=ctx.createOscillator(),g2=ctx.createGain();o.frequency.value=190;env(g2,t,.002,.2,.08);o.connect(g2).connect(master);o.start(t);o.stop(t+.12)}
 function hat(t,v=.12){const n=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain();n.buffer=noise;f.type='highpass';f.frequency.value=7500;env(g,t,.001,v,.045);n.connect(f).connect(g).connect(master);n.start(t);n.stop(t+.08)}
 function tone(type,hz,t,dur,vol,cut=3000){const g=ctx.createGain(),f=ctx.createBiquadFilter();f.type='lowpass';f.frequency.value=cut;f.connect(g);g.connect(master);
  const mk=(w,h,v)=>{const o=ctx.createOscillator();o.type=w;o.frequency.value=h;const gg=ctx.createGain();gg.gain.value=v;o.connect(gg).connect(f);o.start(t);o.stop(t+dur+.4)};
  if(type==='organ'){mk('sine',hz,1);mk('sine',hz*2,.5);mk('sine',hz*3,.25)}else if(type==='box'){mk('sine',hz,1);mk('sine',hz*4,.15)}else if(type==='pluck'){mk('triangle',hz,1);mk('square',hz,.12)}else mk(type==='tri'?'triangle':type==='saw'?'sawtooth':type,hz,1);
  if(type==='box'||type==='pluck'){g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+.005);g.gain.exponentialRampToValueAtTime(.0008,t+Math.min(dur+.3,1.2))}
  else{g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+.03);g.gain.setValueAtTime(vol,t+dur*.85);g.gain.exponentialRampToValueAtTime(.0008,t+dur+.35)}}
 const vib=S.mood==='calm'?.7:S.mood==='hype'?1.15:1;
 for(let b=0;b<bars;b++){
  const t0=.3+b*bar,deg=st.prog[b%st.prog.length],ch=chordFor(deg,st.minor,st.flat7,st.sevenths),root=48+key+ch[0];
  const intro=b<2,outro=b>=bars-2;
  // pad chord
  ch.forEach(n=>tone(st.pad,midiHz(60+key+n-12*(n>=12?1:0)),t0,bar*.98,(st.pad==='saw'?.045:.07)*(outro?.7:1),st.pad==='saw'?1400:2400));
  // bass
  const bpat=st.bass==='8th'?[0,2,4,6,8,10,12,14]:st.bass==='walk'?[0,4,8,12]:st.bass==='boom'?[0,8]:st.bass==='tumbao'?[3,6,10,14]:[0];
  bpat.forEach((s,i)=>{const n=st.bass==='walk'?[0,ch[1]-ch[0],ch[2]-ch[0],12][i]:st.bass==='boom'&&i?7:0;tone(st.bass==='long'?'sine':'tri',midiHz(root-12+n),t0+s*step+sw(s),st.bass==='long'?bar*.9:step*1.6,.28)});
  // drums (not in the first intro bar, lighter in the outro)
  if(b>0&&!(outro&&b===bars-1))for(let s=0;s<16;s++){const t=t0+s*step+sw(s);if(st.kick[s]==='x')kick(t);if(st.snare[s]==='x')snare(t);if(st.hat[s]==='x')hat(t,s%4?.07:.12)}
  // melody: a gentle arpeggio, a bit busier when the mood is hype
  const arp=S.mood==='hype'?[0,2,4,6,8,10,12,14]:S.mood==='calm'?[0,8]:[0,3,6,8,11,14];
  if(!intro||st.lead==='box')arp.forEach((s,i)=>{const n=ch[i%ch.length]+(i>=ch.length?12:0);tone(st.lead,midiHz(72+key+n-(st.lead==='box'?0:12)),t0+s*step+sw(s),step*(S.mood==='calm'?5:1.6),.05*vib)})}
 if(STYLES[S.style].vinyl){const n=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain();n.buffer=noise;n.loop=true;f.type='bandpass';f.frequency.value=3000;g.gain.value=.012;n.connect(f).connect(g).connect(master);n.start(0)}
 S.bars=bars;S.bar=bar;S.lineStart=2;
 return ctx.startRendering()}

/* ----- WAV export ----- */
function wav(buf){const ch=buf.numberOfChannels,len=buf.length,sr=buf.sampleRate,data=new DataView(new ArrayBuffer(44+len*ch*2));
 const w=(o,s)=>{for(let i=0;i<s.length;i++)data.setUint8(o+i,s.charCodeAt(i))};
 w(0,'RIFF');data.setUint32(4,36+len*ch*2,true);w(8,'WAVE');w(12,'fmt ');data.setUint32(16,16,true);data.setUint16(20,1,true);data.setUint16(22,ch,true);data.setUint32(24,sr,true);data.setUint32(28,sr*ch*2,true);data.setUint16(32,ch*2,true);data.setUint16(34,16,true);w(36,'data');data.setUint32(40,len*ch*2,true);
 const chans=[...Array(ch)].map((_,i)=>buf.getChannelData(i));let o=44;for(let i=0;i<len;i++)for(let c=0;c<ch;c++){const v=Math.max(-1,Math.min(1,chans[c][i]));data.setInt16(o,v<0?v*0x8000:v*0x7fff,true);o+=2}
 return new Blob([data],{type:'audio/wav'})}

/* ----- words ----- */
function splitVerse(t){return t.replace(/\s+/g,' ').split(/(?<=[;:,.])\s+/).reduce((a,p)=>{if(a.length&&(a[a.length-1]+' '+p).length<46)a[a.length-1]+=' '+p;else a.push(p);return a},[]).slice(0,12)}
function setLines(lines,title){S.lines=lines.map(x=>String(x).trim()).filter(Boolean).slice(0,16);S.title=title||'';S.dirty=true;showLyrics()}
function showLyrics(){const box=$('#muLyrics');box.textContent='';
 if(S.words==='none'||!S.lines.length){const p=document.createElement('p');p.className='small';p.textContent=S.words==='none'?'Instrumental only: no words.':'No words yet.';box.appendChild(p);return}
 if(S.title){const h=document.createElement('p');h.className='mutitle';h.textContent=S.title;box.appendChild(h)}
 S.lines.forEach((l,i)=>{const p=document.createElement('p');p.className='muline';p.dataset.i=i;p.textContent=l;box.appendChild(p)})}
function wordsUI(){const w=S.words;$$('#muWords button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.w===w)));
 $('#muVerseBox').hidden=w!=='bible';$('#muOwnBox').hidden=w!=='own';$('#muTopicBox').hidden=w!=='topic';
 if(w==='bible'){const v=VERSES[S.verse];setLines(splitVerse(v[1]),v[0]+' (KJV)')}
 else if(w==='own')setLines($('#muOwn').value.split('\n'),'');
 else if(w==='none'){S.lines=[];S.title='';S.dirty=true;showLyrics()}
 else showLyrics()}

/* ----- Claude helpers (web only) ----- */
async function matchSong(){const B_=B(),q=$('#muSong').value.trim().slice(0,120),msg=$('#muMatchMsg');
 if(!q){B_.toast('Type a song you like first');return}
 if(!B_.sample){B_.say('Not available here','Matching a song needs Claude. Open BricoLore on claude.ai while signed in. You can still pick a style and tempo.');return}
 msg.textContent='Listening for the style...';
 const prompt=`A child typed a song they like: "${q}". Describe only its musical feel so an app can make a NEW, ORIGINAL instrumental in the same style. Do not give any lyrics or melody. Reply as JSON: {"found":true|false,"style":one of ${JSON.stringify(Object.keys(STYLES))},"bpm":number 60-140,"key":one of ${JSON.stringify(Object.keys(KEYS))},"mood":"calm"|"happy"|"hype","note":"one short kid-friendly sentence about the song's style, no lyrics"}. If you don't know the song, set found false and guess from the title.`;
 try{const r=await B_.sample.json(prompt,{modelTier:'default'});
  if(r&&STYLES[r.style]){S.style=r.style;S.bpm=Math.max(60,Math.min(140,Math.round(+r.bpm||STYLES[r.style].bpm)));if(KEYS[r.key]!==undefined)S.key=r.key;if(['calm','happy','hype'].includes(r.mood))S.mood=r.mood;S.dirty=true;syncUI();
   msg.textContent=(r.note?String(r.note).slice(0,160)+' ':'')+`Set to ${STYLES[S.style].label}, ${S.bpm} beats a minute, key of ${S.key}. This makes a new tune in that style; it doesn't copy the song.`}
  else msg.textContent='Could not tell the style. Pick one below.'}
 catch(e){msg.textContent='That did not work. Pick a style below.'}}
async function topicLyrics(){const B_=B(),topic=$('#muTopic').value.trim().slice(0,80),msg=$('#muTopicMsg');
 if(!topic){B_.toast('Pick or type a topic');return}
 const ready=Object.keys(READY).find(k=>k.toLowerCase()===topic.toLowerCase());
 if(!B_.sample){if(ready){setLines(READY[ready],ready);msg.textContent='Here are your words. Tap Play to hear it.'}else B_.say('Pick a topic','Pick one of the topics above.');return}
 msg.textContent='Writing...';
 const prompt=`Write ORIGINAL, kid-friendly song lyrics (ages 6 to 12) about: "${topic}". Style: ${STYLES[S.style].label}, mood: ${S.mood}. Do not quote or imitate any existing song's lyrics. 8 short lines (a 4-line verse, then a 4-line chorus), each under 40 characters, simple rhymes, nothing scary, no brand names. Reply as JSON: {"title":"...","lines":["...", ...]}`;
 try{const r=await B_.sample.json(prompt,{modelTier:'default'});const ls=Array.isArray(r?.lines)?r.lines.map(x=>String(x).slice(0,60)).slice(0,12):[];
  if(ls.length){setLines(ls,String(r.title||topic).slice(0,60));msg.textContent='Here are your words. Tap Play to hear it.'}else msg.textContent='No words came back. Try another topic.'}
 catch(e){msg.textContent='That did not work. Try again in a moment.'}}

/* ----- play with karaoke highlight ----- */
function stop(){if(S.src){try{S.src.stop()}catch(e){}S.src=null}cancelAnimationFrame(S.raf);if(window.speechSynthesis)speechSynthesis.cancel();$('#muPlay').textContent='Play';$$('.muline').forEach(p=>p.classList.remove('on'))}
async function ensure(){if(S.buf&&!S.dirty)return S.buf;$('#muPlay').disabled=true;$('#muPlay').textContent='Making it...';try{S.buf=await renderSong();S.dirty=false}finally{$('#muPlay').disabled=false}return S.buf}
async function play(){if(S.src){stop();return}
 const buf=await ensure();S.ctx=S.ctx||new (window.AudioContext||window.webkitAudioContext)();if(S.ctx.state==='suspended')await S.ctx.resume();
 const src=S.ctx.createBufferSource();src.buffer=buf;src.connect(S.ctx.destination);src.onended=()=>{if(S.src===src)stop()};src.start();S.src=src;S.t0=S.ctx.currentTime;$('#muPlay').textContent='Stop';
 let last=-1;const tick=()=>{if(!S.src)return;const t=S.ctx.currentTime-S.t0-.3,i=Math.floor(t/(S.bar*2))-1;
  if(i!==last&&S.words!=='none'){last=i;$$('.muline').forEach(p=>p.classList.toggle('on',+p.dataset.i===i));const cur=$(`.muline[data-i="${i}"]`);
   if(cur&&S.voice&&window.speechSynthesis){const u=new SpeechSynthesisUtterance(cur.textContent);u.rate=Math.max(.7,Math.min(1.3,S.bpm/100));u.pitch=1.3;speechSynthesis.speak(u)}}
  S.raf=requestAnimationFrame(tick)};tick()}
async function save(){const B_=B(),buf=await ensure(),name=('BricoLore-'+(S.title||STYLES[S.style].label+' song')).replace(/[^\w -]+/g,'').replace(/\s+/g,'-').slice(0,60);
 await B_.saveFile(name+'.wav',wav(buf));
 if(S.words!=='none'&&S.lines.length){const txt=(S.title?S.title+'\n\n':'')+S.lines.join('\n')+'\n\nMade with BricoLore. Music: original, made by the app.\n';await B_.saveFile(name+'-words.txt',new Blob([txt],{type:'text/plain'}))}}

/* ----- UI wiring ----- */
function syncUI(){$$('#muStyle button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.s===S.style)));$('#muBpm').value=S.bpm;$('#muBpmV').textContent=S.bpm;$('#muKey').value=S.key;$('#muMood').value=S.mood}
function init(){if(!$('#v-music'))return;
 $('#muStyle').innerHTML=Object.entries(STYLES).map(([k,v])=>`<button type="button" class="fchip" data-s="${k}" aria-pressed="false">${v.label}</button>`).join('');
 $('#muKey').innerHTML=Object.keys(KEYS).map(k=>`<option>${k}</option>`).join('');
 $('#muVerse').innerHTML=VERSES.map((v,i)=>`<option value="${i}">${v[0]}</option>`).join('');
 $('#muTopicChips').innerHTML=TOPICS.map(t=>`<button type="button" class="fchip" data-t="${t}">${t}</button>`).join('');
 $('#muStyle').addEventListener('click',e=>{const b=e.target.closest('[data-s]');if(!b)return;stop();S.style=b.dataset.s;S.bpm=STYLES[S.style].bpm;S.dirty=true;syncUI()});
 $('#muBpm').addEventListener('input',e=>{stop();S.bpm=+e.target.value;$('#muBpmV').textContent=S.bpm;S.dirty=true});
 $('#muKey').addEventListener('change',e=>{stop();S.key=e.target.value;S.dirty=true});
 $('#muMood').addEventListener('change',e=>{stop();S.mood=e.target.value;S.dirty=true});
 $('#muMatch').addEventListener('click',matchSong);
 $('#muWords').addEventListener('click',e=>{const b=e.target.closest('[data-w]');if(!b)return;stop();S.words=b.dataset.w;wordsUI()});
 $('#muVerse').addEventListener('change',e=>{stop();S.verse=+e.target.value;wordsUI()});
 $('#muOwn').addEventListener('input',()=>{stop();setLines($('#muOwn').value.split('\n'),'')});
 $('#muTopicChips').addEventListener('click',e=>{const b=e.target.closest('[data-t]');if(!b)return;$('#muTopic').value=b.dataset.t;if(NATIVE||!B().sample)topicLyrics()});
 $('#muWrite').addEventListener('click',topicLyrics);
 $('#muVoice').addEventListener('change',e=>S.voice=e.target.checked);
 $('#muPlay').addEventListener('click',play);$('#muSave').addEventListener('click',save);
 addEventListener('hashchange',()=>{if(location.hash!=='#music')stop()});
 const go=n=>{$$('#muSteps button').forEach(b=>b.classList.toggle('on',b.dataset.p===String(n)));$$('#v-music .tabpanel').forEach(p=>p.hidden=p.dataset.p!==String(n));if(String(n)!=='3')stop()};
 $('#muSteps').addEventListener('click',e=>{const b=e.target.closest('[data-p]');if(b)go(b.dataset.p)});
 $$('#v-music .tabpanel').forEach(p=>{const n=+p.dataset.p;if(n<3){const b=document.createElement('button');b.type='button';b.className='btn nextstep';b.textContent=n===1?'Next: Words':'Next: Play';b.addEventListener('click',()=>go(n+1));p.appendChild(b)}});
 syncUI();wordsUI()}
if(document.readyState==='loading')addEventListener('DOMContentLoaded',init);else init();
window.__MU={S,renderSong,wav};
})();
