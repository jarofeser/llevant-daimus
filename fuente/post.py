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
d.update(b=B,bal=bal,g=g,st=st)
for b in B:
    if b[1]=='v' and Polygon(list(zip(b[3][::2],b[3][1::2]))).distance(Point(-231,-228))<1: b[6]=1;b[5]='#a8583c' if isinstance(b[5],str) else 0xa8583c;print('chalet',b[5],b[6])
json.dump(d,open('site/map.json','w'),ensure_ascii=False,separators=(',',':'))
print(len(rm),'anillos→balcón',len(bal),'balcones',len(B),'vol',len({fi(i) for i in range(len(B)) if B[i][1]=='a'}),'bloques',len(st))
import bisect
co=d['coast']
for n,x,z in(('trangol',-198.3,-411.4),('carmen',-211,-221)):
    c=min(co,key=lambda q:abs(q[1]-z))[0];q=Point(x,z);print(n,'a la orilla',round(c-x),sorted((round(P[j].distance(q),1),B[j][1],B[j][0],[round(v) for v in P[j].bounds],int(fi(int(j)))) for j in T.query(q.buffer(30)))[:5])
