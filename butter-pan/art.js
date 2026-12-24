// ButterLore butter-and-pan set. Run: node art.js  (print files land beside this script)
const {chromium}=require('playwright'),fs=require('fs');
const R='#B8322A',K='#3B2A1A',C='#FFF6E5',Y='#FFD54F',Y2='#F2B93B',Y3='#FFE680',CR='#A65A24',BR='#F0C27A',T='#D99A4E';
const icon='data:image/png;base64,'+fs.readFileSync('/mnt/project-files/brunchlore-instagram/_tools/icons-final/butterlore.png').toString('base64');
const S=`stroke="${K}" stroke-linejoin="round" stroke-linecap="round"`;
const P=(x,y,z,t,c=R,a='middle')=>`<text x="${x}" y="${y}" font-family="Pacifico" font-size="${z}" fill="${c}" text-anchor="${a}">${t}</text>`;
const N=(x,y,z,t,c=K,a='middle',w=800)=>`<text x="${x}" y="${y}" font-family="Nunito" font-weight="${w}" font-size="${z}" fill="${c}" text-anchor="${a}">${t}</text>`;
let gid=0;
// gingham, same three tones as the app icon
const ging=(x,y,w,h,q,clip='')=>{const g='g'+(++gid);return `<defs><pattern id="${g}" width="${2*q}" height="${2*q}" patternUnits="userSpaceOnUse" x="${x}" y="${y}"><rect width="${2*q}" height="${2*q}" fill="#FFFDF7"/><rect width="${2*q}" height="${q}" fill="#C95546" opacity=".5"/><rect width="${q}" height="${2*q}" fill="#C95546" opacity=".5"/><rect width="${q}" height="${q}" fill="#C0453A"/></pattern></defs>`+(clip||`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#G)"/>`).replace('#G','#'+g)};
// brand line: the real app icon beside the name
const brand=(x,y,z,c=K)=>{const w=z*1.5,tw=z*4.75,L=x-(w+z*.35+tw)/2,id='c'+(++gid);return `<clipPath id="${id}"><rect x="${L}" y="${y-w/2}" width="${w}" height="${w}" rx="${w*.23}"/></clipPath><image href="${icon}" x="${L}" y="${y-w/2}" width="${w}" height="${w}" clip-path="url(#${id})"/>`+N(L+w+z*.35,y+z*.35,z,'ButterLore',c,'start',900)};
// butter with a face. m: 1 happy, 0 not having it. Box is 200 x 130, origin at centre of front face
const butter=(x,y,s,m,r=0)=>`<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})" ${S} stroke-width="9"><path d="M-100 -45L-60 -95H140L100 -45Z" fill="${Y3}"/><path d="M100 -45L140 -95V15L100 65Z" fill="${Y2}"/><rect x="-100" y="-45" width="200" height="110" rx="6" fill="${Y}"/><path d="M-45 -76H30" stroke="#FFF9DC" stroke-width="10"/>
${m?`<circle cx="-38" cy="-4" r="6" fill="${K}"/><circle cx="38" cy="-4" r="6" fill="${K}"/><path d="M-20 14Q0 38 20 14" fill="none"/><path d="M-66 18h10M56 18h10" stroke="#F08A5D" stroke-width="13"/>`:`<path d="M-56 -22L-24 -10M56 -22L24 -10" fill="none"/><circle cx="-36" cy="4" r="5" fill="${K}"/><circle cx="36" cy="4" r="5" fill="${K}"/><path d="M-20 36Q0 18 20 36" fill="none"/>`}</g>`;
// skillet, origin at centre of the rim
const pan=(x,y,s,inside='')=>`<g transform="translate(${x} ${y}) scale(${s})" ${S} stroke-width="10"><path d="M255 -14L520 -52Q560 -56 562 -24Q564 6 526 8L262 40Z" fill="${R}"/><circle cx="528" cy="-23" r="11" fill="${C}" stroke-width="7"/><path d="M-280 0C-280 90 -190 150 0 150S280 90 280 0Z" fill="#4A4440"/><ellipse rx="280" ry="92" fill="#6B625C"/><ellipse rx="236" ry="70" cy="6" fill="#38322E" stroke="none"/>${inside}</g>`;
const melt=`<path d="M-170 14C-190 -16 -90 -34 -10 -30C90 -36 190 -14 170 16C160 44 70 34 40 52C0 70 -40 44 -80 48C-130 50 -160 34 -170 14Z" fill="${Y}" stroke="none"/><path d="M-130 12q20 -14 44 -14" stroke="#FFF3B8" stroke-width="9" fill="none"/>`;
const yes=(x,y,s)=>pan(x,y,s,melt)+butter(x-8*s,y-52*s,s*1.05,1,-5);
const nope=(x,y,s)=>pan(x,y,s)+`<g ${S} stroke-width="${9*s}" fill="none"><path d="M${x-250*s} ${y-150*s}q${-30*s} ${-30*s} ${-70*s} ${-20*s}M${x-215*s} ${y-190*s}q${-12*s} ${-40*s} ${-48*s} ${-52*s}"/></g>`+butter(x-430*s,y+72*s,s*1.05,0,6);
const steam=(x,y,s)=>`<g transform="translate(${x} ${y}) scale(${s})" fill="none" stroke="${Y2}" stroke-width="12" stroke-linecap="round"><path d="M0 0q-22 -28 0 -56t0 -56M70 -10q-22 -28 0 -56t0 -56"/></g>`;
// little breads, each drawn in a 200 x 140 box around 0,0
const sl=(...a)=>a.map(d=>`<path d="${d}" fill="none" stroke="${C}" stroke-width="9"/>`).join('');
const L=(...a)=>a.map(d=>`<path d="${d}" fill="none" stroke-width="6"/>`).join('');
const dots=(a,c=C,r=5)=>a.map(([x,y])=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="none"/>`).join('');
const ring=(n,rx,ry,f)=>[...Array(n)].map((_,i)=>f(Math.cos(i*2*Math.PI/n)*rx,Math.sin(i*2*Math.PI/n)*ry,i)).join('');
const B={
spain:`<ellipse rx="96" ry="38" fill="${T}"/>${sl('M-52 18L-32 -20','M-14 22L6 -22','M26 20L46 -18')}`,
japan:`<path d="M-78 34C-84 -62 84 -62 78 34Q0 54 -78 34Z" fill="${BR}"/>${L('M-44 -26L36 40','M-4 -39L70 20','M44 -26L-36 40','M4 -39L-70 20')}`,
france:`<g transform="rotate(-24)"><rect x="-112" y="-20" width="224" height="40" rx="20" fill="${T}"/>${sl('M-72 9L-52 -10','M-32 9L-12 -10','M8 9L28 -10','M48 9L68 -10')}</g>`,
italy:`<rect x="-88" y="-42" width="176" height="84" rx="18" fill="${BR}"/>${dots([[-58,-18],[-20,-20],[18,-16],[56,-20],[-40,14],[0,16],[40,14]],CR,7)}<path d="M-30 -2q8 -9 16 0M26 0q8 -9 16 0" fill="none" stroke="#5E8C4A" stroke-width="7"/>`,
portugal:`<path d="M-92 0Q-60 -50 0 -46Q60 -50 92 0Q60 46 0 42Q-60 46 -92 0Z" fill="${BR}"/>${L('M-58 0Q0 16 58 0')}`,
korea:`<path d="M-72 36C-82 -60 82 -60 72 36Q0 50 -72 36Z" fill="${T}"/>${ring(9,40,20,(x,y)=>`<circle cx="${x}" cy="${y-8}" r="11" fill="${Y3}" stroke-width="4"/>`)}<circle cy="-8" r="11" fill="${Y3}" stroke-width="4"/>`,
iran:`<rect x="-104" y="-34" width="208" height="68" rx="34" fill="${BR}"/>${L('M-76 -14H76','M-82 2H82','M-76 18H76')}`,
tajik:`<ellipse rx="80" ry="56" fill="${T}"/><ellipse rx="50" ry="33" fill="${BR}" stroke-width="5"/>${ring(10,32,20,(x,y)=>`<circle cx="${x}" cy="${y}" r="4" fill="${CR}" stroke="none"/>`)}<circle r="5" fill="${CR}" stroke="none"/>`,
egypt:`<ellipse cx="22" cy="-10" rx="68" ry="44" fill="${T}"/><ellipse cx="-18" cy="12" rx="70" ry="46" fill="${BR}"/>${dots([[-50,4],[-18,-8],[14,10],[-30,30],[4,32]],CR,5)}`,
turkey:`<path fill-rule="evenodd" d="M-78 0a78 54 0 1 0 156 0a78 54 0 1 0 -156 0ZM-34 0a34 20 0 1 0 68 0a34 20 0 1 0 -68 0Z" fill="${T}"/>${ring(14,57,37,(x,y,i)=>`<ellipse cx="${x}" cy="${y+(i%2?5:-5)}" rx="6" ry="3.500" fill="${C}" stroke="none"/>`)}`,
greece:`${ring(7,50,34,(x,y)=>`<ellipse cx="${x}" cy="${y}" rx="30" ry="24" fill="${T}"/>`)}<ellipse rx="29" ry="21" fill="${BR}"/>`,
poland:`<path d="M-88 36C-92 -58 92 -58 88 36Q0 54 -88 36Z" fill="${CR}"/>${sl('M-46 4Q-30 -18 -20 -24','M-6 8Q4 -20 12 -28','M36 6Q42 -14 44 -20')}`,
germany:`<g fill="none"><path d="M-40 44C30 10 74 -8 66 -36C58 -62 14 -52 0 -18C-14 -52 -58 -62 -66 -36C-74 -8 -30 10 40 44" stroke-width="31"/><path d="M-40 44C30 10 74 -8 66 -36C58 -62 14 -52 0 -18C-14 -52 -58 -62 -66 -36C-74 -8 -30 10 40 44" stroke="${CR}" stroke-width="17"/></g>${dots([[-60,-30],[60,-30],[-24,33],[24,33],[0,20]],C,4)}`,
finland:`<path fill-rule="evenodd" d="M-86 0a86 52 0 1 0 172 0a86 52 0 1 0 -172 0ZM-18 0a18 11 0 1 0 36 0a18 11 0 1 0 -36 0Z" fill="#8A5A34"/>${dots([[-56,-10],[-40,18],[-34,-26],[0,32],[0,-32],[36,-24],[42,18],[58,-8]],K,4)}`,
ireland:`<path d="M-80 36C-86 -60 86 -60 80 36Q0 54 -80 36Z" fill="${BR}"/><path d="M0 -34V42M-62 6Q0 -14 62 6" fill="none" stroke="${C}" stroke-width="13"/>`,
kenya:`<path d="M-76 46V-4C-104 -52 -34 -58 0 -44C34 -58 104 -52 76 -4V46Z" fill="${T}"/><path d="M-54 32V0C-68 -30 -26 -36 0 -26C26 -36 68 -30 54 0V32Z" fill="${BR}" stroke-width="5"/>`,
vietnam:`<path d="M-104 12Q-104 48 -70 48H70Q104 48 104 12Z" fill="${T}"/><path d="M-100 12q12 -16 25 0t25 0t25 0t25 0t25 0t25 0t25 0t25 0" fill="#7FB069" stroke-width="6"/><path d="M-78 6H70" stroke="#F08A5D" stroke-width="10"/><path d="M-104 -2Q-96 -46 0 -46T104 -2Z" fill="${T}"/>${sl('M-40 -14L-24 -32','M0 -14L14 -34','M40 -14L52 -30')}`,
phil:`<ellipse cx="-42" cy="14" rx="52" ry="34" fill="${BR}"/><ellipse cx="44" cy="14" rx="52" ry="34" fill="${BR}"/><ellipse cy="-16" rx="54" ry="34" fill="${T}"/>${dots([[-56,8],[-34,20],[36,18],[60,8],[-18,-22],[8,-26],[24,-12],[-4,-8]],C,4)}`};
const bread=(k,x,y,s)=>`<g transform="translate(${x} ${y}) scale(${s})" ${S} stroke-width="8">${B[k]}</g>`;
// a proper naan: teardrop, blistered, 200 wide, origin at centre
const naan=(x,y,s,r=0,bite='')=>`<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})" ${S} stroke-width="7"><path d="M-108 4C-98 -44 -40 -62 14 -52C62 -44 104 -20 116 6C104 34 60 56 8 56C-46 58 -100 46 -108 4Z" fill="${BR}"/><g fill="${CR}" stroke="none"><ellipse cx="-62" cy="-8" rx="15" ry="9"/><ellipse cx="-16" cy="-28" rx="11" ry="7"/><ellipse cx="26" cy="-2" rx="17" ry="10"/><ellipse cx="-34" cy="28" rx="12" ry="7"/><ellipse cx="62" cy="-16" rx="9" ry="6"/><ellipse cx="54" cy="26" rx="10" ry="6"/></g><path d="M-84 -14q12 -18 34 -24M4 38q22 2 38 -6" stroke="#FFE3AE" fill="none"/>${bite}</g>`;
const D={};
{const w=2475,h=1155,side=(x,a,fn,z=176)=>P(x,285,z,a)+P(x,490,z,'’a ’pan.')+fn+brand(x,972,52);
D.mug=[w,h,'#fff',ging(0,0,w,82.5,41.25)+ging(0,h-82.5,w,82.5,41.25)+side(550,'It butter',steam(660,700,.5)+yes(495,762,.72))+side(1940,'It butter not',nope(1980,752,.66),158)];}
{const w=832,c=416;D.sticker=[w,w,null,`<circle cx="${c}" cy="${c}" r="410" fill="#fff"/>`+ging(4,4,824,824,41.2,`<circle cx="${c}" cy="${c}" r="392" fill="url(#G)"/>`)+`<circle cx="${c}" cy="${c}" r="322" fill="${C}" stroke="${K}" stroke-width="7"/>`+P(c,262,112,'It butter')+P(c,386,112,'’a ’pan.')+yes(390,532,.52)+brand(c,668,34)];}
{const w=832,c=416;D.magnet=[w,w,'#fff',ging(0,0,w,w,69.34)+`<circle cx="${c}" cy="${c+12}" r="352" fill="${K}" opacity=".22"/><circle cx="${c}" cy="${c}" r="350" fill="#FFFEF8" stroke="${K}" stroke-width="6"/><circle cx="${c}" cy="${c}" r="298" fill="none" stroke="#E6E1D4" stroke-width="9"/>`+P(c,322,112,'Sorry,')+P(c,462,122,'naan left.')
+`<g transform="translate(${c} 552)"><g ${S} stroke-width="6"><path d="M-70 8C-62 -26 -20 -36 14 -31C8 -20 20 -12 30 -17C27 -4 38 4 50 -2C54 20 32 34 0 34C-34 36 -66 30 -70 8Z" fill="${BR}"/><g fill="${CR}" stroke="none"><ellipse cx="-38" cy="-2" rx="10" ry="6"/><ellipse cx="-6" cy="-14" rx="8" ry="5"/><ellipse cx="6" cy="12" rx="11" ry="6"/><ellipse cx="-26" cy="20" rx="8" ry="4"/></g><g fill="${T}" stroke-width="4"><circle cx="92" cy="6" r="7"/><circle cx="118" cy="24" r="5"/><circle cx="-108" cy="20" r="6"/><circle cx="-134" cy="0" r="4"/><circle cx="84" cy="34" r="4"/></g></g></g>`+brand(c,642,34)];}
{const w=3000,h=3600,x=1500;
const loaf=(X,Y,r,l,k=T)=>`<g transform="translate(${X} ${Y}) rotate(${r})"><rect x="-120" y="0" width="240" height="${l}" rx="118" fill="${k}"/>${[...Array(5)].map((_,i)=>`<path d="M-58 ${190+i*150}L58 ${110+i*150}" stroke="${C}" stroke-width="42" fill="none"/>`).join('')}</g>`;
D.tote=[w,h,null,`<g ${S} stroke-width="30">${loaf(1010,250,-15,1300)}${loaf(1930,150,13,1400)}${loaf(1370,60,-3,1400,'#C98438')}<path d="M1480 1200C1330 850 1470 620 1650 740C1840 620 1960 860 1800 1200Z" fill="${CR}"/><path d="M1545 1200C1440 900 1530 730 1650 820C1770 730 1840 900 1740 1200Z" fill="${BR}" stroke-width="16"/></g>`+ging(750,1080,1500,1100,125,`<path d="M800 1100H2200L2100 2130Q2096 2170 2056 2170H944Q904 2170 900 2130Z" fill="url(#G)" ${S} stroke-width="30"/>`)
+`<path d="M770 1100${'l73 -74l73 74'.repeat(10)}V1190H770Z" fill="#FFFDF7" ${S} stroke-width="30"/>`
+`<circle cx="1500" cy="1690" r="300" fill="${C}" ${S} stroke-width="24"/>`+butter(1480,1715,1.9,1,-4)
+P(x,2650,430,'Fluent')+P(x,3110,430,'in bread.')+brand(x,3440,120)];}
{const w=3500,h=5512,x=1750,q=125;
const W=[['pan','Spain','spain'],['pan','Japan','japan'],['pain','France','france'],['pane','Italy','italy'],['pão','Portugal','portugal'],['ppang','South Korea','korea'],['nân','Iran','iran'],['non','Tajikistan','tajik'],['aish','Egypt','egypt'],['ekmek','Türkiye','turkey'],['psomí','Greece','greece'],['chleb','Poland','poland'],['Brot','Germany','germany'],['leipä','Finland','finland'],['arán','Ireland','ireland'],['mkate','Kenya','kenya'],['bánh mì','Vietnam','vietnam'],['tinapay','Philippines','phil']];
D.towel=[w,h,'#fff',ging(0,0,w,h,q)+`<g transform="translate(1750 2756) scale(.9) translate(-1750 -2756)"><rect x="312" y="312" width="2876" height="4888" rx="70" fill="${C}" stroke="${K}" stroke-width="18"/>`+P(x,850,375,'Fluent in bread.')+N(x,1040,96,'How to ask for bread around the world')
+W.map((e,i)=>{const X=800+(i%3)*950,Y=1290+(i/3|0)*505;return bread(e[2],X,Y,1.42)+N(X,Y+225,152,e[0],R,'middle',900)+N(X,Y+318,76,e[1])}).join('')
+`<path d="M620 4270H2880" stroke="${Y2}" stroke-width="14" stroke-linecap="round" stroke-dasharray="1 40"/>`+N(x,4400,88,'Pan is bread in Spanish and in Japanese.')+N(x,4515,88,'Naan comes from nân, bread in Persian.')+P(x,4790,210,'Pan intended.')+brand(x,5010,110)+'</g>'];}
{const w=3500,h=5512,x=1750;D['naan-towel']=[w,h,'#fff',ging(0,0,w,h,250)+`<circle cx="${x}" cy="2650" r="1395" fill="${K}" opacity=".22"/><circle cx="${x}" cy="2600" r="1390" fill="#FFFEF8" ${S} stroke-width="20"/><circle cx="${x}" cy="2600" r="1200" fill="none" stroke="#E6E1D4" stroke-width="34"/>`+P(x,2060,460,'Na’an of')+P(x,2570,460,'your bread.')+naan(x,3060,5.2,-6)+butter(1705,3115,2.1,0,-4)+`<rect x="${x-560}" y="4500" width="1120" height="330" rx="165" fill="${C}" ${S} stroke-width="18"/>`+brand(x,4665,130)];}
{const w=832,c=416;D['naan-sticker']=[w,w,null,`<circle cx="${c}" cy="${c}" r="410" fill="#fff"/>`+ging(4,4,824,824,41.2,`<circle cx="${c}" cy="${c}" r="392" fill="url(#G)"/>`)+`<circle cx="${c}" cy="${c}" r="322" fill="${C}" stroke="${K}" stroke-width="7"/>`+P(c,262,106,'Na’an of')+P(c,382,106,'your bread.')+naan(c,508,1.42,-6)+butter(c-12,524,.55,0,-4)+brand(c,664,34)];}
// clothes: transparent art for cream and light garments (naan-shirt), small leg mark (naan-leg), embroidery (naan-cap), socks (naan-sock)
{const w=3800,h=3700,x=1920;D['naan-shirt']=[w,h,null,P(x,800,760,'Na’an of')+P(x,1600,760,'your bread.')+naan(1900,2480,9.6,-6)+butter(1820,2580,3.9,0,-4)+brand(1900,3480,220)];}
{const w=1600,h=1550,x=810;D['naan-leg']=[w,h,null,P(x,340,300,'Na’an of')+P(x,650,300,'your bread.')+naan(800,990,3.7,-6)+butter(768,1030,1.5,0,-4)+brand(800,1410,120)];}
// flat stitchable version of the app icon's buttered slice
{const w=2400,h=1340;D['naan-cap']=[w,h,null,P(1200,390,400,'Na’an of')+P(1200,790,400,'your bread.')+`<g transform="translate(480 890) scale(.58)" ${S} stroke-width="34"><path d="M150 700V390C30 300 110 110 270 130C330 90 470 90 530 130C690 110 770 300 650 390V700Q650 730 620 730H180Q150 730 150 700Z" fill="${BR}"/><rect x="285" y="330" width="230" height="210" rx="24" fill="${Y}"/></g>`+N(980,1240,225,'ButterLore',K,'start',900)];}
{const w=1348,h=5657,x=674;D['naan-sock']=[w,h,C,ging(0,0,w,h,168.5)+`<g transform="translate(0 0)"><rect y="620" width="${w}" height="1750" fill="${C}"/><path d="M0 620H${w}M0 2370H${w}" ${S} stroke-width="22"/></g>`+P(x+8,1010,185,'Na’an of')+P(x+8,1235,185,'your bread.')+naan(x,1680,3.2,-6)+butter(x-28,1714,1.3,0,-4)+brand(x,2150,110)];}
{const w=1348,h=5657,x=674;D['naan-sock-back']=[w,h,C,ging(0,0,w,h,168.5)+`<rect y="620" width="${w}" height="1750" fill="${C}"/><path d="M0 620H${w}M0 2370H${w}" ${S} stroke-width="22"/>`+butter(x-30,1510,2.2,0,-4)];}
// ---- "Na'an til we're wed" set ----
// heart-shaped naan, about 240 wide, origin at centre
const heart=(x,y,s,r=0)=>`<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})" ${S} stroke-width="7"><path d="M0 100C-60 62 -122 22 -118 -36C-114 -92 -40 -104 0 -52C40 -104 114 -92 118 -36C122 22 60 62 0 100Z" fill="${BR}"/><g fill="${CR}" stroke="none"><ellipse cx="-74" cy="-36" rx="14" ry="9"/><ellipse cx="-30" cy="-60" rx="9" ry="6"/><ellipse cx="66" cy="-52" rx="12" ry="8"/><ellipse cx="88" cy="-12" rx="9" ry="6"/><ellipse cx="-62" cy="18" rx="10" ry="6"/><ellipse cx="34" cy="50" rx="12" ry="7"/><ellipse cx="-12" cy="66" rx="9" ry="5"/></g><path d="M-98 -48q8 -28 36 -32" stroke="#FFE3AE" fill="none"/></g>`;
const lil=(x,y,s,c=R)=>`<path transform="translate(${x} ${y}) scale(${s})" d="M0 26C-18 14 -32 4 -30 -10C-28 -26 -8 -28 0 -13C8 -28 28 -26 30 -10C32 4 18 14 0 26Z" fill="${c}"/>`;
const G6='#7FB069';
const bride=(x,y,s,r=0)=>`<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})" ${S} stroke-width="7"><path d="M-46 -96C-120 -80 -176 10 -168 92Q-140 74 -118 92Q-104 78 -92 88L-60 -60L110 -60L150 -92Q60 -128 -46 -96Z" fill="#FFFFFF"/></g>`+butter(x,y,s,1,r)+`<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})" ${S} stroke-width="5">${[[-62,-90],[-22,-98],[20,-100],[62,-98],[104,-92]].map(([a,b],i)=>`<circle cx="${a}" cy="${b}" r="15" fill="${i%2?'#fff':'#F4A7A0'}"/><circle cx="${a}" cy="${b}" r="4" fill="${Y2}" stroke="none"/>`).join('')}</g>`;
const groom=(x,y,s,r=0)=>butter(x,y,s,1,r)+`<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})" ${S} stroke-width="7"><path d="M0 62L-40 40V86ZM0 62L40 40V86Z" fill="${R}"/><circle cy="63" r="10" fill="${R}"/></g>`;
// the couple on a heart naan, groom handing over a bite. About 480 wide at s=1
const couple=(x,y,s)=>heart(x,y+20*s,s*2.35)+bride(x-112*s,y+2*s,s*.74,-3)+groom(x+122*s,y+10*s,s*.74,3)+naan(x+4*s,y+84*s,s*.5,-10)+lil(x,y-96*s,s*.9);
const ring2=(x,y,s,r=0)=>`<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})" ${S} stroke-width="7"><circle cy="24" r="46" fill="none" stroke="${K}" stroke-width="24"/><circle cy="24" r="46" fill="none" stroke="${Y2}" stroke-width="11"/><path d="M-30 -52L-16 -72H16L30 -52L0 -20Z" fill="#DDF1F5"/><path d="M-30 -52H30M-10 -52L0 -20L10 -52" fill="none" stroke-width="5"/></g>`;
{const w=3800,h=4100,x=1900;D['wed-shirt']=[w,h,null,P(x,760,740,'Na’an til')+P(x,1560,740,'we’re wed.')+couple(x,2580,3.5)+brand(x,3880,220)];}
{const w=3600,h=3600,x=1800;D['wed-pillow']=[w,h,'#fff',ging(0,0,w,h,200)+`<circle cx="${x}" cy="1840" r="1390" fill="${K}" opacity=".22"/><circle cx="${x}" cy="1800" r="1385" fill="#FFFEF8" ${S} stroke-width="20"/><circle cx="${x}" cy="1800" r="1235" fill="none" stroke="#E6E1D4" stroke-width="30"/>`+P(x,1190,390,'Na’an til')+P(x,1600,390,'we’re wed.')+couple(x,2090,1.6)+N(x,2660,96,'This pillow stays in the middle.')+brand(x,2840,96)];}
{const w=3600,h=3600;D['wed-pillow-back']=[w,h,'#fff',ging(0,0,w,h,200)];}
{const w=2475,h=1155;const side=(x,a,b,za,zb,f)=>P(x,280,za,a)+P(x,480,zb,b)+f+brand(x,985,52);
D['wed-mug']=[w,h,'#fff',ging(0,0,w,82.5,41.25)+ging(0,h-82.5,w,82.5,41.25)+side(550,'You feed','me naan.',168,168,couple(550,725,.78))+side(1925,'Practically','married.',168,168,bride(1925-150,745,.95,-4)+groom(1925+160,750,.95,4)+lil(1930,610,1.2))];}
{const w=3500,h=5512,x=1750;D['wed-towel']=[w,h,'#fff',ging(0,0,w,h,250)+`<circle cx="${x}" cy="2650" r="1395" fill="${K}" opacity=".22"/><circle cx="${x}" cy="2600" r="1390" fill="#FFFEF8" ${S} stroke-width="20"/><circle cx="${x}" cy="2600" r="1230" fill="none" stroke="#E6E1D4" stroke-width="34"/>`+P(x,2000,350,'Finally wed.')+P(x,2400,310,'Pass the bread.')+couple(x,3070,2.1)+`<rect x="${x-560}" y="4500" width="1120" height="330" rx="165" fill="${C}" ${S} stroke-width="18"/>`+brand(x,4665,130)];}
{const w=2250,h=1650;const stop=(x,y,t,a='middle')=>N(x,y,56,t,K,a);
D['wed-board']=[w,h,'#fff',ging(0,0,w,h,75)+`<rect x="150" y="150" width="1950" height="1350" rx="50" fill="${C}" ${S} stroke-width="10"/>`+P(1125,360,170,'The way to my heart')
+`<path d="M590 740C660 860 690 900 740 920M960 900C1040 840 1060 740 1120 700M1340 700C1400 720 1430 760 1450 830" fill="none" stroke="${R}" stroke-width="16" stroke-linecap="round" stroke-dasharray="2 40"/>`
+pan(400,680,.42,melt)+stop(440,560,'Warm the pan')+naan(850,960,1.35,-6)+stop(850,1130,'Add naan')+butter(1230,670,.85,1,-4)+stop(1235,530,'Too much butter')+couple(1700,900,1)+stop(1700,1280,'Home.')+brand(1125,1410,56)];}
// pajama pants, one tile repeated across each leg
{const w=5850,h=6850,q=1170;let o=`<rect width="${w}" height="${h}" fill="${C}"/>`;
const t=[(x,y)=>heart(x,y,1.75,-8),(x,y)=>bride(x,y,1.25,-6),(x,y)=>ring2(x,y,1.7,12),(x,y)=>naan(x,y,1.55,-24),(x,y)=>groom(x,y,1.25,6),(x,y)=>lil(x,y,3.6),(x,y)=>heart(x,y,1.4,14),(x,y)=>brand(x,y,62)];
let n=0;for(let r=0;r*570<h+300;r++)for(let c=-1;c*730<w+400;c++){const x=c*730+(r%2?365:0)+100,y=r*570+150;o+=t[((c+8)*3+r*5)%8](x,y);o+=lil(x+365,y,1.3,n++%2?'#F4A7A0':R)}
D['wed-pants']=[w,h,C,o];}
// ---- "Sorry, naan left." / "Savory naan left." two-sided set ----
// dinner plate seen at an angle, about 600 wide at s=1, origin at centre
const plate=(x,y,s,o='')=>`<g transform="translate(${x} ${y}) scale(${s})"><g ${S} stroke-width="10"><path d="M-300 0C-290 92 -160 122 0 122S290 92 300 0Z" fill="#E6E1D4"/><ellipse rx="300" ry="96" fill="#FFFEF8"/><ellipse rx="222" ry="62" cy="4" fill="none" stroke="#D8D1BF" stroke-width="8"/></g>${o}</g>`;
// the two lines; 'Savory' slides left so its y drops between the l and the f
const say=(x,y,z,a,c=R)=>P(x-(a=='Savory'?.42:a=='Savory,'?.27:-.06)*z,y,z,a,c)+P(x,y+1.17*z,z,'naan left.',c);
const crumbs=`<g ${S} stroke-width="5" fill="${T}"><circle cx="-120" cy="14" r="11"/><circle cx="-76" cy="-14" r="7"/><circle cx="126" cy="20" r="9"/><circle cx="86" cy="-18" r="6"/><circle cx="-24" cy="34" r="7"/><circle cx="160" cy="-6" r="5"/></g>`;
const herbs=a=>a.map(([x,y,r])=>`<path transform="translate(${x} ${y}) rotate(${r})" d="M0 -13C13 -8 13 8 0 13C-13 8 -13 -8 0 -13Z" fill="#6FA05A" stroke="${K}" stroke-width="4"/>`).join('');
const gone=(x,y,s)=>plate(x,y,s,crumbs)+butter(x-10*s,y-58*s,s*1.05,0,4);
const full=(x,y,s,sc=Y2)=>plate(x,y,s,naan(-20,-8,1.95,3)+naan(26,-58,1.85,-5)+naan(-10,-110,1.75,2)+herbs([[-120,-120,30],[-66,-84,-40],[104,-132,60],[70,-84,10],[-150,-96,-10],[142,-104,-30]]))+butter(x-4*s,y-186*s,s*.95,1,-4)+steam(x+186*s,y-190*s,s*.8).split(Y2).join(sc);
{const w=2475,h=1155,side=(x,a,f)=>say(x,268,166,a)+f+brand(x,975,52);
D['sav-mug']=[w,h,'#fff',ging(0,0,w,82.5,41.25)+ging(0,h-82.5,w,82.5,41.25)+side(550,'Sorry,',gone(550,770,.8))+side(1925,'Savory',full(1925,810,.62))];}
for(const[k,a,f]of[['front','Sorry,',(x,y,s)=>gone(x,y-60*s,s)],['back','Savory',(x,y,s,c)=>full(x,y+70*s,s*.95,c)]]){
D['sav-tote-'+k]=[3000,3600,null,say(1500,640,590,a)+f(1500,2380,3.6)+brand(1500,3380,170)];
D['sav-tee-'+k]=[3600,4300,null,say(1800,740,700,a,K)+f(1800,2780,4.5,C)+brand(1800,4060,200)];}
{const w=832,c=416;D['sav-magnet']=[w,w,'#fff',ging(0,0,w,w,69.34)+`<circle cx="${c}" cy="${c+12}" r="352" fill="${K}" opacity=".22"/><circle cx="${c}" cy="${c}" r="350" fill="#FFFEF8" stroke="${K}" stroke-width="6"/><circle cx="${c}" cy="${c}" r="298" fill="none" stroke="#E6E1D4" stroke-width="9"/>`+say(c,280,108,'Savory')+naan(c-6,556,1.15,3)+naan(c+10,520,1.08,-5)+naan(c-4,484,1,2)+herbs([[c-60,480,30],[c+56,470,60],[c+6,500,-30]])+brand(c,656,34)];}
// ---- "Sorry, naan left." / "Savory, naan left." with the plate eaten clean ----
// deeper view of the plate, about 640 wide at s=1: crumbs, herb flecks, a butter smear, one bitten crust, a dropped napkin
const eaten=(x,y,s,back)=>{const m=back?-1:1,id='nap'+back,np='M-128 30C-140 -14 -96 -26 -88 -70C-52 -52 -30 -92 14 -84C52 -92 76 -64 118 -66C112 -28 142 4 122 44C132 78 84 74 56 96C20 84 -10 108 -46 90C-84 98 -120 74 -128 30Z';
const nap=`<g transform="translate(${m*292} 92)"><clipPath id="${id}"><path d="${np}"/></clipPath><g clip-path="url(#${id})"><g transform="rotate(${m*24})">${ging(-200,-200,400,400,26)}</g><path d="M-88 -70C-70 -20 -30 0 -46 90L-150 100V-80ZM14 -84C30 -40 90 -30 122 44L140 -70Z" fill="${K}" opacity=".12"/></g><g ${S} stroke-width="9" fill="none" stroke-linecap="round"><path d="${np}"/><path d="M-88 -70C-74 -30 -44 -14 -40 26M14 -84C22 -44 62 -34 72 2M56 96C50 72 30 62 10 58" stroke-width="7"/></g></g>`;
const dots=[[-168,-30,12],[-128,44,9],[-60,-74,8],[44,-76,11],[112,-42,8],[-6,74,9],[-196,16,6],[78,64,7],[-84,-20,6],[176,10,6],[60,24,6],[-40,40,6]].map(([a,b,r])=>`<path transform="translate(${m*a} ${b}) rotate(${a*3})" d="M${-r} ${r*.5}L${-r*.6} ${-r*.8}L${r*.5} ${-r}L${r*1.1} ${r*.1}L${r*.3} ${r}Z"/>`).join('');
return `<g transform="translate(${x} ${y}) scale(${s})"><g ${S} stroke-width="10"><path d="M-320 0C-314 150 -170 214 0 214S314 150 320 0Z" fill="#E6E1D4"/><ellipse rx="320" ry="186" fill="#FFFEF8"/><ellipse rx="240" ry="130" cy="4" fill="#FBF6E8" stroke="#D8D1BF" stroke-width="8"/></g>`
+`<g transform="scale(${m} 1) rotate(-8)" fill="none" stroke="${Y2}" stroke-linecap="round"><path d="M-112 6C-60 -36 30 -40 104 -4" stroke-width="26" opacity=".55"/><path d="M-84 20C-40 -10 30 -12 72 14" stroke-width="14" opacity=".8"/><path d="M130 14L138 18" stroke-width="14" opacity=".8"/></g>`
+`<g ${S} stroke-width="5" stroke-linejoin="round" fill="${T}">${dots}</g>`+herbs([[m*-104,8,40],[m*22,52,-20],[m*146,-24,60],[m*-10,-52,80]])+nap+`</g>`};
{const w=2475,h=1155,side=(x,a,b)=>say(x,268,166,a)+eaten(x,725,.76,b)+brand(x,1000,48);
D['ate-mug']=[w,h,'#fff',ging(0,0,w,82.5,41.25)+ging(0,h-82.5,w,82.5,41.25)+side(550,'Sorry,',0)+side(1925,'Savory,',1)];}
for(const[k,a,b]of[['front','Sorry,',0],['back','Savory,',1]]){
D['ate-tote-'+k]=[3000,3600,null,say(1500,640,590,a)+eaten(1500,2350,3.1,b)+brand(1500,3380,170)];
D['ate-tee-'+k]=[3600,4300,null,say(1800,740,700,a,K)+eaten(1800,2760,3.9,b)+brand(1800,4060,200)];}
// ---- Christmas: "Na'an if you're naughty." / "Naan if you're nice." green gingham, two plates on one towel ----
const green=t=>t.split('#C95546').join('#3F7D5A').split('#C0453A').join('#2F6A49');
const hat=(x,y,s,r)=>`<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})" ${S} stroke-width="9"><path d="M-88 0C-70 -86 -8 -132 60 -120C100 -112 128 -74 132 -40C104 -66 82 -62 88 0Z" fill="${R}"/><rect x="-108" y="-20" width="216" height="46" rx="23" fill="#FFFEF8"/><circle cx="134" cy="-28" r="25" fill="#FFFEF8"/></g>`;
const coal=(x,y,s)=>`<g transform="translate(${x} ${y}) scale(${s})" ${S} stroke-width="8" fill="#4A4440"><path d="M-52 26L-60 -10L-26 -40L22 -38L54 -8L44 28Z"/><path d="M-26 -40L-8 -8L22 -38M-8 -8L-14 28M-8 -8L54 -8" fill="none" stroke="#7A716B" stroke-width="5"/></g>`;
{const w=3500,h=5512,x=1750,disc=y=>`<circle cx="${x}" cy="${y+44}" r="1130" fill="${K}" opacity=".22"/><circle cx="${x}" cy="${y}" r="1125" fill="#FFFEF8" ${S} stroke-width="20"/><circle cx="${x}" cy="${y}" r="1010" fill="none" stroke="#E6E1D4" stroke-width="28"/>`;
D['xmas-towel']=[w,h,'#fff',green(ging(0,0,w,h,250))+`<g transform="translate(1750 2737) scale(.945) translate(-1750 -2805)">`+disc(1480)+P(x,1030,330,'Na’an if')+P(x,1450,290,'you’re naughty.')
+plate(x,2020,1.75,coal(-150,-6,1)+coal(168,4,.9))+butter(x,1905,1.75,0,3)
+disc(3790)+P(x,3300,330,'Naan if','#2F6A49')+P(x,3715,290,'you’re nice.','#2F6A49')
+plate(x,4400,1.6,naan(-20,-8,1.95,3)+naan(26,-58,1.85,-5)+naan(-10,-110,1.75,2)+herbs([[-120,-120,30],[-66,-84,-40],[104,-132,60],[142,-104,-30]]))+butter(x,4118,1.45,1,-4)+hat(x+32,3985,1.12,-6)
+`<rect x="${x-500}" y="4985" width="1000" height="270" rx="135" fill="${C}" ${S} stroke-width="18"/>`+brand(x,5120,112)+'</g>'];}
(async()=>{const only=process.argv.slice(2),b=await chromium.launch(),p=await b.newPage();
for(const[n,[w,h,bg,o]]of Object.entries(D)){if(only.length&&!only.includes(n))continue;await p.setViewportSize({width:w,height:h});await p.setContent(`<!DOCTYPE html><head><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Pacifico&family=Nunito:wght@800;900&display=block"><style>*{margin:0}body{background:${bg||'transparent'}}svg{display:block}</style></head><svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${o}</svg>`,{waitUntil:'networkidle'});await p.evaluate(()=>document.fonts.ready);console.log(n,await p.evaluate(()=>[...document.fonts].filter(f=>f.status=='loaded').length));await p.screenshot({path:__dirname+'/'+n+'.png',omitBackground:!bg})}await b.close()})();
