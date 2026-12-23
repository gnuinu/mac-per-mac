#define EPS .0006
#define SIZE 1.8
#define STEP .75
// 앞은 +z, 왼쪽은 +x. 몸을 살짝 젖히고 위를 올려다본다.
const vec3 HEAD=vec3(0.,1.615,-.005);
vec3 headSpace(vec3 p){p-=HEAD;p.yz=rot(-.42)*p.yz;return p;}
float cloth(vec3 p){return (sin(p.y*46.+sin(p.x*21.+p.z*13.)*1.9+p.x*18.)*.5+noise(p*24.)-.5);}
float legs(vec3 p){
 float d=1e9;
 float l=cone(p,vec3(.088,.93,-.005),vec3(.098,.50,.018),.098,.070);l=smin(l,cone(p,vec3(.098,.50,.018),vec3(.105,.0,-.03),.070,.060),.03);
 float r=cone(p,vec3(-.088,.93,-.005),vec3(-.135,.505,.055),.098,.070);r=smin(r,cone(p,vec3(-.135,.505,.055),vec3(-.168,.0,.045),.070,.060),.03);
 d=smin(l,r,.03);d=smin(d,ell(p,vec3(0,.95,-.012),vec3(.148,.100,.106)),.05);
 float fold=smoothstep(.34,.06,p.y)+smoothstep(.10,.0,abs(p.y-.5))*.6+smoothstep(.12,.0,abs(p.y-.87))*.4;
 d-=cloth(p*vec3(.7,1.,.7))*.0034*(.35+fold);
 return smax(d,-(p.y-.066+.10*(p.z-(p.x>0.?-.02:.055))),.006);}
float last(vec3 p){return smin(ell(p,vec3(0,.030,.060),vec3(.050,.060,.128)),ell(p,vec3(0,.036,-.022),vec3(.043,.062,.058)),.04);}
float shoe(vec3 p,vec3 c,float a){p-=c;p.xz=rot(a)*p.xz;return smax(last(p),-(p.y-.020),.006);}
float sole(vec3 p,vec3 c,float a){p-=c;p.xz=rot(a)*p.xz;return smax(last(vec3(p.x,.034,p.z))-.002,abs(p.y-.013)-.013,.008);}
float top_(vec3 p){
 float d=ell(p,vec3(0,1.285,-.012),vec3(.178,.215,.122));
 d=smin(d,ell(p,vec3(0,1.06,-.006),vec3(.166,.20,.128)),.09);
 d=smin(d,cone(p,vec3(-.135,1.425,-.015),vec3(.135,1.425,-.015),.062,.062),.07);
 float hem=ell(p,vec3(0,.955,-.008),vec3(.172,.17,.134));d=smin(d,hem,.04);
 d=smax(d,-(p.y-.905),.012);
 // 두 손으로 가방끈을 쥔다
 vec3 m=vec3(abs(p.x),p.yz);
 float a=cone(m,vec3(.168,1.415,-.015),vec3(.248,1.170,-.085),.064,.052);a=smin(a,cone(m,vec3(.248,1.170,-.085),vec3(.158,1.262,.122),.052,.041),.03);float b=a;
 d=smin(d,min(a,b),.035);
 // 모자 달린 옷의 목둘레
 vec3 hq=p-vec3(0,1.475,-.050);hq.yz=rot(-.38)*hq.yz;
 float hood=length(vec2(length(hq.xz*vec2(1.,.92))-.084,hq.y*.80))-mix(.030,.015,smoothstep(-.06,.09,hq.z));
 hood=smin(hood,ell(p,vec3(0,1.415,-.128),vec3(.088,.075,.040)),.05);
 d=smin(d,hood,.022);
 float w=.0065*(.45+smoothstep(1.05,.93,p.y)+1.4*smoothstep(.09,.0,length(vec3(abs(p.x),p.yz)-vec3(.248,1.170,-.085))-.03));
 return d-cloth(p.yxz*vec3(.62,.9,.8)+vec3(0,p.y*.3,0))*w;}
float skin(vec3 p){
 vec3 h=headSpace(p);
 float d=ell(h,vec3(0,.012,0),vec3(.074,.098,.090));
 d=smin(d,ell(h,vec3(0,-.052,.042),vec3(.050,.050,.046)),.045); // 턱
 d=smin(d,ell(h,vec3(0,-.018,.090),vec3(.013,.020,.017)),.022); // 코
 d=smin(d,ell(h,vec3(0,-.047,.080),vec3(.021,.012,.010)),.016);
 d=smin(d,min(ell(h,vec3(.076,-.010,-.006),vec3(.011,.030,.019)),ell(h,vec3(-.076,-.010,-.006),vec3(.011,.030,.019))),.012);
 d=smin(d,cone(p,vec3(0,1.44,-.03),vec3(0,1.56,-.008),.052,.047),.025);
 vec3 m=vec3(abs(p.x),p.yz);
 float k=ell(m,vec3(.128,1.294,.158),vec3(.030,.040,.028));
 for(int i=0;i<4;i++){float f=float(i);k=smin(k,cone(m,vec3(.142,1.272+f*.016,.172),vec3(.104,1.276+f*.016,.176),.0105,.009),.006);}
 k=smin(k,cone(m,vec3(.128,1.318,.160),vec3(.108,1.342,.158),.011,.009),.01);
 float s=k;
 return min(d,min(k,s));}
