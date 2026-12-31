"use client";

import dynamic from "next/dynamic";
import { steady } from "@/lib/ahead";

/*
  The homepage's heavier sections, split into their own files.

  Their markup is in the page the server sends, so they are there to scroll
  to even while their code is still on its way; the code then brings them to
  life one at a time. They used to be mounted only when the visitor got near,
  behind an empty box of an estimated height, and a quick scroll on a phone
  reached the box before the section did.

  This has to be a Client Component: a Server Component that dynamically
  imports a Client Component gets no code splitting.
*/
const Services = dynamic(steady(() => import("./Services")));
const GallerySection = dynamic(steady(() => import("./GallerySection")));
const Footer = dynamic(steady(() => import("./Footer")));

export function DeferredServices() {
  return <Services />;
}

export function DeferredGallery() {
  return <GallerySection />;
}

export function DeferredFooter() {
  return (
    <>
      {/* the footer waits, stuck to the bottom of the screen, behind the
          page. This marks where it falls in flow, so AnimationBudget can let
          it sleep until it is about to be uncovered */}
      <div aria-hidden data-anim-anchor="" />
      <div className="hpParallax__footerWrap" suppressHydrationWarning>
        <Footer />
      </div>
    </>
  );
}
