# Fabrique public/3d/corps.js (les deux corps) à partir de MakeHuman et de ses accessoires, licence CC0.
# À lancer seulement pour changer les corps. SOURCES : dossier avec mh/ (dépôt makehuman), x/ (targets.npz) et hfg/ (accessoires).
import os
SOURCES=os.environ.get('SOURCES','sources')+'/'
# Construit corps.js : 2 corps (femme, homme), 23 os, régions musculaires. Source : MakeHuman, CC0.
import numpy as np,json,base64,sys
R=SOURCES;z=np.load(R+'x/w/makehuman/data/targets.npz')
VT=[];FT=[];V=[];F=[];g=None;grp={}
for l in open(R+'mh/makehuman/data/3dobjs/base.obj'):
    if l.startswith('v '):V.append([float(t) for t in l.split()[1:4]])
    elif l.startswith('vt '):VT.append([float(t) for t in l.split()[1:3]])
    elif l.startswith('g '):g=l.split()[1]
    elif l.startswith('f '):F.append([int(t.split('/')[0])-1 for t in l.split()[1:]]);FT.append([int(t.split('/')[1])-1 for t in l.split()[1:]]);grp.setdefault(g,[]).append(len(F)-1)
V=np.array(V)
def tgt(n,w):
    n='targets/macrodetails/'+n;o=np.zeros_like(V);o[z[n+'.index']]=z[n+'.vector'].astype(float)*1e-3*w;return o
def body(s,mx):
    v=V.copy()
    for e in('african','asian','caucasian'):v+=tgt(f'{e}-{s}-young',1/3)
    for m,w in(('maxmuscle',mx),('averagemuscle',1-mx)):
        v+=tgt(f'universal-{s}-young-{m}-averageweight',w)+tgt(f'proportions/{s}-young-{m}-averageweight-idealproportions',.75*w)
    return v
rig=json.load(open(R+'mh/makehuman/data/rigs/default.mhskel'));wt=json.load(open(R+'mh/makehuman/data/rigs/default_weights.mhw'))['weights']
B=['pelvis','spine','chest','neck','head']+[a+s for s in'LR' for a in('clav','uarm','farm','hand',*[f'f{k}{q}' for k in(2,3,4,5) for q in'ABC'],'thumb','thigh','shin','foot','toe')]
par=rig['bones']
def m(n):
    b=n.split('.')[0];s=n[-1] if '.' in n else ''
    if b.startswith('finger1'):return'thumb'+s
    if b.startswith('finger'):return'f'+b[6]+'ABC'[int(b[-1])-1]+s
    for k,t in(('metacarpal','hand'),('wrist','hand'),('lowerarm','farm'),('upperarm','uarm'),('shoulder01','clav'),('clavicle','clav'),('upperleg','thigh'),('lowerleg','shin'),('foot','foot'),('toe','toe')):
        if b.startswith(k):return t+s
    if b in('root','pelvis','spine05'):return'pelvis'
    if b in('spine04','spine03'):return'spine'
    if b in('spine02','spine01','breast'):return'chest'
    if b.startswith('neck'):return'neck'
    p=par[n]['parent'];return m(p) if p and b not in('head',) else'head'
W=np.zeros((len(V),len(B)))
for n,l in wt.items():
    for i,w in l:W[i,B.index(m(n))]+=w
keep=grp['body']
quads=np.array([F[i] for i in keep]);ids=np.unique(quads);W0=W.copy();rem=-np.ones(len(V),int);rem[ids]=range(len(ids));Q=rem[quads]
eye=np.zeros(len(V),bool)
pass
eye=eye[ids];W=W[ids];W[eye]=0;W[eye,4]=1;W/=W.sum(1,keepdims=True)
def J(v,n,e='head'):return v[rig['joints'][f'{n}____{e}']].mean(0)
HD={'pelvis':('root','head'),'spine':('spine04','head'),'chest':('spine02','head'),'neck':('neck01','head'),'head':('head','head')}
for s in'LR':
    for a,b in(('clav','clavicle'),('uarm','upperarm01'),('farm','lowerarm01'),('hand','wrist'),*[(f'f{k}{q}',f'finger{k}-{j+1}') for k in(2,3,4,5) for j,q in enumerate('ABC')],('thumb','finger1-2'),('thigh','upperleg01'),('shin','lowerleg01'),('foot','foot'),('toe','toe1-1')):HD[a+s]=(b+'.'+s,'head')