float hair(vec3 p){
 vec3 h=headSpace(p);
 float d=ell(h,vec3(0,.030,-.012),vec3(.088,.100,.100));
 float cut=dot(h-vec3(0,.030,.045),normalize(vec3(0,-.55,.83)));
 d=smax(d,cut,.02);
 d=smax(d,-(h.y+.040+.022*smoothstep(-.02,-.08,h.z)),.014);
 d=smax(d,-ell(h,vec3(.084*sign(h.x),-.012,.004),vec3(.034,.034,.026)),.010);
 d=smin(d,ell(h,vec3(.02,.092,.046),vec3(.058,.026,.040)),.03);
 float st=sin(atan(h.x,h.z+.01)*46.+noise(h*30.)*5.+h.y*20.);
 return d-st*.0011-noise(h*60.)*.0025;}
float bag(vec3 p){
 vec3 q=p-vec3(0,1.215,-.200);q.yz=rot(.05)*q.yz;
 float d=box(q,vec3(0),vec3(.128,.185,.070),.055);
 d=smin(d,box(q,vec3(0,-.07,-.062),vec3(.092,.082,.030),.026),.012);
 // 끈
 float s=1e9;for(int i=0;i<2;i++){float sx=i==0?1.:-1.;vec3 r=vec3(p.x*sx,p.yz);
  float t=length(vec2(length((r-vec3(.105,1.305,-.035)).yz*vec2(.92,1.12*1.0))-.160,(r.x-.108-(.02*(r.y-1.3)))*.55))-.015;s=min(s,t);}
 float loop=length(vec2(length(q.xy-vec2(0,.19))-.028,q.z))-.006;
 return min(d,min(s,loop));}
int id(vec3 p,out float d){
 float a=legs(p),b=top_(p),c=skin(p),e=hair(p),f=bag(p);
 float g=min(shoe(p,vec3(.105,0,-.02),-.12),shoe(p,vec3(-.168,0,.055),.30)),s=min(sole(p,vec3(.105,0,-.02),-.12),sole(p,vec3(-.168,0,.055),.30));
 d=a;int k=0;if(b<d){d=b;k=1;}if(c<d){d=c;k=2;}if(e<d){d=e;k=3;}if(f<d){d=f;k=4;}if(g<d){d=g;k=5;}if(s<d){d=s;k=6;}return k;}
float map(vec3 p){float d;id(p,d);return d;}
Mat material(vec3 p,vec3 n){float d;int k=id(p,d);
 float grain=noise(p*420.)*.10+.95;
 if(k==0){float f=noise(p*9.);vec3 c=mix(vec3(.050,.072,.125),vec3(.085,.120,.195),f);c*=grain;c*=1.-.35*smoothstep(.004,.0,abs(p.z-.004))*step(.1,abs(p.x));return Mat(c,.95,.03,0.,vec3(0));}
 if(k==1){vec3 c=vec3(.72,.33,.075)*(.92+.16*noise(p*14.))*grain;if(p.y<.945)c*=.86+.10*sin(atan(p.x,p.z)*150.);return Mat(c,.95,.03,.15,vec3(0));}
 if(k==2){vec3 h=headSpace(p);vec3 c=vec3(.70,.43,.30);c=mix(c,vec3(.74,.33,.24),.4*smoothstep(.045,.0,length(h-vec3(.045,-.022,.07))));
  c=mix(c,vec3(.10,.06,.045),smoothstep(.0045,.002,length((h-vec3(.032*sign(h.x),.010,.081)).xy*vec2(.62,1.4))-.006)*step(0.,h.z)*step(1.5,p.y));
  c=mix(c,vec3(.16,.09,.06),smoothstep(.004,.001,abs(h.y-.030+abs(h.x-.032*sign(h.x))*.16)-.0025)*smoothstep(.022,.018,abs(h.x-.034*sign(h.x)))*step(.05,h.z)*step(1.5,p.y));
  c=mix(c,vec3(.55,.20,.17),smoothstep(.003,.0,abs(h.y+.047)-.004)*smoothstep(.021,.015,abs(h.x))*step(.07,h.z)*.8);
  return Mat(c,.6,.10,.55,vec3(0));}
 if(k==3)return Mat(vec3(.030,.020,.016)*(1.+.7*noise(headSpace(p)*vec3(90.,14.,90.))),.42,.22,0.,vec3(0));
 if(k==4){vec3 c=vec3(.075,.105,.085)*grain;vec3 q=p-vec3(0,1.215,-.2);c*=1.-.6*smoothstep(.004,.001,abs(q.y-.082))*step(q.z,.03);return Mat(c,.8,.08,0.,vec3(0));}
 if(k==5)return Mat(vec3(.80,.78,.73),.7,.08,.1,vec3(0));
 return Mat(vec3(.62,.58,.50),.8,.05,0.,vec3(0));}
