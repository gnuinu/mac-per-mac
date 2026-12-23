#define EPS .002
#define SIZE 5.5
#define STEP .7
#define BUMP
// 왼쪽(-x)을 본다. 단위는 m.
float legF(vec3 p,float z,float s){vec3 a=vec3(-.68,2.62,z),k=vec3(-.72+s*.10,1.42,z*.96),f=vec3(-.72+s*.30,.36,z*.93),h=vec3(-.76+s*.32,.10,z*.93);
 float d=cone(p,a,vec3(-.71+s*.05,2.05,z),.30,.165);d=smin(d,cone(p,vec3(-.71+s*.05,2.05,z),k,.165,.098),.14);d=smin(d,ell(p,k+vec3(-.02,0,0),vec3(.112,.150,.105)),.06);
 d=smin(d,cone(p,k,f,.080,.060),.09);d=smin(d,ell(p,f+vec3(.01,0,0),vec3(.085,.095,.080)),.06);d=smin(d,cone(p,f,h,.062,.075),.04);return d;}
float legB(vec3 p,float z,float s){vec3 a=vec3(.66,2.52,z*.9),st=vec3(.52+s*.05,1.98,z),k=vec3(.86+s*.12,1.40,z*.95),f=vec3(.80+s*.24,.36,z*.92),h=vec3(.75+s*.26,.10,z*.92);
 float d=cone(p,a,st,.38,.215);d=smin(d,cone(p,st,k,.19,.088),.16);d=smin(d,ell(p,k+vec3(.03,.03,0),vec3(.115,.150,.092)),.06);
 d=smin(d,cone(p,k,f,.080,.058),.10);d=smin(d,ell(p,f+vec3(.01,0,0),vec3(.082,.092,.078)),.06);d=smin(d,cone(p,f,h,.060,.074),.04);return d;}
float hoof(vec3 p,vec3 c){float d=cone(p,c+vec3(-.03,.055,0),c+vec3(0,.13,0),.090,.074);d=smax(d,-p.y+.004,.015);d=max(d,p.y-.155);return smax(d,-(abs(p.z-c.z)-.006)*1.,.01)>d&&p.x<c.x?smax(d,-(abs(p.z-c.z)-.006),.01):d;}
float body(vec3 p){
 float d=ell(p,vec3(-.52,2.66,0),vec3(.60,.66,.40));
 d=smin(d,ell(p,vec3(.10,2.50,0),vec3(.82,.52,.43)),.30);
 d=smin(d,ell(p,vec3(.70,2.56,0),vec3(.50,.52,.36)),.25);
 d=smin(d,ell(p,vec3(-.50,3.12,0),vec3(.42,.28,.16)),.30);
 // 목
 vec3 n0=vec3(-.72,2.98,0),n1=vec3(-1.02,3.62,0),n2=vec3(-1.30,4.30,0),n3=vec3(-1.56,4.93,0);
 float n=cone(p*vec3(1,1,1.25),n0,n1,.45,.285);n=smin(n,cone(p*vec3(1,1,1.2),n1,n2,.285,.205),.16);n=smin(n,cone(p*vec3(1,1,1.1),n2,n3,.205,.150),.14);
 return smin(d,n,.26);}
float head(vec3 p){
 float z=abs(p.z);vec3 q=vec3(p.xy,z);
 float d=ell(p,vec3(-1.66,5.02,0),vec3(.225,.165,.135));
 d=smin(d,cone(p,vec3(-1.76,5.00,0),vec3(-2.13,4.80,0),.118,.078),.10);
 d=smin(d,ell(p,vec3(-2.17,4.775,0),vec3(.105,.080,.082)),.06);
 d=smin(d,cone(p,vec3(-1.70,4.88,0),vec3(-2.08,4.725,0),.075,.050),.06);
 d=smin(d,ell(q,vec3(-1.79,5.065,.098),vec3(.075,.040,.040)),.045);
 d=smin(d,ell(p,vec3(-1.79,5.135,0),vec3(.10,.055,.06)),.07);
 d=smax(d,-ell(q,vec3(-2.235,4.815,.045),vec3(.022,.012,.016)),.012);
 d=smax(d,-(length(vec2((p.x+2.18)*.35,p.y-4.742-(p.x+2.27)*-.10))-.004)*1.,.006)>d&&p.x<-2.02?smax(d,-(length(vec2(0.,p.y-4.735+(p.x+2.27)*-.35))-.004),.008):d;
 d=smin(d,cone(q,vec3(-1.61,5.13,.062),vec3(-1.545,5.395,.078),.036,.026),.05);
 d=smin(d,ell(q,vec3(-1.540,5.425,.079),vec3(.036,.040,.036)),.02);
 return d;}
float ear(vec3 p){vec3 q=vec3(p.xy,abs(p.z))-vec3(-1.50,5.08,.13);q.xz=rot(.85)*q.xz;q.xy=rot(-.28)*q.xy;
 float d=ell(q,vec3(.15,0,0),vec3(.165,.072,.030));return smax(d,-ell(q,vec3(.165,.0,.030),vec3(.125,.046,.022)),.02);}
float mane(vec3 p){vec3 a=vec3(-.52,3.36,0),b=vec3(-.86,3.86,0),c=vec3(-1.13,4.42,0),e=vec3(-1.44,5.08,0);
 float d=min(cone(p*vec3(1,1,2.4),a,b,.02,.075),min(cone(p*vec3(1,1,2.4),b,c,.075,.075),cone(p*vec3(1,1,2.4),c,e,.075,.075)));
 return d*.6-.012*noise(vec3(p.x*30.+p.y*12.,p.y*34.,p.z*20.));}
