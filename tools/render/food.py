# The food pieces of Diet AI. Each function builds one scene; names are the sprite names used by plate.js.
import sys,time,json;sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from kit import *
RNG=random.Random(7)
M={}
def mat(k,*a,**w):
    if k not in M:M[k]=principled(k,*a,**w)
    return M[k]
STEELP=[(0,.02),(.30,.02),(.34,.0),(.36,.03),(.46,.10),(.56,.28),(.60,.46),(.62,.50),(.635,.51),(.64,.495),(.632,.478),(.612,.47),(.59,.44),(.545,.27),(.45,.115),(.33,.06),(0,.05)]
def steel():return mat('steel','#dde1e4',.2,1,var=(3,'#cbd0d4',.6))
def wall(z):return float(np.interp(z,[.06,.115,.27,.44,.47],[.33,.45,.545,.59,.612]))
def katori():return lathe(STEELP,144,steel())
def leaf():
    if 'leafo' not in M:
        pts=[];n=60
        for i in range(n):
            a=2*math.pi*i/n;r=.5+.5*abs(math.cos(1.5*a))**.6;r*=1+.12*math.cos(12*a);pts.append((r*math.cos(a),r*math.sin(a)))
        V=[(0,0,0)]+[(x,y,.12*(x*x+y*y)+.05*math.sin(5*x)) for x,y in pts];F=[(0,i+1,(i+1)%n+1) for i in range(n)]
        M['leafo']=hide(link(mesh('leaf',V,F,mat('leafm','#3f8a1c',.42,sss=.2,var=(4,'#6bab2f',.6)))))
    return M['leafo']
def curryleaf():
    if 'cleaf' not in M:
        n=9;V=[];F=[]
        for i in range(n):
            t=i/(n-1);w=.32*math.sin(math.pi*t**.8)+.002;V+=[(t*2-1,-w,.10*w),(t*2-1,0,0.0),(t*2-1,w,.10*w)]
        for i in range(n-1):F+=[(i*3,i*3+1,i*3+4,i*3+3),(i*3+1,i*3+2,i*3+5,i*3+4)]
        M['cleaf']=hide(link(mesh('cleaf',V,F,mat('cleafm','#2f5e16',.35,coat=.4))))
    return M['cleaf']
