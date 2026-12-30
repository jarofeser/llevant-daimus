# agrupa volúmenes en edificios, convierte anillos finos en balcones y localiza los bloques observados
import json,math
from shapely.geometry import Polygon,Point
from shapely.strtree import STRtree
d=json.load(open('map.json'));B=d['b']
P=[Polygon(list(zip(b[3][::2],b[3][1::2]))).buffer(0) for b in B];T=STRtree(P)
bal=[];rm=set()
for i,(b,p) in enumerate(zip(B,P)):
    if b[0]<3 or b[2] or p.length==0:continue
    t=2*p.area/p.length
    if t<1.0 or (t<1.35 and p.area>25):
        c=[(p.boundary.intersection(P[j].buffer(.5)).length,j) for j in T.query(p.buffer(.5)) if j!=i and P[j].area>p.area*1.5 and B[j][0]>=b[0] and B[j][0]>=4]
        if c and max(c)[0]>1.5:bal.append([b[0],b[3],max(c)[1]]);rm.add(i)
for f,q in [x[:2] for x in d['bal']]:
    p=Polygon(list(zip(q[::2],q[1::2]))).buffer(0)
    c=[(p.buffer(.5).intersection(P[j]).area,B[j][0],j) for j in T.query(p.buffer(1)) if j not in rm and B[j][0]>=3 and B[j][0]>=f]
    if c:bal.append([f,q,max(c)[2]])
keep=[i for i in range(len(B)) if i not in rm];new={o:n for n,o in enumerate(keep)}
bal=[[f,q,new[j]] for f,q,j in bal if j in new]
B=[B[i] for i in keep];P=[P[i] for i in keep];T=STRtree(P);par=list(range(len(B)))
def fi(a):
    while par[a]!=a:par[a]=par[par[a]];a=par[a]
    return a
for i in range(len(B)):
    if B[i][1]!='a':continue
    for j in T.query(P[i].buffer(.6)):
        if j>i and B[j][1]=='a' and P[i].distance(P[j])<.6 and not(B[i][2] and B[j][2] and B[i][2]!=B[j][2]):par[fi(int(j))]=fi(i)
g=[fi(i) for i in range(len(B))]
PICK=[l.split('|') for l in '''Rotonda|rot
La Torre|rot
Pinocho|pin
Nayade|nay
Artiamis|art
Gallia|gal
Costa Blanca I|cb1
Costa Blanca VII|cb7
Costa Blanca VI|cb6
Costa Blanca VIII|cb8
Marina Club|mar
Aguamar I|agu
Finamar III|fin
Apartamentos Plaza Colón|oc
Costa Blanca|pea
Doramar|whb
Ulises|whb
Guardamar A|whb
Parquemar VII|ocd
San Julio|och
-82,-80|obra
-68,22|oc
-55,58|oc
-61,37|oc
-23,82|cre
-50,-0|art
-222,-213|car
-201,-198|sur
-292,-303|cha
-255,-150|azu
-285,-155|ter
-250,-205|gri
-268,-318|cre
-108,160|bri
-105,185|grb
-160,160|cre
58,180|gra
62,205|gra
115,470|pea
120,505|pea
318,565|whb
322,622|ocd
-200,5|mar
-215,-40|mar
-65,-85|obra'''.split('\n')]
st={}
for k,s in PICK:
    if k[0]=='-' or k[0].isdigit():
        x,z=map(float,k.split(','));q=Point(x,z);c=[(P[j].distance(q),j) for j in T.query(q.buffer(22)) if B[j][1]=='a' and P[j].area>60]
        if not c:print('nada',k,s);continue
        dd,j=min(c);r=fi(int(j))
        if str(r) not in st:st[str(r)]=s
        print(k,s,round(dd),B[j][2] or '-',B[j][0])
    else:
        for i in range(len(B)):
            if B[i][2]==k:st[str(fi(i))]=s
