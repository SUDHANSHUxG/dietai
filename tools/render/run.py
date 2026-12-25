import sys,time,os
HERE=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,HERE)
import food,specs
from kit import *
names=sys.argv[4:] or list(specs.S)
px,spp,out=int(sys.argv[1]),int(sys.argv[2]),sys.argv[3];os.makedirs(out,exist_ok=True)
for n in names:
    if n not in specs.S:print('unknown',n);continue
    t=time.time();reset(spp);food.M.clear();food.RNG.seed(sum(map(ord,n))*7+3);fn,scale=specs.S[n];fn();render(n,px,scale,out);print(n,round(time.time()-t,1),flush=True)
