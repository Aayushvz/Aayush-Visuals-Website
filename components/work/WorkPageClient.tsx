"use client";

import Navbar from "@/components/Navbar";
import MobileNav from "@/components/MobileNav";
import Cursor from "@/components/Cursor";

import Reveals from "@/components/Reveals";
import LoadAhead from "@/components/LoadAhead";
import Footer from "@/components/Footer";
import HomeContact from "@/components/HomeContact";
import WorksSection from "./WorksSection";
import type { WorkItem } from "./works";

/*
  /work page shell — mirrors the persistent chrome used on the homepage and
  About page (nav, cursor, theme toggle, side rails).

  The choreographed WorkHero deck used to open this page. It now lives in the
  About story, where it follows "what I do" and shows the work rather than
  describing it again; this page goes straight to the grid, which is what
  someone arriving here came for.
*/
export default function WorkPageClient({ works }: { works: WorkItem[] }) {
  return (
    <>
      <Navbar />
      <MobileNav />
      <Cursor />

      <Reveals />
      <LoadAhead />
      {/* The footer sits OUTSIDE main so it still reads as a contentinfo
          landmark, which a footer nested inside main does not. It has to
          stay a sibling of the stage for the parallax - sticky travels
          within its parent - so main becomes the stage itself. */}
      <div className="hpParallax">
        <main className="hpParallax__stage">
          <WorksSection works={works} />
          <HomeContact />
        </main>
        {/* where the footer falls in the flow: AnimationBudget keeps its night
            sky still until this comes near (it is sticky, so it is always
            "on screen" behind the page) */}
        <div aria-hidden data-anim-anchor="" />
        <div className="hpParallax__footerWrap">
          <Footer />
        </div>
      </div>
    </>
  );
}
