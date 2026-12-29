/** Shaders de post-traitement. textureLod partout : sans dérivées, DirectX n'a pas à dérouler les boucles (compilation bien plus courte sous Windows).
 *  Tout est calculé en linéaire HDR jusqu'à la passe finale. */
export const FS_VERT = `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`;
const DEPTH = /* glsl */ `uniform sampler2D tDepth; uniform mat4 uInvProj,uInvView; uniform vec2 uNF;
float linZ(vec2 u){ float d=textureLod(tDepth,u,0.).x*2.-1.; return 2.*uNF.x*uNF.y/(uNF.y+uNF.x-d*(uNF.y-uNF.x)); }
vec3 viewPos(vec2 u){ float d=textureLod(tDepth,u,0.).x; vec4 p=uInvProj*vec4(u*2.-1.,d*2.-1.,1.); return p.xyz/p.w; }
float ign(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }`;

export const AO_FRAG = /* glsl */ `varying vec2 vUv; uniform vec2 uRes; uniform float uFrame,uRadius,uProjY; ${DEPTH}
void main(){ vec3 p=viewPos(vUv); float z=-p.z; if(z>45.){ gl_FragColor=vec4(1.); return; }
  vec2 e=1./uRes; vec3 r=viewPos(vUv+vec2(e.x,0.)),l=viewPos(vUv-vec2(e.x,0.)),t=viewPos(vUv+vec2(0.,e.y)),b=viewPos(vUv-vec2(0.,e.y));
  vec3 dx=abs(r.z-p.z)<abs(p.z-l.z)?r-p:p-l, dy=abs(t.z-p.z)<abs(p.z-b.z)?t-p:p-b; vec3 n=normalize(cross(dx,dy));
  float rad=clamp(uRadius*uProjY/z,.006,.16); float a0=ign(gl_FragCoord.xy+uFrame*5.588)*6.283; float occ=0.;
  for(int i=0;i<DIRS;i++){ float a=a0+float(i)*6.2832/float(DIRS); vec2 d=vec2(cos(a),sin(a)*uRes.x/uRes.y); float best=0.;
    for(int s=1;s<=STEPS;s++){ float k=(float(s)-.5*ign(gl_FragCoord.yx+float(i)*7.))/float(STEPS); k*=k; vec3 q=viewPos(vUv+d*rad*k)-p; float ll=length(q); float h=dot(q,n)/max(ll,1e-4)-.08; best=max(best,h*smoothstep(uRadius*1.5,uRadius*.3,ll)); }
    occ+=best; }
  float ao=1.-clamp(occ/float(DIRS)*1.35,0.,1.); gl_FragColor=vec4(mix(ao,1.,smoothstep(28.,45.,z)),0.,0.,1.); }`;
export const AO_BLUR = /* glsl */ `varying vec2 vUv; uniform sampler2D tIn; uniform vec2 uDir; ${DEPTH}
void main(){ float z=linZ(vUv),s=0.,w=0.; for(int i=-3;i<=3;i++){ vec2 u=vUv+uDir*float(i); float k=exp(-float(i*i)*.16)*exp(-abs(linZ(u)-z)*(14./max(z,.4))); s+=textureLod(tIn,u,0.).r*k; w+=k; } gl_FragColor=vec4(s/w,0.,0.,1.); }`;

