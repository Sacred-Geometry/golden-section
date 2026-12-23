#!/usr/bin/env python3
"""Draws each folder's favicon.svg (the hub's and every page's), each from its share card's drawing, small enough for a
browser tab: python3 tools/make-icons.py . (run from the repo root). Add a page's icon here when you add a page."""
import math, sys
P=(1+5**.5)/2; p=1/P
GOLD='#a8741a'; INK='#1f1c17'; BLUE='#2f6db3'; RED='#b8443c'; VIOLET='#7a4fb8'
DARK="<style>@media (prefers-color-scheme: dark){.ink{stroke:#e9e2d2}.dot{stroke:#e9e2d2}}</style>"
def f(v): return f'{v:.2f}'.rstrip('0').rstrip('.')
def svg(body, title): return f"<svg xmlns='http://www.w3.org/2000/svg' viewBox='-16 -16 32 32'><title>{title}</title>{DARK}{body}</svg>\n"
out={}
# hub: the hub logo (triangle in a circle with the golden midline), as before
R=13.5
tri=[(0,-R),(R*math.sqrt(3)/2,R/2),(-R*math.sqrt(3)/2,R/2)]
my=-R/4; mx=math.sqrt(R*R-my*my)
trid='M'+'L'.join(f(x)+' '+f(y) for x,y in tri)+'Z'
out['index']=svg(f"<circle r='{R}' fill='none' stroke='{GOLD}' stroke-width='2.2'/><path class='ink' d='{trid}' fill='none' stroke='{INK}' stroke-width='1.8' stroke-linejoin='round'/><path d='M{f(-mx)} {f(my)}H{f(mx)}' stroke='{BLUE}' stroke-width='2.2' stroke-linecap='round'/><circle cx='{f(R*math.sqrt(3)/4)}' cy='{f(my)}' r='2.1' fill='{VIOLET}'/>", 'Golden Section')
# triangle page: its share card, reduced: triangle, midline to the circle, a red line from the lower left corner to the midline's end
out['triangle']=svg(f"<circle r='{R}' fill='none' stroke='{GOLD}' stroke-width='2.2'/><path class='ink' d='{trid}' fill='none' stroke='{INK}' stroke-width='1.6' stroke-linejoin='round'/><path d='M{f(-mx)} {f(my)}H{f(mx)}' stroke='{BLUE}' stroke-width='2' stroke-linecap='round'/><path d='M{f(tri[2][0])} {f(tri[2][1])}L{f(mx)} {f(my)}' stroke='{RED}' stroke-width='1.6' stroke-linecap='round'/>", 'The golden midline')
# spiral page: golden rectangle 1 × Φ, squares and five quarter turns, as on its share card
s=29/P; x0=-s/2; y0=-29/2
X=lambda x: f(x0+x*s); Y=lambda y: f(y0+y*s)
sq=[(0,p,1,P),(p*p,0,1,p),(0,0,p*p,p*p),(0,p*p,p**3,p),(p**3,p-p**4,p*p,p)]
rects=''.join(f"<path d='M{X(a)} {Y(b)}H{X(c)}V{Y(d)}H{X(a)}Z'/>" for a,b,c,d in sq)
pts=[(0,P),(1,p),(p*p,0),(0,p*p),(p**3,p),(p*p,p-p**4)]
rad=[1,p,p*p,p**3,p**4]
d=f"M{X(pts[0][0])} {Y(pts[0][1])}"+''.join(f"A{f(r*s)} {f(r*s)} 0 0 0 {X(q[0])} {Y(q[1])}" for r,q in zip(rad,pts[1:]))
out['spiral']=svg(f"<g fill='none' stroke='{GOLD}' stroke-width='1.5'>{rects}</g><path d='{d}' fill='none' stroke='{BLUE}' stroke-width='2.4' stroke-linecap='round'/>", 'The golden spiral')
# pentagon page: the larger star (blue) round the circle (gold) and the pentagram (red), tip L up
r=14.6/(P*P)
ang=lambda k: math.radians(90+72*k)  # D at the bottom: corners at 90° + 72k in SVG's y-down frame
C=[(r*math.cos(ang(k)), r*math.sin(ang(k))) for k in range(5)]
T=[(P*P*r*math.cos(ang(k)+math.pi), P*P*r*math.sin(ang(k)+math.pi)) for k in range(5)]
# star outline: tip, then the corner after it, round the five tips
order=[]
for k in range(5):
    t=T[k]; order.append(t)
    # the corner between this tip and the next going round: the one whose angle lies between them
    a1=math.atan2(T[k][1],T[k][0]); 
    best=min(C,key=lambda c: abs(((math.atan2(c[1],c[0])-a1-math.radians(36))+math.pi)%(2*math.pi)-math.pi)); order.append(best)
star='M'+'L'.join(f(x)+' '+f(y) for x,y in order)+'Z'
gram='M'+'L'.join(f(C[(2*k)%5][0])+' '+f(C[(2*k)%5][1]) for k in range(5))+'Z'
out['pentagon']=svg(f"<path d='{gram}' fill='none' stroke='{RED}' stroke-width='1.1' stroke-linejoin='round'/><circle r='{f(r)}' fill='none' stroke='{GOLD}' stroke-width='1.8'/><path d='{star}' fill='none' stroke='{BLUE}' stroke-width='2' stroke-linejoin='round'/>", 'The pentagram')
root=sys.argv[1]
for k,v in out.items():
    path=f"{root}/favicon.svg" if k=='index' else f"{root}/{k}/favicon.svg"
    open(path,'w').write(v); print(path, len(v))
