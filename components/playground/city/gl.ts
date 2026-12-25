/*
  Drawing the city.

  1  the scene, at the size it was sculpted: colour and sunlight into one
     picture, which way each surface faces, its glow and its height in another
  2  light: sky, sun and moon, then every lamp as a soft ball that knows
     which way walls and faces are turned
  3  the two together, with water, wet streets that mirror the neon, and bloom
  4  scaled up to the screen, moving by fractions of an art pixel so it glides
*/

const QUAD = `#version 300 es
const vec2 P[4]=vec2[4](vec2(0,0),vec2(1,0),vec2(0,1),vec2(1,1));out vec2 q;
void main(){q=P[gl_VertexID];gl_Position=vec4(q*2.-1.,0,1);}`;

const HEAD = `#version 300 es
precision highp float;precision highp int;precision highp sampler2D;
const vec3 GLOW[8]=vec3[8](vec3(1.,.79,.46),vec3(1.,.31,.66),vec3(.3,.88,1.),vec3(.4,1.,.58),vec3(1.,.64,.24),vec3(1.,.26,.24),vec3(1.,.97,.9),vec3(.68,.42,1.));
`;

/* y runs down the screen everywhere; flipped once, at the very end */
const GROUND = `${HEAD}
uniform sampler2D ground,info;uniform vec2 cam,view;uniform float time;
in vec2 q;layout(location=0) out vec4 a;layout(location=1) out vec4 b;
float w(vec2 p){return sin(p.x*.11+time*.9+sin(p.y*.07+time*.5)*2.)*sin(p.y*.21-time*.7+sin(p.x*.05)*2.);}
void main(){
  vec2 p=floor(cam+q*view);vec2 s=vec2(textureSize(ground,0));
  if(p.x<0.||p.y<0.||p.x>=s.x||p.y>=s.y){a=vec4(.05,.06,.1,0);b=vec4(.5,.5,0,0);return;}
  vec4 i=texelFetch(info,ivec2(p)/2,0);
  float sun=1.-i.r;vec3 n=vec3(0,0,1);float f=0.;
  vec3 c;
  if(i.g>.7){
    vec2 r=vec2(sin(p.y*.35+time*1.6),0.)*1.4;
    c=texelFetch(ground,ivec2(clamp(p+floor(r+.5),vec2(0),s-1.)),0).rgb;
    float k=w(p)+w(p*1.7+40.);
    if(k>1.05)c=mix(c,vec3(.86,1.,1.),.42);else if(k>.8)c*=1.08;
    n=vec3(cos(p.x*.11+time)*.18,sin(p.y*.21-time)*.22,0);f=1.;
  }else{c=texelFetch(ground,ivec2(p),0).rgb;f=i.g>.3?.99608:0.;}
  a=vec4(c,sun);b=vec4(n.xy*.5+.5,.25,f);
}`;

const SPRITE_V = `#version 300 es
layout(location=0) in vec4 rect;layout(location=1) in vec4 uv;layout(location=2) in vec4 k;layout(location=3) in vec4 tint;
uniform vec2 cam,view;uniform float time;uniform int shade;uniform vec2 slant;uniform float ss;
const vec2 P[4]=vec2[4](vec2(0,0),vec2(1,0),vec2(0,1),vec2(1,1));
out vec2 t;flat out vec4 kk;flat out vec4 tt;out float wy;
void main(){
  vec2 c=P[gl_VertexID];int f=int(k.w);
  vec2 w=rect.xy+c*rect.zw;
  if(k.y!=0.){vec2 o=rect.xy+rect.zw*.5,d=(c-.5)*rect.zw;float s=sin(k.y),e=cos(k.y);w=o+vec2(d.x*e-d.y*s,d.x*s+d.y*e);}
  else w=floor(w*ss+.5)/ss;
  if((f&4)!=0)w.x+=(1.-c.y)*(1.-c.y)*(sin(time*1.3+rect.x*.05)+sin(time*2.1+rect.x*.11)*.5)*rect.w*.018;
  wy=w.y;
  if(shade==1){float z=k.x-w.y;w=vec2(w.x+z*slant.x,k.x+z*slant.y);}
  t=vec2((f&1)!=0?uv.x+uv.z-c.x*uv.z:uv.x+c.x*uv.z,uv.y+c.y*uv.w);
  kk=k;tt=tint;
  gl_Position=vec4((w-cam)/view*2.-1.,0,1);
}`;