/** Raymarching : lampe torche (carte d'ombre), soleil/lune (carte d'ombre), lampes de pièce, brume marine. */
export const VOL_FRAG = /* glsl */ `varying vec2 vUv; uniform float uFrame,uTime,uFog,uMist,uFlash; uniform vec3 uCam,uFogC,uSunC,uSunD; uniform sampler2D uNoise; ${DEPTH}
uniform highp sampler2DShadow tSun,tSpot; uniform mat4 mSun,mSpot; uniform float uSunOn,uSpotOn; uniform vec3 uSpP,uSpD,uSpC; uniform float uSpA;
uniform vec4 uL[4]; uniform vec3 uLC[4],uLA[4],uLB[4]; uniform sampler2D uRoof; uniform vec4 uRect;
float ph(float c,float g){ float g2=g*g; return (1.-g2)/pow(1.+g2-2.*g*c,1.5)*.0796; }
void main(){ vec4 q=uInvProj*vec4(vUv*2.-1.,1.,1.); vec3 rd=normalize((uInvView*vec4(normalize(q.xyz/q.w),0.)).xyz); vec3 vp=viewPos(vUv); float dist=min(length(vp),MAXD);
  float j=ign(gl_FragCoord.xy+uFrame*5.588); vec3 acc=vec3(0.); float tr=1.; float pt=0.; float cs=dot(rd,uSunD);
  for(int i=0;i<STEPS;i++){ float k=(float(i)+j)/float(STEPS); float t=dist*k*(.35+.65*k); float dt=t-pt; pt=t; vec3 p=uCam+rd*t;
    vec2 ru=(p.xz-uRect.xy)/uRect.zw; vec2 rf=(ru.x>0.&&ru.y>0.&&ru.x<1.&&ru.y<1.)?textureLod(uRoof,ru,0.).rg:vec2(-9.,0.); float ins=rf.y*step(p.y,rf.x);
    float nz=textureLod(uNoise,p.xz*.035+vec2(uTime*.006,p.y*.05),0.).r*.6+textureLod(uNoise,p.xy*.09-uTime*.01,0.).g*.4;
    float den=mix(uFog*(.45+1.5*nz*nz*1.6)*exp(-max(p.y+2.5,0.)*.09)*(1.+uMist*smoothstep(-55.,-105.,p.x)),.010+.010*nz,ins);
    vec3 li=vec3(0.);
    if(uSunOn>.5){ vec4 s=mSun*vec4(p,1.); vec3 c=s.xyz/s.w; float v=(c.x>0.&&c.x<1.&&c.y>0.&&c.y<1.&&c.z<1.)?textureLod(tSun,vec3(c.xy,c.z-.002),0.):1.-ins; li+=uSunC*v*ph(cs,.55); }
    if(uSpotOn>.5){ vec3 d=p-uSpP; float l=length(d); d/=max(l,.001); float c=smoothstep(uSpA,uSpA+.11,dot(d,uSpD)); if(c>.001){ vec4 s=mSpot*vec4(p,1.); vec3 u=s.xyz/s.w; float v=textureLod(tSpot,vec3(u.xy,u.z-.003),0.); li+=uSpC*c*v/(.6+l*l)*ph(dot(d,-rd),.3)*mix(.42,1.5,ins)*smoothstep(.1,.7,l); } }
    for(int m=0;m<4;m++){ if(uL[m].w<=0.) continue; vec3 a=step(uLA[m],p)*step(p,uLB[m]); if(a.x*a.y*a.z<.5) continue; vec3 e=uL[m].xyz-p; li+=uLC[m]*uL[m].w/(.25+dot(e,e))*.0796; }
    li+=vec3(.5,.6,.8)*uFlash*.05*(1.-ins);
    float ex=exp(-den*dt); acc+=tr*li*(1.-ex)*1.0; tr*=ex; }
  gl_FragColor=vec4(acc,1.); }`;

export const COMP_FRAG = /* glsl */ `varying vec2 vUv; uniform sampler2D tCol,tAo,tVol; uniform float uAoK,uFog; uniform vec3 uCam,uFogC,uSunC,uSunD; uniform vec2 uVolPx; uniform sampler2D uRoof; uniform vec4 uRect; ${DEPTH}
void main(){ vec4 c=textureLod(tCol,vUv,0.); float raw=textureLod(tDepth,vUv,0.).x; vec3 vp=viewPos(vUv); float d=length(vp); vec3 rd=normalize((uInvView*vec4(vp,0.)).xyz); vec3 col=c.rgb;
  float ao=textureLod(tAo,vUv,0.).r; float lum=dot(col,vec3(.333)); col*=mix(1.,ao,uAoK*(1.-.55*smoothstep(.2,2.5,lum)))*mix(vec3(1.),vec3(1.02,1.,.98),1.-ao);
  if(raw<1.){ vec2 ru=(uCam.xz-uRect.xy)/uRect.zw; vec2 rf=(ru.x>0.&&ru.y>0.&&ru.x<1.&&ru.y<1.)?textureLod(uRoof,ru,0.).rg:vec2(-9.,0.); float ins=rf.y*step(uCam.y,rf.x); float y0=uCam.y+2.5,y1=y0+rd.y*d; float hh=exp(-max((y0+y1)*.5,0.)*.05); float dd=mix(d,max(d-5.,0.),ins); float f=1.-exp(-uFog*dd*hh*(1.+dd*.006)); float s=pow(max(dot(rd,uSunD),0.),5.); vec3 fc=uFogC+uSunC*s*.22; col=mix(col,fc,f); }
  vec3 v=vec3(0.); float w=0.; float z=linZ(vUv); for(int x=0;x<2;x++) for(int y=0;y<2;y++){ vec2 u=vUv+(vec2(float(x),float(y))-.5)*uVolPx; float k=1./(.02+abs(linZ(u)-z)/z); v+=textureLod(tVol,u,0.).rgb*k; w+=k; } col+=v/w;
  gl_FragColor=vec4(max(col,0.),z); }`;

