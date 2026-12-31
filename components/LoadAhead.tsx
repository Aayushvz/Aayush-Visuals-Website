"use client";

import { useEffect } from "react";
import { saving, whenQuiet } from "@/lib/ahead";

/*
  Fetches the page's remaining pictures, top to bottom and two at a time,
  once the page is up.

  They are all loading="lazy", which keeps them out of the first load, but a
  browser only starts a lazy picture when it is close. On a phone, one flick
  passes a whole screen faster than a picture arrives, and the section turns
  up empty. This way they are already here.

  It can get to a picture before React has, which React would report as a
  mismatch with the server's page: on the homepage those pictures carry
  suppressHydrationWarning.
*/
export default function LoadAhead({ after }: { after?: number }) {
  useEffect(() => {
    if (saving()) return;
    let gone = false;
    const cancel = whenQuiet(() => {
      const list = [...document.querySelectorAll<HTMLImageElement>('img[loading="lazy"]')];
      const next = () => {
        const img = gone ? undefined : list.shift();
        if (!img) return;
        const url = img.currentSrc || img.src;
        if (!url) return next();
        /* a copy, not the element: one that is display:none never loads */
        const around = img.parentElement;
        const copy =
          around instanceof HTMLPictureElement
            ? (around.cloneNode(true) as HTMLPictureElement).querySelector("img")! // it may pick another kind
            : new Image();
        copy.fetchPriority = "low";
        copy.onload = copy.onerror = () => {
          img.loading = "eager";
          next();
        };
        if (img.srcset) {
          copy.sizes = img.sizes;
          copy.srcset = img.srcset;
        }
        copy.loading = "eager";
        copy.src = img.src;
      };
      next();
      next();
    }, after);
    return () => {
      gone = true;
      cancel();
    };
  }, [after]);
  return null;
}