const SPRITE_F = `${HEAD}
uniform sampler2D atlas,surf;uniform int shade;
in vec2 t;flat in vec4 kk;flat in vec4 tt;in float wy;
layout(location=0) out vec4 a;layout(location=1) out vec4 b;
const float D[16]=float[16](0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.);
void main(){
  int f=int(kk.w);ivec2 p=ivec2(gl_FragCoord.xy);
  /* the soft dark under a pair of feet, blended straight onto the ground */
  if((f&16)!=0){a=vec4(0,0,0,kk.z*smoothstep(1.,.35,length(t)));b=vec4(0);return;}
  if(kk.z<1.&&kk.z<=(D[(p.x&3)+(p.y&3)*4]+.5)/16.)discard;
  if((f&2)!=0){
    /* a spark, a petal, a bulb: a flat fleck of colour, glowing by tint.a */
    a=vec4(tt.rgb,1.);b=vec4(.5,1.,tt.a>=0.?(128.+floor(tt.a/16.)*16.+mod(tt.a,16.))/255.:.25,clamp((kk.x-wy)/2.,0.,253.)/255.);return;
  }
  ivec2 i=ivec2(floor(t));vec4 c=texelFetch(atlas,i,0);if(c.a<.5)discard;
  if(shade==1){a=vec4(0);b=vec4(0);return;}
  vec4 s=texelFetch(surf,i,0);float x=s.r;if((f&1)!=0)x=1.-x;
  int g=int(s.b*255.+.5);
  a=vec4(mix(c.rgb,tt.rgb,tt.a),g>=64?1.:0.);
  b=vec4(x,s.g,s.b,clamp((kk.x-wy)/2.,0.,253.)/255.);
}`;

const SKY = `${HEAD}
uniform sampler2D A,B;uniform vec2 cam,view;uniform float night,time;
in vec2 q;out vec4 o;
void main(){
  ivec2 i=ivec2(gl_FragCoord.xy);vec4 a=texelFetch(A,i,0),b=texelFetch(B,i,0);
  vec3 n;n.xy=b.xy*2.-1.;if(b.w>.99)n.xy=vec2(0);n.z=sqrt(max(0.,1.-dot(n.xy,n.xy)));n=normalize(n);
  float dusk=1.-abs(night*2.-1.);dusk*=dusk;
  vec3 amb=mix(mix(vec3(.57,.62,.73),vec3(.215,.25,.5),night),vec3(.62,.45,.58),dusk*.75);
  vec3 sun=mix(mix(vec3(.79,.69,.53),vec3(.12,.16,.31),night),vec3(1.05,.46,.2),dusk*.8);
  float l=max(0.,dot(n,normalize(vec3(-.62,.34,.7))));
  vec2 p=cam+q*view;
  float cl=sin(p.x*.004+time*.05)+sin(p.y*.006-time*.035+p.x*.002)+sin((p.x+p.y)*.0031+time*.028);
  float cloud=1.-.3*smoothstep(1.,1.7,cl)*(1.-night);
  o=vec4(amb*(.88+.2*n.z)+sun*l*a.a*cloud*1.06,1);
}`;

const LAMP_V = `#version 300 es
layout(location=0) in vec4 l;layout(location=1) in vec4 c;
uniform vec2 cam,view;
const vec2 P[4]=vec2[4](vec2(-1,-1),vec2(1,-1),vec2(-1,1),vec2(1,1));
flat out vec4 L;flat out vec3 C;out vec2 w;
void main(){vec2 p=P[gl_VertexID];w=l.xy+vec2(p.x*l.w,p.y<0.?-l.w-l.z:l.w);L=l;C=c.rgb;gl_Position=vec4((w-cam)/view*2.-1.,0,1);}`;