float tail(vec3 p){float d=cone(p,vec3(1.10,2.80,0),vec3(1.25,2.35,.03),.060,.034);return smin(d,cone(p,vec3(1.25,2.35,.03),vec3(1.27,1.85,.05),.034,.022),.04);}
float tuft(vec3 p){return cone(p,vec3(1.27,1.88,.05),vec3(1.25,1.45,.06),.030,.060)-.016*noise(p*vec3(34,6,34));}
float eye(vec3 p){return length(vec3(p.xy,abs(p.z))-vec3(-1.800,5.035,.116))-.037;}
int id(vec3 p,out float d){
 d=body(p);
 d=smin(d,min(legF(p,.23,0.),legF(p,-.23,-.7)),.12);d=smin(d,min(legB(p,.21,0.),legB(p,-.21,1.)),.12);
 d=smin(d,head(p),.10);d=smin(d,tail(p),.05);int k=0;
 float e=ear(p);if(e<d){d=e;k=1;}
 float m=mane(p);if(m<d){d=m;k=2;}
 float t=tuft(p);if(t<d){d=t;k=3;}
 float y=eye(p);if(y<d){d=y;k=4;}
 float h=min(min(hoof(p,vec3(-.76,0,.214)),hoof(p,vec3(-.984,0,-.214))),min(hoof(p,vec3(.75,0,.193)),hoof(p,vec3(1.01,0,-.193))));if(h<d){d=h;k=5;}
 return k;}
float map(vec3 p){float d;id(p,d);return d;}
vec3 bump(vec3 p,vec3 n){float e=.004;float k=60.;vec3 q=p*k;float a=noise(q*vec3(1.,.5,1.));vec3 g=vec3(noise((p+vec3(e,0,0))*k*vec3(1.,.5,1.))-a,noise((p+vec3(0,e,0))*k*vec3(1.,.5,1.))-a,0.)/e;return normalize(n-g*.0016);}
// 그물 무늬. 칸마다 크기가 다르고 사이가 크림색으로 갈라진다.
vec2 cells(vec3 p){vec3 i=floor(p),f=fract(p);float a=9.,b=9.;float w=0.;
 for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){vec3 g=vec3(x,y,z),o=hash3(i+g)*.78+.11;float l=length(g+o-f);if(l<a){b=a;a=l;w=hash1(i+g);}else if(l<b)b=l;}
 return vec2(b-a,w);}
float dens(float y){return 3.0+1.9*smoothstep(2.9,4.6,y)+2.6*smoothstep(2.2,1.3,y);}
Mat material(vec3 p,vec3 n){float d;int k=id(p,d);
 vec3 cream=vec3(.70,.50,.29);
 if(k==4)return Mat(vec3(.012,.008,.006),.05,.9,0.,vec3(0));
 if(k==5)return Mat(vec3(.10,.070,.050)*(.8+.4*noise(p*30.)),.6,.12,0.,vec3(0));
 if(k==2)return Mat(mix(vec3(.20,.085,.032),vec3(.36,.17,.07),noise(p*vec3(50,30,20))),.8,.05,0.,vec3(0));
 if(k==3)return Mat(vec3(.045,.028,.020)*(1.+noise(p*vec3(90,8,90))),.6,.1,0.,vec3(0));
 if(k==1)return Mat(mix(cream*.95,vec3(.55,.36,.24),smoothstep(.0,.03,n.z*.1)*.4),.9,.03,.2,vec3(0));
 float neck=smoothstep(3.0,3.6,p.y),leg=smoothstep(2.15,1.5,p.y),hd=smoothstep(-1.50,-1.70,p.x)*step(4.6,p.y);
 // 목과 다리로 갈수록 촘촘해지되 이음새가 없게, 높이는 촘촘함을 쌓아 올려 구한다.
 float S0=3.0,S=dens(p.y),Y=0.;const int N=16;for(int i=0;i<N;i++)Y+=dens(mix(2.6,p.y,(float(i)+.5)/float(N)));Y*=(p.y-2.6)/float(N);
 float ax=p.y>2.6?mix(-.62,-1.60,clamp((p.y-2.9)/2.1,0.,1.)):(p.x<0.?-.74:.74);
 vec3 q=vec3((p.x-ax)*S+ax*S0,Y*.86,p.z*S*.62);q+=(vec3(noise(p*4.),noise(p*4.+9.),noise(p*4.+17.))-.5)*.42;
 vec2 c=cells(q);
 float gap=mix(.10,.17,max(leg,neck*.35));float spot=smoothstep(gap,gap+.05,c.x+(noise(p*26.)-.5)*.05);
 spot*=1.-smoothstep(1.55,1.15,p.y);                       // 무릎 아래는 무늬가 없다
 spot*=1.-smoothstep(2.30,2.08,p.y+abs(p.z)*.15)*smoothstep(.0,-.55,n.y);          // 배
 spot*=1.-hd*.75;
 vec3 brown=mix(vec3(.25,.085,.026),vec3(.36,.145,.045),c.y);brown*=mix(.82,1.12,smoothstep(.1,.5,c.x));
 vec3 col=mix(cream*(.93+.14*noise(p*8.)),brown,spot);
 col=mix(col,vec3(.58,.38,.22),hd*.45);
 col=mix(col,vec3(.36,.22,.15),smoothstep(-2.12,-2.22,p.x)*.55);          // 주둥이
 col=mix(col,vec3(.06,.035,.025),smoothstep(5.36,5.42,p.y));               // 뿔 끝
 col=mix(col,vec3(.30,.18,.10),.55*smoothstep(.085,.03,length(vec3(p.xy,abs(p.z))-vec3(-1.80,5.035,.12))));
 col*=.92+.16*noise(p*vec3(70,34,70));
 return Mat(col,.85,.05,.12,vec3(0));}