def bean(r,sub=2,m=None,k=.0):return ico(r,sub,m,(lambda v:(v.x*1.25,v.y*.85+k*(v.x*v.x)/r,v.z*.8)))
def proto(kind):
    if 'p_'+kind in M:return M['p_'+kind]
    r=RNG;b=None
    if kind=='chickpea':b=[ico(.052,3,mat('chick','#DDA24A',.42,sss=.2,coat=.25,var=(9,'#C98430',.6)),lambda v:(v.x*(1.02),v.y*(1+.16*max(0,v.x)/.052),v.z*(1-.10*abs(v.y)/.052)))]
    elif kind=='chana':b=[ico(.042,3,mat('kchana','#5b3418',.4,coat=.35,var=(9,'#7a4a24',.6)),lambda v:(v.x,v.y*(1+.2*max(0,v.x)/.042),v.z*.92))]
    elif kind=='rajma':b=[bean(.05,3,mat('rajma','#7a1f16',.28,coat=.6,var=(6,'#5a130d',.6)),.35)]
    elif kind=='lobia':b=[bean(.036,2,mat('lobia','#d9b98a',.4,coat=.3),.3)]
    elif kind=='soybean':b=[bean(.040,2,mat('soyb','#b07a3a',.35,coat=.5,var=(7,'#8a5a26',.6)),.1)]
    elif kind=='pea':b=[ico(.040,2,mat('pea','#6fae2e',.35,sss=.2,coat=.3,var=(8,'#86c23f',.6)))]
    elif kind=='ypea':b=[ico(.038,2,mat('ypea','#e0b341',.4,coat=.3,var=(8,'#cf9a2c',.6)))]
    elif kind=='moong':b=[ico(.024,1,mat('moong','#7f9a3a',.4,coat=.2),lambda v:(v.x*1.3,v.y,v.z))]
    elif kind=='sprout':
        cv=[ico(.026,1,mat('moong','#7f9a3a',.4,coat=.2),lambda v:(v.x*1.3,v.y,v.z)),tube([(0,0,0),(.05,.02,.01),(.09,.0,.015),(.13,-.03,.01)],.008,mat('spr','#efe8cf',.4,sss=.2))];b=cv
    elif kind=='paneer':b=[rbox(.13,.12,.09,.018,mat('paneer','#fbf4e2',.45,sss=.35,var=(5,'#f2e4c4',.5)),jitter=.018,rng=r) for _ in range(3)]
    elif kind=='paneerfry':b=[rbox(.13,.12,.09,.018,mat('paneerf','#f7e6bd',.45,sss=.25,var=(4,'#d99a45',.55)),jitter=.018,rng=r) for _ in range(3)]
    elif kind=='potato':b=[rbox(.12,.10,.09,.028,mat('potato','#f0cb5e',.4,sss=.3,coat=.25,var=(5,'#e0ad38',.6)),jitter=.05,rng=r) for _ in range(4)]
    elif kind=='carrot':b=[rbox(.062,.062,.055,.012,mat('carrot','#ee7a1c',.35,sss=.2,coat=.3),jitter=.012,rng=r) for _ in range(2)]
    elif kind=='pale':b=[rbox(.10,.09,.07,.022,mat('pale','#c5d69a',.3,sss=.45,coat=.4,var=(5,'#dfe7bd',.6)),jitter=.03,rng=r) for _ in range(3)]
    elif kind=='pumpkin':b=[rbox(.11,.10,.08,.022,mat('pump','#f0962a',.35,sss=.35,coat=.3,var=(5,'#e07d16',.6)),jitter=.03,rng=r) for _ in range(3)]
    elif kind=='bean':b=[cyl(.021,.13,mat('gbean','#5d9a2c',.35,coat=.3,var=(7,'#79b53d',.6)),12,.006),cyl(.020,.09,mat('gbean','#5d9a2c',.35),12,.006)]
    elif kind=='okra':b=[okra()]
    elif kind=='tomato':b=[rbox(.11,.09,.03,.014,mat('tom','#d8341c',.22,sss=.25,coat=.6,var=(6,'#ee5a2a',.6)),jitter=.03,rng=r) for _ in range(3)]
    elif kind=='brinjal':b=[ico(.11,3,mat('brin','#3c1a3e',.18,coat=.8,var=(4,'#5d2f52',.5)),lambda v:(v.x*1.5,v.y*.8*(1+.35*v.x/.11),v.z*.6))]
    elif kind=='mushroom':b=[ico(.085,3,mat('mush','#c79a6b',.4,coat=.3,var=(5,'#a87546',.6)),lambda v:(v.x,v.y,max(-.02,v.z*.6)))]
    elif kind=='bamboo':b=[rbox(.16,.045,.018,.006,mat('bam','#efe0b4',.4,sss=.2),jitter=.01,rng=r) for _ in range(2)]
    elif kind=='dumpling':b=[ico(.082,3,mat('dump','#c9822c',.6,var=(14,'#a8621c',.7),bump=(30,.5)),lambda v:(v.x*(1+.12*math.sin(v.y*50)),v.y*(1+.12*math.sin(v.x*44)),v.z*.8))]
    elif kind=='gatta':b=[cyl(.062,.09,mat('gatta','#dca33f',.55,var=(12,'#c4852a',.6),bump=(30,.3)),24,.012)]
    elif kind=='wdump':b=[ico(.075,3,mat('wd','#e8d6b0',.6,var=(12,'#d3b987',.6),bump=(28,.4)),lambda v:(v.x*1.1,v.y,v.z*.8))]
    elif kind=='chicken':b=[ico(.14,4,mat('chk','#b9672c',.35,coat=.45,var=(6,'#8d441a',.7),bump=(18,.4)),lambda v,s=i:(v.x*(1.15+.2*math.sin(9*v.y+s)),v.y*(.85+.22*math.sin(11*v.x+s)),v.z*.62)) for i in range(3)]
    elif kind=='wchicken':b=[ico(.13,4,mat('wchk','#ecd0a2',.4,coat=.3,sss=.2,var=(6,'#d6ac73',.7),bump=(18,.3)),lambda v,s=i:(v.x*(1.15+.2*math.sin(9*v.y+s)),v.y*(.85+.22*math.sin(11*v.x+s)),v.z*.62)) for i in range(3)]
    elif kind=='mutton':b=[ico(.12,4,mat('mut','#6b2c15',.35,coat=.5,var=(6,'#4c1c0c',.7),bump=(20,.5)),lambda v,s=i:(v.x*(1.1+.2*math.sin(13*v.y+s)),v.y*(.95+.2*math.sin(10*v.x+s)),v.z*.7)) for i in range(3)]
    elif kind=='fish':b=[steak('#f0d3a6','#c98a48'),steak('#ecc892','#b87436')]
    elif kind=='wfish':b=[steak('#f8ecd6','#dcc09a')]
    elif kind=='prawn':b=[prawn()]
    elif kind=='egg':b=[egghalf()]
    elif kind=='mince':b=[ico(.030,1,mat('mince','#8a5a30',.6,var=(12,'#6d4220',.7)),lambda v:(v.x*(1+.3*math.sin(60*v.y)),v.y,v.z*.8))]
    elif kind=='crumb':b=[ico(.034,2,mat('crumb','#f3dca0',.55,sss=.3,var=(12,'#e6bf66',.6)),lambda v:(v.x*(1.1+.3*math.sin(50*v.y)),v.y*(1+.3*math.sin(40*v.x)),v.z*.8))]
    elif kind=='green':b=[greens(i) for i in range(4)]
    elif kind=='coco':b=[rbox(.055,.012,.007,.002,mat('coco','#fffdf6',.5,sss=.3),2)]
    elif kind=='sev':b=[tube([(0,0,0),(.05,.03,.02),(.11,.0,.03),(.16,.04,.0)],.0085,mat('sev','#eab63a',.55))]
    elif kind=='peanut':b=[ico(.034,2,mat('pnut','#c98a4b',.5,var=(8,'#a9652c',.6)),lambda v:(v.x*1.35,v.y*.85,v.z*.85))]
    elif kind=='almond':b=[ico(.058,3,mat('alm','#a5652c',.55,var=(18,'#7e451a',.7)),lambda v:(v.x*1.45,v.y*(.92-.5*v.x/.058*.35),v.z*.55))]
    elif kind=='cashew':b=[bean(.046,3,mat('cash','#f0d9a8',.45,sss=.3),.6)]
    elif kind=='rchana':b=[ico(.040,2,mat('rch','#d8a35a',.6,var=(9,'#b87d36',.6)),lambda v:(v.x,v.y*(1+.18*max(0,v.x)/.04),v.z))]
    elif kind=='makhana':b=[ico(.075,3,mat('mkh','#fbf6ea',.7,sss=.2,var=(9,'#d9b98a',.35),bump=(14,.5)),lambda v,s=i:(v.x*(1+.14*math.sin(30*v.y+s)),v.y*(1+.14*math.sin(27*v.x+s)),v.z*.85)) for i in range(3)]
    elif kind=='apple':b=[rbox(.13,.11,.07,.02,mat('appl','#fbf3d4',.35,sss=.35,coat=.3),jitter=.03,rng=r)]
    elif kind=='applered':b=[rbox(.13,.10,.05,.02,mat('applr','#c62a24',.22,coat=.7,var=(5,'#e2602f',.5)),jitter=.03,rng=r)]
    elif kind=='papaya':b=[rbox(.13,.11,.08,.022,mat('papy','#f4842a',.3,sss=.35,coat=.5),jitter=.02,rng=r)]
    elif kind=='banana':b=[flatcaps(cyl(.075,.035,mat('ban','#fbeebb',.4,sss=.35,var=(6,'#f3dc8c',.5)),28,.01))]
    elif kind=='pome':b=[ico(.028,2,mat('pome','#a80f24',.12,coat=1,sss=.3),lambda v:(v.x*1.2,v.y,v.z))]
    elif kind=='pine':b=[rbox(.15,.10,.08,.018,mat('pinea','#f8cf3a',.3,sss=.35,coat=.5,var=(16,'#eab21c',.6)),jitter=.04,rng=r) for _ in range(3)]
    elif kind=='apricot':b=[ico(.082,3,mat('apri','#dd7f22',.35,sss=.3,coat=.3,var=(6,'#bf5f12',.6),bump=(9,.5)),lambda v:(v.x*1.1,v.y,v.z*.6))]
    elif kind=='raisin':b=[ico(.03,2,mat('rais','#7b4a1c',.35,coat=.4),lambda v:(v.x*1.4,v.y,v.z*.8))]
    elif kind=='leg':b=[drumstick()]
    elif kind=='bone':b=[ring()]
    elif kind=='noodle':b=[tube([(-.28,0,0),(-.12,.10*(i-1),.02),(.05,-.08*(i-1),.0),(.28,.05*i,.01)],.014,mat('nood','#f6e3ac',.3,coat=.4,sss=.2)) for i in range(4)]
    elif kind=='pasta':b=[rbox(.11,.09,.02,.008,mat('pasta','#efdcb0',.4,sss=.25,coat=.3),jitter=.03,rng=r) for _ in range(2)]
    elif kind=='cabb':b=[rbox(.12,.014,.012,.003,mat('cabb','#dbe8ac',.35,sss=.4,coat=.3),2) for _ in range(2)]
    elif kind=='stem':b=[cyl(.012,.17,mat('stem','#5d6a2c',.45,coat=.3,var=(8,'#7c7a35',.6)),8,.003)]
    elif kind=='grain':b=[ico(1,2,mat('rgr','#fffdf5',.35,sss=.4,coat=.2),lambda v:(v.x*.034,v.y*.011,v.z*.011))]
    elif kind=='rpot':b=[ico(.105,3,mat('rpot','#d98a35',.35,coat=.5,var=(7,'#b86420',.6)),lambda v:(v.x*1.12,v.y,v.z*.85))]
    elif kind=='cuket':b=[rbox(.05,.05,.03,.008,mat('cukt','#cfe39a',.25,sss=.4,coat=.5),jitter=.01,rng=r)]
    elif kind=='cuke':b=[cyl(.12,.028,mat('cukef','#dcebb0',.25,sss=.4,coat=.5),36,.008)]
    if b is None:raise Exception('no '+kind)
    M['p_'+kind]=b;return b
