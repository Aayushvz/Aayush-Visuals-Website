"use client";

import { useEffect } from "react";
import Navbar from "@/components/Navbar";
import MobileNav from "@/components/MobileNav";
import Cursor from "@/components/Cursor";
import Reveals from "@/components/Reveals";
import LoadAhead from "@/components/LoadAhead";
import { whenQuiet } from "@/lib/ahead";
import Climb from "./climb/Climb";
import Opening from "./climb/Opening";
import Ledge from "./climb/Ledge";
import Trail from "./climb/Trail";
import Summit from "./climb/Summit";
import JourneyPacks from "./journey/JourneyPacks";
import WorkHero from "@/components/work/WorkHero";
import Footer from "@/components/Footer";
import HomeContact from "@/components/HomeContact";
import type { ProjectCardData } from "@/components/projects/card";
import Capabilities from "@/components/Capabilities";

export default function AboutPageClient({ projects }: { projects: ProjectCardData[] }) {
  useEffect(() => {
    document.documentElement.classList.add("about-page-active");
    /* the backgrounds of what is further down wait for the opening */
    const cancel = whenQuiet(() => document.documentElement.classList.add("about-quiet"), 300);
    return () => {
      cancel();
      document.documentElement.classList.remove("about-page-active", "about-quiet");
    };
  }, []);

  return (
    <div className="aboutPage">
      <Navbar />
      <MobileNav position="top" />
      <Cursor />
      <Reveals />
      {/* the trail goes first (climb/Climb.tsx) */}
      <LoadAhead after={1800} />

      <div className="aboutPage__content">
        {/* one climb up one mountain, over one day: the valley at sunrise, the
            morning mist, the trail at midday, above the clouds, and the top
            at sunset */}
        <Climb>
          <Opening />
          <Ledge />
          <Trail />
          <section className="abAct--journey"><JourneyPacks /></section>
          <Summit />
        </Climb>

        {/* and then the page goes on: the deck of projects, whose colour the
            evening ends in, and the skills in their holder */}
        <section className="abAct--work">
          <WorkHero projects={projects} />
        </section>
        <Capabilities />

        {/* contact slides over the sticky footer */}
        <div className="aboutParallax aboutParallax--over">
          <div className="aboutParallax__stage">
            <div id="get-in-touch">
              <HomeContact />
            </div>
          </div>

          {/* the wrapper (not .footer) is the sticky element: sticky can only
              move within its direct parent, and this wrapper's parent spans
              stage + footer */}
          {/* where the footer falls in flow; AnimationBudget idles the
              sticky footer until this is near (zero height, no layout) */}
          <div aria-hidden data-anim-anchor="" />
          <div className="aboutParallax__footerWrap">
            <Footer />
          </div>
        </div>
      </div>
    </div>
  );
}
