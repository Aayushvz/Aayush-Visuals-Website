/*
  The colours of the journey's sky. The clouds are pictures of light and shape
  only (scripts/journey-art/clouds.py); here they get the colours of the pack
  being read. Everything goes through `cloud`, the big banks and the cloud
  under a pack alike, so they are one and the same kind of thing.
*/

const TINT = `
uniform vec3 wall; uniform vec3 paint; uniform sampler2D pic;
#ifndef SUNLIT
#define SUNLIT mix(wall,vec3(1.),.93)
#endif
/* tone: 0 in shade, 1 in the sun. near: 0 at the horizon, 1 right here; the
   further off, the more it takes on the colour of the air */
vec3 cloud(float tone, float near){
  vec3 air=mix(wall,vec3(1.),.42);
  vec3 dark=mix(wall,paint,.34), half_=mix(wall,vec3(1.),.34);
  vec3 c=mix(dark,half_,smoothstep(0.,.46,tone)); c=mix(c,SUNLIT,smoothstep(.34,.92,tone));
  return mix(air,c,mix(.52,1.,near));
}
`;
const COLOURS = TINT + `uniform float at; uniform float end; uniform float wind;`;

/* the banks of cloud and the far peaks between them. The summit of the climb
   (../climb/shaders.ts) is drawn with these too. The picture has seven rows of
   512 for the cloud, and one of twice 256 for the peaks; what is laid on is
   carried as a colour and how much there is of it. */
export const BANKS = TINT + `
float row(float n, vec2 p){ return texture2D(pic,vec2(fract(p.x),(n+clamp(p.y,.004,.996))/8.)).r; }
float mist(vec2 p){ return row(6.,vec2(p.x,fract(p.y))); }
/* one bank of cloud laid over c, slowly turning over as it goes */
vec4 bank(vec4 c, vec2 p, float n, float tall, float foot, float slide, float near, vec2 sun){
  vec2 q=vec2((p.x+slide)/(tall*4.),1.-(p.y-foot)/tall);
  if(q.y<0.) return c;
  vec2 stir=vec2(mist(p*.42+vec2(t*.011,-t*.017)+n*.3),mist(p*.42+vec2(-t*.013,t*.015)+.5+n*.3))-.5;
  q+=stir*vec2(.0085,.034)*smoothstep(1.,.45,q.y);
  float shape=smoothstep(.18,.80,row(n+3.,q)), tone=row(n,q);
  /* the sun comes through where it is behind the edge */
  float rim=(1.-smoothstep(.55,1.,row(n+3.,q+vec2(.004,-.020))))*exp(-dot(p-sun,p-sun)/.10);
  vec3 k=cloud(min(1.,tone+rim*.7),near);
  /* and it sinks into fog at its foot */
  float fog=smoothstep(.52,.92,q.y+.16*(mist(p*.33+vec2(slide*.2+t*.012,n*.4))-.5));
  k=mix(k,mix(wall,vec3(1.),.52),fog*.88);
  return mix(c,vec4(k,1.),shape);
}
/* the tops of far mountains, standing out of the cloud */
vec4 peaks(vec4 c, vec2 p, float foot, float slide){
  vec2 q=vec2((p.x+slide)/3.36,1.-(p.y-foot)/.42);
  if(q.x<0.||q.x>1.||q.y<0.) return c;
  q.y=min(q.y,.99);
  float low=q.y+.10*(mist(p*.5+vec2(t*.008,.2))-.5);
  float shape=texture2D(pic,vec2(q.x,(7.5+q.y*.5)/8.)).r, tone=texture2D(pic,vec2(q.x,(7.+min(q.y,.985)*.5)/8.)).r;
  vec3 k=mix(cloud(smoothstep(.12,.80,tone),1.),mix(wall,vec3(1.),.42),.36+.64*smoothstep(.50,.90,low));
  return mix(c,vec4(k,1.),smoothstep(.35,.65,shape));
}
/* how much further each bank moves when the sea of cloud rises or falls */
const vec4 LIFT=vec4(.64,.44,.80,1.1);
vec4 behind(vec4 c, vec2 p, float at, float lift, vec2 s){
  c=bank(c,p,0.,.74,.32+lift*LIFT.x,at*.09+t*.004,.10,s);
  c=mix(c,vec4(mix(wall,vec3(1.),.55),1.),.34*smoothstep(.46,.72,mist(vec2(p.x*.24+at*.05+t*.007,p.y*.7)))*smoothstep(.72,.40,p.y-lift));
  c=peaks(c,p,.43+lift*LIFT.y,at*.045+.05);
  return bank(c,p,1.,.84,.12+lift*LIFT.z,at*.22+t*.007+.7,.55,s);
}
vec4 before(vec4 c, vec2 p, float at, float lift, vec2 s){
  c=mix(c,vec4(mix(wall,vec3(1.),.62),1.),.46*smoothstep(.44,.74,mist(vec2(p.x*.20+at*.12+t*.012,p.y*.8+.4)))*smoothstep(.52,.16,p.y-lift));
  return bank(c,p,2.,.94,-.16+lift*LIFT.w,at*.42+t*.011+1.9,1.,s);
}
`;