def tube(pts,r,m,seg=8,name='tube'):
    cu=D.curves.new(name,'CURVE');cu.dimensions='3D';cu.bevel_depth=r;cu.bevel_resolution=2;cu.resolution_u=6;sp=cu.splines.new('BEZIER');sp.bezier_points.add(len(pts)-1)
    for bp,p in zip(sp.bezier_points,pts):bp.co=p;bp.handle_left_type=bp.handle_right_type='AUTO'
    cu.materials.append(m);return hide(link(D.objects.new(name,cu)))
def okra():
    n=5;V=[(0,0,.028)];F=[];k=40
    for i in range(k):
        a=2*math.pi*i/k;q=.060*(1+.10*math.cos(n*a));V+=[(q*.62*math.cos(a),q*.62*math.sin(a),.014),(q*math.cos(a),q*math.sin(a),.03),(q*1.03*math.cos(a),q*1.03*math.sin(a),-.03)]
    for i in range(k):
        j=(i+1)%k;F+=[(0,1+i*3,1+j*3),(1+i*3,2+i*3,2+j*3,1+j*3),(2+i*3,3+i*3,3+j*3,2+j*3)]
    return hide(link(mesh('okra',V,F,mat('okr','#5f8f2c',.35,coat=.4,var=(9,'#8db84a',.6)))))
def fishsteak(m):return ico(.17,4,m,lambda v:(v.x*1.25,v.y*(.72+.12*math.cos(v.x*14)),v.z*.36*(1+.10*math.sin(v.x*60))))
def prawn():
    pts=[(.12*math.cos(a),.12*math.sin(a),.0) for a in np.linspace(-.6,3.6,9)];V=[];F=[];seg=12
    for i,(x,y,z) in enumerate(pts):
        t=i/(len(pts)-1);a=-.6+4.2*t;r=.052*(1-.62*t)*(1+.10*(i%2))
        for j in range(seg):
            b=2*math.pi*j/seg;V.append((x+r*math.cos(b)*math.cos(a),y+r*math.cos(b)*math.sin(a),z+r*math.sin(b)))
    for i in range(len(pts)-1):
        for j in range(seg):F.append((i*seg+j,i*seg+(j+1)%seg,(i+1)*seg+(j+1)%seg,(i+1)*seg+j))
    return hide(link(mesh('prawn',V,F,mat('prw','#ef8a52',.3,coat=.5,sss=.25,var=(16,'#fbe0c6',.5)))))
def egghalf():
    w=disc(1,0,20,48,lambda X,Y,Q:.10*(1-Q**6)-.10,mat('eggw','#fffdf8',.28,sss=.35,coat=.25),'eggw');yk=ico(1,3,mat('eggy','#f7a81b',.4,sss=.3,var=(6,'#fbbf3f',.5)),lambda v:(v.x*.105,v.y*.105,v.z*.05))
    bm=bmesh.new();bm.from_mesh(w.data);bmesh.ops.scale(bm,vec=(.215,.165,.45),verts=bm.verts);tmp=D.meshes.new('t');yk.data.transform(Matrix.Translation((.015,0,.006)));bm.to_mesh(tmp);bm.free()
    a=D.objects.new('egghalf',tmp);link(a);a.data.materials.clear();a.data.materials.append(M['eggw']);tmp.polygons.foreach_set('use_smooth',[True]*len(tmp.polygons));w.hide_render=True
    bpy.ops.object.select_all(action='DESELECT');yo=D.objects.new('yk2',yk.data.copy());link(yo);a.select_set(True);yo.select_set(True);bpy.context.view_layer.objects.active=a;bpy.ops.object.join();return hide(a)
def greens(s):
    rn=random.Random(s+3);n=14;V=[];F=[]
    for i in range(n+1):
        for j in range(n+1):
            x=(i/n-.5)*.26;y=(j/n-.5)*.17;V.append((x,y,.045*(noise(x,y,14,s+5,2)-.5)*2+.01*math.sin(40*x+s)))
    for i in range(n):
        for j in range(n):F.append((i*(n+1)+j,(i+1)*(n+1)+j,(i+1)*(n+1)+j+1,i*(n+1)+j+1))
    return hide(link(mesh('gr',V,F,mat('grn','#2f6b1f',.32,coat=.45,var=(6,'#4d8a2a',.7)))))
def garnish(z,g,r=.46):
    r_=RNG
    if g.get('leaf'):
        for x,y in poisson(r*.92,.08,g['leaf'],r_):inst(leaf(),(x,y,z+.012),(r_.random()*.6-.3,r_.random()*.6-.3,r_.random()*6.3),.034+r_.random()*.026)
    if g.get('cumin'):
        c=proto_small('cumin');[inst(c,(x,y,z+.006),(0,0,r_.random()*6.3)) for x,y in poisson(r,.045,g['cumin'],r_)]
    if g.get('mustard'):
        c=proto_small('mustard');[inst(c,(x,y,z+.008)) for x,y in poisson(r,.035,g['mustard'],r_)]
    if g.get('sesame'):
        c=proto_small('sesame');[inst(c,(x,y,z+.006),(0,0,r_.random()*6.3)) for x,y in poisson(r,.03,g['sesame'],r_)]
    if g.get('chilli'):
        c=proto_small('chilli');[inst(c,(x,y,z+.01),(r_.random()*.4,r_.random()*.4,r_.random()*6.3),.6+r_.random()*.7) for x,y in poisson(r,.10,g['chilli'],r_)]
    if g.get('dry'):
        c=proto_small('drychilli');[inst(c,(x,y,z+.02),(0,0,r_.random()*6.3),1) for x,y in poisson(r*.6,.2,g['dry'],r_)]
    if g.get('curry'):[inst(curryleaf(),(x,y,z+.015),(r_.random()*.5-.25,r_.random()*.3,r_.random()*6.3),.085+r_.random()*.02) for x,y in poisson(r*.85,.16,g['curry'],r_)]
    if g.get('coco'):[inst(proto('coco')[0],(x,y,z+.012),(r_.random()*.7,r_.random()*.7,r_.random()*6.3),.7+r_.random()*.6) for x,y in poisson(r,.03,g['coco'],r_)]
    if g.get('oil'):
        n,col=g['oil'];m=mat('oil'+col,col,.05,coat=1,coatr=.02,spec=.8)
        for x,y in poisson(r*1.05,.05,n,r_):
            q=.006+.022*r_.random()**2;o=disc(1,0,5,18,lambda X,Y,Q:.16*(1-Q**2),m,'oil');o.scale=(q,q,q);o.location=(x,y,z+.001)