d['loc']=[l for l in d['loc'] if l[0] not in('Chiringuito Trangol','Casa Carmen','Mala Pécora','Divino Beach','La Última','Supermercado Charter')]+[['Chiringuito Trangol',-198.3,-411.4,'bar'],['Casa Carmen',-211,-221,'bar'],['Mala Pécora',235,433,'bar'],['Divino Beach',220,424,'bar'],['La Última',215,448,'bar'],['Supermercado Charter',-271,-316,'bar']]
d['loc'].append(['Nou Salobre',-61.6,42.2,'bar'])
# Bloque del Nou Salobre: los salientes del catastro son terrazas (las dibuja salobre.js) y se abre el hueco del local
UU,NN=(-.8684,.4959),(.4959,.8684)
def sd(x,z): return ((x+43)*UU[0]+(z-30.4)*UU[1],(x+43)*NN[0]+(z-30.4)*NN[1])
def xz(s,t): return (-43+UU[0]*s+NN[0]*t,30.4+UU[1]*s+NN[1]*t)
cu=min((P[j].distance(Point(*xz(12,-3))),j) for j in T.query(Point(*xz(12,-3)).buffer(4)) if B[j][1]=='a' and P[j].area>150)[1];gr=g[cu]
for i in range(len(B)):
    if g[i]!=gr or i==cu:continue
    c=sd(*P[i].centroid.coords[0])
    if c[0]>24 and c[1]<-3:P[cu]=P[cu].union(P[i].buffer(.06))
    q=[xz(9.9,-3.1),xz(10.1,-3.1),xz(10.1,-2.9),xz(9.9,-2.9)];B[i][0]=1;B[i][3]=[round(v,2) for w in q for v in w];B[i][4]='1111'
viejo=list(zip(B[cu][3][::2],B[cu][3][1::2]));fl=B[cu][4];cc=lambda L:sum(a[0]*b[1]-b[0]*a[1] for a,b in zip(L,L[1:]+L[:1]))
N=P[cu].difference(Polygon([xz(18.7,-5),xz(25.4,-5),xz(25.4,9),xz(18.7,9)]))
if N.geom_type!='Polygon':N=max(N.geoms,key=lambda q:q.area)
N=[(round(x,2),round(z,2)) for x,z in Polygon(N.exterior).simplify(.03).exterior.coords[:-1]]
if (cc(N)>0)!=(cc(viejo)>0):N.reverse()
from shapely.geometry import LineString
def fla(a,b):
    m=Point((a[0]+b[0])/2,(a[1]+b[1])/2);s,t=sd(m.x,m.y)
    if -.2<s<37 and t>-5.1 and (t>-.2 or 18.6<s<25.5):return '1'
    return min((LineString([viejo[i],viejo[(i+1)%len(viejo)]]).distance(m),fl[i]) for i in range(len(viejo)))[1]
B[cu][3]=[v for w in N for v in w];B[cu][4]=''.join(fla(a,b) for a,b in zip(N,N[1:]+N[:1]));st[str(gr)]='sal';print('salobre',cu,gr,B[cu][0],len(N),B[cu][4])
d['loc'].append(['El Portal',-20.2,9.6,'bar'])
d['loc'].append(['El 24 horas',-43.2,-162.2,'bar'])
# El Portal: se vacía la esquina del edificio (la levanta portal.js) y se quitan sus dos balcones del catastro
def st2(x,z): return (-(x+16.9)*.505-(z-16.6)*.863,(x+16.9)*.863-(z-16.6)*.505)
def xy2(s,t): return (-16.9-.505*s+.863*t,16.6-.863*s-.505*t)
c2=[i for i in range(len(B)) if B[i][2]=='Artiamis' and P[i].distance(Point(*xy2(1,3)))<2][0];V2=list(zip(B[c2][3][::2],B[c2][3][1::2]));f2=B[c2][4]
N=Polygon(V2).difference(Polygon([xy2(-3,-3),xy2(10.35,-3),xy2(10.35,8),xy2(-3,8)]))
if N.geom_type!='Polygon':N=max(N.geoms,key=lambda q:q.area)
N=[(round(x,2),round(z,2)) for x,z in Polygon(N.exterior).simplify(.03).exterior.coords[:-1]]
if (cc(N)>0)!=(cc(V2)>0):N.reverse()
def fl2(a,b):
    m=Point((a[0]+b[0])/2,(a[1]+b[1])/2);s,t=st2(m.x,m.y)
    if s<10.6 and t<8.1:return '1'
    return min((LineString([V2[i],V2[(i+1)%len(V2)]]).distance(m),f2[i]) for i in range(len(V2)))[1]
B[c2][3]=[v for w in N for v in w];B[c2][4]=''.join(fl2(a,b) for a,b in zip(N,N[1:]+N[:1]))
def fuera(q):
    c=Polygon(list(zip(q[::2],q[1::2]))).centroid;s,t=st2(c.x,c.y);return s<10.6 and -3<t<9
