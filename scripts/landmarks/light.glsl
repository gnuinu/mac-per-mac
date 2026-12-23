vec3 toLocal(vec3 p){p.xz=rot(uYaw)*p.xz;return p;}
float scene(vec3 p){return map(toLocal(p));}
vec3 nrm(vec3 p){vec2 e=vec2(EPS,0);return normalize(vec3(scene(p+e.xyy)-scene(p-e.xyy),scene(p+e.yxy)-scene(p-e.yxy),scene(p+e.yyx)-scene(p-e.yyx)));}
float shade(vec3 o,vec3 d){float r=1.,t=EPS*8.;for(int i=0;i<70;i++){float h=scene(o+d*t);r=min(r,9.*h/t);t+=clamp(h,EPS*4.,SIZE*.06);if(r<.005||t>SIZE*1.2)break;}return clamp(r,0.,1.);}
float occ(vec3 p,vec3 n){float s=0.,w=1.;for(int i=1;i<=6;i++){float h=SIZE*.012*float(i*i)*.5;s+=(h-scene(p+n*h))*w/h;w*=.72;}return clamp(1.-s*.42,.22,1.);}
vec3 sky(vec3 d){vec3 c=mix(vec3(.62,.70,.78),vec3(.30,.50,.80),smoothstep(-.1,.8,d.y));return c+vec3(1.,.93,.8)*(pow(max(dot(d,normalize(vec3(.5,.7,.6))),0.),24.)*1.5);}
void main(){
 vec2 uv=(gl_FragCoord.xy+uOff-.5*uRes)/uRes.y*uView.z+uView.xy;
 vec3 ro=vec3(uv,uView.w),rd=vec3(0,0,-1);float t=0.;bool hit=false;
 for(int i=0;i<400;i++){float h=scene(ro+rd*t);if(h<EPS*.5){hit=true;break;}t+=h*STEP;if(t>uView.w*2.)break;}
 if(!hit){outColor=vec4(0);return;}
 vec3 p=ro+rd*t,n=nrm(p),lp=toLocal(p),ln=toLocal(n);
 Mat m=material(lp,ln);
 #ifdef BUMP
 n=bump(lp,n);
 #endif
 vec3 L=normalize(vec3(-.45,.75,.62)),R=normalize(vec3(.85,.35,-.45)),V=-rd;
 float ao=occ(p,n),sh=shade(p+n*EPS*4.,L);
 float nl=dot(n,L),dif=clamp(mix(nl,nl*.6+.4,m.sss),0.,1.)*mix(sh,1.,m.sss*.35);
 vec3 c=m.col*(vec3(1.,.95,.87)*2.25*dif+mix(vec3(.42,.36,.31),vec3(.62,.70,.82),n.y*.5+.5)*.72*ao+vec3(1.,.93,.85)*.22*clamp(n.z,0.,1.)*ao);
 c+=m.col*vec3(1.,.55,.35)*m.sss*.18*pow(1.-abs(nl),3.)*ao;
 vec3 H=normalize(L+V);float g=mix(140.,6.,m.rough);
 c+=m.spec*vec3(1.,.96,.9)*pow(max(dot(n,H),0.),g)*sh*(g*.03+.35);
 float fr=pow(1.-max(dot(n,V),0.),4.);
 c+=(m.col*.5+.12)*fr*ao*.5*(.4+.6*clamp(dot(n,R),0.,1.))+m.spec*fr*sky(reflect(rd,n))*.35*ao;
 #ifdef GLASS
 c=glass(lp,ln,n,rd,c,ao);
 #endif
 c=mix(c,c*vec3(.30,.36,.56)*.75,uNight)+m.glow*uNight;
 c=c*EXPOSURE;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);
 outColor=vec4(pow(clamp(c,0.,1.),vec3(1./2.2)),1.);
}