def proto_small(k):
    if 's_'+k in M:return M['s_'+k]
    if k=='cumin':o=ico(1,2,mat('cumin','#6a4518',.6),lambda v:(v.x*.024,v.y*.0065,v.z*.0065))
    if k=='mustard':o=ico(.0125,1,mat('must','#1d1712',.35))
    if k=='sesame':o=ico(1,1,mat('ses','#f6ead0',.5),lambda v:(v.x*.015,v.y*.009,v.z*.005))
    if k=='chilli':o=rbox(.05,.018,.012,.005,mat('chil','#c3190c',.25,coat=.6))
    if k=='drychilli':o=tube([(-.12,0,0),(-.04,.02,.02),(.05,.01,.02),(.13,-.03,0)],.021,mat('dch','#7c120a',.22,coat=.8,bump=(20,.5)))
    M['s_'+k]=o;return o
def bowl(base,var=None,rough=.3,bump=(38,.12,3),sss=.25,coat=.5,level=.385,chunks=(),g=None,rip=.012,swirl=None):
    """a katori with something in it. chunks: (kind, how many, sink 0..1, spacing)"""
    catcher(0);katori();h=lambda X,Y,Q:rip*(noise(X,Y,6,RNG.randrange(99))-.5)*2-.012*Q**8
    rad=wall(level)
    sd=RNG.randrange(99);h=lambda X,Y,Q:rip*(noise(X,Y,6,sd)-.5)*2-.012*Q**8
    disc(rad+.012,level,56,150,h,principled('base',base,rough,sss=sss,coat=coat,coatr=.08,bump=bump,var=var))
    pts=[]
    for kind,n,sink,sp in chunks:
        P=proto(kind);mg=max(max(o.dimensions.x,o.dimensions.y) for o in P)*.5
        for x,y in poisson(max(.12,rad*.985-mg),sp,n,RNG,60):
            o=RNG.choice(P);rz=RNG.random()*6.3;tilt=(RNG.random()-.5)*.5
            inst(o,(x,y,level+.035-.07*sink),(tilt,(RNG.random()-.5)*.5,rz),.9+RNG.random()*.22)
    if swirl:
        m=mat('swirl'+swirl,swirl,.35,sss=.3,coat=.3);pts=[(.30*q*math.cos(q*7),.30*q*math.sin(q*7),level+.004) for q in np.linspace(.15,1,18)];o=tube(pts,.013,m);o.hide_render=False
    garnish(level+.012,g or {},rad*.86)
