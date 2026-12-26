import type { Metadata } from "next";
import { Suspense } from "react";
import Navbar from "@/components/Navbar";
import MobileNav from "@/components/MobileNav";
import Cursor from "@/components/Cursor";

import ZhuHero from "@/components/test/zhu/ZhuHero";
import About from "@/components/About";
import Statement from "@/components/Statement";
import ProjectsSection from "@/components/ProjectsSection";
import CuriosityStackSection from "@/components/curiosity-stack/CuriosityStackSection";
import HomeContact from "@/components/HomeContact";
import HomeLab from "@/components/HomeLab";
import Reveals from "@/components/Reveals";
import LoadAhead from "@/components/LoadAhead";
/* heavy and below the fold: split into their own files - see HomeDeferred */
import {
  DeferredServices,
  DeferredGallery,
  DeferredFooter,
} from "@/components/HomeDeferred";

/*
  Each section under the hero in a boundary of its own. Their markup is in the
  page either way; what this changes is that React brings the hero to life
  first and them afterwards, one by one, rather than everything in one go
  before anything can start.
*/
const Later = ({ children }: { children: React.ReactNode }) => <Suspense fallback={null}>{children}</Suspense>;

/* title, description and share card are the root layout's */
export const metadata: Metadata = { alternates: { canonical: "/" } };

export default function Home() {
  return (
    <>
      <Navbar />
      <MobileNav />
      <Cursor />

      <Reveals />
      <LoadAhead />
      {/* The footer sits OUTSIDE main, which is what forces this shape.

          A `footer` element only becomes a contentinfo landmark while it is
          not nested inside main, and the parallax it belongs to needs it to
          be a sibling of the opaque stage: sticky travels within its parent,
          so both have to share .hpParallax as that parent. Those two facts
          together leave exactly one arrangement - main goes inside the
          parallax as the stage itself, with the footer beside it. */}
      <div className="hpParallax">
        <main className="hpParallax__stage">
          {/* The page had no h1 at all — headings started at h2, so the
              document had no top-level heading for screen readers or
              crawlers. The hero wordmark is artwork inside a drag canvas
              rather than a heading, so the h1 lives here. */}
          <h1 className="srOnly">
            Aayush Raj (Aayush Visuals) - Product Designer, UI/UX Designer and Design Engineer
          </h1>
          <ZhuHero embedded />
          {/* About rises over the pinned hero (stage pulled up 100vh, higher
              z) with its stepped-band top edge, then pins inside this stage;
              the stage's extra spacer provides a calm dwell before the
              Statement panel (next sibling, pulled up 100vh) rises over the
              pinned About as one solid rectangular layer. */}
          <div className="aboutStage">
            <Later>
              <About />
            </Later>
          </div>
          <Later>
            <Statement />
          </Later>
          <Later>
            <DeferredServices />
          </Later>
          <Later>
            <ProjectsSection />
          </Later>
          <Later>
            <CuriosityStackSection />
          </Later>
          {/* the side projects: every live playground experiment, as a
              sideways row of cards */}
          <Later>
            <HomeLab />
          </Later>
          <Later>
            <DeferredGallery />
          </Later>
          <Later>
            <HomeContact />
          </Later>
        </main>
        <Later>
          <DeferredFooter />
        </Later>
      </div>
    </>
  );
}
