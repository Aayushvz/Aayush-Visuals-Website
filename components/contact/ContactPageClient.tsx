"use client";

import { useEffect, useRef, useState } from "react";
import Navbar from "@/components/Navbar";
import MobileNav from "@/components/MobileNav";
import Cursor from "@/components/Cursor";
import Footer from "@/components/Footer";
import PageLink from "@/components/PageLink";
import { flow } from "@/lib/flow";
import { CONTACT_EMAIL } from "./letter";
import Postcard from "./Postcard";
import { SOCIALS } from "./socials";
import "./contact.css";

/* The page's own purple, moving: kept deep on the left, where the words are,
   and letting some pink in behind the postcard. */
const LIGHT = `
void main(){
  vec2 uv=gl_FragCoord.xy/size; float a=max(size.x/size.y,.8), w=a*.5;
  vec2 q=fold((uv-.5)*vec2(a,1.));
  vec3 c=mix(vec3(.17,.05,.46),vec3(.30,.09,.74),smoothstep(-.6,.6,q.y));
  c=mix(c,vec3(.42,.13,.93),.90*blob(q,vec2(-.45*w+.12*sin(t*.31),-.10),.48));
  c=mix(c,vec3(.27,.17,.82),.75*blob(q,vec2(-.10*w,.44+.08*cos(t*.27)),.36));
  c=mix(c,vec3(.80,.24,.68),.85*blob(q,vec2(.66*w+.14*cos(t*.24),-.26+.10*sin(t*.33)),.42));
  c=mix(c,vec3(.52,.20,.96),.80*blob(q,vec2(.52*w,.36+.08*sin(t*.29)),.36));
  gl_FragColor=vec4(c+grain(),1.);
}`;

export default function ContactPageClient() {
  const lightRef = useRef<HTMLCanvasElement>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => (lightRef.current ? flow(lightRef.current, LIGHT) : undefined), []);

  useEffect(() => {
    document.documentElement.classList.add("contact-page-active");
    return () => document.documentElement.classList.remove("contact-page-active");
  }, []);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 1800);
    return () => clearTimeout(timer);
  }, [copied]);

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(CONTACT_EMAIL);
      setCopied(true);
    } catch {
      /* no clipboard (insecure context, denied): fall back to the mail app */
      window.location.href = `mailto:${CONTACT_EMAIL}`;
    }
  };

  return (
    <div className="contactPage">
      <Navbar />
      <MobileNav />
      <Cursor />

      {/* the page proper, with the menu, the cursor and the footer outside it */}
      <main className="contactPage__stage">
        <canvas className="contactPage__light" ref={lightRef} aria-hidden />
        <div className="contactPage__content">
          <div className="contactPage__words">
            <h1 className="contactPage__title">
              let&rsquo;s work <br />
              together.
            </h1>
            <p className="contactPage__text">
              I&rsquo;m open to Product Design and UI/UX roles, and to{" "}
              <PageLink href="/hire" style={{ color: "inherit", textDecoration: "underline", textUnderlineOffset: "4px" }}>
                freelance projects
              </PageLink>
              . Tell me about the role or the project and I will get back to you soon.
            </p>
            <button type="button" className="contactPage__email" onClick={copyEmail} aria-label={`Copy ${CONTACT_EMAIL}`}>
              <span aria-live="polite">{copied ? "Copied" : CONTACT_EMAIL}</span>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                {copied ? (
                  <path d="M5 12.5 10 17 19 7.5" />
                ) : (
                  <>
                    <rect x="8.5" y="8.5" width="11" height="11" rx="1.5" />
                    <path d="M15.5 8.5V5.5a1 1 0 0 0-1-1h-9a1 1 0 0 0-1 1v9a1 1 0 0 0 1 1h3" />
                  </>
                )}
              </svg>
            </button>
            <ul className="contactPage__socials">
              {SOCIALS.map((s) => (
                <li key={s.label}>
                  <a href={s.href} target="_blank" rel="noreferrer">
                    {s.icon}
                    {s.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
          <Postcard />
        </div>
      </main>

      {/* where the footer falls in the flow, see useLake */}
      <div aria-hidden data-anim-anchor="" />
      <Footer />
    </div>
  );
}