def pile(chunks,base,var=None,level=.36,rough=.5,g=None,layers=3,top=.12):
    """a dry sabzi heaped in a katori"""
    catcher(0);katori();rad=wall(level)
    disc(rad+.012,level,40,120,lambda X,Y,Q:top*(1-Q**2)*.8,principled('base',base,rough,var=var,bump=(26,.4),coat=.2))
    for L in range(layers):
        for kind,n,sp in chunks:
            P=proto(kind);mg=max(max(o.dimensions.x,o.dimensions.y) for o in P)*.42
            for x,y in poisson(rad*(1-.18*L)-mg,sp,max(1,n//(L+1)),RNG,50):
                q=math.hypot(x,y)/rad;z=level+top*(1-q*q)*.9+.02+.030*L
                inst(RNG.choice(P),(x,y,z),(RNG.random()*1.2-.6,RNG.random()*1.2-.6,RNG.random()*6.3),.88+RNG.random()*.26)
    garnish(level+top*.9+.05,g or {},rad*.6)

def drumstick():
    P=[(0.001,.0),(.05,.004),(.085,.03),(.105,.075),(.10,.13),(.075,.19),(.045,.235),(.030,.26)]
    a=lathe([(q,z) for q,z in P],28,mat('chk','#b9672c',.35,coat=.45,var=(6,'#8d441a',.7),bump=(18,.4)),'leg');b=lathe([(.022,.25),(.022,.32),(.034,.335),(.030,.36),(.001,.365)],20,mat('bone','#f3e6cf',.4))
    bpy.ops.object.select_all(action='DESELECT');a.select_set(True);b.select_set(True);bpy.context.view_layer.objects.active=a;bpy.ops.object.join();a.data.transform(Matrix.Translation((0,0,-.17)));a.data.transform(Matrix.Rotation(math.pi/2,4,'Y'));a.data.transform(Matrix.Scale(1.18,4));a.data.polygons.foreach_set('use_smooth',[True]*len(a.data.polygons));return hide(a)
def ring():
    o=lathe([(.030,-.02),(.052,-.022),(.056,0),(.052,.022),(.030,.02),(.026,0),(.030,-.02)],28,mat('bone','#f3e6cf',.4),'bone');return hide(o)
# ---- rice and other grains in a mound ----
GR={'long':(.050,.0115,.0115),'short':(.030,.0145,.013),'fat':(.032,.017,.016),'flat':(.036,.024,.0045),'round':(.022,.022,.021),'gran':(.0135,.012,.012),'puff':(.036,.022,.021)}
def mound(kind,cols,n=1900,r=.62,ell=.80,H=.20,base=None,wet=0,mix=(),g=None,rough=.4,sss=.35,tr=0,lump=.0):
    catcher(0);rng=RNG;sd=rng.randrange(90);edge=lambda a:.10*(noise(np.cos(a)*1.0,np.sin(a)*1.0,1.7,sd,2)-.5)*2
    prof=lambda q:H*np.clip(1-q**2.4,0,1)**.85
    hh=lambda X,Y,Q:prof(Q)*(1+lump*(noise(X,Y,5,sd,3)-.5)*2)+.006*(noise(X,Y,22,sd+1,2)-.5)*(1-Q)
    b=disc(1,0,44,130,hh,mat('mbase',base or cols[0][0],.5 if not wet else .28,sss=sss,var=(9,cols[-1][0],.6),bump=(26,.5),coat=.1+.4*wet),edge=edge);b.scale=(r*.965,r*ell*.965,1)
    P=[];sx,sy,sz=GR[kind]
    for i,(c,w) in enumerate(cols):
        P+=[(ico(1,2 if kind!='gran' else 1,mat('gr%d'%i,c,rough,sss=sss,coat=.15+.4*wet,trans=tr),(lambda v:(v.x*sx,v.y*sy,v.z*sz)) if kind!='flat' else (lambda v:(v.x*sx,v.y*sy,v.z*sz+.010*(v.x*v.x)-.004))),w)]
    objs=[o for o,w in P];ws=[w for o,w in P]
    for i in range(n):
        a=rng.random()*2*math.pi;q=math.sqrt(rng.random())*1.0;e=1+float(edge(np.array([a]))[0]);x=r*q*math.cos(a)*e;y=r*ell*q*math.sin(a)*e;d=.02;z=float(prof(np.array([q]))[0])
        s=-H*2.0*q**1.4*.85/(r);nx,ny=s*math.cos(a),s*math.sin(a)
        inst(rng.choices(objs,ws)[0],(x,y,z+(.004 if wet else .010)*rng.random()+.003),(math.atan(ny)*-1+rng.gauss(0,.22),math.atan(nx)+rng.gauss(0,.22),rng.random()*6.3),.86+rng.random()*.26)
    for k,m,sp in mix:
        Pm=proto(k)
        for x,y in poisson(r*.80,sp,m,rng,60):
            y*=ell;q=math.hypot(x/r,y/(r*ell));inst(rng.choice(Pm),(x,y,float(prof(np.array([q]))[0])+.018),(rng.random()*.7-.35,rng.random()*.7-.35,rng.random()*6.3),.86+rng.random()*.24)
    if g:
        G=dict(g);z0=H*.93
        for nm,obj,sc in (('leaf',leaf,.036),('curry',curryleaf,.085)):
            for x,y in poisson(r*.62,.11,G.pop(nm,0),rng):q=math.hypot(x/r,y*ell/(r*ell));inst(obj(),(x,y*ell,float(prof(np.array([q]))[0])+.03),(rng.random()*.6-.3,rng.random()*.6-.3,rng.random()*6.3),sc*(.85+rng.random()*.4))
        for nm in ('cumin','mustard','sesame','chilli','dry'):
            for x,y in poisson(r*.78,.05 if nm!='dry' else .3,G.pop(nm,0),rng):q=math.hypot(x/r,y/r);inst(proto_small(nm) if nm!='dry' else proto_small('drychilli'),(x,y*ell,float(prof(np.array([q]))[0])+.018),(0,0,rng.random()*6.3))
# ---- flat breads ----
def bread_tex(base,char,spots=46,size=(.02,.075),dark=.75,mottle=.10,seed=1,N=640,specks=None,ringy=0,edgec=None):
    y,x=np.mgrid[0:N,0:N]/N*2-1;x*=1.12;y*=1.12;rr=np.hypot(x,y);rs=np.random.RandomState(seed);B=hexrgb(base);C=hexrgb(char)
    img=np.ones((N,N,3))*B;img*=(1+mottle*(noise(x,y,3,seed,4)-.5)*2)[...,None];img*=(1+mottle*.6*(noise(x,y,26,seed+3,2)-.5)*2)[...,None]
    A=np.zeros((N,N));w=(noise(x,y,11,seed+9,3)-.5)*.05
    for i in range(spots):
        a=rs.rand()*2*np.pi;q=np.sqrt(rs.rand())*.93;cx,cy=q*np.cos(a),q*np.sin(a);s=size[0]+(size[1]-size[0])*rs.rand()**2.2;d=np.hypot((x-cx),(y-cy)*(.8+.5*rs.rand()))+w;k=np.clip(1-(d/s),0,1);A=np.maximum(A,(k**.7)*(.35+.65*rs.rand()))
    A*=dark;img=img*(1-A[...,None])+C*A[...,None]
    if ringy:
        t=.5+.5*np.sin(rr*46+3*noise(x,y,4,seed+5,2));img=img*(1-ringy*t[...,None])+C*(ringy*t[...,None])
    if edgec:
        e=np.clip((rr-.84)/.16,0,1)[...,None]*.7;img=img*(1-e)+hexrgb(edgec)*e
    if specks:
        for col,n,sz in specks:
            c=hexrgb(col)
            for i in range(n):
                a=rs.rand()*2*np.pi;q=np.sqrt(rs.rand())*.95;cx,cy=q*np.cos(a),q*np.sin(a);d=np.hypot(x-cx,(y-cy)*(.6+rs.rand()));k=np.clip(1.6-d/(sz*(.5+rs.rand())),0,1)[...,None]*.85;img=img*(1-k)+c*k
    return img
def bread(r=.74,half=False,thick=.022,puff=.020,rough=.62,edge=.018,coat=.05,flat=False,sheen=0,curl=0,**t):
    catcher(0);sd=RNG.randrange(90);im=image(bread_tex(seed=sd,**t));m=principled('bread',im,rough,sss=.12,coat=coat,coatr=.25,bump=(20,.10,4),sheen=sheen)
    e=lambda a:edge*2*(noise(np.cos(a),np.sin(a),2.2,sd,3)-.5)
    H=lambda X,Y,Q:thick*np.clip((1-Q**14),0,1)+puff*(noise(X,Y,3.4,sd+2,3)-.35)*np.clip(1-Q**6,0,1)+puff*.5*(noise(X,Y,11,sd+4,2)-.5)*(1-Q**6)+curl*Q**4
    o=disc(r,.004,56,160,H,m,edge=e)
    if half:
        bm=bmesh.new();bm.from_mesh(o.data);bmesh.ops.bisect_plane(bm,geom=bm.verts[:]+bm.edges[:]+bm.faces[:],plane_co=(0,0,0),plane_no=(0,1,0),clear_outer=True)
        for v in bm.verts:v.co.z=v.co.z*1.0+.030*(1-min(1,abs(v.co.y)/.05)**2 if abs(v.co.y)<.05 else 0)*0+.026;v.co.y+=r*.42
        bm.to_mesh(o.data);bm.free();o2=o.copy();o2.data=o.data.copy();link(o2);o2.data.transform(Matrix.Translation((.012,-.016,-.024)))
        c=tube([(-r*.985,r*.42,.030),(0,r*.42+.004,.040),(r*.985,r*.42,.030)],.018,m);c.hide_render=False
    return o
# ---- pieces ----
def many(o,pts,rot=None,z=0,sc=1,jit=.06):
    for i,(x,y) in enumerate(pts):inst(o,(x,y,z),(0,0,(rot[i] if rot else 0)+(RNG.random()-.5)*jit*4),sc*(1+(RNG.random()-.5)*jit))
def one(o,z=0,rot=(0,0,0),sc=1):inst(o,(0,0,z),rot,sc)
def thali():
    m=principled('steel','#eef0f2',.30,1);c=1.70
    P=[(q,-.085*(1-(q/1.44)**2)+.0) for q in np.linspace(0,1.40,26)]+[(1.44,.004),(1.50,.02),(1.545,.075),(1.575,.15),(1.60,.178),(1.635,.186),(1.685,.176),(1.70,.158),(1.70,.15),(1.68,.16),(1.63,.168),(1.60,.158),(1.585,.13),(1.56,.05),(1.52,.0),(1.44,-.02),(0,-.11)]
    o=lathe(P,256,m);o.location=(0,0,.12);n,l=tree(m);b=[x for x in n if x.type=='BSDF_PRINCIPLED'][0]
    # fine turning marks, as on a real plate
    tc=n.new('ShaderNodeTexCoord');wv=n.new('ShaderNodeTexWave');wv.wave_type='RINGS';wv.rings_direction='SPHERICAL';wv.inputs['Scale'].default_value=26;wv.inputs['Distortion'].default_value=.6;wv.inputs['Detail'].default_value=2;l.new(tc.outputs['Object'],wv.inputs['Vector']);bp=n.new('ShaderNodeBump');bp.inputs['Strength'].default_value=.06;bp.inputs['Distance'].default_value=.02;l.new(wv.outputs[1],bp.inputs['Height']);l.new(bp.outputs[0],b.inputs['Normal'])
    catcher(-.0)
def tumbler(col,rough=.25,top=None,tea=False):
    catcher(0);st=steel();h=.86
    P=[(0,.03),(.20,.03),(.215,.0),(.235,.02),(.25,.12),(.30,h-.03),(.305,h),(.318,h+.004),(.312,h-.01),(.292,h-.03),(.245,.14),(0,.10)]
    lathe(P,120,st);z=h-.13;disc(.283,z,24,90,lambda X,Y,Q:.004*(noise(X,Y,9,3)-.5)-.004*Q**8,principled('liq',col,rough,sss=.35,coat=.4,var=(5,top or col,.5)))
    return z

def steak(a,b2):
    """a cross-cut piece of fish: pale flakes in arcs, a small bone, darker skin round it"""
    N=256;y,x=np.mgrid[0:N,0:N]/N*2-1;x*=1.12;y*=1.12;d=np.hypot(x*1.0,(y+.12)*1.0);f=.5+.5*np.sin(d*30+2.4*noise(x,y,3,int(a[1:3],16),2));A=hexrgb(a);B=hexrgb(b2);img=A*(1-.32*f[...,None])+B*(.32*f[...,None]);img*=(1+.12*(noise(x,y,9,5,3)-.5)*2)[...,None]
    k=np.clip(1-np.hypot(x,y+.10)/.10,0,1)[...,None];img=img*(1-k)+hexrgb('#8a5a34')*k;e=np.clip((np.hypot(x,y)-.86)/.10,0,1)[...,None];img=img*(1-e)+hexrgb('#5b5148')*e
    m=principled('stk',image(img),.38,sss=.2,coat=.35);ed=lambda t:.10*np.cos(2*t)-.10*np.cos(t)**3*0+.12*np.sin(t)*np.abs(np.sin(t))*.5
    o=disc(.215,0,26,72,lambda X,Y,Q:.055*np.clip(1-Q**8,0,1)+.008*(noise(X,Y,22,8,2)-.5),m,edge=ed);o.scale=(1,.86,1);bpy.context.view_layer.update();return hide(o)
def flatcaps(o):
    for p_ in o.data.polygons:
        if abs(p_.normal.z)>.95:p_.use_smooth=False
    return o
# ---- one piece at a time ----
def idli():
    catcher(0);m=principled('idli','#fbf9f1',.62,sss=.4,bump=(30,.55,5),coat=.04,var=(14,'#ece7d8',.7));o=lathe([(0,.27),(.14,.262),(.27,.23),(.37,.175),(.425,.115),(.44,.085),(.42,.055),(.33,.018),(0,0)],96,m);return o
def ball(col,var,r=.34,sq=.78,rough=.55,bump=(9,.35,4),crack=0,coat=.05,char=None):
    catcher(0);sd=RNG.randrange(50)
    def f(v):
        n=noise(v.x*2.2+v.z,v.y*2.2+v.z*.7,1.6,sd,3)-.5;c=0
        if crack:c=-crack*np.clip(1-abs(noise(v.x/r+v.z/r*.6,v.y/r-v.z/r*.5,2.3,sd+7,3)-.5)*16,0,1)
        k=1+.10*float(n)+float(c);return (v.x*k,v.y*k,v.z*sq*k)
    o=ico(r,6,principled('ball',col,rough,sss=.12,bump=bump,coat=coat,var=(3.2,char or var,.55)),f);o.hide_render=False;o.location=(0,0,r*sq*.96);return o
def cakeblock(w,d,h,col,var,bump=(26,.45,4),bev=.03,rough=.6,sss=.25,top=None,n=1,pts=((0,0),),rot=(0,),porous=0):
    catcher(0);m=principled('blk',col,rough,sss=sss,bump=bump,var=(14 if porous else 5,var,.5));b=rbox(w,d,h,bev,m,3)
    for (x,y),a in zip(pts,rot):inst(b,(x,y,h/2),(0,0,a));
    return h
def seeds(z,pts,box=(.2,.2),**g):
    r_=RNG
    for (x,y) in pts:
        for nm,q in g.items():
            for _ in range(q):
                a=(x+(r_.random()-.5)*box[0],y+(r_.random()-.5)*box[1],z+.008)
                if nm=='leaf':inst(leaf(),a,(r_.random()*.4-.2,r_.random()*.4-.2,r_.random()*6.3),.032+.02*r_.random())
                elif nm=='coco':inst(proto('coco')[0],a,(r_.random()*.5,r_.random()*.5,r_.random()*6.3),.8)
                elif nm=='curry':inst(curryleaf(),(a[0],a[1],a[2]+.02),(r_.random()*.4,0,r_.random()*6.3),.085)
                else:inst(proto_small(nm),a,(0,0,r_.random()*6.3))
def roll(L,R,col,var,ends=None,rough=.55,bump=(24,.25,3),sss=.2,pts=((0,0),),rot=(0,),sq=.85,coat=.05):
    catcher(0);m=principled('roll',col,rough,sss=sss,bump=bump,var=(8,var,.55),coat=coat);bm=bmesh.new();bmesh.ops.create_uvsphere(bm,u_segments=40,v_segments=28,radius=1)
    for v in bm.verts:
        t=v.co.z;s_=(1-abs(t)**5)**.35 if abs(t)<1 else 0;q=math.hypot(v.co.x,v.co.y);k=(s_/q if q>1e-6 else 0);v.co=Vector((t*L/2,v.co.x*k*R,v.co.y*k*R*sq+R*sq))
    me=D.meshes.new('roll');bm.to_mesh(me);bm.free();me.polygons.foreach_set('use_smooth',[True]*len(me.polygons));me.materials.append(m);o=hide(link(D.objects.new('roll',me)))
    for (x,y),a in zip(pts,rot):inst(o,(x,y,0),(0,0,a))
def spiral(col,var,inner,turns=2.6,R=.30,h=.10,pts=((0,0),)):
    """a slice of a rolled snack: patra, chakli-like, stuffed rolls"""
    catcher(0);N=320;y,x=np.mgrid[0:N,0:N]/N*2-1;x*=1.12;y*=1.12;rr=np.hypot(x,y);th=np.arctan2(y,x);w=(noise(x,y,4,3,2)-.5)*.10;t=(rr+w)*turns-th/(2*np.pi);f=np.clip((np.abs((t%1)-.5)-.30)*14,0,1)[...,None]
    img=hexrgb(col)*(1-f)+hexrgb(inner)*f;img=img*(1+.14*(noise(x,y,18,4,3)-.5)*2)[...,None];m=principled('spi',image(img),.55,sss=.12,bump=(26,.3),coat=.1);o=disc(R,0,24,90,lambda X,Y,Q:h*np.clip(1-Q**12,0,1)+.012*(noise(X,Y,14,2,2)-.5),m,edge=lambda a:.05*np.sin(3*a+1));hide(o)
    for i,(x,y) in enumerate(pts):inst(o,(x,y,0),(0,0,i*1.7))
def momo():
    catcher(0);m=principled('momo','#fbf6ea',.38,sss=.45,coat=.25,bump=(20,.06));P=16;V=[];F=[];n=26;k=96
    for i in range(n):
        t=i/(n-1);R=.40*(math.sin(math.pi*min(1,.52+.48*(1-t)))**.6 if t<1 else 0);z=.30*t**.85;R=.40*(1-t**2.3)**.62+.02
        for j in range(k):
            a=2*math.pi*j/k+ .9*t*t;f=1+.13*t**1.1*math.cos(P*a);V.append((R*f*math.cos(a),R*f*math.sin(a),z+.03*t*math.cos(P*a)))
    V.append((0,0,.285));F=[(i*k+j,i*k+(j+1)%k,(i+1)*k+(j+1)%k,(i+1)*k+j) for i in range(n-1) for j in range(k)]+[((n-1)*k+j,(n-1)*k+(j+1)%k,n*k) for j in range(k)]
    link(mesh('momo',V,F,m))
def nest():
    catcher(0);m=principled('nst','#fdfaf2',.4,sss=.45,coat=.15)
    for i in range(34):
        r_=RNG.random()*.34+.08;cx,cy=(RNG.random()-.5)*.30,(RNG.random()-.5)*.30;a0=RNG.random()*6.3;pts=[(cx+r_*math.cos(a0+q),cy+r_*math.sin(a0+q),.03+.11*(1-(r_/.5)**2)+.012*math.sin(5*q+i)) for q in np.linspace(0,5.2,12)];o=tube(pts,.0115,m);o.hide_render=False
def kebab(pts,rot):
    catcher(0);m=principled('keb','#7a3f1d',.45,coat=.35,bump=(16,.7,4),var=(6,'#4a200c',.7));bm=bmesh.new();bmesh.ops.create_uvsphere(bm,u_segments=40,v_segments=40,radius=1)
    for v in bm.verts:
        t=v.co.z;s_=(1-abs(t)**6)**.4;q=math.hypot(v.co.x,v.co.y);k=(s_/q if q>1e-6 else 0);R=.088*(1+.10*math.sin(t*17));v.co=Vector((t*.36,v.co.x*k*R,v.co.y*k*R*.9+.08))
    me=D.meshes.new('keb');bm.to_mesh(me);bm.free();me.polygons.foreach_set('use_smooth',[True]*len(me.polygons));me.materials.append(m);o=hide(link(D.objects.new('keb',me)))
    for (x,y),a in zip(pts,rot):inst(o,(x,y,0),(0,0,a))
def salad(cu=((-.18,.10),(.02,-.12),(-.10,-.16)),to=((.17,.08),(.20,-.12)),lemon=True):
    catcher(0);N=256;y,x=np.mgrid[0:N,0:N]/N*2-1;x*=1.12;y*=1.12;rr=np.hypot(x,y);th=np.arctan2(y,x)
    c=np.ones((N,N,3))*hexrgb('#e4f0bd');k=np.clip((rr-.60)/.3,0,1)[...,None];c=c*(1-k*.45)+hexrgb('#b9d67c')*k*.45;s_=np.clip(1-np.abs(rr-.36)/.14,0,1)*np.clip(np.cos(th*9)*2-1.0,0,1);c=c*(1-.55*s_[...,None])+hexrgb('#f7f8dc')*(.55*s_[...,None]);e=np.clip((rr-.90)/.05,0,1)[...,None];c=c*(1-e)+hexrgb('#3c6b22')*e
    cm=principled('cu',image(c),.22,sss=.35,coat=.6);co=hide(disc(.205,0,18,64,lambda X,Y,Q:.03*np.clip(1-Q**20,0,1),cm))
    t=np.ones((N,N,3))*hexrgb('#dd3a20');w=np.clip(np.cos(th*5+.4)*3-1.3,0,1)*np.clip(1-np.abs(rr-.50)/.26,0,1);t=t*(1-.75*w[...,None])+hexrgb('#f2913f')*(.75*w[...,None]);sd=(np.cos(th*30)*np.sin(rr*60)>.75)&(w>.3);t[sd]=hexrgb('#f8dc9a');k=np.clip(1-rr/.18,0,1)[...,None];t=t*(1-.6*k)+hexrgb('#f3a07c')*.6*k
    tm=principled('to',image(t),.14,sss=.3,coat=.9);to_=hide(disc(.195,0,18,64,lambda X,Y,Q:.032*np.clip(1-Q**20,0,1),tm));z=0
    for i,(x,y) in enumerate(cu):inst(co,(x,y,.004+.028*i),(RNG.random()*.10-.05,RNG.random()*.10-.05,RNG.random()*6.3))
    for i,(x,y) in enumerate(to):inst(to_,(x,y,.012+.032*(i+1)),(RNG.random()*.12-.06,RNG.random()*.12-.06,RNG.random()*6.3))
    if lemon:
        L=np.ones((N,N,3))*hexrgb('#f7e67a');g=np.clip(1-np.abs(np.sin(th*4))*7,0,1)*np.clip((.86-rr)*8,0,1);L=L*(1-.6*g[...,None])+hexrgb('#fdf8d8')*.6*g[...,None];e=np.clip((rr-.86)/.04,0,1)[...,None];L=L*(1-e)+hexrgb('#f3cd1f')*e;lm=principled('le',image(L),.2,sss=.4,coat=.7)
        o=disc(.15,0,14,56,lambda X,Y,Q:.05*np.clip(1-Q**14,0,1),lm);o.location=(.02,.21,.01)
    for x,y in ((-.05,.02),(.08,-.02)):inst(leaf(),(x,y,.12),(.2,.1,RNG.random()*6.3),.05)
def papad():
    catcher(0);im=image(bread_tex('#f2d38a','#c98a2e',70,(.012,.045),.55,.08,5,edgec='#e7b95c',specks=[('#4a3416',60,.010)]));m=principled('pap',im,.42,sss=.35,coat=.25,bump=(26,.2,3))
    disc(.52,.01,60,150,lambda X,Y,Q:.02+.075*(noise(X,Y,3.1,11,3)-.4)*(.3+Q)+.02*(noise(X,Y,15,4,2)-.5),m,edge=lambda a:.05*np.sin(5*a+1)+.03*np.sin(9*a))
def cup(base,var,g,bump=(26,.6,4),chunks=()):
    """a very small steel cup for chutney"""
    catcher(0);k=.52;o=lathe([(q*k,z*k*.8) for q,z in STEELP],96,steel());rad=.565*k;disc(rad+.006,.385*k*.8,30,90,lambda X,Y,Q:.012*(noise(X,Y,12,3,3)-.5),principled('ch',base,.45,sss=.25,coat=.25,bump=bump,var=(9,var,.6)))
    z=.385*k*.8+.01
    for nm,q in g.items():
        for x,y in poisson(rad*.75,.05,q,RNG):
            if nm=='curry':inst(curryleaf(),(x,y,z+.01),(0,0,RNG.random()*6.3),.075)
            elif nm=='leaf':inst(leaf(),(x,y,z+.01),(0,0,RNG.random()*6.3),.032)
            else:inst(proto_small(nm),(x,y,z),(0,0,RNG.random()*6.3))
def dab(col,var,r=.17,rough=.2,h=.07,sss=.3,coat=.6):
    catcher(0);sd=5;disc(r,0,22,64,lambda X,Y,Q:h*np.sqrt(np.clip(1-Q**2,0,1))*(1+.35*(noise(X,Y,9,sd,2)-.5)),principled('dab',col,rough,sss=sss,coat=coat,var=(7,var,.5)),edge=lambda a:.12*np.sin(3*a+1)+.06*np.sin(5*a))
def fruitplate():
    catcher(0)
    ap=lathe([(0,.50),(.06,.535),(.14,.565),(.25,.545),(.335,.45),(.36,.33),(.325,.18),(.24,.06),(.12,.0),(0,.02)],80,principled('ap','#b81e1c',.22,coat=.7,var=(3.2,'#e0812f',.55)));ap.location=(-.30,.10,0);st=tube([(-.30,.10,.50),(-.29,.12,.60),(-.26,.15,.68)],.014,mat('stk2','#5b3a1c',.6));st.hide_render=False
    og=ico(.31,5,principled('og','#f28a1a',.34,coat=.35,bump=(60,.35,2),sss=.15,var=(3,'#f7a233',.5)),lambda v:(v.x,v.y,v.z*.94));og.hide_render=False;og.location=(.30,.17,.29)
    gu=ico(.27,5,principled('gu','#b9cf5c',.4,coat=.25,bump=(14,.3,3),var=(3,'#d6dc7c',.5)),lambda v:(v.x*1.05,v.y,v.z*.95));gu.hide_render=False;gu.location=(.04,-.32,.26)
def apple1():
    catcher(0);ap=lathe([(0,.50),(.06,.535),(.14,.565),(.25,.545),(.335,.45),(.36,.33),(.325,.18),(.24,.06),(.12,.0),(0,.02)],96,principled('ap','#b81e1c',.2,coat=.8,var=(3.2,'#e58a36',.55)));st=tube([(0,0,.50),(.02,.03,.60),(.06,.06,.68)],.014,mat('stk2','#5b3a1c',.6));st.hide_render=False
def banana(col='#f6cf2f',var='#e7b516',n=1,tip='#5b4416',sp=1):
    catcher(0);m=principled('bn',col,.36,coat=.25,sss=.2,var=(4,var,.6),bump=(10,.08));tm=mat('tip',tip,.7)
    def one_(ox,oy,rz,s_=1):
        k=30;seg=20;V=[];F=[]
        for i in range(k):
            t=i/(k-1);a=math.pi*(.93-.62*t);R=.88;cx,cy=R*math.cos(a)-.10,R*math.sin(a)-.66;r=.150*(math.sin(math.pi*min(.999,max(.001,t*.94+.03)))**.42);r=max(r,.026)
            tx,ty=math.sin(a),-math.cos(a)
            for j in range(seg):
                b=2*math.pi*j/seg;sq=1+.07*math.cos(5*b);V.append((cx+r*sq*math.cos(b)*math.cos(a),cy+r*sq*math.cos(b)*math.sin(a),.150+r*sq*math.sin(b)))
        for i in range(k-1):
            for j in range(seg):F.append((i*seg+j,i*seg+(j+1)%seg,(i+1)*seg+(j+1)%seg,(i+1)*seg+j))
        F+=[tuple(range(seg)),tuple(range((k-1)*seg,k*seg))];o=link(mesh('bn',V,F,m));o.data.materials.append(tm)
        for p_ in o.data.polygons:
            q=p_.vertices[0]//seg
            if q<1 or q>=k-2:p_.material_index=1
        o.location=(ox,oy,0);o.rotation_euler=(0,0,rz);o.scale=(s_,)*3
    one_(.297,-.056,-.25)
def scatterplate(kind,n,r=.36,sp=.07,layers=1):
    catcher(0);P=proto(kind);h=max(o.dimensions.z for o in P)
    for L in range(layers):
        for x,y in poisson(r*(1-.3*L),sp,n//(L+1),RNG,80):inst(RNG.choice(P),(x,y,h*.5+L*h*.72),(RNG.random()*.4-.2,RNG.random()*.4-.2,RNG.random()*6.3),.9+RNG.random()*.2)
def omelette():
    catcher(0);im=image(bread_tex('#f8c93a','#c9771a',34,(.03,.12),.55,.10,8,edgec='#e0982a',specks=[('#3f7d1c',26,.022),('#c4301a',18,.022)]));m=principled('om',im,.35,sss=.3,coat=.45,bump=(14,.35,4));o=disc(.66,.006,56,150,lambda X,Y,Q:.03*np.clip(1-Q**10,0,1)+.05*(noise(X,Y,4.5,2,3)-.4)*(1-Q**8),m,edge=lambda a:.05*np.sin(3*a)+.03*np.sin(7*a+1));bm=bmesh.new();bm.from_mesh(o.data);bmesh.ops.bisect_plane(bm,geom=bm.verts[:]+bm.edges[:]+bm.faces[:],plane_co=(0,0,0),plane_no=(0,1,0),clear_outer=True)
    for v in bm.verts:v.co.z+=.03;v.co.y+=.27
    bm.to_mesh(o.data);bm.free();o2=o.copy();o2.data=o.data.copy();link(o2);o2.data.transform(Matrix.Translation((.02,-.03,-.028)));c=tube([(-.64,.27,.04),(0,.285,.055),(.64,.27,.04)],.028,m);c.hide_render=False
def toast(kind='toast'):
    if kind=='toast':
        catcher(0);N=320;y,x=np.mgrid[0:N,0:N]/N*2-1;d=np.maximum(np.abs(x),np.abs(y));img=np.ones((N,N,3))*hexrgb('#f0cf94');a=np.clip(.62-np.abs(noise(x,y,2.2,4,4)-.35),0,1)*np.clip((.92-d)*5,0,1);img=img*(1-.65*a[...,None])+hexrgb('#b9742c')*.65*a[...,None];img*=(1+.16*(noise(x,y,34,6,2)-.5)*2)[...,None];e=np.clip((d-.88)/.05,0,1)[...,None];img=img*(1-e)+hexrgb('#8f551f')*e
        m=principled('ts',image(img),.7,bump=(42,.35,3));V=[];F=[];n=40;s_=.36
        for i in range(n+1):
            for j in range(n+1):
                u,v=i/n*2-1,j/n*2-1;q=max(abs(u),abs(v));k=1-.06*(abs(u*v))**3;top=1+.05*(1-u*u)*(1 if v>0 else 0);V.append((u*s_*k,v*s_*k*top,.075*(1-max(0,(q-.9)/.1)**2*.6)+.004*noise(np.array([u*9]),np.array([v*9]),1,3,2)[0]))
        F=[(i*(n+1)+j,(i+1)*(n+1)+j,(i+1)*(n+1)+j+1,i*(n+1)+j+1) for i in range(n) for j in range(n)];o=mesh('ts',V,F,m,uvs=np.array([[i/n,j/n] for i in range(n+1) for j in range(n+1)]));link(o)
    else:
        catcher(0);m=principled('pav','#d08a3c',.34,coat=.25,sss=.15,var=(2.6,'#e9b86a',.6),bump=(20,.08));b=rbox(.52,.50,.30,.13,m,8);b.hide_render=False;b.location=(0,0,.15)
