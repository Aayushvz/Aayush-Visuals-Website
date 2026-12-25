"use client";

import { useRouter } from "next/navigation";
import { useRef } from "react";

/*
  For links that come by many at a time while the page scrolls. Left alone,
  each fetches the page it leads to as it comes into view, with that page's
  cover at the highest priority. Spread this on one instead and that waits for
  a pointer, a finger or the keyboard to reach it.
*/
export function useIntent(href: string) {
  const router = useRouter();
  const asked = useRef(false);
  const go = () => {
    if (asked.current || !href.startsWith("/")) return;
    asked.current = true;
    router.prefetch(href);
  };
  return { prefetch: false as const, onPointerEnter: go, onTouchStart: go, onFocus: go };
}
