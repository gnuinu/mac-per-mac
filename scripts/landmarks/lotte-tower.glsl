#define EPS .25
#define SIZE 555.
#define STEP .5
#define GLASS
// 붓처럼 위로 갈수록 가늘어지고, 앞뒤로 이음매가 끝까지 벌어지는 건물
float hw(float y){float t=clamp(y/555.,0.,1.);return mix(35.5,10.5,pow(t,1.75))+1.5*sin(t*3.14);}
float map(vec3 p){float w=hw(p.y);vec2 q=abs(p.xz)-w+w*.42;float d=length(max(q,0.))+min(max(q.x,q.y),0.)-w*.42;
 float t=clamp(p.y/555.,0.,1.);float gap=.9+t*1.6+7.*smoothstep(.86,1.,t);
 d=smax(d,-max(abs(p.x)-gap,-(abs(p.z)-w*(.90-.5*smoothstep(.86,.95,t)))),.5);
 d=smax(d,(p.y-555.+max(0.,9.-abs(p.x))*1.1+abs(p.z)*.5)*.7,1.5);return max(d,-p.y);}
Mat material(vec3 p,vec3 n){float a=atan(p.z,p.x);float lit=step(.86,hash1(vec3(floor(a*22.),floor(p.y/4.5),3.)));float t=smoothstep(470.,555.,p.y);
 return Mat(vec3(.30,.36,.42),.25,.5,0.,vec3(1.1,.95,.70)*lit*.30*(1.-t)+vec3(.9,1.,1.2)*t*.5);}
vec3 glass(vec3 p,vec3 ln,vec3 n,vec3 rd,vec3 c,float ao){
 float a=atan(p.z,p.x);float fy=fract(p.y/9.);vec3 nn=normalize(n+vec3(noise(vec3(floor(a*14.),floor(p.y/9.),1.))-.5,0,0)*.05);vec3 r=reflect(rd,nn);
 vec3 s=mix(vec3(.80,.84,.86),vec3(.26,.40,.60),smoothstep(-.1,.8,r.y+p.y/1500.));s+=vec3(1.,.95,.85)*pow(max(dot(r,normalize(vec3(-.5,.3,.75))),0.),8.)*1.1;
 s*=.78+.42*fbm(vec3(r.x*2.5,p.y*.006,2.));
 vec3 g=s*vec3(.80,.92,1.02)*1.05*mix(.45,1.,ao);
 g=mix(g,g*.70,smoothstep(.34,.24,fy)*smoothstep(.0,.08,fy)*.7);
 g=mix(g,g*1.25,smoothstep(.12,.02,abs(fract(a*7.)-.5))*.35);
 float mech=smoothstep(3.5,2.5,abs(p.y-165.))+smoothstep(3.5,2.5,abs(p.y-315.))+smoothstep(3.5,2.5,abs(p.y-420.));g*=1.-.45*clamp(mech,0.,1.);
 return g;}