export const SKY = BANKS + `
uniform float at; uniform float end; uniform float wind; uniform float lift;
void main(){
  vec2 uv=gl_FragCoord.xy/size; float a=size.x/size.y; vec2 p=vec2(uv.x*a,uv.y);
  vec3 deep=mix(wall,paint,.46), pale=mix(wall,vec3(1.),.62);
  vec3 c=mix(pale,deep,smoothstep(.36,1.08,uv.y+.05*sin(p.x*1.7+t*.06)));
  /* thin cloud, very high up */
  float high=mist(vec2(p.x*.16+at*.02+t*.0022,uv.y*.85+.1))*mist(vec2(p.x*.42+t*.004,uv.y*2.1));
  c=mix(c,pale,.75*smoothstep(.24,.52,high)*smoothstep(.45,.8,uv.y));
  /* the sun crosses over from the first year to today */
  float day=at/end; vec2 s=vec2(mix(.37,.88,day)*a,.785+.035*sin(day*3.1416));
  float d=distance(p,s);
  c=mix(c,mix(pale,vec3(1.),.45),.80*exp(-d*d/.05));
  c=mix(c,mix(wall,vec3(1.),.94),smoothstep(.0765,.0735,d));
  c=before(behind(vec4(c,1.),p,at,lift,s),p,at,lift,s).rgb;
  /* the air rushing by while a pack is on its way */
  float rush=clamp(abs(wind)*.55,0.,1.);
  float streak=smoothstep(.62,.80,mist(vec2(p.x*.045+at*.55,uv.y*2.6)))*smoothstep(.40,.66,mist(vec2(p.x*.10+at*.30,uv.y*.9+.3)));
  c=mix(c,vec3(1.),rush*.55*streak);
  gl_FragColor=vec4(c+grain(),1.);
}`;

/* both halves of the cloud under a pack, one above the other: what is behind
   the pack in the top half of the canvas, what is in front in the bottom */
export const NIMBUS_SIZE = [1120, 264] as const;
export const NIMBUS = COLOURS + `
float row(float n, vec2 q){ return texture2D(pic,vec2(q.x,(n+clamp(q.y,.006,.994))/4.)).r; }
void main(){
  vec2 uv=vec2(gl_FragCoord.x/size.x,1.-gl_FragCoord.y/size.y);
  float front=step(.5,uv.y); vec2 q=vec2(uv.x,fract(uv.y*2.));
  /* it billows, more at the top, and is pulled out behind when it flies */
  float up=smoothstep(1.,.25,q.y);
  q+=vec2(.0050*sin(q.y*17.+t*.9+front*2.)+.0034*sin(q.x*31.-t*.7),(.012*sin(q.x*23.+t*.8+front)+.008*sin(q.x*47.-t*1.1))*up);
  q.x-=clamp(wind,-2.,2.)*.012*(1.-q.y)*sin(q.y*9.+t*2.);
  if(q.x<0.||q.x>1.) { gl_FragColor=vec4(0.); return; }
  float shape=smoothstep(.10,.82,row(front*2.+1.,q)), tone=row(front*2.,q);
  /* thinning into mist below */
  shape*=1.-.22*smoothstep(.62,.80,q.y+.05*sin(q.x*26.+t*.5));
  vec3 k=cloud(tone*mix(.88,1.,front),1.);
  gl_FragColor=vec4(k*shape,shape);
}`;
