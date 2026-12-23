#define EPS .0016
#define SIZE 1.
#define STEP .35
// 옆으로 넓게 퍼진 방패 모양에, 꼭대기만 가파르게 솟은 산
float ridged(vec3 p){float a=.5,s=0.;for(int i=0;i<6;i++){s+=a*(1.-abs(noise(p)*2.-1.));p=p*2.07+3.3;a*=.5;}return s;}
float H(vec2 q){float x=q.x*(q.x<0.?.95:1.05);float r=length(vec2(x/2.15,q.y/1.7));
 float h=.90*pow(max(0.,1.-r),1.55);float t=length(q*vec2(1.,1.1)-vec2(-.02,0.));
 h+=.13*exp(-pow(t/.17,2.6));h-=.050*exp(-pow(length(q-vec2(.01,.02))/.085,2.));
 float v=ridged(vec3(q*3.2+vec2(5.,2.),1.));h+=(v-.62)*.20*smoothstep(1.02,.55,r)*(1.-.45*exp(-pow(t/.10,2.)));
 h+=(fbm(vec3(q*26.,2.))-.5)*.018;h+=.05*exp(-pow(length(q-vec2(-1.05,.35))/.10,2.))+.04*exp(-pow(length(q-vec2(1.12,.3))/.09,2.))+.03*exp(-pow(length(q-vec2(.72,.6))/.07,2.));
 return h-.045*smoothstep(.8,1.05,r);}
float map(vec3 p){return max((p.y-H(p.xz)),-p.y);}
Mat material(vec3 p,vec3 n){float f=fbm(p*18.);vec3 forest=mix(vec3(.018,.042,.018),vec3(.050,.082,.030),f);vec3 grass=mix(vec3(.080,.085,.038),vec3(.135,.120,.062),f);vec3 rock=mix(vec3(.085,.078,.072),vec3(.19,.175,.16),fbm(p*40.));
 vec3 c=mix(forest,grass,smoothstep(.40,.60,p.y+f*.12));c=mix(c,rock,smoothstep(.72,.52,n.y)*smoothstep(.45,.66,p.y));
 c*=.75+.5*noise(p*vec3(150.,90.,150.));
 float sn=smoothstep(.80,.96,p.y+(f-.5)*.35)*smoothstep(.35,.62,n.y);c=mix(c,vec3(.80,.84,.90),sn*.85);
 c=mix(c,vec3(.10,.16,.20),.35*smoothstep(.5,0.,p.y));return Mat(c,1.,0.,0.,vec3(0));}