const LAMP_F = `${HEAD}
uniform sampler2D B;flat in vec4 L;flat in vec3 C;in vec2 w;out vec4 o;
void main(){
  vec4 b=texelFetch(B,ivec2(gl_FragCoord.xy),0);
  float z=b.w>.99?0.:b.w*510.;
  vec3 n;n.xy=b.xy*2.-1.;if(b.w>.99)n.xy=vec2(0);n.z=sqrt(max(0.,1.-dot(n.xy,n.xy)));
  vec3 d=vec3(L.x-w.x,(L.y-(w.y+z))*1.15,L.z-z);float r=length(d);
  float t=max(0.,1.-r/L.w);if(t<=0.)discard;
  o=vec4(C*t*t*(.28+.95*max(0.,dot(n,d/r))),1);
}`;

const MIX = `${HEAD}
uniform sampler2D A,B,L;uniform vec2 view,cam;uniform float night,time,ss;
in vec2 q;layout(location=0) out vec4 o;layout(location=1) out vec4 e;
vec3 glowOf(float v,out float k){int g=int(v*255.+.5);k=0.;if(g<128)return vec3(0);k=float(g&15)/15.;return GLOW[(g>>4)&7];}
vec3 lit(ivec2 i,out vec3 em){
  vec4 a=texelFetch(A,i,0),b=texelFetch(B,i,0);float k;vec3 g=glowOf(b.z,k);
  float on=mix(.22,1.,night);
  vec3 c=a.rgb*texelFetch(L,i,0).rgb*(1.-k*.55*night);
  em=g*k*on*(.35+.65*max(a.r,max(a.g,a.b)));
  return c+em*mix(.5,.95,night);
}
void main(){
  ivec2 i=ivec2(gl_FragCoord.xy),size=textureSize(B,0);vec4 b=texelFetch(B,i,0);vec3 em;vec3 c=lit(i,em);
  float shine=b.w>.998?1.:b.w>.99?.8:0.;
  if(shine>0.){
    /* look up the picture for something standing just behind this spot */
    float wob=sin(q.y*view.y*.9+time*2.4)*(shine>.9?1.6:.8);
    for(int s=3;s<92;s+=3){
      ivec2 p=i+ivec2(vec2(floor(wob*(1.+float(s)*.02)),-float(s))*ss);if(p.y<0||p.x<0||p.x>=size.x)break;
      float z=texelFetch(B,p,0).w;if(z>.99)continue;z*=510.;
      if(z>1.&&abs(z*2.-float(s))<4.){vec3 m;vec3 r=lit(p,m);float f=1.-float(s)/92.;c=mix(c,shine>.9?r*.8:c+r*.5+m*.5,f*mix(.34,.72,night));em+=m*f*.25;break;}
    }
  }
  o=vec4(c,1);e=vec4(em+max(vec3(0),c-1.)*.5,1);
}`;

const BLUR = `${HEAD}
uniform sampler2D T;uniform vec2 d;in vec2 q;out vec4 o;
void main(){vec3 c=texture(T,q).rgb*.227;
c+=(texture(T,q+d*1.385).rgb+texture(T,q-d*1.385).rgb)*.316;
c+=(texture(T,q+d*3.231).rgb+texture(T,q-d*3.231).rgb)*.0703;o=vec4(c,1);}`;

const SHOW = `${HEAD}
uniform sampler2D T,G,G2;uniform vec2 view,screen,off;uniform float scale,night,iris,ss;uniform vec2 eye;
in vec2 q;out vec4 o;
void main(){
  vec2 s=vec2(gl_FragCoord.x,screen.y-gl_FragCoord.y);
  vec2 p=s/scale+off;
  vec3 c=texelFetch(T,ivec2(clamp(p*ss,vec2(0),view*ss-1.)),0).rgb;
  vec2 u=p/view;
  c+=(texture(G,u).rgb*.55+texture(G2,u).rgb*.8)*mix(.35,1.,night);
  float v=length((s/screen-.5)*vec2(.95,1.05));
  c*=1.-smoothstep(.42,.9,v)*mix(.16,.42,night);
  c=c/(1.+max(vec3(0),c-.86)*.62);
  if(iris<1.){float r=length(s-eye)/length(screen);float a=smoothstep(iris*1.05,iris*1.05-.006,r);c=mix(vec3(.035,.04,.085),c,iris<=0.?0.:a);}
  o=vec4(c,1);
}`;

