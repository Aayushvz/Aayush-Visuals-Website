/*
  What draws the climb: the sky, the parts of the land, and the mist between
  them. Screen places run from 0 to 1 down and across.
*/
import { BANKS } from "../journey/sky";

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
uniform sampler2D noise; uniform vec2 sun; uniform float level,glow,disc,stars; in vec2 at; out vec4 o;
void main(){
  float a=screen.x/screen.y, h=clamp(at.y/level,0.,1.);
  vec3 c=mix(top,low,1.-pow(1.-h,1.55));
  vec2 d=(at-sun)*vec2(a,1.); float r=length(d);
  /* light spreads along the horizon more than it climbs */
  c=mix(c,mix(low,lit,.6),glow*.62*exp(-dot(d*vec2(.75,1.5),d*vec2(.75,1.5))/.09));
  /* thin cloud, high up, lit from below */
  vec2 q=vec2(at.x*a*.34+time*.0016,at.y*1.5);
  vec2 q2=q*vec2(2.7,2.2)+vec2(-time*.0011,.3), to=normalize(sun-at+.0001)*vec2(.010,.022);
  float n=texture(noise,q).r*.62+texture(noise,q2).r*.38, n2=texture(noise,q+to).r*.62+texture(noise,q2+to*2.4).r*.38;
  float w=smoothstep(.47,.80,n)*smoothstep(.0,.20,at.y)*smoothstep(level,level*.45,at.y);
  /* the side towards the sun is lit, the other is in its own shade */
  float side=clamp(.5+(n-n2)*5.,0.,1.);
  c=mix(c,mix(mix(top,low,.62),mix(low,lit,.75),side),w*(.34+.30*side));
  /* light coming out of the sun, through what is in its way */
  float turn=atan(d.y,d.x), ray=texture(noise,vec2(turn*.48+.62,time*.0035)).r*.5+texture(noise,vec2(turn*1.05-time*.004,.4)).r*.5;
  c+=lit*glow*glow*.19*smoothstep(.36,.80,ray)*exp(-r*r/.34)*smoothstep(disc*.6,disc*3.6,r);
  float ball=smoothstep(disc,disc*.955,r);
  c=mix(c,vec3(1.),glow*.35*exp(-r*r/.006)); c=mix(c,mix(lit,vec3(1.),.72),ball*min(1.,glow*1.4));
  /* the first stars, each keeping its own time */
  if(stars>0.){
    vec2 g=at*vec2(a,1.)*26., n=floor(g); vec2 w=fract(sin(vec2(dot(n,vec2(127.1,311.7)),dot(n,vec2(269.5,183.3))))*43758.5453);
    float s=length(fract(g)-.2-.6*w), on=step(.70,fract(w.x*91.7+w.y*37.3));
    c+=on*stars*smoothstep(.62,.08,at.y)*(.55+.45*sin(time*(.6+w.x)+w.y*40.))*smoothstep(.045+.03*w.y,.0,s)*vec3(1.,.95,.88);
  }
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
uniform sampler2D pic; uniform float far,foot,fade,deep,cap; uniform vec3 stone; in vec2 uv,at; out vec4 o;
void main(){
  vec4 p=texture(pic,uv); float k=p.a*fade*mix(1.,smoothstep(0.,.06,uv.y),cap); if(k<.004) discard;
  /* forest, rock, snow: how much of the light each gives back */
  float a=min(1.,p.b*2.), b=max(0.,p.b*2.-1.);
  vec3 dark=mix(mix(vec3(.20,.33,.42),vec3(.50,.44,.52),a),vec3(1.08,1.08,1.05),b);
  vec3 warm=mix(mix(vec3(.62,.50,.42),stone,a),vec3(1.02,1.,1.),b);
  float open=mix(p.g,.25+.75*p.g,b);
  vec3 c=shade*dark*open+lit*warm*p.r*mix(1.,.94,b);
  /* bright things ease off instead of burning out */
  c=c*(1.+c*.10)/(1.+c*.24)*1.13;
  /* and the air in between: more of it low down, where the mist lies */
  float h=clamp(far+foot*smoothstep(.35,1.,uv.y)+deep*smoothstep(.55,1.15,at.y),0.,1.);
  c=mix(c,air,h);
  o=vec4((c+grain())*k,k);
}`;

/* what stands on the mountain: a tent (its light, and where it is cloth) */
export const TENT = HEAD + `
uniform sampler2D pic; uniform vec3 tint; uniform float fade; in vec2 uv; out vec4 o;
void main(){
  vec4 p=texture(pic,uv); float s=smoothstep(.3,.7,p.a);
  vec3 c=mix(vec3(p.r),tint*p.r*1.12,smoothstep(.2,.8,p.g)); c=c*(shade*.36+lit*.74);
  /* its shadow on the snow: right under it, and away to the right */
  float dark=max(smoothstep(1.,.3,length((uv-vec2(.71,.875))/vec2(.31,.085)))*.62,smoothstep(1.,.2,length((uv-vec2(.45,.895))/vec2(.37,.045)))*.55); vec4 k=vec4(shade*.34*dark,dark);
  o=(k*(1.-s)+vec4(c*s,s))*fade;
}`;

/* a flag on its pole. The quad is .40 wide and .46 tall, in screen heights;
   the pole stands at .05. With thrown on, only what it throws on the snow. */
export const FLAG = HEAD + `
uniform sampler2D pic; uniform vec3 tint; uniform float fade,thrown,own,row; uniform vec2 cloth; in vec2 uv; out vec4 o;
void main(){
  vec2 p=uv*vec2(.40,.46); float t=time*1.15+own*3.7;
  float one=max(fwidth(p.x),.0004);
  /* the pole, round, lit from the left, with a ball on it */
  float d=abs(p.x-.05), pole=(1.-smoothstep(.0023-one*.5,.0023+one*.6,d))*step(.018,p.y)*smoothstep(.46,.452,p.y);
  float ball=1.-smoothstep(.0052-one*.6,.0052+one*.6,length(p-vec2(.05,.015)));
  float side=clamp((p.x-.05)/.005+.5,0.,1.); vec3 wood=mix(lit*.95,shade*.42,smoothstep(.15,.95,side));
  vec4 c=vec4(wood,1.)*max(pole,ball);
  if(cloth.x>0.){
    /* the wind runs along it: long folds, shorter ones on them, all still at the pole */
    float s=(p.x-.052)/cloth.x, w=clamp(s,0.,1.), hold=pow(w,.75);
    float a1=w*7.4-t*3.4+p.y*13., a2=w*15.7-t*5.6+p.y*7.+1.3, a3=w*4.1-t*1.7;
    float y=(.0105*sin(a1)+.0042*sin(a2)+.006*sin(a3))*hold+.014*w*w;
    float v=(p.y-.030-y)/cloth.y;
    float bend=(.0105*7.4*cos(a1)+.0042*15.7*cos(a2)+.006*4.1*cos(a3))*hold;
    float len=.985-.022*sin(v*7.+t*3.1)*smoothstep(.0,1.,abs(bend)*8.);
    float ex=one/cloth.x, ey=one/cloth.y;
    float k=smoothstep(-ex,ex,s)*smoothstep(len+ex,len-ex,s)*smoothstep(-ey,ey,v)*smoothstep(1.+ey,1.-ey,v);
    if(k>0.){
      float light=clamp(.70+bend*3.6,0.,1.32), thin=smoothstep(-.02,-.10,bend);
      vec3 f=tint*(shade*.50*(1.1-light*.4)+lit*.86*light);
      /* the sun comes a little way through the cloth on the far side of a fold */
      f+=tint*tint*lit*.30*thin;
      vec2 q=vec2(s/len+bend*.05,v);
      float ink=texture(pic,vec2(clamp(q.x,.003,.997),(row+clamp(q.y,.01,.99))/6.)).r;
      f=mix(f,(shade*.40+lit*.92*light)*vec3(1.02,.99,.93),smoothstep(.25,.75,ink));
      /* its weave, a hem all round, and where it is laced to the pole */
      f*=1.-.035*sin(p.x*2300.)*sin(p.y*2300.);
      float hem=min(min(v,1.-v)*cloth.y,(len-s)*cloth.x); f*=1.-.16*smoothstep(.0052,.0042,hem)*smoothstep(.0026,.0036,hem);
      f*=1.-.30*smoothstep(.05,0.,s);
      f=f*(1.+f*.10)/(1.+f*.22)*1.12;
      c=mix(c,vec4(f,1.),k);
    }
  }
  if(thrown>.5){
    /* its shadow lies away to the right: the pole, and the cloth at the end of it */
    float y=uv.y-.06-uv.x*.52, wave=.05*sin(uv.x*17.-t*3.4)*smoothstep(.5,1.,uv.x);
    float line=smoothstep(.035,.012,abs(y))*smoothstep(1.,.9,uv.x), flag=cloth.x>0.?smoothstep(.50,.58,uv.x)*smoothstep(1.,.93,uv.x)*smoothstep(-.03,.02,y+wave)*smoothstep(.36,.26,y+wave):0.;
    c=vec4(shade*.30,1.)*max(line*.55,flag*.42);
  }
  o=c*fade;
}`;

/* the scarf of whoever stands on the summit: wound round the neck, and two
   ends of it in the wind. The quad is .60 by .20 of a metre, the neck .10 in. */
export const SCARF = HEAD + `
uniform vec3 tint; uniform float fade; in vec2 uv; out vec4 o;
void main(){
  vec4 c=vec4(0.); float one=fwidth(uv.y)*1.2;
  for(int i=0;i<2;i++){
    float f=float(i), s=(uv.x-.27)/(.73-f*.17), t=time*(1.+f*.13)+f*1.9, w=clamp(s,0.,1.);
    float a1=w*6.2-t*4.4, a2=w*12.-t*6.9, hold=pow(w,.8);
    float y=.50+f*.05+(.13*sin(a1)+.05*sin(a2))*hold-.10*w*(1.-f*2.2);
    float bend=(.13*6.2*cos(a1)+.05*12.*cos(a2))*hold, half_=.115+.045*w;
    float k=smoothstep(half_+one,half_-one,abs(uv.y-y))*smoothstep(1.,.985,s+.02*sin(uv.y*70.))*step(0.,s);
    float light=clamp(.62+bend*.55,.10,1.2);
    vec3 v=tint*(shade*.55+lit*light)+tint*tint*lit*.25*smoothstep(0.,-.8,bend);
    c=mix(c,vec4(v*(1.-.10*step(.5,fract(w*9.))*step(.78,w)),1.),k);
  }
  /* the part round the neck, in its folds */
  vec2 q=vec2((uv.x-.168)*3.,uv.y-.50-.06*(uv.x-.168)*3.); float d=length(vec2(max(abs(q.x)-.27,0.),q.y))-.17;
  float folds=.5+.5*sin(q.y*30.+q.x*9.+1.2*sin(q.x*7.));
  c=mix(c,vec4(tint*(shade*.62+lit*(.16+.30*folds+.75*smoothstep(-.05,.45,q.x)*smoothstep(.2,-.15,q.y))),1.),smoothstep(one,-one,d));
  o=c*fade;
}`;

/* footprints: from one camp to the next, as far as we have come */
export const FEET_AT = `#version 300 es
layout(location=0) in vec4 step_; uniform vec4 place; uniform vec2 screen; uniform float walked,dot_; out float on; out vec2 way;
void main(){
  vec2 p=vec2(place.x+step_.x*place.z,place.y-step_.y*place.w); on=smoothstep(walked+.4,walked-.4,step_.w); way=vec2(cos(step_.z),sin(step_.z));
  gl_Position=vec4(p.x*2.-1.,1.-p.y*2.,0.,1.); gl_PointSize=dot_;
}`;
export const FEET = `#version 300 es
precision highp float; uniform vec3 shade,lit; in float on; in vec2 way; out vec4 o;
void main(){
  vec2 p=(gl_PointCoord-.5)*2.; p.y=-p.y; vec2 q=vec2(dot(p,way),dot(p,vec2(-way.y,way.x))*1.9);
  float k=smoothstep(.95,.55,length(q))*on, edge=smoothstep(.95,.55,length(q-vec2(-.1,-.35)))*(1.-smoothstep(.95,.55,length(q)))*on;
  o=vec4(shade*.42,1.)*k*.74+vec4(lit,1.)*edge*.5;
}`;

/* the sea of cloud round the summit, the same one the journey flies over:
   first what is behind the rock, then what is in front of it */
export const SEA = HEAD.replace("float time;", "float t;") + `
uniform vec3 gold; uniform float slide,lift,front,fade; uniform vec2 sun; in vec2 at; out vec4 o;
#define SUNLIT gold
#define texture2D texture
` + BANKS + `
void main(){
  vec2 p=vec2(at.x*screen.x/screen.y,1.-at.y);
  if(front>1.5){
    /* right through them: bank after bank going past the lens. A bank that
       another one hides is not worth its samples. */
    vec4 c=vec4(0.);
    for(int i=0;i<4;i++){
      float f=float(i), foot=lift-f*.46;
      if(foot<-1.||p.y<foot-.40&&i<3) continue;
      c=bank(c,p,mod(f+2.,3.),.92,foot,slide*(.34+f*.05)+t*.011+f*1.37,.62+f*.12,sun);
    }
    o=c*fade; return;
  }
  vec4 c=front>.5?before(vec4(0.),p,slide,lift,sun):behind(vec4(0.),p,slide,lift,sun);
  o=c*fade;
}`;

/* a sheet that was drawn smaller, laid over the frame, with the grain that
   keeps slow colours from showing in steps */
export const LAY = `#version 300 es
precision highp float; uniform sampler2D pic; in vec2 at; out vec4 o;` + GRAIN + `
void main(){ vec4 c=texture(pic,vec2(at.x,1.-at.y)); if(c.a<.002) discard; o=vec4(c.rgb+grain()*c.a,c.a); }`;

/* one flat colour coming up from below */
export const FLOOR = `#version 300 es
precision highp float; uniform vec3 ink; uniform float from,to; in vec2 at; out vec4 o;
void main(){ float k=smoothstep(from,to,at.y); o=vec4(ink*k,k); }`;

/* a sheet of mist: thickest along its middle, torn at the top, drifting */
export const MIST = HEAD + GRAIN + `
uniform sampler2D noise; uniform float thick,near,seed,full,flat_; in vec2 uv,at; out vec4 o;
void main(){
  float a=screen.x/screen.y; vec2 q=vec2(at.x*a*.42/near+time*.0055*near+seed,at.y*1.15/near+seed*.7);
  float n=texture(noise,q).r*.6+texture(noise,q*2.3+vec2(time*.004,-time*.0015)).r*.4;
  float edge=(n-.5)*.62;
  float k=smoothstep(0.,.62,uv.y+edge*(1.-full*.4)-.06)*(full>.5?1.:smoothstep(1.,.55,uv.y+edge*.4));
  k*=thick*(full>.5?1.:mix(.45,1.,smoothstep(.3,.7,n)));
  vec3 c=mix(air,mix(lit,vec3(1.),.3),.30*smoothstep(.45,.78,n)*(1.-full*smoothstep(.25,.75,uv.y)));
  c=mix(c,air,flat_); k=mix(k,1.,flat_);
  o=vec4((c+grain()*(1.-full))*k,k);
}`;

/* the four grey pictures of one part, one under the other, joined into one */
export const JOIN = `#version 300 es
precision highp float; uniform sampler2D pic; in vec2 uv; out vec4 o;
void main(){
  ivec2 s=textureSize(pic,0); ivec2 p=ivec2(gl_FragCoord.xy); int h=s.y/4;
  o=vec4(texelFetch(pic,p,0).r,texelFetch(pic,p+ivec2(0,h),0).r,texelFetch(pic,p+ivec2(0,h*2),0).r,texelFetch(pic,p+ivec2(0,h*3),0).r);
}`;
