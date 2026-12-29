import { NOISE } from './noise.glsl';
/**
 * Bibliothèque de surfaces procédurales. Chaque surface remplit :
 *  A albédo linéaire · R rugosité · M métal · H hauteur · O occlusion.
 * Les couches suivent la règle « bruit multi-échelle » : grande (teinte), moyenne (taches, fissures), fine (grain).
 */
const S: Record<string, string> = {
  plaster: `
    float big=fbm(uv,3.,4), mid=fbm(uv+.2,14.,4), fine=fbm(uv+.4,90.,3);
    float peel=smoothstep(.60,.63,fbm(uv+.7,5.,6)+.05*mid)*WEAR; float edge=smoothstep(.55,.60,fbm(uv+.7,5.,6)+.05*mid)*WEAR-peel;
    float cr=cracks(uv,5.,.022)*WEAR;
    A=C1*(.86+.22*big)*(.95+.1*fine); A=mix(A,C2*(.7+.5*mid),peel); A=mix(A,A*1.12,max(edge,0.)*.6);
    float st=smoothstep(.55,.8,fbm(uv*vec2(1,1)+.11,vec2(9.,3.),5))*.35*WEAR; A=mix(A,A*vec3(.72,.64,.48),st);
    A*=1.-cr*.55; R=.86+.1*fine-.12*st; H=.5+.05*mid+.03*fine-.16*peel+.05*edge-.12*cr; O=1.-.35*cr-.2*peel*edge;`,
  wallpaper: `
    float s=fract(uv.x*10.); float band=smoothstep(.02,.03,abs(s-.5)-.2);
    vec2 c=fract(uv*vec2(10.,8.)+vec2(0.,step(1.,mod(uv.x*10.,2.))*.5))-.5; float r=length(c*vec2(1.,.8)); float a=atan(c.y,c.x);
    float fl=smoothstep(.02,.0,r-.12-.07*cos(a*5.)) ; float stem=smoothstep(.02,.0,abs(c.x+.05*sin(c.y*12.))-.008)*step(c.y,0.);
    float big=fbm(uv,3.,5), fine=fbm(uv,120.,2);
    A=mix(C1,C1*.86,band*.7); A=mix(A,C2,(fl*.75+stem*.6)*(.6+.4*fine));
    float st=smoothstep(.5,.8,fbm(uv+.3,4.,6)); A=mix(A,A*vec3(.68,.58,.40),st*.7*WEAR); A*=.9+.18*big; A*=.96+.08*fine;
    float seam=smoothstep(.006,.0,abs(fract(uv.x*2.)-.5)-.0); R=.82-.1*fl; float bub=smoothstep(.6,.75,fbm(uv+.9,6.,3))*WEAR;
    H=.5+.02*fl+.03*bub-.05*seam+.02*fine; O=1.-.2*seam;`,
  planks: `
    float n=6.; float row=floor(uv.y*n); float off=h21(vec2(row,3.)+SEED); float len=2.; float cx=uv.x*len+off; float col=floor(cx);
    float id=h21(vec2(row,mod(col,len))+SEED+9.); vec2 f=vec2(fract(cx),fract(uv.y*n));
    float gap=min(min(f.x,1.-f.x)/len*6.*.9,min(f.y,1.-f.y)); float g=smoothstep(.0,.022,gap);
    float gr=fbm(vec2(uv.x+id*.37,uv.y+id*.71),vec2(4.,60.),5); float ring=fbm(vec2(uv.x+id,uv.y+id*.3),vec2(3.,24.),3); ring=.5+.5*sin(ring*34.);
    float fine=fbm(uv,vec2(24.,260.),2); float big=fbm(uv,3.,4);
    A=mix(C2,C1,.35*gr+.35*ring+.3*fine)*(.72+.5*id); float worn=smoothstep(.45,.75,big)*WEAR; A=mix(A,A*1.25+.02,worn*.5);
    float sc=smoothstep(.75,.8,fbm(uv+.5,vec2(5.,120.),3))*WEAR; A*=1.-.25*sc; A*=mix(.22,1.,g);
    R=mix(.42,.72,worn)+.15*fine+.1*sc; H=.5*g+.05*gr+.04*id-.03*sc; O=mix(.35,1.,g);`,
  wood: `
    float w=fbm(uv,vec2(2.,5.),4); float ring=.5+.5*sin((uv.y*14.+w*7.)*6.283*.5+fbm(uv+.3,vec2(3.,9.),3)*9.); float gr=fbm(uv,vec2(6.,90.),4); float fine=fbm(uv,vec2(20.,256.),2); float big=fbm(uv+.6,2.,4);
    A=mix(C2,C1,.45*ring*.8+.35*gr+.2*fine)*(.8+.35*big); float sc=smoothstep(.78,.82,fbm(uv+.2,vec2(8.,70.),3))*WEAR; A=mix(A,C1*1.35,sc*.35);
    float sp=smoothstep(.70,.74,fbm(uv+.8,9.,4))*WEAR; A*=1.-.35*sp; R=.38+.22*fine+.2*sc+.18*big; H=.5+.04*gr+.02*ring-.04*sc; O=1.;`,
  paintwood: `
    float gr=fbm(uv,vec2(5.,110.),4), big=fbm(uv,3.,4), fine=fbm(uv,vec2(40.,200.),2);
    float ch=fbm(uv+.4,7.,6)+.12*gr-(1.-WEAR)*.3; float chip=smoothstep(.66,.675,ch)*WEAR; float rim=smoothstep(.63,.66,ch)*WEAR-chip; float cr=smoothstep(.72,.78,fbm(uv+.1,vec2(4.,60.),4))*WEAR;
    A=C1*(.88+.2*big)*(.95+.08*fine); A=mix(A,A*vec3(.8,.74,.6),smoothstep(.5,.8,fbm(uv+.9,5.,4))*.5); A=mix(A,C2*(.6+.7*gr),chip); A=mix(A,A*.72,cr*.7); A=mix(A,A*1.12,rim);
    R=.46+.16*fine+.3*chip+.1*big; H=.5+.04*gr-.12*chip+.03*rim-.06*cr; O=1.-.25*cr;`,
  tiles: `
    vec2 n=vec2(NX,NX); vec2 c=floor(uv*n),f=fract(uv*n); float id=h21(c+SEED); float e=min(min(f.x,1.-f.x),min(f.y,1.-f.y)); float g=smoothstep(.022,.045,e);
    float big=fbm(uv,4.,5), fine=fbm(uv,100.,3); float chk=mod(c.x+c.y,2.); vec3 t=mix(C1,C2,chk*CHK); t*=.9+.16*id; t*=.93+.12*fbm(uv+id,20.,3);
    float brk=step(.9,id)*smoothstep(.02,.0,abs(f.x-.3-.4*f.y-.12*fbm(uv,30.,3)))*WEAR; vec3 gt=vec3(.17,.15,.12)*(.6+.8*fine);
    A=mix(gt,t,g); float dirt=smoothstep(.45,.8,big)*WEAR; A=mix(A,A*vec3(.68,.60,.46),dirt*.65); A*=1.-.6*brk; R=mix(.9,.16+.3*dirt+.12*fine+.12*id,g); H=.5*g+.06*id*g-.2*brk+.02*fine; O=mix(.55,1.,g);`,
  stone: `
    vec3 w=worley(uv+(vec2(fbm(uv,6.,3),fbm(uv+.5,6.,3))-.5)*.06,vec2(6.,9.)); float g=smoothstep(.035,.11,w.y); float mid=fbm(uv,22.,5), fine=fbm(uv,140.,3), big=fbm(uv,3.,4);
    A=mix(C1,C2,w.z)*(.65+.6*mid)*(.85+.3*fine); A=mix(vec3(.30,.27,.22)*(.6+.6*fine),A,g); float li=smoothstep(.62,.72,fbm(uv+.4,12.,5)); A=mix(A,vec3(.42,.42,.25)*(.6+.6*fine),li*.6*WEAR); A*=.75+.4*big;
    float sp=step(.82,fine); A=mix(A,vec3(.55),sp*.12); R=.86+.1*fine; H=g*(.45+.25*w.z)+.18*mid+.05*fine; O=mix(.4,1.,g);`,
  slate: `
    vec2 n=vec2(7.,12.); float row=floor(uv.y*n.y); vec2 q=vec2(uv.x*n.x+mod(row,2.)*.5,uv.y*n.y); vec2 c=vec2(mod(floor(q.x),n.x),row),f=fract(q); float id=h21(c+SEED); float e=min(f.x,1.-f.x);
    float g=smoothstep(.01,.03,e)*smoothstep(.0,.05,f.y); float mid=fbm(uv,vec2(30.,12.),4), fine=fbm(uv,120.,2);
    A=mix(C1,C2,id)*(.7+.5*mid); float li=smoothstep(.6,.7,fbm(uv+.3,14.,5)); A=mix(A,vec3(.22,.23,.13),li*.7*WEAR); A*=mix(.3,1.,g); R=.55+.25*fine+.15*li; H=(1.-f.y)*.5*g+.08*id+.05*mid; O=mix(.4,1.,g);`,
  concrete: `
    float big=fbm(uv,2.,5), mid=fbm(uv+.3,12.,5), fine=fbm(uv,128.,3); float cr=cracks(uv,4.,.018)*WEAR; float pit=smoothstep(.12,.05,worley(uv,vec2(38.)).x)*step(.6,h21(floor(uv*38.)));
    A=C1*(.68+.5*big)*(.88+.24*fine); float st=smoothstep(.5,.72,fbm(uv+.1,vec2(7.,2.),5)); A=mix(A,A*C2*2.,st*.5*WEAR); A*=1.-.6*cr; A*=1.-.4*pit; float oil=smoothstep(.68,.74,fbm(uv+.77,4.,5))*WEAR; A*=1.-.45*oil;
    R=.88+.1*fine-.38*oil-.1*st; H=.5+.08*mid+.05*fine-.25*cr-.15*pit; O=1.-.5*cr-.3*pit;`,
  corrugated: `
    float w=.5+.5*cos(uv.x*NX*6.2832); float big=fbm(uv,3.,5), mid=fbm(uv+.3,16.,5), fine=fbm(uv,110.,3); float run=fbm(uv+.6,vec2(26.,2.),5);
    float ru=smoothstep(.50,.68,big*.45+run*.55+.12*(mid-.5))*WEAR; float seam=smoothstep(.012,.0,abs(fract(uv.y*1.)-.04));
    vec2 sc=fract(uv*vec2(NX*.5,3.))-vec2(.5,.12); float screw=smoothstep(.05,.03,length(sc*vec2(1.,NX*.1667)));
    A=C1*(.75+.4*mid); vec3 rust=mix(vec3(.095,.05,.028),vec3(.25,.135,.065),mid)*(.7+.6*fine); ru=max(ru,seam*.8); A=mix(A,rust,ru); A=mix(A,vec3(.16,.09,.05),screw*.8); A*=.75+.3*w;
    R=mix(.42+.2*mid,.92,ru); M=mix(.75,.1,ru); H=w*.9+.03*fine-.04*ru+.1*screw-.05*seam; O=.55+.45*w;`,
  paintmetal: `
    float big=fbm(uv,3.,4), mid=fbm(uv+.3,18.,5), fine=fbm(uv,140.,3); float ch=fbm(uv+.2,6.,6)-(1.-WEAR)*.3; float ru=smoothstep(.62,.66,ch)*WEAR; float rim=smoothstep(.57,.62,ch)*WEAR-ru; float run=smoothstep(.6,.8,fbm(uv+.6,vec2(24.,2.),4))*WEAR;
    vec3 rust=mix(vec3(.08,.042,.024),vec3(.22,.115,.055),mid)*(.7+.6*fine); A=C1*(.85+.25*big)*(.95+.08*fine); A=mix(A,A*vec3(.75,.5,.32),run*.45); A=mix(A,rust,ru); A=mix(A,A*1.2,rim*.4);
    float sc=smoothstep(.8,.83,fbm(uv+.9,vec2(60.,7.),3))*WEAR; A=mix(A,vec3(.45),sc*.4); R=.34+.2*mid+.5*ru-.05*sc; M=mix(.05,.35,sc)*(1.-ru); H=.5+.02*fine-.1*ru+.05*rim; O=1.-.15*ru;`,
  rust: `
    float big=fbm(uv,4.,5), mid=fbm(uv+.3,20.,5), fine=fbm(uv,140.,3); float sm=smoothstep(.5,.7,big);
    A=mix(vec3(.085,.034,.016),vec3(.36,.155,.05),mid)*(.6+.7*fine); A=mix(A,C1*(.7+.4*mid),(1.-sm)*(1.-WEAR)); R=.9-.4*(1.-sm)*(1.-WEAR); M=(1.-sm)*(1.-WEAR)*.9+.1; H=.5+.2*mid*sm+.08*fine; O=.8+.2*mid;`,
  steel: `
    float br=fbm(uv,vec2(3.,200.),3), big=fbm(uv,4.,4), fine=fbm(uv,90.,3); float sm=smoothstep(.5,.8,big); A=C1*(.85+.2*br); A=mix(A,A*vec3(.7,.6,.5),sm*.35*WEAR); R=.24+.16*br+.28*sm*WEAR; M=.95; H=.5+.015*br+.01*fine; O=1.;`,
  fabric: `
    vec2 q=uv*NX; float wv=.5+.5*sin(q.x*6.283)*sin(q.y*6.283); float th=.5+.5*sin(q.x*6.283+step(.5,fract(q.y*.5))*3.14); float big=fbm(uv,3.,5), mid=fbm(uv+.4,24.,4), fine=fbm(uv,200.,2);
    vec2 pl=smoothstep(.44,.47,abs(fract(uv*4.)-.5)); A=mix(C1,C2,max(pl.x,pl.y)*CHK); A*=.72+.25*wv+.12*th; A*=.8+.35*big; A*=.85+.25*mid; float st=smoothstep(.62,.72,fbm(uv+.8,5.,5)); A=mix(A,A*vec3(.7,.62,.5),st*.6*WEAR);
    R=.93; H=.5+.2*wv+.08*fine+.1*mid; O=.75+.25*wv;`,
  leather: `
    vec3 w=worley(uv+(vec2(fbm(uv,20.,2))-.5)*.02,vec2(46.)); float g=smoothstep(.0,.16,w.y); float big=fbm(uv,3.,5), mid=fbm(uv,14.,4); float cr=smoothstep(.66,.7,fbm(uv+.2,vec2(20.,8.),5))*WEAR;
    A=C1*(.6+.5*big)*(.85+.2*g); A=mix(A,C2,cr*.6); R=.42+.2*mid+.25*cr-.05*g; H=.4*g+.1*w.z-.2*cr; O=.8+.2*g;`,
  ground: `
    float big=fbm(uv,3.,5), mid=fbm(uv+.3,14.,5), fine=fbm(uv,120.,4); vec3 lf=worley(uv+(vec2(mid,fine)-.5)*.05,vec2(44.,36.)); float leaf=smoothstep(.36,.26,lf.x)*step(.5,lf.z)*WEAR; float bl=fbm(uv,vec2(110.,40.),3);
    A=mix(C1,C2,smoothstep(.35,.7,mid))*(.6+.7*fine)*(.75+.5*big); vec3 lc=mix(vec3(.20,.10,.035),vec3(.10,.062,.03),fract(lf.z*7.)); A=mix(A,lc*(.7+.6*fine),leaf); A*=.8+.4*bl; vec3 sw=worley(uv+.3,vec2(13.)); float st=smoothstep(.12,.06,sw.x+.05*fine)*step(.72,sw.z); A=mix(A,vec3(.15,.145,.13)*(.6+.6*fine),st*.8);
    R=.95-.12*leaf; H=.4*mid+.25*fine+.2*leaf+.3*st; O=.6+.4*fine+.1*leaf;`,
  gravel: `
    vec3 a=worley(uv,vec2(34.)), b=worley(uv+.37,vec2(70.)); float p=smoothstep(.0,.25,a.y), q=smoothstep(.0,.3,b.y); float fine=fbm(uv,140.,3), big=fbm(uv,3.,4);
    float id=mix(b.z,a.z,step(.35,a.z)); A=mix(C1,C2,id)*(.6+.6*fine)*(.75+.5*big)*mix(.35,1.,max(p*step(.35,a.z),q*.8)); R=.9; H=max(p*step(.35,a.z)*.9,q*.45)+.05*fine; O=.45+.55*max(p,q*.7);`,
  asphalt: `
    vec3 a=worley(uv,vec2(210.)); float big=fbm(uv,2.,5), mid=fbm(uv,10.,5), fine=fbm(uv,200.,2); float cr=cracks(uv,3.,.02)*WEAR; float g=smoothstep(.0,.25,a.y); float pt=smoothstep(.60,.62,fbm(uv+.4,3.,3))*WEAR;
    A=mix(C1,C2,a.z*.6)*(.75+.4*big)*(.8+.3*fine)*mix(.7,1.,g); A*=1.-.35*pt; A*=1.-.55*cr; R=.9-.12*pt-.05*mid; H=.10*g+.2*mid-.3*cr+.1*pt; O=.7+.3*g-.4*cr;`,
  bark: `
    float w=fbm(uv,vec2(4.,3.),4); vec3 v=worley(vec2(uv.x+w*.05,uv.y+w*.1),vec2(9.,3.)); float r=smoothstep(.0,.28,v.y); float fine=fbm(uv,vec2(90.,40.),4), mid=fbm(uv,vec2(20.,8.),4);
    A=mix(C1,C2,r*.7+.3*mid)*(.6+.6*fine); float ms=smoothstep(.55,.72,fbm(uv+.3,6.,5)); A=mix(A,vec3(.10,.125,.04)*(.6+.7*fine),ms*.65*WEAR); R=.95; H=.7*r+.2*mid+.1*fine; O=.35+.65*r;`,
  paper: `float big=fbm(uv,2.,5), fine=fbm(uv,160.,3), mid=fbm(uv,16.,4); A=C1*(.88+.14*big)*(.96+.06*fine); A=mix(A,A*vec3(.75,.62,.42),smoothstep(.55,.8,fbm(uv+.4,5.,5))*.6*WEAR); R=.9; H=.5+.06*fine+.08*mid; O=1.;`,
  plastic: `float fine=fbm(uv,180.,2), big=fbm(uv,3.,5), sc=smoothstep(.8,.84,fbm(uv+.3,vec2(50.,9.),3)); A=C1*(.9+.12*big); A=mix(A,A*vec3(.8,.72,.55),smoothstep(.5,.8,big)*.5*WEAR); A=mix(A,A*1.4+.02,sc*.25); R=.42+.16*fine+.2*big*WEAR; H=.5+.03*fine-.03*sc; O=1.;`,
  ceramic: `float big=fbm(uv,4.,5), fine=fbm(uv,80.,3); vec3 w=worley(uv,vec2(16.)); float cz=smoothstep(.02,.0,w.y)*WEAR*.5; A=C1*(.94+.08*big); A=mix(A,A*vec3(.72,.62,.42),smoothstep(.58,.85,big)*.6*WEAR); A*=1.-.35*cz; R=.12+.1*fine+.25*smoothstep(.55,.85,big)*WEAR; H=.5-.02*cz+.01*fine; O=1.;`,
  skin: `vec3 w=worley(uv,vec2(70.)); float big=fbm(uv,4.,5), fine=fbm(uv,160.,3); A=C1*(.85+.25*big); A=mix(A,C2,smoothstep(.45,.75,fbm(uv+.3,9.,4))*.35); A*=.94+.08*fine; R=.52+.15*fine; H=.5+.1*smoothstep(0.,.2,w.y)+.05*fine; O=1.;`,
  oilskin: `float big=fbm(uv,3.,5), fold=fbm(uv,vec2(9.,2.),4), fine=fbm(uv,120.,3); A=C1*(.7+.45*big)*(.8+.35*fold); float dt=smoothstep(.5,.75,fbm(uv+.4,6.,5)); A=mix(A,vec3(.08,.065,.04),dt*.55*WEAR); R=.30+.25*dt+.12*fine; H=.5+.35*fold+.02*fine; O=.75+.25*fold;`,
};
export const SURFACE_TYPES = Object.keys(S);

