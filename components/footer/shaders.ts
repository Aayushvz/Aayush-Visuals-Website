/*
  What draws the lake. Places on the screen run from 0 to 1 across and down;
  `screen` is its size in css pixels. Everything above the waterline (`level`)
  is drawn on a sheet of its own first, and the water shows that sheet again,
  upside down and in motion.
*/
const HEAD = `#version 300 es
precision highp float;
uniform vec3 top,low,air,lit,shade; uniform vec2 screen; uniform float time,level;
float grain(){ return (fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/140.; }
`;

/* the grey pictures in a file, one under the other, joined four at a time */
export const JOIN = `#version 300 es
precision highp float; uniform sampler2D pic; uniform float rows,from; out vec4 o;
void main(){
  ivec2 s=textureSize(pic,0), p=ivec2(gl_FragCoord.xy); int h=s.y/int(rows), a=int(from), b=int(rows)-1;
  o=vec4(texelFetch(pic,p+ivec2(0,h*min(a,b)),0).r,texelFetch(pic,p+ivec2(0,h*min(a+1,b)),0).r,texelFetch(pic,p+ivec2(0,h*min(a+2,b)),0).r,texelFetch(pic,p+ivec2(0,h*min(a+3,b)),0).r);
}`;

export const SKY = HEAD + `
uniform sampler2D noise; uniform vec2 ball; uniform float sun,moon,stars,big; in vec2 at; out vec4 o;
vec2 dice(vec2 n){ return fract(sin(vec2(dot(n,vec2(127.1,311.7)),dot(n,vec2(269.5,183.3))))*43758.5453); }
/* one field of stars, each keeping its own time */
float field(vec2 g, float few, float big){
  vec2 n=floor(g), w=dice(n); float k=fract(w.x*91.7+w.y*37.3); if(k<few) return 0.;
  float s=length(fract(g)-.2-.6*w);
  return smoothstep(big*(.4+.6*w.y),0.,s)*(.62+.38*sin(time*(.5+w.x*1.3)+w.y*40.))*(.35+.65*w.x);
}
void main(){
  float a=screen.x/screen.y, h=clamp(at.y/level,0.,1.);
  vec3 c=mix(top,low,1.-pow(1.-h,1.45));
  vec2 d=(at-ball)*vec2(a,1.); float r=length(d), glow=sun*(1.-moon*.55);
  /* light spreads along the horizon more than it climbs */
  c=mix(c,mix(low,lit,.6),glow*.60*exp(-dot(d*vec2(.75,1.5),d*vec2(.75,1.5))/.10));
  if(stars>0.){
    vec2 g=at*vec2(a,1.); float up=smoothstep(level,level*.30,at.y);
    float s=field(g*30.,.55,.075)+field(g*58.+7.,.62,.10)*.7;
    /* and a pale band of the ones too far off to tell apart */
    float band=exp(-pow((at.y*1.1-.62+.42*(at.x-.5)*a)/.16,2.)), dust=texture(noise,g*vec2(.9,1.3)).r;
    c+=stars*up*(s*(1.+band)*vec3(.95,.94,1.)+band*dust*dust*.16*vec3(.72,.62,1.));
  }
  /* thin cloud, high up, lit from where the light is */
  vec2 q=vec2(at.x*a*.34+time*.0016,at.y*1.6), q2=q*vec2(2.7,2.2)+vec2(-time*.0011,.3), to=normalize(ball-at+.0001)*vec2(.010,.022);
  float n=texture(noise,q).r*.62+texture(noise,q2).r*.38, n2=texture(noise,q+to).r*.62+texture(noise,q2+to*2.4).r*.38;
  float w=smoothstep(.48,.80,n)*smoothstep(-.05,.16,at.y)*smoothstep(level,level*.5,at.y), side=clamp(.5+(n-n2)*5.,0.,1.);
  c=mix(c,mix(mix(top,low,.62),mix(low,lit,.75),side),w*(.30+.34*side)*(1.-.35*stars));
  /* light coming out of the sun, through what is in its way */
  float turn=atan(d.y,d.x), ray=texture(noise,vec2(turn*.48+.62,time*.0035)).r*.5+texture(noise,vec2(turn*1.05-time*.004,.4)).r*.5;
  float low_=smoothstep(level-.34,level-.04,ball.y);
  c+=lit*glow*(1.-moon)*.20*low_*smoothstep(.36,.80,ray)*exp(-r*r/.34)*smoothstep(.03,.18,r);
  /* the sun, or the moon with its grey seas */
  float size=mix(.046,.036,moon)*big, one=1.2/screen.y, disc=smoothstep(size+one,size-one,r);
  float seas=texture(noise,d*5.2+.31).r*.6+texture(noise,d*12.7+.12).r*.4;
  vec3 face=mix(mix(lit,vec3(1.),.72),mix(vec3(.98,.97,1.),vec3(.76,.76,.91),smoothstep(.36,.68,seas)),moon);
  c=mix(c,mix(vec3(1.),vec3(.80,.80,1.),moon),glow*mix(.42,.30,moon)*exp(-r*r/mix(.007,.010,moon)));
  c=mix(c,face,disc*min(1.,sun*mix(3.,2.2,moon)));
  o=vec4(c+grain(),1.);
}`;

