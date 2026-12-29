/** Ciel physique simplifié : dégradé, diffusion solaire, nuages fbm en mouvement, étoiles, lune, éclairs. */
export const skyVert = `varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.); gl_Position=p.xyww; }`;
export const skyFrag = /* glsl */ `
varying vec3 vD; uniform vec3 uZen,uHor,uSunCol,uSunDir,uCloudLit,uCloudDark; uniform float uCover,uStars,uTime,uFlash,uSunSize; uniform sampler2D uNoise;
float h(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float f(vec2 p){ return texture2D(uNoise,p).r*.55+texture2D(uNoise,p*2.7+.31).g*.28+texture2D(uNoise,p*7.1+.7).b*.17; }
void main(){ vec3 d=normalize(vD); float y=d.y; float s=max(dot(d,uSunDir),0.);
  vec3 c=mix(uHor,uZen,pow(smoothstep(-.03,.62,y),.62)); c=mix(c,uHor*.55,smoothstep(0.,-.25,y));
  c+=uSunCol*(pow(s,6.)*.12+pow(s,48.)*.35)*(1.-uCover*.7); float disk=smoothstep(uSunSize,uSunSize+.00035,s)*step(0.,y); 
  float st=step(.9972,h(floor(d*190.)))*uStars*smoothstep(.05,.4,y); c+=vec3(.75,.82,1.)*st*(.5+.5*sin(uTime*3.+d.x*900.));
  if(y>.005){ vec2 p=d.xz/(y+.16); vec2 w=vec2(uTime*.0016,uTime*.0007); float a=f(p*.055+w), b=f(p*.13-w*1.7+a*.08); float n=a*.65+b*.35; float th=mix(.74,.30,uCover); float cl=smoothstep(th,th+.24,n); float dens=smoothstep(th,th+.5,n);
    vec3 cc=mix(uCloudLit,uCloudDark,dens); cc+=uSunCol*pow(s,8.)*.55*(1.-dens); cc+=vec3(.75,.82,1.)*uFlash*(.35+2.*smoothstep(.45,.7,f(p*.03+uTime*.01)));
    float fade=smoothstep(.0,.14,y); c=mix(c,cc,cl*fade); disk*=1.-cl*.97; }
  c+=uSunCol*disk*14.; c+=vec3(.5,.56,.7)*uFlash*.10; gl_FragColor=vec4(max(c,0.),1.); }`;
export const seaVert = /* glsl */ `varying vec3 vW; uniform float uTime,uSwell; 
void main(){ vec4 w=modelMatrix*vec4(position,1.); float a=uSwell; w.y+=a*(sin(w.x*.18+uTime*.9)*.35+sin(w.x*.11+w.z*.13+uTime*.7)*.4+sin(w.z*.31-w.x*.22+uTime*1.3)*.16); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;
export const seaFrag = /* glsl */ `varying vec3 vW; uniform float uTime,uSwell,uShore; uniform vec3 uZen,uHor,uSunCol,uSunDir; uniform sampler2D uNoise; uniform float uFlash;
void main(){ vec2 p=vW.xz; float t=uTime; vec3 a=texture2D(uNoise,p*.021+t*vec2(.006,.002)).rgb, b=texture2D(uNoise,p*.067-t*vec2(.009,-.004)).rgb, c=texture2D(uNoise,p*.23+t*vec2(.02,.013)).rgb;
  float dist=length(cameraPosition-vW); float k=1./(1.+dist*.012); vec3 n=normalize(vec3((a.x-.5)*.8+(b.y-.5)*.9+(c.x-.5)*.7*k,1.6/(.6+uSwell),(a.y-.5)*.8+(b.x-.5)*.9+(c.y-.5)*.7*k)); vec3 v=normalize(cameraPosition-vW), r=reflect(-v,n); r.y=abs(r.y);
  float fr=.02+.98*pow(1.-max(dot(n,v),0.),5.); vec3 sky=mix(uHor,uZen,pow(smoothstep(0.,.6,r.y),.6)); vec3 deep=uZen*vec3(.10,.17,.18)+uHor*.025; vec3 col=mix(deep,sky,fr*.85);
  float s=max(dot(r,uSunDir),0.); col+=uSunCol*(pow(s,240.)*3.5+pow(s,30.)*.10);
  float crest=smoothstep(.60,.78,a.x*.5+b.y*.5+(vW.y+4.6)*.10*uSwell)*uSwell; float sh=smoothstep(26.,0.,uShore+0.*p.x); float foam=crest*smoothstep(.35,.7,c.z); col=mix(col,(uHor*.6+uSunCol*.05)*1.1,clamp(foam,0.,1.)*.55); col+=vec3(.4,.45,.55)*uFlash*fr*.3; gl_FragColor=vec4(col,1.); }`;
