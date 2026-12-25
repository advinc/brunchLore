/* BricoLore Crossroads: where this knowledge comes from. Every outside source the app uses, with its licence.
   Shown at #crossroads. Plain links only; nothing from these sites loads inside BricoLore. */
(()=>{
const THREE_MIT=`The MIT License

Copyright (c) 2010-2021 three.js authors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.`;
const JSPDF_MIT=`jsPDF - PDF Document creation from JavaScript, version 2.5.1

Copyright (c) 2010-2021 James Hall <james@parall.ax>, https://github.com/MrRio/jsPDF
              2015-2021 yWorks GmbH, http://www.yworks.com
              2015-2021 Lukas Holländer, https://github.com/HackbrettXXX
              2016-2018 Aras Abbasi
              2010 Aaron Spike, https://github.com/acspike
              2012 Willow Systems Corporation, https://github.com/willowsystems
              2012 Pablo Hess, https://github.com/pablohess
              2012 Florian Jenett, https://github.com/fjenett
              2013 Warren Weckesser, https://github.com/warrenweckesser
              2013 Youssef Beddad, https://github.com/lifof
              2013 Lee Driscoll, https://github.com/lsdriscoll
              2013 Stefan Slonevskiy, https://github.com/stefslon
              2013 Jeremy Morel, https://github.com/jmorel
              2013 Christoph Hartmann, https://github.com/chris-rock
              2014 Juan Pablo Gaviria, https://github.com/juanpgaviria
              2014 James Makes, https://github.com/dollaruw
              2014 Diego Casorran, https://github.com/diegocr
              2014 Steven Spungin, https://github.com/Flamenco
              2014 Kenneth Glassey, https://github.com/Gavvers

Permission is hereby granted, free of charge, to any person obtaining
a copy of this software and associated documentation files (the
"Software"), to deal in the Software without restriction, including
without limitation the rights to use, copy, modify, merge, publish,
distribute, sublicense, and/or sell copies of the Software, and to
permit persons to whom the Software is furnished to do so, subject to
the following conditions:

The above copyright notice and this permission notice shall be
included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND,
EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF
MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND
NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE
LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION
OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION
WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.

jsPDF also carries plugins by other contributors under the MIT License.
Their notices ship with BricoLore inside lib/jspdf.umd.min.js.`;

const GROUPS=[
 {title:'Content and facts',color:'indigo',lore:true,items:[
  {name:'Fashion lore sources',use:'Every entry in the fashion lore encyclopedia lists its own sources at the bottom: museums, universities, governments, encyclopedias and news. The sites they come from are listed below.',licence:'Linked; each site keeps its own rights'},
  {name:'Wikipedia',url:'https://en.wikipedia.org/',use:'A source for many fashion lore entries, and read-more links in Draw, the string games and the clay history.',licence:'CC BY-SA 4.0',licenceUrl:'https://creativecommons.org/licenses/by-sa/4.0/'},
  {name:'4-H and university extension services',url:'https://4h.extension.wisc.edu/',use:'Free sewing and craft guides in Learn & shop and the craft pages (Wisconsin, Oregon State, Penn State and others).',licence:'Linked only'},
  {name:'Free pattern makers',url:'https://freesewing.org',use:'Learn & shop links to free patterns from Mood Fabrics, Peppermint, Oliver + S and FreeSewing.',licence:'Linked only'},
 ]},
 {title:'Pictures',color:'orange',pictures:true,items:[
  {name:'Drawn in BricoLore',use:'Dolls, characters, clothes, hair, patterns and rugs are drawn on your device by BricoLore itself.'},
 ]},
 {title:'Data and services',color:'green',items:[
  {name:'Your device\u2019s speech voices',use:'Music can read the words of a song aloud with a voice built into your device or browser.'},
  {name:'eBay and thrift stores',url:'https://www.goodwill.org/',use:'Shopping links in the Grown-ups\u2019 corner (Goodwill, Salvation Army, Savers, eBay, Mood Fabrics). A grown-up opens them.',licence:'Linked only'},
 ]},
 {title:'Open-source code',color:'violet',items:[
  {name:'three.js',url:'https://threejs.org/',use:'Draws the 3D doll and the 3D pattern preview.',licence:'MIT License',licenceUrl:'https://github.com/mrdoob/three.js/blob/dev/LICENSE',notice:THREE_MIT},
  {name:'jsPDF',url:'https://github.com/parallax/jsPDF',use:'Makes the printable pattern and project sheets.',licence:'MIT License',licenceUrl:'https://github.com/parallax/jsPDF/blob/master/LICENSE',notice:JSPDF_MIT},
 ]},
];

const el=(tag,cls,...kids)=>{const e=document.createElement(tag);if(cls)e.className=cls;kids.forEach(k=>{if(k!=null)e.append(k.nodeType?k:document.createTextNode(k))});return e};
const link=(href,text)=>{const a=el('a',null,text);a.href=href;a.target='_blank';a.rel='noopener';return a};
const SITES={'www.metmuseum.org':'The Metropolitan Museum of Art','www.vam.ac.uk':'Victoria and Albert Museum','en.wikipedia.org':'Wikipedia','www.ucl.ac.uk':'University College London','si.edu':'Smithsonian Institution','nmaahc.si.edu':'Smithsonian National Museum of African American History and Culture','www.sil.si.edu':'Smithsonian Libraries','fashionhistory.fitnyc.edu':'Fashion Institute of Technology','en.unesco.org':'UNESCO','ich.unesco.org':'UNESCO Intangible Cultural Heritage','news.harvard.edu':'Harvard Gazette','dash.harvard.edu':'Harvard DASH','www.pbs.org':'PBS','www.epa.gov':'U.S. Environmental Protection Agency','smarthistory.org':'Smarthistory','www.fda.gov':'U.S. Food and Drug Administration','www.ftc.gov':'U.S. Federal Trade Commission','www.britannica.com':'Encyclopaedia Britannica','www.smithsonianmag.com':'Smithsonian Magazine','www.npr.org':'NPR','foleyhoag.com':'Foley Hoag','www.aljazeera.com':'Al Jazeera','cosmosmagazine.com':'Cosmos Magazine','fitnyc.edu':'Fashion Institute of Technology','www.aao.org':'American Academy of Ophthalmology','www.businesstoday.in':'Business Today','www.taipeitimes.com':'Taipei Times','www.technologyreview.com':'MIT Technology Review','www.thenationalnews.com':'The National'};
function loreSites(){
 const n=new Map();(window.LORE||[]).forEach(e=>{const seen=new Set();(e.src||[]).forEach(s=>{try{const h=new URL(s[1]).hostname;if(!seen.has(h)){seen.add(h);n.set(h,(n.get(h)||0)+1)}}catch(x){}})});
 const ul=el('ul','links');[...n.entries()].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0])).forEach(([h,c])=>ul.append(el('li',null,link('https://'+h+'/',SITES[h]||h),' \u00b7 '+c+(c===1?' entry':' entries'))));
 return el('details','crosssub',el('summary',null,'Sites the lore entries cite ('+n.size+')'),ul);
}
function lorePictures(){
 const ul=el('ul','links');
 (window.LORE||[]).filter(e=>e.img&&e.img.src).forEach(e=>ul.append(el('li',null,el('b',null,String(e.title)),': ',e.img.link?link(e.img.link,String(e.img.credit)):String(e.img.credit||'Credit not listed yet'))));
 ul.append(el('li','small','Licences: ',link('https://creativecommons.org/publicdomain/mark/1.0/','Public domain'),', ',link('https://creativecommons.org/licenses/by/2.5/','CC BY 2.5'),'.'));
 return ul;
}
let built=false;
function build(){
 const box=document.getElementById('crossOut');if(!box||built)return;built=true;
 GROUPS.forEach(g=>{
  const ul=el('ul','links');
  g.items.forEach(it=>{
   const li=el('li',null,it.url?link(it.url,it.name):el('b',null,it.name),el('div','small',it.use));
   if(it.licence)li.append(el('div','small','Licence: ',it.licenceUrl?link(it.licenceUrl,it.licence):it.licence));
   if(it.notice)li.append(el('details','crosssub',el('summary',null,'Licence notice'),el('pre','crossnotice',it.notice)));
   ul.append(li);
  });
  const body=el('div','body',ul);
  if(g.lore)body.append(loreSites());
  if(g.pictures)body.append(el('h3',null,'Pictures in the lore encyclopedia'),lorePictures());
  const d=el('details','card c-'+g.color,el('summary',null,g.title),body);d.open=true;box.append(d);
 });
 box.append(el('p','small','Some content updates from brunchlore.com.'));
}
window.BricoCrossroads={show:build};
})();
