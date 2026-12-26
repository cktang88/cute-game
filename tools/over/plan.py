"""Lays a goat path over the rock: python3 tools/over/plan.py name grid.json "[(x,z),(x,z),...]" "[metres of cairns]" ["(steepness, rise of a step, metres smoothed*10)"]
Finds the easiest line for paws through the given points, and cuts hand-high steps where the rock is too steep to walk. Writes one entry of src/explore/places/overdata.ts to stdout.
Run it again when the mountains change; tools/over.mjs walks the result with real keys. Needs numpy and scipy."""
import json,base64,numpy as np,heapq,sys
from scipy.ndimage import maximum_filter,uniform_filter1d
name,grid=sys.argv[1:3];via,cairns=[eval(a) for a in sys.argv[3:5]]
d=json.load(open(grid));f=lambda k:np.frombuffer(base64.b64decode(d[k]),'f4').reshape(d['NZ'],d['NX']).astype(float);H=f('H');S=d['S'];m,RISE,WIN=(eval(sys.argv[5]) if len(sys.argv)>5 else (.95,.36,21))
r=int(round(.4/S));yy,xx=np.mgrid[-r:r+1,-r:r+1];D=maximum_filter(H,footprint=(xx**2+yy**2)<=(.4/S+.3)**2);NZ,NX=H.shape # nothing higher within a body's width
ij=lambda q:(min(NZ-1,max(0,int(round((q[1]-d['Z0'])/S)))),min(NX-1,max(0,int(round((q[0]-d['X0'])/S)))));N=[(a,b) for a in range(-2,3) for b in range(-2,3) if (abs(a),abs(b)) in((0,1),(1,0),(1,1),(1,2),(2,1))];full=[]
for A,B in zip(via,via[1:]):
  s,e=ij(A),ij(B);C={s:0};P={};q=[(0,s)]
  while q:
    c,u=heapq.heappop(q)
    if u==e:break
    if c>C[u]:continue
    for a,b in N:
      v=(u[0]+a,u[1]+b)
      if not(0<=v[0]<NZ and 0<=v[1]<NX):continue
      l=S*(a*a+b*b)**.5;h=abs(D[v]-D[u]);w=c+l+7*max(0,h-m*l)+.8*max(0,h-.55*l)
      if w<C.get(v,1e9):C[v]=w;P[v]=u;heapq.heappush(q,(w,v))
  w=[e]
  while w[-1]!=s:w.append(P[w[-1]])
  w.reverse();full+=w[1:] if full else w
