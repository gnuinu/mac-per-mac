#define EPS .01
#define SIZE 16.
#define STEP .8
// 다섯 층짜리 계단식 아파트. 앞(+z)에 베란다, 가운데와 양옆에 계단실이 있다.
const float FL=2.72;
float unitX(float x){return x-5.0*clamp(floor(x/5.0),-2.,1.)-2.5;}
int id(vec3 p,out float d){
 d=box(p,vec3(0,6.95,0),vec3(10.,6.95,3.9),.06);int k=0;
 float fy=p.y-FL*floor(p.y/FL);float fl=floor(p.y/FL);
 // 베란다: 허리 높이 벽과 그 위의 유리
 float ux=unitX(p.x);
 float bz=p.z-3.9;
 if(p.y<13.6&&p.y>0.){
  float slab=box(vec3(ux,fy,bz),vec3(0,.12,.55),vec3(2.28,.12,.75),.03);
  float wall=box(vec3(ux,fy,bz),vec3(0,.62,1.18),vec3(2.22,.46,.08),.02);
  float side=box(vec3(abs(ux),fy,bz),vec3(2.18,1.30,.60),vec3(.06,1.25,.66),.01);
  float gl=box(vec3(ux,fy,bz),vec3(0,1.75,1.10),vec3(2.18,.70,.03),0.);
  float mu=abs(ux-1.09*floor(ux/1.09+.5));float fr=max(max(mu-.045,abs(fy-1.75)-.72),abs(bz-1.14)-.05);fr=max(fr,abs(ux)-2.2);
  float rail=box(vec3(ux,fy,bz),vec3(0,1.09,1.15),vec3(2.2,.035,.06),.01);
  if(slab<d){d=slab;k=1;}if(wall<d){d=wall;k=1;}if(side<d){d=side;k=1;}if(gl<d){d=gl;k=2;}if(fr<d){d=fr;k=3;}if(rail<d){d=rail;k=3;}
  // 에어컨 실외기
  float id_=hash1(vec3(floor(p.x/5.),fl,3.));if(id_>.45){float ac=box(vec3(ux,fy,bz),vec3(id_>.72?1.45:-1.45,.55,1.52),vec3(.42,.32,.17),.03);if(ac<d){d=ac;k=4;}}
 }
 // 옆면 창
 vec3 s=vec3(abs(p.x)-10.,fy,p.z);
 if(p.y<13.6){float w=box(s,vec3(0,1.65,-.6),vec3(.10,.55,.55),.0);float hole=box(s,vec3(0,1.65,-.6),vec3(.22,.62,.62),.0);d=max(d,-hole);if(w<d){d=w;k=2;}}
 // 지붕 난간과 물탱크
 float para=max(box(p,vec3(0,14.15,0),vec3(10.12,.42,4.02),.04),-box(p,vec3(0,14.5,0),vec3(9.8,.6,3.7),.0));if(para<d){d=para;k=5;}
 float hut=box(p,vec3(-4.2,14.3,-.4),vec3(1.5,.95,1.5),.05);if(hut<d){d=hut;k=0;}
 vec3 t=p-vec3(4.6,14.45,-.4);float tank=max(length(t.xz)-1.15,abs(t.y)-.72)-.12;if(tank<d){d=tank;k=6;}
 return k;}
float map(vec3 p){float d;id(p,d);return max(d,-p.y);}
Mat material(vec3 p,vec3 n){float d;int k=id(p,d);
 float grime=.88+.18*fbm(p*vec3(.6,.25,.6)+3.);grime*=1.-.10*smoothstep(.5,.9,noise(vec3(p.x*5.,p.y*.35,p.z*5.)));
 float fl=floor(p.y/FL),un=floor(p.x/5.);
 if(k==2){float r=hash1(vec3(un*3.1,fl*7.7,floor((p.x-un*5.)/2.5)+1.));bool lit=r>.52;
  float cx=fract(p.x/2.5);float cw=.10+.38*hash1(vec3(un,fl,floor(p.x/2.5)));float cur=(1.-smoothstep(cw,cw+.01,min(cx,1.-cx)))*(.75+.25*sin(p.x*34.));vec3 c=mix(vec3(.10,.15,.19),vec3(.34,.34,.31),cur*.8);
  float fy=p.y-FL*fl;vec3 g=lit?mix(vec3(1.35,.80,.34),vec3(1.0,.95,.80),step(.86,r))*(.55+.5*smoothstep(1.,2.4,fy))*(1.-cur*.35):vec3(.02,.03,.05);
  return Mat(c,.05,.8,0.,g);}
 if(k==3)return Mat(vec3(.62,.63,.62),.5,.2,0.,vec3(0));
 if(k==4)return Mat(vec3(.66,.66,.62)*(.75+.25*step(.0,sin(p.y*60.))),.6,.1,0.,vec3(0));
 if(k==6)return Mat(vec3(.16,.34,.50)*grime,.5,.2,0.,vec3(0));
 vec3 c=vec3(.66,.60,.49);
 if(k==1){c=vec3(.74,.70,.61);}
 if(k==5)c=vec3(.46,.30,.22);
 if(k==0&&p.y<2.72)c=vec3(.50,.40,.32);
 if(k==0&&abs(n.x)>.5&&p.z>1.2&&p.y<13.8)c=vec3(.47,.33,.25);
 return Mat(c*grime,.95,.02,0.,vec3(0));}