def norm(v):
    n=np.zeros_like(v);a=np.cross(v[Q[:,2]]-v[Q[:,0]],v[Q[:,3]]-v[Q[:,1]])
    for k in range(4):np.add.at(n,Q[:,k],a)
    return n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-9)
M=['','pec','dav','dla','dar','bic','tri','avb','abd','obl','tra','rho','dor','lom','fes','moy','qua','isc','add','mol','tib','cou']
def label(v,jt):
    n=norm(v);b=W.argmax(1);L=np.zeros(len(v),int);bn=np.array(B)[b]
    jp={k:jt[B.index(k)] for k in B};hipy=jp['thighL'][1];shy=jp['uarmL'][1];shx=jp['uarmL'][0];H=shy-hipy
    for i in range(len(v)):
        k=bn[i];p=v[i].copy();q=n[i].copy();s=1 if p[0]>=0 else -1;p[0]*=s;q[0]*=s;S='L'
        name=k[:-1] if k[-1] in'LR' and k not in('pelvis',) else k
        yy=(p[1]-hipy)/H;xx=p[0]/shx;r=''
        def limb(a,c,out):
            A=jp[a+S];C=jp[c+S];d=C-A;l=np.linalg.norm(d);d/=l;u=(p-A)@d/l;o=p-A-(p-A)@d*d
            f=np.array([0,0,1.])-d[2]*d;f/=np.linalg.norm(f);e=np.cross(d,f);e*=np.sign(e@out);return u,np.degrees(np.arctan2(o@e+0*q@e,o@f)),o
        if eye[i] or name in('head','hand',*[f'f{k}{q}' for k in(2,3,4,5) for q in'ABC'],'thumb','foot','toe'):r=''
        elif name=='neck':r='tra' if q[2]<-.1 else 'cou'
        elif name=='farm':
            u,t,_=limb('farm','hand',np.array([1,1,0.]));r='avb' if u<.82 else''
        elif name=='shin':
            u,t,_=limb('shin','foot',np.array([1,0,0.]));r='' if u>.72 else('mol' if abs(t)>68 else('tib' if u>.1 else''))
        elif name=='thigh' and not(q[2]<0 and yy>-.16 and p[2]<jp['thighL'][2]):
            u,t,_=limb('thigh','shin',np.array([1,0,0.]))
            if u>.93:r=''
            elif abs(t)>112:r='isc'
            elif t<-38 and u<.62:r='add'
            elif t>62 and u<.12:r='moy'
            else:r='qua'
        else:
            u,t,_=limb('uarm','farm',np.array([1,1,0.]))
            arm=name=='uarm' or(name=='clav' and xx>.98)
            if arm:
                lim=.47-.30*min(1,abs(t-80)/110)
                if t<-100:lim=.0
                if u<lim:r='dav' if t<48 else('dla' if t<112 else'dar')
                elif u<.95:r='bic' if -75<t<72 else'tri'
                if u<.12 and t<20 and q[1]<.2 and q[2]>.3:r='pec'
            elif q[2]>0.02 or(q[2]>-.25 and p[2]>jp['chest'][2]+.25 and yy<.75):
                if yy>.60 and yy<1.03 and q[2]>.02:r='pec' if yy<.985 or xx>.5 else''
                elif yy>=1.03:r='tra' if q[1]>.45 and q[2]<.35 else''
                elif yy<.62 and yy>.07:r='abd' if xx<.42 else'obl'
                if r=='pec' and xx>.86 and yy<.72:r='dor'
                if yy>.5 and yy<.66 and xx>.72:r='obl'
                if yy<=.02 and xx>.45:r='moy' if q[2]<.6 else''
            else:
                if yy>1.0:r='tra' if xx<.8 else'dar'
                elif yy>.72:r='tra' if xx<.52*max(0,(yy-.38)/.62) else('dar' if xx>.95 else'rho')
                elif yy>.24:r=('tra' if yy>.5 and xx<.42*max(0,(yy-.38)/.62) else 'lom') if xx<.20 else'dor'
                elif yy>.17:r='lom' if xx<.38 else'obl'
                elif yy>-.30:r='fes' if q[2]<-.25 or yy<.03 else'moy'
                if .03<yy<.2 and xx>.62:r='moy'
                if yy>.72 and yy<=.80 and xx>.62:r='dor'
        L[i]=M.index(r)
    # lissage des frontières
    N=[[] for _ in v]
    for a in Q:
        for k in range(4):N[a[k]]+=[a[(k+1)%4],a[(k+3)%4]]
    for _ in range(3):
        K=L.copy()
        for i,x in enumerate(N):
            if x:
                c=np.bincount([L[y] for y in x]+[L[i]]*2,minlength=len(M));K[i]=c.argmax()
        L=K
    return L