export const FLIP = 1;
export const SPARK = 2;
export const SWAY = 4;
const FLOATS = 16;
const MAX = 2600;
const LAMPS = 160;

type Tex = { t: WebGLTexture; w: number; h: number };
type Prog = { p: WebGLProgram; u: Record<string, WebGLUniformLocation | null> };

export class CityGL {
  gl: WebGL2RenderingContext;
  view = { w: 0, h: 0 };
  scale = 2;
  /** how finely an art pixel is drawn: things can move by 1/fine of one */
  fine = 2;
  /** one row per sprite, in painting order */
  buf = new Float32Array(MAX * FLOATS);
  n = 0;
  lamps = new Float32Array(LAMPS * 8);
  nl = 0;
  private progs!: Record<"ground" | "sprite" | "sky" | "lamp" | "mix" | "blur" | "show", Prog>;
  private img: Record<string, Tex> = {};
  private vbo!: WebGLBuffer;
  private lbo!: WebGLBuffer;
  private vao!: WebGLVertexArrayObject;
  private lao!: WebGLVertexArrayObject;
  private none!: WebGLVertexArrayObject;
  private fb: Record<string, { f: WebGLFramebuffer; t: WebGLTexture[]; w: number; h: number }> = {};
  private float = false;

  static ok() {
    try {
      return !!document.createElement("canvas").getContext("webgl2");
    } catch {
      return false;
    }
  }

