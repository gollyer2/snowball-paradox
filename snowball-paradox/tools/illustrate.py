"""Draw the spinning snow textures, foreground needles and dial ornament from scratch."""
from PIL import Image,ImageDraw
from math import sin,cos,tau,hypot,sqrt
from pathlib import Path
import random
out=Path(__file__).resolve().parents[1]/"public"
rnd=random.Random(243)
for i,tint in enumerate([(255,255,255),(129,243,255),(214,167,255),(255,196,145),(135,255,208),(255,161,205),(171,191,255)]):
    art=Image.new("RGBA",(192,192))
    for x in range(192):
        for y in range(192):
            u,v=(x-96)/92,(y-96)/92
            r=hypot(u,v)
            if r>1+0.009*sin(23*u)*cos(28*v)+rnd.uniform(-0.006,0.006):continue
            z=sqrt(max(0,1-r*r))
            light=0.46*z-0.42*u-0.7*v
            b=max(0,min(1,light+0.24))
            if i:b=max(.1,min(1,b*.6+0.4*abs(sin(14*u+9*v))+r**12))
            shadow=(61,122,189) if not i else (30,53,123)
            c=[min(255,max(0,int(j*b+k*(1-b)+rnd.gauss(0,8)+60*r**18))) for j,k in zip(tint,shadow)]
            art.putpixel((x,y),tuple(c)+(255 if not i else int(140+110*r**3),))
    d=ImageDraw.Draw(art)
    for k in range(290):
        t=rnd.random()*tau;r=sqrt(rnd.random())*88
        x,y=96+cos(t)*r,96+sin(t)*r
        w=rnd.choice([1,1,1,2,3])
        d.ellipse((x,y,x+w,y+w),rnd.choice(['#ffffff','#d5edff','#bcd9ee'] if not i else ['#ffffff','#a6ecff']))
    def star(color,w):
        for k in range(6):
            def tip(r,a=0):
                t=k*tau/6+a
                return (96+sin(t)*r,96+cos(t)*r)
            d.line([tip(0),tip(64)],color,width=w)
            for sign in (-1,1):
                d.line([tip(31),tip(52,sign*.33)],color,width=w-1)
                d.line([tip(19),tip(26,sign*.51)],color,width=w-2)
    if i:star('#ffffff',6)
    else:
        star('#70b0d7',7);star('#e9fcff',4)
        d.polygon([(96,73),(111,96),(96,119),(81,96)],'#d29140',outline='#fff4c2',width=4)
        d.ellipse((91,90,101,100),'#ffffff')
    art.save(out/f"orb{i}.png")
art=Image.new('RGBA',(1000,620))
d=ImageDraw.Draw(art)
def sprig(x,y,length,t,depth):
    end=(x+length*cos(t),y+length*sin(t))
    d.line([(x,y),end],('#071528' if depth else '#102840'),width=max(1,int(length/28)))
    if depth:
        for i in range(3,14):
            u=i/14
            for sign in [-1,1]:
                a=t+sign*rnd.uniform(.33,.86)
                sprig(x+(end[0]-x)*u,y+(end[1]-y)*u,length*rnd.uniform(.22,.4)*(1.3-.67*u),a,depth-1)
    else:
        hue=rnd.choice(['#081b30','#102639','#0f2942','#123051','#11233c'])
        for i in range(12):
            u=i/12
            a=t+rnd.uniform(.4,1.3)*rnd.choice([1,-1]);r=rnd.uniform(7,26)
            p=x+(end[0]-x)*u,y+(end[1]-y)*u
            d.line([p,(p[0]+r*cos(a),p[1]+r*sin(a))],hue,width=3)
        if sin(t)<0 and rnd.random()<.36:
            d.line([(x-3,y-3),end],rnd.choice(['#326089','#305276','#1d4461']),width=5)
for a in [-1.25,-.68,-.38,-.16]:
    sprig(-24,645,635,a,3)
art.resize((620,385),Image.Resampling.LANCZOS).save(out/'sprigs.png')
parts=['<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="-50 -50 100 100">','<g stroke="#f4d493" stroke-width="1.8" fill="none">']
for i in range(6):
    parts.append(f'<g transform="rotate({60*i})"><path d="M0 0V-46M-9-35L0-25 9-35M-9-24L0-15 9-24M0-40L-3-34 0-30 3-34Z M0-16L13-22 13-8Z"/><circle cy="-46" r="1.8" fill="#ffeac1"/></g>')
parts.append('<circle r="8" fill="#13243a"/><circle r="3" fill="#ffefcc"/></g></svg>')
(out/'crest.svg').write_text(''.join(parts))
