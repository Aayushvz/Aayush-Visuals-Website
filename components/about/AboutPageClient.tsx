"use client";

import { useEffect } from "react";
import Navbar from "@/components/Navbar";
import MobileNav from "@/components/MobileNav";
import Cursor from "@/components/Cursor";
import Reveals from "@/components/Reveals";
import LoadAhead from "@/components/LoadAhead";
import Climb from "./climb/Climb";
import Opening from "./climb/Opening";
import Footer from "@/components/Footer";
import HomeContact from "@/components/HomeContact";
import AboutStory, { AboutStoryLower } from "./AboutStory";
import type { ProjectCardData } from "@/components/projects/card";
import IntroScene from "./IntroScene";
import Capabilities from "@/components/Capabilities";

export default function AboutPageClient({ projects }: { projects: ProjectCardData[] }) {
  useEffect(() => {
    document.documentElement.classList.add("about-page-active");
    return () => {
      document.documentElement.classList.remove("about-page-active");
    };
  }, []);

  return (
    <div className="aboutPage">
      <Navbar />
      <MobileNav position="top" />
      <Cursor />
      <Reveals />
      <LoadAhead />

      <div className="aboutPage__content">
        {/* the climb: the valley at sunrise, and down into its mist, which
            is the cream of the page the story goes on in */}
        <Climb>
          <Opening />
        </Climb>

      {/*
        Then the story opens. One pinned scene holding two compositions: the
        lead block rises in and lifts away while the info panels are already
        arriving underneath it, so the two overlap rather than following one
        another as separate sections.
      */}
      <IntroScene />

      {/*
        The story. Acts 01-02 sit above the sticky banner; the banner is a
        full-viewport interlude, and everything after it slides up over the
        banner as one block, which is what makes the transition into the
        journey read as a scene change rather than another section boundary.
      */}
      <AboutStory />

      {/* Skills sits where the banner interlude used to. The banner was a
          sticky full-viewport image the rest of the story slid over; this is
          a 3.5-viewport section that pins and deals internally, so it simply
          occupies the slot in flow instead. */}
      <Capabilities />

      <div className="aboutPostBanner">
        <AboutStoryLower projects={projects} />

        {/* contact slides over the sticky footer */}
        <div className="aboutParallax">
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

  </div>
  );
}