p=np.array([(d['X0']+i*S,d['Z0']+j*S) for j,i in full]);sg=np.r_[0,np.cumsum(np.hypot(*np.diff(p,axis=0).T))];t=np.arange(0,sg[-1],.1)
X,Z=[uniform_filter1d(uniform_filter1d(np.interp(t,sg,p[:,k]),WIN,mode='nearest'),WIN//2|1,mode='nearest') for k in(0,1)];g=np.r_[0,np.cumsum(np.hypot(np.diff(X),np.diff(Z)))];t=np.arange(0,g[-1],.1);X,Z=np.interp(t,g,X),np.interp(t,g,Z);h=np.array([D[ij(q)] for q in zip(X,Z)]);Y=h.copy();n=len(t)
for i in range(1,n):Y[i]=max(Y[i],Y[i-1]-m*.1)
for i in range(n-2,-1,-1):Y[i]=max(Y[i],Y[i+1]-m*.1)
# a narrow cleft is not filled up but bridged with logs and planks: thickness 0
BR=np.zeros(n,bool);i=0
while i<n:
  if Y[i]-h[i]<1:i+=1;continue
  j=i
  while j<n-1 and Y[j]-h[j]>=1:j+=1
  if (Y-h)[i:j].max()>4.5 and 15<j-i<90 and abs(Y[j]-Y[i])<.8*(j-i)*.1:BR[i:j+1]=True;Y[i:j+1]=np.linspace(Y[i],Y[j],j-i+1);print('bridge of',(j-i)*.1,'m at',round(X[i],1),round(Z[i],1),'rising',round(Y[j]-Y[i],1),file=sys.stderr)
  i=j+1
way=lambda i:np.arctan2(X[min(n-1,i+4)]-X[max(0,i-4)],Z[min(n-1,i+4)]-Z[max(0,i-4)])
steps=[];i=0;flat=0
while i<n-8:
  if abs(Y[i+6]-Y[i])<.52 and (Y-h)[i:i+6].max()<.12 and abs(np.diff(h[i:i+7])).max()<.16 and max(Y[k]-H[ij((X[k],Z[k]))] for k in(i,i+3,i+6))<.18:
    if i>=flat:
      a=way(i);o=.12*(-1)**len(steps);x,z=X[i]+np.cos(a)*o,Z[i]-np.sin(a)*o;steps.append([round(float(v),2) for v in(x,z,H[ij((x,z))]+.05,.3,.5,a)]);flat=i+15
    i+=3;continue
  j=i+1
  while j<n-1 and abs(Y[j]-Y[i])<RISE and j-i<9:j+=1
  y=Y[i:j+1].max()+.03;k=(i+j)//2;a=way(k);x,z=(X[i]+X[j])/2,(Z[i]+Z[j])/2;dp=np.hypot(X[j]-X[i],Z[j]-Z[i])+.16
  lo=min(H[ij((x+np.sin(a)*u+np.cos(a)*v,z+np.cos(a)*u-np.sin(a)*v))] for u in(-dp/2,0,dp/2) for v in(-.55,-.25,0,.25,.55))
  steps.append([round(float(q),2) for q in(x,z,y,0 if BR[k] else min(5.2,max(.26,y-lo+.12)),dp,a)]);i=j
side=lambda i,o:(X[i]+np.cos(way(i))*o,Z[i]-np.sin(way(i))*o);R=lambda *q:[round(float(v),2) for v in q]
def beside(i,o,want):
  c=[(abs(H[ij(side(i,s*o))]-Y[i]-want),s) for s in(-1,1)];s=min(c)[1];q=side(i,s*o);return q,H[ij(q)],s
C=[]
for c in cairns:
  best=min(range(max(0,int(c*10)-15),min(n,int(c*10)+15)),key=lambda i:abs(beside(i,1.15,0)[1]-Y[i]));q,g,_=beside(best,1.15,0);C.append(R(q[0],q[1],g))
# a rope wherever it goes down more than a body's height beside the path, on that side
RP=[]
for sd in(-1,1):
  l=[]
  for i in list(range(0,n,4))+[None]:
    q=None
    if i is not None:
      x,z=side(i,sd*.74);low=H[ij(side(i,sd*1.15))]
      free=all(np.hypot(x-X[j],z-Z[j])>.62 for j in range(max(0,i-40),min(n,i+41),2))
      if Y[i]-low>1.3 and H[ij((x,z))]<Y[i]+.3 and free:q=(x,z,H[ij((x,z))],Y[i])
    if q:
      if l and np.hypot(q[0]-l[-1][0],q[1]-l[-1][1])>1.6:
        if len(l)>5:RP.append(l)
        l=[]
      l.append(q);gap=0
    elif l:
      gap+=1
      if gap>3 or i is None:
        if len(l)>5:RP.append(l)
        l=[]
RP=[[R(*q) for q in l] for l in RP];print('ropes',len(RP),'of',sum(len(l) for l in RP)*.4,'m',file=sys.stderr)
print(f"  {name}: {{ steps: {json.dumps(steps,separators=(',',':'))}, cairns: {json.dumps(C,separators=(',',':'))}, ropes: {json.dumps(RP,separators=(',',':'))}, line: {json.dumps([R(X[i],Z[i],Y[i]) for i in range(0,n,20)],separators=(',',':'))} }},")
k=int((Y-h).argmax());print('at',R(X[k],Z[k],h[k],Y[k]),'over 2 m for',round(((Y-h)>2).sum()*.1,1),'m',file=sys.stderr)
print('most fill',round((Y-h).max(),1),'sharpest turn a metre',round(max(abs((way(i+10)-way(i)+np.pi)%(2*np.pi)-np.pi) for i in range(5,n-15)),1),file=sys.stderr)
print('length',round(t[-1]),'m, top',round(Y.max(),1),',',len(steps),'steps, highest wall',max(s[3] for s in steps),file=sys.stderr)
rise=[abs(a[2]-b[2]) for a,b in zip(steps,steps[1:]) if np.hypot(a[0]-b[0],a[1]-b[1])<.9];print('highest rise',max(rise),file=sys.stderr)