/*
  A part of the land. The first picture says how much of it each of the three
  suns reaches, and where it is; the second how open it is to the sky and what
  it is made of. With \`plain\`, one picture with a single sun says it all.
  \`fire\` is where the camp fire is, and how bright.
*/
export const LAND = HEAD + `
uniform sampler2D pic,more; uniform vec3 from,fire; uniform float sun,far,foot,plain,dim; in vec2 uv,at; out vec4 o;
void main(){
  vec4 p=texture(pic,uv); if(p.a<.004) discard;
  vec2 m=plain>.5?p.gb:texture(more,uv).rg; float s=(plain>.5?p.r:dot(p.rgb,from))*sun, k=p.a;
  /* forest, rock, snow: how much of the light each gives back */
  float a=min(1.,m.y*2.), b=max(0.,m.y*2.-1.);
  vec3 dark=mix(mix(vec3(.19,.36,.37),vec3(.52,.47,.56),a),vec3(1.08,1.08,1.05),b), warm=mix(mix(vec3(.50,.61,.31),vec3(.84,.66,.64),a),vec3(1.02,1.,1.),b);
  vec3 c=shade*dark*mix(m.x,.25+.75*m.x,b)+lit*warm*s;
  c=c*(1.+c*.10)/(1.+c*.24)*1.13*dim;
  if(fire.z>0.){ vec2 d=(at-fire.xy)*vec2(screen.x/screen.y,1.9); c+=vec3(1.,.40,.11)*fire.z*(.22+m.x*.95)*mix(.45,.9,a)*exp(-length(d)/.075)*2.1; }
  /* and the air in between: more of it low down, where the mist lies */
  c=mix(c,air,clamp(far+foot*smoothstep(.35,1.,uv.y),0.,1.));
  o=vec4((c+grain())*k,k);
}`;

/*
  The name, in letters as high as a house that stand in the wood. Red says
  where there is a letter and green which of the two words it is in. They have
  a depth, which goes back to the right, and at night they are lit from inside.
*/
export const SIGN = HEAD + `
uniform sampler2D pic,noise; uniform vec3 from; uniform vec2 deep; uniform float sun,lamps,halo; uniform vec2 dab; in vec2 uv,at; out vec4 o;
void main(){
  vec2 p=texture(pic,uv).rg; float back=p.r, near=1.;
  for(int i=1;i<=10;i++){ float f=float(i)/10., b=texture(pic,uv-deep*f).r; if(b>back){ back=b; near=f; } }
  float word=p.r>.02?clamp(p.g/p.r,0.,1.):step(.02,texture(pic,uv-deep*near).g);
  vec3 paint=mix(vec3(1.),vec3(.73,.62,1.),word);
  /* the front catches the high light, the sides whatever comes from the right */
  vec3 front=paint*(shade*.62+lit*sun*(.50+from.y*.42+from.x*.40+from.z*.24)+air*.10);
  vec3 side=paint*mix(vec3(.80,.66,.92),vec3(1.),.3)*(shade*.62+air*.16+lit*sun*(from.z*.55+from.y*.14));
  front=min(front,vec3(1.)); 
  float up=1.-uv.y; vec3 lamp=mix(vec3(1.,.97,.93),vec3(.70,.55,1.),word)*(.92+.12*up);
  front=mix(front,lamp,lamps*.94); side=mix(side,lamp*vec3(.50,.36,.72),lamps*.85);
  float k=max(p.r,back); vec3 c=mix(side,front,k>.001?p.r/k:0.);
  /* mist lies round their feet */
  c=mix(c,air,(1.-lamps*.5)*.34*smoothstep(.55,.95,uv.y));
  o=vec4(c*k,k);
  /* what the lit ones give to the air round them */
  if(lamps>0.){ vec2 g=vec2(0.); for(int i=0;i<4;i++){ vec2 e=vec2(i<2?-1.:1.,(i&1)==0?-.6:.6); g+=textureLod(pic,uv+dab*e,halo).rg*.15+textureLod(pic,uv+dab*e.yx*2.2,halo+1.).rg*.10; } float w=g.r>.001?clamp(g.g/g.r,0.,1.):0.; o.rgb+=mix(vec3(.78,.70,1.),vec3(.52,.32,1.),w)*g.r*lamps*.62*(1.-k); }
}`;