  constructor(public canvas: HTMLCanvasElement) {
    const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: "high-performance" });
    if (!gl) throw new Error("no webgl2");
    this.gl = gl;
    this.setup();
  }

  /** everything that is lost when the browser takes the context away */
  setup() {
    const gl = this.gl;
    this.fb = {};
    this.float = !!(gl.getExtension("EXT_color_buffer_float") || gl.getExtension("EXT_color_buffer_half_float"));
    const make = (vs: string, fs: string): Prog => {
      const p = gl.createProgram()!;
      for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as const) {
        const s = gl.createShader(type)!;
        gl.shaderSource(s, src);
        gl.compileShader(s);
        gl.attachShader(p, s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s) ?? "shader");
      }
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p) ?? "link");
      const u: Prog["u"] = {};
      const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) ?? 0;
      for (let i = 0; i < n; i++) {
        const name = gl.getActiveUniform(p, i)!.name;
        u[name] = gl.getUniformLocation(p, name);
      }
      return { p, u };
    };
    this.progs = {
      ground: make(QUAD, GROUND), sprite: make(SPRITE_V, SPRITE_F), sky: make(QUAD, SKY),
      lamp: make(LAMP_V, LAMP_F), mix: make(QUAD, MIX), blur: make(QUAD, BLUR), show: make(QUAD, SHOW),
    };
    this.none = gl.createVertexArray()!;
    this.vao = gl.createVertexArray()!;
    this.vbo = gl.createBuffer()!;
    gl.bindVertexArray(this.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.vbo);
    gl.bufferData(gl.ARRAY_BUFFER, this.buf.byteLength, gl.DYNAMIC_DRAW);
    for (let i = 0; i < 4; i++) {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, 4, gl.FLOAT, false, FLOATS * 4, i * 16);
      gl.vertexAttribDivisor(i, 1);
    }
    this.lao = gl.createVertexArray()!;
    this.lbo = gl.createBuffer()!;
    gl.bindVertexArray(this.lao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.lbo);
    gl.bufferData(gl.ARRAY_BUFFER, this.lamps.byteLength, gl.DYNAMIC_DRAW);
    for (let i = 0; i < 2; i++) {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, i * 16);
      gl.vertexAttribDivisor(i, 1);
    }
    gl.bindVertexArray(null);
  }

  texture(name: string, src: TexImageSource & { width: number; height: number }) {
    const gl = this.gl;
    const t = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, src);
    this.nearest();
    this.img[name] = { t, w: src.width, h: src.height };
  }
  private nearest(linear = false) {
    const gl = this.gl;
    const f = linear ? gl.LINEAR : gl.NEAREST;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, f);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, f);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }

  private target(name: string, w: number, h: number, kinds: ("byte" | "light" | "soft")[]) {
    const gl = this.gl;
    const old = this.fb[name];
    if (old && old.w === w && old.h === h) return old;
    if (old) { old.t.forEach((t) => gl.deleteTexture(t)); gl.deleteFramebuffer(old.f); }
    const f = gl.createFramebuffer()!;
    gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    const t = kinds.map((k, i) => {
      const t = gl.createTexture()!;
      gl.bindTexture(gl.TEXTURE_2D, t);
      if (k !== "byte" && this.float) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
      else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      this.nearest(k === "soft" );
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t, 0);
      return t;
    });
    gl.drawBuffers(kinds.map((_, i) => gl.COLOR_ATTACHMENT0 + i));
    return (this.fb[name] = { f, t, w, h });
  }

  /** fit the canvas to its box; returns how many art pixels are in view */
  resize(cssW: number, cssH: number, dpr: number) {
    const w = Math.max(1, Math.round(cssW * dpr));
    const h = Math.max(1, Math.round(cssH * dpr));
    if (this.canvas.width !== w) this.canvas.width = w;
    if (this.canvas.height !== h) this.canvas.height = h;
    /* about 450 art pixels tall on a wide screen, 340 across on a tall one */
    this.scale = Math.max(1, Math.round(w > h ? Math.min(h / 450, w / 640) : w / 340));
    this.fine = Math.min(this.scale, 2);
    this.view = { w: Math.ceil(w / this.scale) + 2, h: Math.ceil(h / this.scale) + 2 };
  }

  sprite(x: number, y: number, w: number, h: number, u: number, v: number, base: number, alpha: number, flags: number, r = 0, g = 0, b = 0, a = 0, uw = w, vh = h, turn = 0) {
    if (this.n >= MAX) return;
    const o = this.n++ * FLOATS;
    const d = this.buf;
    d[o] = x; d[o + 1] = y; d[o + 2] = w; d[o + 3] = h;
    d[o + 4] = u; d[o + 5] = v; d[o + 6] = uw; d[o + 7] = vh;
    d[o + 8] = base; d[o + 9] = turn; d[o + 10] = alpha; d[o + 11] = flags;
    d[o + 12] = r; d[o + 13] = g; d[o + 14] = b; d[o + 15] = a;
  }
  lamp(x: number, y: number, z: number, radius: number, r: number, g: number, b: number) {
    if (this.nl >= LAMPS) return;
    this.lamps.set([x, y, z, radius, r, g, b, 0], this.nl++ * 8);
  }

  private use(p: Prog, tex: Record<string, WebGLTexture>, set: Record<string, number | number[]>) {
    const gl = this.gl;
    gl.useProgram(p.p);
    let i = 0;
    for (const k in tex) {
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, tex[k]);
      gl.uniform1i(p.u[k] ?? null, i++);
    }
    for (const k in set) {
      const v = set[k];
      if (typeof v === "number") gl.uniform1f(p.u[k] ?? null, v);
      else gl.uniform2f(p.u[k] ?? null, v[0], v[1]);
    }
  }

  /**
   * shadows: how many of the sprites, from the start of the buffer, throw one.
   * They are drawn first as shadows only, then the dark under everybody's feet,
   * then everything after that is drawn.
   */
  draw(o: { x: number; y: number; time: number; night: number; shadows: number; feet: number; iris: number; eye: [number, number] }) {
    const gl = this.gl;
    const ss = this.fine;
    const view = [this.view.w, this.view.h];
    const w = view[0] * ss;
    const h = view[1] * ss;
    if (gl.isContextLost() || !this.img.ground || w < 4) return;
    const cx = Math.floor(o.x * ss) / ss;
    const cy = Math.floor(o.y * ss) / ss;
    const cam = [cx, cy];
    const I = this.img;

    const scene = this.target("scene", w, h, ["byte", "byte"]);
    gl.bindFramebuffer(gl.FRAMEBUFFER, scene.f);
    gl.viewport(0, 0, w, h);
    gl.disable(gl.BLEND);
    gl.bindVertexArray(this.none);
    this.use(this.progs.ground, { ground: I.ground.t, info: I.info.t }, { cam, view, time: o.time });
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    gl.bindVertexArray(this.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.vbo);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.buf, 0, this.n * FLOATS);
    const sp = this.progs.sprite;
    this.use(sp, { atlas: I.sprites.t, surf: I.surfaces.t }, { cam, view, time: o.time, ss, slant: [0.62, -0.34] });
    if (o.shadows && o.night < 0.7) {
      gl.uniform1i(sp.u.shade, 1);
      gl.colorMask(false, false, false, true);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, o.shadows);
      gl.colorMask(true, true, true, true);
    }
    gl.uniform1i(sp.u.shade, 0);
    const from = (k: number) => { for (let i = 0; i < 4; i++) gl.vertexAttribPointer(i, 4, gl.FLOAT, false, FLOATS * 4, k * FLOATS * 4 + i * 16); };
    if (o.feet) {
      from(o.shadows);
      gl.enable(gl.BLEND);
      gl.blendFuncSeparate(gl.ZERO, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE);
      gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.NONE]);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, o.feet);
      gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
      gl.disable(gl.BLEND);
    }
    /* the rest, skipping the shadow casters: they are in the list again, in order */
    from(o.shadows + o.feet);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.n - o.shadows - o.feet);
    from(0);

    const light = this.target("light", w, h, ["light"]);
    gl.bindFramebuffer(gl.FRAMEBUFFER, light.f);
    gl.bindVertexArray(this.none);
    this.use(this.progs.sky, { A: scene.t[0], B: scene.t[1] }, { cam, view, night: o.night, time: o.time });
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    if (this.nl) {
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);
      gl.bindVertexArray(this.lao);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.lbo);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.lamps, 0, this.nl * 8);
      this.use(this.progs.lamp, { B: scene.t[1] }, { cam, view });
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.nl);
      gl.disable(gl.BLEND);
      gl.bindVertexArray(this.none);
    }

    const mix = this.target("mix", w, h, ["light", "soft"]);
    gl.bindFramebuffer(gl.FRAMEBUFFER, mix.f);
    this.use(this.progs.mix, { A: scene.t[0], B: scene.t[1], L: light.t[0] }, { cam, view, night: o.night, time: o.time, ss });
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    const blur = (from: WebGLTexture, name: string, bw: number, bh: number) => {
      const a = this.target(`${name}a`, bw, bh, ["soft"]);
      const b = this.target(`${name}b`, bw, bh, ["soft"]);
      gl.viewport(0, 0, bw, bh);
      gl.bindFramebuffer(gl.FRAMEBUFFER, a.f);
      this.use(this.progs.blur, { T: from }, { d: [1 / bw, 0] });
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.bindFramebuffer(gl.FRAMEBUFFER, b.f);
      this.use(this.progs.blur, { T: a.t[0] }, { d: [0, 1 / bh] });
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      return b.t[0];
    };
    const [vw, vh] = view;
    const g1 = blur(mix.t[1], "g1", vw >> 1, vh >> 1);
    const g2 = blur(blur(g1, "g2", vw >> 3, vh >> 3), "g3", vw >> 3, vh >> 3);

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    this.use(this.progs.show, { T: mix.t[0], G: g1, G2: g2 }, {
      view, screen: [this.canvas.width, this.canvas.height], off: [o.x - cx, o.y - cy], scale: this.scale, ss, night: o.night, iris: o.iris, eye: o.eye,
    });
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  destroy() {
    this.gl.getExtension("WEBGL_lose_context")?.loseContext();
  }
}
