/*
  What draws the climb: the sky, the parts of the land, and the mist between
  them. Screen places run from 0 to 1 down and across.
*/
const HEAD = `#version 300 es
precision highp float;
uniform vec3 top,low,air,lit,shade; uniform vec2 screen; uniform float time;
`;
const GRAIN = `
float grain(){ return (fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/140.; }
`;

/* a rectangle: middle x, top y, width, height, in shares of the screen */
export const PLACE = `#version 300 es
uniform vec4 rect; out vec2 uv; out vec2 at;
void main(){ vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1); uv=c; at=vec2(rect.x+(c.x-.5)*rect.z,rect.y+c.y*rect.w); gl_Position=vec4(at.x*2.-1.,1.-at.y*2.,0.,1.); }`;

export const SKY = HEAD + GRAIN + `
uniform sampler2D noise; uniform vec2 sun; uniform float level,glow; in vec2 at; out vec4 o;
void main(){
  float a=screen.x/screen.y, h=clamp(at.y/level,0.,1.);
  vec3 c=mix(top,low,1.-pow(1.-h,1.55));
  vec2 d=(at-sun)*vec2(a,1.); float r=length(d);
  /* light spreads along the horizon more than it climbs */
  c=mix(c,mix(low,lit,.6),glow*.62*exp(-dot(d*vec2(.75,1.5),d*vec2(.75,1.5))/.09));
  /* thin cloud, high up, lit from below */
  vec2 q=vec2(at.x*a*.34+time*.0016,at.y*1.5);
  float n=texture(noise,q).r*.62+texture(noise,q*vec2(2.7,2.2)+vec2(-time*.0011,.3)).r*.38;
  float w=smoothstep(.50,.80,n)*smoothstep(.02,.22,at.y)*smoothstep(level,level*.45,at.y);
  c=mix(c,mix(low,lit,.45),w*.42);
  float disc=smoothstep(.052,.0495,r);
  c=mix(c,vec3(1.),glow*.35*exp(-r*r/.006)); c=mix(c,mix(lit,vec3(1.),.72),disc*glow);
  /* and under the horizon, the floor of the valley in its haze */
  c=mix(c,mix(air,shade,.34),smoothstep(level+.06,level+.14,at.y));
  o=vec4(c+grain(),1.);
}`;

/* the name: a picture of the word, warm where the sunrise reaches it */
export const NAME = HEAD + GRAIN + `
uniform sampler2D pic,noise; uniform vec2 sun; uniform float fade; in vec2 uv,at; out vec4 o;
void main(){
  float m=texture(pic,uv).r; if(m<.004) discard;
  float a=screen.x/screen.y; vec2 d=(at-sun)*vec2(a,1.);
  vec3 c=mix(mix(top,vec3(1.),.80),mix(lit,vec3(1.),.62),smoothstep(.12,.74,uv.y));
  c=mix(c,vec3(1.),.55*exp(-dot(d,d)/.07));
  /* it stands in the air, so some of the air is in front of it */
  float n=texture(noise,vec2(at.x*a*.30-time*.002,at.y*.9+.2)).r;
  float k=m*fade*(1.-.34*smoothstep(.52,.82,n));
  o=vec4((c+grain())*k,k);
}`;

/* a part of the land. The picture says how much sun, how much sky, what it
   is made of and where it is; the hour says what colour that is. */
export const LAND = HEAD + GRAIN + `
uniform sampler2D pic; uniform float far,foot,fade; in vec2 uv,at; out vec4 o;
void main(){
  vec4 p=texture(pic,uv); float k=p.a*fade; if(k<.004) discard;
  /* forest, rock, snow: how much of the light each gives back */
  float a=min(1.,p.b*2.), b=max(0.,p.b*2.-1.);
  vec3 dark=mix(mix(vec3(.20,.33,.42),vec3(.50,.44,.52),a),vec3(1.08,1.08,1.05),b);
  vec3 warm=mix(mix(vec3(.62,.50,.42),vec3(.86,.60,.60),a),vec3(1.02,1.,1.),b);
  float open=mix(p.g,.25+.75*p.g,b);
  vec3 c=shade*dark*open+lit*warm*p.r*mix(1.,.94,b);
  /* bright things ease off instead of burning out */
  c=c*(1.+c*.10)/(1.+c*.24)*1.13;
  /* and the air in between: more of it low down, where the mist lies */
  float h=clamp(far+foot*smoothstep(.35,1.,uv.y),0.,1.);
  c=mix(c,air,h);
  o=vec4((c+grain())*k,k);
}`;

/* a sheet of mist: thickest along its middle, torn at the top, drifting */
export const MIST = HEAD + GRAIN + `
uniform sampler2D noise; uniform float thick,near,seed,full; in vec2 uv,at; out vec4 o;
void main(){
  float a=screen.x/screen.y; vec2 q=vec2(at.x*a*.42/near+time*.0055*near+seed,at.y*1.15/near+seed*.7);
  float n=texture(noise,q).r*.6+texture(noise,q*2.3+vec2(time*.004,-time*.0015)).r*.4;
  float edge=(n-.5)*.62;
  float k=smoothstep(0.,.62,uv.y+edge*(1.-full*.4)-.06)*(full>.5?1.:smoothstep(1.,.55,uv.y+edge*.4));
  k*=thick*(full>.5?1.:mix(.45,1.,smoothstep(.3,.7,n)));
  vec3 c=mix(air,mix(lit,vec3(1.),.3),.30*smoothstep(.45,.78,n)*(1.-full*smoothstep(.25,.75,uv.y)));
  o=vec4((c+grain()*(1.-full))*k,k);
}`;

/* the four grey pictures of one part, one under the other, joined into one */
export const JOIN = `#version 300 es
precision highp float; uniform sampler2D pic; in vec2 uv; out vec4 o;
void main(){
  ivec2 s=textureSize(pic,0); ivec2 p=ivec2(gl_FragCoord.xy); int h=s.y/4;
  o=vec4(texelFetch(pic,p,0).r,texelFetch(pic,p+ivec2(0,h),0).r,texelFetch(pic,p+ivec2(0,h*2),0).r,texelFetch(pic,p+ivec2(0,h*3),0).r);
}`;
