import sys,time,os
HERE=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,HERE)
import food,specs
from kit import *
out=HERE+'/final';os.makedirs(out,exist_ok=True)
first='thali dal roti roti2 rice salad dahi chole saag papad chaas idli sambar cchutney'.split()
names=first+[n for n in specs.S if n not in first];only=sys.argv[1:]
for n in (only or names):
    if not only and os.path.exists(f'{out}/{n}.png'):continue
    t=time.time();reset(30 if n!='thali' else 48);food.M.clear();food.RNG.seed(sum(map(ord,n))*7+3);fn,scale=specs.S[n];fn()
    px=1100 if n=='thali' else max(190,round(scale*270));render(n,px,scale,out);print(n,px,round(time.time()-t,1),flush=True)
print('ALL DONE',flush=True)
