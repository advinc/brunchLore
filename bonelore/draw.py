import sys
from PIL import Image, ImageDraw, ImageFont, ImageChops
CR=(245,240,234,255);OR=(226,155,46,255);GR=(207,205,199,255)
F={'sb':'/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf','ib':'/usr/share/fonts/opentype/inter/Inter-Bold.otf','im':'/usr/share/fonts/opentype/inter/Inter-Medium.otf','is':'/usr/share/fonts/opentype/inter/Inter-SemiBold.otf','si':'/tmp/bl/f/DejaVuSerif-Italic.ttf'}
from fontTools.ttLib import TTFont
from fontTools.pens.boundsPen import BoundsPen
_c={}
def ink(p,ch):
  t=_c.setdefault(p,TTFont(p));g=t.getGlyphSet();b=BoundsPen(g);g[t.getBestCmap()[ord(ch)]].draw(b);e=t['head'].unitsPerEm
  return b.bounds[0]/e,b.bounds[2]/e
class C:
  def __init__(s,W,H,K,out=4800):
    s.k=out/W;s.K=K;s.im=Image.new('RGBA',(out,round(H*out/W)),(CR[0],CR[1],CR[2],0));s.d=ImageDraw.Draw(s.im)
  def u(s,v): return v/s.K*s.k
  def runs(s,runs,x0,x1,base,f,capspan=None,size=None,ls=None,fit=True,center=None):
    # runs [(text,color)], ink from x0 to x1 in ref px; size in ref px; solve letter spacing (or size)
    def lay(sz,l):
      ft=ImageFont.truetype(F[f],1000);x=0;pos=[];txt=''.join(t for t,_ in runs);cols=[c for t,c in runs for _ in t]
      for i,ch in enumerate(txt):
        pos.append((ch,x,cols[i]));nx=txt[i+1:i+2]
        x+=(ft.getlength(ch+nx)-ft.getlength(nx))*sz/1000+l
      a=ink(F[f],txt[0])[0]*sz;b=pos[-1][1]+ink(F[f],txt[-1])[1]*sz
      return pos,a,b
    if fit:
      if size:
        lo=0;p,a,b=lay(size,0);ls=((x1-x0)-(b-a))/max(1,len(p)-1)
      else:
        p,a,b=lay(100,ls or 0);size=100*(x1-x0)/(b-a);ls=(ls or 0)*size/100
    p,a,b=lay(size,ls);
    if center is not None:x0=center-(b-a)/2
    print(''.join(t for t,_ in runs),'size',round(size,2),'ls/em',round(ls/size,4),'x',round(x0,1),round(x0+b-a,1))
    ft=ImageFont.truetype(F[f],s.u(size))
    for ch,x,c in p:
      s.d.text((s.u(x0-a+x),s.u(base)),ch,font=ft,fill=c,anchor='ls')
    return size,ls
  def bone(s,xl,xr,yt,yb,r,bt,bb,marks):
    u=s.u
    for cx in(xl+r,xr-r):
      for cy in(yt+r,yb-r): s.d.ellipse([u(cx-r),u(cy-r),u(cx+r),u(cy+r)],fill=CR)
    s.d.rectangle([u(xl+r),u(bt),u(xr-r),u(bb)],fill=CR)
    xs,w,t,b,sl=marks
    for x in xs:s.d.rectangle([u(x),u(t),u(x+w),u(b)],fill=OR)
    s.d.polygon([(u(x),u(y)) for x,y in sl],fill=OR)
def cmp(c,ref,name,new):
  r=Image.open(ref).convert('RGB');bg=Image.new('RGBA',c.im.size,(17,17,17,255));bg.alpha_composite(c.im)
  w=round(c.im.size[0]/c.k*c.K);h=round(c.im.size[1]/c.k*c.K);g=bg.convert('RGB').resize((w,h),Image.LANCZOS);rr=Image.new('RGB',(w,h),(17,17,17));rr.paste(r)
  o=Image.new('RGB',(w,h*2));o.paste(g,(0,0));o.paste(ImageChops.difference(g,rr),(0,h));o.save(name+'_cmp.png')
