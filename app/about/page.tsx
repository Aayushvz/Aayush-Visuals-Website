import AboutPageClient from "@/components/about/AboutPageClient";
import { toCard } from "@/components/projects/card";
import { PROJECTS } from "@/components/projects/projectData";
import { LAYERS } from "@/components/about/climb/layers";
import JsonLd from "@/components/JsonLd";
import { profileSchema } from "@/lib/schema";
import { PERSON_NAME, pageMeta } from "@/lib/site";

const description =
  "Aayush Raj is a product designer and design engineer in India with 5+ years across UI/UX, brand identity and motion, from government services to boxing events.";

export const metadata = pageMeta({
  title: `About ${PERSON_NAME} - Product & UI/UX Designer in India`,
  fullTitle: true,
  description,
  path: "/about",
  type: "profile",
});

/* what the opening is made of is asked for at once, not when the engine that
   draws it has arrived (engine.ts takes these answers over) */
const ART = [...new Set(LAYERS.map((l) => l.src))];
const MOVES = `(function(){var c=navigator.connection;if(!matchMedia("(prefers-reduced-motion: reduce)").matches&&!(c&&(c.saveData||/2g/.test(c.effectiveType||"")))){document.documentElement.classList.add("climb-on");var s=matchMedia("(max-width: 820px), (pointer: coarse)").matches?"-s":"",a=window.__climb={};${JSON.stringify(ART)}.forEach(function(n){var u="/about/climb/"+n+s+".avif";(a[u]=fetch(u,{priority:"low"})).catch(function(){})})}})()`;

export default function AboutPage() {
  return (
    <>
      <JsonLd graph={profileSchema(description)} />
      {/* the page is taller when it moves, so that is settled before the first
          paint (see components/about/climb/Climb.tsx) */}
      <script dangerouslySetInnerHTML={{ __html: MOVES }} />
      <AboutPageClient projects={PROJECTS.map(toCard)} />
    </>
  );
}