export const MB_FRAG = /* glsl */ `varying vec2 vUv; uniform sampler2D tIn; uniform mat4 uPrev; uniform float uAmt,uNear; ${DEPTH}
void main(){ vec4 c=textureLod(tIn,vUv,0.); vec3 vp=viewPos(vUv); vec4 w=uInvView*vec4(vp,1.); vec4 p=uPrev*w; vec2 v=(vUv-(p.xy/p.w*.5+.5))*uAmt*step(uNear,-vp.z); float l=length(v); v*=min(1.,.03/max(l,1e-5)); float j=ign(gl_FragCoord.xy)-.5; vec3 s=c.rgb; for(int i=1;i<6;i++) s+=textureLod(tIn,vUv+v*((float(i)+j)/6.-.5),0.).rgb; gl_FragColor=vec4(s/6.,c.a); }`;

export const DOWN_FRAG = /* glsl */ `varying vec2 vUv; uniform sampler2D tIn; uniform vec2 uPx; uniform float uFirst,uThr;
vec3 S(vec2 o){ vec3 c=min(textureLod(tIn,vUv+o*uPx,0.).rgb,vec3(60.)); if(uFirst>.5){ float l=max(c.r,max(c.g,c.b)); c*=smoothstep(uThr*.4,uThr*1.8,l)/(1.+l*.04); } return c; }
void main(){ vec3 c=S(vec2(0.))*.25; c+=(S(vec2(-1.,-1.))+S(vec2(1.,-1.))+S(vec2(-1.,1.))+S(vec2(1.,1.)))*.125; c+=(S(vec2(-2.,0.))+S(vec2(2.,0.))+S(vec2(0.,2.))+S(vec2(0.,-2.)))*.0625; gl_FragColor=vec4(c,1.); }`;
export const UP_FRAG = /* glsl */ `varying vec2 vUv; uniform sampler2D tIn,tAdd; uniform vec2 uPx; uniform float uK;
void main(){ vec3 c=vec3(0.); for(int x=-1;x<=1;x++) for(int y=-1;y<=1;y++){ float w=(2.-abs(float(x)))*(2.-abs(float(y)))/16.; c+=textureLod(tIn,vUv+vec2(float(x),float(y))*uPx,0.).rgb*w; } gl_FragColor=vec4(c*uK+textureLod(tAdd,vUv,0.).rgb,1.); }`;
export const LUM_FRAG = /* glsl */ `uniform sampler2D tIn,tPrev; uniform float uDt,uSnap; void main(){ float s=0.,w=0.; for(int x=0;x<12;x++) for(int y=0;y<8;y++){ vec2 u=(vec2(float(x),float(y))+.5)/vec2(12.,8.); float k=1.3-length(u-.5); s+=log(max(dot(textureLod(tIn,u,0.).rgb,vec3(.2126,.7152,.0722)),1e-5))*k; w+=k; } float l=exp(s/w), p=textureLod(tPrev,vec2(.5),0.).r; if(!(l>=0.&&l<1e4)) l=.1; if(!(p>=0.&&p<1e4)) p=l; float r=l>p?2.4:.75; gl_FragColor=vec4(uSnap>.5?l:mix(p,l,1.-exp(-uDt*r)),0.,0.,1.); }`;