new='new' in sys.argv; L='L' if new else 'l'
bn=lambda:[('Bone',CR),(L+'ore',OR)]
# tally
K=1164/1200;c=C(1200,866,K)
c.bone(102,1062,23,424,112,127,321,([321,374,427,480,604,657,710,763,816],21.3,153,294,[(303,281),(510,154),(520,171),(314,296)]))
c.runs(bn(),23.5,1140.5,617 if new else 624.5,'sb',size=None if new else 226.3,ls=-1 if new else None)
c.runs([('Math, one step at a time.',CR)],106.5,1057.5,801.5,'is',size=73.5)
cmp(c,'tally_ref.png','tally',new);c.im.save('bonelore-tally-bone.png')
# mark
K=952.7/1200;c=C(1200,1058,K)
c.bone(46.5,909.5,18,378.5,100.7,111,286.5,([243.7,291.3,338.7,386.5,498,545.3,593,640.5,688],19,135,262,[(228,249),(413,136),(422,151),(237,263)]))
c.runs([('One mark at a time.',CR)],17.5,935.5,476.5,'sb',size=84.8)
c.runs([('Counting since the Ishango bone,',GR)],88.5,866,602.5,'is',size=48)
c.runs([('over 20,000 years ago.',GR)],205,749,671.5,'is',size=48)
s,l=c.runs([('Bone',CR),('lore',OR)],351,604.5,821.5,'sb',size=51.5) if not new else (51.5,None)
if new:
  import json;ls=json.load(open('ls.json'))['mark'];c.runs(bn(),0,0,821.5,'sb',size=51.5,ls=ls,fit=False,center=478)
else:mark=l
cmp(c,'mark_ref.png','mark',new);c.im.save('bonelore-one-mark.png')
# euler
K=1288/1200;c=C(1200,881,K)
from fontTools.pens.basePen import BasePen
def ob(ch,size,x0,base,sk=.2):
  # upright glyph slanted, left ink edge at x0
  ft=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSerif.ttf',round(c.u(size)));w=round(c.u(size)*1.4);h=round(c.u(size)*1.5);by=round(c.u(size)*1.1);ox=round(c.u(size)*.3)
  m=Image.new('L',(w,h),0);ImageDraw.Draw(m).text((ox,by),ch,font=ft,fill=255,anchor='ls')
  m=m.transform((w,h),Image.AFFINE,(1,sk,-sk*by,0,1,0),Image.BICUBIC);bb=m.point(lambda v:255*(v>127)).getbbox()
  print(ch,'x',x0,round(x0+(bb[2]-bb[0])/c.k*c.K,1),'y',round(base-(by-bb[1])/c.k*c.K,1))
  layer=Image.new('RGBA',(w,h),CR);layer.putalpha(m);c.im.alpha_composite(layer,(round(c.u(x0))-bb[0],round(c.u(base))-by))
for g in (('e',212*1.08,58,230.5),('i',131,175,124.5),('π',131,217,124.5),('+',229,406,230.5),('1',229,662,230.5),('=',229,876,230.5),('0',229,1132,230.5)): ob(*g)
c.runs([('FIVE NUMBERS. ONE LINE.',OR)],34.5,1251,459,'ib',size=71.5)
c.bone(434.5,852,636,810,48.6,681,766,([530,553,576,599,653,676,699,722.5,745.5],9,692.5,754,[(523,748),(612,693.5),(617,701),(528,755)]))
if new:c.runs(bn(),0,0,917,'sb',size=66.5,ls=json.load(open('ls.json'))['euler'],fit=False,center=643)
else:
  s,l=c.runs(bn(),476,810.5,917,'sb',size=66.5)
  import json;json.dump({'mark':mark,'euler':l},open('ls.json','w'))
cmp(c,'euler_ref.png','euler',new);c.im.save('bonelore-euler.png')