nb=len(bal);bal=[x for x in bal if not fuera(x[1])];print('portal',c2,len(V2),len(N),round(Polygon(V2).area),round(Polygon(N).area),B[c2][4],'balcones',nb-len(bal))
# Bar No Bar: se quita el bloque de la esquina de Neptú con Piles (lo levanta nobar.js), con sus balcones y su casetón
def st3(x,z): x+=303.7;z+=358.1;return (-.823*x+.568*z,.568*x+.823*z)
def xy3(s,t): return (-303.7-.823*s+.568*t,-358.1+.568*s+.823*t)
c3=[i for i in range(len(B)) if B[i][1]=='a' and P[i].contains(Point(*xy3(5,5))) and B[i][0]==5][0];V3=list(zip(B[c3][3][::2],B[c3][3][1::2]));f3=B[c3][4]
N=Polygon(V3).difference(Polygon([xy3(-3,-1),xy3(17.85,-1),xy3(17.85,14.5),xy3(-3,14.5)]));N=max(N.geoms,key=lambda q:q.area) if N.geom_type!='Polygon' else N
N=[(round(x,2),round(z,2)) for x,z in Polygon(N.exterior).simplify(.03).exterior.coords[:-1]]
if (cc(N)>0)!=(cc(V3)>0):N.reverse()
def fl3(a,b):
    m=Point((a[0]+b[0])/2,(a[1]+b[1])/2)
    if st3(m.x,m.y)[0]<18:return '1'
    return min((LineString([V3[i],V3[(i+1)%len(V3)]]).distance(m),f3[i]) for i in range(len(V3)))[1]
B[c3][3]=[v for w in N for v in w];B[c3][4]=''.join(fl3(a,b) for a,b in zip(N,N[1:]+N[:1]));st[str(g[c3])]='nob'
for i in range(len(B)):
    s,t=st3(*P[i].centroid.coords[0]) if P[i].area else (99,99)
    if i!=c3 and 0<s<17 and 0<t<12:q=[xy3(12,5),xy3(12.2,5),xy3(12.2,5.2),xy3(12,5.2)];B[i][0]=1;B[i][3]=[round(v,2) for w in q for v in w];B[i][4]='1111';print('casetón',i)
def fue3(q):
    c=Polygon(list(zip(q[::2],q[1::2]))).centroid;s,t=st3(c.x,c.y);return -4<s<18 and -4<t<15
nb=len(bal);bal=[x for x in bal if not fue3(x[1])];print('nobar',c3,len(V3),len(N),B[c3][4],'balcones',nb-len(bal))
# El 24 horas: se quita el extremo de la casa baja del paseo (lo levanta horas24.js)
def st4(x,z): x+=45.7;z+=165.1;return (.533*x+.846*z,-.846*x+.533*z)
def xy4(s,t): return (-45.7+.533*s-.846*t,-165.1+.846*s+.533*t)
c4=[i for i in range(len(B)) if B[i][1]=='v' and P[i].contains(Point(*xy4(12,4)))][0];V4=list(zip(B[c4][3][::2],B[c4][3][1::2]));f4=B[c4][4]
N=Polygon(V4).difference(Polygon([xy4(-3,-2),xy4(8.6,-2),xy4(8.6,14),xy4(-3,14)]));N=max(N.geoms,key=lambda q:q.area) if N.geom_type!='Polygon' else N
N=[(round(x,2),round(z,2)) for x,z in Polygon(N.exterior).simplify(.03).exterior.coords[:-1]]
if (cc(N)>0)!=(cc(V4)>0):N.reverse()
def fl4(a,b):
    m=Point((a[0]+b[0])/2,(a[1]+b[1])/2)
    if st4(m.x,m.y)[0]<8.8:return '0'
    return min((LineString([V4[i],V4[(i+1)%len(V4)]]).distance(m),f4[i]) for i in range(len(V4)))[1]
B[c4][3]=[v for w in N for v in w];B[c4][4]=''.join(fl4(a,b) for a,b in zip(N,N[1:]+N[:1]));print('24 horas',c4,len(V4),len(N),B[c4][4])
d.update(b=B,bal=bal,g=g,st=st)
for b in B:
    if b[1]=='v' and Polygon(list(zip(b[3][::2],b[3][1::2]))).distance(Point(-231,-228))<1: b[6]=1;b[5]='#a8583c' if isinstance(b[5],str) else 0xa8583c;print('chalet',b[5],b[6])
json.dump(d,open('site/map.json','w'),ensure_ascii=False,separators=(',',':'))
print(len(rm),'anillos→balcón',len(bal),'balcones',len(B),'vol',len({fi(i) for i in range(len(B)) if B[i][1]=='a'}),'bloques',len(st))
import bisect
co=d['coast']
for n,x,z in(('trangol',-198.3,-411.4),('carmen',-211,-221)):
    c=min(co,key=lambda q:abs(q[1]-z))[0];q=Point(x,z);print(n,'a la orilla',round(c-x),sorted((round(P[j].distance(q),1),B[j][1],B[j][0],[round(v) for v in P[j].bounds],int(fi(int(j)))) for j in T.query(q.buffer(30)))[:5])
