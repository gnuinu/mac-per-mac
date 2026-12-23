#define EPS .12
#define SIZE 250.
#define STEP .6
#define GLASS
// 아래로 갈수록 치맛자락처럼 벌어지는 금빛 유리 건물
float hw(float y){float t=clamp(y/249.,0.,1.);return 20.5+16.*pow(1.-t,2.6);}
float map(vec3 p){float w=hw(p.y);vec2 q=abs(p.xz)-vec2(w,w*.62)+2.;float d=length(max(q,0.))+min(max(q.x,q.y),0.)-2.;
 d=smax(d,-(length(vec2(abs(p.x)-w*1.02,abs(p.z)-w*.64))-3.2),.8); // 모서리를 파낸다
 d=max(d,p.y-243.);d=min(d,box(p,vec3(0,244.5,0),vec3(17.,4.5,9.),.6));return max(d,-p.y);}
Mat material(vec3 p,vec3 n){float side=abs(n.x)>abs(n.z)?p.z:p.x;float lit=step(.78,hash1(vec3(floor(side/3.+.5),floor(p.y/3.95),3.)))*step(p.y,238.);float fy=fract(p.y/3.95);
 return Mat(vec3(.36,.19,.045),.25,.5,0.,vec3(1.5,.92,.38)*lit*step(.30,fy)*.55);}
vec3 glass(vec3 p,vec3 ln,vec3 n,vec3 rd,vec3 c,float ao){
 float side=abs(ln.x)>abs(ln.z)?p.z:p.x;float fy=fract(p.y/3.95),fx=fract(side/3.0+.5);
 float cell=hash1(vec3(floor(side/3.+.5),floor(p.y/3.95),sign(ln.z)));
 vec3 nn=normalize(n+vec3(cell-.5,(hash1(vec3(cell*91.,2.,3.))-.5)*1.2,0)*.045);vec3 r=reflect(rd,nn);
 vec3 s=mix(vec3(.95,.78,.52),vec3(.42,.52,.66),smoothstep(-.2,.75,r.y+p.y/900.));s+=vec3(1.2,1.,.7)*pow(max(dot(r,normalize(vec3(-.45,.45,.7))),0.),10.)*1.4;
 s*=.72+.55*fbm(vec3(r.x*3.,p.y*.012+r.y*3.,1.));
 vec3 g=s*vec3(1.30,.70,.22)*1.15*mix(.5,1.,ao);g*=mix(.78,1.,smoothstep(0.,60.,p.y));
 float band=smoothstep(.30,.22,fy)*smoothstep(.0,.06,fy);g=mix(g,g*vec3(.50,.42,.36),band*.75);
 g=mix(g,g*.55,smoothstep(.06,.03,abs(fx-.5)-.0)*.55);
 if(p.y>240.)g*=.55;
 return g;}
