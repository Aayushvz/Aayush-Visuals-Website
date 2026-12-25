"use client";

import { useEffect, useRef } from "react";
import { flow } from "@/lib/flow";

/* The light behind the glass holder: one soft gradient that never stops
   moving, seen through a sheet of ribbed glass. Each rib is a shallow lens,
   so the colours bend a little from one to the next. Without WebGL the section keeps the still one in globals.css. */
const LIGHT = `
void main(){
  vec2 uv=gl_FragCoord.xy/size; float a=size.x/size.y;
  float px=max(a,.8), n=floor(px*11.+.5), f=fract(uv.x*n), lens=(f-.5)*2.;
  float bend=lens*(1.-.35*lens*lens);
  vec2 q=fold(vec2(uv.x-.5-bend*.034,uv.y-.5+.010*bend)*vec2(px,1.));
  float w=max(a,.8)*.5;
  vec3 c=mix(vec3(.075,.028,.205),vec3(.155,.055,.40),smoothstep(-.6,.6,q.y+.25*sin(t*.23)));
  c=mix(c,vec3(.40,.17,.95),.95*blob(q,vec2(-.55*w+.10*sin(t*.31),.16),.46));
  c=mix(c,vec3(.27,.20,.94),.80*blob(q,vec2(.62*w,.36+.08*cos(t*.27)),.38));
  c=mix(c,vec3(.80,.19,.62),.86*blob(q,vec2(.50*w+.12*cos(t*.24),-.24+.08*sin(t*.33)),.40));
  c=mix(c,vec3(.97,.42,.60),.50*blob(q,vec2(.42*w+.16*cos(t*.24),-.40),.22));
  c=mix(c,vec3(.36,.10,.74),.70*blob(q,vec2(-.30*w,-.42+.06*cos(t*.29)),.34));
  /* the ribs: each a little darker down one side, a soft shine on the other,
     and the joint between two */
  float joint=smoothstep(.07,0.,min(f,1.-f));
  c*=1.03-.09*smoothstep(-.4,1.,lens)-.05*joint;
  c+=(.018+c*.09)*exp(-pow((lens+.58)/.34,2.));
  /* quieter at the foot, where the words are, and out at the edges */
  c*=1.-.30*smoothstep(.34,0.,uv.y);
  c*=1.-.26*smoothstep(.35,.85,length((uv-.5)*vec2(1.05,1.)));
  gl_FragColor=vec4(c+grain(),1.);
}`;

export default function FlowingLight() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => (ref.current ? flow(ref.current, LIGHT, { res: 1200 }) : undefined), []);
  return <canvas ref={ref} className="capabilities__light" aria-hidden />;
}