out={'bones':B,'mus':M};bl={}
import gzip,struct
D=SOURCES+'hfg/assets/human/';mf=json.load(open(D+'manifest.json'))
def prox(kind,i):
    b=gzip.open(D+f'proxies/{kind}-{i}.glb.gz').read();n=struct.unpack('<I',b[12:16])[0];j=json.loads(b[20:20+n]);bn=b[28+n:]
    if kind=='hair':print(i,j['meshes'][0]['primitives'][0]['attributes'],[p for p in mf['proxies'] if p['id']==i][0])
    def acc(a):
        a=j['accessors'][a];v=j['bufferViews'][a['bufferView']];c={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']];dt={5121:'u1',5123:'<u2',5125:'<u4',5126:'<f4',5122:'<i2'}[a['componentType']];sz=np.dtype(dt).itemsize*c;st=v.get('byteStride',sz);o=v.get('byteOffset',0)+a.get('byteOffset',0)
        r=np.stack([np.frombuffer(bn,dt,c,o+k*st) for k in range(a['count'])]).astype(float)
        if a.get('normalized'):r/={5121:255,5123:65535,5122:32767}[a['componentType']]
        return r
    p=j['meshes'][0]['primitives'][0];t=p['attributes'];return [p for p in mf['proxies'] if p['id']==i and p['kind']==kind][0],acc(t['_REFS']).astype(int),acc(t['_REFW']),acc(t['_OFFS']),acc(t['TEXCOORD_0']),acc(p['indices']).astype(int).ravel()
def fitp(P,v):
    mt,rf,rw,of,uv,ix=P;sc=np.ones(3)
    for k,q in enumerate(mt.get('scale') or []):
        if q:sc[k]=abs(v[int(q[0])][k]-v[int(q[1])][k])/q[2]
    return (v[rf]*rw[:,:,None]).sum(1)+of*sc
top=np.argsort(-W,1)[:,:4];tw=np.take_along_axis(W,top,1);tw/=tw.sum(1,keepdims=True)
sexes={'f':body('female',.72),'h':body('male',1.0)}
B4=lambda A:np.ascontiguousarray(A)
PX={'f':[('cheveux','hair','ponytail01'),('chaussures','clothes','shoes05'),('yeux','eyes','high-poly'),('sourcils','eyebrows','eyebrow009'),('cils','eyelashes','eyelashes04')],'h':[('cheveux','hair','culturalibre_hair_02'),('chaussures','clothes','shoes05'),('yeux','eyes','high-poly'),('sourcils','eyebrows','eyebrow001'),('cils','eyelashes','eyelashes01')]}
out['px']={};joi={}
def resserre(v):
    v=v.copy();g=lambda n:v[rig['joints'][n+'____head']].mean(0)
    for S in'LR':
        md=g('finger3-3.'+S)-g('finger3-1.'+S);md/=np.linalg.norm(md);kn=g('finger5-1.'+S)-g('finger2-1.'+S);nn=np.cross(kn,md);nn/=np.linalg.norm(nn)
        for f in(2,4,5):
            wf=np.zeros(len(v))
            for q in(1,2,3):
                for i,w in wt[f'finger{f}-{q}.{S}']:wf[i]+=w
            p0=g(f'finger{f}-1.{S}');d=g(f'finger{f}-3.{S}')-p0;d-=nn*(d@nn);d/=np.linalg.norm(d);m2=md-nn*(md@nn);m2/=np.linalg.norm(m2);a=np.arctan2(np.cross(d,m2)@nn,d@m2)*.88
            jr=[rig['joints'][f'finger{f}-{q}.{S}____head'] for q in(2,3)]
            for ids_ in jr:wf[ids_]=1
            o=v-p0;ro=o*np.cos(a)+np.cross(nn,o)*np.sin(a)+np.outer(o@nn,nn)*(1-np.cos(a));v=v+(ro-o)*np.clip(wf,0,1)[:,None]
    return v
sexes={k:resserre(x) for k,x in sexes.items()}
for s,v0 in sexes.items():
    jt=np.array([J(v0,*HD[b]) for b in B])*.1;va=v0*.1;v=va[ids].copy();fit={}
    for nm,kd,i in PX[s]:P=prox(kd,i);fit[nm]=(P,fitp(P,va))
    fl=min(v[:,1].min(),fit['chaussures'][1][:,1].min());print(s,'semelle',v[:,1].min()-fl)
    v[:,1]-=fl;jt[:,1]-=fl
    out['k'+s]=[(J(sexes[s],'finger5-1.'+q)-J(sexes[s],'finger2-1.'+q)).tolist() for q in'LR'];out['j'+s]=np.round(jt,4).tolist();joi[s]=jt;bl['p'+s]=np.round(v*8000).clip(-32767,32767).astype('<i2')
    print(s,'taille',v[:,1].max())
    if s=='h':bl['lab']=label(v*10,jt*10).astype('u1')
    hip=jt[B.index('thighL')];hd=jt[4];c=np.zeros(len(v),'u1');bn=np.array(B)[W.argmax(1)]
    leg=np.array([x.startswith('thigh') for x in bn]);knee=jt[B.index('shinL')][1];foot=np.isin(bn,['footL','footR','toeL','toeR'])
    c[((v[:,1]<hip[1]+.105)&(np.isin(bn,['pelvis','spine']) ))|(leg&(v[:,1]>knee+(hip[1]-knee)*.52))]=1
    ch=np.isin(bn,['chest','spine','clavL','clavR','neck','uarmL','uarmR']);sh=jt[B.index('uarmL')]
    c[(v[:,1]<jt[B.index('footL')][1]-.004)]=3
    if s=='f':
        yb=v[:,1];ax=np.abs(v[:,0]);strap=(ax>.050)&(ax<.100)&(yb<sh[1]+.09)&(yb>sh[1]-.08);c[ch&(ax<sh[0])&((yb>sh[1]-.25)&(yb<sh[1]-.040)|strap)]=2
    bl['c'+s]=c
    out['px'][s]={}
    for nm,(P,q) in fit.items():
        q=q.copy();q[:,1]-=fl;_,rf,rw,_,uv,ix=P;w=(W0[rf]*np.abs(rw[:,:,None])).sum(1)
        if nm!='chaussures':w[:]=0;w[:,4]=1
        else:
            # tige : suit la vraie peau de la cheville, et chaussure basse (haut coupé)
            an=jt[B.index('footL')][1];ok=[B.index(x+y) for x in('shin','foot','toe') for y in'LR'];w2=np.zeros_like(w);w2[:,ok]=w[:,ok];z=w2.sum(1)<1e-3;left=q[:,0]>0;w2[z&left,B.index('footL')]=1;w2[z&~left,B.index('footR')]=1;w=w2
            T=ix.reshape(-1,3);yc=an+.012
            # la chaussure suit le pied seul (rigide a la cheville), le bas de la jambe bouge dedans
            w[:]=0
            for y,cot in(('L',left),('R',~left)):
                zt=jt[B.index('toe'+y)][2];kt=np.clip((q[:,2]-zt+.018)/.036,0,1);kt=kt*kt*(3-2*kt);w[cot,B.index('toe'+y)]=kt[cot];w[cot,B.index('foot'+y)]=1-kt[cot]
            # decoupe nette : chaque triangle est coupe exactement a la hauteur yc
            Pq,Pu,Pw,mem,NT2=list(q),list(uv),list(w),{},[]
            def cou(a,b):
                cl=(min(a,b),max(a,b))
                if cl not in mem:
                    k=(yc-Pq[a][1])/(Pq[b][1]-Pq[a][1]);mem[cl]=len(Pq);Pq.append(Pq[a]+(Pq[b]-Pq[a])*k);Pu.append(Pu[a]+(Pu[b]-Pu[a])*k);Pw.append(Pw[a]+(Pw[b]-Pw[a])*k)
                return mem[cl]
            for t3 in T:
                po=[]
                for n in range(3):
                    a,b=int(t3[n]),int(t3[(n+1)%3]);da,db=Pq[a][1]<yc,Pq[b][1]<yc
                    if da:po.append(a)
                    if da!=db:po.append(cou(a,b))
                for n in range(1,len(po)-1):NT2.append([po[0],po[n],po[n+1]])
            ix=np.array(NT2);us=np.unique(ix);rr=-np.ones(len(Pq),int);rr[us]=range(len(us));ix=rr[ix].ravel();q=np.array(Pq)[us];uv=np.array(Pu)[us];w=np.array(Pw)[us]
        w/=w.sum(1,keepdims=True);t=np.argsort(-w,1)[:,:4];ww=np.round(np.take_along_axis(w,t,1)*255);ww[:,0]+=255-ww.sum(1)
        tail=None
        if nm=='cheveux' and s=='f':
            hh=jt[4];tie=q[(q[:,2]<hh[2]-.05)];print('cheveux f y',q[:,1].min(),q[:,1].max(),'z',q[:,2].min(),'tete',hh)
        e=lambda a:base64.b64encode(np.ascontiguousarray(a).tobytes()).decode()
        out['px'][s][nm]={'p':e(np.round(q*16000).clip(-32767,32767).astype('<i2')),'u':e(np.round(uv*65535).clip(0,65535).astype('<u2')),'i':e(ix.astype('<u2')),'si':e(t.astype('u1')),'sw':e(ww.astype('u1'))}
        print(s,nm,len(q),'sommets',len(ix)//3,'tri')
qt=np.array([FT[i] for i in keep]);iu=np.unique(qt);ru=-np.ones(len(VT),int);ru[iu]=range(len(iu));bl['it']=ru[qt].astype('<u2');bl['uv']=np.round(np.array(VT)[iu]*65535).clip(0,65535).astype('<u2')
bl['si']=top.astype('u1');w8=np.round(tw*255);w8[:,0]+=255-w8.sum(1);bl['sw']=w8.astype('u1')
bl['ix']=Q.astype('<u2')
print('sommets',len(ids),'triangles',len(bl['ix']))
for k,a in bl.items():out[k]=base64.b64encode(np.ascontiguousarray(a).tobytes()).decode()
open('corps.js','w').write('// Corps 3D : MakeHuman, domaine public (CC0). Généré, ne pas modifier.\nwindow.CORPS='+json.dumps(out,separators=(',',':'))+';\n')
import os;print(os.path.getsize('corps.js')//1024,'Ko');lab=bl['lab'];print({M[i]:int((lab==i).sum()) for i in range(len(M))})
