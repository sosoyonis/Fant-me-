/** Bruits tuilables (période p) utilisés pour cuire les textures PBR. */
export const NOISE = /* glsl */ `
float h21(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec2 h22(vec2 p){ vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yzx+33.33); return fract((q.xx+q.yz)*q.zy); }
float vn(vec2 x, vec2 p){ vec2 i=floor(x),f=fract(x); f=f*f*f*(f*(f*6.-15.)+10.);
  return mix(mix(h21(mod(i,p)+SEED),h21(mod(i+vec2(1,0),p)+SEED),f.x),mix(h21(mod(i+vec2(0,1),p)+SEED),h21(mod(i+vec2(1,1),p)+SEED),f.x),f.y); }
float fbm(vec2 uv, vec2 p, int o){ float s=0.,a=.5,n=0.; for(int i=0;i<8;i++){ if(i>=o)break; s+=a*vn(uv*p+float(i)*vec2(3.,7.)*0.+float(i)*0.,p); n+=a; p*=2.; a*=.5; } return s/n; }
float fbm(vec2 uv, float p, int o){ return fbm(uv,vec2(p),o); }
/* x: distance au centre, y: distance à l'arête, z: id */
vec3 worley(vec2 uv, vec2 p){ vec2 x=uv*p,i=floor(x),f=fract(x); vec2 mg,mr; float md=8.; float id=0.;
  for(int b=-1;b<=1;b++)for(int a=-1;a<=1;a++){ vec2 g=vec2(a,b); vec2 c=mod(i+g,p); vec2 r=g+h22(c+SEED)*.9+.05-f; float d=dot(r,r); if(d<md){md=d;mr=r;mg=g;id=h21(c+SEED+7.);} }
  float me=8.; for(int b=-2;b<=2;b++)for(int a=-2;a<=2;a++){ vec2 g=mg+vec2(a,b); vec2 r=g+h22(mod(i+g,p)+SEED)*.9+.05-f; if(dot(mr-r,mr-r)>1e-5) me=min(me,dot(.5*(mr+r),normalize(r-mr))); }
  return vec3(sqrt(md),me,id); }
/* fissures fines : arêtes de Voronoï déformées */
float cracks(vec2 uv, float p, float w){ vec2 d=vec2(fbm(uv+.13,8.,4),fbm(uv+.57,8.,4))-.5; float e=worley(uv+d*.09,vec2(p)).y; float m=smoothstep(.45,.62,fbm(uv+.31,3.,3)); return (1.-smoothstep(0.,w,e))*m; }
`;