export const surfaceFrag = (type: string) => /* glsl */ `precision highp float; precision highp int;
layout(location=0) out vec4 o0; layout(location=1) out vec4 o1; layout(location=2) out vec4 o2;
in vec2 vUv; uniform vec3 C1,C2; uniform float SEED,WEAR,NX,CHK,uBump,uTexel;
${NOISE}
void surf(vec2 uv, out vec3 A, out float R, out float M, out float H, out float O){ A=vec3(.5);R=.8;M=0.;H=.5;O=1.; ${S[type]} }
void main(){ vec3 A,B;float R,M,H,O,h1,h2,h3,h4,t; surf(vUv,A,R,M,H,O); vec2 e=vec2(uTexel,0.);
 surf(vUv+e.xy,B,t,t,h1,t); surf(vUv-e.xy,B,t,t,h2,t); surf(vUv+e.yx,B,t,t,h3,t); surf(vUv-e.yx,B,t,t,h4,t);
 vec3 n=normalize(vec3((h2-h1)*uBump,(h4-h3)*uBump,1.));
 o0=vec4(clamp(A,0.,1.),clamp(H,0.,1.)); o1=vec4(n*.5+.5,1.); o2=vec4(clamp(O,0.,1.),clamp(R,.04,1.),clamp(M,0.,1.),1.); }`;
export const surfaceVert = /* glsl */ `in vec3 position; out vec2 vUv; void main(){ vUv=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }`;