export const FINAL_FRAG = /* glsl */ `varying vec2 vUv; uniform sampler2D tIn,tBloom,tLum,tBlur; uniform vec2 uPx; uniform float uTime,uGrain,uCA,uVig,uBright,uBloom,uDof,uFade,uStress,uRush,uFx,uSat,uWarn,uExpo; uniform vec3 uFadeC; ${DEPTH}
vec3 aces(vec3 v){ v=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*v; vec3 a=v*(v+.0245786)-.000090537,b=v*(.983729*v+.432951)+.238081; return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*(a/b),0.,1.); }
float h(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float L(vec3 c){ return dot(c,vec3(.299,.587,.114)); }
void main(){ vec2 c=vUv-.5; float r2=dot(c,c); vec2 u=vUv+c*r2*.018*(1.+uStress);
  if(uDof>.001) u+=0.; vec3 col; vec2 o=c*r2*uCA*(1.+1.5*uStress);
  if(uFx>.5){ vec3 m=textureLod(tIn,u,0.).rgb,nw=textureLod(tIn,u+vec2(-1.,-1.)*uPx,0.).rgb,ne=textureLod(tIn,u+vec2(1.,-1.)*uPx,0.).rgb,sw=textureLod(tIn,u+vec2(-1.,1.)*uPx,0.).rgb,se=textureLod(tIn,u+vec2(1.,1.)*uPx,0.).rgb;
    #define T(x) (L(x)/(L(x)+.2))
    float lm=T(m),a=T(nw),b=T(ne),d=T(sw),e=T(se); float mn=min(lm,min(min(a,b),min(d,e))),mx=max(lm,max(max(a,b),max(d,e))); vec2 dir=vec2(-((a+b)-(d+e)),((a+d)-(b+e))); float rd=max((a+b+d+e)*.03125,.0078); float k=1./(min(abs(dir.x),abs(dir.y))+rd); dir=clamp(dir*k,-8.,8.)*uPx; vec3 A=.5*(textureLod(tIn,u-dir/6.,0.).rgb+textureLod(tIn,u+dir/6.,0.).rgb),B=A*.5+.25*(textureLod(tIn,u-dir*.5,0.).rgb+textureLod(tIn,u+dir*.5,0.).rgb); float lb=T(B); col=(lb<mn||lb>mx)?A:B; }
  else col=textureLod(tIn,u,0.).rgb;
  if(uRush>.001){ vec2 w=c*r2*uRush; vec3 s=col; for(int i=1;i<6;i++) s+=textureLod(tIn,u-w*(float(i)+h(gl_FragCoord.xy)-.5),0.).rgb; col=s/6.; }
  if(uCA>0.){ float ck=.9*clamp(1.-uRush*16.,0.,1.); col.r=mix(col.r,textureLod(tIn,u-o,0.).r,ck); col.b=mix(col.b,textureLod(tIn,u+o,0.).b,ck); }
  float z=linZ(vUv); float far=smoothstep(60.,220.,z)*.35; float dof=max(far,uDof*smoothstep(.5,1.2,z)); col=mix(col,textureLod(tBlur,u,0.).rgb,clamp(dof,0.,1.));
  col+=textureLod(tBloom,u,0.).rgb*uBloom;
  float lum=textureLod(tLum,vec2(.5),0.).r; float ex=clamp(.17/(lum+.028),.8,4.6)*uExpo; col*=ex;
  float g=L(col); col=max(mix(vec3(g),col,uSat),0.);
  col=aces(col*1.15); float l=L(col);
  col=mix(col*vec3(.90,1.0,1.10),col*vec3(1.045,1.,.93),smoothstep(.08,.62,l)); col=mix(col,col*col*(3.-2.*col),.22); col+=vec3(.0035,.0055,.008)*(1.-l);
  col*=1.-uVig*smoothstep(.12,.62,r2*1.5)*(1.+.6*uStress); 
  vec2 gp=floor(gl_FragCoord.xy/1.35); float n=h(gp+fract(uTime*7.31)*617.)+h(gp*.5+fract(uTime*3.7)*311.)*.6-.8; 
  col=pow(max(col,0.),vec3(1./(2.2*uBright))); col+=n*uGrain*(.017+.02*smoothstep(.02,.35,l)*(1.-l))*(1.+uStress*.6); col*=1.-uGrain*.012*sin(vUv.y*760.+uTime*3.); col=mix(col,uFadeC,uFade); col+=(h(gl_FragCoord.xy+uTime)-.5)/255.; gl_FragColor=vec4(col,1.); }`;
