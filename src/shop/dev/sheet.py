import sys
from PIL import Image
out,cols,*n=sys.argv[1:];cols=int(cols);w=1920//cols
ims=[Image.open(f'.shots/{x}.jpg') for x in n];h=int(w*ims[0].height/ims[0].width);s=Image.new('RGB',(w*cols,h*-(-len(n)//cols)))
for k,i in enumerate(ims): s.paste(i.resize((w,h),Image.LANCZOS),((k%cols)*w,(k//cols)*h))
s.save(f'.shots/{out}.jpg',quality=88)
