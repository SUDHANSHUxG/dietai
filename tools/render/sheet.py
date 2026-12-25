import sys,glob,os
from PIL import Image,ImageDraw
d=sys.argv[1];names=sys.argv[3:] or sorted(os.path.basename(f)[:-4] for f in glob.glob(d+'/*.png'));w=int(os.environ.get('W','220'));cols=int(os.environ.get('C','8'))
s=Image.new('RGB',(w*cols,(w+16)*((len(names)+cols-1)//cols)),(222,227,230));dr=ImageDraw.Draw(s)
for i,n in enumerate(names):
    f=f'{d}/{n}.png'
    if not os.path.exists(f):continue
    im=Image.open(f).convert('RGBA').resize((w,w),Image.LANCZOS);x,y=(i%cols)*w,(i//cols)*(w+16);s.paste(im,(x,y),im);dr.text((x+6,y+w+1),n,fill=(40,40,40))
s.save(sys.argv[2])