/* a sheet of mist: thickest along its middle, torn at the top, drifting */
export const MIST = HEAD + `
uniform sampler2D noise; uniform float thick,near,seed; in vec2 uv,at; out vec4 o;
void main(){
  float a=screen.x/screen.y; vec2 q=vec2(at.x*a*.42/near+time*.0055*near+seed,at.y*1.15/near+seed*.7);
  float n=texture(noise,q).r*.6+texture(noise,q*2.3+vec2(time*.004,-time*.0015)).r*.4, edge=(n-.5)*.62;
  float k=smoothstep(0.,.62,uv.y+edge-.06)*smoothstep(1.,.55,uv.y+edge*.4)*thick*mix(.45,1.,smoothstep(.3,.7,n));
  o=vec4((mix(air,mix(lit,vec3(1.),.3),.30*smoothstep(.45,.78,n))+grain())*k,k);
}`;

/* the sheet above the water, as it is */
export const LAY = `#version 300 es
precision highp float; uniform sampler2D pic; in vec2 uv; out vec4 o;
void main(){ o=vec4(textureLod(pic,vec2(uv.x,1.-uv.y),0.).rgb,1.); }`;

/*
  The water. A point of it is a place on a flat floor that runs away to the far
  shore, so the swell and the rings are round there and flat on the screen.
  Near the shore it is a mirror; towards us one looks down into it instead.
*/
export const RINGS = 6;
export const WATER = HEAD + `
uniform sampler2D pic,noise; uniform vec2 ball; uniform vec3 fire; uniform vec2 calm; uniform vec4 rings[${RINGS}]; uniform float sun,tall; in vec2 at; out vec4 o;
void main(){
  float a=screen.x/screen.y, d=at.y-level, z=1./(d+.030); vec2 floor_=vec2((at.x-.5)*a,1.6)*z;
  float n1=texture(noise,floor_*vec2(.050,.082)+vec2(time*.010,time*.021)).r-.5, n2=texture(noise,floor_*vec2(.121,.190)+vec2(-time*.017,time*.027)+.4).r-.5;
  float n3=texture(noise,floor_*vec2(.31,.62)+vec2(time*.031,time*.052)).r-.5;
  vec2 s=vec2(n1*.7+n2,n1+n2*.8+n3*.35);
  /* rings where something touched it */
  float crest=0.;
  for(int i=0;i<${RINGS};i++){
    vec4 q=rings[i]; if(q.w<=0.) continue;
    vec2 e=floor_-q.xy; float r=length(e), f=r-q.z*1.25, w=sin(f*7.)*exp(-f*f*2.2)*q.w;
    s+=e/max(r,.05)*w*.55; crest+=w;
  }
  float up=d*.92+s.y*(.004+.15*d)+.0015, over=s.x*(.0015+.050*d);
  vec2 from=vec2(at.x+over/a,clamp(up/level,.002,.995));
  float soft=clamp(.6+d*9.,0.,4.5);
  vec3 c=textureLod(pic,from,soft).rgb*.6+textureLod(pic,from+vec2(0.,.010+.05*d),soft).rgb*.4;
  float mirror=.90*exp(-d*7.6)+.055+clamp(crest*.10+s.y*.05,-.04,.12);
  vec3 deep=shade*vec3(.105,.150,.235)*(1.-.35*smoothstep(0.,.4,d));
  /* behind the words it is stiller and deeper, so that they can be read at any hour */
  float still=smoothstep(calm.y-.09,calm.y+.03,at.y)*smoothstep(calm.x+.30,calm.x-.04,at.x);
  c=mix(deep,c*mix(vec3(1.),vec3(.90,.95,1.04),smoothstep(0.,.2,d)),clamp(mirror,0.,1.)*(1.-.44*still));
  /* the sun's own road over the water, broken up by the swell */
  float x=(at.x-ball.x)*a+s.x*.05, road=exp(-x*x/(.0016+.030*d+.05*d*d)), spark=smoothstep(.10,.34,n3+n2*.7+.10*road);
  c+=lit*road*sun*(spark*.62+.10)*exp(-d*3.4)*(1.-.88*still)*smoothstep(level*.9,level*.25,level-ball.y+.02);
  /* and what the fire lays on it, beside the bank */
  if(fire.z>0.){ vec2 e=(at-fire.xy)*vec2(a,1.); c+=vec3(1.,.42,.12)*fire.z*exp(-dot(e*vec2(1.,1.5),e*vec2(1.,1.5))/.030)*(.10+.75*smoothstep(.02,.30,n3+n2*.6)); }
  /* a thread of light where it meets the shore */
  c=mix(c,mix(air,lit,.4),.20*exp(-d*d/.000012)+.18*exp(-d/.012));
  o=vec4(c+grain(),1.);
}`;

