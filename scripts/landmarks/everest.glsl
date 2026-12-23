#define EPS .0014
#define SIZE 1.
#define STEP .28
// 세 갈래 능선이 만나는 피라미드
float ridged(vec3 p){float a=.5,s=0.,w=1.;for(int i=0;i<7;i++){float n=1.-abs(noise(p)*2.-1.);n*=n;s+=a*n*w;w=clamp(n*1.6,0.,1.);p=p*2.05+3.3;a*=.5;}return s;}
float H(vec2 q){vec2 w=q+vec2(noise(vec3(q*2.6,1.))-.5,noise(vec3(q*2.6,7.))-.5)*.16;
 float a=atan(w.y,w.x),r=length(w);
 // 능선 방향: 왼쪽, 오른쪽, 앞쪽
 float rd=1e9;for(int i=0;i<4;i++){float t=i==0?3.02:i==1?-.12:i==2?1.32:-1.8;vec2 e=vec2(cos(t),sin(t));float al=dot(w,e);float ac=abs(w.x*e.y-w.y*e.x);float sl=i==0?.80:i==1?.88:i==2?1.02:1.0;rd=min(rd,max(al,0.)*sl+ac*1.95+max(-al,0.)*2.);}
 float h=1.-rd*1.0;
 h=max(h,.70-length((w-vec2(-.62,-.10))*vec2(1.,.95))*1.05);h=max(h,.74-length((w-vec2(.56,-.18))*vec2(1.,1.))*1.12);
 h+=(ridged(vec3(q*3.4+3.,2.))-.45)*.30*smoothstep(.0,.35,r);h+=(ridged(vec3(q*11.,5.))-.4)*.040*smoothstep(.0,.12,r+.02);
 return h-.42*smoothstep(.70,1.25,abs(q.x));}
float map(vec3 p){return max((p.y-H(p.xz)),-p.y);}
Mat material(vec3 p,vec3 n){float f=fbm(p*14.);
 float layer=noise(vec3(p.x*2.,(p.y+p.x*.10)*46.,p.z*2.));vec3 rock=mix(vec3(.075,.078,.090),vec3(.22,.20,.19),f*.7+layer*.35);
 rock=mix(rock,vec3(.30,.25,.19),smoothstep(.035,.015,abs(p.y+p.x*.12-.83+f*.03))*.4);
 // 눈은 잔주름이 아니라 큰 비탈을 따라 쌓인다
 float e=.022;vec3 g=normalize(vec3(H(p.xz-vec2(e,0))-H(p.xz+vec2(e,0)),2.*e,H(p.xz-vec2(0,e))-H(p.xz+vec2(0,e))));
 float sn=smoothstep(.40,.50,g.y+(n.y-g.y)*.35+(f-.5)*.20+(p.y-.5)*.14);sn*=smoothstep(.02,.26,p.y+f*.12);
 vec3 c=mix(rock,vec3(.84,.89,.97),sn);c=mix(c,vec3(.30,.39,.52),.34*smoothstep(.45,0.,p.y));
 return Mat(c,1.,0.,sn*.12,vec3(0));}
