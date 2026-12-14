// UV noise shared by the rising steam and refracted oven image.
const noise = `
float hash(vec2 p){return fract(sin(dot(p,vec2(23.61,61.27)))*43758.5453);}
float noise(vec2 p){
 vec2 i=floor(p),f=fract(p);
 f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),
            mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
}
`
export const surface = `
varying vec2 vUv;
void main(){
 vUv=uv;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`

export const vapour =
  `
varying vec2 vUv;
uniform float clock;
` +
  noise +
  `
void main(){
 vec2 p=vUv;
 float veil=noise(p*vec2(6.,4.)-vec2(0.,clock*.48));
 float wind=.13*sin(5.*p.y+clock*.8)+veil*.15;
 float wisps=noise(vec2(19.*(p.x+wind),p.y*3.-clock*.65));
 float edge=smoothstep(0.,.23,p.y)*(1.-smoothstep(.35,1.,p.y))*sin(3.14159*p.x);
 gl_FragColor=vec4(1.,.95,.82,edge*veil*smoothstep(.35,.95,wisps)*.43);
}`

export const fire =
  `
varying vec2 vUv;
uniform float clock;
uniform float intensity;
uniform sampler2D picture;
` +
  noise +
  `
void main(){
 vec2 p=vUv;
 vec2 local=(p-vec2(.5,.405))*vec2(3.7,2.9);
 float windowMask=1.-smoothstep(.4,1.,length(local));
 vec2 q=p*vec2(19.,9.)-vec2(0.,clock*2.);
 float flicker=noise(q)*.6+noise(q*2.2)*.28+noise(q*4.3)*.12;
 vec2 bend=vec2(flicker-.5,noise(q+43.)-.5)*windowMask*intensity*.033;
 vec3 base=texture2D(picture,p+bend).rgb;
 float tongues=smoothstep(.35,.62,flicker-.34*local.y-.27*abs(local.x));
 float fuel=smoothstep(-.35,-.12,local.y)*windowMask*tongues*intensity;
 vec3 glow=mix(vec3(1.,.085,.004),vec3(1.25,.78,.12),tongues*tongues);
 float alpha=1.-smoothstep(.35,.497,length(p-.5));
 gl_FragColor=vec4(base+glow*fuel,alpha*intensity);
 #include <colorspace_fragment>
}`

export const particleVertex = `
attribute vec3 seed;
uniform float clock;
uniform float phase;
uniform float size;
uniform float heat;
varying float strength;
void main(){
 vec3 center;
 float radius;
 #ifdef FLOUR
  float landing=smoothstep(0.,1.,clamp((phase-.006-seed.z*.048)*14.,0.,1.));
  float angle=seed.x*6.283185;
  float distanceToCentre=sqrt(seed.y)*.79;
  center=vec3(cos(angle)*distanceToCentre,sin(angle)*distanceToCentre+1.23*(1.-landing),.05);
  center.x+=sin(seed.x*83.+clock*1.35)*.034*(1.-landing);
  strength=smoothstep(.0,.02,phase)*(1.-smoothstep(.12,.16,phase))*.88;
  radius=(.002+seed.z*.005)*size;
 #else
  float age=fract(seed.z+clock*(.31+.53*seed.y));
  center=vec3((seed.x-.5)*.86+.14*sin(age*5.+seed.y*23.),-.19+age*.93,.06);
  strength=sin(age*3.14159)*heat;
  radius=(.003+seed.z*.006)*size;
 #endif
 gl_Position=projectionMatrix*modelViewMatrix*vec4(center+vec3(position.xy*radius,0.),1.);
}`

export const particleColor = `
varying float strength;
void main(){
 #ifdef FLOUR
 gl_FragColor=vec4(.99,.95,.84,strength);
 #else
 gl_FragColor=vec4(1.,.46,.042,strength);
 #endif
}`