/* how the bank darkens the water under its edge */
export const UNDER = HEAD + `
uniform sampler2D pic; in vec2 uv; out vec4 o;
void main(){ float k=textureLod(pic,uv,4.5).a*.62; o=vec4(shade*.05*k,k); }`;

/* the tent (how light the cloth is, where it is cloth): lit from inside at night */
export const TENT = HEAD + `
uniform sampler2D pic; uniform vec3 tint; uniform float sun,lamps; in vec2 uv; out vec4 o;
void main(){
  vec4 p=texture(pic,uv); float s=smoothstep(.3,.7,p.a), cloth=smoothstep(.2,.8,p.g);
  vec3 c=mix(vec3(p.r),tint*p.r*1.12,cloth)*(shade*.50+lit*.74*sun);
  /* the light stands on its floor, so the cloth is brightest low down */
  vec2 d=(uv-vec2(.52,.74))*vec2(1.5,1.); float in_=exp(-dot(d,d)/.09)*(.55+.45*p.r);
  c+=lamps*(tint*vec3(1.35,1.0,.62)*cloth*(.18+1.05*in_)+vec3(1.,.72,.36)*(1.-cloth)*p.g*1.2);
  float dark=smoothstep(1.,.3,length((uv-vec2(.60,.885))/vec2(.42,.075)))*.55;
  o=vec4(shade*.10*dark,dark)*(1.-s)+vec4(min(c,1.)*s,s);
}`;

/* the fire: two logs, tongues of flame that never repeat, and their light */
export const FIRE = HEAD + `
uniform sampler2D noise; uniform float lamps,burn; in vec2 uv; out vec4 o;
float log_(vec2 p, vec2 a, vec2 b, float r){ vec2 q=p-a,e=b-a; return length(q-e*clamp(dot(q,e)/dot(e,e),0.,1.))-r; }
void main(){
  /* from the heart of it, a flame's height being 1 */
  vec2 p=vec2((uv.x-.5)*3.2,(.80-uv.y)*2.6);
  float e=fwidth(p.x)*1.2, l=min(log_(p,vec2(-.34,-.10),vec2(.30,.06),.052),log_(p,vec2(.36,-.09),vec2(-.26,.07),.050));
  float k=smoothstep(e,-e,l); vec4 c=vec4((shade*.16+vec3(.55,.17,.04)*lamps*(.5+.5*smoothstep(-.05,.05,p.y)))*k,k);
  if(lamps>0.){
    float y=max(p.y,0.), t=time;
    float h=(.98+.24*burn)*lamps, v=(p.y+.07)/h;
    float n=texture(noise,vec2(p.x*.30+.3,p.y*.22-t*.42)).r*.6+texture(noise,vec2(p.x*.74+.7,p.y*.46-t*.80)).r*.4;
    float lean=(texture(noise,vec2(.2,p.y*.12-t*.22)).r-.5)*.70*y, w=.92*sqrt(max(v,0.))*pow(max(0.,1.-v),1.25);
    float heat=(w-abs(p.x+lean))/.21+(n-.5)*(.7+2.6*v);
    heat*=smoothstep(-.10,.06,p.y)*smoothstep(1.20,.70,v);
    vec3 f=mix(mix(vec3(.92,.17,.02),vec3(1.,.50,.09),smoothstep(.10,.60,heat)),mix(vec3(1.,.80,.36),vec3(1.,.97,.84),smoothstep(1.1,1.7,heat)),smoothstep(.55,1.15,heat));
    float all=smoothstep(.02,.42,heat);
    c=mix(c,vec4(f,1.),all*lamps); c.a=mix(c.a,c.a*.55,all*lamps);
    /* sparks */
    for(int i=0;i<4;i++){ float n=float(i), u=fract(t*.19+n*.27), q=length(p-vec2((sin(n*9.+u*5.)*.16+n*.05-.08)*(1.+u),.25+u*1.45)); c.rgb+=vec3(1.,.55,.18)*smoothstep(.030,.0,q)*(1.-u)*lamps; }
    /* and the glow it hangs in, which only adds */
    c.rgb+=vec3(1.,.38,.10)*lamps*(.75+.35*burn)*.34*exp(-dot(p-vec2(0.,.22),p-vec2(0.,.22))/.52)*smoothstep(1.6,.6,length(p-vec2(0.,.25)));
  }
  o=c;
}`;
