# PNG render -> small WebP: the faint grey the light leaves everywhere is taken out, and shadows fade before the edge.
import sys,glob,os,numpy as np
from PIL import Image
src,dst=sys.argv[1],sys.argv[2];only=sys.argv[3:];os.makedirs(dst,exist_ok=True);tot=0;skip={'blackrice','makhanap'}
WHITE={'rice','jeerarice','stickyrice','curdrice','mudhi','idiyappam','chura','puttu','panta'};TINT={'zunka':(1.0,.80,.40),'bhurji':(1.0,.93,.80)}
def small(im,n,dst):
    # the size for lists, week strips and the picture beside a line of a recipe
    os.makedirs(dst+'/s',exist_ok=True);w=im.size[0];t=400 if n=='thali' else max(min(w,150),round(w*.366))
    im.resize((t,t),Image.LANCZOS).save(f'{dst}/s/{n}.webp','WEBP',quality=78,alpha_quality=92,method=6)
if __name__=='__main__' and src=='small-only':
    for f in glob.glob(dst+'/*.webp'):small(Image.open(f).convert('RGBA'),os.path.basename(f)[:-5],dst)
    print('small done');sys.exit()
for f in sorted(glob.glob(src+'/*.png')):
    n=os.path.basename(f)[:-4]
    if n in skip or (only and n not in only):continue
    a=np.asarray(Image.open(f).convert('RGBA')).astype(np.float32)/255;h,w,_=a.shape;y,x=np.mgrid[0:h,0:w];x=(x+.5)/w*2-1;y=(y+.5)/h*2-1
    A=a[...,3];C=a[...,:3];r=np.hypot(x,y);edge=np.maximum(np.abs(x),np.abs(y))
    dark=C.max(-1)<.10;sh=(A<.985)
    base=np.median(np.concatenate([A[:3].ravel(),A[-3:].ravel(),A[:,:3].ravel(),A[:,-3:].ravel()]))
    b=min(.30,max(.05,base*.75));k=np.clip((A-b)/(1-b),0,1)
    lim=(.80,1.0) if n!='thali' else (.955,1.0)
    win=1-np.clip((np.maximum(r*.93,edge)-lim[0])/(lim[1]-lim[0]),0,1)**1.4
    A2=np.where(sh,k*win*(.92 if n!='thali' else .8),A)
    if n!='thali': # the light comes from the top left, so nothing falls on that side
        lit=.17*np.clip(.45-(x+y)*.9,0,1);A2=np.where(sh,np.clip((A2-lit)/(1-lit),0,1),A2)
    if n=='thali': # the plate alone, a little brighter; the page draws its shadow
        A2=np.clip((.9395-r)/.0035,0,1)*np.minimum(1,A*1.0+.0);C=np.clip(C,0,1)**.74;C=np.clip((C-.5)*1.10+.515,0,1)
    if n in WHITE or n in TINT: # cooked rice is a warm white, and the light of the scene leaves it grey; zunka is made of besan
        mx=C.max(-1);sat=(mx-C.min(-1))/np.maximum(mx,1e-3);g=np.clip((.30-sat)/.12,0,1)*np.clip((A-.9)/.08,0,1);bowl=np.clip((.735-r)/.02,0,1) if n in ('panta','zunka','bhurji') else 1 # not the steel of the bowl
        if n in WHITE:D=np.clip(mx,0,1)[...,None]**.56*np.array([1.0,.985,.945]);g=g*bowl;C=C*(1-g[...,None])+D*g[...,None]
        else:g=np.clip((.50-sat)/.15,0,1)*np.clip((mx-.35)/.2,0,1)*np.clip((A-.9)/.08,0,1)*bowl;D=mx[...,None]**.9*np.array(TINT[n]);C=C*(1-g[...,None])+D*g[...,None]
    out=np.dstack([C,np.clip(A2,0,1)]);out[...,:3][A2<=0]=0
    im=Image.fromarray((out*255+.5).astype(np.uint8),'RGBA');o=f'{dst}/{n}.webp';im.save(o,'WEBP',quality=80 if n!='thali' else 84,alpha_quality=78,method=6);tot+=os.path.getsize(o)
    small(im,n,dst)
print(len(glob.glob(dst+'/*.webp')),'files',tot//1024,'KB written')
